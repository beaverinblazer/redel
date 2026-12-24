# The code

For whoever wants to run Redel on their own computer or change it. What the course does is in
[how-it-works.md](how-it-works.md), the content in [content/README.md](../content/README.md).

Redel is a static site: [Preact](https://preactjs.com), strict TypeScript and plain CSS, built with
[Vite](https://vite.dev). It has no server and no accounts. The whole course is part of the app, and
progress stays in the browser. A second program, in Python, checks the content while Redel is being
built; it is not part of the app.

## Getting started

It has been used on a Mac, and the checks also run on Linux. You need git and
[mise](https://mise.jdx.dev), which installs everything else in the versions that Redel asks for:

```bash
brew install mise
git clone https://github.com/beaverinblazer/redel.git
cd redel
./redel setup
./redel dev
```

The app is then at <http://localhost:5173>, and a change shows as soon as you save it.

The tools and their downloads lie in `.git/redel/`, apart from your own, and every worktree of the
clone shares them. Deleting the folder costs only a new download.

**If `./redel setup` can't verify a download** (“attestation”, “TUF”), mise is usually too old: run
`brew upgrade mise`. Next, try another network, without a VPN or proxy. Don't switch the verification
off.

## Commands

Everything goes through `./redel <task>`, so that everybody has the same versions. `./redel` alone
lists the tasks. The ones you need most:

| Command | What it does |
| --- | --- |
| `./redel dev` | Runs the app, and reloads it when a file changes |
| `./redel check` | **Every check**: format, types, tests, content, build, secrets. Run it before you push |
| `./redel test` | The tests only |
| `./redel format` | Puts the files into the agreed format |
| `./redel content:check` | Checks the course ([its page](../content/README.md)) |
| `./redel build`, then `./redel preview` | Builds the app and serves the result, with offline use |
| `./redel exec <command>` | Runs any command with Redel's tools: `./redel exec pnpm why preact` |

GitHub runs `./redel check` too, but only for what is on `main`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `app/src/` | The app |
| `app/plugins/` | What the build adds to it: the content's index, the service worker, the check of the finished site |
| `app/hosting/` | The files for the host, such as the headers |
| `content/` | The course |
| `tools/` | The content check and the sound generator, in Python |
| `docs/` | These pages |

In the app itself:

| Folder | What is in it |
| --- | --- |
| `app/src/srs/` | When a sentence comes back. `rules.ts` has every number |
| `app/src/progress/` | The learner's progress: its format, saving, merging |
| `app/src/today/` | Learn and the session |
| `app/src/card/` | One sentence in its three modes, the comparison of a typed answer, recording |
| `app/src/patterns/`, `app/src/diagrams/` | The Patterns tab, search, Grammar at a glance |
| `app/src/progress-view/`, `app/src/story/`, `app/src/help/`, `app/src/settings/`, `app/src/backup/`, `app/src/feedback/` | The other screens |
| `app/src/content/` | The content's format, and how it is loaded |
| `app/src/pwa/` | Installing, offline use, updates |
| `app/src/look/`, `app/src/tokens.css` | Shared parts of the screens, and the colours |

## How it is written

- **Strict TypeScript without `any`.** What comes from outside, such as the content, stored progress
  or an imported file, is checked with [Zod](https://zod.dev) before it is used.
- **Small pure functions decide, the edges act.** The scheduler gets the clock and the progress, and
  returns a result; it reads nothing by itself. That is why the tests can set the day.
- **Every rule has a test that fails without it,** and the test's name says the rule. When you want to
  know what holds, read the names.
- **Few libraries.** A new one must do real work.
- **Comments** say what and, where it is not obvious, why, in one line.

## Rules that hold in more than one place

### Progress must never get lost

Everything a learner has is in their browser. Nobody else has a copy.

- **Progress has a version.** To change its format, raise `PROGRESS_VERSION` and add a step to
  `MIGRATIONS` in `app/src/progress/migrate.ts`. Never edit an old step: somebody may still have a file
  from then. Progress from a newer version is refused, never cut down to fit.
- **Merging gives the same result in any order and any number of times.** An import and every save
  rely on it. A new field needs a rule in `merge.ts` that keeps this true: counters only grow, and
  every setting carries the time of its last change.
- **Two actions save without merging:** Undo and Reset. A merge would bring back what they take away.
- **Sentence ids are the keys of progress,** so they never change. A stored id that the course no longer
  has is skipped.
- **Changing the steps in `srs/rules.ts` changes every learner's figures too:** “learned” and “known”
  are counted from the same boxes.

These cases are known and accepted:

- Two tabs open on the same day may count too few reviews and minutes. The schedule stays right.
- An answer given while the device's clock is wrong can lose to an older one.
- After a reset, an import brings back what the file holds.

`syncWith` in `sync.ts`, and `examDate` and `mocks` in the progress format, are used by no screen yet.
They were made for syncing between devices and for exam practice.

### What the browser keeps

| Key in localStorage | What it holds |
| --- | --- |
| `redel.progress` | The progress, which is also what an export holds |
| `redel.progress.unreadable.<time>` | A copy of progress that couldn't be read, before a new one begins |
| `redel.session` | A session left in the middle |
| `redel.device` | A random id, so that two devices' counts of one day are added up |
| `redel.backup` | When the last export was, and when the reminder was put away |
| `redel.autoplay` | Whether sound plays by itself on this device |
| `redel.intro-seen`, `redel.install-dismissed`, `redel.offline-saved`, `redel.moved-dismissed` | What has been said once |

Only the first moves with an export. **A recording is never stored or sent:** it is in memory until the
card closes.

### Every screen

- **One main thing on a screen.** On Learn it is the blue card with its one button.
- **Only what is true is said.** The grades say what an answer means, never “in 3 days”: that would read
  as a promise.
- **There is always a way back.** On a phone the installed app has no Back of its own, so every screen
  outside the four tabs has one at its top.
- **Colours come from `tokens.css`,** for light and dark. Yellow means new, or done today. Green and red
  never stand alone: a word or a sign says the same.
- **For everybody:** 44px for a finger, contrast of 4.5 to 1, no sideways scrolling at 320px or with
  letters twice as large. Nothing moves by itself. An icon stands beside a word or has a name for screen
  readers.
- **Keys** work at a desk, but never while somebody types. A key with Ctrl, Cmd or Alt belongs to the
  browser, except Undo.
- **Nothing is loaded from other sites:** no fonts, no scripts, no pictures. Cards have no pictures.
- **Help is a short list, and each topic is a page.** A new topic is a title in `HELP_PAGES` in
  `app/src/screens.ts` and an entry in `HELP_TOPICS` in `app/src/help/HelpScreen.tsx`. An address that
  goes away moves to `MOVED_TOPICS`, so that old links still work. When a rule of the app changes, look
  whether Help still tells the truth.

### Big things load late

The course is large, so the app starts with an index: the order of the sentences, the patterns, and the
titles. A unit's sentences load when a screen needs them. What is new in a sentence is worked out during
the build, in `app/src/content/marks.ts`; the content has no field for it.

## Changing something

1. Is it a larger change? [Open an issue](https://github.com/beaverinblazer/redel/issues) first, so that
   we agree on it before you build it.
2. Work on a branch. Write the test with the change, and correct the page of these docs that it touches.
3. Run `./redel check`.
4. Commit in small steps, with a first word that says the kind: `feat:`, `fix:`, `content:`, `docs:`.

Going online is a step of its own: [releasing.md](releasing.md). How AI sessions work on Redel is in
[CLAUDE.md](../CLAUDE.md).

**Keep other people's texts out.** Harno's sample tasks and recordings are not ours to publish. If you
have copies, put them in `exam-materials/`, which git leaves out; `./redel check` refuses a site that
holds any of them. The same goes for private notes, in `docs/reference/`.
