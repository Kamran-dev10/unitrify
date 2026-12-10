import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import CodeBox from "@/components/CodeBox";
import JsonLd from "@/components/JsonLd";
import PageCards from "@/components/PageCards";
import PrintButton from "@/components/PrintButton";
import SourceLine from "@/components/SourceLine";
import { CHARTS, CHARTS_PAGE, converterUrl, getChart } from "@/lib/charts";
import ChartImage from "@/components/ChartImage";
import { chartHeads, chartImage } from "@/lib/chart-images";
import { absoluteUrl, faqSchema } from "@/lib/schema";
import { buildMetadata } from "@/lib/seo";
import { lastModifiedOf } from "@/lib/site-urls";
import { chartShareCode } from "@/lib/widgets";
import "./print.css";

// Fully prerendered, real 404s: same reasons as app/[category]/[slug]/page.js.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return CHARTS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const chart = getChart((await params).slug);
  if (!chart) return {};
  const { src, ...image } = chartImage(chart);
  return buildMetadata({ ...chart, image: { url: src, ...image } });
}

// Blocks side by side on a wide screen. On a phone, two-column tables still fit
// in pairs; wider ones go one per row.
const GRID = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" };

function Blocks({ rows, split, heads, caption }) {
  const size = Math.ceil(rows.length / split);
  const blocks = Array.from({ length: split }, (_, i) => rows.slice(i * size, (i + 1) * size)).filter((b) => b.length > 0);
  const phone = heads.length === 2 && split > 1 ? "grid-cols-2" : "grid-cols-1";
  return (
    <div data-chart-blocks style={{ "--blocks": split }} className={`mt-4 grid items-start gap-3 ${phone} ${GRID[split]}`}>
      {blocks.map((block) => (
        <table key={block[0].label} className="w-full border-collapse border border-line bg-surface text-left text-sm tabular-nums">
          <caption className="sr-only">
            {caption}, {block[0].label} to {block.at(-1).label}
          </caption>
          <thead>
            <tr className="border-b border-line">
              {heads.map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-medium text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.map((r) => (
              <tr key={r.label} className="border-b border-line last:border-b-0">
                <td className="px-3 py-1.5">{r.label}</td>
                {r.cells.map((cell, i) => (
                  <td key={i} className="px-3 py-1.5 font-medium">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

export default async function ChartPage({ params }) {
  const chart = getChart((await params).slug);
  if (!chart) notFound();

  const heads = chartHeads(chart);
  const related = chart.related.map(getChart).map((c) => ({ slug: c.slug, h1: `${c.name} chart`, href: c.path }));

  return (
    <main data-page="chart" className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <JsonLd data={faqSchema(chart.faqs)} />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Charts", path: CHARTS_PAGE.path },
          { name: `${chart.name} chart`, path: chart.path },
        ]}
      />
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{chart.h1}</h1>
      <p data-no-print className="mt-4 text-lg leading-relaxed">
        {chart.intro}
      </p>
      <div data-no-print className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <PrintButton />
        <Link href={converterUrl(chart)} className="inline-flex min-h-11 items-center text-accent underline transition-colors hover:text-accent-hover">
          Open the live converter
        </Link>
      </div>

      {chart.note && <p className="mt-6 text-sm text-muted">{chart.note}</p>}
      {chart.sections.map((s) => (
        <section key={s.title ?? "all"} data-chart-section className="mt-8">
          {s.title && <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>}
          <Blocks rows={s.rows} split={s.split} heads={heads} caption={s.title ?? chart.name} />
        </section>
      ))}
      <p className="mt-2 hidden text-xs print:block">Source: {absoluteUrl(chart.path).replace(/^https?:\/\//, "")}</p>

      <div data-no-print>
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Chart as a picture</h2>
          <p className="mt-1 text-sm text-muted">Save it to your phone or pin it. Open the picture to see it full size.</p>
          <ChartImage chart={chart} href={chartImage(chart).src} className="mt-4 max-w-sm" />
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Questions about this chart</h2>
          <div className="mt-4 space-y-6">
            {chart.faqs.map((f) => (
              <div key={f.question}>
                <h3 className="font-semibold">{f.question}</h3>
                <p className="mt-1 leading-relaxed text-muted">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Share this chart</h2>
          <p className="mb-3 mt-1 text-sm text-muted">Copy this link into your own page or lesson notes.</p>
          <CodeBox code={chartShareCode(chart.slug)} label="chart link" />
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Related charts</h2>
          <PageCards pages={related} columns={3} />
        </section>

        <SourceLine date={lastModifiedOf(chart)} />
      </div>
    </main>
  );
}
