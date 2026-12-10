import Link from "next/link";
import { CURRENCY_PAGES, toolPageUrl } from "@/lib/tools";
import { convertCurrency, formatMoney } from "@/lib/currency";

// Every currency pair with a page: the rate both ways, from the same rates as
// the converter above. `current`: slug of this page, shown without a link.
export default function PopularPairsTable({ rates, current }) {
  const rate = (from, to) => formatMoney(convertCurrency(1, from, to, rates));
  return (
    <section data-popular-pairs className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">Popular pairs</h2>
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-surface shadow-card">
        <table className="w-full border-collapse text-left tabular-nums [&_tbody_tr:last-child]:border-b-0 [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-3 [&_th]:text-sm [&_th]:font-medium [&_th]:text-muted [&_tr]:border-b [&_tr]:border-line sm:[&_td]:px-5 sm:[&_th]:px-5">
          <thead>
            <tr>
              <th scope="col">Pair</th>
              <th scope="col">Rate</th>
              <th scope="col">Inverse</th>
            </tr>
          </thead>
          <tbody>
            {CURRENCY_PAGES.map((p) => (
              <tr key={p.slug}>
                <td className="whitespace-nowrap">
                  {p.slug === current ? (
                    <span className="font-medium">
                      {p.from}/{p.to}
                    </span>
                  ) : (
                    <Link
                      href={toolPageUrl(p)}
                      aria-label={p.h1}
                      className="inline-flex min-h-7 items-center text-accent underline underline-offset-2 transition-colors hover:text-accent-hover"
                    >
                      {p.from}/{p.to}
                    </Link>
                  )}
                </td>
                <td className="font-medium">{rate(p.from, p.to)}</td>
                <td>{rate(p.to, p.from)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
