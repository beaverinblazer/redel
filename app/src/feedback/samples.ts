// Made-up files for tests: the smallest that count as what they are.

/** One byte a character; a plain loop, since some are 5 MB. */
function bytes(text: string) {
  const all = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) all[i] = text.charCodeAt(i);
  return all;
}

/** A photo with a comment in it, which must not go out. */
export const PHOTO = "\xff\xd8\xff\xfe\0\x09Tallinn\xff\xda\0\x02picture\xff\xd9";
export const PHOTO_CLEANED = "\xff\xd8\xff\xda\0\x02picture\xff\xd9";
export const PDF = "%PDF-1.7 by somebody";

/** `type` is what the browser says of it, by its name. */
export const fileOf = (name: string, content: string, type = "") =>
  new File([bytes(content)], name, { type });
