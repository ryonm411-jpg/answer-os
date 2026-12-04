import { lookup } from "node:dns/promises";
import { isValidDomain, normalizeDomain } from "../utils/domain";
import { extractHomepageMeta, isEmptyMeta, isPrivateAddress, type HomepageMeta } from "./homepage-meta";

const TIMEOUT_MS = 5_000;
const MAX_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;

/** Refuses hostnames that are malformed or resolve to internal addresses (SSRF guard). */
async function assertPublicHost(hostname: string): Promise<void> {
  if (!isValidDomain(hostname)) throw new Error("Invalid host");
  const addresses = await lookup(hostname, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("Host resolves to a non-public address");
  }
}

/** Reads at most MAX_BYTES of the response body as text. */
async function readCapped(res: Response): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES));
}

async function fetchFrom(startUrl: string): Promise<string | null> {
  let url = new URL(startUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.port && url.port !== "80" && url.port !== "443") return null;
    await assertPublicHost(url.hostname);

    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "AnswerOS-Onboarding/1.0", Accept: "text/html" },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return null;
      url = new URL(location, url);
      continue;
    }

    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html")) return null;
    return readCapped(res);
  }
  return null;
}

/**
 * Fetches a company's homepage and extracts public metadata.
 * Returns null on any failure: onboarding must never break because a site is unreachable.
 */
export async function fetchHomepageMeta(domain: string): Promise<HomepageMeta | null> {
  const host = normalizeDomain(domain);
  if (!isValidDomain(host)) return null;

  for (const url of [`https://${host}/`, `http://${host}/`]) {
    try {
      const html = await fetchFrom(url);
      if (html) {
        const meta = extractHomepageMeta(html);
        return isEmptyMeta(meta) ? null : meta;
      }
    } catch {
      // try the next scheme
    }
  }
  return null;
}
