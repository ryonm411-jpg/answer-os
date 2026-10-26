import { describe, it, expect, vi } from "vitest";
import { AIProviderError } from "../providers/errors";
import type { AIProvider, AIProviderName, AIResponse } from "../providers/types";
import {
  askWithRetry,
  backoffFor,
  isRateLimitMessage,
  maxAttemptsFor,
  GROQ_MAX_TOKENS,
  GROQ_RATE_LIMIT_BACKOFF_MS,
} from "./retry";
import { SCAN_RETRY_BASE_MS, SCAN_RETRY_MAX_MS } from "./config";

const ok: AIResponse = { content: "{}", model: "m", tokensUsed: 1, latencyMs: 1 };

function providerError(
  provider: AIProviderName,
  opts: { retryable: boolean; statusCode?: number; message?: string }
) {
  return new AIProviderError(opts.message ?? "boom", {
    provider,
    retryable: opts.retryable,
    statusCode: opts.statusCode,
  });
}

function fakeProvider(name: AIProviderName, outcomes: Array<AIResponse | Error>): AIProvider & {
  ask: ReturnType<typeof vi.fn>;
} {
  const ask = vi.fn(async () => {
    const next = outcomes.shift();
    if (!next) throw new Error("no more outcomes");
    if (next instanceof Error) throw next;
    return next;
  });
  return { name, ask };
}

describe("isRateLimitMessage", () => {
  it.each(["HTTP 429", "Rate limit reached", "Quota exceeded"])("detects %s", (msg) => {
    expect(isRateLimitMessage(msg)).toBe(true);
  });

  it("ignores unrelated errors", () => {
    expect(isRateLimitMessage("socket hang up")).toBe(false);
  });
});

describe("maxAttemptsFor", () => {
  it("gives groq and nvidia a second attempt", () => {
    expect(maxAttemptsFor("groq")).toBe(2);
    expect(maxAttemptsFor("nvidia")).toBe(2);
  });

  it("fails fast on other free providers", () => {
    expect(maxAttemptsFor("gemini")).toBe(1);
  });

  it("uses the profile retry budget for paid providers", () => {
    expect(maxAttemptsFor("openai")).toBeGreaterThan(1);
  });
});

describe("backoffFor", () => {
  it("never retries non-retryable or non-provider errors", () => {
    expect(backoffFor("openai", providerError("openai", { retryable: false }), 0)).toBeNull();
    expect(backoffFor("openai", new Error("plain"), 0)).toBeNull();
  });

  it("uses capped exponential backoff for transient errors", () => {
    const err = providerError("openai", { retryable: true, statusCode: 503 });
    expect(backoffFor("openai", err, 0)).toBe(SCAN_RETRY_BASE_MS);
    expect(backoffFor("openai", err, 1)).toBe(SCAN_RETRY_BASE_MS * 2);
    expect(backoffFor("openai", err, 20)).toBe(SCAN_RETRY_MAX_MS);
  });

  it("waits out Groq's TPM window on rate limits", () => {
    const err = providerError("groq", { retryable: true, statusCode: 429 });
    expect(backoffFor("groq", err, 0)).toBe(GROQ_RATE_LIMIT_BACKOFF_MS);
  });

  it("fails fast on rate limits for other free providers", () => {
    const err = providerError("gemini", { retryable: true, message: "quota exceeded" });
    expect(backoffFor("gemini", err, 0)).toBeNull();
  });

  it("uses a short linear backoff for paid-provider rate limits", () => {
    const err = providerError("anthropic", { retryable: true, statusCode: 429 });
    expect(backoffFor("anthropic", err, 0)).toBe(2_000);
    expect(backoffFor("anthropic", err, 5)).toBe(5_000);
  });
});

describe("askWithRetry", () => {
  const sleep = vi.fn(async () => {});

  it("returns the first successful response", async () => {
    const provider = fakeProvider("openai", [ok]);
    await expect(askWithRetry(provider, "q", { sleep })).resolves.toBe(ok);
    expect(provider.ask).toHaveBeenCalledTimes(1);
  });

  it("recovers from a transient error after backing off", async () => {
    sleep.mockClear();
    const onRetry = vi.fn();
    const provider = fakeProvider("openai", [
      providerError("openai", { retryable: true, statusCode: 503 }),
      ok,
    ]);
    await expect(askWithRetry(provider, "q", { sleep, onRetry })).resolves.toBe(ok);
    expect(sleep).toHaveBeenCalledWith(SCAN_RETRY_BASE_MS);
    expect(onRetry).toHaveBeenCalledWith({ attempt: 1, backoffMs: SCAN_RETRY_BASE_MS });
  });

  it("throws the last error once the attempt budget is spent", async () => {
    const last = providerError("groq", { retryable: true, statusCode: 429, message: "second" });
    const provider = fakeProvider("groq", [
      providerError("groq", { retryable: true, statusCode: 429 }),
      last,
    ]);
    await expect(askWithRetry(provider, "q", { sleep })).rejects.toBe(last);
    expect(provider.ask).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-retryable errors", async () => {
    const err = providerError("openai", { retryable: false, statusCode: 401 });
    const provider = fakeProvider("openai", [err, ok]);
    await expect(askWithRetry(provider, "q", { sleep })).rejects.toBe(err);
    expect(provider.ask).toHaveBeenCalledTimes(1);
  });

  it("caps Groq output tokens to stay under the free-tier TPM limit", async () => {
    const provider = fakeProvider("groq", [ok]);
    await askWithRetry(provider, "q", { sleep });
    expect(provider.ask.mock.calls[0][1]).toMatchObject({ maxTokens: GROQ_MAX_TOKENS });
  });
});
