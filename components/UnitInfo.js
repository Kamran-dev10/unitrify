import { getUnits } from "@/lib/convert";
import { unitInfoFor } from "@/lib/unit-info";

// "About these units": shown only where lib/unit-info.js has an entry.
export default function UnitInfo({ page }) {
  const info = unitInfoFor(page, getUnits(page.unitCategory));
  if (info.length === 0) return null;
  return (
    <section data-unit-info className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">{info.length === 1 ? "About this unit" : "About these units"}</h2>
      <div className="mt-4 space-y-5">
        {info.map(({ unit, text }) => (
          <div key={unit.id}>
            <h3 className="font-semibold">
              {unit.name} ({unit.symbol})
            </h3>
            <p className="mt-1 leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
