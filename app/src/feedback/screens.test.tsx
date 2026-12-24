import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, type AppProps } from "../App";
import { SentenceCard } from "../card/SentenceCard";
import { patternsCurriculum } from "../patterns/fixture";
import type { Mode } from "../srs/schedule";
import { HELP_PAGES } from "../screens";
import { appStorage, ladderCurriculum } from "../testing";
import { FeedbackTo, ReportProblem } from "./Feedback";
import { lineOn } from "./message";
import type { Send } from "./send";

const COFFEE = "https://example.com/coffee";
const send = vi.fn<Send>();
const asked = vi.fn<typeof fetch>();
const play = vi.fn(() => Promise.resolve());
const player = { play, stop: () => undefined };
const curriculum = ladderCurriculum();
const [sentence] = curriculum.sentences.values();
if (!sentence) throw new Error("the fixture has no sentence");

beforeEach(() => {
  send.mockReset();
  send.mockResolvedValue("sent");
  asked.mockReset();
  play.mockClear();
  vi.stubGlobal("fetch", asked);
  vi.stubGlobal("scrollTo", () => undefined);
  Element.prototype.scrollIntoView = () => undefined;
  // jsdom has no sound: what a card plays by itself is not looked at here.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.head.innerHTML = "";
  location.hash = "";
});

const open = (hash: string, props: AppProps = {}) => {
  location.hash = hash;
  const storage = appStorage();
  render(<App storage={storage} content={curriculum} feedback={send} coffee={COFFEE} {...props} />);
  return storage;
};
const start = () => {
  fireEvent.click(screen.getByRole("button", { name: /^Start/ }));
};
const report = () => screen.queryByText("Report a problem")?.closest("details") ?? undefined;
const flag = () => screen.getByRole("button", { name: /^Flag / });
/** Opens the report on the screen, on a card with its flag, and gives its form, which comes a moment later. */
async function openReport() {
  if (document.querySelector(".card") && report()?.closest("[hidden]")) fireEvent.click(flag());
  const details = report();
  if (!details) throw new Error("there is no report");
  details.open = true;
  fireEvent(details, new Event("toggle"));
  await within(details).findByRole("button", { name: "Send" });
  return within(details);
}
type Form = Awaited<ReturnType<typeof openReport>>;
const write = (form: Form, value: string) =>
  fireEvent.input(form.getByRole("textbox", { name: "What went wrong?" }), { target: { value } });
/** Sends a few words from the report on the screen, and says what they went out as about. */
async function reported() {
  const form = await openReport();
  write(form, "Wrong");
  fireEvent.click(form.getByRole("button", { name: "Send" }));
  await form.findByText(/^Thank you/);
  return lineOn(send.mock.lastCall?.[0].about);
}

describe("“Report a problem”", () => {
  it("on a sentence in a session has the sentence filled in, and nothing of the learner", async () => {
    open("#/today");
    start();
    expect(await reported()).toBe("sentence u01-l01-s01, “Tere, Mari!”");
    // The whole of it: a mode, a grade or anything else would show here.
    expect(send.mock.lastCall).toEqual([
      {
        kind: "problem",
        words: "Wrong",
        files: [],
        about: { kind: "sentence", id: "u01-l01-s01", title: "Tere, Mari!" },
      },
    ]);
  });

  it("on a pattern's page has the pattern filled in", async () => {
    open("#/patterns/case-where", { content: patternsCurriculum });
    expect(await reported()).toBe("pattern case-where, “In, at”");
  });

  it("on a story has the story filled in", async () => {
    open("#/story/u01-l02");
    await screen.findByRole("button", { name: /^Play/ });
    expect(await reported()).toBe("story u01-l02, “Hommik”");
  });

  const showCard = (mode: Mode, onGrade = vi.fn(), onFlag = vi.fn()) =>
    render(
      <FeedbackTo.Provider value={send}>
        <SentenceCard
          sentence={sentence}
          mode={mode}
          player={player}
          audioUrl={() => "/a.mp3"}
          onGrade={onGrade}
          onFlag={onFlag}
        />
      </FeedbackTo.Provider>,
    );

  it("does not give the answer away before it shows", async () => {
    for (const mode of ["listen", "recall"] as const) {
      showCard(mode);
      await openReport();
      expect(document.body.textContent).not.toContain("Tere");
      cleanup();
    }
  });

  it("keeps its keys: none of them grades, plays or records on the card", async () => {
    const onGrade = vi.fn();
    showCard("read", onGrade);
    const form = await openReport();
    const plays = play.mock.calls.length;
    const inside = document.querySelectorAll<HTMLElement>(
      ".card-report, .report-ask, .report-inside, .report-inside :is(button, input, textarea)",
    );
    expect(inside.length).toBeGreaterThan(5);
    for (const part of inside)
      for (const key of ["1", "2", "3", "r", "s", " "]) fireEvent.keyDown(part, { key });
    // A click on any of its text gives it the focus, or the next key would be the card's.
    expect(form.getByText(/^What is sent/).closest("[tabindex]")).not.toBe(
      document.querySelector(".card"),
    );
    expect(document.querySelector(".card-report")?.getAttribute("tabindex")).toBe("-1");
    // Space folds it up again.
    expect(fireEvent.keyDown(form.getByText("Report a problem"), { key: " " })).toBe(true);
    expect(onGrade).not.toHaveBeenCalled();
    expect(play.mock.calls).toHaveLength(plays);
  });

  it("keeps its keys on a story: space in it does not play", async () => {
    open("#/story/u01-l02");
    await screen.findByRole("button", { name: /^Play/ });
    const form = await openReport();
    for (const part of [form.getByText("Report a problem"), form.getByText(/^What is sent/)])
      expect(fireEvent.keyDown(part, { key: " " })).toBe(true);
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
  });

  it("begins anew on the next card: words about one are not sent as about the next", async () => {
    open("#/today");
    start();
    write(await openReport(), "About the first");
    fireEvent.click(screen.getByRole("button", { name: /^Good/ }));
    expect(report()?.open).toBe(false);
    const next = await openReport();
    expect(next.getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
    expect(await reported()).toContain("u01-l01-s02");
  });

  it("begins anew where the page stays and only its item changes", async () => {
    const about = (id: string) => (
      <FeedbackTo.Provider value={send}>
        <ReportProblem about={{ kind: "story", id, title: "Hommik" }} />
      </FeedbackTo.Provider>
    );
    const { rerender } = render(about("u01-l02"));
    write(await openReport(), "About the first");
    rerender(about("u02-l09"));
    expect(report()?.open).toBe(false);
    expect((await openReport()).getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
  });

  it("stands with the flag, which stays on the device, and each says which it is", async () => {
    const storage = open("#/today");
    start();
    const folded = () => report()?.closest("[hidden]") !== null;
    expect(folded()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Flag or report this sentence" }));
    expect(folded()).toBe(false);
    screen.getByText("A flag stays on this device and is sent nowhere.");
    screen.getByText("A report is sent to us, and anybody can read it.");
    fireEvent.click(screen.getByRole("button", { name: "Save flag" }));
    expect(document.querySelector(".card-flag")?.textContent).toContain("kept on this device");
    await waitFor(() => {
      expect([...storage.items.values()].join()).toContain('"flags":[{"sentenceId":"u01-l01-s01"');
    });
    expect(send).not.toHaveBeenCalled();
    expect(asked).not.toHaveBeenCalled();
    // A flag that was saved does not take the report away.
    expect(folded()).toBe(false);
    const form = await openReport();
    form.getByText(/^Anybody can read your message/);
  });

  it("keeps its words when the flag is closed and opened again", async () => {
    showCard("read");
    write(await openReport(), "Half written");
    fireEvent.click(flag());
    expect(report()?.closest("[hidden]")).not.toBeNull();
    fireEvent.click(flag());
    const form = within(report() ?? document.body);
    expect(form.getByRole<HTMLTextAreaElement>("textbox").value).toBe("Half written");
  });
});

describe("Help", () => {
  it("has Give feedback, a page of its own that Back leaves for Help", async () => {
    open("#/help");
    const link = screen.getByRole("link", { name: "Give feedback" });
    expect(link.getAttribute("href")).toBe("#/help/feedback");
    cleanup();
    open("#/help/feedback");
    screen.getByRole("heading", { level: 1, name: "Give feedback" });
    expect(screen.getByRole("link", { name: "Back to Help" }).getAttribute("href")).toBe("#/help");
    fireEvent.input(await screen.findByRole("textbox"), { target: { value: "Good" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(/^Thank you/);
    expect(send.mock.lastCall?.[0].about).toBeUndefined();
  });

  it("says what a message sends, through whom, that anybody reads it, and that we can't answer", () => {
    open("#/help/privacy");
    const text = screen.getByRole("region", { name: "What is sent" }).textContent;
    for (const said of [
      "send nothing until you press Send",
      "your words, your files",
      "which sentence, pattern or story it is about, and the app’s version",
      "BugDrop",
      "Anybody can read your words there, open your files",
      "please send no personal data",
      "we can’t write back",
      "taken out of a picture",
    ])
      expect(text).toContain(said);
  });

  it("says that the coffee link opens somebody else's website, only while there is one", () => {
    const said = "The coffee link opens somebody else’s website.";
    const text = () => screen.getByRole("region", { name: "What is sent" }).textContent;
    open("#/help/privacy");
    expect(text()).toContain(said);
    cleanup();
    open("#/help/privacy", { coffee: "" });
    expect(text()).not.toContain(said);
  });

  it("tells who flags a sentence how to tell us instead, only while feedback is taken", () => {
    const said =
      /To tell us, .*open Report a problem there instead\. That is sent, and anybody can read it\./;
    const text = () => screen.getByRole("region", { name: "Flagging a sentence" }).textContent;
    open("#/help/flags");
    expect(text()).toMatch(said);
    cleanup();
    open("#/help/flags", { feedback: undefined });
    expect(text()).not.toMatch(said);
  });

  it("ends with the version", () => {
    document.head.innerHTML = '<meta name="version" content="412 · 23 December 2026" />';
    open("#/help");
    expect(document.querySelector(".parts-of-screen")?.lastElementChild?.textContent).toBe(
      "Version 412 · 23 December 2026",
    );
  });
});

describe("the coffee link", () => {
  const links = () => document.querySelectorAll(`a[href="${COFFEE}"]`);

  it("is a card on Help that says Redel is free, just above the version", () => {
    open("#/help");
    const card = document.querySelector(".coffee");
    expect(card?.querySelector("h2")?.textContent).toBe("Redel is free");
    expect(card?.querySelector("p")?.textContent).toBe(
      "No ads and no account. If it helps you, you can say thanks with a coffee.",
    );
    expect(card?.querySelector("svg.icon")).not.toBeNull();
    expect(card?.querySelector("a.button.button--big")?.textContent).toBe("Buy me a coffee");
    expect(card?.nextElementSibling?.textContent).toMatch(/^Version/);
  });

  it("is one plain link on Help, and nothing of its page is loaded", () => {
    open("#/help");
    expect(links()).toHaveLength(1);
    const link = screen.getByRole("link", { name: "Buy me a coffee" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noreferrer");
    expect(document.querySelector("iframe, script, img")).toBeNull();
    expect(asked).not.toHaveBeenCalled();
  });

  it("is on no other screen, and never in a session or after it", () => {
    for (const hash of [
      "today",
      "patterns",
      "progress",
      "settings",
      ...Object.keys(HELP_PAGES).map((id) => `help/${id}`),
    ]) {
      open(`#/${hash}`);
      expect(links(), hash).toHaveLength(0);
      cleanup();
    }
    open("#/today");
    start();
    for (;;) {
      expect(links()).toHaveLength(0);
      const good = screen.queryByRole("button", { name: /^Good/ });
      if (!good) break;
      fireEvent.click(good);
    }
    screen.getByRole("button", { name: "Back to Learn" });
  });
});

describe("before Send", () => {
  it("nothing is asked of anybody: not on a screen that offers feedback, nor in an open form", async () => {
    open("#/today");
    start();
    write(await openReport(), "Wrong");
    cleanup();
    open("#/help/feedback");
    fireEvent.input(await screen.findByRole("textbox"), { target: { value: "Wrong" } });
    expect(asked).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(document.querySelector("script, iframe")).toBeNull();
  });
});

describe("switched off", () => {
  const off = { feedback: undefined, coffee: "" };

  it("no screen says anything about feedback or a coffee", async () => {
    const saysNothing = () => {
      expect(document.body.innerHTML).not.toMatch(/feedback|report|bugdrop|coffee/i);
    };
    for (const page of ["", "/flags", "/privacy"]) {
      open(`#/help${page}`, off);
      saysNothing();
      cleanup();
    }
    open("#/today", off);
    start();
    saysNothing();
    cleanup();
    open("#/patterns/case-where", { ...off, content: patternsCurriculum });
    screen.getByRole("heading", { name: "In, at" });
    saysNothing();
    cleanup();
    open("#/story/u01-l02", off);
    await screen.findByRole("button", { name: /^Play/ });
    saysNothing();
  });

  it("the form's address opens Help", () => {
    open("#/help/feedback", off);
    screen.getByRole("heading", { level: 1, name: "Help" });
  });
});

describe("a new version", () => {
  it("does not reload the app over unsent words or the thanks, and does once the form is left", async () => {
    const apply = vi.fn();
    open("#/help/feedback", {
      update: (tell) => {
        setTimeout(() => {
          tell({ kind: "ready", apply });
        }, 50);
        return () => undefined;
      },
    });
    fireEvent.input(await screen.findByRole("textbox"), { target: { value: "Half" } });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(/^Thank you/);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(apply).not.toHaveBeenCalled();
    location.hash = "#/help";
    await waitFor(() => {
      expect(apply).toHaveBeenCalled();
    });
  });
});
