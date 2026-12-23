import type { ComponentChildren } from "preact";
import type { Curriculum } from "../content/load";
import { unitTitleOf } from "../content/outline";
import { LOAD_FAILED } from "../content/useContent";
import { Hero } from "../look/Hero";
import { Icon, type IconName } from "../look/Icon";
import { Meter } from "../look/Meter";
import { PageHead } from "../look/PageHead";
import { Row, Rows } from "../look/Rows";
import { changeSetting } from "../progress/record";
import type { Progress } from "../progress/schema";
import { currentLadder } from "../progress-view/stats";
import { localDate } from "../srs/days";
import { LEARN_MORE, REVIEW_CAP, SUGGESTED_NEW_PER_DAY, SUGGEST_FROM_UNIT } from "../srs/rules";
import type { Clock, ProgressHandle } from "../useProgress";
import { counted, wholeMinutes } from "../words";
import { daySoFar, type DayPart, type DaySoFar } from "./day";
import { offerMoreNew, type EmptyReason, type Session } from "./session";
import type { StoredSession } from "./stored-session";
import { offerFor, StoryOffer } from "./StoryOffer";
import { Week } from "./Week";

export interface HomeProps {
  progress: Progress;
  curriculum: Curriculum;
  clock: Clock;
  change: ProgressHandle["change"];
  loadFailed: boolean;
  /** A new version is on its way: Start waits for it. */
  updating: boolean;
  /** The session Start would begin. */
  session: Session;
  /** Today's unfinished session, if one was left. */
  live: StoredSession | undefined;
  onStart: () => void;
  onContinue: (session: StoredSession) => void;
  onLearnMore: () => void;
  aside?: ComponentChildren;
}

const EMPTY_TEXT: Record<EmptyReason, string> = {
  "no-content": "There are no sentences yet.",
  "all-introduced": "Nothing is due, and you have met every sentence. Come back tomorrow.",
  "limit-reached": "Nothing is due, and today's new sentences are done. Come back tomorrow.",
};

/** When "Not now" is saved: counts as a change, but loses to any real one. */
const NOT_NOW_AT = new Date(1);

/** Learn before a session: the blue card with the day in it, the day's parts, the last days. */
export function Home(props: HomeProps) {
  const { progress, curriculum, clock, change, session, live } = props;
  const today = localDate(clock());
  const day = daySoFar(progress, today, live?.queue ?? session.cards);
  return (
    <>
      <PageHead title="Learn">
        <a class="icon-button" href="#/settings">
          <Icon name="settings" label="Settings" />
        </a>
      </PageHead>
      <DayCard {...props} day={day} />
      {props.loadFailed && (
        <p class="notice" role="alert">
          {LOAD_FAILED}
        </p>
      )}
      {offerMoreNew(progress, curriculum.order) && (
        <MoreNewOffer
          onAnswer={(value, at) => {
            change((p) => changeSetting(p, "newPerDay", value, at ?? clock()));
          }}
          current={progress.settings.newPerDay.value}
        />
      )}
      <div class="columns">
        <div class="column">
          <YourDay day={day} newHeld={live === undefined && session.newHeld} />
          <StoryOffer story={offerFor(progress, curriculum)} />
        </div>
        <div class="column">
          <Week progress={progress} today={today} />
          <CourseSoFar progress={progress} curriculum={curriculum} />
          {props.aside}
        </div>
      </div>
    </>
  );
}

/** The one main thing on Learn: where the learner is, how far the day is, and one button. */
function DayCard(props: HomeProps & { day: DaySoFar }) {
  const { progress, curriculum, session, live, updating, day } = props;
  const now = currentLadder(progress, curriculum);
  const place =
    now && `Unit ${String(now.unit)}, ladder ${String(now.ladder)} of ${String(now.ladders)}`;
  if (live === undefined && session.empty) {
    return (
      <Hero
        over={place}
        title={day.done > 0 ? "Done for today" : "Nothing to do today"}
        about={<p role="status">{EMPTY_TEXT[session.empty]}</p>}
      >
        {session.empty === "limit-reached" && (
          <button type="button" class="button" disabled={updating} onClick={props.onLearnMore}>
            Learn {LEARN_MORE} more
          </button>
        )}
      </Hero>
    );
  }
  const title = now && unitTitleOf(curriculum.ladders, now.unit);
  return (
    <Hero
      over={place}
      title={
        title !== undefined ? <span lang="et">{title}</span> : now ? "New sentences" : "Reviews"
      }
    >
      <div class="hero-far">
        <Meter value={day.done} max={day.done + day.left} />
        <p>{dayText(day)}</p>
      </div>
      <button
        type="button"
        class="button button--primary button--big"
        disabled={updating}
        onClick={() => {
          if (live) props.onContinue(live);
          else props.onStart();
        }}
      >
        {updating ? "Updating…" : live ? "Continue" : "Start"}
      </button>
    </Hero>
  );
}

/** "24 cards today, about 9 minutes"; once begun "6 of 24 done today, about 7 minutes left". */
function dayText({ done, left, minutes }: DaySoFar): string {
  const time = `about ${counted(minutes, "minute")}`;
  return done === 0
    ? `${counted(left, "card")} today, ${time}`
    : `${String(done)} of ${String(done + left)} done today, ${time} left`;
}

function YourDay({ day, newHeld }: { day: DaySoFar; newHeld: boolean }) {
  const { reviews, fresh, done } = day;
  const hasReviews = reviews.done + reviews.left > 0;
  const hasFresh = fresh.done + fresh.left > 0;
  if (!hasReviews && !hasFresh) return null;
  return (
    <section class="part-of-screen" aria-labelledby="your-day">
      <div class="line">
        <h2 id="your-day">Your day</h2>
        {done > 0 && (
          <p class="aside">
            {counted(done, "card")} done, {wholeMinutes(day.seconds)} min
          </p>
        )}
      </div>
      <Rows>
        {hasReviews && <PartRow icon="review" title="Reviews" part={reviews} />}
        {newHeld ? (
          <Row
            icon="plus"
            title="New sentences"
            about={`They wait until the reviews are under ${String(REVIEW_CAP)}`}
          />
        ) : (
          hasFresh && <PartRow icon="plus" title="New sentences" part={fresh} />
        )}
      </Rows>
    </section>
  );
}

function PartRow({ icon, title, part }: { icon: IconName; title: string; part: DayPart }) {
  const { done, left, minutes } = part;
  const about =
    left === 0
      ? `${counted(done, "card")} done`
      : `${counted(left, "sentence")}${done > 0 ? " left" : ""}`;
  return (
    <Row
      icon={icon}
      title={title}
      about={about}
      end={left === 0 ? "Done" : `${String(minutes)} min`}
      isDone={left === 0}
    />
  );
}

/** On a laptop, beside the day; a phone has it on Progress. */
function CourseSoFar({ progress, curriculum }: { progress: Progress; curriculum: Curriculum }) {
  const all = curriculum.order.length;
  const met = curriculum.order.filter((s) => progress.schedules[s.id] !== undefined).length;
  return (
    <section class="part-of-screen today-course">
      <div class="line">
        <h2>The course</h2>
        <p class="aside">
          {met} of {counted(all, "sentence")} met
        </p>
      </div>
      <Meter value={met} max={all} />
    </section>
  );
}

/** Asked once, on reaching a later unit, by a learner who never changed the daily setting. */
function MoreNewOffer(props: { current: number; onAnswer: (value: number, at?: Date) => void }) {
  return (
    <section class="surface offer" aria-label="New sentences per day">
      <p>
        You&apos;re in unit {SUGGEST_FROM_UNIT}: go to {SUGGESTED_NEW_PER_DAY} new a day?
      </p>
      <div class="buttons">
        <button
          type="button"
          class="button"
          onClick={() => {
            props.onAnswer(SUGGESTED_NEW_PER_DAY);
          }}
        >
          Yes
        </button>
        <button
          type="button"
          class="button button--quiet"
          onClick={() => {
            // Kept as a change stamped just after the epoch: never asked again, yet any real
            // choice made on another device wins the merge.
            props.onAnswer(props.current, NOT_NOW_AT);
          }}
        >
          Not now
        </button>
      </div>
    </section>
  );
}
