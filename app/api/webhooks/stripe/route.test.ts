import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  normalizeStripeSubscription: vi.fn(),
  upsertSubscriptionFromStripe: vi.fn(),
  recordStripeWebhookEvent: vi.fn(),
  companyFindUnique: vi.fn(),
  subscriptionFindUnique: vi.fn(),
  trackEvent: vi.fn(),
  captureApiError: vi.fn(),
}));

vi.mock("@/lib/stripe/server", () => ({
  getStripeClient: () => ({ webhooks: { constructEvent: mocks.constructEvent } }),
  getWebhookSecret: () => "whsec_test",
  normalizeStripeSubscription: mocks.normalizeStripeSubscription,
}));
vi.mock("@/lib/db/subscriptions", () => ({
  upsertSubscriptionFromStripe: mocks.upsertSubscriptionFromStripe,
  recordStripeWebhookEvent: mocks.recordStripeWebhookEvent,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    company: { findUnique: mocks.companyFindUnique },
    subscription: { findUnique: mocks.subscriptionFindUnique },
  },
}));
vi.mock("@/lib/analytics/posthog", () => ({ trackEvent: mocks.trackEvent }));
vi.mock("@/lib/monitoring/sentry", () => ({ captureApiError: mocks.captureApiError }));

import { POST } from "./route";

function webhookRequest(signature: string | null = "sig") {
  const headers = new Headers();
  if (signature) headers.set("stripe-signature", signature);
  return new Request("http://localhost/api/webhooks/stripe", {
    method: "POST",
    body: "{}",
    headers,
  });
}

function subscriptionEvent(metadata: Record<string, string> = { companyId: "co_1" }) {
  return {
    id: "evt_1",
    type: "customer.subscription.updated",
    data: { object: { id: "sub_1", metadata } },
  };
}

const normalized = { stripeCustomerId: "cus_1", status: "ACTIVE" };

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.normalizeStripeSubscription.mockReturnValue(normalized);
    mocks.upsertSubscriptionFromStripe.mockResolvedValue({ processed: true, isDuplicate: false });
  });

  it("rejects requests without a stripe-signature header", async () => {
    const res = await POST(webhookRequest(null));
    expect(res.status).toBe(400);
    expect(mocks.constructEvent).not.toHaveBeenCalled();
  });

  it("rejects events whose signature fails verification", async () => {
    mocks.constructEvent.mockImplementation(() => {
      throw new Error("bad signature");
    });
    const res = await POST(webhookRequest());
    expect(res.status).toBe(400);
    expect(mocks.upsertSubscriptionFromStripe).not.toHaveBeenCalled();
  });

  it("upserts the subscription for the company in event metadata", async () => {
    mocks.constructEvent.mockReturnValue(subscriptionEvent());
    mocks.companyFindUnique.mockResolvedValue({ id: "co_1" });

    const res = await POST(webhookRequest());

    expect(res.status).toBe(200);
    expect(mocks.upsertSubscriptionFromStripe).toHaveBeenCalledWith(
      "co_1",
      "evt_1",
      "customer.subscription.updated",
      normalized
    );
  });

  it("falls back to the stored customer id when metadata is missing", async () => {
    mocks.constructEvent.mockReturnValue(subscriptionEvent({}));
    mocks.subscriptionFindUnique.mockResolvedValue({ companyId: "co_2" });

    await POST(webhookRequest());

    expect(mocks.subscriptionFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { stripeCustomerId: "cus_1" } })
    );
    expect(mocks.upsertSubscriptionFromStripe).toHaveBeenCalledWith(
      "co_2",
      "evt_1",
      expect.any(String),
      normalized
    );
  });

  it("acknowledges duplicate deliveries without failing", async () => {
    mocks.constructEvent.mockReturnValue(subscriptionEvent());
    mocks.companyFindUnique.mockResolvedValue({ id: "co_1" });
    mocks.upsertSubscriptionFromStripe.mockResolvedValue({ processed: true, isDuplicate: true });

    const res = await POST(webhookRequest());
    expect(res.status).toBe(200);
  });

  it("records but skips events it cannot attribute to a company", async () => {
    mocks.constructEvent.mockReturnValue(subscriptionEvent({}));
    mocks.subscriptionFindUnique.mockResolvedValue(null);

    const res = await POST(webhookRequest());

    expect(res.status).toBe(200);
    expect(mocks.recordStripeWebhookEvent).toHaveBeenCalledWith("evt_1", "customer.subscription.updated");
    expect(mocks.upsertSubscriptionFromStripe).not.toHaveBeenCalled();
  });

  it("returns 500 on processing errors so Stripe retries", async () => {
    mocks.constructEvent.mockReturnValue(subscriptionEvent());
    mocks.companyFindUnique.mockRejectedValue(new Error("db down"));

    const res = await POST(webhookRequest());

    expect(res.status).toBe(500);
    expect(mocks.captureApiError).toHaveBeenCalled();
  });
});
