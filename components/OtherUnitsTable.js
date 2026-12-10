import Link from "next/link";
import { otherUnits } from "@/lib/other-units";
import { unitWords } from "@/lib/unit-words";
import { getUnits } from "@/lib/convert";

// "1 centimeter in other units": 5-6 units of the same category, linked to
// their converter where the site has one.
export default function OtherUnitsTable({ page }) {
  const rows = otherUnits(page);
  if (rows.length === 0) return null;
  const from = getUnits(page.unitCategory).find((u) => u.id === page.from);
  return (
    <section data-other-units className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">1 {unitWords(from, 1)} in other units</h2>
      {page.unitCategory === "zameen" && <p className="mt-1 text-sm text-muted">Using 1 marla = 272.25 sq ft</p>}
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-surface shadow-card">
      <table className="w-full border-collapse text-left [&_td]:px-4 [&_td]:py-2 [&_th]:px-4 [&_th]:py-3 [&_th]:text-sm [&_th]:font-medium [&_th]:text-muted [&_tr]:border-b [&_tr]:border-line [&_tbody_tr:last-child]:border-b-0 sm:[&_td]:px-5 sm:[&_th]:px-5">
        <thead>
          <tr>
            <th scope="col">Unit</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ unit, text, href }) => (
            <tr key={unit.id}>
              <td>
                {href ? (
                  <Link href={href} className="text-accent underline underline-offset-2 transition-colors hover:text-accent-hover">
                    {unit.name}
                  </Link>
                ) : (
                  unit.name
                )}
              </td>
              <td className="font-medium">
                {text} {unit.symbol}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
