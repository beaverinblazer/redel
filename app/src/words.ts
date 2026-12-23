/** "1 card", "2 cards": a count with its word. */
export const counted = (count: number, word: string): string =>
  `${String(count)} ${count === 1 ? word : `${word}s`}`;

/** Seconds as whole minutes. */
export const wholeMinutes = (seconds: number): number => Math.round(seconds / 60);
