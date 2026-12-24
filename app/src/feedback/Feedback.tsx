// Where feedback is offered: a page under Help, and "Report a problem", folded and quiet, on a
// sentence, a pattern and a story. The form itself is loaded once somebody opens it.
import { createContext, type ComponentType } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";
import type { Back } from "../back";
import { BackLink } from "../BackLink";
import { Row } from "../look/Rows";
import { HELP_PAGES } from "../screens";
import type { About } from "./message";
import type { Send } from "./send";
import "./offer.css";

/** What takes a message; while there is none, nothing about feedback is shown. */
export const FeedbackTo = createContext<Send | undefined>(undefined);

interface FormProps {
  about?: About | undefined;
}

export const FORM_FAILED = "The form could not be loaded. Are you offline?";

/** The form, once it is here; the first load of the app goes without it. */
function LaterForm(props: FormProps) {
  const [form, setForm] = useState<{ Form: ComponentType<FormProps> } | "failed">();
  useEffect(() => {
    if (form !== undefined) return;
    import("./FeedbackForm").then(
      ({ FeedbackForm }) => {
        setForm({ Form: FeedbackForm });
      },
      () => {
        setForm("failed");
      },
    );
  }, [form]);
  if (form === undefined) return <p role="status">Loading…</p>;
  if (form !== "failed") return <form.Form {...props} />;
  return (
    <>
      <p role="status">{FORM_FAILED}</p>
      <button
        type="button"
        class="button"
        onClick={() => {
          setForm(undefined);
        }}
      >
        Try again
      </button>
    </>
  );
}

/** Anew for each item: words written about one must not go out as about the next. */
export const ReportProblem = ({ about }: { about: About }) =>
  useContext(FeedbackTo) === undefined ? null : (
    <Folded key={`${about.kind} ${about.id}`} about={about} />
  );

function Folded({ about }: { about: About }) {
  const [wasOpened, setWasOpened] = useState(false);
  return (
    <details
      class="report"
      onToggle={({ currentTarget }) => {
        if (currentTarget.open) setWasOpened(true);
      }}
    >
      {/* Without the item's text, which a Recall card has not shown yet. */}
      <summary class="report-ask">
        Report a problem<span class="unseen"> with this {about.kind}</span>
      </summary>
      {/* It takes the focus when its text is clicked, or the next key would be the card's. */}
      {wasOpened && (
        <div class="report-inside" tabIndex={-1}>
          <LaterForm about={about} />
        </div>
      )}
    </details>
  );
}

/** Its place on Help. */
export const FeedbackRow = () =>
  useContext(FeedbackTo) === undefined ? null : (
    <Row
      icon="chat"
      title={HELP_PAGES.feedback}
      about="A problem, an idea or a question"
      href="#/help/feedback"
    />
  );

/** The page under Help. */
export const GiveFeedback = ({ back }: { back: Back }) => (
  <div class="parts-of-screen">
    <BackLink back={back} />
    <h1>{HELP_PAGES.feedback}</h1>
    <LaterForm />
  </div>
);
