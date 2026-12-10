import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CodeBox from "@/components/CodeBox";
import { pageUrl } from "@/lib/pages";
import { buildMetadata } from "@/lib/seo";
import { WIDGETS, WIDGETS_PAGE, embedCode, widgetGroups } from "@/lib/widgets";

export const metadata = buildMetadata(WIDGETS_PAGE);

export default function WidgetsPage() {
  const demo = WIDGETS[0];
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Widgets", path: WIDGETS_PAGE.path },
        ]}
      />
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{WIDGETS_PAGE.h1}</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Put a working converter on your blog, shop, school or recipe site. Each widget is a small, fast frame that
        runs in the visitor&apos;s browser, with no cookies, no tracking and no sign-up. It is free for personal and
        commercial sites.
      </p>

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">What it looks like</h2>
        {/* Fixed height, so nothing moves when the frame loads. */}
        <iframe
          src={`/embed/${demo.slug}`}
          title={`${demo.name} converter`}
          width="100%"
          height="260"
          loading="lazy"
          className="mt-4 max-w-[480px] border-0"
        />
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">How to add one</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
          <li>Open a converter below and copy the code.</li>
          <li>Paste it where your site accepts HTML, such as a Custom HTML block in WordPress.</li>
          <li>Publish the page. The widget adapts to any width from 320 to 600 pixels.</li>
        </ol>
      </section>

      {widgetGroups().map((g) => (
        <section key={g.id} className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">{g.name}</h2>
          <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-surface shadow-card">
            {g.items.map((w) => (
              <li key={w.slug} className="px-5 py-1">
                <details>
                  <summary className="min-h-11 cursor-pointer py-2.5 font-medium transition-colors hover:text-accent">
                    {w.name}
                  </summary>
                  <div className="pb-4">
                    <p className="mb-3 text-sm">
                      <Link href={pageUrl(w.page)} prefetch={false} className="text-accent underline">
                        See the full converter
                      </Link>
                    </p>
                    <CodeBox code={embedCode(w)} label={`${w.name} widget code`} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
