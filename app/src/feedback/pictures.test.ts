// @vitest-environment node
import { describe, expect, it } from "vitest";
import { type PictureType, onlyPicture } from "./pictures.ts";

const ascii = (text: string) => Array.from(text, (letter) => letter.charCodeAt(0));
const be16 = (n: number) => [(n >> 8) & 255, n & 255];
const be32 = (n: number) => [...be16(n >>> 16), ...be16(n & 0xffff)];
const le32 = (n: number) => be32(n).reverse();
const SECRET = "Tallinn 59.43N Canon";

const clean = (type: PictureType, bytes: number[]) => {
  const cleaned = onlyPicture(type, Uint8Array.from(bytes));
  return cleaned && [...cleaned];
};
const textOf = (bytes: number[] | undefined) => String.fromCharCode(...(bytes ?? []));

const segment = (marker: number, body: number[]) => [
  0xff,
  marker,
  ...be16(body.length + 2),
  ...body,
];
/** An Exif part that says which way up, in either order of bytes, and where. */
const exif = (turn: number, isLittle: boolean) => {
  const order = (bytes: number[]) => (isLittle ? bytes.toReversed() : bytes);
  const [two, four] = [(n: number) => order(be16(n)), (n: number) => order(be32(n))];
  const camera = [...two(0x010f), ...two(2), ...four(SECRET.length), ...four(38)];
  const way = [...two(0x0112), ...two(3), ...four(1), ...two(turn), 0, 0];
  return segment(0xe1, [
    ...[...ascii("Exif"), 0, 0, ...ascii(isLittle ? "II" : "MM"), ...two(42), ...four(8)],
    ...[...two(2), ...camera, ...way, ...four(0), ...ascii(SECRET)],
  ]);
};
const START = [0xff, 0xd8];
const END = [0xff, 0xd9];
const JFIF = segment(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const COLOURS = segment(0xe2, [...ascii("ICC_PROFILE"), 0, 1, 1, 9, 9]);
const ADOBE = segment(0xee, [...ascii("Adobe"), 0, 100, 0, 0, 0, 0, 1]);
const TABLE = segment(0xdb, [0, 1, 2, 3]);
// A stuffed byte, a restart marker and fill bytes are part of the picture.
const SCAN = [...segment(0xda, [1, 1, 0, 0, 63, 0]), 5, 0xff, 0, 6, 0xff, 0xd0, 7];
const SCAN_2 = [...segment(0xda, [1, 2, 0, 0, 63, 0]), 8, 8];

describe("a JPEG", () => {
  it("keeps its picture and its colours byte for byte, and nothing else", () => {
    const photo = [
      ...[
        ...START,
        ...JFIF,
        ...exif(1, false),
        ...segment(0xe1, ascii(`http://ns.adobe.com ${SECRET}`)),
      ],
      ...[...COLOURS, ...segment(0xe2, [...ascii("MPF"), 0, ...ascii(SECRET)]), ...ADOBE],
      ...[...segment(0xed, ascii(SECRET)), ...segment(0xfe, ascii(SECRET)), ...TABLE],
      ...[...SCAN, ...segment(0xfe, ascii(SECRET)), ...SCAN_2, ...END],
      // A second picture or a short video, as phones add behind the end.
      ...[...START, ...exif(1, false), ...ascii(SECRET), ...END],
    ];
    expect(clean("image/jpeg", photo)).toEqual([
      ...[...START, ...JFIF, ...COLOURS, ...ADOBE, ...TABLE, ...SCAN, ...SCAN_2, ...END],
    ]);
  });

  it.each([true, false])("stays the right way up (little end first: %s)", (isLittle) => {
    const cleaned = clean("image/jpeg", [
      ...START,
      ...exif(6, isLittle),
      ...TABLE,
      ...SCAN,
      ...END,
    ]);
    expect(textOf(cleaned)).not.toContain(SECRET);
    // Its Exif part holds this one thing: tag 0x0112, one number, 6.
    const only = [...ascii("Exif"), 0, 0, ...ascii("MM"), 0, 42, ...be32(8), 0, 1];
    const turn = [...be16(0x0112), 0, 3, ...be32(1), 0, 6, 0, 0, ...be32(0)];
    expect(cleaned).toEqual([
      ...[...START, ...segment(0xe1, [...only, ...turn]), ...TABLE, ...SCAN, ...END],
    ]);
  });

  it("loses the small preview that its first part may hold", () => {
    const preview = segment(0xe0, [...JFIF.slice(4, 16), 2, 1, ...ascii("abcdef")]);
    expect(clean("image/jpeg", [...START, ...preview, ...SCAN, ...END])).toEqual([
      ...[...START, ...JFIF, ...SCAN, ...END],
    ]);
  });

  it("that was cut short in its picture goes out as far as it goes", () => {
    expect(clean("image/jpeg", [...START, ...TABLE, ...SCAN])).toEqual([
      ...[...START, ...TABLE, ...SCAN, ...END],
    ]);
  });

  it("with a broken Exif part loses that part, and is upright", () => {
    const broken = segment(0xe1, [...ascii("Exif"), 0, 0, ...ascii("MM"), 0, 42, ...be32(9999)]);
    expect(clean("image/jpeg", [...START, ...broken, ...SCAN, ...END])).toEqual([
      ...[...START, ...SCAN, ...END],
    ]);
  });
});

const PNG = [0x89, ...ascii("PNG\r\n"), 0x1a, 0x0a];
const chunk = (name: string, body: number[]) => [
  ...[...be32(body.length), ...ascii(name), ...body, 1, 2, 3, 4],
];

it("a PNG keeps its picture, colours and animation, and nothing else", () => {
  const kept = [
    ...[...PNG, ...chunk("IHDR", [1, 2]), ...chunk("iCCP", [3]), ...chunk("acTL", [4])],
    ...[...chunk("PLTE", [5]), ...chunk("tRNS", [6]), ...chunk("IDAT", [7, 8])],
  ];
  const notes = ["tEXt", "zTXt", "iTXt", "eXIf", "tIME", "prVt"].flatMap((name) =>
    chunk(name, ascii(SECRET)),
  );
  const picture = [...kept, ...notes, ...chunk("IEND", []), ...ascii(SECRET)];
  expect(clean("image/png", picture)).toEqual([...kept, ...chunk("IEND", [])]);
});

const riff = (body: number[]) => [
  ...[...ascii("RIFF"), ...le32(body.length + 4), ...ascii("WEBP"), ...body],
];
const part = (name: string, body: number[]) => [
  ...[...ascii(name), ...le32(body.length), ...body, ...(body.length % 2 ? [0] : [])],
];

it("a WebP keeps its picture, colours and animation, and no longer says that it has more", () => {
  const size = [0, 0, 0, 9, 0, 0, 9, 0, 0];
  const kept = [...part("ICCP", [1, 2, 3]), ...part("ANIM", [4]), ...part("VP8 ", [5, 6])];
  const more = [...part("EXIF", ascii(SECRET)), ...part("XMP ", ascii(SECRET))];
  // Colours, transparency, Exif, XMP and animation; then without Exif and XMP.
  const picture = riff([...part("VP8X", [0b111110, ...size]), ...kept, ...more]);
  expect(clean("image/webp", [...picture, ...ascii(SECRET)])).toEqual(
    riff([...part("VP8X", [0b110010, ...size]), ...kept]),
  );
});

it("a GIF keeps its frames and how often it plays, and no comment or note", () => {
  const colours = [1, 1, 1, 2, 2, 2];
  const head = [...ascii("GIF89a"), 1, 0, 1, 0, 0x80, 0, 0, ...colours];
  const blocks = (body: number[]) => [body.length, ...body, 0];
  const extension = (label: number, name: string, body: number[]) => [
    ...[0x21, label, ...(name ? [name.length, ...ascii(name)] : []), ...blocks(body)],
  ];
  const frame = [
    ...[...extension(0xf9, "", [0, 1, 0, 0]), 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0x80, ...colours],
    ...[2, ...blocks([0x4c, 1])],
  ];
  const loop = extension(0xff, "NETSCAPE2.0", [1, 0, 0]);
  const notes = [
    ...extension(0xfe, "", ascii(SECRET)),
    ...extension(0xff, "XMP DataXMP", ascii(SECRET)),
  ];
  const picture = [...head, ...loop, ...notes, ...frame, ...notes, ...frame, 0x3b];
  expect(clean("image/gif", [...picture, ...ascii(SECRET)])).toEqual([
    ...[...head, ...loop, ...frame, ...frame, 0x3b],
  ]);
});

it("a picture that breaks off is refused, not sent with what was not looked at", () => {
  expect(clean("image/jpeg", [...START, 0xff, 0xe1, 1])).toBeUndefined();
  expect(clean("image/jpeg", [...START, ...exif(1, true).slice(0, -5)])).toBeUndefined();
  expect(clean("image/jpeg", [...START, ...ascii(SECRET)])).toBeUndefined();
  expect(clean("image/png", [...PNG, ...chunk("IHDR", [1])])).toBeUndefined();
  expect(clean("image/webp", riff(part("VP8 ", [1, 2])).slice(0, -1))).toBeUndefined();
  expect(clean("image/gif", [...ascii("GIF89a"), 1, 0, 1, 0, 0, 0, 0, 0x2c])).toBeUndefined();
});
