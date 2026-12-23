import { Icon } from "../look/Icon";
import type { Progress } from "../progress/schema";
import { streak } from "../progress/streak";
import type { LocalDate } from "../srs/days";
import { counted } from "../words";
import { lastDays } from "./day";

const shortName = (day: LocalDate) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

/** The days in a row, and the last days as circles. */
export function Week({ progress, today }: { progress: Progress; today: LocalDate }) {
  return (
    <section class="part-of-screen">
      <div class="line">
        <h2>{counted(streak(progress, today), "day")} in a row</h2>
        {/* What the streak's rule asks for, no less and no more. */}
        <p class="aside">One card a day keeps it going</p>
      </div>
      <ol class="week" aria-label="The last days">
        {lastDays(progress, today).map(({ day, state }) => (
          <li
            key={day}
            class={`day day--${state}${day === today ? " day--today" : ""}`}
            // Only the days studied, and today, are read out.
            aria-hidden={state !== "studied" && day !== today ? true : undefined}
          >
            <span class="day-mark">{state === "studied" && <Icon name="check" size={18} />}</span>
            {day === today ? "Today" : shortName(day)}
            {state === "studied" && <span class="unseen">, studied</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
