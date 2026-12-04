import { describe, expect, it } from "vitest";
import { buildLeaderboard, withVisibilityChange, type LeaderboardInputRow } from "./leaderboard";

function row(partial: Partial<LeaderboardInputRow>): LeaderboardInputRow {
  return { mentioned: false, position: null, sentiment: null, competitors: [], error: null, ...partial };
}

describe("buildLeaderboard", () => {
  const rows: LeaderboardInputRow[] = [
    row({ mentioned: true, position: 1, sentiment: "POSITIVE", competitors: [{ name: "Rival", position: 2, sentiment: "NEUTRAL" }] }),
    row({ mentioned: false, competitors: [{ name: "Rival", position: 1 }, { name: "Other" }] }),
    row({ mentioned: true, position: 3, sentiment: "NEUTRAL" }),
    row({ mentioned: true, error: "timeout" }), // excluded
  ];

  const board = buildLeaderboard(rows, "Acme");

  it("includes the tracked brand marked as primary", () => {
    const acme = board.find((r) => r.isPrimary)!;
    expect(acme.name).toBe("Acme");
    expect(acme.visibilityPercent).toBe(67); // 2 of 3 valid checks
    expect(acme.averagePosition).toBe(2);
    expect(acme.sentimentScore).toBe(68); // (85 + 50) / 2 rounded
  });

  it("skips placeholder names and error rows", () => {
    expect(board.map((r) => r.name)).toEqual(["Acme", "Rival"]);
  });

  it("splits share of voice across all brand mentions", () => {
    // Acme 2 mentions, Rival 2 mentions
    expect(board.map((r) => r.shareOfVoice)).toEqual([50, 50]);
  });

  it("ranks by visibility, then sentiment, then position", () => {
    expect(board.map((r) => r.rank)).toEqual([1, 2]);
    expect(board[0].name).toBe("Acme"); // tie on visibility, Acme has higher sentiment
  });

  it("does not list the tracked brand twice when reported as a competitor", () => {
    const b = buildLeaderboard([row({ mentioned: true, competitors: [{ name: "acme" }] })], "Acme");
    expect(b).toHaveLength(1);
    expect(b[0].visibilityPercent).toBe(100);
  });

  it("returns an empty board when every check failed", () => {
    expect(buildLeaderboard([row({ error: "x" })], "Acme")).toEqual([]);
  });
});

describe("withVisibilityChange", () => {
  it("diffs visibility by brand name and treats new brands as up from zero", () => {
    const now = buildLeaderboard([row({ mentioned: true, competitors: [{ name: "Rival" }, { name: "Newco" }] })], "Acme");
    const before = buildLeaderboard([row({ mentioned: false, competitors: [{ name: "rival" }] }), row({})], "Acme");

    const changes = Object.fromEntries(withVisibilityChange(now, before).map((r) => [r.name, r.visibilityChange]));
    expect(changes).toEqual({ Acme: 100, Rival: 50, Newco: 100 });
  });

  it("leaves changes null without a previous scan", () => {
    const now = buildLeaderboard([row({ mentioned: true })], "Acme");
    expect(withVisibilityChange(now, null)[0].visibilityChange).toBeNull();
  });
});
