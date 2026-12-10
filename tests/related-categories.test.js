import { describe, expect, it } from "vitest";
import { getCategory } from "../lib/categories.js";
import { CHARTS } from "../lib/charts.js";
import { RELATED_CATEGORIES, relatedCategoriesFor } from "../lib/related-categories.js";

// Found by the link audit of 2026-12-10 with only 2 links from main content
// (/converters and the group page).
const WEAK =
  "linear-current-density surface-current-density electric-field-strength electric-resistivity electric-conductance inductance thermal-resistance thermal-conductivity heat-density heat-flux-density heat-transfer-coefficient surface-tension permeability moment-of-inertia".split(" ");

describe("related categories", () => {
  it("every link is an existing, different category: 4-6 in the same group, 1-2 in another", () => {
    for (const [id, list] of Object.entries(RELATED_CATEGORIES)) {
      expect(getCategory(id), id).toBeTruthy();
      expect(new Set(list).size, id).toBe(list.length);
      expect(list, id).not.toContain(id);
      expect(relatedCategoriesFor(id), id).toHaveLength(list.length);
      const same = list.filter((x) => getCategory(x).group === getCategory(id).group).length;
      expect(same, id).toBeGreaterThanOrEqual(4);
      expect(same, id).toBeLessThanOrEqual(6);
      expect(list.length - same, id).toBeGreaterThanOrEqual(1);
      expect(list.length - same, id).toBeLessThanOrEqual(2);
    }
  });

  it("each weak page has the block and gets at least 2 new links (4 with the two lists)", () => {
    for (const id of WEAK) {
      expect(RELATED_CATEGORIES[id], id).toBeTruthy();
      expect(Object.values(RELATED_CATEGORIES).filter((l) => l.includes(id)).length, id).toBeGreaterThanOrEqual(2);
    }
  });

  it("the marla and kJ charts are linked from at least 2 other charts", () => {
    // marla-to-sq-ft and kj-to-kcal had none before.
    for (const slug of ["marla-to-sq-ft", "kj-to-kcal"]) expect(CHARTS.filter((c) => c.related.includes(slug)).length, slug).toBeGreaterThanOrEqual(2);
  });
});
