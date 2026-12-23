import { describe, expect, it } from "vitest";
import { recordAnswer, recordTime } from "../progress/record";
import { emptyProgress } from "../progress/schema";
import type { Card } from "../srs/today";
import { daySoFar, lastDays } from "./day";

const now = new Date(2027, 2, 10, 9, 0);
const today = "2027-03-10";
const cards = (due: number, fresh: number): Card[] =>
  Array.from({ length: due + fresh }, (_, i) => ({
    sentenceId: `u01-l01-s${String(i)}`,
    mode: "read",
    isNew: i >= due,
    stopsAtListen: false,
  }));

describe("the day so far", () => {
  it("counts the cards left by part, and their minutes add up to the whole", () => {
    for (const [due, fresh] of [
      [14, 10],
      [1, 30],
      [100, 1],
      [3, 3],
      [0, 10],
      [9, 0],
    ] as const) {
      const day = daySoFar(emptyProgress(), today, cards(due, fresh));
      expect([day.reviews.left, day.fresh.left, day.left]).toEqual([due, fresh, due + fresh]);
      expect(day.reviews.minutes + day.fresh.minutes).toBe(day.minutes);
      if (due > 0) expect(day.reviews.minutes).toBeGreaterThan(0);
      if (fresh > 0) expect(day.fresh.minutes).toBeGreaterThan(0);
    }
  });

  it("counts what was done today on every device, and nothing of yesterday", () => {
    let p = recordAnswer(emptyProgress(), "u01-l01-s01", "good", now, "phone");
    p = recordAnswer(p, "u01-l01-s02", "good", now, "desk");
    p = recordTime(p, "desk", now, 90);
    p = recordAnswer(p, "u01-l01-s03", "good", new Date(2027, 2, 9, 9, 0), "desk");
    const day = daySoFar(p, today, []);
    expect([day.done, day.fresh.done, day.seconds, day.left, day.minutes]).toEqual([
      2, 2, 90, 0, 0,
    ]);
  });
});

describe("the last days", () => {
  it("are five before today, today and tomorrow, each studied, missed or still ahead", () => {
    const p = recordAnswer(emptyProgress(), "u01-l01-s01", "good", new Date(2027, 2, 9), "d");
    const states = (progress: typeof p) => lastDays(progress, today).map((d) => d.state);
    expect(lastDays(p, today).map((d) => d.day.slice(-2))).toEqual([
      "05",
      "06",
      "07",
      "08",
      "09",
      "10",
      "11",
    ]);
    expect(states(p)).toEqual([
      ...["missed", "missed", "missed", "missed"],
      ...["studied", "ahead", "ahead"],
    ]);
    expect(states(recordAnswer(p, "u01-l01-s02", "good", now, "d"))[5]).toBe("studied");
  });
});
