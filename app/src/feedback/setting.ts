// Where feedback goes, and the coffee link: the one place to set, switch or change either.

/** The service that takes a message, and what it is told about the app. */
export interface Service {
  /** Where a message is sent to. */
  address: string;
  /** The repository in which the service makes an issue of it. It is public, and the form says so. */
  repository: string;
  /** Begins the title of each issue, so that a learner's message is told from our own issues. */
  app: string;
  /** The app's own address. The service asks for a page, and is told this for every one. */
  site: string;
}

export const SERVICE: Service = {
  address: "https://bugdrop.neonwatty.workers.dev/api/feedback",
  repository: "beaverinblazer/redel",
  app: "Redel",
  site: "https://redel.beaverinblazer.site/",
};

/** On the dev server a message goes here instead, to a stand-in, and leaves the computer nowhere. */
export const STAND_IN_ADDRESS = "/feedback-stand-in";

/** While it is false, the app offers no feedback and says nothing about it. */
export const TAKES_FEEDBACK = true as boolean;

/** The page where someone can pay for a coffee. While it is empty, nothing about it shows. */
export const COFFEE_ADDRESS = "https://buymeacoffee.com/beaverinblazer";
