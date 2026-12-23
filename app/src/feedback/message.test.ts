// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MOST_WORDS, asTyped, headlineOf, lineOn } from "./message.ts";

describe("what a message is about", () => {
  it("has the kind of item, its id and its text", () => {
    expect(lineOn({ kind: "sentence", id: "u01-l01-s02", title: "Tere, Jüri!" })).toBe(
      "sentence u01-l01-s02, “Tere, Jüri!”",
    );
  });

  it("is the app when it is no item", () => {
    expect(lineOn(undefined)).toBe("the app");
  });

  it("is cut short between whole characters when it is long", () => {
    const line = lineOn({ kind: "story", id: "u01-l02", title: "🧀".repeat(200) });
    expect(line).toBe(`story u01-l02, “${"🧀".repeat(140)}…”`);
  });
});

it("a headline is the first words, on one line", () => {
  expect(headlineOf("  The word\n\nis wrong ")).toBe("The word is wrong");
  expect(headlineOf("word ".repeat(50))).toBe(`${"word ".repeat(14).trim()}…`);
});

describe("the words as Markdown", () => {
  it("show every sign as it was typed: a tag does not vanish, a number stays no heading", () => {
    expect(asTyped("# 1 List<b> a*b*c `x` [y] <!-- &lt; $z$ |~ d_e_f \\")).toBe(
      "\\# 1 List\\<b\\> a\\*b\\*c \\`x\\` \\[y\\] \\<!-- \\&lt; \\$z\\$ \\|\\~ d\\_e\\_f \\\\",
    );
  });

  it("call nobody at GitHub and lead to no issue, which a backslash alone does not stop", () => {
    expect(asTyped("@mari on #3 or gh-3, me@example.com, a @ b, C# or @_x")).toBe(
      "@<!-- -->mari on #<!-- -->3 or gh-<!-- -->3, me@<!-- -->example.com, a @ b, C\\# or @<!-- -->\\_x",
    );
  });

  it("fit into an issue even when every sign of them is escaped", () => {
    const longest = Math.max(
      ...["@a", "#1", "@@", "<"].map(
        (one) => asTyped(one.repeat(5000).slice(0, MOST_WORDS)).length,
      ),
    );
    expect(longest).toBeLessThan(60_000);
  });

  it("leave a web address whole, so that it can be followed", () => {
    const address = "https://example.com/a_b?c=1&d=*#e";
    expect(asTyped(`see ${address} and_that`)).toBe(`see ${address} and\\_that`);
  });
});
