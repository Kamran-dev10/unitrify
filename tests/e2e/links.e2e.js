import { test, expect } from "@playwright/test";
import { checkLinks } from "../../lib/link-check.js";

// Every internal link on every sitemap page of the fresh build answers 200.
test("internal links: no undefined/null addresses, every target answers 200", async ({ baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "the HTML is the same for every screen size");
  test.setTimeout(300_000);
  const { pages, links, problems } = await checkLinks(baseURL);
  expect(pages).toBeGreaterThan(250);
  expect(links).toBeGreaterThan(250);
  expect(problems).toEqual([]);
});
