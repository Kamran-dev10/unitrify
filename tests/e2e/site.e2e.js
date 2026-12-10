import { once } from "node:events";
import { createServer } from "node:http";
import { test, expect } from "@playwright/test";

// The page must never be wider than the screen (no sideways scrolling).
async function expectNoHorizontalScroll(page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, "page is wider than the screen").toBeLessThanOrEqual(innerWidth + 1);
}

// Console errors, except Vercel Analytics, whose script only exists on Vercel.
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const where = m.location()?.url ?? "";
    if (/_vercel\/(insights|speed-insights)/.test(where + m.text())) return;
    errors.push(`console: ${m.text()}`);
  });
  return errors;
}

const result = (page) => page.locator(".select-all").first();

// Open a page and wait until it is interactive (React has hydrated).
async function open(page, path) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

test("homepage loads", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Unit converter for every measurement");
  await expect(page.getByRole("main").getByRole("heading", { name: "Popular" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test("All converters menu: opens, keeps Tab inside, Esc closes", async ({ page }) => {
  await open(page, "/length");
  const button = page.getByRole("banner").getByRole("button", { name: "All converters" });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "All converters" });
  await expect(dialog).toBeVisible();
  await expectNoHorizontalScroll(page);

  const focusInside = () => dialog.evaluate((d) => d.contains(document.activeElement));
  expect(await focusInside()).toBe(true);
  await page.keyboard.press("Shift+Tab"); // from the first item it must wrap to the last
  expect(await focusInside()).toBe(true);
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    expect(await focusInside()).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test("search: psi shows results and Enter opens the page", async ({ page }) => {
  await open(page, "/");
  // On the homepage only the big hero search is shown; the header one is hidden.
  await expect(page.getByRole("banner").getByRole("combobox")).toBeHidden();
  const box = page.getByRole("main").getByRole("combobox");
  await box.click();
  await box.fill("psi");
  const options = page.getByRole("main").getByRole("option");
  await expect(options.first()).toBeVisible();
  await box.press("Enter");
  await expect(page).not.toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("converter: 10 cm = 3.937 in, swap works, text shows a message", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/length/cm-to-inch");
  const input = page.getByLabel("Enter value");
  await input.fill("10");
  await expect(result(page)).toHaveText("3.937");

  await page.getByRole("button", { name: "Swap units" }).click();
  await expect(page.getByLabel("From")).toHaveValue("inch");
  await expect(result(page)).toHaveText("25.4");

  await input.fill("abc");
  await expect(page.getByText("Please enter a number, like 5 or 2.5.")).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test("marla standard picker changes the result", async ({ page }) => {
  await open(page, "/zameen/marla-to-sq-ft");
  await page.getByLabel("Enter value").fill("1");
  await expect(result(page)).toHaveText("272.25");
  await page.getByRole("button", { name: "250 sq ft" }).click();
  await expect(result(page)).toHaveText("250");
  await page.getByRole("button", { name: "225 sq ft" }).click();
  await expect(result(page)).toHaveText("225");
  await expectNoHorizontalScroll(page);
});

test("case converter: UPPERCASE", async ({ page }) => {
  await open(page, "/case-converter");
  const text = page.getByRole("textbox").first();
  await text.fill("hello world");
  await page.getByRole("button", { name: "UPPERCASE" }).click();
  await expect(text).toHaveValue("HELLO WORLD");
  await expectNoHorizontalScroll(page);
});

test("number converter: 255 -> ff", async ({ page }) => {
  await open(page, "/number-converter");
  // The page also has a Roman numeral tool, so look only inside the number converter.
  const tool = page.locator("section", { has: page.getByLabel("Number", { exact: true }) }).first();
  await tool.getByLabel("Number", { exact: true }).fill("255");
  await tool.getByLabel("From").selectOption("10");
  await tool.getByLabel("To").selectOption("16");
  await expect(tool.locator(".select-all").first()).toHaveText(/^ff$/i);
  await expectNoHorizontalScroll(page);
});

test("download time: 1 GB at 100 Mbps = 1 min 20 s", async ({ page }) => {
  await open(page, "/data-transfer");
  await page.getByLabel("File size").fill("1");
  await page.getByLabel("Speed").fill("100");
  const box = page.locator("section", { has: page.getByLabel("File size") }).last();
  await expect(box.getByText("1 min 20 s")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("currency: the update time is in the visitor's time zone, without moving the page", async ({ browser, request }) => {
  const { formatUpdated } = await import("../../lib/currency.js");
  const { updatedUtc } = await (await request.get("/api/rates")).json();
  const viewport = { width: 375, height: 800 };
  const heights = [];
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ timezoneId: "Asia/Karachi", viewport, javaScriptEnabled });
    const page = await context.newPage();
    await page.goto("/currency-converter/aed-to-pkr");
    await expect(page.locator("[data-rates-note] time")).toHaveText(formatUpdated(updatedUtc, javaScriptEnabled ? "Asia/Karachi" : "UTC"));
    heights.push((await page.locator("[data-rates-note]").boundingBox()).height);
    await context.close();
  }
  expect(heights[0]).toBe(heights[1]);
});

test("currency: shows a rate, the update time and the attribution link", async ({ page }) => {
  await open(page, "/currency-converter/usd-to-pkr");
  await expect(page.getByText(/1 USD = [\d,.]+ PKR/).first()).toBeVisible();
  // One line under the result: the provider's own time, the margin tooltip and the required link.
  const note = page.locator("[data-rates-note]");
  await expect(note).toHaveText(/^Updated \d{1,2} \w{3} \d{4}, \d{1,2}:\d{2} [AP]M \([A-Z0-9+:-]+\)\s· Mid-market rate\s· Source: ExchangeRate-API$/);
  await expect(note.getByText("Mid-market rate")).toHaveAttribute("title", /Banks and exchange companies may add a margin/);
  await expect(note.getByRole("link", { name: "ExchangeRate-API" })).toHaveAttribute("href", "https://www.exchangerate-api.com");
  // One line on a wide screen; phones keep room for two.
  expect((await note.boundingBox()).height).toBe(page.viewportSize().width >= 640 ? 20 : 40);
  await expectNoHorizontalScroll(page);
});

// 30 sitemap pages, picked with a fixed seed so a failure can be repeated.
test("30 sitemap pages: no console errors, no NaN/undefined/Infinity/null text", async ({ page, request }) => {
  test.setTimeout(240_000);
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  let seed = 20261109;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const sample = paths
    .map((p) => [rand(), p])
    .sort((a, b) => a[0] - b[0])
    .slice(0, 30)
    .map(([, p]) => p);

  const problems = [];
  for (const path of sample) {
    const errors = watchErrors(page);
    const res = await page.goto(path);
    if (res.status() !== 200) problems.push(`${path}: status ${res.status()}`);
    await page.waitForLoadState("networkidle");
    const text = await page.locator("body").innerText();
    const bad = text.match(/\b(NaN|undefined|Infinity|null)\b/);
    if (bad) problems.push(`${path}: shows "${bad[0]}"`);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    if (scrollWidth > innerWidth + 1) problems.push(`${path}: horizontal scroll (${scrollWidth} > ${innerWidth})`);
    for (const e of errors) problems.push(`${path}: ${e}`);
    page.removeAllListeners("console");
    page.removeAllListeners("pageerror");
  }
  expect(problems).toEqual([]);
});

test("header search is shown on other pages", async ({ page }) => {
  await open(page, "/length");
  await expect(page.getByRole("banner").getByRole("combobox")).toBeVisible();
});

test("site name, Unit Converter label and the contact email link", async ({ page }) => {
  await open(page, "/contact");
  const logo = page.getByRole("banner").getByRole("link").first();
  await expect(logo).toContainText("Unitrify");
  // The label shows when there is room; narrow phones hide it.
  const wide = (page.viewportSize()?.width ?? 0) >= 480;
  await expect(logo.getByText("Unit Converter")).toBeVisible({ visible: wide });
  await expect(page.getByRole("main").getByRole("link", { name: "info@unitrify.com" })).toHaveAttribute("href", "mailto:info@unitrify.com");
  await expect(page.locator("main")).not.toContainText("[MY EMAIL]");
  await expect(page).toHaveTitle(/ \| Unitrify$|^Contact Unitrify/);
  await expectNoHorizontalScroll(page);
});

// Every category and pair page ends with the source line, a real date and the verify link.
test("every converter page shows the source line", async ({ request }) => {
  test.setTimeout(240_000);
  const { siteEntries } = await import("../../lib/site-urls.js");
  const { PAGES, pageUrl } = await import("../../lib/pages.js");
  const { CATEGORIES } = await import("../../lib/categories.js");
  const dates = new Map(siteEntries().map((e) => [e.path, e.lastModified]));
  const paths = [...CATEGORIES.map((c) => `/${c.id}`), ...PAGES.map(pageUrl)];
  const problems = [];
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const line = html.match(/<p data-source-line[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
    if (!line.includes("Factors from NIST SP 811 and SI definitions")) problems.push(`${path}: no source line`);
    else if (!line.toLowerCase().includes(`datetime="${dates.get(path)}"`)) problems.push(`${path}: wrong date`);
    else if (!/Updated <time[^>]*>\d{1,2} [A-Z][a-z]{2} \d{4}<\/time>/.test(line.replace(/<!-- -->/g, ""))) problems.push(`${path}: date style`);
    else if (!line.includes('href="/how-we-verify"')) problems.push(`${path}: no verify link`);
  }
  expect(paths.length).toBe(CATEGORIES.length + PAGES.length);
  expect(paths.length).toBeGreaterThan(200);
  expect(problems).toEqual([]);
});

test("/zameen has the acre, kanal and marla diagram", async ({ page }) => {
  await open(page, "/zameen");
  await expect(page.getByRole("img", { name: "1 acre = 8 kanal = 160 marla" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("all-units table: icon copy buttons with names, scientific numbers as × 10", async ({ page }) => {
  await open(page, "/length");
  const copy = page.getByRole("button", { name: "Copy Light year" });
  await expect(copy).toBeVisible();
  // 1 m in light years is tiny, so the table shows it as "… × 10⁻¹⁶", never "1.057e-16".
  await expect(page.getByRole("table").first().getByText(/× 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/).first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/\de-\d/);
  await expectNoHorizontalScroll(page);
});

test("group pages and the all converters list do not overflow", async ({ page }) => {
  for (const path of ["/converters", "/converters/land", "/converters/electricity", "/zameen"]) {
    await open(page, path);
    await expectNoHorizontalScroll(page);
  }
});

// ------------------------------------------------------ search answers

async function ask(page, query) {
  const box = page.getByRole("banner").getByRole("combobox");
  await box.click();
  await box.fill(query);
  return box;
}

test('search answers "100 cm" and Enter opens the converter with the value filled in', async ({ page }) => {
  await open(page, "/length");
  const box = await ask(page, "100 cm");
  const answer = page.getByRole("listbox", { name: "Answers and pages" });
  await expect(answer.getByRole("link", { name: "100 cm = 1 m" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await box.press("Enter");
  // cm to m has its own pair page, so the answer opens it with 100 filled in.
  await expect(page).toHaveURL(/\/length\/cm-to-m\?v=100$/);
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("Enter value")).toHaveValue("100");
  await expect(page.getByLabel("From")).toHaveValue("cm");
  await expect(page.getByLabel("To")).toHaveValue("m");
  await expect(page.locator(".select-all").first()).toHaveText("1");
  // The canonical link stays the clean page URL.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/length\/cm-to-m$/);
});

test('search answers "100 pkr" with rates, the update date and the attribution link', async ({ page }) => {
  await open(page, "/length");
  await ask(page, "100 pkr");
  const answer = page.getByRole("listbox", { name: "Answers and pages" });
  await expect(answer.getByRole("link", { name: /^100 PKR = [\d,.]+ USD$/ })).toBeVisible();
  await expect(answer.getByText(/Rates updated:/)).toBeVisible();
  await expect(answer.getByRole("link", { name: "Rates By Exchange Rate API" })).toHaveAttribute("href", "https://www.exchangerate-api.com");
});

test('search answers "100 dollar to pkr" and Enter opens the currency page with 100 filled in', async ({ page }) => {
  await open(page, "/length");
  const box = await ask(page, "100 dollar to pkr");
  const answer = page.getByRole("listbox", { name: "Answers and pages" });
  await expect(answer.getByRole("link", { name: /^100 USD = [\d,.]+ PKR$/ })).toBeVisible();
  await box.press("Enter");
  await expect(page).toHaveURL(/\/currency-converter\/usd-to-pkr\?v=100$/);
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel(/Amount/)).toHaveValue("100");
});

test("search shows a helpful message when it cannot read the query", async ({ page }) => {
  await open(page, "/length");
  await ask(page, "qwzx");
  await expect(page.getByText("We couldn’t read that.", { exact: false })).toBeVisible();
});

test("search keyboard: arrows move through the answer and its rows, Enter opens the row", async ({ page }) => {
  await open(page, "/length");
  const box = await ask(page, "100 cm");
  const list = page.getByRole("listbox", { name: "Answers and pages" });
  await expect(list.getByRole("option").first()).toContainText("100 cm = 1 m");
  await expect(list.getByText("Did you mean")).toHaveCount(0); // cm is not ambiguous
  await box.press("ArrowDown"); // main answer
  await expect(list.getByRole("option").nth(0)).toHaveAttribute("aria-selected", "true");
  await box.press("ArrowDown"); // first row
  const row = list.getByRole("option").nth(1);
  await expect(row).toHaveAttribute("aria-selected", "true");
  await expectNoHorizontalScroll(page);
  await box.press("Enter");
  await expect(page).toHaveURL(/\/length[^?]*\?v=100/);
});

test('search "100 m" offers minute and mile', async ({ page }) => {
  await open(page, "/length");
  await ask(page, "100 m");
  const list = page.getByRole("listbox", { name: "Answers and pages" });
  await expect(list.getByRole("button", { name: "Minute" })).toBeVisible();
  await expect(list.getByRole("button", { name: "Mile" })).toBeVisible();
});

// ------------------------------------------------------ footer, simple pages, contact form

test("footer: brand, three link columns and the bottom bar", async ({ page }) => {
  await open(page, "/length");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText("Every measurement, one place.")).toBeVisible();
  await expect(footer.getByRole("link", { name: "info@unitrify.com" })).toHaveAttribute("href", "mailto:info@unitrify.com");
  for (const heading of ["Converters", "Popular", "Company"]) await expect(footer.getByText(heading, { exact: true })).toBeVisible();
  await expect(footer.getByRole("heading")).toHaveCount(0);
  await expect(footer.getByRole("link", { name: "kg to lbs" })).toHaveAttribute("href", "/weight/kg-to-lbs");
  await expect(footer.getByRole("link", { name: "USD to PKR" })).toHaveAttribute("href", "/currency-converter/usd-to-pkr");
  await expect(footer.getByRole("link", { name: "How we verify" })).toBeVisible();
  await expect(footer.getByText(/© \d{4} Unitrify/)).toBeVisible();
  await expect(footer.getByText("Factors verified against NIST SP 811")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

// The 22 key pages: footer "Popular", homepage main, and first on their hubs.
const KEY_HREFS = [
  "/weight/kg-to-lbs", "/weight/lbs-to-kg", "/length/cm-to-inch", "/length/inch-to-cm", "/length/feet-to-cm",
  "/length/cm-to-feet", "/length/meter-to-feet", "/length/km-to-miles", "/length/miles-to-km",
  "/length/cm-to-m", "/length/m-to-cm",
  "/temperature/celsius-to-fahrenheit", "/temperature/fahrenheit-to-celsius", "/volume/cups-to-ml",
  "/weight/ounces-to-grams", "/data-storage/gb-to-tb", "/speed/mph-to-kph", "/pressure/psi-to-bar",
  "/currency-converter/usd-to-pkr", "/zameen/marla-to-sq-ft", "/zameen/kanal-to-marla", "/zameen/sq-ft-to-marla",
];
const hrefsIn = (locator) => locator.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));

test("key pages: in the footer and the homepage main; footer skips niche groups", async ({ page }) => {
  await open(page, "/");
  const footerHrefs = await hrefsIn(page.getByRole("contentinfo"));
  const mainHrefs = await hrefsIn(page.getByRole("main"));
  for (const href of KEY_HREFS) {
    expect(footerHrefs, `footer ${href}`).toContain(href);
    expect(mainHrefs, `main ${href}`).toContain(href);
  }
  for (const niche of ["/converters/magnetism", "/converters/light", "/converters/fluids", "/converters/other"]) {
    expect(footerHrefs).not.toContain(niche);
  }
  expect(footerHrefs).toContain("/converters");
  await expectNoHorizontalScroll(page);
});

test("category hubs list every pair page, most popular first", async ({ page }) => {
  await open(page, "/length");
  const hrefs = (await hrefsIn(page.getByRole("main"))).filter((h) => h.startsWith("/length/"));
  expect([...new Set(hrefs)].slice(0, 3)).toEqual(["/length/cm-to-inch", "/length/inch-to-cm", "/length/feet-to-cm"]);
  expect(new Set(hrefs).size).toBe(20);
});

test("simple pages share one layout and do not overflow", async ({ page }) => {
  for (const path of ["/about", "/how-we-verify", "/contact", "/privacy-policy"]) {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Section headings carry an icon.
    expect(await page.locator("main h2 svg").count(), path).toBeGreaterThan(0);
    await expectNoHorizontalScroll(page);
  }
});

test("contact form: shows validation messages for empty and bad input", async ({ page }) => {
  await open(page, "/contact");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Please enter your name.")).toBeVisible();
  await expect(page.getByText("Please enter your email address.")).toBeVisible();
  await expect(page.getByText("Please choose a topic.")).toBeVisible();
  await expect(page.getByText("Please write a message.")).toBeVisible();
  await page.getByLabel("Email").fill("ali@");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/valid email address/)).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("contact form: sends (mocked sender) and shows success", async ({ page }) => {
  await open(page, "/contact");
  await page.getByLabel("Name").fill("Test Person");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Topic").selectOption("Suggest a converter");
  await page.getByLabel("Message").fill("Please add a bigha converter.");
  await page.waitForTimeout(3100); // the server rejects messages sent within 3 seconds of loading
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you, your message has been sent.")).toBeVisible();
  await expect(page.getByRole("main").getByText("Or email us directly:")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("inches to feet: 70 in shows 5.8333 ft and 5 ft 10 in, with a feet-and-inches table column", async ({ page }) => {
  await open(page, "/length/inches-to-feet");
  await page.getByLabel("Enter value").fill("70");
  await expect(result(page)).toHaveText("5.8333");
  await expect(page.getByText("= 5 ft 10 in")).toBeVisible();
  const table = page.getByRole("table").first();
  await expect(table.getByRole("columnheader", { name: "Feet and inches" })).toBeVisible();
  await expect(table.getByRole("row", { name: /66 in .* 5 ft 6 in/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("new length pages exist with their FAQ data", async ({ page }) => {
  for (const [path, h1] of [["/length/cm-to-m", "CM to M Converter"], ["/length/inches-to-meters", "Inches to Meters Converter"], ["/length/m-to-cm", "M to CM Converter"], ["/length/meters-to-inches", "Meters to Inches Converter"]]) {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.some((t) => t.includes('"FAQPage"')), path).toBe(true);
    await expect(page.getByRole("main").getByRole("link", { name: "Length Converter" }).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});

test("/length hub links to the new length pages, and each new pair links to its reverse", async ({ page }) => {
  await open(page, "/length");
  const main = page.getByRole("main");
  for (const href of ["/length/cm-to-m", "/length/m-to-cm", "/length/inches-to-meters", "/length/meters-to-inches"]) {
    await expect(main.locator(`a[href="${href}"]`).first(), href).toBeAttached();
  }
  for (const [from, to] of [["cm-to-m", "m-to-cm"], ["m-to-cm", "cm-to-m"], ["inches-to-meters", "meters-to-inches"], ["meters-to-inches", "inches-to-meters"]]) {
    await open(page, `/length/${from}`);
    await expect(page.getByRole("main").locator(`a[href="/length/${to}"]`).first(), `${from} -> ${to}`).toBeAttached();
  }
});

test("marla to sq ft: one table column per marla size", async ({ page }) => {
  await open(page, "/zameen/marla-to-sq-ft");
  const table = page.getByRole("table").first();
  for (const size of ["272.25", "250", "225"]) {
    await expect(table.getByRole("columnheader", { name: `sq ft (${size} sq ft marla)` })).toBeVisible();
  }
  await expect(table.getByRole("row", { name: "5 1,361.25 1,250 1,125", exact: true })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("kg to lbs: 3.2 kg shows 7 lb 0.9 oz, and the baby weight table", async ({ page }) => {
  await open(page, "/weight/kg-to-lbs");
  await page.getByLabel("Enter value").fill("3.2");
  await expect(page.getByText("= 7 lb 0.9 oz")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Baby weight: kg to pounds and ounces" })).toBeVisible();
  const baby = page.getByRole("table").last();
  await expect(baby.getByRole("columnheader", { name: "Pounds and ounces" })).toBeVisible();
  await expect(baby.getByRole("row", { name: /^3.2 kg .* 7 lb 0.9 oz$/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("/zameen hub lists the new land pages, and each links to its reverse", async ({ page }) => {
  await open(page, "/zameen");
  for (const href of ["/zameen/marla-to-kanal", "/zameen/sq-yard-to-marla"]) {
    await expect(page.getByRole("main").locator(`a[href="${href}"]`).first(), href).toBeAttached();
  }
  for (const [from, to] of [["marla-to-kanal", "kanal-to-marla"], ["kanal-to-marla", "marla-to-kanal"], ["sq-yard-to-marla", "marla-to-sq-yard"], ["marla-to-sq-yard", "sq-yard-to-marla"]]) {
    await open(page, `/zameen/${from}`);
    await expect(page.getByRole("main").locator(`a[href="/zameen/${to}"]`).first(), `${from} -> ${to}`).toBeAttached();
  }
  await open(page, "/zameen/sq-yard-to-marla");
  await expect(page.getByRole("table").first().getByRole("columnheader", { name: "marla (225 sq ft marla)" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("thin pages now have usage, steps and about sections, and 5 related pairs", async ({ page }) => {
  await open(page, "/time/days-to-hours");
  await expect(page.getByRole("heading", { name: "Where it is used" })).toBeVisible();
  const related = page.locator("section", { has: page.getByRole("heading", { name: "Related converters" }) });
  await expect(related.getByRole("link")).toHaveCount(5);
  await expectNoHorizontalScroll(page);

  await open(page, "/number-converter/hex-to-decimal");
  await expect(page.getByRole("heading", { name: "Step by step" })).toBeVisible();
  await expect(page.getByText("1A3 = 1 × 256 + 10 × 16 + 3 = 419")).toBeVisible();
  await expectNoHorizontalScroll(page);

  await open(page, "/inductance");
  await expect(page.getByRole("heading", { name: "About inductance" })).toBeVisible();
  await expect(page.getByText(/Its SI unit is the henry/)).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("privacy policy: no [REVIEW] line, mentions analytics, contact form, rates and AdSense", async ({ page }) => {
  await open(page, "/privacy-policy");
  const main = page.getByRole("main");
  await expect(main).not.toContainText("[REVIEW]");
  for (const text of ["Vercel Web Analytics", "contact form", "ExchangeRate-API", "Google AdSense"]) await expect(main).toContainText(text);
  for (const text of ["Google Analytics", "Consent Mode", "Cookie settings", "Opt-out Browser Add-on"]) await expect(main).toContainText(text);
  await expectNoHorizontalScroll(page);
});

// Google Analytics runs only on the real domain: on localhost there is no banner and no Google request,
// even after an interaction (which would otherwise start loading gtag.js).
test("Google Analytics: nothing loads on a non-production host", async ({ page }) => {
  const google = [];
  page.on("request", (r) => {
    if (/googletagmanager|google-analytics|analytics\.google/.test(r.url())) google.push(r.url());
  });
  const errors = watchErrors(page);
  await open(page, "/weight/kg-to-lbs");
  await page.mouse.click(5, 5);
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-cookie-banner]")).toHaveCount(0);
  expect(google).toEqual([]);
  expect(await page.evaluate(() => typeof window.dataLayer)).toBe("undefined");
  expect(errors).toEqual([]);
});

// ------------------------------------------------------ charts and widgets

test("chart page: table, print view, share code and links", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/charts/cm-to-inch");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("CM to Inches Chart (Printable)");
  await expect(page.getByRole("row", { name: "30 11.81", exact: true })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/charts\/cm-to-inch$/);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open the live converter" })).toHaveAttribute("href", "/length/cm-to-inch");
  await expectNoHorizontalScroll(page);
  await page.evaluate(() => { window.print = () => { window.printed = true; }; });
  await page.getByRole("button", { name: "Print / Save as PDF" }).click();
  expect(await page.evaluate(() => window.printed)).toBe(true);

  await page.emulateMedia({ media: "print" });
  await expect(page.getByText(/^Source: .*\/charts\/cm-to-inch$/)).toBeVisible();
  for (const hidden of [page.getByRole("banner"), page.getByRole("contentinfo"), page.getByRole("button", { name: "Print / Save as PDF" })]) await expect(hidden).toBeHidden();
  expect(errors).toEqual([]);
});

test("every chart prints on one A4 page", async ({ page }) => {
  await open(page, "/charts");
  const paths = [...new Set((await hrefsIn(page.getByRole("main"))).filter((h) => h.startsWith("/charts/")))];
  expect(paths).toHaveLength(21);
  for (const path of paths) {
    await page.goto(path);
    const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page[^s]/g), path).toHaveLength(1);
  }
});

test("widgets: framed by another site they convert, load nothing else and set no cookies", async ({ page, baseURL, context }) => {
  const requests = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  // A real server on another origin (Chrome blocks made-up outside hosts from framing localhost).
  const host = createServer((_, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(`<link rel="icon" href="data:,"><iframe src="${baseURL}/embed/marla-to-sq-ft" width="320" height="260"></iframe>`);
  }).listen(0, "127.0.0.1");
  await once(host, "listening");
  await page.goto(`http://127.0.0.1:${host.address().port}/`);
  const w = page.frameLocator("iframe");
  await w.getByLabel("Value").fill("5");
  await expect(w.getByRole("status")).toHaveText("1,361.25sq ft");
  await w.getByLabel("Marla size").selectOption("250");
  await expect(w.getByRole("status")).toHaveText("1,250sq ft");
  await w.getByRole("button", { name: "Swap units" }).click();
  await expect(w.getByRole("status")).toHaveText("0.02marla");
  await w.getByLabel("Value").fill("abc");
  await expect(w.getByRole("status")).toContainText("Please enter a number");
  await expect(w.getByRole("link")).toHaveText("Unitrify");
  expect(await page.frames()[1].evaluate(() => document.documentElement.scrollHeight <= 260)).toBe(true);
  expect([...new Set(requests)].sort()).toEqual(["/", "/embed/marla-to-sq-ft"]);
  expect(await context.cookies()).toEqual([]);
  host.close();
});

test("framing and robots headers: only /embed/* may be framed, and it is noindex", async ({ request }) => {
  for (const path of ["/embed/kg-to-lbs", "/embed/feet-to-cm"]) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect(r.headers()["content-security-policy"], path).toContain("frame-ancestors *");
    expect(r.headers()["x-frame-options"], path).toBeUndefined();
    expect(r.headers()["x-robots-tag"], path).toContain("noindex");
    expect(await r.text()).toContain('<meta name="robots" content="noindex, nofollow">');
  }
  for (const path of ["/", "/length/cm-to-inch", "/charts", "/charts/cm-to-inch", "/widgets"]) {
    const h = (await request.get(path)).headers();
    expect(h["x-frame-options"], path).toBe("SAMEORIGIN");
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'self'");
  }
  expect((await request.get("/embed/usd-to-pkr")).status()).toBe(404);
  expect((await request.get("/charts/usd-to-pkr")).status()).toBe(404);
  expect(await (await request.get("/robots.txt")).text()).not.toContain("Disallow");
});

test("converter pages: chart link and a closed widget box; pages without them are unchanged", async ({ page }) => {
  await open(page, "/length/cm-to-inch");
  await expect(page.getByRole("link", { name: "Printable chart" })).toHaveAttribute("href", "/charts/cm-to-inch");
  const box = page.locator("[data-page-extras] details");
  await expect(box.locator("pre")).toBeHidden();
  await box.locator("summary").click();
  await expect(box.locator("pre")).toContainText("/embed/cm-to-inch");
  await expectNoHorizontalScroll(page);
  await open(page, "/length/mm-to-inches");
  await expect(page.locator("[data-page-extras]")).toHaveCount(0);
});

// ------------------------------------------------------ keywords and rates on the rendered pages

test("keyword pages: every phrase is on the page, none more than 3 times", async ({ page }) => {
  test.setTimeout(240_000);
  const { KEYWORD_PAGES, countPhrase } = await import("../keyword-pages.js");
  const problems = [];
  for (const [path, phrases] of Object.entries(KEYWORD_PAGES)) {
    await page.goto(path);
    // The page's own text: without breadcrumbs, links to other pages and the widget code box.
    const text = await page.evaluate(() => {
      const main = document.querySelector("main").cloneNode(true);
      for (const el of main.querySelectorAll("nav, [data-page-extras], select, script, li a")) el.remove();
      for (const el of main.querySelectorAll("h1, h2, h3, p, li, td, th")) el.append(" | ");
      return main.textContent;
    });
    const head = `${await page.title()} | ${await page.locator('meta[name="description"]').getAttribute("content")}`;
    for (const phrase of phrases) {
      const n = countPhrase(text, phrase);
      if (n > 3) problems.push(`${path}: "${phrase}" ${n} times`);
      if (n + countPhrase(head, phrase) === 0) problems.push(`${path}: "${phrase}" is missing`);
    }
  }
  expect(problems).toEqual([]);
});

test("every currency page: update time, margin note, attribution, common amounts", async ({ request }) => {
  const { CURRENCY_PAGES } = await import("../../lib/tools.js");
  const { coversMargin, tableAmounts } = await import("../../lib/currency.js");
  const { updatedUtc } = await (await request.get("/api/rates")).json();
  const iso = new Date(updatedUtc).toISOString();
  for (const path of ["/currency-converter", ...CURRENCY_PAGES.map((p) => `/currency-converter/${p.slug}`)]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain("data-rates-note");
    expect(html, path).toContain(`dateTime="${iso}"`);
    expect(html, path).toContain("so cash rates can differ slightly");
    expect(html, path).toContain('<a href="https://www.exchangerate-api.com"');
    const faqs = JSON.parse([...html.matchAll(/ld\+json">(.*?)<\/script>/g)].map((m) => m[1]).find((j) => j.includes('"FAQPage"')));
    expect(coversMargin(faqs.mainEntity.map((q) => ({ answer: q.acceptedAnswer.text }))), path).toBe(true);
    const p = CURRENCY_PAGES.find((x) => path.endsWith(x.slug));
    if (p) expect(html.split("<tbody>")[1].split("</tbody>")[0].split("<tr").length - 1, path).toBe(tableAmounts(p.from).length);
    expect(html.replace(/<script[\s\S]*?<\/script>/g, ""), path).not.toMatch(/\{\d+ [A-Z]{3}>|\{date\}|NaN/);
  }
});

// ------------------------------------------------------ SEO + GEO additions

test("every sitemap page: one h1, no repeated headings, valid JSON-LD with Organization and WebPage", async ({ request }) => {
  test.setTimeout(240_000);
  const { siteEntries } = await import("../../lib/site-urls.js");
  const { countPhrase } = await import("../keyword-pages.js");
  const problems = [];
  for (const { path, page: data } of siteEntries()) {
    const html = await (await request.get(path)).text();
    if ((html.match(/<h1[ >]/g) ?? []).length !== 1) problems.push(`${path}: not one h1`);
    const headings = [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    if (new Set(headings).size !== headings.length) problems.push(`${path}: repeated heading`);

    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const of = (type) => blocks.filter((b) => b["@type"] === type);
    if (of("Organization").length !== 1) problems.push(`${path}: Organization`);
    const pages = blocks.filter((b) => /^(Web|About|Contact)Page$/.test(b["@type"]));
    if (pages.length !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(pages[0].dateModified)) problems.push(`${path}: WebPage`);
    if (of("BreadcrumbList").length !== (path === "/" ? 0 : 1)) problems.push(`${path}: BreadcrumbList`);
    const hasFaqs = /Frequently asked questions<|Questions about this chart</.test(html);
    if (of("FAQPage").length !== (hasFaqs ? 1 : 0)) problems.push(`${path}: FAQPage`);
    if (/noindex/.test(html.match(/<meta name="robots"[^>]*>/)?.[0] ?? "")) problems.push(`${path}: noindex`);

    // The page's own text, without links to other pages, menus and code boxes.
    const text = html
      .match(/<main[\s\S]*<\/main>/)[0]
      .replace(/<(nav|script|select|details)[\s\S]*?<\/\1>/g, " ")
      .replace(/<li[^>]*>(?:(?!<\/li>)[\s\S])*?<a [\s\S]*?<\/li>/g, " | ")
      .replace(/<!-- -->/g, "")
      .replace(/<\/(h1|h2|h3|p|li|td|th|dt|dd)>/g, " | ")
      .replace(/<[^>]+>/g, "");
    const n = countPhrase(text, data.keywords.primary);
    if (n > 3) problems.push(`${path}: "${data.keywords.primary}" ${n} times`);
  }
  expect(problems).toEqual([]);
});

test("converter page: answer sentence, live working without layout shift, two-column table, other units, unit notes", async ({ page }) => {
  await open(page, "/length/cm-to-inch");
  await expect(page.locator("h1 + [data-quick-answer]")).toHaveText("1 centimeter = 0.3937 inches; to convert, divide cm by 2.54.");
  const working = page.locator("[data-working]");
  const below = page.locator("[data-page-extras]");
  const top = async () => (await below.boundingBox()).y;
  const before = await top();
  await page.getByLabel("Enter value").fill("25");
  await expect(working).toHaveText("25 cm ÷ 2.54 = 9.8425 in");
  expect(await top()).toBe(before);
  await page.getByLabel("Enter value").fill("");
  await expect(working).toHaveText("");
  expect(await top()).toBe(before);
  await page.getByLabel("Enter value").fill("10");
  await page.getByRole("button", { name: "Swap units" }).click();
  await expect(working).toHaveText("10 in × 2.54 = 25.4 cm");

  const tables = page.locator("main table:has(caption)");
  await expect(tables).toHaveCount(2);
  const [a, b] = [await tables.nth(0).boundingBox(), await tables.nth(1).boundingBox()];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2); // side by side, on phones too
  await expect(page.getByRole("row", { name: "37 14.5669", exact: true })).toBeVisible();

  const other = page.locator("[data-other-units]");
  await expect(other.getByRole("heading")).toHaveText("1 centimeter in other units");
  await expect(other.getByRole("link", { name: "Millimeter" })).toHaveAttribute("href", "/length/cm-to-mm");
  await expect(page.locator("[data-unit-info] h3")).toHaveText(["Centimeter (cm)", "Inch (in)"]);
  await expect(page.locator("[data-reviewed-by]")).toHaveText("Reviewed by Kamran Ashraf, founder");
  await expect(page.locator("[data-reviewed-by] a")).toHaveAttribute("href", "/about");
  await expectNoHorizontalScroll(page);
});

test("long tables on the top pages match the engine and never scroll sideways", async ({ page }) => {
  test.setTimeout(240_000);
  const { TABLE_VALUES } = await import("../../lib/table-values.js");
  const { getPageBySlug, pageUrl } = await import("../../lib/pages.js");
  const { convert } = await import("../../lib/convert.js");
  const { formatResult } = await import("../../lib/engine.js");
  for (const slug of Object.keys(TABLE_VALUES)) {
    const p = getPageBySlug(slug);
    await page.goto(pageUrl(p));
    const rows = await page.locator("main table:has(caption)").evaluateAll((ts) =>
      ts.slice(0, 2).flatMap((t) => [...t.tBodies[0].rows].map((r) => [...r.cells].slice(0, 2).map((c) => c.textContent)))
    );
    const expected = [...new Set(TABLE_VALUES[slug])].sort((a, b) => a - b);
    expect(rows.map((r) => r[0]), slug).toEqual(expected.map(formatResult));
    expect(rows.map((r) => r[1]), slug).toEqual(expected.map((n) => formatResult(convert(n, p.from, p.to, p.unitCategory))));
    await expectNoHorizontalScroll(page);
    for (const t of await page.locator("main table:has(caption)").all()) {
      const fits = await t.evaluate((el) => el.getBoundingClientRect().right <= el.closest("main").getBoundingClientRect().right - 15);
      expect(fits, `${slug}: table runs past the page margin`).toBe(true);
    }
  }
});

test("chart picture: lazy on the chart and converter page, and the og:image of the chart", async ({ page, request }) => {
  for (const path of ["/charts/cm-to-inch", "/length/cm-to-inch"]) {
    await open(page, path);
    const img = page.locator('img[src="/chart-images/cm-to-inch.png"]');
    await expect(img).toHaveAttribute("loading", "lazy");
    await expect(img).toHaveAttribute("alt", /^CM to Inches conversion chart with 100 rows/);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => el.naturalWidth)).toBe(1000);
  }
  await page.goto("/charts/cm-to-inch");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/chart-images\/cm-to-inch\.png$/);
  expect((await request.get("/chart-images/cm-to-inch.png")).headers()["content-type"]).toBe("image/png");
});

test("homepage: about text, 5 FAQs with data, one Popular heading", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { name: "Popular", exact: true })).toHaveCount(1);
  const words = (await page.locator("[data-home-about]").innerText()).split(/\s+/).length;
  expect(words).toBeGreaterThan(330);
  expect(words).toBeLessThan(480);
  await expect(page.locator("[data-home-about]").getByRole("link", { name: "how we verify conversions" })).toHaveAttribute("href", "/how-we-verify");
  await expect(page.locator("main h3", { hasText: "?" })).toHaveCount(5);
  await expectNoHorizontalScroll(page);
});

test("about page: founder bio and Person data", async ({ page }) => {
  await open(page, "/about");
  await expect(page.getByRole("heading", { name: "Who is behind it" })).toBeVisible();
  const person = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse).find((b) => b["@type"] === "Person");
  expect(person.worksFor["@id"]).toMatch(/#organization$/);
});

test("currency page: inverse rate, popular pairs from the same rates, 30-day chart", async ({ page, request }) => {
  const { convertCurrency, formatMoney } = await import("../../lib/currency.js");
  const { CURRENCY_PAGES } = await import("../../lib/tools.js");
  const { rates } = await (await request.get("/api/rates")).json();
  await open(page, "/currency-converter/aed-to-pkr");
  const rate = (from, to) => formatMoney(convertCurrency(1, from, to, rates));
  await expect(page.locator("h1 + p")).toHaveText(`1 AED = ${rate("AED", "PKR")} PKR, and 1 PKR = ${rate("PKR", "AED")} AED`);
  const pairs = page.locator("[data-popular-pairs]");
  await expect(pairs.locator("tbody tr")).toHaveCount(CURRENCY_PAGES.length);
  await expect(pairs.getByRole("row").filter({ hasText: "USD/PKR" })).toContainText(rate("USD", "PKR"));
  await expect(pairs.locator("a")).toHaveCount(CURRENCY_PAGES.length - 1);

  const chart = page.getByRole("img", { name: /^Line chart of 1 AED in PKR/ });
  await chart.scrollIntoViewIfNeeded();
  const days = (await chart.locator("polyline").getAttribute("points")).split(" ").length;
  expect(days).toBeGreaterThanOrEqual(20);
  expect(days).toBeLessThanOrEqual(30);
  const label = page.locator("figure p").first();
  const latest = await label.textContent();
  await chart.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(label).not.toHaveText(latest);
  await expectNoHorizontalScroll(page);
});
