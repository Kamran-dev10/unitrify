// The whole HTML document of an embedded converter (/embed/<slug>).
// Self-contained on purpose: no layout, fonts, analytics, cookies, API calls
// or any other request. Styles and script are inline; the engine and the
// theme colors are read from the site's own files at build time.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE_NAME } from "./config.js";
import { categoryData } from "./category-data.js";
import { convertWith, formatDisplay, formatResult } from "./engine.js";
import { absoluteUrl, serializeJsonLd } from "./schema.js";

const escape = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A lib file as inline script: no imports, exports or full-line comments.
const inline = (source) =>
  source
    .replace(/^import .*$/gm, "")
    .replace(/^export /gm, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

let files;
function siteFiles() {
  files ??= {
    script: ["engine.js", "embed-client.js"].map((f) => inline(readFileSync(join(process.cwd(), "lib", f), "utf8"))).join("\n"),
    // "--color-ink: #1f2937;" lines from the theme, so the widget follows the site's colors.
    colors: readFileSync(join(process.cwd(), "app", "globals.css"), "utf8").match(/--color-[a-z-]+:\s*#[0-9a-f]{6};/g).join(""),
  };
  return files;
}

const CSS = `
*{box-sizing:border-box;margin:0}
body{font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--color-ink);background:var(--color-surface)}
main{padding:12px;border:1px solid var(--color-line);border-radius:16px;max-width:600px;margin:0 auto}
.row{display:flex;align-items:flex-end;gap:8px;margin-bottom:8px}
.row>div{flex:1;min-width:0}
label{display:block;font-size:12px;line-height:16px;color:var(--color-muted)}
input,select,button{font:inherit;width:100%;height:44px;border:1px solid var(--color-field);border-radius:12px;background:var(--color-surface);color:inherit;padding:0 10px}
input{font-size:20px;font-weight:600}
button{flex:none;width:44px;padding:0;font-size:18px;cursor:pointer;color:var(--color-muted)}
input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:2px solid var(--color-accent);outline-offset:1px}
output{display:flex;align-items:baseline;gap:6px;height:52px;line-height:52px;padding:0 12px;border-radius:12px;background:var(--color-accent-tint);color:var(--color-accent);overflow:auto hidden;white-space:nowrap}
#result{font-size:26px;font-weight:700}
#result.message{font-size:14px;font-weight:500;color:var(--color-ink)}
#unit{color:var(--color-muted)}
.by{margin-top:6px;font-size:12px;line-height:18px;color:var(--color-muted);text-align:right}
a{color:var(--color-accent)}
`;

function optionsHtml(units, selected) {
  return units
    .map((u) => `<option value="${u.id}"${u.id === selected ? " selected" : ""}>${escape(u.name)} (${escape(u.symbol)})</option>`)
    .join("");
}

export function embedHtml({ name, page }) {
  const data = categoryData(page.unitCategory);
  const { option } = data;
  const value = page.defaultValue ?? 1;
  const to = data.units.find((u) => u.id === page.to);
  const result = formatDisplay(convertWith(data, value, page.from, page.to));
  const { script, colors } = siteFiles();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escape(name)} converter | ${escape(SITE_NAME)}</title>
<style>:root{${colors}}${CSS}</style>
</head>
<body>
<main>
<div class="row">
<div><label for="value">Value</label><input id="value" type="text" inputmode="decimal" autocomplete="off" value="${escape(value)}"></div>
${
  option
    ? `<div><label for="option">${escape(option.label)}</label><select id="option">${option.choices
        .map((v) => `<option value="${v}"${v === option.defaultValue ? " selected" : ""}>${formatResult(v)} ${escape(option.suffix)}</option>`)
        .join("")}</select></div>`
    : ""
}
</div>
<div class="row">
<div><label for="from">From</label><select id="from">${optionsHtml(data.units, page.from)}</select></div>
<button id="swap" type="button" aria-label="Swap units" title="Swap units">⇄</button>
<div><label for="to">To</label><select id="to">${optionsHtml(data.units, page.to)}</select></div>
</div>
<output for="value from to" aria-live="polite"><span id="result">${escape(result)}</span><span id="unit">${escape(to.symbol)}</span></output>
<p class="by">Powered by <a href="${absoluteUrl("/")}" target="_blank" rel="noopener">${escape(SITE_NAME)}</a></p>
</main>
<script>(()=>{
${script}
startWidget(${serializeJsonLd(data)});
})()</script>
</body>
</html>
`;
}
