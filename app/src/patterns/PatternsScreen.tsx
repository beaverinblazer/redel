import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Back } from "../back";
import { BackLink } from "../BackLink";
import type { AudioPlayer } from "../card/audio";
import type { Curriculum } from "../content/load";
import { UnitName } from "../content/UnitName";
import { Diagram } from "../diagrams/Diagram";
import type { Pattern } from "../content/schema";
import { ReportProblem } from "../feedback/Feedback";
import { Icon } from "../look/Icon";
import { PageHead } from "../look/PageHead";
import { Row, Rows } from "../look/Rows";
import type { Progress } from "../progress/schema";
import { Details } from "./Details";
import { notYetByUnit, summarisePatterns, type PatternSummary } from "./learned";
import { Rich } from "./Rich";
import { buildIndex, search } from "./search";
import { SentenceRow } from "./SentenceRow";
import "./patterns.css";

export interface PatternsScreenProps {
  progress: Progress;
  curriculum: Curriculum;
  /** The pattern whose page is open, from the hash; undefined for the list. */
  patternId?: string | undefined;
  player?: AudioPlayer | undefined;
  /** Where a pattern page's Back goes: where the learner came from. */
  back?: Back | undefined;
}

const TO_PATTERNS: Back = { href: "#/patterns", label: "Patterns" };

export function PatternsScreen(props: PatternsScreenProps) {
  return props.patternId === undefined ? (
    <PatternList {...props} />
  ) : (
    <PatternPage key={props.patternId} {...props} />
  );
}

/** A pattern's page shows this many sentences until "Show all". */
export const FIRST_SENTENCES = 20;

const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;

function PatternList({ progress, curriculum, player }: PatternsScreenProps) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const summaries = useMemo(() => summarisePatterns(curriculum, progress), [curriculum, progress]);
  const index = useMemo(() => buildIndex(curriculum), [curriculum]);
  const result = useMemo(() => search(index, query), [index, query]);
  const searching = query.trim() !== "";

  // "/" jumps to the search box on a desktop keyboard, unless typing somewhere already.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const t = event.target;
      const typing =
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement;
      if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div class="wide parts-of-screen">
      <PageHead title="Patterns" />
      <form
        class="search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <label for="pattern-search">Search sentences and patterns</label>
        <input
          id="pattern-search"
          ref={input}
          type="search"
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          placeholder="kool, käin, school, in…"
          value={query}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setQuery("");
          }}
        />
        <p class="search-hint">Estonian with or without ä, õ, ö, ü, or English.</p>
      </form>

      {searching ? (
        <section class="part-of-screen" aria-label="Search results" aria-live="polite">
          {result.patterns.length === 0 && result.sentenceTotal === 0 && (
            <p class="empty">Nothing found for “{query.trim()}”.</p>
          )}
          {result.patterns.length > 0 && (
            <>
              <h2>{plural(result.patterns.length, "pattern", "patterns")}</h2>
              <Rows>
                {result.patterns.map((p) => (
                  <Row key={p.id} title={p.title} href={`#/patterns/${p.id}`} />
                ))}
              </Rows>
            </>
          )}
          {result.sentenceTotal > 0 && (
            <>
              <h2>{plural(result.sentenceTotal, "sentence", "sentences")}</h2>
              <ul class="slist">
                {result.sentences.map((s) => (
                  <SentenceRow
                    key={s.id}
                    sentence={s}
                    patterns={curriculum.patterns}
                    forms={curriculum.forms}
                    player={player}
                  />
                ))}
              </ul>
              {result.sentenceTotal > result.sentences.length && (
                <p class="empty">
                  Showing the first {result.sentences.length}. Add a word to narrow it down.
                </p>
              )}
            </>
          )}
        </section>
      ) : summaries.length === 0 ? (
        <p class="empty">No patterns yet.</p>
      ) : (
        <>
          <Rows>
            <Row
              icon="book"
              title="Grammar at a glance"
              about="Every pattern in the order of the course"
              href="#/grammar"
            />
          </Rows>
          <PatternGroups summaries={summaries} curriculum={curriculum} />
        </>
      )}
    </div>
  );
}

/** The patterns met, then the rest, quietly, by unit. */
function PatternGroups(props: { summaries: PatternSummary[]; curriculum: Curriculum }) {
  const { summaries, curriculum } = props;
  const met = summaries.filter((s) => s.met);
  const notYet = notYetByUnit(summaries, curriculum);
  return (
    <div class="columns">
      <section class="part-of-screen" aria-labelledby="met-h">
        <div class="line">
          <h2 id="met-h">Met</h2>
          <p class="aside">
            {met.length} of {plural(summaries.length, "pattern", "patterns")}
          </p>
        </div>
        {met.length === 0 ? (
          <p class="empty">Patterns come here as you meet them.</p>
        ) : (
          <Rows>
            {met.map(({ pattern, sentenceIds, learned }) => (
              <Row
                key={pattern.id}
                title={pattern.title}
                about={`${String(learned)} of ${plural(sentenceIds.length, "sentence", "sentences")} learned`}
                href={`#/patterns/${pattern.id}`}
              />
            ))}
          </Rows>
        )}
      </section>
      {notYet.length > 0 && (
        <section class="not-yet part-of-screen" aria-labelledby="not-yet-h">
          <h2 id="not-yet-h">Not yet</h2>
          {notYet.map(({ unit, title, patterns }) => (
            <div key={unit}>
              <h3>
                <UnitName unit={unit} title={title} />
              </h3>
              <ul>
                {patterns.map((p) => (
                  <li key={p.id}>
                    <a href={`#/patterns/${p.id}`}>{p.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/** What a pattern says: produced or recognised, its rule, diagram and details. Also the panel's. */
export function PatternBody(props: {
  pattern: Pattern;
  curriculum: Curriculum;
  player?: AudioPlayer | undefined;
}) {
  const { pattern, curriculum, player } = props;
  return (
    <div class="pattern parts-of-screen">
      <p class="pattern-kind">
        {pattern.kind === "P"
          ? "You will be asked to produce this."
          : "Recognised only: you read and hear it, you are not asked to write it."}
      </p>
      <p class="explanation">
        <Rich text={pattern.explanation} />
      </p>
      {pattern.diagram && <Diagram name={pattern.diagram} />}
      {pattern.details && (
        <Details blocks={pattern.details} curriculum={curriculum} player={player} />
      )}
      {pattern.id === "sounds" && (
        <a class="back" href="#/help/sounds">
          Hear the sounds of Estonian
          <Icon name="next" size={20} />
        </a>
      )}
    </div>
  );
}

function PatternPage(props: PatternsScreenProps) {
  const { progress, curriculum, patternId, player, back = TO_PATTERNS } = props;
  const [all, setAll] = useState(false);
  const summary = useMemo(
    () => summarisePatterns(curriculum, progress).find((s) => s.pattern.id === patternId),
    [curriculum, progress, patternId],
  );
  if (!summary) {
    return (
      <div class="parts-of-screen">
        <BackLink back={back} />
        <h1>Patterns</h1>
        <p class="empty">There is no such pattern.</p>
      </div>
    );
  }
  const { pattern, sentenceIds, learned } = summary;
  return (
    <div class="parts-of-screen">
      <BackLink back={back} />
      <h1>{pattern.title}</h1>
      <PatternBody pattern={pattern} curriculum={curriculum} player={player} />
      <div class="line">
        <h2>{plural(sentenceIds.length, "sentence", "sentences")}</h2>
        <p class="aside">{learned} learned</p>
      </div>
      {sentenceIds.length === 0 ? (
        <p class="empty">No sentence uses it yet.</p>
      ) : (
        <ul class="slist">
          {(all ? sentenceIds : sentenceIds.slice(0, FIRST_SENTENCES)).map((id) => {
            const sentence = curriculum.sentences.get(id);
            return sentence ? (
              <SentenceRow
                key={id}
                sentence={sentence}
                patterns={curriculum.patterns}
                forms={curriculum.forms}
                player={player}
              />
            ) : null;
          })}
        </ul>
      )}
      {!all && sentenceIds.length > FIRST_SENTENCES && (
        <button
          type="button"
          class="button"
          onClick={() => {
            setAll(true);
          }}
        >
          Show all {plural(sentenceIds.length, "sentence", "sentences")}
        </button>
      )}
      <ReportProblem about={{ kind: "pattern", id: pattern.id, title: pattern.title }} />
    </div>
  );
}
