import { beforeEach, describe, expect, it, vi } from "vitest";

const updateMany = vi.fn();

vi.mock("./prisma", () => ({
  prisma: { recommendation: { updateMany: (...args: unknown[]) => updateMany(...args) } },
}));

import { setRecommendationCompleted } from "./recommendations";

describe("setRecommendationCompleted", () => {
  beforeEach(() => updateMany.mockReset());

  it("scopes the update to the owning company", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await expect(setRecommendationCompleted("rec_1", "co_1", true)).resolves.toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "rec_1", companyId: "co_1" },
      data: { completed: true },
    });
  });

  it("returns false when the recommendation is missing or owned by another company", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(setRecommendationCompleted("rec_x", "co_1", false)).resolves.toBe(false);
  });
});
