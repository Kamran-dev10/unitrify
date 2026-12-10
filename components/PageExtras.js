import Link from "next/link";
import { Printer } from "lucide-react";
import ChartImage from "@/components/ChartImage";
import CodeBox from "@/components/CodeBox";
import { getChart } from "@/lib/charts";
import { WIDGETS_PAGE, embedCode, getWidget } from "@/lib/widgets";

// Under a converter, when the page has them: a link to its printable chart and
// a closed box with the code to add the converter to another website.
export default function PageExtras({ slug }) {
  const chart = getChart(slug);
  const widget = getWidget(slug);
  if (!chart && !widget) return null;
  return (
    <div data-page-extras className="mt-6 text-sm">
      {chart && (
        <Link
          href={chart.path}
          prefetch={false}
          className="inline-flex min-h-11 items-center gap-2 font-medium text-accent transition-colors hover:text-accent-hover"
        >
          <Printer aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
          Printable chart
        </Link>
      )}
      {chart && <ChartImage chart={chart} href={chart.path} className="mb-3 mt-1 max-w-56" />}
      {widget && (
        <details>
          <summary className="min-h-11 cursor-pointer py-3 text-muted transition-colors hover:text-ink">
            Add this converter to your website
          </summary>
          <div className="mt-2">
            <CodeBox code={embedCode(widget)} label="widget code" />
            <Link
              href={WIDGETS_PAGE.path}
              prefetch={false}
              className="mt-1 inline-flex min-h-11 items-center text-accent underline transition-colors hover:text-accent-hover"
            >
              See all free widgets
            </Link>
          </div>
        </details>
      )}
    </div>
  );
}
