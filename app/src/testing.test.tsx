import { render } from "preact";
import { useEffect } from "preact/hooks";
import { afterEach, expect, it, vi } from "vitest";
import { lastFrame } from "./testing";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("no clean-up of Preact's is left after the last frame, also where no frame comes", async () => {
  vi.stubGlobal("requestAnimationFrame", () => 0);
  const cleaned = vi.fn();
  function Part() {
    useEffect(() => cleaned, []);
    return null;
  }
  const place = document.createElement("div");
  render(<Part />, place);
  await lastFrame();
  render(null, place);
  expect(cleaned).not.toHaveBeenCalled();
  await lastFrame();
  expect(cleaned).toHaveBeenCalledOnce();
});
