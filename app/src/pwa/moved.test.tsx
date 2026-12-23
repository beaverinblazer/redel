import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { INTRO_SEEN_KEY } from "../help/first-run";
import { HOME, OLD_HOST } from "../home";
import { BACKUP_HASH } from "../screens";

const NEW_HOST = new URL(HOME).hostname;
const line = () => screen.queryByRole("complementary", { name: "New address" });

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn(); // jsdom has none
  localStorage.setItem(INTRO_SEEN_KEY, "1");
});
afterEach(() => {
  cleanup();
  location.hash = "";
});

describe("the old address", () => {
  it("Learn says where the app's home is now, and that Export and Import bring progress along", () => {
    render(<App host={OLD_HOST} />);
    expect(line()?.textContent).toContain(`Redel's home is now ${HOME}`);
    expect(line()?.textContent).toContain("Export here, in Settings, and Import there");
    expect(screen.getByRole("link", { name: HOME }).getAttribute("href")).toBe(HOME);
  });

  it("the line links to where Export and Import are", () => {
    render(<App host={OLD_HOST} />);
    const link = line()?.querySelector('a[href^="#"]');
    expect(link?.getAttribute("href")).toBe(BACKUP_HASH);
    location.hash = BACKUP_HASH;
    cleanup();
    render(<App host={OLD_HOST} />);
    expect(screen.getByRole("button", { name: "Export" })).toBeTruthy();
    expect(line()).toBeNull();
  });

  it("put away, the line stays away", () => {
    render(<App host={OLD_HOST} />);
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(line()).toBeNull();
    cleanup();
    render(<App host={OLD_HOST} />);
    expect(line()).toBeNull();
  });

  it("the app works there as before: Learn has its card and Start", () => {
    render(<App host={OLD_HOST} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn");
    expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
  });

  it.each([NEW_HOST, "localhost", `x.${OLD_HOST}`])("the line never shows at %s", (host) => {
    render(<App host={host} />);
    expect(line()).toBeNull();
  });
});
