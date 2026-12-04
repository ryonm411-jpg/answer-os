import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { normalizeDomain, validateDomain } from "@/lib/utils/domain";
import { getAvailableProviders, getProvider, resolveDefaultProviders } from "@/lib/providers";
import { fetchHomepageMeta } from "@/lib/onboarding/fetch-homepage";
import {
  buildProfilePrompt,
  parseInferredProfile,
  profileFromMeta,
  type InferredProfile,
  type ProfileSource,
} from "@/lib/onboarding/profile";
import { allowRequest } from "@/lib/utils/rate-limit";
import { getRedis } from "@/lib/utils/cache";
import { captureApiError } from "@/lib/monitoring/sentry";

const RATE_LIMIT = 10; // analyses per user
const RATE_WINDOW_SECONDS = 60 * 60;
const CACHE_TTL_SECONDS = 24 * 60 * 60;

interface AnalyzeResult {
  source: ProfileSource;
  profile: InferredProfile;
}

const EMPTY_PROFILE: InferredProfile = { brandName: "", whatYouSell: "", whoItIsFor: "", competitors: [] };

async function analyze(domain: string): Promise<AnalyzeResult> {
  const meta = await fetchHomepageMeta(domain);

  // One call on the plan's default free provider: onboarding happens before any provider preferences exist
  const configured = getAvailableProviders().map((p) => p.name);
  const [providerName] = resolveDefaultProviders({ entitled: false, configured });

  if (providerName) {
    try {
      const response = await getProvider(providerName).ask(buildProfilePrompt(domain, meta), {
        maxTokens: 700,
        temperature: 0.2,
        timeoutMs: 20_000,
      });
      const profile = parseInferredProfile(response.content, domain);
      if (profile) return { source: "ai", profile };
    } catch (err) {
      captureApiError(err, "/api/onboarding/analyze:provider");
    }
  }

  if (meta) return { source: "homepage", profile: profileFromMeta(meta) };
  return { source: "none", profile: EMPTY_PROFILE };
}

/**
 * POST /api/onboarding/analyze
 * Body: { domain: string }. Reads the public homepage and asks one AI provider for the
 * brand name, what it sells, who it serves, and up to 5 competitors. Never fails hard:
 * `source` tells the UI whether the details came from AI, the homepage alone, or nothing.
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: { message: "Unauthorized" } }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const rawDomain = (body as { domain?: unknown } | null)?.domain;
  const domain = typeof rawDomain === "string" ? normalizeDomain(rawDomain) : "";
  const domainError = validateDomain(domain);
  if (domainError) {
    return NextResponse.json({ error: { message: domainError } }, { status: 400 });
  }

  const cacheKey = `onboarding:profile:${domain}`;
  const redis = getRedis();
  try {
    const cached = await redis?.get<AnalyzeResult>(cacheKey);
    if (cached) return NextResponse.json({ data: cached });
  } catch {
    // cache is optional
  }

  if (!(await allowRequest(`onboarding-analyze:${userId}`, RATE_LIMIT, RATE_WINDOW_SECONDS))) {
    return NextResponse.json(
      { error: { message: "Too many analyses. Fill in the details manually or try again later." } },
      { status: 429 }
    );
  }

  const result = await analyze(domain);

  if (result.source !== "none") {
    try {
      await redis?.set(cacheKey, result, { ex: CACHE_TTL_SECONDS });
    } catch {
      // cache is optional
    }
  }

  return NextResponse.json({ data: result });
}
