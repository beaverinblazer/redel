// "Give feedback": a message of a few words and files, which makes an issue in our public
// repository. It has no name or mail address in it, and nothing goes out before Send is pressed.
import type { TargetedEvent } from "preact";
import { useContext, useEffect, useId, useRef, useState } from "preact/hooks";
import { Icon, type IconName } from "../look/Icon.tsx";
import { useHeldUpdates } from "../pwa/hold.ts";
import { FeedbackTo } from "./Feedback.tsx";
import { ACCEPTED, MOST_FILES, check } from "./files.ts";
import { type About, KINDS, type Kind, MOST_WORDS, type Sendable } from "./message.ts";
import {
  AS_IT_WAS,
  FAILURES,
  FILE_LIMITS,
  HOW_IT_GOES,
  KIND_WORDS,
  NO_WORDS,
  REFUSALS,
  SENDING,
  THANKS,
  TOO_MANY_FILES,
  WHO_READS_IT,
  stillHere,
  tooLong,
  whatIsSent,
} from "./words.ts";
import "./feedback.css";

interface Added {
  key: number;
  name: string;
  isAsItWas: boolean;
  sendable: Sendable;
}

const ICONS: Record<Kind, IconName> = { problem: "warning", idea: "idea", question: "chat" };

const megabytes = (bytes: number) =>
  bytes < 100_000
    ? `${String(Math.max(1, Math.round(bytes / 1024)))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

let lastKey = 0;

export function FeedbackForm({ about }: { about?: About | undefined }) {
  const send = useContext(FeedbackTo);
  const [kind, setKind] = useState<Kind>("problem");
  const [words, setWords] = useState("");
  const [files, setFiles] = useState<readonly Added[]>([]);
  const [step, setStep] = useState<"writing" | "reading" | "sending" | "sent">("writing");
  const [said, setSaid] = useState("");
  const [saidOfFiles, setSaidOfFiles] = useState("");
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const [wasSent, setWasSent] = useState(false);
  // A new version reloads the app: it would take away what is written, or the thanks before they are read.
  const hold = useHeldUpdates(wasSent || step === "reading" || words !== "" || files.length > 0);
  // The form goes away when it is sent, so the keyboard moves on to the thanks.
  useEffect(() => {
    if (step === "sent") thanks.current?.focus();
  }, [step]);
  if (!send) return null;

  const isSending = step === "sending";
  const add = async ({ currentTarget: input }: TargetedEvent<HTMLInputElement>) => {
    const chosen = [...(input.files ?? [])];
    // So that choosing the same file again counts as a choice.
    input.value = "";
    if (chosen.length === 0) return;
    setStep("reading");
    setSaidOfFiles("Reading…");
    const room = MOST_FILES - files.length;
    const added: Added[] = [];
    const problems: string[] = [];
    // One after the other: five large ones at once are much for a phone.
    for (const file of chosen.slice(0, room)) {
      const checked = await check(file);
      if ("refused" in checked) problems.push(`${file.name} ${REFUSALS[checked.refused]}.`);
      else added.push({ key: ++lastKey, name: file.name, ...checked });
    }
    if (chosen.length > room) problems.push(TOO_MANY_FILES);
    setFiles((now) => [...now, ...added]);
    setSaidOfFiles(
      [
        ...(added.length > 0 ? [`Added: ${added.map(({ name }) => name).join(", ")}.`] : []),
        ...problems,
      ].join(" "),
    );
    setStep("writing");
  };
  const remove = ({ key, name }: Added) => {
    setFiles((now) => now.filter((one) => one.key !== key));
    setSaidOfFiles(`Removed: ${name}.`);
    // Its button is gone, so the keyboard goes to where another is added.
    chooser.current?.focus();
  };
  const submit = async (event: Event) => {
    event.preventDefault();
    if (step !== "writing") return;
    const over = words.trim().length - MOST_WORDS;
    if (words.trim() === "" || over > 0) {
      setSaid(over > 0 ? tooLong(over) : NO_WORDS);
      box.current?.focus();
      return;
    }
    setStep("sending");
    setSaid(SENDING);
    // Held apart from the form, which may be left before the answer comes.
    const release = hold();
    const outcome = await send({
      kind,
      words,
      files: files.map(({ sendable }) => sendable),
      about,
    });
    release();
    if (outcome === "sent") {
      setWords("");
      setFiles([]);
      setWasSent(true);
      setStep("sent");
      return;
    }
    setStep("writing");
    setSaid(`${FAILURES[outcome]} ${stillHere(about?.kind)}`);
  };
  const again = () => {
    setKind("problem");
    setSaid("");
    setSaidOfFiles("");
    setStep("writing");
  };

  if (step === "sent") {
    return (
      <div class="message">
        <p class="thanks" tabIndex={-1} ref={thanks}>
          {THANKS}
        </p>
        <p>
          <button type="button" class="button" onClick={again}>
            Write another
          </button>
        </p>
      </div>
    );
  }
  const { asks, hint } = KIND_WORDS[kind];
  return (
    <form class="message" noValidate onSubmit={(event) => void submit(event)}>
      <fieldset class="kinds" disabled={isSending}>
        <legend class="unseen">What it is</legend>
        {KINDS.map((one) => (
          <label key={one} class="kind">
            <input
              type="radio"
              name={`${id}-kind`}
              checked={one === kind}
              onKeyDown={(event) => {
                // Here it would send what may be half written.
                if (event.key === "Enter") event.preventDefault();
              }}
              onChange={() => {
                setKind(one);
              }}
            />
            <Icon name={ICONS[one]} size={28} />
            {KIND_WORDS[one].name}
          </label>
        ))}
      </fieldset>
      <p>
        <label for={`${id}-words`}>{asks}</label>
        <textarea
          id={`${id}-words`}
          ref={box}
          rows={6}
          placeholder={hint}
          value={words}
          readOnly={isSending}
          onInput={({ currentTarget }) => {
            setWords(currentTarget.value);
          }}
        />
      </p>
      <div class="files">
        <label class="add">
          <Icon name="clip" size={20} />
          Add a picture or file
          <input
            type="file"
            multiple
            accept={ACCEPTED}
            ref={chooser}
            aria-describedby={`${id}-limits`}
            aria-disabled={step !== "writing"}
            onClick={(event) => {
              // Not disabled, which would lose the focus.
              if (step !== "writing") event.preventDefault();
            }}
            onChange={(event) => void add(event)}
          />
        </label>
        {files.length > 0 && (
          <ul>
            {files.map((file) => (
              <li key={file.key}>
                <span class="name">{file.name}</span>
                <span class="size">{megabytes(file.sendable.content.size)}</span>
                <button
                  type="button"
                  class="button button--quiet"
                  aria-label={`Remove ${file.name}`}
                  disabled={step !== "writing"}
                  onClick={() => {
                    remove(file);
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <p role="status">{saidOfFiles}</p>
        <p class="aside" id={`${id}-limits`}>
          {FILE_LIMITS}
        </p>
        {files.some(({ isAsItWas }) => isAsItWas) && <p class="aside warns">{AS_IT_WAS}</p>}
      </div>
      <div class="aside sent">
        <p>{whatIsSent(about?.kind)}</p>
        <p>{HOW_IT_GOES}</p>
      </div>
      <p class="public" id={`${id}-public`}>
        <Icon name="eye" size={20} />
        <span>{WHO_READS_IT}</span>
      </p>
      {/* It keeps the focus while it sends, so it is not disabled. */}
      <button
        type="submit"
        class="button button--primary button--big"
        aria-describedby={`${id}-public`}
        aria-disabled={step !== "writing"}
      >
        {isSending ? "Sending…" : "Send"}
      </button>
      <p role="status" class="said">
        {said}
      </p>
    </form>
  );
}
