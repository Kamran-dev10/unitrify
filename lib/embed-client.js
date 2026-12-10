// The browser code of an embedded converter (/embed/<slug>). Plain DOM, no React.
// lib/embed-html.js inlines this file together with lib/engine.js, so the
// widget uses exactly the same maths and number format as the site.
import { convertWith, formatSmart, inputMessageFor, prettyNumber } from "./engine.js";

export function startWidget(data) {
  const $ = (id) => document.getElementById(id);
  const [value, from, to, option, result, unit] = ["value", "from", "to", "option", "result", "unit"].map($);

  function update() {
    const options = option ? { [data.option.key]: Number(option.value) } : {};
    const answer = convertWith(data, value.value, from.value, to.value, options);
    const empty = value.value.trim() === "";
    const message = !empty && answer === null ? inputMessageFor(value.value, data.allowNegative) || "This value cannot be converted." : "";
    value.setAttribute("aria-invalid", String(Boolean(message)));
    result.textContent = message || prettyNumber(formatSmart(answer));
    result.className = message ? "message" : "";
    unit.textContent = message || empty ? "" : data.units.find((u) => u.id === to.value).symbol;
  }

  $("swap").addEventListener("click", () => {
    [from.value, to.value] = [to.value, from.value];
    update();
  });
  for (const el of [value, from, to, option]) el?.addEventListener("input", update);
  update();
}
