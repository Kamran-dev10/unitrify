// Printable chart pages (/charts and /charts/<slug>). Server only.
//
// Each chart belongs to a converter page with the same slug; its units come
// from that page and every number from the engine (lib/convert.js), so charts
// can never disagree with the converter. No currency charts: rates change daily.
//
// chart.cols: the result columns. { to, d, label } converts to a unit (d = decimals);
//   `from` overrides the page's unit, `options` is e.g. { marlaSize: 250 };
//   { label, text } is a written form such as "1:30".
// chart.sections: [{ title, rows, split }]. rows are numbers or [value, label];
//   split = how many blocks the rows are shown in, side by side.
import { convert } from "./convert.js";
import { MARLA_OPTION } from "./marla.js";
import { PAGES, pageUrl } from "./pages.js";
import { CATEGORIES } from "./categories.js";

const ADDED = "2026-12-10";

// range(1, 3) -> [1, 2, 3]; range(0.1, 0.3, 0.1) has no floating-point dust.
function range(start, end, step = 1) {
  const count = Math.round((end - start) / step);
  return Array.from({ length: count + 1 }, (_, i) => Number((start + i * step).toFixed(6)));
}

// A number with at most d decimals, no trailing zeros: 39.3701 -> "39.37".
export function roundText(n, d) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "";
  const text = new Intl.NumberFormat("en-US", { maximumFractionDigits: d }).format(n);
  return text === "-0" ? "0" : text;
}

// Engine value as text, for sentences: c(30, "cm", "inch", "length") -> "11.81".
const c = (value, from, to, category, d = 2, options) => roundText(convert(value, from, to, category, options), d);

// "1 1/2" -> [1.5, "1 1/2"]
function frac(label) {
  const value = label.split(" ").reduce((sum, part) => {
    const [a, b] = part.split("/").map(Number);
    return sum + (b ? a / b : a);
  }, 0);
  return [value, label];
}

const two = (n) => String(n).padStart(2, "0");
// 90 -> "1:30" (minutes as h:mm, seconds as m:ss)
const clock = (n) => `${Math.floor(n / 60)}:${two(n % 60)}`;
// 66 inches -> `5'6"`
const height = (inches) => [inches / 12, `${Math.floor(inches / 12)}'${inches % 12}"`];

// Seconds to move 1 GB at a speed in Mbps, as "1 min 20 s".
function gigabyteTime(mbps) {
  const s = convert(1, "gb", "mb", "data-storage") / convert(mbps, "mbps", "mb-s", "data-transfer");
  if (s < 60) return `${roundText(s, 1)} s`;
  const total = Math.round(s);
  const [h, m, rest] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return h ? `${h} h ${m} min` : rest ? `${m} min ${rest} s` : `${m} min`;
}

const marla = (value, size) => c(value, "marla", "sq-ft", "zameen", 2, { marlaSize: size });
function marlaAll(value) {
  const parts = MARLA_OPTION.choices.map((size) => `${marla(value, size)} sq ft (${size} sq ft marla)`);
  return `${parts.slice(0, -1).join(", ")} or ${parts.at(-1)}`;
}

const DATA = [
  {
    slug: "cm-to-inch",
    name: "CM to Inches",
    keywords: { primary: "cm to inches chart", secondary: ["centimeters to inches chart", "printable cm to inches table"] },
    title: "CM to Inches Chart – Printable, 1 to 100 cm",
    description: "Free printable cm to inches chart with every centimeter from 1 to 100, rounded to two decimals. Print it on one page or save it as a PDF.",
    intro:
      "Find your centimeters on the left of a block and read the inches beside it. Every whole centimeter from 1 to 100 is listed, rounded to two decimals, which suits sewing patterns, picture frames, shelves and screen sizes. Keep a copy by the cutting table or inside a toolbox lid.",
    cols: [{ to: "inch", d: 2 }],
    sections: [{ rows: range(1, 100), split: 4 }],
    faqs: [
      { question: "How many inches is 30 cm on this chart?", answer: `The 30 cm row shows ${c(30, "cm", "inch", "length")} inches, a little under a 12-inch ruler.` },
      { question: "How do I look up more than 100 cm?", answer: `Add two rows. For 170 cm, take 100 cm (${c(100, "cm", "inch", "length")} in) and 70 cm (${c(70, "cm", "inch", "length")} in), which gives ${c(170, "cm", "inch", "length")} inches.` },
      { question: "How do I turn the decimals into tape-measure fractions?", answer: `Multiply the part after the point by 16. 10 cm is ${c(10, "cm", "inch", "length")} in, and 0.94 × 16 is about 15, so it is close to 3 15/16 inches.` },
    ],
    related: ["inch-to-cm", "cm-to-mm", "feet-to-cm"],
  },
  {
    slug: "inch-to-cm",
    name: "Inches to CM",
    keywords: { primary: "inches to cm chart", secondary: ["inch fractions to cm chart", "printable inches to cm table"] },
    title: "Inches to CM Chart – Printable, With Fractions",
    description: "Printable inches to cm chart with fractions from 1/16 to 15/16, every inch from 1 to 60 and common screen sizes. Print one page or save a PDF.",
    intro:
      "The first block covers fractions of an inch in sixteenths, the marks on a standard US tape measure. Below it are whole inches up to 60, then larger sizes such as TV screens. For a mixed size, add a whole-inch row and a fraction row.",
    cols: [{ to: "cm", d: 2 }],
    sections: [
      { title: "Fractions of an inch", rows: ["1/16", "1/8", "3/16", "1/4", "5/16", "3/8", "7/16", "1/2", "9/16", "5/8", "11/16", "3/4", "13/16", "7/8", "15/16"].map(frac), split: 3 },
      { title: "Whole inches", rows: range(1, 60), split: 4 },
      { title: "Larger sizes", rows: [65, 70, 75, 77, 80, 83, 85, 98], split: 4 },
    ],
    faqs: [
      { question: "What is 5/8 inch in cm?", answer: `5/8 inch is ${c(5 / 8, "inch", "cm", "length")} cm, or about 16 mm.` },
      { question: "How do I read 8 1/2 inches from the chart?", answer: `Add the 8 inch row (${c(8, "inch", "cm", "length")} cm) and the 1/2 inch row (${c(0.5, "inch", "cm", "length")} cm). The total is ${c(8.5, "inch", "cm", "length")} cm, the width of US Letter paper.` },
      { question: "How many cm is a 55-inch TV?", answer: `A 55-inch screen measures ${c(55, "inch", "cm", "length")} cm from corner to corner, not across its width.` },
    ],
    related: ["cm-to-inch", "feet-to-cm", "cm-to-mm", "marla-to-sq-ft"],
  },
  {
    slug: "kg-to-lbs",
    name: "KG to LBS",
    keywords: { primary: "kg to lbs chart", secondary: ["kilograms to pounds chart", "printable kg to lbs table"] },
    title: "KG to LBS Chart – Printable, 1 to 150 kg",
    description: "Printable kg to lbs chart covering every kilogram from 1 to 100, then steps of 5 up to 150 kg. Handy for gym plates, luggage and body weight.",
    intro:
      "Read down the kg column, then across to pounds. The chart lists every kilogram up to 100 and then every fifth one up to 150, so it covers gym plates, checked bags and most body weights. Pounds are rounded to two decimals.",
    cols: [{ to: "pound", d: 2 }],
    sections: [{ rows: [...range(1, 100), ...range(105, 150, 5)], split: 4 }],
    faqs: [
      { question: "What is a 23 kg suitcase limit in pounds?", answer: `23 kg is ${c(23, "kg", "pound", "weight")} lb. Airlines usually print this limit as 50 lb.` },
      { question: "How heavy is a 20 kg barbell in pounds?", answer: `A 20 kg bar is ${c(20, "kg", "pound", "weight")} lb, slightly less than a 45 lb bar.` },
      { question: "What is 75 kg in pounds?", answer: `The 75 kg row shows ${c(75, "kg", "pound", "weight")} lb.` },
    ],
    related: ["lbs-to-kg", "grams-to-kg", "ounces-to-grams"],
  },
  {
    slug: "lbs-to-kg",
    name: "LBS to KG",
    keywords: { primary: "lbs to kg chart", secondary: ["pounds to kilograms chart", "printable lbs to kg table"] },
    title: "LBS to KG Chart – Printable, 1 to 300 lb",
    description: "Printable lbs to kg chart with every pound from 1 to 100 and steps of 5 up to 300 lb, rounded to two decimals. Print it or save it as a PDF.",
    intro:
      "Use this table when a scale, a parcel label or a training plan is in pounds and you need kilograms. Single pounds run to 100, followed by every fifth pound to 300. Add a small row to a large one for the weights in between.",
    cols: [{ to: "kg", d: 2 }],
    sections: [{ rows: [...range(1, 100), ...range(105, 300, 5)], split: 4 }],
    faqs: [
      { question: "What is 150 lbs in kg?", answer: `150 lb is ${c(150, "pound", "kg", "weight")} kg.` },
      { question: "How do I find a weight like 152 lb?", answer: `Add the 150 lb row (${c(150, "pound", "kg", "weight")} kg) and the 2 lb row (${c(2, "pound", "kg", "weight")} kg) to get ${c(152, "pound", "kg", "weight")} kg.` },
      { question: "What is a 45 lb plate in kg?", answer: `A 45 lb plate is ${c(45, "pound", "kg", "weight")} kg, so it is a little heavier than a 20 kg plate.` },
    ],
    related: ["kg-to-lbs", "ounces-to-grams", "grams-to-kg"],
  },
  {
    slug: "feet-to-cm",
    name: "Feet to CM",
    h1: "Feet to CM Height Chart (Printable)",
    keywords: { primary: "feet to cm chart", secondary: ["height chart in cm", "feet and inches to cm chart"] },
    title: "Feet to CM Chart – Printable Heights, 4 to 7 ft",
    description: "Printable feet to cm chart for heights from 4 ft 0 in to 7 ft 0 in, one row per inch, with centimeters and meters side by side on one page.",
    intro:
      "Each row is one inch taller than the last, from 4'0\" to 7'0\". Read across for the height in centimeters, then in meters. It is useful for passports, medical forms, sports profiles and clothing sizes that only accept metric heights.",
    fromLabel: "ft / in",
    cols: [{ to: "cm", d: 2 }, { to: "m", d: 2 }],
    sections: [{ rows: range(48, 84).map(height), split: 3 }],
    faqs: [
      { question: "What is 5'7\" in cm?", answer: `5 feet 7 inches is ${c(67, "inch", "cm", "length")} cm, or ${c(67, "inch", "m", "length")} m.` },
      { question: "Which row is closest to 180 cm?", answer: `5'11", which is ${c(71, "inch", "cm", "length")} cm.` },
      { question: "Should I round my height for a form?", answer: `Most forms want whole centimeters, so use the nearest one: ${c(65, "inch", "cm", "length")} cm (5'5") becomes ${c(65, "inch", "cm", "length", 0)} cm.` },
    ],
    related: ["cm-to-inch", "inch-to-cm", "cm-to-mm", "marla-to-sq-ft"],
  },
  {
    slug: "celsius-to-fahrenheit",
    name: "Celsius to Fahrenheit",
    keywords: { primary: "celsius to fahrenheit chart", secondary: ["printable temperature chart", "celsius to fahrenheit oven chart"] },
    title: "Celsius to Fahrenheit Chart – Printable",
    description: "Printable Celsius to Fahrenheit chart for weather from −40 to 100 °C, body temperature and oven settings. One page, ready to print or save as PDF.",
    intro:
      "The table is split by use: weather and water, body temperature, then the oven. Weather runs from −40 to 100 °C in steps of 5, body temperature in half degrees. Put it on the fridge for recipes, or in a travel folder for reading forecasts abroad.",
    cols: [{ to: "fahrenheit", d: 1 }],
    sections: [
      { title: "Weather and water", rows: range(-40, 100, 5), split: 3 },
      { title: "Body temperature", rows: range(35, 42, 0.5), split: 3 },
      { title: "Oven", rows: range(120, 250, 10), split: 3 },
    ],
    faqs: [
      { question: "What is 25 °C in Fahrenheit?", answer: `25 °C is ${c(25, "celsius", "fahrenheit", "temperature", 1)} °F, a warm day.` },
      { question: "What is 39 °C in Fahrenheit?", answer: `39 °C is ${c(39, "celsius", "fahrenheit", "temperature", 1)} °F.` },
      { question: "How much does Fahrenheit rise for every 5 °C?", answer: "By exactly 9 °F. That is why each weather row is 9 higher than the one before it, which makes values in between easy to estimate." },
    ],
    related: ["fahrenheit-to-celsius", "cups-to-ml"],
  },
  {
    slug: "fahrenheit-to-celsius",
    name: "Fahrenheit to Celsius",
    keywords: { primary: "fahrenheit to celsius chart", secondary: ["oven temperature chart", "printable fahrenheit table"] },
    title: "Fahrenheit to Celsius Chart – Printable",
    description: "Printable Fahrenheit to Celsius chart for weather, fever readings and US oven temperatures from 200 to 500 °F. Print one page or save it as a PDF.",
    intro:
      "Start with the heading that matches what you are measuring: outdoor temperatures, a thermometer reading or an American recipe. Oven rows go up in 25 °F steps, the way US recipes are written. Celsius values are rounded to one decimal.",
    cols: [{ to: "celsius", d: 1 }],
    sections: [
      { title: "Weather", rows: range(-40, 120, 5), split: 3 },
      { title: "Body temperature", rows: range(97, 104, 0.5), split: 3 },
      { title: "Oven", rows: range(200, 500, 25), split: 3 },
    ],
    faqs: [
      { question: "What is 75 °F in Celsius?", answer: `75 °F is ${c(75, "fahrenheit", "celsius", "temperature", 1)} °C, a comfortable room on a warm day.` },
      { question: "What should I set a Celsius oven to for 425 °F?", answer: `425 °F is ${c(425, "fahrenheit", "celsius", "temperature", 1)} °C. Most Celsius ovens move in steps of 10, so 220 °C is the usual setting.` },
      { question: "What is 101 °F in Celsius?", answer: `101 °F is ${c(101, "fahrenheit", "celsius", "temperature", 1)} °C.` },
    ],
    related: ["celsius-to-fahrenheit", "cups-to-ml"],
  },
  {
    slug: "cups-to-ml",
    name: "Cups to ML",
    keywords: { primary: "cups to ml chart", secondary: ["printable kitchen conversion chart", "cups to tablespoons and ml"] },
    title: "Cups to ML Chart – Printable Kitchen Table",
    description: "Printable cups to ml chart from 1/8 cup to 4 cups, with US cups, metric cups and tablespoons side by side. Stick it on the fridge or save a PDF.",
    intro:
      "Find the cup measure from your recipe, including thirds and eighths, then read the milliliters. American recipes use the US cup; Australian and many Canadian ones use the 250 ml metric cup, so both are shown. The last column gives the same US amount in tablespoons.",
    fromLabel: "cups",
    cols: [
      { to: "ml", d: 1, label: "US cup, ml" },
      { from: "metric-cup", to: "ml", d: 1, label: "Metric cup, ml" },
      { to: "us-tablespoon", d: 1, label: "US tbsp" },
    ],
    sections: [
      {
        rows: ["1/8", "1/4", "1/3", "3/8", "1/2", "5/8", "2/3", "3/4", "7/8", "1", "1 1/4", "1 1/3", "1 1/2", "1 2/3", "1 3/4", "2", "2 1/4", "2 1/3", "2 1/2", "2 2/3", "2 3/4", "3", "3 1/4", "3 1/3", "3 1/2", "3 2/3", "3 3/4", "4"].map(frac),
        split: 2,
      },
    ],
    faqs: [
      { question: "How many ml is 1/3 cup?", answer: `1/3 US cup is ${c(1 / 3, "us-cup", "ml", "volume", 1)} ml. With a metric cup it is ${c(1 / 3, "metric-cup", "ml", "volume", 1)} ml.` },
      { question: "How many tablespoons are in 1/4 cup?", answer: `${c(0.25, "us-cup", "us-tablespoon", "volume", 0)} US tablespoons.` },
      { question: "Can I use this chart for grams of flour or sugar?", answer: "No. Milliliters measure volume, and the same cup weighs a different amount for each ingredient. Use a kitchen scale or a chart for that ingredient." },
    ],
    related: ["ounces-to-grams", "fahrenheit-to-celsius", "celsius-to-fahrenheit", "kj-to-kcal"],
  },
  {
    slug: "ounces-to-grams",
    name: "Ounces to Grams",
    keywords: { primary: "ounces to grams chart", secondary: ["oz to grams chart", "printable ounces to grams table"] },
    title: "Ounces to Grams Chart – Printable, 1/4 to 64 oz",
    description: "Printable ounces to grams chart from 1/4 oz to 64 oz, rounded to two decimals, for baking, coffee, portions and postage. Print it or save a PDF.",
    intro:
      "The table opens with quarter ounces for coffee and spices, then lists whole ounces for baking, meat portions and letters. These are ordinary (avoirdupois) ounces of weight, 16 to the pound. Grams are rounded to two decimals; a kitchen scale only needs the nearest gram.",
    cols: [{ to: "g", d: 2 }],
    sections: [{ rows: [frac("1/4"), frac("1/2"), frac("3/4"), ...range(1, 40), 44, 48, 52, 56, 64], split: 4 }],
    faqs: [
      { question: "How many grams is 4 oz?", answer: `4 oz is ${c(4, "ounce", "g", "weight")} g, a common portion of meat.` },
      { question: "How many grams is 12 oz?", answer: `12 oz is ${c(12, "ounce", "g", "weight")} g.` },
      { question: "Can I use this chart for gold and silver?", answer: `No. Precious metals are sold in troy ounces, and 1 troy ounce is ${c(1, "troy-ounce", "g", "weight")} g, not ${c(1, "ounce", "g", "weight")} g.` },
    ],
    related: ["grams-to-kg", "cups-to-ml", "lbs-to-kg", "kj-to-kcal"],
  },
  {
    slug: "km-to-miles",
    name: "KM to Miles",
    keywords: { primary: "km to miles chart", secondary: ["kilometers to miles chart", "running distance chart"] },
    title: "KM to Miles Chart – Printable, 1 to 500 km",
    description: "Printable km to miles chart for running and road trips: race distances, every kilometer from 1 to 60 and longer drives up to 500 km. Save as PDF.",
    intro:
      "Race distances come first, from 5K to the marathon. After that every kilometer from 1 to 60 is listed for training runs and bike rides, with wider steps up to 500 km for driving. Miles are rounded to two decimals.",
    cols: [{ to: "mile", d: 2 }],
    sections: [
      { title: "Race distances", rows: [5, 10, 15, [21.0975, "21.0975 (half marathon)"], [42.195, "42.195 (marathon)"], 50], split: 2 },
      { title: "All distances", rows: [...range(1, 60), ...range(65, 100, 5), ...range(110, 200, 10), ...range(250, 500, 50)], split: 4 },
    ],
    faqs: [
      { question: "How many miles is a 5K?", answer: `A 5K run is ${c(5, "km", "mile", "length")} miles.` },
      { question: "How long is a marathon in miles?", answer: `42.195 km is ${c(42.195, "km", "mile", "length")} miles.` },
      { question: "Does this chart also work for speed limits?", answer: `Yes. The ratio is the same, so the 100 km row tells you that 100 km/h is ${c(100, "km-h", "mph", "speed")} mph.` },
    ],
    related: ["feet-to-cm", "minutes-to-hours", "cm-to-inch", "marla-to-sq-ft"],
  },
  {
    slug: "minutes-to-hours",
    name: "Minutes to Hours",
    keywords: { primary: "minutes to hours chart", secondary: ["decimal hours chart", "timesheet minutes chart"] },
    title: "Minutes to Hours Chart – Printable Decimal Hours",
    description: "Printable minutes to hours chart with decimal hours and h:mm for every minute from 1 to 60 and up to 480. Made for timesheets and payroll.",
    intro:
      "Each row shows the same time twice: as decimal hours, which payroll and invoicing software expects, and as hours and minutes. Every minute of the first hour is listed, so you can fill in a timesheet without a calculator. Decimal hours are rounded to two places.",
    cols: [{ to: "h", d: 2, label: "hours" }, { label: "h:mm", text: clock }],
    sections: [{ rows: [...range(1, 60), ...range(65, 120, 5), 150, 180, 210, 240, 270, 300, 360, 480], split: 4 }],
    faqs: [
      { question: "What is 15 minutes in decimal hours?", answer: `15 minutes is ${c(15, "min", "h", "time")} hours, a quarter of an hour. 30 minutes is ${c(30, "min", "h", "time")} and 45 minutes is ${c(45, "min", "h", "time")}.` },
      { question: "Why is 1 hour 30 minutes written as 1.5 and not 1.3?", answer: "Decimal hours count tenths of an hour, not minutes. 30 minutes is half of 60, so it is 0.5 of an hour." },
      { question: "How do I total a week of work with this chart?", answer: "Look up the decimal for the minutes of each day, add it to that day's full hours, then add the days together. 7 h 20 min becomes 7.33." },
    ],
    related: ["seconds-to-minutes", "km-to-miles"],
  },
  {
    slug: "seconds-to-minutes",
    name: "Seconds to Minutes",
    keywords: { primary: "seconds to minutes chart", secondary: ["printable seconds chart", "stopwatch time chart"] },
    title: "Seconds to Minutes Chart – Printable, 1 to 300 s",
    description: "Printable seconds to minutes chart from 1 to 300 seconds, with decimal minutes and m:ss side by side for workouts, videos, swimming and cooking.",
    intro:
      "Look up a number of seconds and read it as decimal minutes or as a stopwatch time such as 1:30. Single seconds are listed for the first minute, then every fifth second up to five minutes. Coaches, video editors and teachers can keep it next to the timer.",
    cols: [{ to: "min", d: 2, label: "min" }, { label: "m:ss", text: clock }],
    sections: [{ rows: [...range(1, 60), ...range(65, 300, 5)], split: 4 }],
    faqs: [
      { question: "What is 45 seconds in minutes?", answer: `45 seconds is ${c(45, "s", "min", "time")} minutes, or 0:45 on a stopwatch.` },
      { question: "How many minutes is 300 seconds?", answer: `Exactly ${c(300, "s", "min", "time")} minutes, the last row of the chart.` },
      { question: "Which column should I use?", answer: "Use m:ss for anything you time or play back, and decimal minutes when you will multiply or add the number in a spreadsheet." },
    ],
    related: ["minutes-to-hours", "km-to-miles"],
  },
  {
    slug: "marla-to-sq-ft",
    name: "Marla to Sq Ft",
    keywords: { primary: "marla to sq ft chart", secondary: ["marla size chart", "printable marla table"] },
    title: "Marla to Sq Ft Chart – Printable, 1 to 100 Marla",
    description: "Printable marla to sq ft chart from 1 to 100 marla with three columns, one for each marla size: 272.25, 250 and 225 sq ft. Print it or save a PDF.",
    intro:
      "Pick the column first, then the row: the same plot has a different area under each marla size. The chart lists every marla from 1 to 20, then the larger plots up to 100. Take it along when you visit a plot or compare prices per square foot.",
    cols: MARLA_OPTION.choices.map((size) => ({ to: "sq-ft", d: 2, label: `${size} marla`, options: { marlaSize: size } })),
    sections: [{ rows: [...range(1, 20), 25, 30, 40, 50, 60, 80, 100], split: 1 }],
    note: "All areas are in square feet. Each column heading is the size of 1 marla in square feet.",
    faqs: [
      { question: "How many square feet is 5 marla?", answer: `5 marla is ${marlaAll(5)}.` },
      { question: "How many square feet is 12 marla?", answer: `12 marla is ${marlaAll(12)}.` },
      { question: "Which column applies to my plot?", answer: "Check the ownership papers or the housing society's site plan: they state the marla size or the area in square feet. If neither does, ask the seller or the society office before you compare prices." },
    ],
    related: ["feet-to-cm", "inch-to-cm"],
  },
  {
    slug: "grams-to-kg",
    name: "Grams to KG",
    keywords: { primary: "grams to kg chart", secondary: ["g to kg chart", "printable grams to kilograms table"] },
    title: "Grams to KG Chart – Printable, 1 to 5,000 g",
    description: "Printable grams to kg chart from 1 g to 5,000 g, with small weights, 25 g steps up to a kilogram and parcel weights. Print it or save it as a PDF.",
    intro:
      "Small weights come first, then steps of 25 g up to one kilogram for cooking and groceries, and larger steps up to 5 kg for parcels. Kilograms are exact here, with no rounding. Children learning decimals can also use it to see the point move three places.",
    cols: [{ to: "kg", d: 3 }],
    sections: [{ rows: [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, ...range(100, 1000, 25), ...range(1100, 2000, 100), ...range(2250, 5000, 250)], split: 4 }],
    faqs: [
      { question: "How many kg is 750 grams?", answer: `750 g is ${c(750, "g", "kg", "weight", 3)} kg, three quarters of a kilogram.` },
      { question: "Is 100 grams 0.1 kg or 0.01 kg?", answer: `It is ${c(100, "g", "kg", "weight", 3)} kg. 10 grams is ${c(10, "g", "kg", "weight", 3)} kg.` },
      { question: "How many grams is 2.5 kg?", answer: `${c(2.5, "kg", "g", "weight", 0)} grams. Find 2.5 in the kg column and read back to the left.` },
    ],
    related: ["ounces-to-grams", "kg-to-lbs", "lbs-to-kg", "kj-to-kcal"],
  },
  {
    slug: "psi-to-bar",
    name: "PSI to Bar",
    keywords: { primary: "psi to bar chart", secondary: ["tire pressure chart psi bar", "printable psi to bar table"] },
    title: "PSI to Bar Chart – Printable, 1 to 150 psi",
    description: "Printable psi to bar chart with every psi from 1 to 60 for car and bike tires and steps of 5 up to 150 psi for compressors. Print it or save a PDF.",
    intro:
      "Tape this chart to the wall by the air line or keep it in the glove box. Every psi from 1 to 60 is listed because car tires are set to the single psi, and the steps of 5 above that suit road bikes and compressors. Bar values are rounded to two decimals.",
    cols: [{ to: "bar", d: 2 }],
    sections: [{ rows: [...range(1, 60), ...range(65, 150, 5)], split: 4 }],
    faqs: [
      { question: "What is 35 psi in bar?", answer: `35 psi is ${c(35, "psi", "bar", "pressure")} bar.` },
      { question: "Which psi row matches 2.5 bar?", answer: `2.5 bar is ${c(2.5, "bar", "psi", "pressure")} psi, so use the 36 psi row.` },
      { question: "What is 120 psi in bar?", answer: `120 psi is ${c(120, "psi", "bar", "pressure")} bar, a typical compressor setting.` },
    ],
    related: ["kpa-to-psi", "nm-to-ft-lbs"],
  },
  {
    slug: "nm-to-ft-lbs",
    name: "Nm to Ft-Lbs",
    keywords: { primary: "nm to ft-lbs chart", secondary: ["torque conversion chart", "printable torque chart"] },
    title: "Nm to Ft-Lbs Chart – Printable Torque Table",
    description: "Printable nm to ft-lbs chart from 1 to 300 N·m for torque wrenches: small bolts, spark plugs, wheel nuts and axle bolts. One page, PDF ready.",
    intro:
      "Find the torque from the service manual in N·m and set your wrench to the ft-lbs value beside it. Low torques are listed one by one because small bolts strip easily; from 25 N·m the steps are 5 N·m. Always follow the figure in the manual for your own vehicle.",
    cols: [{ to: "lbf-ft", d: 2, label: "ft-lbs" }],
    sections: [{ rows: [...range(1, 20), ...range(25, 200, 5), ...range(210, 300, 10)], split: 4 }],
    faqs: [
      { question: "What is 50 Nm in ft-lbs?", answer: `50 N·m is ${c(50, "n-m", "lbf-ft", "torque")} ft-lbs.` },
      { question: "What is 110 Nm in ft-lbs?", answer: `110 N·m is ${c(110, "n-m", "lbf-ft", "torque")} ft-lbs, in the range many cars use for wheel nuts.` },
      { question: "My wrench only has whole numbers. What should I set?", answer: `Use the nearest mark. For 60 N·m the chart shows ${c(60, "n-m", "lbf-ft", "torque")} ft-lbs, so set ${c(60, "n-m", "lbf-ft", "torque", 0)}.` },
    ],
    related: ["psi-to-bar", "kpa-to-psi"],
  },
  {
    slug: "mbps-to-mb-s",
    name: "Mbps to MB/s",
    keywords: { primary: "mbps to mb/s chart", secondary: ["internet speed chart", "download time chart"] },
    title: "Mbps to MB/s Chart – Printable Speed Table",
    description: "Printable Mbps to MB/s chart for internet plans from 1 to 10,000 Mbps, with the time a 1 GB download takes at each speed. Print it or save a PDF.",
    intro:
      "Match the speed on your internet bill to the number your browser shows while downloading. The last column adds something practical: how long a 1 GB file takes at that speed with a perfect connection. Use it to compare plans before you upgrade.",
    cols: [{ to: "mb-s", d: 3 }, { label: "1 GB takes", text: gigabyteTime }],
    sections: [{ rows: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90, 100, 120, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500, 600, 700, 750, 800, 900, 1000, 2000, 2500, 5000, 8000, 10000], split: 2 }],
    faqs: [
      { question: "What is 300 Mbps in MB/s?", answer: `300 Mbps is ${c(300, "mbps", "mb-s", "data-transfer", 3)} MB/s.` },
      { question: "How long does 1 GB take at 100 Mbps?", answer: `${gigabyteTime(100)} at full speed.` },
      { question: "Why is my real download slower than the chart?", answer: "The chart shows the best case. Wi-Fi, busy servers and network overhead all take a share, so real downloads are usually somewhat slower than the plan's speed." },
    ],
    related: ["mb-to-gb", "seconds-to-minutes"],
  },
  {
    slug: "kj-to-kcal",
    name: "kJ to kcal",
    keywords: { primary: "kj to kcal chart", secondary: ["kilojoules to calories chart", "food energy chart"] },
    title: "kJ to kcal Chart – Printable Food Energy Table",
    description: "Printable kJ to kcal chart from 10 to 10,000 kJ for reading food labels: snacks, meals and whole days of eating. Print one page or save it as a PDF.",
    intro:
      "Food labels in Australia, New Zealand and South Africa lead with kilojoules, while most diet plans count calories. Find the kJ figure from the label and read the kcal beside it. Snacks sit in the first blocks, full meals in the middle and daily totals at the end.",
    cols: [{ to: "kcal", d: 1 }],
    sections: [{ rows: [...range(10, 100, 10), ...range(125, 1000, 25), ...range(1100, 2000, 100), ...range(2500, 10000, 500)], split: 4 }],
    faqs: [
      { question: "How many kcal is 100 kJ?", answer: `100 kJ is ${c(100, "kj", "kcal", "energy", 1)} kcal.` },
      { question: "How many kJ is a 2,000 kcal day?", answer: `2,000 kcal is ${c(2000, "kcal", "kj", "energy", 0)} kJ, between the 8,000 and 8,500 rows.` },
      { question: "Is a Calorie on a food label the same as a kcal?", answer: "Yes. The Calorie used for food is one kilocalorie, so you can compare it with the kcal column directly." },
    ],
    related: ["grams-to-kg", "cups-to-ml"],
  },
  {
    slug: "kpa-to-psi",
    name: "kPa to PSI",
    keywords: { primary: "kpa to psi chart", secondary: ["tire pressure chart kpa", "printable kpa to psi table"] },
    title: "kPa to PSI Chart – Printable, 10 to 1,000 kPa",
    description: "Printable kPa to PSI chart from 10 to 1,000 kPa, with 5 kPa steps between 150 and 350 for tire pressures. Print one page or save it as a PDF.",
    intro:
      "Door-jamb stickers often give tire pressure in kPa, while most pumps in the US read psi. The middle of the chart moves in steps of 5 kPa because that is how those stickers are written. Lower and higher rows cover gas lines, water pressure and compressors.",
    cols: [{ to: "psi", d: 2 }],
    sections: [{ rows: [...range(10, 150, 10), ...range(155, 350, 5), ...range(375, 600, 25), ...range(650, 1000, 50)], split: 4 }],
    faqs: [
      { question: "What is 220 kPa in psi?", answer: `220 kPa is ${c(220, "kpa", "psi", "pressure")} psi, so fill to about ${c(220, "kpa", "psi", "pressure", 0)} psi.` },
      { question: "What is 240 kPa in psi?", answer: `240 kPa is ${c(240, "kpa", "psi", "pressure")} psi.` },
      { question: "Which kPa row matches 35 psi?", answer: `35 psi is ${c(35, "psi", "kpa", "pressure", 1)} kPa, so the 240 kPa row is the closest.` },
    ],
    related: ["psi-to-bar", "nm-to-ft-lbs"],
  },
  {
    slug: "cm-to-mm",
    name: "CM to MM",
    keywords: { primary: "cm to mm chart", secondary: ["centimeters to millimeters chart", "printable metric ruler table"] },
    title: "CM to MM Chart – Printable, 0.1 to 100 cm",
    description: "Printable cm to mm chart from 0.1 to 100 cm, with every tenth of a centimeter up to 3 cm for jewelry, crafts and school work. Save it as a PDF.",
    intro:
      "Small sizes are listed in tenths of a centimeter, the same marks you see on a ruler, so beads, screws and paper margins are easy to find. Half centimeters follow up to 10 cm, then whole ones. All values are exact.",
    cols: [{ to: "mm", d: 0 }],
    sections: [{ rows: [...range(0.1, 3, 0.1), ...range(3.5, 10, 0.5), ...range(11, 50), ...range(55, 100, 5)], split: 4 }],
    faqs: [
      { question: "What is 0.5 cm in mm?", answer: `0.5 cm is ${c(0.5, "cm", "mm", "length", 0)} mm.` },
      { question: "How many mm is 15 cm?", answer: `15 cm is ${c(15, "cm", "mm", "length", 0)} mm, the length of a small school ruler.` },
      { question: "Can I read the chart backwards, from mm to cm?", answer: `Yes. Find the millimeters on the right and read the centimeters on the left: 25 mm is ${c(25, "mm", "cm", "length", 1)} cm.` },
    ],
    related: ["cm-to-inch", "inch-to-cm", "feet-to-cm"],
  },
  {
    slug: "mb-to-gb",
    name: "MB to GB",
    keywords: { primary: "mb to gb chart", secondary: ["megabytes to gigabytes chart", "mb to gib chart"] },
    title: "MB to GB Chart – Printable, 100 to 10,000 MB",
    description: "Printable MB to GB chart from 100 to 10,000 MB, including 512, 1,024 and 2,048 MB, with decimal GB and binary GiB columns. Save it as a PDF.",
    intro:
      "Use the GB column for data plans, downloads and drive labels, which count in thousands. The GiB column counts in powers of two, the way Windows reports file sizes. Round sizes and common binary sizes such as 512 and 1,024 MB are both listed.",
    cols: [{ to: "gb", d: 3 }, { to: "gib", d: 3 }],
    sections: [
      {
        rows: [100, 128, 150, 200, 250, 256, 300, 350, 400, 450, 500, 512, 550, 600, 650, 700, 750, 800, 850, 900, 950, 1000, 1024, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2048, 2500, 3000, 3500, 4000, 4096, 5000, 6000, 7000, 8000, 8192, 9000, 10000],
        split: 2,
      },
    ],
    faqs: [
      { question: "How many GB is 1,024 MB?", answer: `1,024 MB is ${c(1024, "mb", "gb", "data-storage", 3)} GB, or ${c(1024, "mb", "gib", "data-storage", 3)} GiB.` },
      { question: "How many GB is 5,000 MB?", answer: `5,000 MB is ${c(5000, "mb", "gb", "data-storage", 3)} GB.` },
      { question: "Which column matches my mobile data plan?", answer: "Usually the GB column, at 1,000 MB per GB. Some providers count 1,024 MB instead, so check the plan's terms if you are close to the limit." },
    ],
    related: ["mbps-to-mb-s", "seconds-to-minutes"],
  },
];

const rowOf = (r) => (Array.isArray(r) ? { value: r[0], label: r[1] } : { value: r, label: roundText(r, 4) });

function build(chart) {
  const page = PAGES.find((p) => p.slug === chart.slug);
  if (!page) return null;
  const cells = (value) =>
    chart.cols.map((col) =>
      col.text ? col.text(value) : roundText(convert(value, col.from ?? page.from, col.to, page.unitCategory, col.options), col.d)
    );
  return {
    ...chart,
    page,
    h1: chart.h1 ?? `${chart.name} Chart (Printable)`,
    path: `/charts/${chart.slug}`,
    added: ADDED,
    updated: "2026-12-11", // the picture of each chart
    sections: chart.sections.map((s) => ({ ...s, rows: s.rows.map(rowOf).map((r) => ({ ...r, cells: cells(r.value) })) })),
  };
}

export const CHARTS = DATA.map(build).filter(Boolean);

export const getChart = (slug) => CHARTS.find((x) => x.slug === slug) ?? null;

export const CHARTS_PAGE = {
  path: "/charts",
  h1: "Printable Conversion Charts",
  title: "Printable Conversion Charts – Free PDF Tables",
  keywords: { primary: "printable conversion charts", secondary: ["conversion tables", "save as pdf"] },
  description: "Free printable conversion charts for length, weight, temperature, cooking, time, pressure, land and data. Print on one page or save them as a PDF.",
  intro:
    "Conversion tables made for paper: each chart has large, clear rows and fits on one page. Open one, then print it or use Save as PDF in the print window.",
  added: ADDED,
};

/** [{ id, name, items }] in the site's category order, for pages or charts that have a `category`. */
export function groupByCategory(items, categoryOf) {
  return CATEGORIES.map((cat) => ({ id: cat.id, name: cat.name, items: items.filter((i) => categoryOf(i) === cat.id) })).filter(
    (g) => g.items.length > 0
  );
}

export const chartGroups = () => groupByCategory(CHARTS, (x) => x.page.category);
export const converterUrl = (chart) => pageUrl(chart.page);
