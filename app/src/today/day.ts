import { dayTotals, studyDays } from "../progress/record";
import type { Progress } from "../progress/schema";
import { studied } from "../progress/streak";
import { addDays, type LocalDate } from "../srs/days";
import { estimateMinutes, secondsPerCard } from "../srs/load";
import type { Card } from "../srs/today";

/** One part of the day: its cards answered and left, and about how long those left take. */
export interface DayPart {
  done: number;
  left: number;
  minutes: number;
}

/** How far today is: what was answered on any device, and the cards still to come. */
export interface DaySoFar extends DayPart {
  /** Study time so far. */
  seconds: number;
  reviews: DayPart;
  fresh: DayPart;
}

export function daySoFar(progress: Progress, today: LocalDate, cards: readonly Card[]): DaySoFar {
  const totals = dayTotals(progress, today);
  const perCard = secondsPerCard(studyDays(progress));
  const minutes = estimateMinutes(cards.length, perCard);
  const fresh = cards.filter((c) => c.isNew).length;
  const due = cards.length - fresh;
  // Each part is rounded, so the new ones take what is left: from 2 minutes the parts add up to the whole.
  const forReviews =
    fresh === 0 ? minutes : Math.min(estimateMinutes(due, perCard), Math.max(1, minutes - 1));
  const forFresh = fresh === 0 ? 0 : Math.max(1, minutes - forReviews);
  return {
    done: totals.reviews + totals.new,
    left: cards.length,
    minutes,
    seconds: totals.seconds,
    reviews: { done: totals.reviews, left: due, minutes: forReviews },
    fresh: { done: totals.new, left: fresh, minutes: forFresh },
  };
}

/** A day of the row on Learn: studied, not studied, or still to come. */
export interface WeekDay {
  day: LocalDate;
  state: "studied" | "missed" | "ahead";
}

/** Days shown before today, and after it. */
const BEFORE = 5;
const AFTER = 1;

export function lastDays(progress: Progress, today: LocalDate): WeekDay[] {
  return Array.from({ length: BEFORE + 1 + AFTER }, (_, i) => {
    const day = addDays(today, i - BEFORE);
    const state = studied(progress, day) ? "studied" : day < today ? "missed" : "ahead";
    return { day, state };
  });
}
