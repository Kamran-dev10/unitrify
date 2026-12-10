// "Related categories" block on category pages that have few links to them:
// mostly the same group, plus one closely related category from another group.
// Page -> category ids, most related first. Server only.
import { getCategory } from "./categories.js";

export const RELATED_CATEGORIES = {
  // electricity
  "linear-current-density": ["surface-current-density", "current", "linear-charge-density", "electric-field-strength", "inductance", "magnetic-field-strength"],
  "surface-current-density": ["linear-current-density", "current", "electric-resistivity", "electric-field-strength", "surface-charge-density", "magnetic-field-strength"],
  "electric-field-strength": ["electric-potential", "surface-charge-density", "electric-resistivity", "linear-current-density", "capacitance", "magnetic-field-strength"],
  "electric-resistivity": ["electric-conductivity", "electric-resistance", "electric-conductance", "surface-current-density", "electric-field-strength", "thermal-conductivity"],
  "electric-conductance": ["electric-resistance", "electric-conductivity", "electric-resistivity", "current", "inductance", "thermal-resistance"],
  inductance: ["capacitance", "electric-resistance", "electric-conductance", "current", "linear-current-density", "magnetic-flux"],
  // heat
  "thermal-resistance": ["thermal-conductivity", "heat-transfer-coefficient", "heat-flux-density", "temperature-interval", "thermal-expansion", "electric-resistance"],
  "thermal-conductivity": ["thermal-resistance", "heat-transfer-coefficient", "heat-flux-density", "specific-heat-capacity", "thermal-expansion", "electric-conductivity"],
  "heat-density": ["heat-flux-density", "specific-heat-capacity", "fuel-efficiency-volume", "fuel-efficiency-mass", "thermal-conductivity", "energy"],
  "heat-flux-density": ["heat-density", "heat-transfer-coefficient", "thermal-conductivity", "thermal-resistance", "temperature-interval", "power"],
  "heat-transfer-coefficient": ["thermal-resistance", "thermal-conductivity", "heat-flux-density", "heat-density", "specific-heat-capacity", "power"],
  // fluids
  "surface-tension": ["viscosity-dynamic", "viscosity-kinematic", "permeability", "concentration-solution", "flow", "force"],
  permeability: ["viscosity-dynamic", "viscosity-kinematic", "flow", "mass-flux-density", "surface-tension", "pressure"],
  "viscosity-dynamic": ["viscosity-kinematic", "surface-tension", "permeability", "flow", "pressure"],
  "viscosity-kinematic": ["viscosity-dynamic", "surface-tension", "permeability", "flow", "density"],
  // engineering
  "moment-of-inertia": ["torque", "angular-acceleration", "angular-velocity", "acceleration", "density", "force"],
  torque: ["moment-of-inertia", "angular-velocity", "angular-acceleration", "density", "force"],
  "angular-acceleration": ["angular-velocity", "moment-of-inertia", "torque", "acceleration", "angle"],
  "angular-velocity": ["angular-acceleration", "moment-of-inertia", "torque", "acceleration", "speed"],
};

/** [{ slug, h1, href }] for the block, or [] when the page has none. */
export const relatedCategoriesFor = (id) =>
  (RELATED_CATEGORIES[id] ?? []).map(getCategory).filter(Boolean).map((c) => ({ slug: c.id, h1: c.h1, href: `/${c.id}` }));
