// The phrases each key page should answer, the primary one first.
// Used by keywords.test.js (title, h1, description) and by the browser test
// that counts them on the rendered page (tests/e2e/site.e2e.js).

export const KEYWORD_PAGES = {
  "/": ["unit converter"],
  "/converters": ["unit converter list"],
  "/length/cm-to-inch": ["cm to inches", "convert cm to inches", "centimeters to inches", "centimetres to inches", "cm to inch conversion", "cm into inches", "how many cm in an inch"],
  "/length/cm-to-mm": ["cm to mm", "centimeters to millimeters", "cm to mm conversion", "how to convert cm to mm", "how many mm in 1 cm"],
  "/currency-converter/aed-to-pkr": ["aed to pkr", "uae dirham to pakistani rupee", "dirham rate today in pakistan", "dubai currency to pakistani rupees", "100 dirhams in pakistani rupees"],
  "/currency-converter/gbp-to-pkr": ["gbp to pkr", "pound to pakistani rupee", "british pound rate in pakistan today", "pound sterling to pkr", "1 pound in pakistani rupees"],
  "/currency-converter/usd-to-eur": ["usd to eur", "dollar to euro", "us dollar to euro exchange rate", "convert dollars to euros", "american dollar to euro"],
  "/currency-converter/eur-to-pkr": ["eur to pkr", "euro to pkr", "1 euro to pkr", "euro rate in pakistan today"],
  "/currency-converter/eur-to-gbp": ["eur to gbp", "euro to pounds", "euros to pounds", "euro to pound"],
  "/time/minutes-to-hours": ["minutes to hours", "20 minutes in hours", "45 minutes to hours"],
  "/time/seconds-to-minutes": ["seconds to minutes", "60 seconds in minutes"],
  "/zameen/marla-to-sq-ft": ["marla to square feet", "12 marla in square feet", "15 marla in square feet", "marla to sq ft"],
  "/weight/grams-to-kg": ["grams to kg", "g to kg", "how many g in a kg"],
  "/pressure/psi-to-bar": ["psi to bar", "convert psi to bar", "20 psi to bar", "35 psi to bar"],
  "/pressure/kpa-to-psi": ["kpa to psi"],
  "/torque/nm-to-ft-lbs": ["nm to ft-lbs", "nm to ft lbs"],
  "/torque/nm-to-in-lbs": ["nm to in-lbs", "nm to in lbs"],
  "/data-transfer/mbps-to-mb-s": ["mbps to mb/s", "mbps to megabytes", "mbps to mb"],
  "/energy/kj-to-kcal": ["kj to kcal"],
  "/data-storage/mb-to-gb": ["mb to gb", "1000 mb to gb"],
  "/data-storage/gb-to-mb": ["gb to mb"],
  "/data-storage/gb-to-tb": ["gb to tb", "2000 gb to tb"],
};

// How often a phrase appears as whole words; "1,000" counts as "1000".
export function countPhrase(text, phrase) {
  const escaped = phrase.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const clean = text.toLowerCase().replace(/(\d),(?=\d{3})/g, "$1").replace(/\s+/g, " ");
  return (clean.match(new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "g")) ?? []).length;
}
