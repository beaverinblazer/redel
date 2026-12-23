import { act, cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { App } from "../App";
import { CARD_HASH } from "../back";
import { buildCurriculum } from "../content/load";
import { emptyProgress } from "../progress/schema";
import { loadProgress, saveProgress } from "../progress/store";
import { LISTEN_FROM_BOX } from "../srs/rules";
import { TAP_WAIT_MS } from "../card/SentenceCard";
import { appStorage, cardCount, dayLine } from "../testing";
import { UNDO_SECONDS } from "./TodayScreen";

/** Three sentences with sound, each with a note on the pattern "To be". */
const curriculum = buildCurriculum(
  {
    patterns: [
      { id: "olema", title: "To be", explanation: "`olen, oled`.", kind: "P", ladder: "u01-l01" },
    ],
  },
  [
    {
      id: "u01-l01",
      sentences: ["Ma olen kodus.", "Sa oled kodus.", "Ta on kodus."].map((et, i) => ({
        id: `u01-l01-s0${String(i + 1)}`,
        et,
        en: "At home.",
        words: et
          .replace(".", "")
          .split(" ")
          .map((text) => ({ text, base: text.toLowerCase(), parts: [{ text, meaning: text }] })),
        patterns: ["olema"],
        audio: `u01-l01-s0${String(i + 1)}.mp3`,
        notes: [{ pattern: "olema", text: "olen = I am." }],
      })),
    },
  ],
);

let storage = appStorage();
let now = new Date(2027, 2, 1, 9, 0);
const clock = () => now;
let plays: MockInstance;
let scrolls: MockInstance;

const open = () => render(<App storage={storage} clock={clock} content={curriculum} />);
const stored = () => loadProgress(storage, now).progress;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const go = async (hash: string) => {
  await act(() => {
    location.hash = hash;
    dispatchEvent(new HashChangeEvent("hashchange"));
  });
};
const start = async () => {
  open();
  await act(() => {
    fireEvent.click(button("Start"));
  });
};

beforeEach(() => {
  storage = appStorage();
  now = new Date(2027, 2, 1, 9, 0);
  location.hash = "";
  plays = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
  scrolls = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  location.hash = "";
});

describe("a double tap", () => {
  /** A tap of a finger or the mouse, which a click made with a key is not. */
  const tap = (name: string | RegExp) =>
    act(() => {
      fireEvent.click(button(name), { detail: 1 });
    });

  it("on a grade does not grade the next card, which stands at the same place", async () => {
    let at = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => at);
    await start();
    at += TAP_WAIT_MS;
    await tap(/^Good/);
    expect(cardCount()).toBe("Card 2 of 3");
    at += TAP_WAIT_MS - 1;
    await tap(/^Good/);
    expect(cardCount()).toBe("Card 2 of 3");
    expect(Object.keys(stored().schedules)).toHaveLength(1);
    at += 1;
    await tap(/^Good/);
    expect(cardCount()).toBe("Card 3 of 3");
  });

  it("does not end the session from the card that has just come", async () => {
    vi.spyOn(performance, "now").mockReturnValue(1000);
    await start();
    await tap("End session");
    expect(cardCount()).toBe("Card 1 of 3");
  });
});

describe("a pattern opened from a card", () => {
  it("opens in a panel over the card; Escape closes it and the card is as it was, no sound replayed", async () => {
    await start();
    expect(plays).toHaveBeenCalledTimes(1);
    const link = screen.getByRole("link", { name: /New pattern: To be/ });
    link.focus();
    fireEvent.click(link);
    const panel = screen.getByRole("dialog", { name: "To be" });
    expect(panel.textContent).toContain("olen, oled");
    expect(cardCount()).toBe("Card 1 of 3");
    expect(location.hash).toBe("");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(cardCount()).toBe("Card 1 of 3");
    expect(screen.getByRole("article", { name: "Read card" })).toBeTruthy();
    expect(plays).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(link);
  });

  it("keeps the focus inside: Tab from the last goes to Close, Shift+Tab from Close to the last", async () => {
    await start();
    fireEvent.click(screen.getByRole("link", { name: /New pattern: To be/ }));
    const close = button("Close");
    const last = screen.getByRole("link", { name: /full pattern page/ });
    expect(document.activeElement).toBe(close);
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("the cross and the card behind it cannot be reached while it is open", async () => {
    await start();
    const cross = button("Leave the session for now");
    const card = screen.getByRole("article");
    fireEvent.click(screen.getByRole("link", { name: /New pattern: To be/ }));
    for (const behind of [cross, card])
      expect(behind.closest(".session")?.hasAttribute("inert")).toBe(true);
    expect(screen.getByRole("dialog").closest(".session")).toBeNull();
    fireEvent.click(button("Close"));
    expect(cross.closest(".session")?.hasAttribute("inert")).toBe(false);
  });

  it("closes with Close, and no grade is taken while it is open", async () => {
    await start();
    fireEvent.click(screen.getByRole("link", { name: /New pattern: To be/ }));
    fireEvent.keyDown(window, { key: "2" });
    expect(stored().schedules).toEqual({});
    fireEvent.click(button("Close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(cardCount()).toBe("Card 1 of 3");
    fireEvent.keyDown(window, { key: "2" });
    expect(cardCount()).toBe("Card 2 of 3");
  });

  it("links to the full pattern page, whose Back returns to the same card without replaying it", async () => {
    await start();
    fireEvent.click(screen.getByRole("link", { name: /New pattern: To be/ }));
    const full = screen.getByRole("link", { name: /full pattern page/ });
    expect(full.getAttribute("href")).toBe("#/patterns/olema");
    await go("#/patterns/olema");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("To be");
    const back = screen.getByRole("link", { name: "Back to Card" });
    expect(back.getAttribute("href")).toBe(CARD_HASH);
    await go(CARD_HASH);
    expect(cardCount()).toBe("Card 1 of 3");
    expect(plays).toHaveBeenCalledTimes(1);
    expect(button(/Replay/)).toBeTruthy();
  });
});

describe("a session left before it is finished", () => {
  it("shows Continue on Learn and resumes on the same card without replaying its sound", async () => {
    await start();
    fireEvent.click(button(/Good/));
    expect(plays).toHaveBeenCalledTimes(2);
    await go("#/progress");
    await go("#/today");
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(dayLine()).toBe("1 of 3 done today, about 1 minute left");
    await act(() => {
      fireEvent.click(button("Continue"));
    });
    expect(cardCount()).toBe("Card 2 of 3");
    expect(plays).toHaveBeenCalledTimes(2);
    fireEvent.click(button(/Replay/));
    expect(plays).toHaveBeenCalledTimes(3);
  });

  it("survives a reload the same day", async () => {
    await start();
    fireEvent.click(button(/Good/));
    cleanup();
    open();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(dayLine()).toBe("1 of 3 done today, about 1 minute left");
    await act(() => {
      fireEvent.click(button("Continue"));
    });
    expect(cardCount()).toBe("Card 2 of 3");
  });

  it("keeps the card's state: a Listen card's text stays shown", async () => {
    const yesterday = new Date(2027, 1, 28, 9, 0).toISOString();
    saveProgress(
      storage,
      {
        ...emptyProgress(),
        schedules: {
          "u01-l01-s01": {
            box: LISTEN_FROM_BOX,
            due: "2027-03-01",
            lastReviewed: yesterday,
            lapses: 0,
          },
        },
      },
      now,
    );
    await start();
    expect(screen.getByRole("article", { name: "Listen card" })).toBeTruthy();
    fireEvent.click(button(/Show text/));
    await go("#/patterns");
    await go("#/today");
    await act(() => {
      fireEvent.click(button(/^Continue/));
    });
    expect(screen.queryByRole("button", { name: /Show text/ })).toBeNull();
    expect(button(/Good/)).toBeTruthy();
  });

  it("is not offered on a new day: Start begins afresh", async () => {
    await start();
    fireEvent.click(button(/Good/));
    cleanup();
    now = new Date(2027, 2, 2, 9, 0);
    open();
    expect(screen.queryByRole("button", { name: /^Continue/ })).toBeNull();
    expect(button("Start")).toBeTruthy();
  });

  it("is not offered once finished", async () => {
    await start();
    fireEvent.click(button("End session"));
    fireEvent.click(button("Back to Learn"));
    expect(screen.queryByRole("button", { name: /^Continue/ })).toBeNull();
    expect(button("Start")).toBeTruthy();
  });
});

describe("a session and the rest of the app", () => {
  it("is forgotten when progress is reset", async () => {
    await start();
    fireEvent.click(button(/Good/));
    await go("#/settings");
    fireEvent.click(button("Reset progress…"));
    fireEvent.click(button("Yes, erase everything"));
    await go("#/today");
    expect(screen.queryByRole("button", { name: /^Continue/ })).toBeNull();
    expect(button("Start")).toBeTruthy();
  });

  it("once finished, a page opened from the summary goes back to Learn, not to a card", async () => {
    await start();
    fireEvent.click(button("End session"));
    await go("#/settings");
    expect(screen.getByRole("link", { name: "Back to Learn" }).getAttribute("href")).toBe(
      "#/today",
    );
  });
});

describe("the top of a session", () => {
  it("stands in place of the tabs, with the way out, the bar and the count", async () => {
    await start();
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
    const top = document.querySelector(".session-head");
    expect(top?.querySelectorAll(".track")).toHaveLength(1);
    expect(top?.textContent).toBe("Card 1 of 3");
    expect(top?.contains(button("Leave the session for now"))).toBe(true);
  });

  it("the cross leaves to Learn, from its top, and the session waits under Continue", async () => {
    await start();
    fireEvent.click(button(/Good/));
    fireEvent.click(button("Leave the session for now"));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn");
    expect(document.activeElement).toBe(document.querySelector(".today"));
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
    await act(() => {
      fireEvent.click(button("Continue"));
    });
    expect(cardCount()).toBe("Card 2 of 3");
  });

  it("the cross also leaves a card opened by its address, which then shows Learn", async () => {
    await start();
    cleanup();
    location.hash = CARD_HASH;
    open();
    fireEvent.click(button("Leave the session for now"));
    expect(location.hash).toBe("#/today");
    expect(button("Continue")).toBeTruthy();
  });

  it("keeps a place for Undo, so that nothing under a finger moves when it comes or goes", async () => {
    await start();
    const place = document.querySelector(".session-head .undo");
    expect(place?.childElementCount).toBe(0);
    fireEvent.click(button(/Good/));
    expect(document.querySelector(".session-head .undo")).toBe(place);
    expect(place?.contains(button(/Undo/))).toBe(true);
  });
});

describe("each new card", () => {
  it("starts at the top with the focus on it, and says which card of how many", async () => {
    await start();
    expect(cardCount()).toBe("Card 1 of 3");
    scrolls.mockClear();
    fireEvent.click(button(/Easy/));
    expect(scrolls).toHaveBeenCalledWith(0, 0);
    expect(document.activeElement).toBe(screen.getByRole("article", { name: "Read card" }));
    expect(cardCount()).toBe("Card 2 of 3");
  });
});

describe("Undo", () => {
  it("puts the last card back with progress exactly as before the grade", async () => {
    await start();
    fireEvent.click(button(/Good/));
    const before = stored();
    fireEvent.click(button(/Again/));
    expect(stored()).not.toEqual(before);
    fireEvent.click(button(/Undo/));
    expect(stored()).toEqual(before);
    expect(cardCount()).toBe("Card 2 of 3");
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("undoes only the last grade", async () => {
    await start();
    fireEvent.click(button(/Good/));
    fireEvent.click(button(/Good/));
    fireEvent.click(button(/Undo/));
    expect(Object.keys(stored().schedules)).toEqual(["u01-l01-s01"]);
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("sits at the top, in the Card N of M row, never over the card's grade buttons", async () => {
    await start();
    fireEvent.click(button(/Good/));
    const undo = button(/Undo/);
    const row = undo.closest(".session-head");
    expect(row?.textContent).toContain("Card 2 of 3");
    const card = screen.getByRole("article", { name: "Read card" });
    expect(
      row && row.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps its keys still while the pattern panel is open", async () => {
    await start();
    fireEvent.click(button(/Good/));
    fireEvent.click(screen.getByRole("link", { name: /New pattern: To be/ }));
    fireEvent.keyDown(window, { key: "u" });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(cardCount()).toBe("Card 2 of 3");
    expect(Object.keys(stored().schedules)).toEqual(["u01-l01-s01"]);
  });

  it("goes after about five seconds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await start();
    fireEvent.click(button(/Good/));
    await act(() => {
      vi.advanceTimersByTime(UNDO_SECONDS * 1000 - 100);
    });
    expect(button(/Undo/)).toBeTruthy();
    await act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("answers U, Ctrl+Z and Cmd+Z on a desk", async () => {
    await start();
    for (const keys of [{ key: "u" }, { key: "z", ctrlKey: true }, { key: "z", metaKey: true }]) {
      fireEvent.click(button(/Good/));
      expect(cardCount()).toBe("Card 2 of 3");
      fireEvent.keyDown(window, keys);
      expect(cardCount()).toBe("Card 1 of 3");
      expect(stored().schedules).toEqual({});
    }
  });

  it("brings back the last card from the summary", async () => {
    await start();
    fireEvent.click(button(/Good/));
    fireEvent.click(button(/Good/));
    fireEvent.click(button(/Good/));
    expect(screen.getByRole("heading", { name: "Done for now" })).toBeTruthy();
    fireEvent.click(button(/Undo/));
    expect(cardCount()).toBe("Card 3 of 3");
    expect(Object.keys(stored().schedules)).toHaveLength(2);
  });
});
