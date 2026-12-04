/** Public metadata read from a company's homepage HTML. */
export interface HomepageMeta {
  title: string | null;
  description: string | null;
  siteName: string | null;
  headline: string | null;
}

const MAX_FIELD_LENGTH = 300;

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function clean(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const text = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.slice(0, MAX_FIELD_LENGTH) : null;
}

/** Reads `content` from the first <meta> whose name/property matches one of `keys`. */
function metaContent(html: string, keys: string[]): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const key of keys) {
    for (const tag of tags) {
      const attr = tag.match(/\b(?:name|property)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
      if (attr !== key) continue;
      const content = tag.match(/\bcontent\s*=\s*"([^"]*)"/i)?.[1] ?? tag.match(/\bcontent\s*=\s*'([^']*)'/i)?.[1];
      const value = clean(content);
      if (value) return value;
    }
  }
  return null;
}

/** Extracts title, description, site name, and first <h1> from homepage HTML. */
export function extractHomepageMeta(html: string): HomepageMeta {
  const head = html.slice(0, 200_000);
  return {
    title: metaContent(head, ["og:title", "twitter:title"]) ?? clean(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),
    description: metaContent(head, ["description", "og:description", "twitter:description"]),
    siteName: metaContent(head, ["og:site_name", "application-name"]),
    headline: clean(head.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]),
  };
}

/** True when nothing useful was found. */
export function isEmptyMeta(meta: HomepageMeta): boolean {
  return !meta.title && !meta.description && !meta.siteName && !meta.headline;
}

/**
 * Loopback, private, link-local, CGNAT, multicast and reserved ranges, IPv4 and IPv6.
 * Used to refuse server-side fetches that resolve into internal networks.
 */
export function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  const parts = v4.split(".").map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }

  const lower = ip.toLowerCase();
  return (
    lower === "::" ||
    lower === "::1" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe8") ||
    lower.startsWith("fe9") ||
    lower.startsWith("fea") ||
    lower.startsWith("feb") ||
    lower.startsWith("ff")
  );
}
