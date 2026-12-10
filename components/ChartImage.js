import Link from "next/link";
import { chartImage } from "@/lib/chart-images";

// The picture of a printable chart as a link: to the chart page on a converter
// page, to the full-size file on the chart page. A plain <img>, so search
// engines and Pinterest get the real file address. width/height keep its space free.
export default function ChartImage({ chart, href, className = "" }) {
  const { src, width, height, alt } = chartImage(chart);
  // eslint-disable-next-line @next/next/no-img-element -- already small, and the URL must stay stable
  const img = <img src={src} width={width} height={height} alt={alt} loading="lazy" decoding="async" className="h-auto w-full" />;
  const box = `block overflow-hidden rounded-control border border-line ${className}`;
  return href.endsWith(".png") ? (
    <a href={href} className={box}>
      {img}
    </a>
  ) : (
    <Link href={href} prefetch={false} className={box}>
      {img}
    </Link>
  );
}
