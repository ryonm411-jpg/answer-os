import { AIProviderError } from "../providers/errors";
import { getProviderProfile } from "../providers/profiles";
import type { AIProvider, AIResponse } from "../providers/types";
import { SCAN_MAX_TOKENS, SCAN_TEMPERATURE, SCAN_RETRY_BASE_MS, SCAN_RETRY_MAX_MS } from "./config";

/** Groq free tier: 900 tokens/request → ~8 safe requests per minute under 8k TPM. */
export const GROQ_MAX_TOKENS = 900;
/** 15s safely clears Groq's 1-minute TPM sliding window. */
export const GROQ_RATE_LIMIT_BACKOFF_MS = 15_000;

/** True when an error message looks like a rate-limit or quota failure. */
export function isRateLimitMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return message.includes("429") || lower.includes("rate limit") || lower.includes("quota");
}

/**
 * Attempts allowed per provider call. Groq and NVIDIA free tiers get a second try
 * (transient 429 / cold-start timeouts recover after backoff); other free-tier
 * providers fail fast; paid providers use their profile's retry budget.
 */
export function maxAttemptsFor(provider: AIProvider["name"]): number {
  if (provider === "groq" || provider === "nvidia") return 2;
  const profile = getProviderProfile(provider);
  return profile.tier === "free" ? 1 : profile.maxRetries;
}

/**
 * Backoff before the next attempt, or `null` when the error must not be retried.
 * Rate limits on free tiers (other than Groq) fail fast instead of burning quota.
 */
export function backoffFor(
  provider: AIProvider["name"],
  error: unknown,
  attempt: number
): number | null {
  if (!(error instanceof AIProviderError) || !error.retryable) return null;

  const isRateLimit = error.statusCode === 429 || isRateLimitMessage(error.message);
  if (!isRateLimit) return Math.min(SCAN_RETRY_BASE_MS * 2 ** attempt, SCAN_RETRY_MAX_MS);

  if (provider === "groq") return GROQ_RATE_LIMIT_BACKOFF_MS;
  if (getProviderProfile(provider).tier === "free") return null;
  return Math.min(2_000 * (attempt + 1), 5_000);
}

export interface RetryHooks {
  sleep?: (ms: number) => Promise<void>;
  onRetry?: (info: { attempt: number; backoffMs: number }) => void;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Bounded retries for retryable provider errors using provider profile limits. */
export async function askWithRetry(
  provider: AIProvider,
  prompt: string,
  { sleep = defaultSleep, onRetry }: RetryHooks = {}
): Promise<AIResponse> {
  const profile = getProviderProfile(provider.name);
  const maxAttempts = maxAttemptsFor(provider.name);
  const maxTokens = provider.name === "groq" ? GROQ_MAX_TOKENS : SCAN_MAX_TOKENS;

  for (let attempt = 0; ; attempt++) {
    try {
      return await provider.ask(prompt, {
        maxTokens,
        temperature: SCAN_TEMPERATURE,
        timeoutMs: profile.requestTimeoutMs,
      });
    } catch (error) {
      const backoffMs = attempt < maxAttempts - 1 ? backoffFor(provider.name, error, attempt) : null;
      if (backoffMs === null) throw error;
      onRetry?.({ attempt: attempt + 1, backoffMs });
      await sleep(backoffMs);
    }
  }
}
