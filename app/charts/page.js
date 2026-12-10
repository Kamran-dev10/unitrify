import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import PageCards from "@/components/PageCards";
import { CHARTS, CHARTS_PAGE, chartGroups } from "@/lib/charts";
import { itemListSchema } from "@/lib/schema";
import { buildMetadata } from "@/lib/seo";
import { WIDGETS_PAGE } from "@/lib/widgets";

export const metadata = buildMetadata(CHARTS_PAGE);

export default function ChartsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <JsonLd data={itemListSchema({ name: CHARTS_PAGE.h1, path: CHARTS_PAGE.path, items: CHARTS.map((c) => ({ name: c.h1, path: c.path })) })} />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Charts", path: CHARTS_PAGE.path },
        ]}
      />
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{CHARTS_PAGE.h1}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{CHARTS_PAGE.intro}</p>
      {chartGroups().map((g) => (
        <section key={g.id} className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">{g.name}</h2>
          <PageCards pages={g.items.map((c) => ({ slug: c.slug, h1: `${c.name} chart`, href: c.path }))} />
        </section>
      ))}
      <p className="mt-12 leading-relaxed">
        Have a website? Our{" "}
        <Link href={WIDGETS_PAGE.path} className="text-accent underline transition-colors hover:text-accent-hover">
          free widgets
        </Link>{" "}
        put a live converter on your own page.
      </p>
    </main>
  );
}
