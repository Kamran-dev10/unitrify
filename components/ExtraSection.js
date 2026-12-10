import Link from "next/link";

// One short, practical section from the page data: a real-world example or a
// common mistake. extra: { heading, text }
// and optionally link: { href, text } after the text.
export default function ExtraSection({ extra }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">{extra.heading}</h2>
      <p className="mt-3 text-lg leading-relaxed">{extra.text}</p>
      {extra.link && (
        <Link
          href={extra.link.href}
          className="mt-2 inline-flex min-h-11 items-center text-accent underline transition-colors hover:text-accent-hover"
        >
          {extra.link.text}
        </Link>
      )}
    </section>
  );
}
