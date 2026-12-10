import Link from "next/link";
import { groupCrumbFor } from "@/lib/groups";
import { notFound } from "next/navigation";
import { CURRENCY_PAGES, getTool, relatedToolSlugs } from "@/lib/tools";
import { buildMetadata } from "@/lib/seo";
import { getRates } from "@/lib/currency-rates";
import { MARGIN_FAQ, convertCurrency, coversMargin, currencyList, fillRates, formatMoney, isoDay, tableAmounts } from "@/lib/currency";
import PopularPairsTable from "@/components/PopularPairsTable";
import RateHistoryChart from "@/components/RateHistoryChart";
import { getRateHistory } from "@/lib/currency-history";
import ToolShell from "@/components/ToolShell";
import CurrencyConverter from "@/components/CurrencyConverter";
import RatesAttribution, { NoRatesMessage } from "@/components/RatesAttribution";
import FaqSection from "@/components/FaqSection";

// Same setup as the unit pair pages: fully static, real 404 for unknown slugs.
export const ensureStatic = "navigation";
export const instant = false;

const tool = getTool("currency-converter");
const getPage = (slug) => CURRENCY_PAGES.find((p) => p.slug === slug) ?? null;
const url = (p) => `/currency-converter/${p.slug}`;
const fmtAmount = (n) => n.toLocaleString("en-US");

export function generateStaticParams() {
  return CURRENCY_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = getPage(slug);
  if (!p) return {};
  return buildMetadata({ title: p.title, description: p.metaDescription, path: url(p) });
}

// FAQs: the page's own (rates filled in from the cached rates), or two
// standard ones with amounts, then one fixed question per pair.
function buildFaqs(p, data) {
  const [a, b] = p.amounts;
  const answer = (n, from, to) => `${fmtAmount(n)} ${from} is about {${n} ${from}>${to}} ${to} at the latest mid-market rate.`;
  const forward = { question: `How much is ${fmtAmount(a)} ${p.from} in ${p.to}?`, answer: answer(a, p.from, p.to) };
  const reverse = { question: `How many ${p.from} is ${fmtAmount(b)} ${p.to}?`, answer: answer(b, p.to, p.from) };
  const own = [...(p.faqs ?? [forward]), reverse, p.extraFaq];
  return [...own, ...(coversMargin(own) ? [] : [MARGIN_FAQ])]
    .map((f) => ({ ...f, answer: fillRates(f.answer, data) }))
    .filter((f) => f.answer);
}

export default async function CurrencyPairPage({ params }) {
  const { slug } = await params;
  const p = getPage(slug);
  if (!p) notFound();

  const data = await getRates();
  const rates = data?.rates ?? null;
  const one = rates ? formatMoney(convertCurrency(1, p.from, p.to, rates)) : null;
  const inverse = rates ? formatMoney(convertCurrency(1, p.to, p.from, rates)) : null;
  const history = (await getRateHistory()).map((d) => {
    const value = convertCurrency(1, p.from, p.to, d.rates);
    return { date: d.date, value, text: formatMoney(value) };
  });
  const related = relatedToolSlugs(p, CURRENCY_PAGES).map(getPage).filter(Boolean).map((r) => ({ ...r, href: url(r) }));

  return (
    <ToolShell
      crumbs={[
        { name: "Home", path: "/" },
        groupCrumbFor("currency-converter"),
        { name: tool.name, path: "/currency-converter" },
        { name: p.h1, path: url(p) },
      ].filter(Boolean)}
      h1={p.h1}
      appName={p.title}
      quickAnswer={one ? `1 ${p.from} = ${one} ${p.to}, and 1 ${p.to} = ${inverse} ${p.from}` : null}
      dateModified={data ? isoDay(data.updatedUtc) : undefined}
      tool={
        data ? (
          <>
            <CurrencyConverter rates={rates} currencies={currencyList(rates)} defaultFrom={p.from} defaultTo={p.to} />
            <RatesAttribution updatedUtc={data.updatedUtc} />
          </>
        ) : (
          <NoRatesMessage />
        )
      }
      related={related}
    >
      <p className="mt-10 text-lg leading-relaxed">
        {p.intro} For other values, use the{" "}
        <Link href="/currency-converter" className="text-accent underline transition-colors hover:text-accent-hover">
          {tool.h1}
        </Link>
        .
      </p>

      {rates && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">
            {p.tableTitle ?? `Common amounts in ${p.to}`}
          </h2>
          <div className="mt-4 overflow-x-auto rounded-card border border-line bg-surface shadow-card">
            <table className="w-full min-w-[18rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-3 text-sm font-medium text-muted">{p.from}</th>
                  <th scope="col" className="px-5 py-3 text-sm font-medium text-muted">{p.to}</th>
                </tr>
              </thead>
              <tbody>
                {tableAmounts(p.from).map((n) => (
                  <tr key={n} className="border-b border-line last:border-b-0">
                    <td className="whitespace-nowrap px-5 py-3">
                      {fmtAmount(n)} {p.from}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-medium">
                      {formatMoney(convertCurrency(n, p.from, p.to, rates))} {p.to}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Last 30 days</h2>
          <RateHistoryChart points={history} from={p.from} to={p.to} />
        </section>
      )}

      {rates && <PopularPairsTable rates={rates} current={p.slug} />}

      <FaqSection faqs={buildFaqs(p, data)} />
    </ToolShell>
  );
}
