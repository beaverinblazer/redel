import { afterEach, expect, it } from "vitest";
import { versionTag } from "../../plugins/version";
import { versionName } from "./version";

afterEach(() => {
  document.head.innerHTML = "";
});

it("the app reads its version where the build writes it: in the page that is open", () => {
  document.head.innerHTML = versionTag("412 · 23 December 2026");
  expect(versionName()).toBe("412 · 23 December 2026");
});
