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

// "Thu, 10 Dec 2026 00:02:32 +0000" -> "10 December 2026, 00:02 UTC"
export function formatRatesDateTime(utc) {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return utc ?? "";
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }).format(d);
  return `${formatRatesDate(utc)}, ${time} UTC`;
}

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
