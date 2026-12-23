// Every word of the form, in one place, so that an app in another language changes only this file.
import { MOST_FILES, MOST_MEGABYTES, type Refused } from "./files.ts";
import { type Kind, MOST_WORDS } from "./message.ts";
import type { Failure } from "./send.ts";

export const KIND_WORDS: Record<Kind, { name: string; asks: string; hint: string }> = {
  problem: {
    name: "Problem",
    asks: "What went wrong?",
    hint: "What you did, and what happened",
  },
  idea: { name: "Idea", asks: "What is your idea?", hint: "What you miss, and when you need it" },
  // Nobody can write back, so it does not promise an answer.
  question: {
    name: "Question",
    asks: "What is unclear?",
    hint: "What you looked for, or did not understand",
  },
};

export const FAILURES: Record<Failure, string> = {
  offline: "You are offline, so nothing was sent. Send it again when you are back online.",
  unreachable:
    "The service gave no answer, so your message may not have arrived. Try again, with fewer or smaller files if you added some. If you use an ad or tracking blocker, it may be what stops it.",
  unclear:
    "No clear answer came back, so your message may have arrived or not. Sending it again does no harm.",
  tooMany: "Too many messages came in lately. Send it again in an hour.",
  files: "The service did not take the files. Remove them and send your words alone.",
  refused: "The service does not take messages right now. Try again another day.",
  broken: "Something went wrong at the service. Try again in a few minutes.",
};
/** Under Send until the answer comes. */
export const SENDING =
  "Sending… Stay here until it has arrived. If you leave and it fails, your words are lost.";
/** A sentence's card goes when it is graded, though the page stays. */
export const stillHere = (what: string | undefined) =>
  `Your words are still here, as long as you stay on this ${what === "sentence" ? "card" : "page"}.`;

export const FILE_LIMITS = `Up to ${String(MOST_FILES)} files of ${String(MOST_MEGABYTES)} MB: pictures, videos or a PDF. Place and camera data are taken out of pictures.`;
export const AS_IT_WAS =
  "A video or PDF goes out as it is, and may hold where it was made, and by whom.";

export const REFUSALS: Record<Refused, string> = {
  empty: "is empty",
  large: `is larger than ${String(MOST_MEGABYTES)} MB`,
  type: "is not a PNG, JPEG, GIF, WebP, PDF, MP4, WebM or MOV file",
  damaged: "can’t be read",
};
export const TOO_MANY_FILES = `Only ${String(MOST_FILES)} files can go with a message, so not all were added.`;

export const NO_WORDS = "Write a few words first.";
export const tooLong = (over: number) =>
  `That is ${String(over)} characters too long: ${MOST_WORDS.toLocaleString("en")} fit.`;

/** `what` is the thing it is about, where that goes with it. */
export const whatIsSent = (what: string | undefined) =>
  `What is sent: your choice above, your words, your files${what === undefined ? "" : `, which ${what} it is about`} and the app’s version. Nothing about you, your answers, your progress or your recordings.`;
export const HOW_IT_GOES =
  "It goes through the BugDrop service to GitHub. Please leave out names, addresses and other personal data, in your files too. You need no account, so we can’t write back.";
/** Beside Send, the last thing read before it. Another app's repository may not be public. */
export const WHO_READS_IT =
  "Anybody can read your message and open its files on GitHub. They may stay in its history even if we delete them.";

export const THANKS = "Thank you. Your message has arrived.";
