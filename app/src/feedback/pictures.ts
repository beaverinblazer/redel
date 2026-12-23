// Takes out of a picture what does not make the picture: where and when it was taken, with which
// camera, its small preview, comments, and whatever a phone hangs on behind it. The rest goes out
// byte for byte. Each function gives undefined for a file that is not whole.

type Bytes = Uint8Array<ArrayBuffer>;

const viewOf = (bytes: Bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** The text at a place, one character for a byte. */
export const textAt = (bytes: Bytes, at: number, length: number) =>
  String.fromCharCode(...bytes.subarray(at, at + length));

function joined(parts: readonly Bytes[]): Bytes {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

const UPRIGHT = 1;

/** Which way up a photo is shown, from the Exif part of a JPEG. */
function turnOf(segment: Bytes): number {
  const START = 10;
  const view = viewOf(segment);
  const isLittle = textAt(segment, START, 2) === "II";
  try {
    const directory = START + view.getUint32(START + 4, isLittle);
    const count = view.getUint16(directory, isLittle);
    for (let i = 0; i < count; i++) {
      const entry = directory + 2 + i * 12;
      if (view.getUint16(entry, isLittle) !== 0x0112) continue;
      const turn = view.getUint16(entry + 8, isLittle);
      return turn <= 8 ? turn : UPRIGHT;
    }
  } catch {
    // It ends too early to say, so it is shown as it is.
  }
  return UPRIGHT;
}

/** An Exif part that says only which way up the photo is; without it, many would lie on their side. */
const onlyTurn = (turn: number) =>
  Uint8Array.of(
    ...[0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0],
    ...[0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1],
    ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0],
  );

const isRestart = (marker: number) => marker >= 0xd0 && marker <= 0xd7;

/** A JPEG's first part as it is without the small preview it may end in: 18 bytes. */
function withoutPreview(jfif: Bytes): Bytes {
  const part = jfif.slice(0, 18);
  part.set([0, 16], 2);
  part.set([0, 0], 16);
  return part;
}

/** Of the parts for programs, those a picture's colours need. */
function isOfJpeg(marker: number, segment: Bytes): boolean {
  const isForPrograms = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
  if (!isForPrograms) return true;
  const name = textAt(segment, 4, 12);
  return (
    (marker === 0xe0 && name.startsWith("JFIF\0") && segment.length >= 18) ||
    (marker === 0xe2 && name.startsWith("ICC_PROFILE\0")) ||
    (marker === 0xee && name.startsWith("Adobe"))
  );
}

function ofJpeg(bytes: Bytes): Bytes | undefined {
  const END = Uint8Array.of(0xff, 0xd9);
  const view = viewOf(bytes);
  const parts = [bytes.subarray(0, 2)];
  let at = 2;
  for (;;) {
    if (bytes[at] !== 0xff) return undefined;
    // Any number of them may stand before a marker.
    while (bytes[at + 1] === 0xff) at++;
    const marker = view.getUint8(at + 1);
    // Whatever comes behind the end, such as a phone's short video, is left out.
    if (marker === 0xd9) return joined([...parts, END]);
    const end = at + 2 + view.getUint16(at + 2);
    if (end > bytes.length) return undefined;
    const segment = bytes.subarray(at, end);
    if (marker === 0xe1 && textAt(segment, 4, 6) === "Exif\0\0") {
      const turn = turnOf(segment);
      if (turn > UPRIGHT) parts.push(onlyTurn(turn));
    } else if (isOfJpeg(marker, segment)) {
      parts.push(marker === 0xe0 ? withoutPreview(segment) : segment);
    }
    at = end;
    if (marker !== 0xda) continue;
    // After the head of a scan comes the picture itself, up to the next marker.
    while (at < bytes.length) {
      const next = bytes[at + 1] ?? 0;
      if (bytes[at] === 0xff && next !== 0 && next !== 0xff && !isRestart(next)) break;
      at++;
    }
    parts.push(bytes.subarray(end, at));
    // Cut short, it still shows down to there.
    if (at >= bytes.length) return joined([...parts, END]);
  }
}

const PNG_PARTS = new Set(
  "IHDR PLTE IDAT IEND tRNS gAMA cHRM sRGB iCCP cICP sBIT bKGD pHYs acTL fcTL fdAT".split(" "),
);

function ofPng(bytes: Bytes): Bytes | undefined {
  const view = viewOf(bytes);
  const parts = [bytes.subarray(0, 8)];
  let at = 8;
  for (;;) {
    const end = at + 12 + view.getUint32(at);
    if (end > bytes.length) return undefined;
    const name = textAt(bytes, at + 4, 4);
    if (PNG_PARTS.has(name)) parts.push(bytes.subarray(at, end));
    if (name === "IEND") return joined(parts);
    at = end;
  }
}

const WEBP_PARTS = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

function ofWebp(bytes: Bytes): Bytes | undefined {
  const view = viewOf(bytes);
  const whole = 8 + view.getUint32(4, true);
  if (whole > bytes.length) return undefined;
  const parts = [bytes.slice(0, 12)];
  let at = 12;
  while (at + 8 <= whole) {
    const size = view.getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    if (at + 8 + size > whole) return undefined;
    const name = textAt(bytes, at, 4);
    if (WEBP_PARTS.has(name)) {
      const part = bytes.slice(at, end);
      // It no longer says that Exif and XMP follow.
      if (name === "VP8X") part[8] = (part[8] ?? 0) & ~0x0c;
      parts.push(part);
    }
    at = end;
  }
  const all = joined(parts);
  viewOf(all).setUint32(4, all.length - 8, true);
  return all;
}

/** How often an animation plays; every other note from a program is left out. */
const GIF_LOOPS = new Set(["NETSCAPE2.0", "ANIMEXTS1.0"]);

function ofGif(bytes: Bytes): Bytes | undefined {
  const view = viewOf(bytes);
  const coloursIn = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0);
  /** Behind a run of blocks, each with its length before it; the last has none. */
  const behindBlocks = (from: number) => {
    let at = from;
    while (view.getUint8(at) > 0) at += 1 + view.getUint8(at);
    return at + 1;
  };
  let at = 13 + coloursIn(view.getUint8(10));
  const parts = [bytes.subarray(0, at)];
  for (;;) {
    const opens = view.getUint8(at);
    if (opens === 0x3b) return joined([...parts, bytes.subarray(at, at + 1)]);
    if (opens === 0x2c) {
      const end = behindBlocks(at + 11 + coloursIn(view.getUint8(at + 9)));
      parts.push(bytes.subarray(at, end));
      at = end;
    } else if (opens === 0x21) {
      const label = view.getUint8(at + 1);
      const end = behindBlocks(at + 2);
      const isOfPicture =
        label === 0xf9 || (label === 0xff && GIF_LOOPS.has(textAt(bytes, at + 3, 11)));
      if (isOfPicture) parts.push(bytes.subarray(at, end));
      at = end;
    } else return undefined;
  }
}

const CLEANERS = {
  "image/jpeg": ofJpeg,
  "image/png": ofPng,
  "image/webp": ofWebp,
  "image/gif": ofGif,
} as const;
export type PictureType = keyof typeof CLEANERS;

export const isPicture = (type: string): type is PictureType => Object.hasOwn(CLEANERS, type);

/** The picture alone; undefined for a file that is not whole. */
export function onlyPicture(type: PictureType, bytes: Bytes): Bytes | undefined {
  try {
    return CLEANERS[type](bytes);
  } catch {
    // Read past its end.
    return undefined;
  }
}
