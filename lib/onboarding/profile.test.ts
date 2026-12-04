import { describe, expect, it } from "vitest";
import {
  buildProfilePrompt,
  parseInferredProfile,
  profileFromMeta,
  sanitizeBrandName,
  sanitizeCompetitorInput,
} from "./profile";

describe("parseInferredProfile", () => {
  it("parses fenced JSON and normalizes competitor domains", () => {
    const content = 'Sure!\n```json\n{"brandName":"Acme","whatYouSell":"CRM software.","whoItIsFor":"Small B2B teams.","competitors":[{"name":"Northwind","domain":"https://www.northwind.com/pricing"}]}\n```';
    expect(parseInferredProfile(content, "acme.com")).toEqual({
      brandName: "Acme",
      whatYouSell: "CRM software.",
      whoItIsFor: "Small B2B teams.",
      competitors: [{ name: "Northwind", domain: "northwind.com" }],
    });
  });

  it("drops invalid, duplicate and own-domain competitors and caps at 5", () => {
    const competitors = [
      { name: "Self", domain: "acme.com" },
      { name: "Bad", domain: "not a domain" },
      { name: "", domain: "noname.com" },
      ...Array.from({ length: 7 }, (_, i) => ({ name: `C${i}`, domain: `c${i}.com` })),
      { name: "Dup", domain: "c0.com" },
    ];
    const result = parseInferredProfile(JSON.stringify({ brandName: "Acme", competitors }), "acme.com");
    expect(result?.competitors.map((c) => c.domain)).toEqual(["c0.com", "c1.com", "c2.com", "c3.com", "c4.com"]);
  });

  it("returns null for unusable replies", () => {
    expect(parseInferredProfile("I don't know this company.", "acme.com")).toBeNull();
    expect(parseInferredProfile("[1,2,3]", "acme.com")).toBeNull();
    expect(parseInferredProfile('{"brandName":"","competitors":[]}', "acme.com")).toBeNull();
  });
});

describe("buildProfilePrompt", () => {
  it("includes homepage facts when available and says so when not", () => {
    expect(buildProfilePrompt("acme.com", { title: "Acme CRM", description: null, siteName: null, headline: null })).toContain(
      "Page title: Acme CRM"
    );
    expect(buildProfilePrompt("acme.com", null)).toContain("could not be read");
  });
});

describe("profileFromMeta", () => {
  it("uses the site name, or the title before a separator", () => {
    expect(profileFromMeta({ title: "Acme | CRM for startups", description: "Pipelines.", siteName: null, headline: null })).toEqual({
      brandName: "Acme",
      whatYouSell: "Pipelines.",
      whoItIsFor: "",
      competitors: [],
    });
  });
});

describe("sanitizeCompetitorInput", () => {
  it("accepts a missing value as no competitors", () => {
    expect(sanitizeCompetitorInput(undefined, "acme.com")).toEqual([]);
  });

  it("rejects malformed or oversized input", () => {
    expect(sanitizeCompetitorInput("x", "acme.com")).toBeNull();
    expect(sanitizeCompetitorInput([null], "acme.com")).toBeNull();
    expect(sanitizeCompetitorInput(Array.from({ length: 6 }, (_, i) => ({ domain: `c${i}.com` })), "acme.com")).toBeNull();
  });

  it("normalizes entries, defaults the name to the domain, and keeps the discovery flag", () => {
    expect(
      sanitizeCompetitorInput(
        [
          { name: "Rival", domain: "WWW.Rival.com", isAutoDiscovered: true },
          { domain: "other.io" },
          { domain: "acme.com" },
        ],
        "acme.com"
      )
    ).toEqual([
      { name: "Rival", domain: "rival.com", isAutoDiscovered: true },
      { name: "other.io", domain: "other.io", isAutoDiscovered: false },
    ]);
  });
});

describe("sanitizeBrandName", () => {
  it("trims and nulls blanks", () => {
    expect(sanitizeBrandName("  Acme  ")).toBe("Acme");
    expect(sanitizeBrandName("   ")).toBeNull();
    expect(sanitizeBrandName(42)).toBeNull();
  });
});
