import { readFileSync } from "node:fs";
import { waitFor } from "@testing-library/preact";
import { render } from "preact";
import { afterEach, expect, it, vi } from "vitest";

// main.tsx leaves the app running; what it still had to do would run after the test's page is gone.
afterEach(() => {
  const root = document.getElementById("app");
  if (root) render(null, root);
  vi.unstubAllGlobals();
});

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
