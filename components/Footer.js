import Link from "next/link";
import { cacheLife } from "next/cache";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/config";
import { ALL_CONVERTERS_PAGE, groupPath } from "@/lib/groups";
import { keyPages } from "@/lib/popular";
import { CookieSettingsButton } from "@/components/CookieConsent";

// The year is read once at build time and cached, so the footer stays static.
async function getYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

// Only the main list and the everyday groups and hubs: the niche groups are one
// click away on /converters, so they do not get a link from every page.
const CONVERTER_LINKS = [
  { href: ALL_CONVERTERS_PAGE.path, label: "All converters", strong: true },
  { href: groupPath("common"), label: "Everyday units" },
  { href: groupPath("land"), label: "Pakistani land" },
  { href: "/length", label: "Length" },
  { href: "/weight", label: "Weight" },
  { href: "/temperature", label: "Temperature" },
  { href: "/currency-converter", label: "Currency" },
  { href: "/charts", label: "Charts" },
];

const COMPANY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/how-we-verify", label: "How we verify" },
  { href: "/widgets", label: "Widgets" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
];

const linkClass = "inline-flex min-h-7 items-center py-0.5 text-sm text-muted transition-colors hover:text-accent";

// Footer titles are plain text, not headings, so they stay out of the page outline.
function Column({ title, links, children }) {
  return (
    <div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <ul className="mt-3 space-y-1.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={`${linkClass} ${l.strong ? "font-medium text-ink" : ""}`}>
              {l.label}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </div>
  );
}

export default async function Footer() {
  const year = await getYear();

  return (
    <footer className="mt-20 border-t border-line bg-subtle">
      <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-12">
        <nav aria-labelledby="footer-popular" className="mb-10 border-b border-line pb-10">
          <p id="footer-popular" className="text-sm font-semibold text-ink">
            Popular
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-4">
            {keyPages().map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid gap-10 md:grid-cols-[1fr_2.3fr]">
          <div className="max-w-xs">
            <p className="flex items-baseline gap-2">
              <Link href="/" className="text-lg font-bold tracking-tight text-ink transition-colors hover:text-accent">
                {SITE_NAME}
              </Link>
              <span className="text-xs text-muted">Unit Converter</span>
            </p>
            <p className="mt-2 text-sm font-medium text-ink">Every measurement, one place.</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Free converters for 76 kinds of units, from everyday length and weight to Pakistani land, with
              exact factors and a clear source.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-3 inline-flex min-h-7 items-center text-sm font-medium text-accent underline-offset-2 hover:underline"
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8">
            <Column title="Converters" links={CONVERTER_LINKS} />
            <Column title="Company" links={COMPANY_LINKS}>
              {process.env.NEXT_PUBLIC_GA_ID && (
                <li>
                  <CookieSettingsButton className={`${linkClass} min-h-7 text-left`} />
                </li>
              )}
            </Column>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {SITE_NAME}
          </p>
          <p>Factors verified against NIST SP 811</p>
        </div>
      </div>
    </footer>
  );
}
