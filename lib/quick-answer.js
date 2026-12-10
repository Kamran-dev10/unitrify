// The sentence under the h1 of every converter page, built from the factors:
// "1 centimeter = 0.3937 inches; to convert, divide cm by 2.54."
// Server only.
import { getUnits } from "./convert.js";
import { conversionStep, convertUnits, factorText, formatDisplay, formatResult } from "./engine.js";
import { MARLA_STANDARDS } from "./marla.js";
import { unitForSentence, unitWords } from "./unit-words.js";

const SIZES = Object.values(MARLA_STANDARDS); // 272.25 (revenue) first

// Small results keep 4 significant digits (0.06895), so the sentence stays useful.
const short = (n) => (n !== 0 && Math.abs(n) < 0.1 && Math.abs(n) >= 0.0001 ? String(Number(n.toPrecision(4))) : formatDisplay(n));

// [272.25, 250, 225] -> "272.25, 250 or 225"
const or = (list) => `${list.slice(0, -1).join(", ")} or ${list.at(-1)}`;

const amount = (n, unit) => `${short(n)} ${unitWords(unit, n)}`;

function howTo(step, symbol) {
  const k = factorText(step.k);
  if (step.type === "reciprocal") return `divide ${k} by the ${symbol} value`;
  const scale = { "×": `multiply ${symbol} by ${k}`, "÷": `divide ${symbol} by ${k}`, "": "" }[step.op];
  if (step.type === "scale") return step.k === 1 ? "keep the number as it is" : scale;
  const shift = (n) => `${n < 0 ? "subtract" : "add"} ${factorText(Math.abs(n))}`;
  if (step.before) return `${shift(step.before)}${step.before < 0 ? " from" : " to"} ${symbol}, then divide by ${k}`;
  if (!step.op) return `${shift(step.after)} ${step.after < 0 ? "from" : "to"} the ${symbol} value`;
  return `${scale}, then ${shift(step.after)}`;
}

export function quickAnswerFor(page) {
  if (page.tool === "plot") {
    const [length, width] = [25, 45];
    const sqFt = length * width;
    return `Multiply length by width in feet, then divide by the marla size: a ${length} × ${width} ft plot is ${formatResult(sqFt)} square feet, or ${formatResult(sqFt / SIZES[0])} marla of ${SIZES[0]} sq ft.`;
  }
  const pair = (marlaSize) => {
    const units = getUnits(page.unitCategory, { marlaSize });
    return [page.from, page.to].map((id) => units.find((u) => u.id === id));
  };
  const [from, to] = pair(SIZES[0]);
  const step = conversionStep(from, to);

  // The marla has three sizes in use: give every answer when the size matters.
  if (page.unitCategory === "zameen") {
    const value = page.size ?? (convertUnits(1, from, to) < 0.1 ? 1000 : 1);
    const pairs = SIZES.map(pair);
    const results = pairs.map((units) => convertUnits(value, ...units));
    if (results[0].toPrecision(9) !== results[1].toPrecision(9)) {
      const perOne = pairs.map((units) => convertUnits(1, ...units));
      const how = perOne[0] >= 1 ? `multiply ${from.symbol} by ${or(perOne.map(formatResult))}` : `divide ${from.symbol} by ${or(perOne.map((x) => formatResult(1 / x)))}`;
      return `${formatResult(value)} ${unitWords(from, value)} = ${or(results.map(short))} ${unitWords(to, 2)}, depending on the marla size (${or(SIZES)} sq ft); to convert, ${how}.`;
    }
  }

  // "60 minutes = 1 hour" says more than "1 minute = 0.0167 hours".
  let value = page.size ?? 1;
  if (step.type === "offset") value = from.symbol === "K" ? 300 : 100;
  else if (step.type === "scale" && step.op === "÷" && step.exact && Number.isInteger(step.k) && step.k > 10) value = step.k;
  return `${amount(value, from)} = ${amount(convertUnits(value, from, to), to)}; to convert, ${howTo(step, unitForSentence(from))}.`;
}
