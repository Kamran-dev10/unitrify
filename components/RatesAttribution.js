import { formatRatesDateTime } from "@/lib/currency";

// Shown under the result on every page with exchange rates.
// updatedUtc is the provider's own timestamp, never the build time.
export default function RatesAttribution({ updatedUtc }) {
  return (
    <div className="mt-4 space-y-1 text-sm text-muted">
      <p>
        Rate last updated: <time dateTime={new Date(updatedUtc).toISOString()}>{formatRatesDateTime(updatedUtc)}</time>
      </p>
      <p>
        This is the mid-market rate. Banks and exchange companies may add a margin, so cash rates can differ slightly.
      </p>
      {/* Attribution link required by ExchangeRate-API, kept exactly as given. */}
      <p className="underline">
        <a href="https://www.exchangerate-api.com">Rates By Exchange Rate API</a>
      </p>
    </div>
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
