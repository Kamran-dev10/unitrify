// Free embeddable converters: which pages have one, and the code people copy.
// Server only. The widget itself is built by lib/embed-html.js.
import { SITE_NAME } from "./config.js";
import { PAGES } from "./pages.js";
import { keyConverters } from "./popular.js";
import { groupByCategory } from "./charts.js";
import { absoluteUrl } from "./schema.js";

// Widgets besides the key pages in lib/popular.js. No currency pages: widgets never load rates.
const MORE = [
  "minutes-to-hours",
  "seconds-to-minutes",
  "grams-to-kg",
  "nm-to-ft-lbs",
  "mbps-to-mb-s",
  "kj-to-kcal",
  "kpa-to-psi",
  "cm-to-mm",
  "mb-to-gb",
];

// "CM to Inches Converter" -> "CM to Inches"; "Mbps to MB/s (Megabits ...)" -> "Mbps to MB/s"
const shortName = (page) => page.h1.replace(/\s*\(.*\)$/, "").replace(/ Converter$/, "");

export const WIDGETS = [...new Set([...keyConverters(), ...MORE.map((slug) => PAGES.find((p) => p.slug === slug)).filter(Boolean)])].map(
  (page) => ({ slug: page.slug, name: shortName(page), page })
);

export const getWidget = (slug) => WIDGETS.find((w) => w.slug === slug) ?? null;

export const widgetGroups = () => groupByCategory(WIDGETS, (w) => w.page.category);

// The only link in the copied code uses the brand name, never keywords.
export function embedCode({ slug, name }) {
  return `<iframe src="${absoluteUrl(`/embed/${slug}`)}" width="100%" height="260" style="border:0;max-width:480px" loading="lazy" title="${name} converter"></iframe>
<p style="font-size:12px">Powered by <a href="${absoluteUrl("/")}">${SITE_NAME}</a></p>`;
}

export const chartShareCode = (slug) => `<a href="${absoluteUrl(`/charts/${slug}`)}">${SITE_NAME}</a>`;

export const WIDGETS_PAGE = {
  path: "/widgets",
  h1: "Free Unit Converter Widgets",
  title: "Free Unit Converter Widgets for Your Website",
  keywords: { primary: "unit converter widgets", secondary: ["copy the code", "no cookies"] },
  description: "Free unit converter widgets for any website: length, weight, temperature, time, pressure, land and more. Copy the code, paste it, done. No sign-up.",
  added: "2026-12-10",
};
