import LocalTime from "@/components/LocalTime";
import { MARGIN_NOTE } from "@/lib/currency";

// One small line under the result on every page with exchange rates.
// updatedUtc is the provider's own timestamp, never the build time.
// The link to the provider is required by its free plan.
// Room for two lines on phones, so the visitor's local time never moves the page.
export default function RatesAttribution({ updatedUtc }) {
  return (
    <p data-rates-note className="mt-4 min-h-10 text-[13px] leading-5 text-muted sm:min-h-5">
      Updated <LocalTime utc={updatedUtc} />
      {"\u00a0· "}
      <span title={MARGIN_NOTE} className="cursor-help whitespace-nowrap">
        Mid-market rate
      </span>
      {"\u00a0· "}
      <span className="whitespace-nowrap">
        Source:{" "}
        <a href="https://www.exchangerate-api.com" className="underline underline-offset-2 transition-colors hover:text-accent">
          ExchangeRate-API
        </a>
      </span>
    </p>
  );
}

export function NoRatesMessage() {
  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
      <p className="text-lg font-semibold">Exchange rates are not available right now.</p>
      <p className="mt-2 text-muted">We could not load today&apos;s rates. Please check again a little later.</p>
    </div>
  );
}
