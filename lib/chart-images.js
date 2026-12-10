// The picture of each printable chart (public/chart-images/<slug>.png, 1000 × 1500).
// The files are made by "npm run chart-images" from the same chart data as the page;
// a test compares lib/chart-images.json with the data, so an old picture cannot stay.
import { createHash } from "node:crypto";
import { getUnits } from "./convert.js";

export const CHART_IMAGE_SIZE = { width: 1000, height: 1500 };

/** Column headings of a chart: the starting unit, then one per result column. */
export function chartHeads(chart) {
  const units = getUnits(chart.page.unitCategory);
  const symbol = (id) => units.find((u) => u.id === id)?.symbol;
  return [chart.fromLabel ?? symbol(chart.page.from), ...chart.cols.map((col) => col.label ?? symbol(col.to))];
}

/** Everything drawn on the picture; its fingerprint changes when the picture must be made again. */
export const chartImageData = (chart) => ({
  name: chart.name,
  note: chart.note ?? "",
  path: chart.path,
  heads: chartHeads(chart),
  sections: chart.sections.map((s) => ({ title: s.title ?? "", split: s.split, rows: s.rows.map((r) => [r.label, ...r.cells]) })),
});
export const chartImageHash = (chart) => createHash("sha256").update(JSON.stringify(chartImageData(chart))).digest("hex").slice(0, 16);

export function chartImage(chart) {
  const rows = chart.sections.flatMap((s) => s.rows);
  const [from, ...to] = chartHeads(chart);
  const example = rows[Math.floor(rows.length / 2)];
  return {
    src: `/chart-images/${chart.slug}.png`,
    ...CHART_IMAGE_SIZE,
    alt: `${chart.name} conversion chart with ${rows.length} rows from ${rows[0].label} to ${rows.at(-1).label}; for example, ${example.label} (${from}) is ${example.cells[0]} (${to[0]})`,
  };
}
