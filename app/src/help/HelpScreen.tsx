import type { ComponentChildren } from "preact";
import { useContext } from "preact/hooks";
import type { Back } from "../back";
import { BackLink } from "../BackLink";
import { Coffee, CoffeeAt } from "../feedback/Coffee";
import { FeedbackRow, FeedbackTo } from "../feedback/Feedback";
import type { IconName } from "../look/Icon";
import { PageHead } from "../look/PageHead";
import { Row, Rows } from "../look/Rows";
import { versionName } from "../pwa/version";
import { HELP_PAGES, type HelpPage } from "../screens";
import { LadderPicture, ModesPicture } from "./pictures";
import { INTERVAL_DAYS, RECALL_MAX_WORDS } from "../srs/rules";
import "./help.css";

/** One card of a topic's page; its title is left out where the page's own says it. */
interface Part {
  title?: string;
  body: ComponentChildren;
}

export interface HelpTopic {
  /** Its page: `#/help/<id>`, with its title in HELP_PAGES. */
  id: HelpPage;
  icon: IconName;
  parts: readonly Part[];
}

const KEYS: readonly (readonly [string, string])[] = [
  ["space", "Show the text or the answer; then Good (or the outlined grade after a Recall check)"],
  ["Enter", "Recall: check what you typed, or show the answer when the field is empty"],
  ["1  2  3", "Again, Good, Easy"],
  ["u  or  Ctrl/Cmd+Z", "Undo the last grade, for a few seconds after it"],
  ["r", "Replay the sound"],
  ["s (hold)", "Record yourself; let go to hear yourself, then the voice"],
  ["←  →  Esc", "In the intro: back, next, skip"],
];

const FlagOrReport = () =>
  useContext(FeedbackTo) === undefined ? null : (
    <p>
      To tell us, so that it can be put right for everybody, open <strong>Report a problem</strong>{" "}
      there instead. That is sent, and anybody can read it.
    </p>
  );

function WhatIsSent() {
  const takesFeedback = useContext(FeedbackTo) !== undefined;
  const hasCoffee = useContext(CoffeeAt) !== "";
  return (
    <>
      <p>
        Redel has no accounts, no cookies and no statistics. Your progress and your flags stay in
        this browser, and a recording of you is gone with its card.
        {hasCoffee && " The coffee link opens somebody else’s website."}
      </p>
      {takesFeedback && (
        <>
          <p>
            <strong>Give feedback</strong> and <strong>Report a problem</strong> send nothing until
            you press Send. Then we get your words, your files, whether it is a problem, an idea or
            a question, which sentence, pattern or story it is about, and the app’s version. There
            is no name or address with it, so we can’t write back.
          </p>
          <p>
            It goes to BugDrop, a service that makes a page of it in our public project at GitHub.
            Anybody can read your words there, open your files and copy them. We can delete them,
            but they may stay in GitHub’s history. So please send no personal data.
          </p>
          <p>
            Place and camera data are taken out of a picture before it is sent. A video or a PDF
            goes as it is. BugDrop sees your internet address and your kind of browser, as any
            website does.
          </p>
        </>
      )}
    </>
  );
}

/** Help's topics, in order. Sounds has no parts here: its page is SoundsPage. */
export const HELP_TOPICS: readonly HelpTopic[] = [
  {
    id: "method",
    icon: "book",
    parts: [
      {
        body: (
          <>
            <p>
              You learn through sentences in ladders. Each sentence brings one new thing, a word or
              an ending, so every step is small. The last ladder of a unit is a short story.
            </p>
            <LadderPicture />
            <p>
              Tap any word to see its parts: <strong lang="et">koolis</strong> ={" "}
              <span lang="et">kooli</span> (school) + <span lang="et">-s</span> (in). A new grammar
              pattern has a note on the first sentence that uses it; Patterns lists every pattern
              with its explanation and sentences, and <a href="#/grammar">Grammar at a glance</a>{" "}
              lists them unit by unit, in the order you meet them.
            </p>
            <p>
              Each sentence has its own schedule. As it gets stronger it comes back less often, and
              in a harder way:
            </p>
            <ModesPicture />
            <ul>
              <li>
                <strong>Read</strong>: the text, its sound and its parts. Understand it.
              </li>
              <li>
                <strong>Listen</strong>: hear it with the text hidden. Try to understand it, then
                show the text.
              </li>
              <li>
                <strong>Recall</strong>: see the English, then say or type the Estonian. A sentence
                of more than {RECALL_MAX_WORDS} words, or with a pattern you only need to recognise,
                stays in Listen.
              </li>
            </ul>
          </>
        ),
      },
      {
        title: "Exam practice",
        body: (
          <p>
            Redel teaches the language for the B1 exam. Exam-style practice is not in the app yet:
            for now, use the official Harno sample tasks and their recordings, and practise writing
            and speaking in sessions with Claude.
          </p>
        ),
      },
    ],
  },
  { id: "sounds", icon: "sound", parts: [] },
  {
    id: "grades",
    icon: "check",
    parts: [
      {
        title: "What the grades mean",
        body: (
          <>
            <p>After each card, say honestly how it went. The grade decides when it comes back.</p>
            <dl class="help-grades">
              <dt>Read</dt>
              <dd>
                Again: you didn&apos;t follow it. Good: you understood it with the help (the
                English, the parts). Easy: you knew it already.
              </dd>
              <dt>Listen</dt>
              <dd>
                Again: you needed the text. Good: you understood it before seeing the text. Easy:
                you understood it at once.
              </dd>
              <dt>Recall</dt>
              <dd>
                Again: you missed it. Good: you said or wrote it right. Easy: it was right at once.
              </dd>
            </dl>
            <p>
              Tapped the wrong one? <strong>Undo</strong> shows for a few seconds after each grade
              and puts the card back as it was. The cross at the top leaves a session, and{" "}
              <strong>Continue</strong> on Learn picks it up at the same card, the same day.
            </p>
          </>
        ),
      },
      {
        title: "How sentences come back",
        body: (
          <>
            <p>
              <strong>Again</strong> brings a sentence back in this session, three cards later, in
              Read (in Listen after a missed Recall). <strong>Good</strong> moves it on, so it comes
              back later; <strong>Easy</strong> moves it further, to much later.
            </p>
            <p>
              The gaps grow from a day to a few months. With Good each time they are{" "}
              {INTERVAL_DAYS.slice(1).join(", ")} days.
            </p>
            <p>
              A sentence never stops coming, it just gets rarer. If you forget it, answer Again and
              it comes back sooner.
            </p>
            <p>
              As it gets stronger it moves from Read to Listen (about day 4), then to Recall (about
              day 27). Long sentences, and those with a pattern you only need to recognise, stay in
              Listen.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: "keys",
    icon: "keys",
    parts: [
      {
        body: (
          <>
            <table class="help-keys">
              <tbody>
                {KEYS.map(([key, does]) => (
                  <tr key={key}>
                    <th scope="row">
                      <kbd>{key}</kbd>
                    </th>
                    <td>{does}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>Keys never act while you type in a field.</p>
          </>
        ),
      },
    ],
  },
  {
    id: "backup",
    icon: "save",
    parts: [
      {
        title: "Backup",
        body: (
          <>
            <p>
              Your progress lives only in this browser, on this device. It is sent nowhere, and
              there is no account.
            </p>
            <p>
              In Settings (at the top of Learn), <strong>Export</strong> saves your progress to a
              dated file; keep it somewhere safe, like iCloud Drive. Learn reminds you after 14 days
              without one.
            </p>
          </>
        ),
      },
      {
        title: "Moving to another device",
        body: (
          <>
            <p>
              To move to another device, or to bring two together, export on one and choose{" "}
              <strong>Import…</strong> in Settings on the other. Importing merges the two: for each
              sentence, the latest answer wins.
            </p>
            <p>
              On iPhone, the Home Screen app keeps its own progress, apart from Safari&apos;s. Use
              one of them, or move between them with Export and Import.
            </p>
          </>
        ),
      },
      {
        title: "Offline",
        body: (
          <>
            <p>
              Once Redel is open, it saves the whole course, sound included, on the device (about 70
              MB). Learn shows how far that has got. After that every sentence works without a
              connection.
            </p>
            <p>
              New versions install by themselves when you open the app, never during a session. Add
              Redel to your Home Screen to use it like an app.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: "flags",
    icon: "flag",
    parts: [
      {
        body: (
          <>
            <p>
              If a sentence, its English or its parts look wrong, tap the flag at the top of the
              card and say what, if you like. The flag is kept with your progress (and in your
              backups) for a later fix, and is sent nowhere. It does not change the sentence&apos;s
              schedule.
            </p>
            <FlagOrReport />
          </>
        ),
      },
    ],
  },
  { id: "privacy", icon: "lock", parts: [{ body: <WhatIsSent /> }] },
];

/** The topic whose page is made of parts, if this page is one. */
export const helpTopic = (page: HelpPage | undefined): HelpTopic | undefined =>
  HELP_TOPICS.find(({ id, parts }) => id === page && parts.length > 0);

/** One topic of Help, on a page of its own. */
export const HelpTopicPage = ({ topic, back }: { topic: HelpTopic; back: Back }) => (
  <div class="parts-of-screen">
    <BackLink back={back} />
    <h1>{HELP_PAGES[topic.id]}</h1>
    {topic.parts.map(({ title, body }, index) => (
      <section key={index} class="help-section surface" aria-label={title ?? HELP_PAGES[topic.id]}>
        {title !== undefined && <h2>{title}</h2>}
        {body}
      </section>
    ))}
  </div>
);

/** The Help tab: a short list, each topic opening as a page. */
export const HelpScreen = ({ onIntro }: { /** Opens the intro again. */ onIntro: () => void }) => (
  <div class="parts-of-screen">
    <PageHead title="Help" />
    <nav aria-label="Help topics">
      <Rows>
        {HELP_TOPICS.map(({ id, icon }) => (
          <Row key={id} icon={icon} title={HELP_PAGES[id]} href={`#/help/${id}`} />
        ))}
      </Rows>
    </nav>
    <Rows>
      <Row icon="play" title="Show the intro again" onClick={onIntro} />
      <FeedbackRow />
    </Rows>
    <Coffee />
    <p class="aside">Version {versionName()}</p>
  </div>
);
