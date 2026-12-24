import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { installOffer, type Device } from "../pwa/offers";
import { appStorage, fixtureCurriculum, memoryStorage } from "../testing";
import { HELP_PAGES, helpPageFromHash } from "../screens";
import { newSentences } from "./Intro";
import { INTRO_SEEN_KEY, dayMinutes, introSteps } from "./first-run";

const desktop: Device = { userAgent: "Mozilla/5.0 (X11)", maxTouchPoints: 0, standalone: false };
const iphone: Device = { userAgent: "Mozilla/5.0 (iPhone)", maxTouchPoints: 5, standalone: false };
const ipad: Device = { userAgent: "Mozilla/5.0 (Macintosh)", maxTouchPoints: 5, standalone: false };

function open(storage = memoryStorage(), device: Device = desktop) {
  render(
    <App
      storage={storage}
      content={fixtureCurriculum(3)}
      install={installOffer(new EventTarget(), device)}
    />,
  );
  return storage;
}

const intro = () => screen.queryByRole("region", { name: "Introduction" });
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const click = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

beforeEach(() => {
  location.hash = "";
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  location.hash = "";
});

describe("the first-run intro", () => {
  it("opens on a device's first visit, with no bottom navigation", () => {
    open();
    expect(intro()).toBeTruthy();
    expect(heading()).toBe("Estonian from zero to B1, a sentence at a time");
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });

  it("goes through ladder, parts, day and modes, then opens Learn", () => {
    open();
    const titles = [heading()];
    for (let i = 0; i < 3; i++) {
      click("Next");
      titles.push(heading());
    }
    expect(titles).toEqual([
      "Estonian from zero to B1, a sentence at a time",
      "Tap any word to see its parts",
      "Your day: one button",
      "Read, then Listen, then Recall",
    ]);
    click("Back");
    expect(heading()).toBe("Your day: one button");
    click("Next");
    click("Start learning");
    expect(intro()).toBeNull();
    expect(heading()).toBe("Learn");
  });

  it("is shown once: finished, it does not open again", () => {
    const storage = open();
    for (let i = 0; i < 3; i++) click("Next");
    click("Start learning");
    cleanup();
    open(storage);
    expect(intro()).toBeNull();
    expect(heading()).toBe("Learn");
  });

  it("can be skipped from any screen, and skipping counts as seen", () => {
    const storage = open();
    click("Next");
    click("Skip");
    expect(heading()).toBe("Learn");
    expect(storage.getItem(INTRO_SEEN_KEY)).not.toBeNull();
    cleanup();
    open(storage);
    expect(intro()).toBeNull();
  });

  it("is not shown on a device that has seen it", () => {
    open(appStorage());
    expect(intro()).toBeNull();
  });

  it("moves with the arrow keys and skips with Escape on a desk", () => {
    open();
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(heading()).toBe("Tap any word to see its parts");
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    expect(heading()).toBe("Estonian from zero to B1, a sentence at a time");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(heading()).toBe("Learn");
  });

  it("draws the ladder and the three modes as pictures", () => {
    open();
    expect(screen.getByRole("img", { name: /A ladder of four sentences/ })).toBeTruthy();
    for (let i = 0; i < 3; i++) click("Next");
    expect(screen.getByRole("img", { name: /Read, then Listen, then Recall/ })).toBeTruthy();
  });

  it("says the day's new sentences and minutes from the learner's setting", () => {
    open();
    click("Next");
    click("Next");
    expect(intro()?.textContent).toContain("then 10 new ones. At first that takes about 5 minutes");
    expect(intro()?.textContent).toContain("Help explains how sentences come back");
  });

  it("says the day's new sentences in correct English for 0, 1 and more", () => {
    expect(newSentences(0)).toBe("no new ones");
    expect(newSentences(1)).toBe("1 new one");
    expect(newSentences(15)).toBe("15 new ones");
  });

  it("estimates a first day as Today does, one minute at least", () => {
    expect(dayMinutes(10)).toBe(5);
    expect(dayMinutes(15)).toBe(8);
    expect(dayMinutes(0)).toBe(1);
  });
});

describe("the Home Screen step", () => {
  it("comes first on an iPhone browser outside the home-screen app, with Not now", () => {
    open(memoryStorage(), iphone);
    expect(heading()).toBe("Add Redel to your Home Screen first");
    expect(intro()?.textContent).toContain("Add to Home Screen");
    expect(intro()?.textContent).toContain("1 of 5");
    click("Not now");
    expect(heading()).toBe("Estonian from zero to B1, a sentence at a time");
  });

  it("comes first on an iPad, which says it is a Mac", () => {
    open(memoryStorage(), ipad);
    expect(heading()).toBe("Add Redel to your Home Screen first");
  });

  it("is left out in the home-screen app", () => {
    open(memoryStorage(), { ...iphone, standalone: true });
    expect(heading()).toBe("Estonian from zero to B1, a sentence at a time");
    expect(intro()?.textContent).toContain("1 of 4");
  });

  it("is left out off iOS", () => {
    open(memoryStorage(), desktop);
    expect(screen.queryByText("Add Redel to your Home Screen first")).toBeNull();
  });

  it("is the first step only when asked for", () => {
    expect(introSteps(true)).toEqual(["install", "ladder", "parts", "day", "modes"]);
    expect(introSteps(false)).toEqual(["ladder", "parts", "day", "modes"]);
  });
});

describe("Help", () => {
  const openAt = (hash: string) => {
    location.hash = hash;
    return open(appStorage());
  };
  const part = (name: string) => screen.getByRole("region", { name }).textContent;

  it("is a tab of its own, with no Back", () => {
    location.hash = "#/help";
    open(appStorage());
    expect(heading()).toBe("Help");
    expect(screen.getByRole("link", { name: "Help" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: /^Back to/ })).toBeNull();
  });

  it("opens from Settings", () => {
    location.hash = "#/settings";
    open(appStorage());
    expect(screen.getByRole("link", { name: /how Redel works/ }).getAttribute("href")).toBe(
      "#/help",
    );
  });

  it("is a short list, each topic leading to a page of its own, with none of their text", () => {
    openAt("#/help");
    const topics = within(screen.getByRole("navigation", { name: "Help topics" }))
      .getAllByRole("link")
      .map((a) => [a.textContent, a.getAttribute("href")]);
    expect(topics).toEqual([
      ["The method", "#/help/method"],
      ["Sounds of Estonian", "#/help/sounds"],
      ["Grades and when sentences come back", "#/help/grades"],
      ["Keyboard shortcuts", "#/help/keys"],
      ["Backup, moving and offline", "#/help/backup"],
      ["Flagging a sentence", "#/help/flags"],
      ["What is sent", "#/help/privacy"],
    ]);
    expect(document.querySelector(".help-section")).toBeNull();
  });

  it.each(["method", "sounds", "grades", "keys", "backup", "flags", "privacy"] as const)(
    "opens %s as one page: its title on top, Back to Help, and Help lit",
    (id) => {
      openAt(`#/help/${id}`);
      expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
        HELP_PAGES[id],
      ]);
      expect(screen.getByRole("link", { name: "Back to Help" }).getAttribute("href")).toBe(
        "#/help",
      );
      expect(screen.getByRole("link", { current: "page" }).textContent).toBe("Help");
      expect(screen.queryByRole("navigation", { name: "Help topics" })).toBeNull();
    },
  );

  it.each([
    ["pronunciation", "Sounds of Estonian", "Long vowels"],
    ["schedule", "Grades and when sentences come back", "How sentences come back"],
    ["offline", "Backup, moving and offline", "Offline"],
    ["exam", "The method", "Exam practice"],
  ])("the old address of %s opens the page that holds it now", (id, title, part) => {
    openAt(`#/help/${id}`);
    expect(heading()).toBe(title);
    expect(screen.getByRole("heading", { level: 2, name: part })).toBeTruthy();
  });

  it.each(["nothing", "constructor", "%"])("an unknown address, %s, opens Help", (id) => {
    openAt(`#/help/${id}`);
    expect(heading()).toBe("Help");
  });

  it("opens a page at its top", async () => {
    openAt("#/help");
    const scrolled = vi.fn();
    vi.stubGlobal("scrollTo", scrolled);
    fireEvent.click(screen.getByRole("link", { name: "Keyboard shortcuts" }));
    await waitFor(() => {
      expect(heading()).toBe("Keyboard shortcuts");
    });
    expect(scrolled).toHaveBeenLastCalledWith(0, 0);
  });

  it("explains the grades and the schedule on one page, each thing once", () => {
    openAt("#/help/grades");
    expect(part("What the grades mean")).toMatch(/Undo.*Continue/);
    const text = part("How sentences come back");
    expect(text).toContain("three cards later, in Read (in Listen after a missed Recall)");
    expect(text).toContain("1, 3, 7, 16, 35, 75, 150 days");
    expect(text).toContain("never stops coming");
    expect(text).toMatch(/Listen \(about day 4\).*Recall \(about day\s+27\)/);
    expect(document.body.textContent.match(/three cards later/g)).toHaveLength(1);
  });

  it("explains backup, moving and offline on one page", () => {
    openAt("#/help/backup");
    expect(part("Backup")).toMatch(/only in this browser.*Export.*14 days/);
    expect(part("Moving to another device")).toMatch(/Import….*latest answer wins.*Safari/);
    expect(part("Offline")).toMatch(/about 70 MB.*never during a session.*Home Screen/);
  });

  it("ends the method with exam practice: Harno's tasks and Claude", () => {
    openAt("#/help/method");
    expect(part("Exam practice")).toMatch(/Harno.*Claude/);
    expect(document.querySelector(".help-section:last-child h2")?.textContent).toBe(
      "Exam practice",
    );
  });

  it("names the Learn tab, never Today, and tells of Undo's keys", () => {
    for (const id of Object.keys(HELP_PAGES)) {
      openAt(`#/help/${id}`);
      expect(document.querySelector("main")?.textContent, id).not.toMatch(/\bToday\b/);
      cleanup();
    }
    openAt("#/help/keys");
    expect(part("Keyboard shortcuts")).toContain("Undo the last grade");
  });

  it("opens the intro again, and closing it returns to Help", () => {
    location.hash = "#/help";
    const storage = open(appStorage());
    click("Show the intro again");
    expect(intro()).toBeTruthy();
    click("Skip");
    expect(heading()).toBe("Help");
    expect(storage.getItem(INTRO_SEEN_KEY)).not.toBeNull();
  });

  it("names a page by its hash, only under Help", () => {
    expect(helpPageFromHash("#/help/keys")).toBe("keys");
    expect(helpPageFromHash("#/help")).toBeUndefined();
    expect(helpPageFromHash("#/patterns/keys")).toBeUndefined();
    expect(helpPageFromHash("#/help/constructor")).toBeUndefined();
  });
});
