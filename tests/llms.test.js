import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { siteEntries } from "../lib/site-urls.js";

const FILES = ["llms.txt", "llms-full.txt"];
const text = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");

describe("llms.txt files", () => {
  it("are noindex (but readable) on the real domain", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://unitrify.com";
    const { default: config } = await import("../next.config.mjs");
    const rules = await config.headers();
    for (const f of FILES) {
      const rule = rules.find((r) => r.source === `/${f}`);
      expect(rule, f).toBeTruthy();
      expect(rule.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
    }
  });

  it("are not in the sitemap", () => {
    const paths = siteEntries().map((e) => e.path);
    for (const f of FILES) expect(paths).not.toContain(`/${f}`);
  });

  it("link only to sitemap pages or the robots, sitemap and llms files", () => {
    const ok = new Set([...siteEntries().map((e) => e.path), "/sitemap.xml", "/robots.txt", ...FILES.map((f) => `/${f}`)]);
    for (const f of FILES) {
      for (const [url] of text(f).matchAll(/https:\/\/unitrify\.com[^\s)]*/g)) {
        const path = new URL(url).pathname;
        expect(ok.has(path) || path === "/", `${f}: ${url}`).toBe(true);
      }
    }
  });

  it("say 'daily reference rates', not 'mid-market'", () => {
    expect(text("llms-full.txt")).toContain("daily reference rates");
    expect(text("llms-full.txt")).not.toMatch(/mid-market/);
  });
});
