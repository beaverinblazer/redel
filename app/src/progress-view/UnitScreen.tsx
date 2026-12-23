import type { Back } from "../back";
import { BackLink } from "../BackLink";
import type { Curriculum } from "../content/load";
import { unitTitleOf } from "../content/outline";
import { UnitName } from "../content/UnitName";
import type { Progress } from "../progress/schema";
import { Icon } from "../look/Icon";
import { Meter } from "../look/Meter";
import { Row, Rows } from "../look/Rows";
import { ladderProgress, type LadderProgress } from "./stats";
import "./progress-view.css";

export interface UnitScreenProps {
  unit: number;
  progress: Progress;
  curriculum: Curriculum;
  /** Where Back goes: where the learner came from. */
  back?: Back | undefined;
}

const TO_PROGRESS: Back = { href: "#/progress", label: "Progress" };

/** A unit's ladders, how far each is learned, and its story. */
export function UnitScreen({ unit, progress, curriculum, back = TO_PROGRESS }: UnitScreenProps) {
  const ladders = ladderProgress(progress, curriculum, unit);
  return (
    <div class="parts-of-screen">
      <BackLink back={back} />
      <h1>
        <UnitName unit={unit} title={unitTitleOf(curriculum.ladders, unit)} />
      </h1>
      <p class="aside">Sentences learned, ladder by ladder</p>
      {ladders.length === 0 ? (
        <p class="empty">There is no such unit.</p>
      ) : (
        <ol class="bars">
          {ladders.map((l) => (
            <Ladder key={l.id} ladder={l} />
          ))}
        </ol>
      )}
    </div>
  );
}

function Ladder({ ladder }: { ladder: LadderProgress }) {
  const { id, number, title, story, met, learned, total } = ladder;
  return (
    <li class="ladder">
      <div class={`bar-line${learned > 0 ? " bar-line--begun" : ""}`}>
        <span class="bar-name">
          {number}. <span lang="et">{title ?? "Ladder"}</span>
        </span>
        <span class="bar-count">
          {learned === total && <Icon name="check" size={18} />}
          {learned} of {total}
        </span>
        <Meter value={learned} max={total} label={`Ladder ${String(number)} learned`} />
      </div>
      {story &&
        (met === total ? (
          <Rows>
            <Row icon="book" title="Read and listen to the whole story" href={`#/story/${id}`} />
          </Rows>
        ) : (
          <p class="story-locked">
            <Icon name="lock" size={18} />
            Story: {met} of {total} sentences met
          </p>
        ))}
    </li>
  );
}
