import { useMemo } from "preact/hooks";
import type { Back } from "../back";
import { BackLink } from "../BackLink";
import type { LadderInfo } from "../content/outline";
import type { Pattern } from "../content/schema";
import { UnitName } from "../content/UnitName";
import { Row, Rows } from "../look/Rows";
import { glanceUnits } from "./glance";
import { Rich } from "./Rich";
import "./patterns.css";

export interface GrammarScreenProps {
  /** The patterns are in the content index, so no unit needs loading. */
  patterns: ReadonlyMap<string, Pattern>;
  /** Unit titles, from the outline in the content index. */
  ladders: ReadonlyMap<string, LadderInfo>;
  /** Where Back goes: where the learner came from. */
  back?: Back | undefined;
}

const TO_PATTERNS: Back = { href: "#/patterns", label: "Patterns" };

/** Grammar at a glance: every pattern in teaching order, unit by unit, each with its rule. */
export function GrammarScreen({ patterns, ladders, back = TO_PATTERNS }: GrammarScreenProps) {
  const glance = useMemo(() => glanceUnits(patterns.values(), ladders), [patterns, ladders]);
  return (
    <div class="parts-of-screen">
      <BackLink back={back} />
      <h1>Grammar at a glance</h1>
      <p class="pattern-kind">
        Every pattern in the order the course teaches it. Tap one for its explanation and sentences.
      </p>
      {glance.map((unit) => (
        <section
          key={unit.unit}
          class="part-of-screen"
          aria-labelledby={`glance-u${String(unit.unit)}`}
        >
          <h2 id={`glance-u${String(unit.unit)}`}>
            <UnitName unit={unit.unit} title={unit.title} />
          </h2>
          <Rows>
            {unit.patterns.map((pattern) => (
              <Row
                key={pattern.id}
                title={pattern.title}
                about={
                  <>
                    {pattern.kind === "R" && "Recognise only. "}
                    <Rich text={pattern.explanation} />
                  </>
                }
                href={`#/patterns/${pattern.id}`}
              />
            ))}
          </Rows>
        </section>
      ))}
    </div>
  );
}
