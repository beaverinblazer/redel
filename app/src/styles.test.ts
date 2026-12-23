// @vitest-environment node
import { describe, expect, it } from "vitest";
import { leastHeight, readCss, ruleOf, styleSheets } from "./css-rules";

const tokens = readCss("tokens.css");
const [light = "", dark = ""] = tokens.split("@media (prefers-color-scheme: dark)");
const themes = [
  ["light", light],
  ["dark", dark],
] as const;
const look = readCss("look/look.css");
const app = readCss("app.css");

/** The colours a theme sets, by token name. */
const coloursOf = (theme: string) =>
  new Map([...theme.matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2] ?? ""]));

/** How well one colour stands out on another, as WCAG counts it. */
function contrast(one: string, other: string): number {
  const light = (hex: string) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
      const part = Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
      return sum + share * (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
    }, 0.05);
  const [a, b] = [light(one), light(other)];
  return Math.max(a, b) / Math.min(a, b);
}

describe("design tokens", () => {
  it("dark sets every colour that light sets, and no other", () => {
    expect([...coloursOf(dark).keys()].sort()).toEqual([...coloursOf(light).keys()].sort());
  });

  it("no other stylesheet has a colour of its own, so dark reaches every screen", () => {
    for (const file of styleSheets().filter((f) => f !== "tokens.css"))
      expect(readCss(file).replace("rgb(0 0 0 / 40%)", ""), file).not.toMatch(
        /#[0-9a-f]{3}|\brgb|\bhsl/i,
      );
  });

  it("every token a stylesheet names is defined", () => {
    const defined = new Set([...light.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    for (const file of styleSheets())
      for (const [, name] of readCss(file).matchAll(/var\((--[\w-]+)/g))
        expect(defined.has(name), `${name ?? ""} in ${file}`).toBe(true);
  });
});

describe("contrast", () => {
  const page = ["bg", "surface", "soft"];
  const text: Record<string, readonly string[]> = {
    text: [...page, "highlight", "ok-bg", "bad-bg"],
    muted: page,
    accent: page,
    ok: [...page, "ok-bg"],
    bad: ["bg", "surface", "bad-bg"],
    "on-accent": ["accent"],
    "on-bad": ["bad"],
    "highlight-text": ["highlight"],
    "hero-text": ["hero"],
    "hero-muted": ["hero"],
    "hero-button-text": ["hero-button"],
  };
  const marks: Record<string, readonly string[]> = {
    edge: page,
    "hero-button": ["hero"],
    sun: ["hero"],
  };

  it.each(themes)("text is at least 4.5 to 1 on every ground it stands on, in %s", (_, theme) => {
    const colour = coloursOf(theme);
    for (const [name, grounds] of Object.entries(text))
      for (const ground of grounds)
        expect(
          contrast(colour.get(name) ?? "", colour.get(ground) ?? ""),
          `${name} on ${ground}`,
        ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(themes)("the edge of what is used is at least 3 to 1, in %s", (_, theme) => {
    const colour = coloursOf(theme);
    for (const [name, grounds] of Object.entries(marks))
      for (const ground of grounds)
        expect(
          contrast(colour.get(name) ?? "", colour.get(ground) ?? ""),
          `${name} on ${ground}`,
        ).toBeGreaterThanOrEqual(3);
  });
});

describe("touch targets", () => {
  it("everything shared that is tapped is at least 44px tall", () => {
    expect(light).toContain("--touch: 44px;");
    for (const tapped of [".button", ".icon-button", ".back-link", ".row"])
      expect(leastHeight(ruleOf(look, tapped)), tapped).toBeGreaterThanOrEqual(44);
    expect(ruleOf(look, ".icon-button")).toContain("min-width: var(--touch)");
  });

  it("everything tapped on a screen of its own is at least 44px tall", () => {
    const tapped = {
      "card/card.css": [".sound", ".grade", ".part-link", ".notes a", ".card-toggle"],
      "patterns/patterns.css": [".search input", ".not-yet a", ".back", ".chip"],
      "progress-view/progress-view.css": [".bar-line"],
      "settings/settings.css": ['.field input[type="number"]', ".choice"],
      "help/help.css": [".help-link", ".sounds-play"],
      "feedback/feedback.css": [".message .kind", ".message .add"],
      "feedback/offer.css": [".report .report-ask", ".coffee"],
    };
    for (const [file, selectors] of Object.entries(tapped))
      for (const one of selectors)
        expect(leastHeight(ruleOf(readCss(file), one)), one).toBeGreaterThanOrEqual(44);
  });

  it("a word of a sentence has a 44px box, and its lines stand as far apart", () => {
    const card = readCss("card/card.css");
    const box = ruleOf(card, ".word::after");
    expect(box).toContain("width: max(100%, var(--touch))");
    expect(box).toContain("height: var(--touch)");
    const lines = (file: string, selector: string) => {
      const rule = ruleOf(readCss(file), selector);
      const size = Number(/font-size: (?:min\()?([\d.]+)rem/.exec(rule)?.[1]);
      return size * 16 * Number(/line-height: ([\d.]+)/.exec(rule)?.[1]);
    };
    // Within a pixel or two where the text is not read under time.
    expect(lines("card/card.css", ".card-et")).toBeGreaterThanOrEqual(44);
    expect(lines("card/card.css", ".card-et--long")).toBeGreaterThanOrEqual(44);
    expect(lines("patterns/patterns.css", ".srow-et")).toBeGreaterThanOrEqual(39);
    expect(lines("story/story.css", ".story-text")).toBeGreaterThanOrEqual(41);
  });

  it("the tabs are at least 44px tall, on a phone and in the side menu of a laptop", () => {
    const [phone = "", laptop = ""] = app.split("@media (min-width: 48rem) {");
    for (const one of [phone, laptop])
      expect(leastHeight(ruleOf(one, ".tab"))).toBeGreaterThanOrEqual(44);
  });
});

describe("large letters and small screens", () => {
  it("the parts of a line go under each other before a word is broken", () => {
    for (const line of [".buttons", ".row", ".hero-top", ".line", ".page-head"])
      expect(ruleOf(look, line), line).toContain("flex-wrap: wrap");
  });

  it("a long word breaks before the page scrolls sideways", () => {
    for (const part of [".row-words", ".hero"])
      expect(ruleOf(look, part), part).toContain("overflow-wrap: anywhere");
  });

  it("the three grades and the three sounds stand under each other where they do not fit", () => {
    const card = readCss("card/card.css");
    expect(ruleOf(card, ".grades")).toContain("flex-wrap: wrap");
    expect(ruleOf(card, ".sounds")).toContain("auto-fit");
  });

  it("the three grades share their row equally, whatever their words", () => {
    expect(ruleOf(readCss("card/card.css"), ".grade")).toMatch(/display: flex;\s*flex: 1 1 6rem/);
  });

  it("Undo's line on a narrow screen is kept free while Undo is away", () => {
    const narrow = readCss("today/today.css").split("@media (max-width: 20em) {")[1] ?? "";
    expect(ruleOf(narrow, ".undo")).toMatch(/flex: 1 0 100%;[^}]*min-height: 3\.5em/);
  });

  it("a word and the comma after it are not parted by the end of a line", () => {
    expect(ruleOf(readCss("card/card.css"), ".word-whole")).toMatch(
      /display: inline-block;\s*max-width: 100%/,
    );
  });

  it("the tabs stay at the bottom of a phone, and the side menu stays beside a low, wide screen", () => {
    const [phone = "", laptop = ""] = app.split("@media (min-width: 48rem) {");
    const [usual = ""] = phone.split("@media (max-height: 26rem)");
    expect(ruleOf(usual, ".tabs")).toMatch(/position: sticky;\s*bottom: 0;/);
    expect(ruleOf(usual, ".tabs")).toContain("order: 1");
    expect(ruleOf(laptop, ".tabs")).toMatch(/position: sticky;\s*top: 0;/);
  });

  it("the course so far is beside the day on a laptop only", () => {
    const [phone = "", laptop = ""] = readCss("today/today.css").split(
      "@media (min-width: 64rem) {",
    );
    expect(ruleOf(phone, ".today .today-course")).toContain("display: none");
    expect(ruleOf(laptop.split("@media")[0] ?? "", ".today .today-course")).toContain(
      "display: grid",
    );
  });

  it("the tabs scroll away with a screen too low for them, and stand at its top", () => {
    const small = app.split("@media (max-height: 26rem), (max-width: 15rem) {")[1] ?? "";
    expect(ruleOf(small.split("@media")[0] ?? "", ".tabs")).toMatch(/position: static;\s*order: 0/);
  });
});

describe("the whole app's styles", () => {
  it("what has the focus has a visible ring, on the blue card in a colour seen there", () => {
    for (const one of ["a", "button", "input", "textarea"])
      expect(ruleOf(look, `${one}:focus-visible`), one).toContain(
        "outline: 2px solid var(--accent)",
      );
    expect(ruleOf(look, ".hero .button:focus-visible")).toContain(
      "outline-color: var(--hero-text)",
    );
  });

  it("load no font, picture or file from another site", () => {
    expect(styleSheets().length).toBeGreaterThan(8);
    for (const file of styleSheets())
      expect(readCss(file), file).not.toMatch(/url\(|@font-face|https?:/);
  });

  it("move nothing, so a learner who asked for less motion has none", () => {
    for (const file of styleSheets())
      expect(readCss(file), file).not.toMatch(
        /(?<![\w-])(animation|transition|scroll-behavior)[\w-]*:/,
      );
  });

  it("bars are still there where the system picks the colours", () => {
    const forced = look.split("@media (forced-colors: active) {")[1] ?? "";
    expect(ruleOf(forced, ".track-fill")).toContain("background: CanvasText");
  });
});
