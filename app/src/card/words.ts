import type { Sentence } from "../content/schema.ts";

/** A piece of the sentence as written: a word (by its index in `words`) or what lies between. */
export type Piece = { kind: "gap"; text: string } | { kind: "word"; index: number };

/** Cuts the sentence into its words and the spaces and punctuation between them, in order. */
export function splitSentence(et: string, words: Sentence["words"]): Piece[] {
  const pieces: Piece[] = [];
  let from = 0;
  for (const [index, word] of words.entries()) {
    const found = et.indexOf(word.text, from);
    if (found < 0) {
      // Not in the sentence (the content check refuses this): show the rest plainly.
      return [
        ...pieces,
        ...words
          .slice(index)
          .flatMap((w, k): Piece[] => [
            ...(k > 0 ? [{ kind: "gap", text: " " } as const] : []),
            { kind: "word", index: index + k },
          ]),
      ];
    }
    if (found > from) pieces.push({ kind: "gap", text: et.slice(from, found) });
    pieces.push({ kind: "word", index });
    from = found + word.text.length;
  }
  if (from < et.length) pieces.push({ kind: "gap", text: et.slice(from) });
  return pieces;
}

/** A word with the punctuation that touches it (`"` + `kohvi` + `.`), or the space between. */
export type Token =
  { kind: "gap"; text: string } | { kind: "word"; index: number; before: string; after: string };

/** Joins each word to its punctuation, so no line starts with a comma or ends with an opening quote. */
export function wordsWithPunctuation(pieces: readonly Piece[]): Token[] {
  const tokens: Token[] = [];
  let before = "";
  for (const [at, piece] of pieces.entries()) {
    if (piece.kind === "word") {
      tokens.push({ kind: "word", index: piece.index, before, after: "" });
      before = "";
      continue;
    }
    const last = tokens.at(-1);
    const after = last?.kind === "word" ? (/^\S*/.exec(piece.text)?.[0] ?? "") : "";
    if (last?.kind === "word") last.after = after;
    const rest = piece.text.slice(after.length);
    before = pieces[at + 1]?.kind === "word" ? (/\S*$/.exec(rest)?.[0] ?? "") : "";
    const gap = rest.slice(0, rest.length - before.length);
    if (gap !== "") tokens.push({ kind: "gap", text: gap });
  }
  return tokens;
}
