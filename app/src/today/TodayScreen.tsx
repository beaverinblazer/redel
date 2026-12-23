import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { CARD_HASH } from "../back";
import { isTyping, SentenceCard } from "../card/SentenceCard";
import type { Curriculum } from "../content/load";
import { cardPlace, type Place } from "../content/outline";
import { unitOf } from "../content/source";
import type { ContentHandle } from "../content/useContent";
import { PatternPanel } from "../patterns/PatternPanel";
import { flagSentence, recordAnswer, recordTime } from "../progress/record";
import type { Progress } from "../progress/schema";
import type { KeyValueStorage } from "../progress/store";
import { localDate, type LocalDate } from "../srs/days";
import { isFirstDay, type Grade } from "../srs/schedule";
import { afterAnswer, type Card } from "../srs/today";
import type { Clock, ProgressHandle } from "../useProgress";
import { Home } from "./Home";
import { buildSession, learnMoreSession, tomorrowCards } from "./session";
import { SessionHead, UndoPlace } from "./SessionHead";
import { loadSession, saveSession, type StoredSession, type Tally } from "./stored-session";
import { offerFor } from "./StoryOffer";
import { Summary } from "./Summary";
import { snapshotBefore, undoGrade, type GradeSnapshot } from "./undo";
import "./today.css";

/** A card left open for long (a phone put down) counts as at most this much study time. */
export const MAX_CARD_SECONDS = 120;

/** How long Undo stays after a grade. */
export const UNDO_SECONDS = 5;

export interface TodayScreenProps {
  progress: Progress;
  curriculum: Curriculum;
  need: ContentHandle["need"];
  loadFailed: boolean;
  /** Shown under the day's plan, never during a session. */
  aside?: ComponentChildren;
  /** Told while a session or its summary is on screen: the app must not reload then. */
  onSession?: (inSession: boolean) => void;
  /** Told while a card is on screen: leaving then is leaving the card, which Back returns to. */
  onCard?: (onCard: boolean) => void;
  /** A new version is on its way: Start waits for it. */
  updating?: boolean;
  /** Opens today's unfinished session straight on its card, as Back from a pattern page does. */
  resume?: boolean;
  clock: Clock;
  device: string;
  /** Where the unfinished session is kept, so leaving or reloading the app keeps it. */
  storage: KeyValueStorage;
  change: ProgressHandle["change"];
  restore: ProgressHandle["restore"];
}

type Run =
  | { step: "home" }
  | {
      step: "cards";
      day: LocalDate;
      queue: Card[];
      shownAt: number;
      tally: Tally;
      /** The card on screen has its answer or text showing. */
      revealed: boolean;
      /** The card on screen opens without its sound: it was resumed or put back. */
      quiet: boolean;
    }
  | { step: "summary"; tally: Tally };

/** The last grade, while it can still be undone: the session before it and what it changed. */
interface Undo {
  before: Extract<Run, { step: "cards" }>;
  snapshot: GradeSnapshot;
  answer: Grade;
}

const GRADE_NAME: Record<Grade, string> = { again: "Again", good: "Good", easy: "Easy" };

const unitsOf = (cards: readonly Card[]) => [...new Set(cards.map((c) => unitOf(c.sentenceId)))];

/** True for the keys that undo: U, or Ctrl/Cmd+Z where a field has nothing of its own to undo. */
export function isUndoKey(event: KeyboardEvent): boolean {
  if (event.repeat || event.altKey) return false;
  const key = event.key.toLowerCase();
  const command = event.ctrlKey || event.metaKey;
  if (key === "u" && !command) return !isTyping(event.target);
  if (key !== "z" || !command || event.shiftKey) return false;
  const target = event.target;
  return !isTyping(target) || (target instanceof HTMLInputElement && target.value === "");
}

/** Learn: the day with Start or Continue, then the session's cards, then the summary. */
export function TodayScreen(props: TodayScreenProps) {
  const { progress, curriculum, need, clock, device, storage, change, restore } = props;
  const [run, setRun] = useState<Run>({ step: "home" });
  const [undo, setUndo] = useState<Undo | undefined>(undefined);
  const [pattern, setPattern] = useState<string | undefined>(undefined);
  const cardsRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLDivElement>(null);
  const { onSession } = props;
  const inSession = run.step !== "home";
  useLayoutEffect(() => {
    onSession?.(inSession);
    return () => {
      onSession?.(false);
    };
  }, [onSession, inSession]);
  const { onCard } = props;
  const cardShown = run.step === "cards";
  useLayoutEffect(() => {
    onCard?.(cardShown);
    return () => {
      onCard?.(false);
    };
  }, [onCard, cardShown]);

  // The unfinished session is kept as it goes; a finished one is forgotten.
  useEffect(() => {
    if (run.step === "cards") {
      const { day, queue, tally, revealed } = run;
      saveSession(storage, { day, queue, tally, revealed });
    } else if (run.step === "summary") saveSession(storage, undefined);
  }, [run, storage]);

  const start = (cards: readonly Card[]) => {
    need(unitsOf(cards), (loaded) => {
      // A card whose sentence has left the content is skipped.
      const queue = cards.filter((c) => loaded.sentences.has(c.sentenceId));
      if (queue.length > 0)
        setRun({
          step: "cards",
          day: localDate(clock()),
          queue,
          shownAt: clock().getTime(),
          tally: { fresh: 0, reviews: 0, again: 0, seconds: 0 },
          revealed: false,
          quiet: false,
        });
    });
  };

  /** Back on the card it was left at, as it was, without its sound playing again. */
  const resume = (session: StoredSession) => {
    need(unitsOf(session.queue), (loaded) => {
      const queue = session.queue.filter((c) => loaded.sentences.has(c.sentenceId));
      if (queue.length === 0) {
        saveSession(storage, undefined);
        setRun({ step: "home" });
        return;
      }
      setRun({
        step: "cards",
        day: session.day,
        queue,
        shownAt: clock().getTime(),
        tally: session.tally,
        revealed: session.revealed && queue[0] === session.queue[0],
        quiet: true,
      });
    });
  };

  useEffect(() => {
    if (!props.resume) return;
    const session = loadSession(storage, localDate(clock()));
    if (session) resume(session);
    // Once, on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each new card, and the summary, starts at the top; the card takes the focus, unless a field
  // in it already has it.
  const done = run.step === "cards" ? run.tally.fresh + run.tally.reviews : -1;
  useEffect(() => {
    if (run.step === "home") return;
    scrollTo(0, 0);
    const article = cardsRef.current?.querySelector<HTMLElement>(".card");
    if (article && !article.contains(document.activeElement))
      article.focus({ preventScroll: true });
  }, [run.step, done]);

  const undoLast = () => {
    if (!undo) return;
    if (restore((p) => undoGrade(p, undo.snapshot)) === undefined) return;
    setPattern(undefined);
    setRun({ ...undo.before, revealed: true, quiet: true });
    setUndo(undefined);
  };
  const undoRef = useRef(undoLast);
  // The pattern panel pauses Undo's keys, as it does the card's.
  const panelOpenRef = useRef(false);
  useEffect(() => {
    panelOpenRef.current = pattern !== undefined;
  }, [pattern]);
  useEffect(() => {
    undoRef.current = undoLast;
  });
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => {
      setUndo(undefined);
    }, UNDO_SECONDS * 1000);
    const onKey = (event: KeyboardEvent) => {
      if (panelOpenRef.current || !isUndoKey(event)) return;
      event.preventDefault();
      undoRef.current();
    };
    addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      removeEventListener("keydown", onKey);
    };
  }, [undo]);

  // Coming back from a session, a keyboard and a screen reader start at Learn's top.
  const wasInSessionRef = useRef(false);
  useEffect(() => {
    if (wasInSessionRef.current && !inSession) {
      homeRef.current?.focus({ preventScroll: true });
      scrollTo(0, 0);
    }
    wasInSessionRef.current = inSession;
  }, [inSession]);

  /** The session stays stored as it is: Learn shows Continue. */
  const leave = () => {
    setUndo(undefined);
    setPattern(undefined);
    setRun({ step: "home" });
    // Otherwise a reload, or a later Back, would open the card again.
    if (location.hash === CARD_HASH) location.replace("#/today");
  };

  const undoOffer = undo && (
    <>
      {GRADE_NAME[undo.answer]}.{" "}
      <button type="button" class="button" onClick={undoLast}>
        Undo <kbd>u</kbd>
      </button>
    </>
  );

  if (run.step === "home") {
    const session = buildSession(progress, curriculum.order, clock());
    return (
      <div class="today wide parts-of-screen" ref={homeRef} tabIndex={-1}>
        <Home
          progress={progress}
          curriculum={curriculum}
          clock={clock}
          change={change}
          loadFailed={props.loadFailed}
          updating={props.updating === true}
          aside={props.aside}
          session={session}
          live={loadSession(storage, localDate(clock()))}
          onContinue={resume}
          onStart={() => {
            start(session.cards);
          }}
          onLearnMore={() => {
            start(learnMoreSession(progress, curriculum.order).cards);
          }}
        />
      </div>
    );
  }

  if (run.step === "summary") {
    return (
      <div class="parts-of-screen">
        <header class="session-head session-head--over">
          <UndoPlace>{undoOffer}</UndoPlace>
        </header>
        <Summary
          progress={progress}
          today={localDate(clock())}
          tally={run.tally}
          story={offerFor(progress, curriculum)}
          tomorrow={tomorrowCards(progress, curriculum.order, clock())}
          waiting={buildSession(progress, curriculum.order, clock()).dueTotal}
          onDone={() => {
            setUndo(undefined);
            setRun({ step: "home" });
          }}
        />
      </div>
    );
  }

  const [card] = run.queue;
  const sentence = card && curriculum.sentences.get(card.sentenceId);
  if (!card || !sentence) return null; // the queue is never empty here: onGrade moves on first

  const onGrade = (answer: Grade) => {
    const now = clock();
    const seconds = Math.min(MAX_CARD_SECONDS, Math.max(0, (now.getTime() - run.shownAt) / 1000));
    let snapshot: GradeSnapshot | undefined;
    change((p) => {
      snapshot = snapshotBefore(p, card.sentenceId, device, now);
      return recordTime(
        recordAnswer(p, card.sentenceId, answer, now, device, card.mode),
        device,
        now,
        seconds,
      );
    });
    setUndo(snapshot && { before: run, snapshot, answer });
    const queue = afterAnswer(run.queue, answer);
    const tally: Tally = {
      fresh: run.tally.fresh + (card.isNew ? 1 : 0),
      reviews: run.tally.reviews + (card.isNew ? 0 : 1),
      again: run.tally.again + (answer === "again" ? 1 : 0),
      seconds: run.tally.seconds + seconds,
    };
    if (queue.length > 0)
      setRun({ ...run, queue, shownAt: now.getTime(), tally, revealed: false, quiet: false });
    else setRun({ step: "summary", tally });
  };

  return (
    <>
      <div class="session" ref={cardsRef} inert={pattern !== undefined}>
        <SessionHead onLeave={leave} done={done} total={done + run.queue.length}>
          {undoOffer}
        </SessionHead>
        <SentenceCard
          key={done}
          sentence={sentence}
          mode={card.mode}
          heading={
            <CardHeading
              place={cardPlace(card.sentenceId, curriculum.order, curriculum.ladders)}
              isNew={card.isNew}
            />
          }
          marked={card.isNew ? curriculum.marks.get(card.sentenceId) : undefined}
          schedule={progress.schedules[card.sentenceId]}
          firstDay={isFirstDay(progress.schedules[card.sentenceId], localDate(clock()))}
          patterns={curriculum.patterns}
          forms={curriculum.forms}
          speed={progress.settings.audioSpeed.value}
          quiet={run.quiet}
          revealed={run.revealed}
          onReveal={() => {
            if (!run.revealed) setRun({ ...run, revealed: true });
          }}
          onPattern={setPattern}
          paused={pattern !== undefined}
          onGrade={onGrade}
          onFlag={(note) => {
            change((p) => flagSentence(p, card.sentenceId, note, clock()));
          }}
          foot={
            <button
              type="button"
              class="button button--quiet"
              onClick={() => {
                setRun({ step: "summary", tally: run.tally });
              }}
            >
              End session
            </button>
          }
        />
      </div>
      {pattern !== undefined && (
        <PatternPanel
          patternId={pattern}
          curriculum={curriculum}
          onClose={() => {
            setPattern(undefined);
          }}
        />
      )}
    </>
  );
}

/** Unit and ladder over the card; on a new ladder's first sentence, its title as a heading. */
function CardHeading({ place, isNew }: { place: Place; isNew: boolean }) {
  return (
    <>
      <p>{place.line}</p>
      {isNew && place.ladderStart !== undefined && (
        <h2 class="card-ladder" lang="et">
          <span class="card-ladder-label" lang="en">
            New ladder
          </span>
          {place.ladderStart}
        </h2>
      )}
    </>
  );
}
