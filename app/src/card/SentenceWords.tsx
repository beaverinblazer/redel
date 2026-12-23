import type { Sentence } from "../content/schema.ts";
import { splitSentence, wordsWithPunctuation } from "./words.ts";

export interface SentenceWordsProps {
  sentence: Sentence;
  /** The word whose parts are open, by index. */
  open: number | undefined;
  /** Told the word to open, or undefined when the open one is tapped again. */
  onOpen: (index: number | undefined) => void;
  /** Words to mark as new, by index. */
  marked?: ReadonlySet<number> | undefined;
}

/** A sentence with every word a button, each on one line with the punctuation that touches it. */
export function SentenceWords({ sentence, open, onOpen, marked }: SentenceWordsProps) {
  return (
    <>
      {wordsWithPunctuation(splitSentence(sentence.et, sentence.words)).map((token, at) => {
        if (token.kind === "gap") return token.text;
        const { index, before, after } = token;
        const text = sentence.words[index]?.text ?? "";
        const isNew = marked?.has(index) === true;
        return (
          <span key={at} class="word-whole">
            {before}
            <button
              type="button"
              class={isNew ? "word word--new" : "word"}
              aria-label={isNew ? `${text}, new` : undefined}
              aria-expanded={open === index}
              onClick={() => {
                onOpen(open === index ? undefined : index);
              }}
            >
              {text}
            </button>
            {after}
          </span>
        );
      })}
    </>
  );
}
