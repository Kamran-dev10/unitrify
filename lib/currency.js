// Currency maths. Rates are "units of currency per 1 USD", as returned by
// https://open.er-api.com/v6/latest/USD. No network code here (see
// lib/currency-rates.js), so this file is safe in the browser and in tests.

// convertCurrency(100, "USD", "PKR", rates) -> 100 × rates.PKR / rates.USD
export function convertCurrency(amount, from, to, rates) {
  if (!rates) return null;
  const a = typeof amount === "string" ? (amount.trim() === "" ? NaN : Number(amount.replace(/,/g, ""))) : amount;
  if (!Number.isFinite(a) || a < 0) return null;
  const rFrom = rates[from];
  const rTo = rates[to];
  if (!rFrom || !rTo) return null;
  return (a / rFrom) * rTo;
}

// Money-style formatting: 2 decimals normally, more for tiny values.
export function formatMoney(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  const digits = Math.abs(value) >= 1 || value === 0 ? 2 : 6;
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(value);
}

// "Sun, 08 Nov 2026 00:02:31 +0000" -> "2026-11-08", for structured data
export const isoDay = (utc) => new Date(utc).toISOString().slice(0, 10);

// "Sun, 08 Nov 2026 00:02:31 +0000" -> "8 November 2026"
export function formatRatesDate(utc) {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return utc ?? "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

// Short names browsers do not know (they would say "GMT+5").
const ZONE_NAMES = { "Asia/Karachi": "PKT", "Asia/Kolkata": "IST", "Asia/Calcutta": "IST", "Asia/Dubai": "GST", "Asia/Riyadh": "AST", "Asia/Tokyo": "JST" };

function zoneName(date, timeZone) {
  if (ZONE_NAMES[timeZone]) return ZONE_NAMES[timeZone];
  // Each English locale only knows the names of its own region: EST, BST, AEST.
  const names = ["en-US", "en-GB", "en-AU"].map(
    (locale) => new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "short" }).formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? ""
  );
  return names.find((n) => /^[A-Z]{2,5}$/.test(n)) ?? names[0];
}

// "Thu, 10 Dec 2026 00:02:32 +0000" -> "10 Dec 2026, 12:02 AM (UTC)",
// with "Asia/Karachi" -> "10 Dec 2026, 5:02 AM (PKT)"
export function formatUpdated(utc, timeZone = "UTC") {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return utc ?? "";
  const options = { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone };
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", options).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${p.dayPeriod} (${zoneName(d, timeZone)})`;
}

// The full note about margins: a tooltip under the result, and a FAQ on pages that do not cover it yet.
export const MARGIN_NOTE = "This is the mid-market rate. Banks and exchange companies may add a margin, so cash rates can differ slightly.";
export const MARGIN_FAQ = { question: "Why is the rate at a bank or exchange company different?", answer: MARGIN_NOTE };
export const coversMargin = (faqs) => faqs.some((f) => /\bmargin\b|below the mid-market rate/.test(f.answer));

// Page text with rates filled in: "{100 AED>PKR}" -> the converted amount,
// "{date}" -> the rates' date. Returns null if a rate is missing, so the text
// can be left out. This way no rate is ever written by hand.
export function fillRates(text, data) {
  let ok = true;
  const out = text.replace(/\{(?:(date)|(\d+) ([A-Z]{3})>([A-Z]{3}))\}/g, (_, date, amount, from, to) => {
    const value = date ? data && formatRatesDate(data.updatedUtc) : formatMoney(convertCurrency(Number(amount), from, to, data?.rates));
    if (!value) ok = false;
    return value;
  });
  return ok ? out : null;
}

// English names for currency codes, e.g. "PKR" -> "Pakistani Rupee".
export function currencyName(code) {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "currency" }).of(code);
    return name && name !== code ? name.replace(/^./, (c) => c.toUpperCase()) : code;
  } catch {
    return code;
  }
}

// Rows of the "Common amounts" table: salaries and transfers for the Gulf
// currencies, smaller sums for the others.
const GULF_AMOUNTS = [1, 100, 200, 500, 1000, 1500, 2000, 4000, 5000, 6000, 10000];
const AMOUNTS = { AED: GULF_AMOUNTS, SAR: GULF_AMOUNTS, GBP: [1, 10, 40, 50, 100, 500, 1000] };
export const tableAmounts = (from) => AMOUNTS[from] ?? [1, 10, 50, 100, 500, 1000];

// Popular currencies first, then the rest A-Z.
const POPULAR = ["PKR", "USD", "GBP", "EUR", "AED", "SAR", "INR", "CAD", "AUD", "CNY"];

export function currencyList(rates) {
  const codes = Object.keys(rates ?? {});
  const popular = POPULAR.filter((c) => codes.includes(c));
  const rest = codes.filter((c) => !POPULAR.includes(c)).sort();
  return [...popular, ...rest].map((code) => ({ code, name: currencyName(code) }));
}
