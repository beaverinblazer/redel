import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackTo } from "./Feedback.tsx";
import { FeedbackForm } from "./FeedbackForm.tsx";
import type { About } from "./message.ts";
import { PDF, PHOTO, fileOf } from "./samples.ts";
import type { Send } from "./send.ts";
import { FAILURES } from "./words.ts";
import { HoldUpdates } from "../pwa/hold.ts";

const send = vi.fn<Send>();
beforeEach(() => {
  send.mockReset();
  send.mockResolvedValue("sent");
});
afterEach(cleanup);

const show = (about?: About, isOn = true) =>
  render(
    <FeedbackTo.Provider value={isOn ? send : undefined}>
      <FeedbackForm about={about} />
    </FeedbackTo.Provider>,
  );
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const write = (value: string) => fireEvent.input(box(), { target: { value } });
const chooser = () => screen.getByLabelText<HTMLInputElement>("Add a picture or file");
const add = async (...files: File[]) => {
  fireEvent.change(chooser(), { target: { files } });
  await waitFor(() => {
    expect(chooser().getAttribute("aria-disabled")).toBe("false");
  });
};
const added = () => [...document.querySelectorAll(".name")].map((one) => one.textContent);
const pressSend = () => fireEvent.click(screen.getByRole("button", { name: /^Send/ }));
const page = () => document.body.textContent;

describe("the form for feedback", () => {
  it("sends the kind, the words and what it is about when Send is pressed, and nothing before", async () => {
    const about: About = { kind: "sentence", id: "u01-l01-s02", title: "Tere, Jüri!" };
    show(about);
    fireEvent.click(screen.getByRole("radio", { name: "Idea" }));
    write("More stories");
    await add(fileOf("a.jpg", PHOTO));
    expect(send).not.toHaveBeenCalled();
    pressSend();
    await screen.findByText(/^Thank you/);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.lastCall?.[0]).toMatchObject({
      kind: "idea",
      words: "More stories",
      files: [{ ending: "jpg" }],
      about,
    });
  });

  it("begins as a problem, and asks for each kind in its own words", () => {
    show();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Problem" }).checked).toBe(true);
    screen.getByRole("textbox", { name: "What went wrong?" });
    fireEvent.click(screen.getByRole("radio", { name: "Idea" }));
    screen.getByRole("textbox", { name: "What is your idea?" });
    fireEvent.click(screen.getByRole("radio", { name: "Question" }));
    screen.getByRole("textbox", { name: "What is unclear?" });
  });

  it("asks for no name, mail address or account", () => {
    show();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(document.querySelectorAll("input:not([type=radio], [type=file])")).toHaveLength(0);
  });

  it("says before it is sent what is sent, by which services, and that nobody can write back", () => {
    show({ kind: "pattern", id: "case-where", title: "In, at" });
    expect(page()).toContain(
      "What is sent: your choice above, your words, your files, which pattern it is about and the app’s version. Nothing about you, your answers, your progress or your recordings.",
    );
    expect(page()).toContain("It goes through the BugDrop service to GitHub.");
    expect(page()).toContain(
      "leave out names, addresses and other personal data, in your files too",
    );
    expect(page()).toContain("we can’t write back");
  });

  it("says beside Send, before it is pressed, that anybody can read the message and its files", () => {
    show();
    const button = screen.getByRole("button", { name: "Send" });
    const said = button.previousElementSibling;
    expect(said?.textContent).toBe(
      "Anybody can read your message and open its files on GitHub. They may stay in its history even if we delete them.",
    );
    // A screen reader says it with the button.
    expect(button.getAttribute("aria-describedby")).toBe(said?.id);
    expect(page()).not.toMatch(/private/i);
  });

  it("shows nothing while there is no service", () => {
    show(undefined, false);
    expect(page()).toBe("");
  });

  it("moves the keyboard to the thanks, and begins anew for another", async () => {
    show();
    write("Good");
    pressSend();
    const thanks = await screen.findByText("Thank you. Your message has arrived.");
    await waitFor(() => {
      expect(document.activeElement).toBe(thanks);
    });
    fireEvent.click(screen.getByRole("button", { name: "Write another" }));
    expect(box().value).toBe("");
  });

  it("does not send on Enter in the choice of kind, where the words may be half written", () => {
    show();
    for (const radio of screen.getAllByRole("radio")) {
      // False says that the browser is kept from what it does by itself, which is to send.
      expect(fireEvent.keyDown(radio, { key: "Enter" })).toBe(false);
      expect(fireEvent.keyDown(radio, { key: "ArrowRight" })).toBe(true);
    }
  });

  it("sends nothing without words, says so, and goes to where they are missing", () => {
    show();
    write("  \n ");
    pressSend();
    screen.getByText("Write a few words first.");
    expect(document.activeElement).toBe(box());
    expect(send).not.toHaveBeenCalled();
  });

  it("says how much too long the words are, and cuts nothing off", () => {
    show();
    write("a".repeat(5012));
    pressSend();
    screen.getByText("That is 12 characters too long: 5,000 fit.");
    expect(box().value).toHaveLength(5012);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(Object.entries(FAILURES))(
    "when it fails (%s) it says so and keeps the words, the kind and the files",
    async (failure, says) => {
      send.mockResolvedValue(failure as keyof typeof FAILURES);
      show();
      fireEvent.click(screen.getByRole("radio", { name: "Question" }));
      write("Why?");
      await add(fileOf("a.jpg", PHOTO));
      pressSend();
      await waitFor(() => {
        expect(document.querySelector(".said")?.textContent).toBe(
          `${says} Your words are still here, as long as you stay on this page.`,
        );
      });
      expect(box().value).toBe("Why?");
      expect(screen.getByRole<HTMLInputElement>("radio", { name: "Question" }).checked).toBe(true);
      expect(added()).toEqual(["a.jpg"]);
      send.mockResolvedValue("sent");
      pressSend();
      await screen.findByText(/^Thank you/);
    },
  );

  it("on a card says that its words last as long as the card", async () => {
    send.mockResolvedValue("offline");
    show({ kind: "sentence", id: "u01-l01-s01", title: "Tere!" });
    write("Wrong");
    pressSend();
    await screen.findByText(/as long as you stay on this card\.$/);
  });

  it("says that it is sending, and that leaving may lose the words, and sends once however often it is pressed", async () => {
    let end: ((outcome: "sent") => void) | undefined;
    send.mockReturnValue(new Promise((resolve) => (end = resolve)));
    show();
    write("Good");
    pressSend();
    pressSend();
    expect(document.querySelector(".said")?.textContent).toBe(
      "Sending… Stay here until it has arrived. If you leave and it fails, your words are lost.",
    );
    expect(box().readOnly).toBe(true);
    expect(send).toHaveBeenCalledOnce();
    end?.("sent");
    await screen.findByText(/^Thank you/);
  });
});

describe("the files in it", () => {
  it("each can be removed, and the keyboard goes back to where another is added", async () => {
    show();
    await add(fileOf("a.jpg", PHOTO), fileOf("b.pdf", PDF));
    expect(added()).toEqual(["a.jpg", "b.pdf"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove a.jpg" }));
    expect(added()).toEqual(["b.pdf"]);
    expect(document.activeElement).toBe(chooser());
    write("Look");
    pressSend();
    await screen.findByText(/^Thank you/);
    expect(send.mock.lastCall?.[0].files.map(({ ending }) => ending)).toEqual(["pdf"]);
  });

  it("are five at most, and it says when some were left out", async () => {
    show();
    const four = ["1", "2", "3", "4"].map((name) => fileOf(name, PHOTO));
    await add(...four);
    await add(fileOf("5", PHOTO), fileOf("6", PHOTO));
    expect(added()).toEqual(["1", "2", "3", "4", "5"]);
    expect(page()).toContain("Only 5 files can go with a message, so not all were added.");
    await add(fileOf("7", PHOTO));
    expect(added()).toHaveLength(5);
  });

  it("that can’t go are named with the reason, and the others are added", async () => {
    show();
    await add(
      fileOf("big.pdf", PDF.padEnd(5 * 1024 * 1024 + 1)),
      fileOf("page.html", "<p>"),
      fileOf("a.jpg", PHOTO),
    );
    expect(added()).toEqual(["a.jpg"]);
    expect(page()).toContain("big.pdf is larger than 5 MB.");
    expect(page()).toContain(
      "page.html is not a PNG, JPEG, GIF, WebP, PDF, MP4, WebM or MOV file.",
    );
  });

  it("of pictures lose place and camera; that a PDF or video does not is said once there is one", async () => {
    show();
    expect(page()).toContain("Place and camera data are taken out of pictures.");
    await add(fileOf("a.jpg", PHOTO));
    expect(page()).not.toContain("goes out as it is");
    await add(fileOf("b.pdf", PDF));
    expect(page()).toContain("A video or PDF goes out as it is");
  });

  it("are waited for: nothing is sent while one is still being read", async () => {
    show();
    write("Look");
    fireEvent.change(chooser(), { target: { files: [fileOf("a.jpg", PHOTO)] } });
    pressSend();
    expect(send).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(added()).toEqual(["a.jpg"]);
    });
  });
});

describe("a new version, which reloads the app", () => {
  // New for each test: the last one's form lets go a moment after its test has ended.
  let release = vi.fn<() => void>();
  let hold = vi.fn(() => release);
  beforeEach(() => {
    const mine = vi.fn<() => void>();
    release = mine;
    hold = vi.fn(() => mine);
  });
  const showHeld = () =>
    render(
      <HoldUpdates.Provider value={hold}>
        <FeedbackTo.Provider value={send}>
          <FeedbackForm />
        </FeedbackTo.Provider>
      </HoldUpdates.Provider>,
    );
  const held = () => hold.mock.calls.length - release.mock.calls.length;

  it("waits while there are words or files that were not sent, and not for an empty form", async () => {
    showHeld();
    expect(held()).toBe(0);
    write("Half");
    await waitFor(() => {
      expect(held()).toBe(1);
    });
    write("");
    await waitFor(() => {
      expect(held()).toBe(0);
    });
    await add(fileOf("a.jpg", PHOTO));
    expect(held()).toBe(1);
    pressSend();
    expect(held()).toBe(1);
  });

  it("waits while the thanks are read, and for another message, until the form is left", async () => {
    const { unmount } = showHeld();
    write("Good");
    pressSend();
    await screen.findByText(/^Thank you/);
    // Longer than any effect takes.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(held()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Write another" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(held()).toBe(1);
    unmount();
    await waitFor(() => {
      expect(held()).toBe(0);
    });
  });

  it("waits for a message on its way also when the form was left, and only as long", async () => {
    let end: ((outcome: "sent") => void) | undefined;
    send.mockReturnValue(new Promise((resolve) => (end = resolve)));
    const { unmount } = showHeld();
    write("Good");
    pressSend();
    await waitFor(() => {
      expect(held()).toBe(2);
    });
    unmount();
    await waitFor(() => {
      expect(release).toHaveBeenCalledOnce();
    });
    expect(held()).toBe(1);
    end?.("sent");
    await waitFor(() => {
      expect(held()).toBe(0);
    });
  });
});
