import { describe, expect, it } from "vitest";
import { extractHomepageMeta, isEmptyMeta, isPrivateAddress } from "./homepage-meta";

describe("extractHomepageMeta", () => {
  it("reads og tags, description and the first h1", () => {
    const html = `<html><head>
      <title>Fallback Title</title>
      <meta property="og:title" content="Acme &amp; Co — CRM for startups">
      <meta name="description" content="Pipeline tracking for small &quot;B2B&quot; teams.">
      <meta property="og:site_name" content='Acme'>
    </head><body><h1>Close <b>more</b> deals</h1></body></html>`;

    expect(extractHomepageMeta(html)).toEqual({
      title: "Acme & Co — CRM for startups",
      description: 'Pipeline tracking for small "B2B" teams.',
      siteName: "Acme",
      headline: "Close more deals",
    });
  });

  it("falls back to <title> and returns nulls for missing fields", () => {
    const meta = extractHomepageMeta("<title>  Just a title </title>");
    expect(meta).toEqual({ title: "Just a title", description: null, siteName: null, headline: null });
    expect(isEmptyMeta(meta)).toBe(false);
    expect(isEmptyMeta(extractHomepageMeta("<p>nothing</p>"))).toBe(true);
  });
});

describe("isPrivateAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.66", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "blocks %s",
    (ip) => expect(isPrivateAddress(ip)).toBe(true)
  );

  it.each(["8.8.8.8", "172.32.0.1", "104.18.2.3", "2606:4700::1111"])("allows %s", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false)
  );
});
