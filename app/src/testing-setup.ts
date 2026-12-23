// Runs with every test file.
import { afterAll } from "vitest";
import { lastFrame } from "./testing";

// On a busy machine Preact's timer would otherwise run once the test's page is gone, and fail the run.
if (typeof document !== "undefined") afterAll(lastFrame);
