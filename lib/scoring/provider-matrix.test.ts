import { describe, expect, it } from "vitest";
import { buildProviderMatrix, type ProviderMatrixInputRow } from "./provider-matrix";

const r = (provider: string, mentioned: boolean, competitors: string[] = [], error: string | null = null): ProviderMatrixInputRow => ({
  provider,
  mentioned,
  competitors: competitors.map((name) => ({ name })),
  error,
});

describe("buildProviderMatrix", () => {
  const rows = [
    r("GEMINI", true, ["Rival"]),
    r("GEMINI", false, ["rival"]),
    r("OPENAI", true),
    r("OPENAI", true, [], "timeout"), // excluded
    r("OPENAI", false),
  ];
  const brands = [
    { name: "Acme", isPrimary: true },
    { name: "Rival", isPrimary: false },
  ];

  const matrix = buildProviderMatrix(rows, brands);

  it("orders providers consistently", () => {
    expect(matrix.providers).toEqual(["OPENAI", "GEMINI"]);
  });

  it("computes per-provider visibility for the tracked brand and competitors", () => {
    expect(matrix.rows).toEqual([
      { name: "Acme", isPrimary: true, cells: [50, 50] },
      { name: "Rival", isPrimary: false, cells: [0, 100] },
    ]);
  });

  it("returns no providers when every check failed", () => {
    expect(buildProviderMatrix([r("OPENAI", true, [], "x")], brands).providers).toEqual([]);
  });
});
