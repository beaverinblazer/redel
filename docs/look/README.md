# The look

The organiser agreed to these screens on 23 December 2026. Redel shares the look with Tradeoff, another
app of the organiser's, so the two are a pair. The numbers and words in the pictures are samples; what
each screen says is in its own page of `docs/`.

- [redel.png](redel.png): Learn, a sentence, Progress. [dark.png](dark.png): a sentence in the dark.

The rules the pictures show, which every other screen keeps too:

- **One main thing per screen.** On Learn it is the blue card, with one button.
- **Four tabs with an icon and a word** at the bottom of a phone, the same four as a side menu from
  48rem, a phone on its side included. A session has none: a cross, a bar and the count stand at its top.
- **Progress to see at a glance**: a ring, bars and a few big figures, before any text.
- **Only what is true is said.** Where a sample's words did not fit a rule of the app, the app's own
  words stand: beside the streak "One card a day keeps it going", not "A break is fine".
- **Colours** are tokens (`app/src/tokens.css`), light and dark; no other stylesheet has one. Yellow says
  new or done today; green, red and their pale grounds say right, wrong and done, never alone.
- **Line icons** drawn in the app (`app/src/look/Icon.tsx`), each beside a word or with a name of its own.
  Redel's own picture is a ladder.
- **The device's own font.** Nothing is loaded from other sites.
- **For everybody**: 44px targets, text at 4.5 to 1 or more, no sideways scroll at 320px or with letters
  twice as large, nothing that moves by itself.

The shared parts are `app/src/look/` (the icon, the blue card, rows, bars and the ring, the page's head)
with `look.css`; `app/src/styles.test.ts` holds the rules a stylesheet can break.
