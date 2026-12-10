// Most-searched pages, shared by the footer, the homepage and the category hubs.
// URLs always come from the page data, so a link can never point to a missing page.
import { getPage, pageUrl } from "./pages.js";
import { TOOL_PAGES, toolPageUrl } from "./tools.js";

// The 22 key pages, most searched first: [category, slug, short footer label].
const KEY = [
  ["weight", "kg-to-lbs", "kg to lbs"],
  ["weight", "lbs-to-kg", "lbs to kg"],
  ["length", "cm-to-inch", "cm to inches"],
  ["length", "inch-to-cm", "inches to cm"],
  ["length", "feet-to-cm", "feet to cm"],
  ["length", "cm-to-feet", "cm to feet"],
  ["length", "meter-to-feet", "meters to feet"],
  ["length", "km-to-miles", "km to miles"],
  ["length", "miles-to-km", "miles to km"],
  ["length", "cm-to-m", "cm to m"],
  ["length", "m-to-cm", "m to cm"],
  ["temperature", "celsius-to-fahrenheit", "Celsius to Fahrenheit"],
  ["temperature", "fahrenheit-to-celsius", "Fahrenheit to Celsius"],
  ["volume", "cups-to-ml", "cups to ml"],
  ["weight", "ounces-to-grams", "ounces to grams"],
  ["data-storage", "gb-to-tb", "GB to TB"],
  ["speed", "mph-to-kph", "mph to km/h"],
  ["pressure", "psi-to-bar", "psi to bar"],
  ["currency-converter", "usd-to-pkr", "USD to PKR"],
  ["zameen", "marla-to-sq-ft", "marla to sq ft"],
  ["zameen", "kanal-to-marla", "kanal to marla"],
  ["zameen", "sq-ft-to-marla", "sq ft to marla"],
];

// Further pages in rough order of search demand; hubs list these next.
const NEXT = [
  "length/inches-to-feet", "length/feet-to-inches", "length/feet-to-meters", "length/mm-to-inches",
  "length/inches-to-mm", "length/mm-to-cm", "length/cm-to-mm",
  "weight/grams-to-ounces", "weight/pounds-to-ounces", "weight/ounces-to-pounds", "weight/grams-to-kg",
  "weight/tola-to-gram", "weight/gram-to-tola",
  "temperature/celsius-to-kelvin", "temperature/kelvin-to-celsius",
  "volume/ml-to-cup", "volume/litre-to-gallon", "volume/gallons-to-liters",
  "speed/kph-to-mph", "speed/kmh-to-ms", "speed/ms-to-kmh",
  "data-storage/tb-to-gb", "data-storage/mb-to-gb", "data-storage/gb-to-mb",
  "pressure/bar-to-psi", "pressure/psi-to-kpa", "pressure/kpa-to-psi",
  "area/sq-ft-to-sq-meter", "area/acres-to-square-feet", "area/square-feet-to-acres",
  "time/hours-to-minutes", "time/minutes-to-hours",
  "zameen/kanal-to-sq-ft", "zameen/marla-to-kanal", "zameen/acre-to-kanal", "zameen/marla-to-sq-yard",
];

/** The 22 key pages as { href, label, h1 }. */
export function keyPages() {
  return KEY.map(([category, slug, label]) => {
    if (category === "currency-converter") {
      const t = TOOL_PAGES.find((p) => p.slug === slug);
      return t && { href: toolPageUrl(t), label, h1: t.h1 };
    }
    const p = getPage(category, slug);
    return p && { href: pageUrl(p), label, h1: p.h1 };
  }).filter(Boolean);
}

/** The key converter pages as page objects, without the currency page (its rates change daily). */
export const keyConverters = () =>
  KEY.filter(([category]) => category !== "currency-converter").map(([category, slug]) => getPage(category, slug)).filter(Boolean);

const RANK = new Map([...KEY.map(([c, s]) => `${c}/${s}`), ...NEXT].map((key, i) => [key, i]));

/** Pair pages sorted most popular first; pages not ranked keep their order after the ranked ones. */
export function byPopularity(pages) {
  const rank = (p) => RANK.get(`${p.category}/${p.slug}`) ?? Infinity;
  return pages.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map(({ p }) => p);
}
