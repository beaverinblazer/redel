import { afterEach, expect, it, vi } from "vitest";
import type { AppProps } from "../App";
import type { Service } from "./setting";

let given: AppProps | undefined;
vi.mock("../App", () => ({
  App: (props: AppProps) => {
    given = props;
    return null;
  },
}));
const service: Service = { address: "https://a.test/", repository: "a/b", app: "A", site: "" };

/** What the app is given when the setting says this. */
async function givenBy(TAKES_FEEDBACK: boolean, COFFEE_ADDRESS: string, isDev = false) {
  vi.resetModules();
  vi.doMock("./setting", () => ({
    SERVICE: service,
    STAND_IN_ADDRESS: "/here",
    TAKES_FEEDBACK,
    COFFEE_ADDRESS,
  }));
  vi.stubEnv("DEV", isDev);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  document.body.innerHTML = '<div id="app"></div>';
  await import("../main");
  return given;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("the app has its feedback and its coffee link from the one setting", async () => {
  expect(await givenBy(false, "")).toMatchObject({ feedback: undefined, coffee: "" });
  const on = await givenBy(true, "https://example.com/");
  expect(on?.feedback).toBeTypeOf("function");
  expect(on?.coffee).toBe("https://example.com/");
});

it("a message names the version that Help says", async () => {
  const asked = vi.fn<typeof fetch>(() => Promise.resolve(new Response("{}")));
  const app = await givenBy(true, "");
  document.head.innerHTML = '<meta name="version" content="412 · 23 December 2026" />';
  vi.stubGlobal("fetch", asked);
  await app?.feedback?.({ kind: "idea", words: "x", files: [], about: undefined });
  expect(asked.mock.lastCall?.[1]?.body).toContain('"appVersion":"412 · 23 December 2026"');
  document.head.innerHTML = "";
});

it("the dev server sends to the stand-in on this computer, and only a build to the service", async () => {
  const asked = vi.fn<typeof fetch>(() => Promise.resolve(new Response("{}")));
  const message = { kind: "idea", words: "x", files: [], about: undefined } as const;
  for (const isDev of [true, false]) {
    const app = await givenBy(true, "", isDev);
    vi.stubGlobal("fetch", asked);
    await app?.feedback?.(message);
  }
  expect(asked.mock.calls.map(([address]) => address)).toEqual(["/here", "https://a.test/"]);
});
