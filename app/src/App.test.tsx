import { cleanup, render, screen, within } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { INTRO_SEEN_KEY } from "./help/first-run";
import { SCREENS, screenFromHash, storyIdFromHash } from "./screens";

beforeEach(() => {
  localStorage.setItem(INTRO_SEEN_KEY, "1");
});
afterEach(() => {
  cleanup();
  location.hash = "";
});

describe("app shell", () => {
  it("the four tabs are Learn, Patterns, Progress and Help, in that order (no Exam tab)", () => {
    render(<App />);
    const links = within(screen.getByRole("navigation"))
      .getAllByRole("link")
      .map((a) => a.textContent);
    expect(links).toEqual(["Learn", "Patterns", "Progress", "Help"]);
  });

  it("each tab has an icon of its own beside its word, hidden from a screen reader", () => {
    render(<App />);
    const icons = within(screen.getByRole("navigation"))
      .getAllByRole("link")
      .map((a) => a.querySelector("svg"));
    expect(icons.every((icon) => icon?.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(new Set(icons.map((icon) => icon?.innerHTML)).size).toBe(SCREENS.length);
  });

  it("the tabs come before the screen, for a keyboard and the side menu of a laptop", () => {
    render(<App />);
    const tabs = screen.getByRole("navigation");
    const main = screen.getByRole("main");
    expect(tabs.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("every navigation link opens a screen that shows its own heading", () => {
    for (const s of SCREENS) {
      location.hash = `#/${s.id}`;
      render(<App />);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(s.label);
      cleanup();
    }
  });

  it("opens on Learn and marks it as the current tab", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn");
    expect(screen.getByRole("link", { name: "Learn" }).getAttribute("aria-current")).toBe("page");
  });

  it("every navigation tab names a screen the hash can open", () => {
    for (const s of SCREENS) expect(screenFromHash(`#/${s.id}`)).toBe(s.id);
  });

  it("a hash below a screen, like a pattern's page, opens that screen", () => {
    expect(screenFromHash("#/patterns/case-where")).toBe("patterns");
  });

  it("an unknown hash opens Today", () => {
    expect(screenFromHash("#/nowhere")).toBe("today");
  });

  it("a story opens from its ladder's hash, and a story hash without a ladder opens Today", () => {
    expect(screenFromHash("#/story/u06-l17")).toBe("story");
    expect(storyIdFromHash("#/story/u06-l17")).toBe("u06-l17");
    expect(screenFromHash("#/story")).toBe("today");
    expect(screenFromHash("#/story/nope")).toBe("today");
    expect(storyIdFromHash("#/patterns/u06-l17")).toBeUndefined();
  });
});

describe("settings", () => {
  it("is reached from Learn, not from the tabs, and opens from its hash", () => {
    expect(screenFromHash("#/settings")).toBe("settings");
    expect(SCREENS.map((s) => s.id)).not.toContain("settings");
  });

  it("keeps Learn lit, the tab it opens from", () => {
    location.hash = "#/settings";
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Settings");
    const lit = within(screen.getByRole("navigation"))
      .getAllByRole("link")
      .filter((a) => a.getAttribute("aria-current") === "page");
    expect(lit.map((a) => a.textContent)).toEqual(["Learn"]);
  });
});
