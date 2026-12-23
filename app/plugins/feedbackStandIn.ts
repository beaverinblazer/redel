// The stand-in for the feedback service in the dev server: what is sent there stays on this computer.
import type { Plugin } from "vite";
import { STAND_IN_ADDRESS } from "../src/feedback/setting.ts";
import { standIn } from "../src/feedback/stand-in.ts";

/** Takes messages as the service does; a GET gives the last one, to look at what went out. */
export const feedbackStandIn: Plugin = {
  name: "redel-feedback-stand-in",
  apply: "serve",
  configureServer({ middlewares }) {
    const { received, answer } = standIn();
    middlewares.use(STAND_IN_ADDRESS, (request, response) => {
      if (request.method === "POST") {
        answer(request, response).catch((error: unknown) => {
          response.writeHead(400).end(String(error));
        });
        return;
      }
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(received.at(-1) ?? null));
    });
  },
};
