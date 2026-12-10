// JSON-LD (structured data) builders. Each returns a plain object;
// components/JsonLd.js turns it into a <script type="application/ld+json">.
import { CONTACT_EMAIL, FOUNDER, SITE_NAME, SITE_URL, SOCIAL_PROFILES } from "./config.js";

const CONTEXT = "https://schema.org";

// Absolute URL for a path like "/zameen/marla-to-sq-ft" ("/" -> SITE_URL).
export function absoluteUrl(path = "/") {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

// The 512 px favicon (app/icon.js) is used as the logo.
export const LOGO_PATH = "/icon/512";

// Fixed ids, so blocks on every page point at the same organization, site and person.
const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const PERSON_ID = `${SITE_URL}/about#founder`;

// On every page (app/layout.js).
export function organizationSchema() {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl(LOGO_PATH),
    email: CONTACT_EMAIL,
    founder: { "@type": "Person", "@id": PERSON_ID, name: FOUNDER },
    sameAs: SOCIAL_PROFILES,
  };
}

export function websiteSchema() {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: { "@id": ORG_ID },
  };
}

// The founder, on /about; converter and chart pages name the same person as reviewer.
export function personSchema() {
  return {
    "@context": CONTEXT,
    "@type": "Person",
    "@id": PERSON_ID,
    name: FOUNDER,
    jobTitle: "Founder",
    url: absoluteUrl("/about"),
    worksFor: { "@type": "Organization", "@id": ORG_ID, name: SITE_NAME },
  };
}

// type: "WebPage" or a subtype such as "AboutPage". dateModified: YYYY-MM-DD.
export function webPageSchema({ type = "WebPage", name, description, path, dateModified, reviewed = false, breadcrumb = true }) {
  const url = absoluteUrl(path);
  return {
    "@context": CONTEXT,
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    dateModified,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", "@id": WEBSITE_ID, name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": ORG_ID },
    ...(breadcrumb && { breadcrumb: { "@id": `${url}#breadcrumb` } }),
    ...(reviewed && { reviewedBy: { "@type": "Person", "@id": PERSON_ID, name: FOUNDER, url: absoluteUrl("/about") } }),
  };
}

// page: an entry from lib/pages.js; path: its URL path.
// dateModified (YYYY-MM-DD, optional): when the page content last changed.
export function webApplicationSchema({ name, path, dateModified }) {
  return {
    "@context": CONTEXT,
    "@type": "WebApplication",
    name,
    url: absoluteUrl(path),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    ...(dateModified ? { dateModified } : {}),
  };
}

export function faqSchema(faqs) {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

// A list page (group pages, /converters): name, its path, and items [{ name, path }].
export function itemListSchema({ name, path, items }) {
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    name,
    url: absoluteUrl(path),
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

// items: [{ name, path }]
export function breadcrumbSchema(items) {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(items.at(-1).path)}#breadcrumb`,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

// Safe text for a <script type="application/ld+json"> tag.
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
