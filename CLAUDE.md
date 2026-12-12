@AGENTS.md

# Project

Unitrify (unitrify.com), a unit converter website. Main focus: Pakistani land units (marla, kanal,
acre, murabba), plus common conversions (length, weight, temperature, area,
volume).

- Pakistan first; other countries later under `/in/`, `/uk/` URL prefixes.
- Pakistani pages have no prefix, e.g. `/zameen/marla-to-sq-ft`.

# Code rules

- Next.js App Router, JavaScript only. Never use TypeScript.
- All units and conversion factors live only in `lib/categories/` (one file
  per category, registered in `lib/categories/index.js`). `lib/units.js` is
  only a thin wrapper for older imports.
- Units have a `kind`: `"linear"` (base = value × factor), `"affine"`
  (base = value × factor + offset) or `"inverse"` (base = factor ÷ value).
- Never change a conversion factor without telling the user the old and new value.
- Every unit has a country tag: `"global"` or a country code such as `"pk"`.
- Every page must be statically generated (good for SEO).
- Site name comes only from `SITE_NAME` in `lib/config.js` ("Unitrify"), the email only
  from `CONTACT_EMAIL` (info@unitrify.com). Never hardcode either.
- All website text is in English only. No Urdu or Roman Urdu text anywhere
  on the site. Local unit names (marla, kanal, murabba, tola, maund) stay as
  they are.
- Ask the user before installing any new package.
- Work in small steps. After each step, explain in simple words what changed
  and how the user can check it.

# Design rules (calm, modern, aesthetic, but simple)

Colours are defined as theme tokens in `app/globals.css`. Use the tokens
(e.g. `bg-page`, `text-ink`, `bg-accent`), never raw hex values in components.

| Token          | Value     | Use                          |
| -------------- | --------- | ---------------------------- |
| `page`         | `#FAFAF7` | Page background (warm off-white) |
| `subtle`       | `#F4F3EF` | Footer background (light tint) |
| `surface`      | `#FFFFFF` | Cards                        |
| `line`         | `#E7E5E0` | 1px card / divider borders   |
| `field`        | `#8C8882` | Input, select, button outlines (3:1+) |
| `ink`          | `#1F2937` | Main text (dark slate)       |
| `muted`        | `#676D7B` | Secondary text               |
| `accent`       | `#0F766E` | The one accent (deep green)  |
| `accent-hover` | `#115E59` | Accent hover                 |
| `accent-tint`  | `#E6F2EF` | Highlights                   |

- Cards: white, 1px `line` border, very light shadow (`shadow-card`).
- Form fields and buttons: 1px `field` border (WCAG 1.4.11 needs 3:1).
- Rounded corners: 12px on inputs and buttons (`rounded-control`), 16px on
  cards (`rounded-card`).
- Font: Inter via `next/font` for everything.
- Lots of white space. Max content width about 768px (`max-w-3xl`), centred.
- The converter result is the hero: large, bold, easy to copy.
- No popups, no clutter, no more than one accent colour on a screen.
- Mobile first: big touch targets (min 44px), everything readable on a phone.
- Subtle transitions only (150ms), no flashy animations.
- Icons: lucide-react line icons in the accent colour, one per category/tool/group (`components/ConverterIcon.js`, server only).
- Display text uses US spelling (liter, meter); British spellings stay as aliases and keywords. Scientific numbers show as "1 × 10⁻⁶" (`prettyNumber`), copy buttons copy the plain number.

# Project status

- Worldwide converter: 76 unit categories in 10 groups + tools; Pakistani land (`/zameen`) stays a strong category.
- `lib/categories/`: one file per category + `index.js` registry (`GROUPS`); `helpers.js` builds units. Kinds: `linear`, `affine`, `inverse` (0 → null).
- Category extras: `buildUnits(options)` + `hasMarlaStandard` (land) or `option` (typography base font, shown by `UnitOptionPicker`); `note` (radiology disclaimer); `searchAliases`.
- `lib/convert.js`: engine (`convert`, `formatSmart`); `lib/units.js` legacy wrapper; `"area"` falls back to `zameen`.
- `lib/categories.js`: category page text + FAQs (server only). `lib/site-pages.js`: home/about/contact/privacy meta.
- Pair pages: `lib/pages.js` + `pages-common.js`, `pages-technical.js`, `pages-electric.js`, `pages-science.js` → `PAGES`, rendered by `app/[category]/[slug]`.
- Tools: `lib/tools.js` (case, number, currency + pair pages); logic in `lib/text-case.js`, `number-base.js`, `roman.js`, `currency.js`, `download-time.js`, `sound-pressure.js`.
- Groups: `lib/groups.js` (names, page text, items, `groupCrumbFor`, `menuGroups`) → `/converters` (HTML sitemap) and `/converters/<group>`, header menu, homepage, footer, breadcrumbs (Home › Group › Category › Page).
- Header: `AllConvertersMenu` (desktop columns, phone full-screen accordion; Esc, focus trap). Search loads `/search-index.json` (route handler, prerendered) on first focus; matching in `lib/search-match.js`.
- Smart search: `lib/search/parseQuery.js` (pure parser: numbers, feet-inches, units, currencies, typos, Roman Urdu fillers) + `lib/search/answers.js` (answers via `lib/engine.js`). Data: `/search-units.json` (built from the registry) and `/api/rates` (our cached rates). Answer links add `?v=&from=&to=`, read by `Converter`/`CurrencyConverter` after load (`lib/url-prefill.js`).
- Currency: `lib/currency-rates.js` `getRates()` (`"use cache: remote"`, one shared entry, pages revalidate after 1 h) reads open.er-api.com; runtime failure keeps the last good page and date; build failure uses the live site's `/api/rates`, else a short message. Never hand-write rates: FAQ text uses `{100 AED>PKR}` / `{date}` placeholders (`fillRates`). `RatesAttribution` (one line: provider time in the visitor's zone, margin tooltip, link) on every rates page; table rows from `tableAmounts(from)`.
- Dynamic routes use `ensureStatic = "navigation"` + `instant = false` (real 404s, fully prerendered).
- Keyword rule: primary in title or h1, once in the description; 2-4 secondary; primary unique. Titles < 60 (`buildTitle`), descriptions 110-155, unique.
- Key pages: `lib/popular.js` (22 most-searched pages → footer "Popular", homepage, `byPopularity` order on category hubs). Footer "Converters" links only /converters + everyday groups/hubs.
- Key search phrases per page: `tests/keyword-pages.js` (primary in title, h1 and once in the description; no phrase more than 3 times on the rendered page).
- `lib/related-categories.js`: "Related categories" block on category pages with few inlinks (4-6 same group + 1-2 from a related group).
- Related rule: same category first, then same group, then `"/<category>"`; never an unrelated category.
- Tests: `npm test` (Vitest, `tests/*.test.js`; `reference.test.js` is an independent NIST table for every unit). `npm run test:e2e` builds and runs Playwright (`tests/e2e/*.e2e.js`, desktop 1280px + phone 375px). Open findings and decisions: `REVIEW.md`.
- Client components never import the unit registry: pages pass `categoryData(id)` (`lib/category-data.js`) and components use `lib/engine.js`.
- SEO: every sitemap page has `keywords` (primary unique site-wide); `lib/site-urls.js` lists all pages for the sitemap with real dates (`updated` ?? `added`; set `updated` when content changes). Non-production hosts get `X-Robots-Tag: noindex` (next.config.mjs). Verification codes and IndexNow come from env (see .env.example); `npm run indexnow` after a deploy.
- Google Analytics 4: `components/CookieConsent.js` + `lib/consent.js` (basic consent mode: nothing from Google before "Accept"; Consent Mode v2 defaults all denied; banner Accept/Reject in localStorage `unitrify-consent`; footer "Cookie settings"). Only with `NEXT_PUBLIC_GA_ID` and only on the `NEXT_PUBLIC_SITE_URL` host; after Accept, gtag.js loads at once, or on later visits after first interaction or ~4 s idle; Reject sets `ga-disable-<ID>`.
- Charts: `lib/charts.js` (21 printable charts, values from the engine) → `/charts`, `/charts/<slug>` (`print.css`: one A4 page). Widgets: `lib/widgets.js` + `lib/embed-html.js` + `lib/embed-client.js` → `/embed/<slug>` (route handler, self-contained HTML with `lib/engine.js` inlined; noindex, not in the sitemap, the only routes that may be framed) and `/widgets`. `PageExtras` adds both to converter pages. No currency pages in either; copied code links with the brand name only.
- Converter pages: `lib/quick-answer.js` builds the sentence under the h1 (`page.quickAnswer` is now only the hint on cards); `conversionStep`/`workingText` in `lib/engine.js` give the working under the result; `lib/table-values.js` holds the 1-100 tables of the 30 top pages; `lib/unit-info.js` the "About these units" texts; `lib/other-units.js` the "1 cm in other units" rows.
- Chart pictures: `npm run chart-images` (needs a build and Chrome, `PW_CHANNEL=chrome`) writes `public/chart-images/*.png` and `lib/chart-images.json`; a test fails when chart data changed without new pictures.
- JSON-LD: Organization in the root layout, WebPage + BreadcrumbList from `Breadcrumbs` (title, date via `lib/page-schema.js`), Person on /about. Founder and public profiles in `lib/config.js`.
- Currency pages also show the inverse rate, `PopularPairsTable` (same rates) and a 30-day chart from `lib/currency-history.js` (fawazahmed0/exchange-api, one cached file per day, hidden when fewer than 20 days).
- Links: `lib/link-check.js` fetches every internal `<a href>` of every sitemap page (no undefined/null, 200, no redirect); runs in `npm run test:e2e` (`tests/e2e/links.e2e.js`) and on the live site with `npm run check-links -- https://unitrify.com`. Tool page URLs only via `toolPageUrl()` (throws without a tool).
- Known: 404 pages render their content on the client (Next.js shell).
- Simple pages (About, How we verify, Contact, Privacy) use `SimplePage` (h1 + intro + card) and `SimpleSection` (lucide icon headings). Contact form: `components/ContactForm.js` + `lib/contact.js` (shared rules) + `app/api/contact/route.js` (nodemailer, env SMTP_* and CONTACT_TO; honeypot, 3 s minimum, 5 per 10 min per IP; `CONTACT_FAKE_SEND=1` in e2e only).
- Depth: `lib/page-depth.js` adds usage/examples/tables/FAQs (pairs), steps/worked (number pages) and `about` (categories), merged by URL; `relatedSlugsFor` tops related links up to 5 (category, then group). Audit notes in REVIEW.md.
- Trust: `/how-we-verify` (counts read from the registry); `SourceLine` ends every category and pair page (date = `lastModifiedOf`, also WebApplication `dateModified`); optional `extra: { heading, text }` section on pair pages and groups; `LandUnitsDiagram` on /zameen.
