import type { InferredProfile, ProfileSource } from "@/lib/onboarding/profile";

export interface AnalyzeDomainResult {
  source: ProfileSource;
  profile: InferredProfile;
}

/** Ask the server to read the homepage and infer business details. → POST /api/onboarding/analyze */
export async function analyzeDomain(domain: string): Promise<AnalyzeDomainResult> {
  let res: Response;
  try {
    res = await fetch("/api/onboarding/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
    });
  } catch {
    throw new Error("Unable to reach the server. Please try again.");
  }

  const body = (await res.json().catch(() => null)) as
    | { data?: AnalyzeDomainResult; error?: { message?: string } }
    | null;

  if (!res.ok || !body?.data) {
    throw new Error(body?.error?.message ?? "Could not analyze this website.");
  }
  return body.data;
}
