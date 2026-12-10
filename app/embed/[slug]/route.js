import { WIDGETS, getWidget } from "@/lib/widgets";
import { embedHtml } from "@/lib/embed-html";

// Embedded converters for other websites. A route handler, not a page, so the
// site's layout (header, footer, analytics, cookie banner) is never part of it.
// next.config.mjs sends noindex and allows framing for /embed/* only.
export function generateStaticParams() {
  return WIDGETS.map((w) => ({ slug: w.slug }));
}

export async function GET(_request, { params }) {
  const widget = getWidget((await params).slug);
  if (!widget) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(embedHtml(widget), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
