const RUNGS = [18, 42, 66, 90, 114] as const;

/** Redel's own picture, drawn from its icon: a ladder, the next rung lit. Only to look at. */
export const Ladder = () => (
  <svg class="ladder-picture" viewBox="20 0 80 140" aria-hidden="true">
    {RUNGS.map((y) => (
      <rect
        key={y}
        class={y < 66 ? "ahead" : y === 66 ? "next" : undefined}
        x="30"
        y={y}
        width="60"
        height="9"
        rx="2"
      />
    ))}
    <rect x="22" y="2" width="11" height="136" rx="4" />
    <rect x="87" y="2" width="11" height="136" rx="4" />
  </svg>
);
