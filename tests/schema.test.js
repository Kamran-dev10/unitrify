import { describe, it, expect } from "vitest";
import {
  organizationSchema,
  personSchema,
  webPageSchema,
  websiteSchema,
  webApplicationSchema,
  faqSchema,
  breadcrumbSchema,
  serializeJsonLd,
} from "../lib/schema.js";
import { PAGES, pageUrl } from "../lib/pages.js";
import { lastModifiedOf, siteEntries } from "../lib/site-urls.js";
import { pageSchemaData } from "../lib/page-schema.js";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "../lib/config.js";

// Every block must survive the trip to HTML and back, and have @context + @type.
function checkBlock(data) {
  const parsed = JSON.parse(serializeJsonLd(data));
  expect(parsed["@context"]).toBe("https://schema.org");
  expect(typeof parsed["@type"]).toBe("string");
  return parsed;
}

describe("JSON-LD", () => {
  it("homepage Organization and WebSite", () => {
    const org = checkBlock(organizationSchema());
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe(SITE_NAME);
    expect(org.email).toBe(CONTACT_EMAIL);
    expect(org.url).toBe(SITE_URL);
    expect(org.logo.startsWith(SITE_URL)).toBe(true);

    expect(org.sameAs.length).toBeGreaterThanOrEqual(3);
    for (const url of org.sameAs) expect(url).toMatch(/^https:\/\/[^ ]+unitrify\/?$/);
    expect(org.founder["@id"]).toBe(personSchema()["@id"]);
    expect(personSchema().worksFor["@id"]).toBe(org["@id"]);

    const site = checkBlock(websiteSchema());
    expect(site.publisher["@id"]).toBe(org["@id"]);
    expect(site["@type"]).toBe("WebSite");
    expect(site.name).toBe(SITE_NAME);
  });

  it("WebApplication carries dateModified from the page data (YYYY-MM-DD)", () => {
    for (const p of PAGES) {
      const date = lastModifiedOf(p);
      expect(date, pageUrl(p)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(checkBlock(webApplicationSchema({ name: p.title, path: pageUrl(p), dateModified: date })).dateModified).toBe(date);
    }
    expect(webApplicationSchema({ name: "x", path: "/x" })).not.toHaveProperty("dateModified");
  });

  it("every converter page has valid WebApplication, FAQ and breadcrumb data", () => {
    for (const p of PAGES) {
      const app = checkBlock(webApplicationSchema({ name: p.title, path: pageUrl(p) }));
      expect(app["@type"]).toBe("WebApplication");
      expect(app.applicationCategory).toBe("UtilitiesApplication");
      expect(app.operatingSystem).toBe("Any");
      expect(app.offers.price).toBe("0");
      expect(app.url).toBe(`${SITE_URL}${pageUrl(p)}`);

      if (p.faqs?.length) checkBlock(faqSchema(p.faqs));
      checkBlock(breadcrumbSchema([{ name: "Home", path: "/" }, { name: p.h1, path: pageUrl(p) }]));
    }
  });

  it("every sitemap page has WebPage data with a real date, and a reviewer on converter and chart pages", () => {
    for (const e of siteEntries()) {
      const page = checkBlock(webPageSchema(pageSchemaData(e.path)));
      expect(page["@type"], e.path).toMatch(/^(Web|About|Contact)Page$/);
      expect(page.url, e.path).toBe(e.path === "/" ? SITE_URL : `${SITE_URL}${e.path}`);
      expect(page.name, e.path).toBeTruthy();
      expect(page.description, e.path).toBeTruthy();
      expect(page.dateModified, e.path).toBe(e.lastModified);
      if (e.page.unitCategory || /^\/(charts|currency-converter)\/./.test(e.path)) expect(page.reviewedBy["@type"], e.path).toBe("Person");
    }
    expect(webPageSchema(pageSchemaData("/about"))).not.toHaveProperty("reviewedBy");
    expect(pageSchemaData("/not-a-page")).toBeNull();
    // Currency pages: the day of the rates when it is later than the last edit, never an older one.
    expect(pageSchemaData("/currency-converter/usd-to-pkr", "2030-01-02").dateModified).toBe("2030-01-02");
    expect(pageSchemaData("/currency-converter/usd-to-pkr", "2020-01-02").dateModified).not.toBe("2020-01-02");
  });

  it('"<" in text cannot close the script tag', () => {
    const out = serializeJsonLd(faqSchema([{ question: "</script>", answer: "a < b" }]));
    expect(out.includes("<")).toBe(false);
    expect(JSON.parse(out).mainEntity[0].name).toBe("</script>");
  });
});
