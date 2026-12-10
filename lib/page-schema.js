// What webPageSchema() needs for a page, looked up by its path, so pages do not
// repeat their title, description and date. Server only.
import { buildTitle } from "./seo.js";
import { siteEntries } from "./site-urls.js";

const ENTRIES = new Map(siteEntries().map((e) => [e.path, e]));
const TYPES = { "/about": "AboutPage", "/contact": "ContactPage" };
const NOT_REVIEWED = /^\/(about|contact|privacy-policy|how-we-verify|widgets|converters(\/.*)?)?$/;

// dateModified: a later date than the page's own, e.g. the day of the exchange rates.
export function pageSchemaData(path, dateModified) {
  const e = ENTRIES.get(path);
  if (!e) return null;
  const { title, fullTitle, metaDescription, description } = e.page;
  return {
    type: TYPES[path],
    name: fullTitle ? title : buildTitle(title),
    description: metaDescription ?? description,
    path,
    dateModified: dateModified > e.lastModified ? dateModified : e.lastModified,
    reviewed: !NOT_REVIEWED.test(path) && path !== "/charts",
    breadcrumb: path !== "/",
  };
}
