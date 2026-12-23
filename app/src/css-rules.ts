import { readdirSync, readFileSync } from "node:fs";

// For tests of stylesheets, which jsdom does not lay out: what a rule sets, by its exact selector.
const SRC = new URL("./", import.meta.url);

/** Every stylesheet of the app, by its path in `src/`. */
export const styleSheets = (): string[] =>
  readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".css"));

/** A stylesheet's text without its comments. */
export const readCss = (file: string): string =>
  readFileSync(new URL(file, SRC), "utf8").replaceAll(/\/\*.*?\*\//gs, "");

/** What the rules for exactly this selector set, in every block of the text that has it. */
export function ruleOf(css: string, selector: string): string {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors = ""]) => selectors.split(",").some((one) => one.trim() === selector))
    .map(([, , body = ""]) => body)
    .join("");
}

/** The least height a rule asks for, in px at the usual text size; 0 if it asks for none. */
export function leastHeight(rule: string): number {
  const value = /min-height: ([^;]+);/.exec(rule)?.[1] ?? "";
  if (value === "var(--touch)") return 44;
  return (Number.parseFloat(value) || 0) * (value.endsWith("rem") ? 16 : 1);
}
