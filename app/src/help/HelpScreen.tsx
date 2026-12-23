import type { ComponentChildren } from "preact";
import { useContext, useEffect } from "preact/hooks";
import { Coffee, CoffeeAt } from "../feedback/Coffee";
import { FeedbackRow, FeedbackTo } from "../feedback/Feedback";
import type { IconName } from "../look/Icon";
import { PageHead } from "../look/PageHead";
import { Row, Rows } from "../look/Rows";
import { versionName } from "../pwa/version";
import { LadderPicture, ModesPicture } from "./pictures";
import { INTERVAL_DAYS, RECALL_MAX_WORDS } from "../srs/rules";
import "./help.css";

export interface HelpSection {
  /** Its address: `#/help/<id>` opens Help at this section. */
  id: string;
  title: string;
  icon: IconName;
  body: ComponentChildren;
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
      under the flag instead. That is sent, and anybody can read it.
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

/** Help's sections, in order. A new topic is one more entry here. */
export const HELP_SECTIONS: readonly HelpSection[] = [
  {
    id: "method",
    title: "The method",
    icon: "book",
    body: (
      <>
        <p>
          You learn through sentences in ladders. Each sentence brings one new thing, a word or an
          ending, so every step is small. The last ladder of a unit is a short story.
        </p>
        <LadderPicture />
        <p>
          Tap any word to see its parts: <strong lang="et">koolis</strong> ={" "}
          <span lang="et">kooli</span> (school) + <span lang="et">-s</span> (in). A new grammar
          pattern has a note on the first sentence that uses it; Patterns lists every pattern with
          its explanation and sentences, and <a href="#/grammar">Grammar at a glance</a> lists them
          unit by unit, in the order you meet them.
        </p>
        <p>
          Each sentence has its own schedule. As it gets stronger it comes back less often, and in a
          harder way:
        </p>
        <ModesPicture />
        <ul>
          <li>
            <strong>Read</strong>: the text, its sound and its parts. Understand it.
          </li>
          <li>
            <strong>Listen</strong>: hear it with the text hidden. Try to understand it, then show
            the text.
          </li>
          <li>
            <strong>Recall</strong>: see the English, then say or type the Estonian. A sentence of
            more than {RECALL_MAX_WORDS} words, or with a pattern you only need to recognise, stays
            in Listen.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "pronunciation",
    title: "Sounds of Estonian",
    icon: "sound",
    body: (
      <p>
        <a class="help-link" href="#/help/sounds">
          Hear õ, ä, ö, ü and short, long and overlong sounds
        </a>
      </p>
    ),
  },
  {
    id: "grades",
    title: "What the grades mean",
    icon: "check",
    body: (
      <>
        <p>After each card, say honestly how it went. The grade decides when it comes back.</p>
        <dl class="help-grades">
          <dt>Read</dt>
          <dd>
            Again: you didn&apos;t follow it. Good: you understood it with the help (the English,
            the parts). Easy: you knew it already.
          </dd>
          <dt>Listen</dt>
          <dd>Good: you understood it before seeing the text.</dd>
          <dt>Recall</dt>
          <dd>Good: you said or wrote it right.</dd>
        </dl>
        <p>
          Again brings the sentence back three cards later, in Read (in Listen after a missed
          Recall). Good moves it on; Easy moves it further.
        </p>
        <p>
          Tapped the wrong one? <strong>Undo</strong> shows for a few seconds after each grade and
          puts the card back as it was. Leave a session for another screen and{" "}
          <strong>Continue</strong> on Learn picks it up at the same card, the same day.
        </p>
      </>
    ),
  },
  {
    id: "schedule",
    title: "How sentences come back",
    icon: "review",
    body: (
      <>
        <p>
          <strong>Again</strong> brings a sentence back in this session. <strong>Good</strong> means
          later, <strong>Easy</strong> much later.
        </p>
        <p>
          The gaps grow from a day to a few months. With Good each time they are{" "}
          {INTERVAL_DAYS.slice(1).join(", ")} days.
        </p>
        <p>
          A sentence never stops coming, it just gets rarer. If you forget it, answer Again and it
          comes back sooner.
        </p>
        <p>
          As it gets stronger it moves from Read to Listen (about day 4), then to Recall (about day
          27). Long sentences, and those with a pattern you only need to recognise, stay in Listen.
        </p>
      </>
    ),
  },
  {
    id: "keys",
    title: "Keyboard shortcuts",
    icon: "keys",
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
  {
    id: "backup",
    title: "Backup and moving devices",
    icon: "save",
    body: (
      <>
        <p>
          Your progress lives only in this browser, on this device. It is sent nowhere, and there is
          no account.
        </p>
        <p>
          In Settings, <strong>Export</strong> saves your progress to a dated file; keep it
          somewhere safe, like iCloud Drive. Learn reminds you after 14 days without one.
        </p>
        <p>
          To move to another device, or to bring two together, export on one and choose{" "}
          <strong>Import…</strong> in Settings on the other. Importing merges the two: for each
          sentence, the latest answer wins.
        </p>
        <p>
          On iPhone, the Home Screen app keeps its own progress, apart from Safari&apos;s. Use one
          of them, or move between them with Export and Import.
        </p>
        <p>
          Each address keeps its own progress too. Redel opens at{" "}
          <a href="https://redel.beaverinblazer.site">https://redel.beaverinblazer.site</a> and at{" "}
          <a href="https://redelapp.pages.dev">https://redelapp.pages.dev</a>: Export on one and
          Import on the other take your progress across.
        </p>
      </>
    ),
  },
  {
    id: "offline",
    title: "Offline",
    icon: "phone",
    body: (
      <>
        <p>
          Once Redel is open, it saves the whole course, sound included, on the device (about 50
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
  {
    id: "flags",
    title: "Flagging a sentence",
    icon: "flag",
    body: (
      <>
        <p>
          If a sentence, its English or its parts look wrong, tap{" "}
          <strong>Flag this sentence</strong> on the card and say what, if you like. The flag is
          kept with your progress (and in your backups) for a later fix, and is sent nowhere. It
          does not change the sentence&apos;s schedule.
        </p>
        <FlagOrReport />
      </>
    ),
  },
  {
    id: "exam",
    title: "Exam practice",
    icon: "pen",
    body: (
      <p>
        Redel teaches the language for the B1 exam. Exam-style practice is not in the app yet: for
        now, use the official Harno sample tasks and their recordings, and practise writing and
        speaking in sessions with Claude.
      </p>
    ),
  },
  {
    id: "privacy",
    title: "What is sent",
    icon: "lock",
    body: <WhatIsSent />,
  },
];

/** The topic a hash opens (`#/help/keys`), or undefined for the top. */
export function helpTopicFromHash(hash: string): string | undefined {
  const [screen, id] = hash.replace(/^#\/?/, "").split("/");
  return screen === "help" && id ? decodeURIComponent(id) : undefined;
}

export interface HelpScreenProps {
  /** Opens the intro again. */
  onIntro: () => void;
  /** A section to scroll to, from the hash. */
  topic?: string | undefined;
  sections?: readonly HelpSection[];
}

const scrollToSection = (id: string) => {
  document.getElementById(`help-${id}`)?.scrollIntoView();
};

/** The Help tab: its topics first, then each of them in full, on one page. */
export function HelpScreen({ onIntro, topic, sections = HELP_SECTIONS }: HelpScreenProps) {
  useEffect(() => {
    if (topic) scrollToSection(topic);
  }, [topic]);
  return (
    <div class="help parts-of-screen">
      <PageHead title="Help" />
      <nav aria-label="Help topics">
        <Rows>
          {sections.map((section) => (
            <Row
              key={section.id}
              icon={section.icon}
              title={section.title}
              href={`#/help/${section.id}`}
              onClick={() => {
                // The hash may already name it, so a second tap would not change it.
                scrollToSection(section.id);
              }}
            />
          ))}
        </Rows>
      </nav>
      <Rows>
        <Row icon="play" title="Show the intro again" onClick={onIntro} />
        <FeedbackRow />
      </Rows>
      {sections.map((section) => (
        <section
          key={section.id}
          id={`help-${section.id}`}
          class="help-section surface"
          aria-labelledby={`help-${section.id}-title`}
        >
          <h2 id={`help-${section.id}-title`}>{section.title}</h2>
          {section.body}
        </section>
      ))}
      <Coffee />
      <p class="aside">Version {versionName()}</p>
    </div>
  );
}
