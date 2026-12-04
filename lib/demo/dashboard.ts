/**
 * Read-only demo workspace for the public /demo route.
 *
 * Scan rows are generated deterministically (seeded PRNG) and then run through the
 * production scoring and recommendation code, so the demo exercises the same
 * calculator the real dashboard uses — no database, no AI provider calls.
 */
import { calculateVisibilityScore, type ScoreResultRow } from "../scoring/calculator";
import { generateRecommendations } from "../recommendations/generator";
import { buildLeaderboard, withVisibilityChange, type LeaderboardInputRow } from "../scoring/leaderboard";
import { buildProviderMatrix } from "../scoring/provider-matrix";
import type {
  CompetitorLeaderboardRow,
  CompetitorMentionItem,
  DashboardData,
  MultiBrandTrendPoint,
  PromptPerformanceItem,
} from "../db/dashboard";
import type { SourcesSummaryData } from "../db/sources";

export const DEMO_COMPANY = { id: "demo", name: "Acme CRM", domain: "acmecrm.example" };

const PROVIDERS = [
  { key: "OPENAI", name: "ChatGPT", model: "OpenAI" },
  { key: "ANTHROPIC", name: "Claude", model: "Anthropic" },
  { key: "GEMINI", name: "Gemini", model: "Google" },
  { key: "PERPLEXITY", name: "Perplexity", model: "Sonar" },
] as const;

/**
 * Fictional competitors. `strength` is the per-check mention probability; position and
 * sentiment are fixed because scan rows only record ranks for the tracked company.
 */
const COMPETITORS = [
  { name: "Northwind CRM", strength: 0.72, color: "#06b6d4", avgPosition: 1.8, sentiment: 68 },
  { name: "PipelinePro", strength: 0.58, color: "#f59e0b", avgPosition: 2.4, sentiment: 61 },
  { name: "Contoso Sales", strength: 0.44, color: "#8b5cf6", avgPosition: 2.9, sentiment: 55 },
  { name: "Fabrikam Deals", strength: 0.27, color: "#ec4899", avgPosition: 3.6, sentiment: 49 },
];

type DemoPrompt = {
  id: string;
  text: string;
  category: string;
  promptType: "BRANDED" | "UNBRANDED";
  /** How likely Acme is to be mentioned for this prompt at the end of the demo window. */
  strength: number;
};

const PROMPTS: DemoPrompt[] = [
  { id: "p1", text: "What is the best CRM for early-stage B2B startups?", category: "Product discovery", promptType: "UNBRANDED", strength: 0.75 },
  { id: "p2", text: "Which CRM has the easiest pipeline setup for a 5-person sales team?", category: "Product discovery", promptType: "UNBRANDED", strength: 0.65 },
  { id: "p3", text: "Affordable CRM tools with built-in email sequences", category: "Buying decision", promptType: "UNBRANDED", strength: 0.55 },
  { id: "p4", text: "Best CRM that integrates with Slack and Gmail", category: "Product discovery", promptType: "UNBRANDED", strength: 0.5 },
  { id: "p5", text: "Alternatives to Northwind CRM for small teams", category: "Alternatives", promptType: "UNBRANDED", strength: 0.45 },
  { id: "p6", text: "Top sales forecasting tools for SaaS companies", category: "Problem solving", promptType: "UNBRANDED", strength: 0.2 },
  { id: "p7", text: "Which CRM is best for managing enterprise renewals?", category: "Buying decision", promptType: "UNBRANDED", strength: 0.1 },
  { id: "p8", text: "Most reliable CRM for SOC 2 compliant companies", category: "Brand trust", promptType: "UNBRANDED", strength: 0.05 },
  { id: "p9", text: "Is Acme CRM good for startups?", category: "Brand trust", promptType: "BRANDED", strength: 0.95 },
  { id: "p10", text: "Acme CRM vs Northwind CRM: which should I choose?", category: "Comparison", promptType: "BRANDED", strength: 0.9 },
];

const SCAN_COUNT = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Mulberry32 — tiny deterministic PRNG so every render shows the same data. */
function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type DemoRow = ScoreResultRow & {
  prompt: DemoPrompt;
  provider: (typeof PROVIDERS)[number]["key"];
};

/** One weekly scan. `progress` (0→1) ramps Acme's visibility up across the window. */
function generateScan(scanIndex: number): DemoRow[] {
  const rand = prng(1000 + scanIndex);
  const progress = scanIndex / (SCAN_COUNT - 1);
  const rows: DemoRow[] = [];

  for (const prompt of PROMPTS) {
    for (const provider of PROVIDERS) {
      const competitors = COMPETITORS.filter((c) => rand() < c.strength).map((c) => c.name);
      const mentionChance = prompt.strength * (0.55 + 0.45 * progress);
      const mentioned = rand() < mentionChance;
      const position = mentioned ? 1 + Math.floor(rand() * Math.min(3, competitors.length + 1)) : null;
      const sentimentRoll = rand();

      rows.push({
        prompt,
        provider: provider.key,
        promptType: prompt.promptType,
        mentioned,
        position,
        sentiment: mentioned ? (sentimentRoll < 0.7 ? "POSITIVE" : sentimentRoll < 0.95 ? "NEUTRAL" : "NEGATIVE") : null,
        competitorsMentioned: competitors,
        error: null,
      });
    }
  }
  return rows;
}

/** Demo competitors carry fixed position and sentiment, since generated rows only rank Acme. */
function toLeaderboardRow(r: DemoRow): LeaderboardInputRow {
  return {
    mentioned: r.mentioned,
    position: r.position,
    sentiment: r.sentiment,
    competitors: r.competitorsMentioned.map((name) => {
      const c = COMPETITORS.find((x) => x.name === name);
      return { name, position: c?.avgPosition, sentiment: c?.sentiment };
    }),
    error: r.error,
  };
}

function brandVisibility(rows: DemoRow[], brand: string | null): number {
  const valid = rows.filter((r) => !r.error);
  if (valid.length === 0) return 0;
  const hits = valid.filter((r) => (brand ? r.competitorsMentioned.includes(brand) : r.mentioned));
  return Math.round((hits.length / valid.length) * 100);
}

function promptPerformance(rows: DemoRow[]): PromptPerformanceItem[] {
  return PROMPTS.map((prompt) => {
    const valid = rows.filter((r) => r.prompt.id === prompt.id && !r.error);
    const mentionedRows = valid.filter((r) => r.mentioned);
    const ranks = mentionedRows.map((r) => r.position).filter((p): p is number => p !== null);
    return {
      promptId: prompt.id,
      text: prompt.text,
      category: prompt.category,
      mentionRate: valid.length ? mentionedRows.length / valid.length : 0,
      averageRank: ranks.length ? ranks.reduce((a, b) => a + b, 0) / ranks.length : null,
      competitorMentionCount: valid.reduce((n, r) => n + r.competitorsMentioned.length, 0),
      totalValidChecks: valid.length,
      mentionedChecks: mentionedRows.length,
    };
  });
}

function competitorStats(rows: DemoRow[]) {
  const valid = rows.filter((r) => !r.error);
  return COMPETITORS.map((c) => {
    const hits = valid.filter((r) => r.competitorsMentioned.includes(c.name));
    return { ...c, mentions: hits.length, visibility: hits.length / Math.max(1, valid.length) };
  });
}

export function buildDemoDashboard(now: Date = new Date()): DashboardData {
  const scans = Array.from({ length: SCAN_COUNT }, (_, i) => {
    const completedAt = new Date(now.getTime() - (SCAN_COUNT - 1 - i) * 7 * DAY_MS - 2 * 60 * 60 * 1000);
    return { id: `demo-scan-${i + 1}`, completedAt, rows: generateScan(i) };
  });
  const latest = scans[scans.length - 1];
  const previous = scans.length > 1 ? scans[scans.length - 2] : null;

  const score = calculateVisibilityScore(latest.rows);
  const brandedScore = calculateVisibilityScore(latest.rows, "BRANDED");
  const unbrandedScore = calculateVisibilityScore(latest.rows, "UNBRANDED");

  const multiBrandTrend: MultiBrandTrendPoint[] = scans.map((scan) => ({
    scanId: scan.id,
    date: scan.completedAt.toISOString().slice(0, 10),
    formattedDate: scan.completedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
    brands: [
      { brandName: DEMO_COMPANY.name, isPrimary: true, color: "#10b981", visibilityPercent: brandVisibility(scan.rows, null) },
      ...COMPETITORS.map((c) => ({
        brandName: c.name,
        isPrimary: false,
        color: c.color,
        visibilityPercent: brandVisibility(scan.rows, c.name),
      })),
    ],
  }));

  const performance = promptPerformance(latest.rows);
  const competitors = competitorStats(latest.rows);
  const totalCompetitorMentions = competitors.reduce((n, c) => n + c.mentions, 0);

  const leaderboardFor = (rows: DemoRow[]) => buildLeaderboard(rows.map(toLeaderboardRow), DEMO_COMPANY.name);
  const competitorLeaderboard: CompetitorLeaderboardRow[] = withVisibilityChange(
    leaderboardFor(latest.rows),
    previous ? leaderboardFor(previous.rows) : null
  );

  const competitorMentions: CompetitorMentionItem[] = competitors.map((c) => ({
    name: c.name,
    mentions: c.mentions,
    share: totalCompetitorMentions ? c.mentions / totalCompetitorMentions : 0,
  }));

  const recommendations = generateRecommendations(
    { companyName: DEMO_COMPANY.name, domain: DEMO_COMPANY.domain },
    latest.rows.map((r) => ({
      promptId: r.prompt.id,
      promptText: r.prompt.text,
      category: r.prompt.category,
      mentioned: r.mentioned,
      position: r.position,
      competitorsMentioned: r.competitorsMentioned.map((name) => ({ name })),
      error: r.error,
    }))
  ).map((rec, i) => ({
    id: `demo-rec-${i + 1}`,
    ...rec,
    completed: false,
    createdAt: latest.completedAt.toISOString(),
  }));

  const totalChecks = latest.rows.length;
  const validChecks = latest.rows.filter((r) => !r.error).length;

  return {
    company: DEMO_COMPANY,
    latestScan: {
      id: latest.id,
      status: "COMPLETED",
      createdAt: new Date(latest.completedAt.getTime() - 6 * 60 * 1000).toISOString(),
      completedAt: latest.completedAt.toISOString(),
      totalChecks,
      validChecks,
      errorChecks: totalChecks - validChecks,
      coverageRate: validChecks / totalChecks,
      activeProviders: PROVIDERS.map(({ name, model }) => ({ name, model })),
    },
    latestCompletedScanId: latest.id,
    score,
    previousScore: previous ? calculateVisibilityScore(previous.rows) : null,
    brandedScore,
    unbrandedScore,
    brandedPromptCount: PROMPTS.filter((p) => p.promptType === "BRANDED").length,
    unbrandedPromptCount: PROMPTS.filter((p) => p.promptType === "UNBRANDED").length,
    starterPrompts: [],
    trend: scans.map((scan) => ({
      scanId: scan.id,
      completedAt: scan.completedAt.toISOString(),
      score: calculateVisibilityScore(scan.rows).score,
    })),
    multiBrandTrend,
    competitorLeaderboard,
    providerMatrix: buildProviderMatrix(
      latest.rows.map((r) => ({
        provider: r.provider,
        mentioned: r.mentioned,
        competitors: r.competitorsMentioned.map((name) => ({ name })),
        error: r.error,
      })),
      competitorLeaderboard.map((row) => ({ name: row.name, isPrimary: row.isPrimary }))
    ),
    promptPerformance: {
      topPrompts: [...performance].filter((p) => p.mentionRate > 0).sort((a, b) => b.mentionRate - a.mentionRate).slice(0, 5),
      missingOpportunities: [...performance]
        .filter((p) => p.mentionRate < 0.5)
        .sort((a, b) => b.competitorMentionCount - a.competitorMentionCount)
        .slice(0, 5),
    },
    competitorMentions,
    recommendations,
  };
}

function favicon(domain: string) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export const DEMO_SOURCES: SourcesSummaryData = {
  totalSourcesCount: 214,
  breakdown: [
    { type: "EDITORIAL", label: "Editorial", color: "#3b82f6", count: 71, percentage: 33.2 },
    { type: "UGC", label: "UGC", color: "#06b6d4", count: 52, percentage: 24.3 },
    { type: "COMPETITOR", label: "Competitor", color: "#ef4444", count: 39, percentage: 18.2 },
    { type: "YOU", label: "You", color: "#10b981", count: 27, percentage: 12.6 },
    { type: "CORPORATE", label: "Corporate", color: "#f97316", count: 15, percentage: 7.0 },
    { type: "OTHER", label: "Other", color: "#64748b", count: 10, percentage: 4.7 },
  ],
  topDomains: [
    { rank: 1, domain: "reddit.com", type: "UGC", typeLabel: "UGC", typeBadgeVariant: "ugc", usedPercentage: 41, avgCitations: 1.4 },
    { rank: 2, domain: "g2.com", type: "EDITORIAL", typeLabel: "Editorial", typeBadgeVariant: "editorial", usedPercentage: 36, avgCitations: 1.2 },
    { rank: 3, domain: "northwindcrm.example", type: "COMPETITOR", typeLabel: "Competitor", typeBadgeVariant: "competitor", usedPercentage: 28, avgCitations: 1.1 },
    { rank: 4, domain: "acmecrm.example", type: "YOU", typeLabel: "You", typeBadgeVariant: "you", usedPercentage: 22, avgCitations: 1.3 },
    { rank: 5, domain: "capterra.com", type: "EDITORIAL", typeLabel: "Editorial", typeBadgeVariant: "editorial", usedPercentage: 19, avgCitations: 1.0 },
    { rank: 6, domain: "news.ycombinator.com", type: "UGC", typeLabel: "UGC", typeBadgeVariant: "ugc", usedPercentage: 12, avgCitations: 1.0 },
  ].map((d) => ({ ...d, faviconUrl: favicon(d.domain) })) as SourcesSummaryData["topDomains"],
};
