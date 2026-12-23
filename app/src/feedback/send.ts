// Sends a message to BugDrop, which makes a GitHub issue of it. Whoever takes another service
// changes this file and the address in setting.ts; the form knows only `Send`.
import { z } from "zod";
import { type Kind, type Message, asTyped, headlineOf, lineOn } from "./message.ts";
import type { Service } from "./setting.ts";

export type Failure =
  | "offline"
  | "unreachable"
  /** It may have arrived, and may not. */
  | "unclear"
  | "tooMany"
  | "files"
  | "refused"
  | "broken";
export type Send = (message: Message) => Promise<"sent" | Failure>;

/** BugDrop's names. It makes the labels of them: bug, enhancement and question. */
const CATEGORIES = {
  problem: "bug",
  idea: "feature",
  question: "question",
} as const satisfies Record<Kind, string>;

const Arrived = z.object({ success: z.literal(true) });
const AboutFiles = z.object({
  code: z.enum([
    "INVALID_ATTACHMENT",
    "TOO_MANY_ATTACHMENTS",
    "UNSUPPORTED_ATTACHMENT_TYPE",
    "ATTACHMENT_TOO_LARGE",
  ]),
});

/** A file as text, which is how the service takes it. */
const asDataUrl = (content: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(z.string().parse(reader.result));
    };
    reader.onerror = () => {
      reject(new Error("the file could not be read"));
    };
    reader.readAsDataURL(content);
  });

/** Exactly what goes out. */
async function bodyOf(message: Message, service: Service, version: string): Promise<string> {
  const { kind, words, files, about } = message;
  return JSON.stringify({
    repo: service.repository,
    title: `${service.app}: ${headlineOf(words)}`,
    description: `${asTyped(words.trim())}\n\n**About:** ${asTyped(lineOn(about))}`,
    category: CATEGORIES[kind],
    attachments: await Promise.all(
      files.map(async ({ content, ending }, i) => ({
        name: `file-${String(i + 1)}.${ending}`,
        type: content.type,
        size: content.size,
        dataUrl: await asDataUrl(content),
      })),
    ),
    metadata: {
      appVersion: version,
      // It makes no issue without a size, and prints the other two as they come: so they are here,
      // and say nothing of the learner's browser, screen or clock.
      viewport: { width: 0, height: 0 },
      url: service.site,
      timestamp: "not sent",
    },
  });
}

/** How long to wait: half a minute, and what a slow phone takes to send it, at 100 KB a second. */
const waitFor = (characters: number) => 30_000 + Math.ceil(characters / 100);

async function outcomeOf(response: Response): Promise<"sent" | Failure> {
  const reply: unknown = await response.json().catch((error: unknown) => {
    // The time was up while the answer was coming.
    if (!(error instanceof SyntaxError)) throw error;
  });
  if (response.ok) return Arrived.safeParse(reply).success ? "sent" : "unclear";
  if (response.status === 429) return "tooMany";
  if (response.status === 413 || AboutFiles.safeParse(reply).success) return "files";
  return response.status < 500 ? "refused" : "broken";
}

/** What sends messages to a service. Nothing is asked of the service before. */
export const sendTo =
  (service: Service, version: () => string, wait = waitFor): Send =>
  async (message) => {
    let time: AbortSignal | undefined;
    // Asked before: a connection lost on the way says nothing about whether the message arrived.
    const wasOffline = !navigator.onLine;
    try {
      const body = await bodyOf(message, service, version());
      time = AbortSignal.timeout(wait(body.length));
      const response = await fetch(service.address, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: time,
        // No cookie, no page address, no copy: only the message.
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
      });
      return await outcomeOf(response);
    } catch {
      if (time?.aborted) return "unclear";
      return wasOffline ? "offline" : "unreachable";
    }
  };
