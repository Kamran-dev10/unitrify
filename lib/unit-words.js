// Unit names for sentences: unitWords(inch, 0.39) -> "inches", unitWords(cm, 1) -> "centimeter".
// Server only. Names come from the registry; only irregular ones are listed here.

// "singular|plural", or one form for both (marla, kanal, horsepower, ...).
const FORMS = {
  Inch: "inch|inches",
  Foot: "foot|feet",
  Celsius: "degree Celsius|degrees Celsius",
  Fahrenheit: "degree Fahrenheit|degrees Fahrenheit",
  Rankine: "degree Rankine|degrees Rankine",
  Kelvin: "kelvin",
  Bar: "bar",
  Marla: "marla",
  Kanal: "kanal",
  Murabba: "murabba",
  Tola: "tola",
  Maund: "maund",
  Lux: "lux",
  Gauss: "gauss",
  Tesla: "tesla",
  Centipoise: "centipoise",
  Centistokes: "centistokes",
  Rad: "rad",
  Rem: "rem",
  "Horsepower (mechanical)": "mechanical horsepower",
  "Standard gravity": "g (standard gravity)",
  "Miles per gallon (US)": "mile per US gallon|miles per US gallon",
  "Liters per 100 km": "liter per 100 km|liters per 100 km",
  "Parts per million (dilute water)": "ppm (in dilute water)",
  "BTU per pound °F": "BTU per pound °F",
  "Pound-force": "pound-force",
  "Kilogram-force": "kilogram-force",
  "Wavelength in nanometers": "nanometer of wavelength|nanometers of wavelength",
  "Wavelength in meters": "meter of wavelength|meters of wavelength",
  "Pixel (96 dpi)": "CSS pixel|CSS pixels",
  "Rem (root em)": "rem",
  "Microsiemens per centimeter": "microsiemens per centimeter",
  "Millisiemens per centimeter": "millisiemens per centimeter",
  "Terahertz": "terahertz",
  "Megahertz": "megahertz",
};

const KEEP_CAPITAL = /^(US|UK|BTU|British|ISO|Hoppus)\b/;

function plural(name) {
  const [head, ...rest] = name.split(" per ");
  const words = head
    .replace(/\bfoot$/, "feet")
    .replace(/\binch$/, "inches")
    .replace(/([a-z])$/, (m, c, i, all) => (/(feet|inches|hertz|siemens)$/.test(all) ? c : `${c}s`));
  return [words, ...rest].join(" per ");
}

export function unitWords(unit, n) {
  const forms = FORMS[unit.name];
  const singular = forms ? forms.split("|")[0] : unit.name.replace(/ \([^)]*\)$/, "").replace(/^./, (c) => (KEEP_CAPITAL.test(unit.name) ? c : c.toLowerCase()));
  if (Math.abs(Math.abs(n) - 1) < 1e-9) return singular;
  return forms ? (forms.split("|")[1] ?? singular) : plural(singular);
}

// Symbols that read badly in a sentence ("multiply in by 2.54"): the word is used instead.
const UNCLEAR = new Set(["in", "ft", "yd", "mi", "lb", "oz", "min", "wk", "kn", "lx", "fc", "px", "pt", "cup", "FBM", "Oe", "Ci", "Bq", "Gy", "Ah", "°", "bu (US)", "acre"]);
export const unitForSentence = (unit) => (unit.symbol.length === 1 || UNCLEAR.has(unit.symbol) ? unitWords(unit, 2) : unit.symbol);
