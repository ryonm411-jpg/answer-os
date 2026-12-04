import { normalizeEntityName } from "../utils/entity";

/** One scan result row, reduced to what the leaderboard needs. */
export interface LeaderboardInputRow {
  mentioned: boolean;
  position: number | null;
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;
  competitors: { name: string; position?: unknown; sentiment?: unknown }[];
  error: string | null;
}

export interface LeaderboardRow {
  rank: number;
  name: string;
  /** True for the tracked company's own brand. */
  isPrimary: boolean;
  /** % of valid checks that mention this brand. */
  visibilityPercent: number;
  /** % of all brand mentions in the scan that belong to this brand. */
  shareOfVoice: number;
  /** 0–100 average tone of mentions. */
  sentimentScore: number;
  /** Average list position when mentioned (lower is better). */
  averagePosition: number;
  /** Visibility change in percentage points vs the previous scan; null when not comparable. */
  visibilityChange: number | null;
}

const IGNORED_NAMES = new Set(["otherco", "other company", "unknown competitor", "other", "n/a"]);
const DEFAULT_SENTIMENT = 50;
const DEFAULT_POSITION = 3.0;

function sentimentValue(raw: unknown): number {
  if (typeof raw === "number") return Math.min(100, Math.max(0, raw));
  if (typeof raw === "string") {
    const upper = raw.toUpperCase();
    if (upper === "POSITIVE") return 85;
    if (upper === "NEGATIVE") return 15;
  }
  return DEFAULT_SENTIMENT;
}

const average = (values: number[], fallback: number) =>
  values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : fallback;

/**
 * Ranks the tracked brand and every competitor mentioned in one scan by visibility,
 * then sentiment, then position. Error rows are excluded.
 */
export function buildLeaderboard(rows: LeaderboardInputRow[], primaryName: string): LeaderboardRow[] {
  const valid = rows.filter((r) => r.error === null);
  if (valid.length === 0) return [];

  const primaryKey = normalizeEntityName(primaryName).toLowerCase();
  const stats = new Map<string, { name: string; isPrimary: boolean; mentions: number; sentiments: number[]; positions: number[] }>();

  const entry = (name: string, isPrimary: boolean) => {
    const key = name.toLowerCase();
    let s = stats.get(key);
    if (!s) {
      s = { name, isPrimary, mentions: 0, sentiments: [], positions: [] };
      stats.set(key, s);
    }
    return s;
  };

  // Always list the tracked brand, even with zero mentions
  const primary = entry(normalizeEntityName(primaryName), true);

  for (const r of valid) {
    if (r.mentioned) {
      primary.mentions += 1;
      primary.sentiments.push(sentimentValue(r.sentiment));
      if (r.position !== null && r.position > 0) primary.positions.push(r.position);
    }

    for (const c of r.competitors) {
      const name = normalizeEntityName(c.name.trim());
      const key = name.toLowerCase();
      // Skip placeholders, and the tracked brand reported as its own competitor
      if (!name || IGNORED_NAMES.has(key) || key === primaryKey) continue;

      const s = entry(name, false);
      s.mentions += 1;
      s.sentiments.push(sentimentValue(c.sentiment));
      if (typeof c.position === "number" && c.position > 0) s.positions.push(c.position);
    }
  }

  const totalMentions = Array.from(stats.values()).reduce((n, s) => n + s.mentions, 0);

  const result: LeaderboardRow[] = Array.from(stats.values()).map((s) => ({
    rank: 0,
    name: s.name,
    isPrimary: s.isPrimary,
    visibilityPercent: Math.round((s.mentions / valid.length) * 100),
    shareOfVoice: totalMentions > 0 ? Math.round((s.mentions / totalMentions) * 1000) / 10 : 0,
    sentimentScore: Math.round(average(s.sentiments, DEFAULT_SENTIMENT)),
    averagePosition: Math.round(average(s.positions, DEFAULT_POSITION) * 10) / 10,
    visibilityChange: null,
  }));

  result.sort((a, b) => {
    if (b.visibilityPercent !== a.visibilityPercent) return b.visibilityPercent - a.visibilityPercent;
    if (b.sentimentScore !== a.sentimentScore) return b.sentimentScore - a.sentimentScore;
    return a.averagePosition - b.averagePosition;
  });
  result.forEach((row, i) => (row.rank = i + 1));

  return result;
}

/** Fills `visibilityChange` from the previous scan's leaderboard, matching brands by name. */
export function withVisibilityChange(current: LeaderboardRow[], previous: LeaderboardRow[] | null): LeaderboardRow[] {
  if (!previous || previous.length === 0) return current;
  const before = new Map(previous.map((r) => [r.name.toLowerCase(), r.visibilityPercent]));

  return current.map((row) => {
    const prior = before.get(row.name.toLowerCase());
    // A brand absent last scan had 0% visibility then
    return { ...row, visibilityChange: row.visibilityPercent - (prior ?? 0) };
  });
}
