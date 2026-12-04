import { isValidDomain, normalizeDomain } from "../utils/domain";
import type { HomepageMeta } from "./homepage-meta";

export interface SuggestedCompetitor {
  name: string;
  domain: string;
}

export interface InferredProfile {
  brandName: string;
  whatYouSell: string;
  whoItIsFor: string;
  competitors: SuggestedCompetitor[];
}

/** Where the inferred details came from, so the UI can be honest about it. */
export type ProfileSource = "ai" | "homepage" | "none";

export const MAX_COMPETITORS = 5;
const MAX_TEXT = 300;

/** Builds the single prompt sent to the AI provider during onboarding. */
export function buildProfilePrompt(domain: string, meta: HomepageMeta | null): string {
  const facts = meta
    ? [
        meta.siteName && `Site name: ${meta.siteName}`,
        meta.title && `Page title: ${meta.title}`,
        meta.description && `Meta description: ${meta.description}`,
        meta.headline && `Main headline: ${meta.headline}`,
      ].filter(Boolean)
    : [];

  return [
    `You are helping set up AI-search visibility tracking for the company at ${domain}.`,
    facts.length > 0
      ? `Facts read from its homepage:\n${facts.join("\n")}`
      : "Its homepage could not be read; rely only on what you reliably know about this domain.",
    "",
    "Return ONLY a JSON object with these keys:",
    '- "brandName": the company or product brand name',
    '- "whatYouSell": one sentence on what it sells',
    '- "whoItIsFor": one sentence on who its customers are',
    `- "competitors": up to ${MAX_COMPETITORS} direct competitors as [{"name": string, "domain": string}], real companies only`,
    "If you are not confident about a field, use an empty string (or an empty array for competitors). Do not invent details.",
  ].join("\n");
}

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT) : "";
}

/** Parses and validates the AI's JSON reply. Returns null when it is unusable. */
export function parseInferredProfile(content: string, ownDomain: string): InferredProfile | null {
  if (!content) return null;

  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1];
  const raw = fenced ?? content.match(/\{[\s\S]*\}/)?.[0];
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;

  const obj = parsed as Record<string, unknown>;
  const own = normalizeDomain(ownDomain);
  const seen = new Set<string>();
  const competitors: SuggestedCompetitor[] = [];

  if (Array.isArray(obj.competitors)) {
    for (const item of obj.competitors) {
      if (typeof item !== "object" || item === null) continue;
      const name = text((item as Record<string, unknown>).name);
      const domainRaw = (item as Record<string, unknown>).domain;
      const domain = typeof domainRaw === "string" ? normalizeDomain(domainRaw) : "";
      if (!name || !isValidDomain(domain) || domain === own || seen.has(domain)) continue;
      seen.add(domain);
      competitors.push({ name, domain });
      if (competitors.length === MAX_COMPETITORS) break;
    }
  }

  const profile: InferredProfile = {
    brandName: text(obj.brandName),
    whatYouSell: text(obj.whatYouSell),
    whoItIsFor: text(obj.whoItIsFor),
    competitors,
  };

  const isEmpty = !profile.brandName && !profile.whatYouSell && !profile.whoItIsFor && competitors.length === 0;
  return isEmpty ? null : profile;
}

/** Best-effort profile from homepage metadata alone (no AI). */
export function profileFromMeta(meta: HomepageMeta): InferredProfile {
  const brand = meta.siteName ?? meta.title?.split(/\s[|\-–—:]\s/)[0]?.trim() ?? "";
  return {
    brandName: brand.slice(0, MAX_TEXT),
    whatYouSell: meta.description ?? meta.headline ?? "",
    whoItIsFor: "",
    competitors: [],
  };
}

export interface CompetitorInput extends SuggestedCompetitor {
  /** True when the competitor came from the AI suggestion rather than being typed by the user. */
  isAutoDiscovered: boolean;
}

/**
 * Validates the competitors sent with company creation. Returns null when the value
 * is present but malformed; drops invalid or duplicate entries and the company's own domain.
 */
export function sanitizeCompetitorInput(value: unknown, ownDomain: string): CompetitorInput[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_COMPETITORS) return null;

  const own = normalizeDomain(ownDomain);
  const seen = new Set<string>();
  const result: CompetitorInput[] = [];

  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const rec = item as Record<string, unknown>;
    const domain = typeof rec.domain === "string" ? normalizeDomain(rec.domain) : "";
    if (!isValidDomain(domain) || domain === own || seen.has(domain)) continue;
    seen.add(domain);
    result.push({
      name: text(rec.name) || domain,
      domain,
      isAutoDiscovered: rec.isAutoDiscovered === true,
    });
  }
  return result;
}

/** Trimmed brand name, or null when absent/blank. */
export function sanitizeBrandName(value: unknown): string | null {
  const name = text(value).slice(0, 100);
  return name || null;
}
