// Checks every internal link on every sitemap page: no "undefined" or "null"
// in the address, and every target answers 200 without a redirect.
// Used by the browser tests on the local build (tests/e2e/links.e2e.js) and by
// "npm run check-links -- https://unitrify.com" for the live site.

// Addresses that are meant to redirect (next.config.mjs).
const REDIRECTS = new Set(["/moment-of-force"]);

const CONCURRENCY = 12;

async function pool(items, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) await worker(items[next++]);
  }));
}

/** { pages, links, problems }: problems lists "<page> -> <href>: <reason>". */
export async function checkLinks(base) {
  const origin = new URL(base).origin;
  const xml = await (await fetch(`${origin}/sitemap.xml`)).text();
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const found = new Map(); // target path -> first page that links to it
  const problems = [];

  await pool(pages, async (page) => {
    const res = await fetch(origin + page, { redirect: "manual" });
    if (res.status !== 200) problems.push(`${page}: sitemap page answers ${res.status}`);
    const html = await res.text();
    for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
      const href = raw.replace(/&amp;/g, "&");
      if (/^(mailto:|tel:|#)/.test(href)) continue;
      const url = new URL(href, origin + page);
      if (url.origin !== origin) continue;
      if (/undefined|null|NaN/.test(href) || href.trim() === "") problems.push(`${page} -> "${href}": bad address`);
      else if (!found.has(url.pathname)) found.set(url.pathname, page);
    }
  });

  await pool([...found.keys()], async (path) => {
    const res = await fetch(origin + path, { redirect: "manual" });
    await res.arrayBuffer();
    const ok = res.status === 200 || (REDIRECTS.has(path) && res.status >= 300 && res.status < 400);
    if (!ok) problems.push(`${found.get(path)} -> ${path}: ${res.status}${res.headers.get("location") ? ` to ${res.headers.get("location")}` : ""}`);
  });

  return { pages: pages.length, links: found.size, problems: problems.sort() };
}
