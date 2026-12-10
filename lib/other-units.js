// "1 centimeter in other units": which 5-6 units a converter page shows.
// Units with their own page from the same starting unit come first (so the row
// can link to it), then the everyday units of the category. Server only.
import { convertUnits, formatDisplay } from "./engine.js";
import { getUnits } from "./convert.js";
import { PAGES, pageUrl } from "./pages.js";
import { byPopularity } from "./popular.js";

const MAX = 6;

// The units people use most, per category; other categories use their own order.
const COMMON = {
  length: ["mm", "cm", "m", "km", "inch", "foot", "yard", "mile"],
  weight: ["g", "kg", "ounce", "pound", "mg", "stone", "tonne", "tola"],
  temperature: ["celsius", "fahrenheit", "kelvin", "rankine", "reaumur"],
  area: ["sq-m", "sq-ft", "sq-yd", "acre", "hectare", "sq-in", "sq-km"],
  volume: ["ml", "litre", "us-cup", "us-fl-oz", "us-tablespoon", "us-teaspoon", "us-gallon", "us-pint"],
  speed: ["km-h", "mph", "m-s", "knot", "ft-s"],
  power: ["w", "kw", "hp", "btu-h", "hp-metric", "mw"],
  pressure: ["psi", "bar", "kpa", "atm", "mmhg", "mpa", "pa"],
  energy: ["kj", "kcal", "j", "wh", "kwh", "btu", "cal"],
  force: ["n", "lbf", "kgf", "kn", "dyne", "ozf"],
  time: ["s", "min", "h", "day", "week", "month", "year"],
  "data-storage": ["mb", "gb", "tb", "kb", "gib", "mib", "tib"],
  "data-transfer": ["mbps", "mb-s", "gbps", "kbps", "kb-s", "mib-s"],
  torque: ["n-m", "lbf-ft", "lbf-in", "kgf-m", "n-cm", "kgf-cm"],
  flow: ["l-s", "l-min", "m3-h", "gpm", "cfm", "cusec"],
  angle: ["deg", "rad", "grad", "turn", "arcmin", "mrad"],
};

/** [{ unit, text, href }] for 1 `from` unit of a pair page; [] when the page has no such table. */
export function otherUnits(page) {
  if (page.tool === "plot" || page.tool === "plot-size") return [];
  const units = getUnits(page.unitCategory);
  const from = units.find((u) => u.id === page.from);
  const value = (id) => convertUnits(1, from, units.find((u) => u.id === id));
  const linked = new Map(
    byPopularity(PAGES.filter((p) => p.unitCategory === page.unitCategory && p.category === page.category && p.from === page.from && !p.tool?.startsWith("plot")))
      .map((p) => [p.to, pageUrl(p)])
  );
  const usable = (id) => id !== page.from && id !== page.to && units.some((u) => u.id === id) && value(id) !== null;
  // Values a person can picture first, then whatever is left.
  const readable = (id) => Math.abs(value(id)) >= 0.001 && Math.abs(value(id)) < 1e7;
  const rest = [...(COMMON[page.unitCategory] ?? []), ...units.map((u) => u.id)];
  const ids = [...new Set([...linked.keys(), ...rest.filter((id) => usable(id) && readable(id)), ...(COMMON[page.unitCategory] ?? []), ...units.map((u) => u.id)])];
  return ids.filter(usable).slice(0, MAX).map((id) => ({
    unit: units.find((u) => u.id === id),
    text: formatDisplay(value(id)),
    href: linked.get(id) ?? null,
  }));
}
