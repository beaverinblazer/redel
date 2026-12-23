import type { Curriculum } from "../content/load";
import { Icon } from "../look/Icon";
import { Meter, Ring } from "../look/Meter";
import { PageHead } from "../look/PageHead";
import { Row, Rows } from "../look/Rows";
import type { Progress } from "../progress/schema";
import { localDate, type LocalDate } from "../srs/days";
import type { Clock } from "../useProgress";
import { BACKUP_HASH, unitHash } from "../screens";
import { progressStats, type Finish, type ProgressStats, type UnitProgress } from "./stats";
import "./progress-view.css";

export interface ProgressScreenProps {
  progress: Progress;
  curriculum: Curriculum;
  clock: Clock;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const longDate = (date: LocalDate) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function finishLine({ unit, newPerDay, remaining, date }: Finish): string {
  if (remaining === 0) return "You have started every sentence.";
  if (date === undefined) return "At 0 new a day there is no finish date.";
  return `At ${String(newPerDay)} a day you reach the end of unit ${String(unit)} around ${longDate(date)}.`;
}

const weekLabel = (stats: ProgressStats, index: number) =>
  index === 0 ? "Last 7 days" : `${String(index)} ${plural(index, "week", "weeks")} earlier`;

/** How far the learner is: the unit now, the figures, every unit, the weeks, what was flagged. */
export function ProgressScreen({ progress, curriculum, clock }: ProgressScreenProps) {
  const stats = progressStats(progress, curriculum, localDate(clock()));
  return (
    <div class="wide parts-of-screen">
      <PageHead title="Progress" />
      <div class="standing">
        <LearnedRing stats={stats} />
        <ul class="figures" aria-label="Totals">
          <li>
            <strong>{stats.words.met}</strong> {plural(stats.words.met, "word", "words")} met
          </li>
          <li>
            <strong>{stats.words.known}</strong> {plural(stats.words.known, "word", "words")} known
          </li>
          <li>
            <strong>{stats.streak}</strong> {plural(stats.streak, "day", "days")} in a row
          </li>
          <li>
            <strong>{stats.patterns.met}</strong> of {stats.patterns.total} patterns met
          </li>
        </ul>
      </div>
      {stats.finish && (
        <div>
          {stats.current && (
            <p class="now">
              Now: Unit {stats.current.unit}, ladder {stats.current.ladder} of{" "}
              {stats.current.ladders}
            </p>
          )}
          <p class="finish">{finishLine(stats.finish)}</p>
        </div>
      )}
      <div class="columns">
        <div class="column">
          <Units stats={stats} />
        </div>
        <div class="column">
          <Rows>
            <Row
              icon="save"
              title="Keep a copy"
              about="Your progress is only on this device"
              href={BACKUP_HASH}
            />
          </Rows>
          <Weeks stats={stats} />
          <Flagged stats={stats} />
        </div>
      </div>
    </div>
  );
}

/** Sentences learned in the unit the learner is in; in the whole course once all are started. */
function LearnedRing({ stats }: { stats: ProgressStats }) {
  const unit = stats.units.find((u) => u.unit === stats.current?.unit);
  const sum = (of: (u: UnitProgress) => number) => stats.units.reduce((n, u) => n + of(u), 0);
  const learned = unit ? unit.learned : sum((u) => u.learned);
  const total = unit ? unit.total : sum((u) => u.total);
  return (
    <Ring value={learned} max={total}>
      <strong>{learned}</strong>
      <span>of {total} learned</span>
      <span>{unit ? `in unit ${String(unit.unit)}` : "in the course"}</span>
    </Ring>
  );
}

function Units({ stats }: { stats: ProgressStats }) {
  return (
    <section class="part-of-screen" aria-labelledby="units-h">
      <div class="line">
        <h2 id="units-h">Units</h2>
        <p class="aside">Sentences learned</p>
      </div>
      {stats.units.length === 0 ? (
        <p class="empty">No sentences yet.</p>
      ) : (
        <ul class="bars">
          {stats.units.map((u) => (
            <li key={u.unit}>
              <a
                class={`bar-line${u.learned > 0 || u.unit === stats.current?.unit ? " bar-line--begun" : ""}`}
                href={unitHash(u.unit)}
              >
                <span class="bar-name">
                  <span class="unseen">Unit</span> {u.unit}.{" "}
                  {u.title !== undefined && <span lang="et">{u.title}</span>}
                </span>
                <span class="bar-count">
                  {u.learned === u.total && <Icon name="check" size={18} />}
                  {u.learned} of {u.total}
                </span>
                <Meter value={u.learned} max={u.total} label={`Unit ${String(u.unit)} learned`} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Weeks({ stats }: { stats: ProgressStats }) {
  const peak = Math.max(1, ...stats.weeks.map((w) => w.minutes));
  return (
    <section class="part-of-screen" aria-labelledby="weeks-h">
      <h2 id="weeks-h">Minutes per week</h2>
      <ul class="weeks">
        {stats.weeks.map((w, i) => (
          <li key={w.end}>
            <span class="week-name">{weekLabel(stats, i)}</span>
            <Meter value={w.minutes} max={peak} label={weekLabel(stats, i)} />
            <span class="week-count">{w.minutes} min</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Flagged({ stats }: { stats: ProgressStats }) {
  return (
    <section class="part-of-screen" aria-labelledby="flags-h">
      <h2 id="flags-h">Flagged sentences</h2>
      {stats.flagged.length === 0 ? (
        <p class="empty">None flagged.</p>
      ) : (
        <ul class="rows">
          {stats.flagged.map((f) => (
            <li key={f.sentenceId} class="flagged">
              {f.et === undefined ? (
                <p>(no longer in the content)</p>
              ) : (
                <p class="flag-et" lang="et">
                  {f.et}
                </p>
              )}
              {f.en !== undefined && <p class="flag-more">{f.en}</p>}
              {f.note !== "" && <p class="flag-more">{f.note}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
