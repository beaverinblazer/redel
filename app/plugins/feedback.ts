// What the build says about feedback and the coffee link, and addresses it refuses.
import type { Plugin } from "vite";
import { COFFEE_ADDRESS, SERVICE, type Service, TAKES_FEEDBACK } from "../src/feedback/setting.ts";

const FILE = "app/src/feedback/setting.ts";

/** Throws for an address that no browser could open safely. */
function secure(what: string, address: string) {
  if (!/^https:\/\/[a-z\d-]+(\.[a-z\d-]+)+(\/\S*)?$/i.test(address)) {
    throw new Error(`${what}: "${address}" in ${FILE} is not an https address`);
  }
}

/** In one line, where feedback goes; throws when it could not arrive. */
export function whereFeedbackGoes(isOn: boolean, { address, repository }: Service): string {
  secure("feedback", address);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    throw new Error(`feedback: "${repository}" in ${FILE} is not a repository`);
  }
  return isOn
    ? `feedback: it goes to ${repository} by ${new URL(address).host}`
    : `feedback: switched off in ${FILE}, so the app offers none`;
}

/** In one line, where the coffee link leads. */
export function whereCoffeeLeads(address: string): string {
  if (address === "") return `coffee: no address in ${FILE}, so the app shows no link`;
  secure("coffee", address);
  return `coffee: the link leads to ${address}`;
}

export const feedbackSetting: Plugin = {
  name: "redel-feedback",
  apply: "build",
  buildStart() {
    console.log(whereFeedbackGoes(TAKES_FEEDBACK, SERVICE));
    console.log(whereCoffeeLeads(COFFEE_ADDRESS));
  },
};
