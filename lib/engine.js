// The conversion engine without the unit registry. Safe to import in the
// browser: it has no imports, so a page only ships the units it is given.
//
// "data" is a category's unit data: either a registry category (with
// units / buildUnits, used on the server and in tests) or the small
// serialisable object from lib/category-data.js (units, option, variants),
// which server pages pass to client components.

// Turns raw input into a number, or null if it is not a usable number.
export function toNumber(value, allowNegative) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (n < 0 && !allowNegative) return null;
  return n;
}

// One unit -> the category's base unit. Returns null when not possible
// (inverse units have no value for 0).
export function toBase(value, unit) {
  switch (unit.kind) {
    case "linear":
      return value * unit.factor;
    case "affine":
      return value * unit.factor + unit.offset;
    case "inverse":
      return value === 0 ? null : unit.factor / value;
    default:
      return null;
  }
}

// Base unit -> one unit.
export function fromBase(base, unit) {
  switch (unit.kind) {
    case "linear":
      return base / unit.factor;
    case "affine":
      return (base - unit.offset) / unit.factor;
    case "inverse":
      return base === 0 ? null : unit.factor / base;
    default:
      return null;
  }
}

// Convert a number between two unit objects through the base unit.
export function convertUnits(n, fromUnit, toUnit) {
  const base = toBase(n, fromUnit);
  if (base === null || !Number.isFinite(base)) return null;
  const result = fromBase(base, toUnit);
  return result === null || !Number.isFinite(result) ? null : result;
}

// Units of a category for the given options, e.g. { marlaSize: 250 }.
export function unitsFor(data, options = {}) {
  if (!data) return [];
  if (typeof data.buildUnits === "function") return data.buildUnits(options);
  const key = data.option?.key;
  if (key && data.variants) {
    return data.variants[String(options[key] ?? data.option.defaultValue)] ?? data.units;
  }
  return data.units;
}

// convertWith(lengthData, 1, "inch", "cm") -> 2.54. Same rules as convert().
export function convertWith(data, value, fromId, toId, options = {}) {
  if (!data) return null;
  const n = toNumber(value, Boolean(data.allowNegative));
  if (n === null) return null;
  const units = unitsFor(data, options);
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return null;
  return convertUnits(n, from, to);
}

// A friendly message for input that cannot be converted, or "" if fine (or empty).
export function inputMessageFor(value, allowNegative) {
  if (value === null || value === undefined || String(value).trim() === "") return "";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Please enter a number, like 5 or 2.5.";
  if (n < 0 && !allowNegative) return "Please enter a number that is 0 or more.";
  return "";
}

// Plot area from length and width in feet, with land unit data.
export function plotAreaWith(landData, lengthFt, widthFt, options = {}) {
  const length = toNumber(lengthFt, false);
  const width = toNumber(widthFt, false);
  if (length === null || width === null) return null;

  const sqFt = length * width;
  const to = (id) => convertWith(landData, sqFt, "sq-ft", id, options);
  return { sqFt, marla: to("marla"), kanal: to("kanal"), sqYd: to("sq-yd") };
}

// Feet and inches together -> cm, with length unit data.
// An empty field counts as 0, but at least one field must have a number.
export function feetInchesToCmWith(lengthData, feet, inches) {
  const feetEmpty = feet === undefined || feet === null || String(feet).trim() === "";
  const inchesEmpty = inches === undefined || inches === null || String(inches).trim() === "";
  if (feetEmpty && inchesEmpty) return null;

  const cmFromFeet = feetEmpty ? 0 : convertWith(lengthData, feet, "foot", "cm");
  const cmFromInches = inchesEmpty ? 0 : convertWith(lengthData, inches, "inch", "cm");
  if (cmFromFeet === null || cmFromInches === null) return null;
  return cmFromFeet + cmFromInches;
}

const formatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});

// formatResult(1361.25) -> "1,361.25"
// At most 4 decimals, no trailing zeros, thousands separators.
export function formatResult(number) {
  if (number === null || number === undefined || !Number.isFinite(number)) {
    return "";
  }
  const text = formatter.format(number);
  // Avoid showing "-0" for tiny negative results that round to zero.
  return text === "-0" ? "0" : text;
}

// A value in a small unit as whole big units plus what is left over:
// formatCompound(70, 12, "ft", "in", 2) -> "5 ft 10 in". The leftover keeps
// up to `decimals` decimals and rolls over (11.999 in -> next foot).
export function formatCompound(small, perBig, bigSymbol, smallSymbol, decimals) {
  if (small === null || small === undefined || !Number.isFinite(small)) return "";
  const sign = small < 0 ? "-" : "";
  const abs = Math.abs(small);
  const scale = 10 ** decimals;
  let big = Math.floor(abs / perBig);
  let rest = Math.round((abs - big * perBig) * scale) / scale;
  if (rest >= perBig) {
    big += 1;
    rest = 0;
  }
  return `${sign}${big} ${bigSymbol} ${formatResult(rest)} ${smallSymbol}`;
}

// formatFeetInches(70) -> "5 ft 10 in" (inches keep up to 2 decimals).
export const formatFeetInches = (inches) => formatCompound(inches, 12, "ft", "in", 2);

// formatPoundsOunces(112.877) -> "7 lb 0.9 oz" (ounces keep 1 decimal).
export const formatPoundsOunces = (ounces) => formatCompound(ounces, 16, "lb", "oz", 1);

// The compound displays a page can ask for: which unit to read the value in,
// and how to write it. Used by the converter (under the result) and tables.
export const COMPOUNDS = {
  "feet-inches": { big: "foot", small: "inch", format: formatFeetInches, label: "Feet and inches" },
  "pounds-ounces": { big: "pound", small: "ounce", format: formatPoundsOunces, label: "Pounds and ounces" },
};

// compoundText(weightData, 3.2, "kg", "pounds-ounces") -> "7 lb 0.9 oz"
export function compoundText(data, value, fromId, compound, options = {}) {
  const c = COMPOUNDS[compound];
  return c ? c.format(convertWith(data, value, fromId, c.small, options)) : "";
}

// Like formatResult, but very small (< 0.0001) or very large (>= 1e12)
// numbers use scientific notation with 6 significant digits:
// formatSmart(0.00000000123456789) -> "1.23457e-9", formatSmart(2e15) -> "2e15"
export function formatSmart(number) {
  if (number === null || number === undefined || !Number.isFinite(number)) return "";
  const abs = Math.abs(number);
  if (abs !== 0 && (abs < 0.0001 || abs >= 1e12)) {
    // toExponential(5) = 6 significant digits, always in "1.23457e-9" form.
    const [mantissa, exponent] = number.toExponential(5).split("e");
    const m = mantissa.replace(/\.?0+$/, "");
    return `${m}e${exponent.replace("+", "")}`;
  }
  return formatResult(number);
}

const SUPERSCRIPT = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };

// For display only: "1.23457e-9" -> "1.23457 × 10⁻⁹", "1e-6" -> "1 × 10⁻⁶".
// Works on any text (e.g. "1 m = 1e-6 km"); other text is left as it is.
// Copy buttons keep the plain formatSmart() text.
export function prettyNumber(text) {
  if (typeof text !== "string") return text;
  return text.replace(/(-?\d+(?:\.\d+)?)e(-?\d+)\b/g, (_, mantissa, exp) => {
    const sup = [...exp].map((ch) => SUPERSCRIPT[ch]).join("");
    return `${mantissa} × 10${sup}`;
  });
}

// formatSmart() for people to read: scientific numbers as "1 × 10⁻⁶".
export function formatDisplay(number) {
  return prettyNumber(formatSmart(number));
}

// ------------------------------------------------------------ the working

// A factor without floating-point dust. `exact` is false when it had to be rounded.
function cleanFactor(x) {
  const n = Number(x.toPrecision(14));
  const digits = n.toExponential().split("e")[0].replace(/[-.]/g, "").length;
  return digits <= 12 ? { n, digits, exact: true } : { n: Number(x.toPrecision(7)), digits, exact: false };
}

const factorFormatter = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 12 });

// A factor or a typed value for people: "2.54", "1,000", "1 × 10⁻⁹".
export function factorText(n) {
  const abs = Math.abs(n);
  return abs !== 0 && (abs < 0.0001 || abs >= 1e12) ? prettyNumber(String(Number(n.toPrecision(12)).toExponential())).replace("e+", "e") : factorFormatter.format(n);
}

// × r or ÷ 1/r, whichever factor is exact (cm -> inch: ÷ 2.54, not × 0.3937008).
function scaleStep(r) {
  const up = cleanFactor(r);
  const down = cleanFactor(1 / r);
  const divide = up.exact && down.exact ? r < 1 : down.exact || (!up.exact && r < 1e-4);
  return divide ? { op: "÷", k: down.n, exact: down.exact } : { op: "×", k: up.n, exact: up.exact };
}

// How to get from one unit to another, as one of
//   { type: "scale", op, k, exact }            value × k  or  value ÷ k
//   { type: "offset", before, op, k, after }   (value + before) × k + after
//   { type: "reciprocal", k, exact }           k ÷ value
export function conversionStep(from, to) {
  if (from.kind === "affine" || to.kind === "affine") {
    const a = from.factor / to.factor;
    const b = ((from.offset ?? 0) - (to.offset ?? 0)) / to.factor;
    const tidy = (x) => Number(x.toPrecision(9));
    if (Math.abs(a - 1) < 1e-12) return { type: "offset", before: 0, op: "", k: 1, after: tidy(b), exact: true };
    const s = scaleStep(a);
    // °F -> °C reads best as (°F − 32) ÷ 1.8, °C -> °F as °C × 1.8 + 32.
    return s.op === "÷" ? { type: "offset", before: tidy(b / a), ...s, after: 0 } : { type: "offset", before: 0, ...s, after: tidy(b) };
  }
  if (from.kind === "inverse" && to.kind === "inverse") return { type: "scale", ...scaleStep(to.factor / from.factor) };
  if (from.kind === "inverse" || to.kind === "inverse") {
    const c = cleanFactor(from.kind === "inverse" ? from.factor / to.factor : to.factor / from.factor);
    return { type: "reciprocal", k: c.n, exact: c.exact };
  }
  return { type: "scale", ...scaleStep(from.factor / to.factor) };
}

const signed = (n) => `${n < 0 ? "−" : "+"} ${factorText(Math.abs(n))}`;

// The working behind a result: "25 cm ÷ 2.54 = 9.8425 in". "" when there is no result.
// "≈" instead of "=" when the factor itself had to be rounded.
export function workingText(value, from, to, allowNegative = false) {
  const n = toNumber(value, allowNegative);
  if (n === null || !from || !to) return "";
  const result = convertUnits(n, from, to);
  if (result === null) return "";
  const s = conversionStep(from, to);
  const withUnit = (text, symbol) => `${text}${symbol === "°" ? "" : " "}${symbol}`; // 90°, but 90 cm
  const v = withUnit(factorText(n), from.symbol);
  const end = `${s.exact ? "=" : "≈"} ${withUnit(formatDisplay(result), to.symbol)}`;
  if (s.type === "reciprocal") return `${factorText(s.k)} ÷ ${v} ${end}`;
  if (s.type === "offset") {
    const start = s.before ? `(${v} ${signed(s.before)})` : v;
    return [start, s.op && `${s.op} ${factorText(s.k)}`, s.after ? signed(s.after) : "", end].filter(Boolean).join(" ");
  }
  return s.k === 1 ? `${v} ${end}` : `${v} ${s.op} ${factorText(s.k)} ${end}`;
}
