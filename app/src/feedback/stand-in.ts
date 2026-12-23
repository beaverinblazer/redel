// A local stand-in for the service, for tests and the dev server: it takes and refuses what
// BugDrop does, as its public code did on 23 December 2026, and makes nothing of it. Not in the build.
import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

const MOST_BYTES = 5 * 1024 * 1024;
const TYPES = /^(image\/(png|jpeg|gif|webp)|application\/pdf|video\/(mp4|webm|quicktime))$/;
const DATA = /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/;

const Attachment = z.strictObject({
  name: z.string().regex(/^\P{Cc}*\S\P{Cc}*$/u),
  type: z.string(),
  size: z.number(),
  dataUrl: z.string().regex(DATA),
});
/** Strict, so that a test sees whatever else goes out. */
const Received = z.strictObject({
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  title: z.string().min(1).max(256),
  description: z.string().max(65_536),
  category: z.enum(["bug", "feature", "question"]),
  attachments: z.array(Attachment),
  metadata: z.strictObject({
    // One to 128 characters that can be printed.
    appVersion: z.string().regex(/^[^\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]{1,128}$/u),
    // It reads both without looking whether they are there.
    viewport: z.strictObject({ width: z.number(), height: z.number() }),
    url: z.string(),
    timestamp: z.string(),
  }),
});
export type Received = z.infer<typeof Received>;

interface Reply {
  status: number;
  /** Text is sent as it is, for an answer that is no JSON. */
  body: object | string;
}

/** Answers that don't depend on the message, by a name for the address: "/?reply=tooMany". */
export const REPLIES = {
  tooMany: {
    status: 429,
    body: { error: "Too many requests. Please try again later.", retryAfter: 900 },
  },
  notInstalled: {
    status: 403,
    body: { error: "GitHub App not installed on this repository", code: "APP_NOT_INSTALLED" },
  },
  noIssue: { status: 500, body: { error: "Failed", code: "ISSUE_CREATION_FAILED" } },
  crashed: { status: 503, body: "<html>Error 1102</html>" },
  tooLarge: { status: 413, body: "Payload Too Large" },
  strange: { status: 200, body: "<html>Welcome to this hotel’s network</html>" },
} as const satisfies Record<string, Reply>;

const refuse = (code: string): Reply => ({ status: 400, body: { error: "No.", code } });

/** What the service answers to a message. */
export function replyTo(body: unknown): Reply {
  const { success, data } = Received.safeParse(body);
  if (!success) return refuse("MISSING_REQUIRED_FIELDS");
  const { attachments } = data;
  if (attachments.length > 5) return refuse("TOO_MANY_ATTACHMENTS");
  for (const { type, size, dataUrl } of attachments) {
    if (!TYPES.test(type)) return refuse("UNSUPPORTED_ATTACHMENT_TYPE");
    const [, named, base64 = ""] = DATA.exec(dataUrl) ?? [];
    if (named !== type) return refuse("INVALID_ATTACHMENT");
    if (Math.max(size, Buffer.from(base64, "base64").length) > MOST_BYTES) {
      return refuse("ATTACHMENT_TOO_LARGE");
    }
  }
  const issueUrl = `https://github.com/${data.repo}/issues/7`;
  return { status: 200, body: { success: true, issueNumber: 7, issueUrl, isPublic: false } };
}

/** Takes requests as the service does, and keeps the messages in `received`. */
export function standIn() {
  const received: unknown[] = [];
  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    const reply = new URL(request.url ?? "/", "http://stand-in").searchParams.get("reply");
    const parts: Buffer[] = [];
    for await (const part of request) parts.push(part as Buffer);
    const text = Buffer.concat(parts).toString();
    if (reply === "none") return;
    if (reply === "gone") {
      request.socket.destroy();
      return;
    }
    const message: unknown = JSON.parse(text);
    received.push(message);
    const isNamed = (name: string | null): name is keyof typeof REPLIES =>
      name !== null && Object.hasOwn(REPLIES, name);
    const { status, body }: Reply = isNamed(reply) ? REPLIES[reply] : replyTo(message);
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(typeof body === "string" ? body : JSON.stringify(body));
  };
  return { received, answer };
}
