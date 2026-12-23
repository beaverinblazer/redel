import type { LadderInfo } from "../content/outline";
import { Hero } from "../look/Hero";
import type { Progress } from "../progress/schema";
import type { LocalDate } from "../srs/days";
import { REVIEW_CAP } from "../srs/rules";
import { counted, wholeMinutes } from "../words";
import type { Tally } from "./stored-session";
import { StoryOffer } from "./StoryOffer";
import { Week } from "./Week";

export interface SummaryProps {
  progress: Progress;
  today: LocalDate;
  tally: Tally;
  story: LadderInfo | undefined;
  /** About how many cards tomorrow holds. */
  tomorrow: number;
  /** Reviews still due today. */
  waiting: number;
  onDone: () => void;
}

/** After the last card: what was done, what still waits, and what tomorrow holds. */
export function Summary(props: SummaryProps) {
  const { tally, tomorrow, waiting } = props;
  return (
    <>
      <Hero
        title="Done for now"
        isScreenTitle
        about={
          <>
            {waiting > 0 && (
              <p>
                {waiting} more waiting
                {waiting > REVIEW_CAP && `: start again for the next ${String(REVIEW_CAP)}`}
              </p>
            )}
            {tomorrow > 0 && <p>Tomorrow: about {counted(tomorrow, "card")}</p>}
          </>
        }
      >
        <button type="button" class="button button--primary button--big" onClick={props.onDone}>
          Back to Learn
        </button>
      </Hero>
      <ul class="figures" aria-label="This session">
        <li>
          <strong>{tally.reviews}</strong> {tally.reviews === 1 ? "review" : "reviews"}
        </li>
        <li>
          <strong>{tally.fresh}</strong> new
        </li>
        <li>
          <strong>{wholeMinutes(tally.seconds)}</strong> min
        </li>
      </ul>
      {tally.again > 0 && (
        <p>
          {tally.again} {tally.again === 1 ? "answer was" : "answers were"} Again: they come back
          sooner.
        </p>
      )}
      <Week progress={props.progress} today={props.today} />
      <StoryOffer story={props.story} />
    </>
  );
}
