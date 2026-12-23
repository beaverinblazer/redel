// The files that go with a message: which may, and what is taken out of them before they do.
import type { Sendable } from "./message.ts";
import { isPicture, onlyPicture, textAt } from "./pictures.ts";

export const MOST_FILES = 5;
export const MOST_MEGABYTES = 5;
const MOST_BYTES = MOST_MEGABYTES * 1024 * 1024;

/** What the service takes, and what the name of each ends in. */
const ENDINGS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
} as const;
type FileType = keyof typeof ENDINGS;

/** For the browser's file chooser. An iPhone that reads this hands over its HEIC photos as JPEG. */
export const ACCEPTED = Object.keys(ENDINGS).join(",");

/** What a file is by its first bytes: its name and what the browser says of it may be wrong. */
function typeOf(bytes: Uint8Array<ArrayBuffer>): FileType | undefined {
  const head = textAt(bytes, 0, 64);
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (head.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (/^GIF8[79]a/.test(head)) return "image/gif";
  if (/^RIFF[^]{4}WEBP/.test(head)) return "image/webp";
  if (head.startsWith("%PDF-")) return "application/pdf";
  if (head.startsWith("\x1a\x45\xdf\xa3") && head.includes("webm")) return "video/webm";
  // Both are made of boxes with names; the first names the family. Photos in HEIC and AVIF are too.
  if (/^[^]{4}(ftypqt|moov|mdat|wide|free|skip)/.test(head)) return "video/quicktime";
  if (/^[^]{4}ftyp(iso|mp4|avc|M4V|MSNV|dash)/.test(head)) return "video/mp4";
  return undefined;
}

export type Refused = "empty" | "large" | "type" | "damaged";

export type Checked =
  /** `isAsItWas` says that the file may still hold who made it and where. */
  { sendable: Sendable; isAsItWas: boolean } | { refused: Refused };

/** Reads a file and makes it ready to go out, or says why it can't. */
export async function check(file: File): Promise<Checked> {
  if (file.size === 0) return { refused: "empty" };
  if (file.size > MOST_BYTES) return { refused: "large" };
  const bytes = await file.arrayBuffer().then(
    (buffer) => new Uint8Array(buffer),
    () => undefined,
  );
  // Moved or changed since it was chosen, or in a cloud that can't be reached.
  if (!bytes) return { refused: "damaged" };
  const type = typeOf(bytes);
  if (!type) return { refused: "type" };
  const content = isPicture(type) ? onlyPicture(type, bytes) : bytes;
  if (!content) return { refused: "damaged" };
  return {
    sendable: { content: new Blob([content], { type }), ending: ENDINGS[type] },
    isAsItWas: !isPicture(type),
  };
}
