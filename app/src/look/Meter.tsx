import type { ComponentChildren } from "preact";

export const shareOf = (part: number, all: number): number =>
  all === 0 ? 0 : Math.min(100, (100 * part) / all);

export interface MeterProps {
  value: number;
  max: number;
  /** Read out by a screen reader; without it the numbers stand beside the bar in words. */
  label?: string;
}

/** How much of something is done, as a bar; green once all of it is. */
export function Meter({ value, max, label }: MeterProps) {
  const spoken =
    label === undefined
      ? { "aria-hidden": true as const }
      : {
          role: "meter" as const,
          "aria-label": label,
          "aria-valuemin": 0,
          "aria-valuemax": max,
          "aria-valuenow": value,
        };
  return (
    <div class="track" {...spoken}>
      <div class="track-fill" style={{ width: `${String(shareOf(value, max))}%` }} />
    </div>
  );
}

const RADIUS = 54;
const ROUND = 2 * Math.PI * RADIUS;

/** How much is done, as a ring, with its number in the middle: the ring itself is not read out. */
export function Ring(props: { value: number; max: number; children: ComponentChildren }) {
  const drawn = (ROUND * shareOf(props.value, props.max)) / 100;
  return (
    <div class="ring">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r={RADIUS} />
        {drawn > 0 && (
          <circle
            class="ring-done"
            cx="64"
            cy="64"
            r={RADIUS}
            stroke-dasharray={`${drawn.toFixed(1)} ${ROUND.toFixed(1)}`}
          />
        )}
      </svg>
      <p>{props.children}</p>
    </div>
  );
}
