import { readFileSync } from "node:fs";
import { waitFor } from "@testing-library/preact";
import { expect, it, vi } from "vitest";

it("the app takes the served text's place, so it is not on the page or read aloud twice", async () => {
  const page = readFileSync("index.html", "utf8");
  document.body.innerHTML = page.slice(page.indexOf("<body>") + 6, page.indexOf("</body>"));
  expect(document.querySelectorAll("#app h1")).toHaveLength(1);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  await import("./main");
  await waitFor(() => {
    expect(document.querySelector("#app .shell")).not.toBeNull();
  });
  expect(document.querySelector(".served")).toBeNull();
  expect(document.querySelectorAll("h1")).toHaveLength(1);
  // What a search engine that runs the app lists: the first screen says what it is.
  expect(document.querySelector("h1")?.textContent).toContain("Estonian from zero to B1");
});
