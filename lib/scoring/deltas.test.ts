import { describe, expect, it } from "vitest";
import { computeScanDeltas, mentionRatePercent } from "./deltas";
import type { ScoredScan } from "./calculator";

function scan(score: number | null, mentions: number, validResults: number): ScoredScan {
  return {
    score,
    factors: null,
    summary: { results: validResults, validResults, mentions, errors: 0 },
  };
}

describe("mentionRatePercent", () => {
  it("rounds to a whole percentage", () => {
    expect(mentionRatePercent(scan(50, 1, 3))).toBe(33);
  });

  it("returns null with no valid checks or no scan", () => {
    expect(mentionRatePercent(scan(null, 0, 0))).toBeNull();
    expect(mentionRatePercent(null)).toBeNull();
  });
});

describe("computeScanDeltas", () => {
  it("computes score and mention-rate changes against the previous scan", () => {
    expect(computeScanDeltas(scan(62, 22, 40), scan(55, 18, 40))).toEqual({
      scorePoints: 7,
      mentionRatePoints: 10,
    });
  });

  it("compares rates, not raw counts, when check totals differ", () => {
    // 20/40 = 50% now vs 10/20 = 50% before: no change despite double the mentions
    expect(computeScanDeltas(scan(50, 20, 40), scan(50, 10, 20)).mentionRatePoints).toBe(0);
  });

  it("returns nulls when there is no previous scan", () => {
    expect(computeScanDeltas(scan(62, 22, 40), null)).toEqual({
      scorePoints: null,
      mentionRatePoints: null,
    });
  });

  it("returns a null score delta when either score is missing", () => {
    expect(computeScanDeltas(scan(62, 22, 40), scan(null, 0, 0)).scorePoints).toBeNull();
  });
});
