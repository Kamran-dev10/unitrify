import Link from "next/link";
import { FOUNDER } from "@/lib/config";

// "11 Nov 2026" from "2026-11-11", in UTC so the build machine's time zone never shifts it.
export function formatPageDate(iso) {
  const [, day, month, year] = new Date(`${iso}T00:00:00Z`).toUTCString().split(" ");
  return `${Number(day)} ${month} ${year}`;
}

// "Reviewed by ..., founder", linked to the bio on /about.
export function ReviewedBy({ className = "" }) {
  return (
    <p data-reviewed-by className={`text-sm text-muted ${className}`}>
      Reviewed by{" "}
      <Link href="/about" className="text-accent underline-offset-2 hover:underline">
        {FOUNDER}
      </Link>
      , founder
    </p>
  );
}

// Small trust line at the end of every converter and category page:
// where the factors come from, when the page last changed, and how we check them.
export default function SourceLine({ date }) {
  return (
    <div className="mt-12 border-t border-line pt-6">
    <ReviewedBy />
    <p data-source-line className="mt-1 text-[13px] leading-5 text-muted">
      <span className="whitespace-nowrap">
        Updated <time dateTime={date}>{formatPageDate(date)}</time>
      </span>
      {" · "}
      Factors from NIST SP 811 and SI definitions
      {" · "}
      <Link href="/how-we-verify" className="text-accent underline-offset-2 hover:underline">
        How we verify these conversions
      </Link>
    </p>
    </div>
  );
}
