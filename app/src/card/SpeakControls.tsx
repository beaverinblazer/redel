import { Icon } from "../look/Icon.tsx";
import type { Speak } from "./useSpeak.ts";

const STATUS = {
  idle: undefined,
  starting: "Opening the microphone…",
  recording: "Recording. Release when you have said it.",
  saving: undefined,
  ready: undefined,
} as const;

/** Hold to record; release to hear yourself, then the voice. */
export function SpeakButton({ speak }: { speak: Speak }) {
  const held = speak.phase.name === "starting" || speak.phase.name === "recording";
  return (
    <button
      type="button"
      class={`sound speak-hold${held ? " speak-hold--on" : ""}`}
      aria-pressed={held}
      onPointerDown={(event) => {
        if (event.button === 0) speak.press();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      <Icon name="mic" />
      <span>
        Hold to speak <kbd>s</kbd>
      </span>
    </button>
  );
}

/** What the microphone does, then the take; while the answer is hidden the take waits for it. */
export function SpeakTake(props: { speak: Speak; hasVoice: boolean; hidden: boolean }) {
  const { speak, hasVoice, hidden } = props;
  const { phase } = speak;
  const status =
    phase.name === "problem"
      ? phase.message
      : phase.name === "ready" && hidden
        ? "Recorded. Show the answer to hear it."
        : phase.name === "ready"
          ? (speak.soundNote ??
            (hasVoice ? "Your recording, then the voice." : "Your recording. It has no voice yet."))
          : STATUS[phase.name];
  if (status === undefined) return null;
  return (
    <div class="speak">
      <p class="card-note" role="status">
        {status}
      </p>
      {phase.name === "ready" && !hidden && (
        <button type="button" class="button" onClick={speak.replay}>
          Hear again
        </button>
      )}
    </div>
  );
}
