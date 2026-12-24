// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readCss, ruleOf } from "../css-rules";

const form = (selector: string) => ruleOf(readCss("feedback/feedback.css"), selector);
const offer = (selector: string) => ruleOf(readCss("feedback/offer.css"), selector);

describe("the styles of the coffee card", () => {
  it("stands out in the highlight colours, its button in the same two the other way round", () => {
    expect(offer(".coffee")).toMatch(
      /background: var\(--highlight\);\s*color: var\(--highlight-text\);/,
    );
    expect(offer(".coffee .button")).toMatch(
      /background: var\(--highlight-text\);\s*color: var\(--highlight\);/,
    );
  });

  it("its button is as wide as the card", () => {
    expect(offer(".coffee")).toContain("flex-wrap: wrap");
    expect(offer(".coffee .button")).toContain("flex: 1 0 100%");
  });

  it("a focused button has its ring in a colour seen on the card", () => {
    expect(offer(".coffee .button:focus-visible")).toContain(
      "outline-color: var(--highlight-text)",
    );
  });
});

describe("the styles of the form", () => {
  it("a phone does not zoom in on the words: they are 16px", () => {
    expect(form(".message textarea")).toContain("font: var(--text-base)");
  });

  it("a long file name breaks before it makes the page scroll sideways", () => {
    expect(form(".message")).toContain("overflow-wrap: anywhere");
    expect(offer(".report")).toContain("overflow-wrap: anywhere");
  });

  it("with large letters the three kinds go under each other, before a word is broken", () => {
    expect(form(".message .kinds")).toContain("repeat(auto-fit, minmax(min(100%, 5.5rem), 1fr))");
  });

  it("what has the focus has a visible ring, also where the input itself is unseen", () => {
    for (const focused of [
      ".message .kind:has(:focus-visible)",
      ".message .add:has(:focus-visible)",
      ".message textarea:focus-visible",
    ])
      expect(form(focused), focused).toContain("outline: 2px solid var(--accent)");
    expect(offer(".report .report-ask:focus-visible")).toContain(
      "outline: 2px solid var(--accent)",
    );
  });
});
