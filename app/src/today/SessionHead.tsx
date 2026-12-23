import type { ComponentChildren } from "preact";
import { Icon } from "../look/Icon";
import { Meter } from "../look/Meter";

export interface SessionHeadProps {
  /** Leaves the session as it is, to continue later. */
  onLeave: () => void;
  done: number;
  total: number;
  /** Undo, for a moment after a grade. */
  children: ComponentChildren;
}

/**
 * In place of the tabs during a session: the way out, how far it is, and Undo. Undo has its place
 * whether it shows or not, so nothing under a finger moves when it goes.
 */
export const SessionHead = ({ onLeave, done, total, children }: SessionHeadProps) => (
  <header class="session-head">
    <button type="button" class="icon-button" onClick={onLeave}>
      <Icon name="close" label="Leave the session for now" />
    </button>
    <Meter value={done} max={total} />
    <UndoPlace>{children}</UndoPlace>
    <p class="session-count" aria-live="polite" aria-atomic="true">
      <span class="unseen">Card </span>
      {`${String(done + 1)} of ${String(total)}`}
    </p>
  </header>
);

/** Where Undo shows and is read out. */
export const UndoPlace = ({ children }: { children: ComponentChildren }) => (
  <span class="undo" role="status">
    {children}
  </span>
);
