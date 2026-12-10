// The theme colours, read from the tokens in app/globals.css.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const token = (name) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))[1];

export const THEME = {
  page: token("page"),
  surface: token("surface"),
  line: token("line"),
  ink: token("ink"),
  muted: token("muted"),
  accent: token("accent"),
  tint: token("accent-tint"),
};
