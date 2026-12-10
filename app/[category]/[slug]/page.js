import Link from "next/link";
import { notFound } from "next/navigation";
import Converter from "@/components/Converter";
import ConversionTable from "@/components/ConversionTable";
import PlotCalculator from "@/components/PlotCalculator";
import FeetInchesConverter from "@/components/FeetInchesConverter";
import PlotSizeAnswer from "@/components/PlotSizeAnswer";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import PageCards from "@/components/PageCards";
import PageExtras from "@/components/PageExtras";
import SourceLine from "@/components/SourceLine";
import OtherUnitsTable from "@/components/OtherUnitsTable";
import UnitInfo from "@/components/UnitInfo";
import ExtraSection from "@/components/ExtraSection";
import { lastModifiedOf } from "@/lib/site-urls";
import { PAGES, POPULAR_SIZE_PAGES, getPage, getPageBySlug, pageUrl, relatedSlugsFor } from "@/lib/pages";
import { quickAnswerFor } from "@/lib/quick-answer";
import { getCategory } from "@/lib/categories";
import { buildMetadata } from "@/lib/seo";
import { groupCrumbFor } from "@/lib/groups";
import { categoryData } from "@/lib/category-data";
import { faqSchema, webApplicationSchema } from "@/lib/schema";

// The whole page must be static (the build fails if something makes it
// per-request). It also makes unknown URLs return a real 404 status instead
// of streaming a fallback shell with status 200 first.
export const ensureStatic = "navigation";

// Everything on this page (h1, tool, content, JSON-LD) depends on the slug,
// so there is no useful static shell to show behind a <Suspense> fallback,
// and a fallback would also turn unknown URLs into soft 404s (status 200).
// `instant = false` lets the route wait for params. It does not change
// prerendering: every page in lib/pages.js is still fully built as HTML.
export const instant = false;

// Build every page in lib/pages.js at build time.
export function generateStaticParams() {
  return PAGES.map((p) => ({ category: p.category, slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { category, slug } = await params;
  const page = getPage(category, slug);
  if (!page) return {};

  return buildMetadata({
    title: page.title,
    description: page.metaDescription,
    path: pageUrl(page),
    imagePath: pageUrl(page), // this page's own opengraph-image.js
  });
}


// The first paragraph ends with a link to the category page.
function IntroAndFormula({ page }) {
  const category = getCategory(page.category);
  return (
    <section className="mt-10">
      <p className="text-lg leading-relaxed">
        {page.intro}{" "}
        {category && (
          <>
            For other units, use the{" "}
          <Link href={`/${category.id}`} className="text-accent underline transition-colors hover:text-accent-hover">
            {category.h1}
          </Link>
          .
          </>
        )}
      </p>
      {page.usage && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold tracking-tight">Where it is used</h2>
          <p className="mt-3 text-lg leading-relaxed">{page.usage}</p>
        </div>
      )}
      {page.note && <p className="mt-6 text-sm leading-relaxed text-muted">{page.note}</p>}
      {page.formula && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold tracking-tight">Formula</h2>
          <p className="mt-3 rounded-control border border-line bg-surface px-5 py-4 font-medium">
            {page.formula}
          </p>
        </div>
      )}
    </section>
  );
}

export default async function ConverterPage({ params }) {
  const { category, slug } = await params;
  const page = getPage(category, slug);
  if (!page) notFound();

  const content = <IntroAndFormula page={page} />;
  const examples = page.examples ?? [];
  const faqs = page.faqs ?? [];
  // Related entries are page slugs, or "/<category>" for the category page.
  // 5 related pairs (own list first, then same category and group) + any category links.
  const related = relatedSlugsFor(page)
    .map((r) => {
      if (!r.startsWith("/")) return getPageBySlug(r);
      const c = getCategory(r.slice(1));
      return c && { slug: c.id, h1: c.h1, href: r };
    })
    .filter(Boolean);

  // Only this page's category units go to the browser.
  const data = categoryData(page.unitCategory);
  let tool;
  if (page.tool === "plot") {
    tool = <PlotCalculator data={data}>{content}</PlotCalculator>;
  } else if (page.tool === "plot-size") {
    tool = (
      <>
        <PlotSizeAnswer size={page.size} unitId={page.from} name={`${page.size} ${page.from}`} />
        {content}
      </>
    );
  } else if (page.tool === "feet-inches") {
    tool = (
      <>
        <FeetInchesConverter data={data} />
        {content}
        <ConversionTable data={data} fromId={page.from} toId={page.to} title={page.tableTitle} rowSet={page.tableRowSet} />
      </>
    );
  } else {
    // The Converter shows the intro/formula, then the table, so the table
    // can follow the marla size picked in the converter.
    tool = (
      <Converter
        data={data}
        defaultFrom={page.from}
        defaultTo={page.to}
        defaultValue={page.defaultValue}
        alsoShow={page.alsoShow}
        compound={page.compound}
        tableRows={page.tableRows}
        tableRowSet={page.tableRowSet}
        tableAllChoices={page.tableAllChoices}
        tableTitle={page.tableTitle}
        tableFrom={page.from}
        tableTo={page.to}
      >
        {content}
      </Converter>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <JsonLd data={webApplicationSchema({ name: page.title, path: pageUrl(page), dateModified: lastModifiedOf(page) })} />
      {faqs.length > 0 && <JsonLd data={faqSchema(faqs)} />}

      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          groupCrumbFor(page.category),
          { name: getCategory(page.category)?.name ?? page.category, path: `/${page.category}` },
          { name: page.h1, path: pageUrl(page) },
        ].filter(Boolean)}
      />
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{page.h1}</h1>
      <p data-quick-answer className="mt-3 text-lg font-medium leading-relaxed text-accent">{quickAnswerFor(page)}</p>

      <div className="mt-8">{tool}</div>
      <PageExtras slug={page.slug} />

      <OtherUnitsTable page={page} />

      {examples.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Examples</h2>
          <ul className="mt-4 space-y-3">
            {examples.map((ex) => (
              <li key={ex} className="rounded-control border border-line bg-surface px-5 py-4">
                {ex}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(page.extraTables ?? []).map((t) => (
        <ConversionTable
          key={t.title}
          data={data}
          fromId={page.from}
          toId={page.to}
          title={t.title}
          rowSet={t.rows}
          compound={t.compound}
        />
      ))}

      {page.extra && <ExtraSection extra={page.extra} />}

      <UnitInfo page={page} />

      {page.showPopularSizes && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Popular plot sizes</h2>
          <PageCards pages={POPULAR_SIZE_PAGES} columns={3} />
        </section>
      )}

      {faqs.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-4 space-y-6">
            {faqs.map((f) => (
              <div key={f.question}>
                <h3 className="font-semibold">{f.question}</h3>
                <p className="mt-1 leading-relaxed text-muted">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Related converters</h2>
          <PageCards pages={related} columns={3} />
        </section>
      )}

      <SourceLine date={lastModifiedOf(page)} />
    </main>
  );
}
