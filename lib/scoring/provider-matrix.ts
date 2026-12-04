import { normalizeEntityName } from "../utils/entity";

export interface ProviderMatrixInputRow {
  provider: string;
  mentioned: boolean;
  competitors: { name: string }[];
  error: string | null;
}

export interface ProviderMatrixRow {
  name: string;
  isPrimary: boolean;
  /** Visibility % per provider, aligned with `providers`; null when that provider had no valid checks. */
  cells: (number | null)[];
}

export interface ProviderMatrix {
  /** Provider keys (e.g. "OPENAI"), in a stable order. */
  providers: string[];
  rows: ProviderMatrixRow[];
}

const PROVIDER_ORDER = ["OPENAI", "ANTHROPIC", "GEMINI", "PERPLEXITY", "DEEPSEEK", "GROQ", "NVIDIA", "OPENROUTER"];

const orderOf = (p: string) => {
  const i = PROVIDER_ORDER.indexOf(p);
  return i === -1 ? PROVIDER_ORDER.length : i;
};

/**
 * Visibility of each brand within each AI provider's answers: the share of that
 * provider's valid checks that mention the brand. Rows follow `brands` order.
 */
export function buildProviderMatrix(
  rows: ProviderMatrixInputRow[],
  brands: { name: string; isPrimary: boolean }[]
): ProviderMatrix {
  const valid = rows.filter((r) => r.error === null);
  const providers = Array.from(new Set(valid.map((r) => r.provider))).sort(
    (a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b)
  );

  const byProvider = new Map<string, ProviderMatrixInputRow[]>();
  for (const r of valid) {
    const list = byProvider.get(r.provider) ?? [];
    list.push(r);
    byProvider.set(r.provider, list);
  }

  const mentions = (r: ProviderMatrixInputRow, brand: { name: string; isPrimary: boolean }) => {
    if (brand.isPrimary) return r.mentioned;
    const key = brand.name.toLowerCase();
    return r.competitors.some((c) => normalizeEntityName(c.name.trim()).toLowerCase() === key);
  };

  return {
    providers,
    rows: brands.map((brand) => ({
      name: brand.name,
      isPrimary: brand.isPrimary,
      cells: providers.map((p) => {
        const list = byProvider.get(p) ?? [];
        if (list.length === 0) return null;
        return Math.round((list.filter((r) => mentions(r, brand)).length / list.length) * 100);
      }),
    })),
  };
}
