// @vitest-environment node
import { describe, expect, it } from "vitest";
import { leastHeight, readCss, ruleOf } from "../css-rules";

const form = (selector: string) => ruleOf(readCss("feedback/feedback.css"), selector);
const offer = (selector: string) => ruleOf(readCss("feedback/offer.css"), selector);

describe("the styles of the form", () => {
  it("everything to press is at least a touch target tall", () => {
    for (const pressed of [".message .kind", ".message .add"])
      expect(leastHeight(form(pressed)), pressed).toBeGreaterThanOrEqual(44);
    for (const pressed of [".report .report-ask", ".coffee"])
      expect(leastHeight(offer(pressed)), pressed).toBeGreaterThanOrEqual(44);
  });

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
