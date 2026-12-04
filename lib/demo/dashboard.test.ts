import { describe, it, expect } from "vitest";
import { buildDemoDashboard, DEMO_SOURCES } from "./dashboard";

const NOW = new Date("2026-10-20T12:00:00Z");

describe("buildDemoDashboard", () => {
  const data = buildDemoDashboard(NOW);

  it("is deterministic for a given clock", () => {
    expect(buildDemoDashboard(NOW)).toEqual(data);
  });

  it("produces a scored, completed latest scan", () => {
    expect(data.latestScan?.status).toBe("COMPLETED");
    expect(data.latestCompletedScanId).toBe(data.latestScan?.id);
    expect(data.score?.score).toBeGreaterThan(0);
    expect(data.brandedScore?.score).toBeGreaterThan(data.unbrandedScore?.score ?? 100);
  });

  it("shows visibility improving across the six-week window", () => {
    const acme = data.multiBrandTrend.map((p) => p.brands.find((b) => b.isPrimary)!.visibilityPercent);
    expect(acme).toHaveLength(6);
    expect(acme[acme.length - 1]).toBeGreaterThan(acme[0]);
  });

  it("has no failed checks (the failed-checks modal needs the authenticated API)", () => {
    expect(data.latestScan?.errorChecks).toBe(0);
  });

  it("ranks the leaderboard by visibility", () => {
    const vis = data.competitorLeaderboard.map((r) => r.visibilityPercent);
    expect(vis).toEqual([...vis].sort((a, b) => b - a));
    expect(data.competitorLeaderboard.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
  });

  it("derives recommendations from the scan rows", () => {
    expect(data.recommendations.length).toBeGreaterThan(0);
  });
});

describe("DEMO_SOURCES", () => {
  it("has a breakdown that sums to the total", () => {
    const sum = DEMO_SOURCES.breakdown.reduce((n, b) => n + b.count, 0);
    expect(sum).toBe(DEMO_SOURCES.totalSourcesCount);
  });
});
