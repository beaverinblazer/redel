import { fireEvent, render, screen } from "@testing-library/preact";
import { it, vi } from "vitest";
import { FeedbackTo, GiveFeedback } from "./Feedback.tsx";

let isOffline = true;
vi.mock("./FeedbackForm.tsx", () => {
  if (isOffline) throw new Error("offline");
  return { FeedbackForm: () => "the form" };
});

it("a form that can’t be loaded says so, and can be tried again", async () => {
  render(
    <FeedbackTo.Provider value={() => Promise.resolve("sent")}>
      <GiveFeedback back={{ href: "#/help", label: "Help" }} />
    </FeedbackTo.Provider>,
  );
  await screen.findByText("The form could not be loaded. Are you offline?");
  isOffline = false;
  vi.resetModules();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("the form");
});
