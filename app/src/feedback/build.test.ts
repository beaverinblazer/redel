// @vitest-environment node
import { describe, expect, it } from "vitest";
import config from "../../vite.config.ts";
import { feedbackSetting, whereCoffeeLeads, whereFeedbackGoes } from "../../plugins/feedback";
import { SERVICE } from "./setting.ts";

describe("the build", () => {
  it("looks at the setting each time, so that a mistyped one stops it", () => {
    expect(config.plugins).toContain(feedbackSetting);
  });

  it("says in one line where feedback goes, or that it is switched off and where", () => {
    expect(whereFeedbackGoes(true, SERVICE)).toBe(
      "feedback: it goes to beaverinblazer/redel by bugdrop.neonwatty.workers.dev",
    );
    expect(whereFeedbackGoes(false, SERVICE)).toMatch(
      /^feedback: switched off in app\/src\/feedback\/setting\.ts, .+$/,
    );
  });

  it("stops at a service or a repository that is none, switched on or off", () => {
    for (const address of ["", "http://example.com/", "example.com", "https://localhost/x y"]) {
      expect(() => whereFeedbackGoes(false, { ...SERVICE, address }), address).toThrow(
        "is not an https address",
      );
    }
    for (const repository of ["", "redel", "https://github.com/a/b"]) {
      expect(() => whereFeedbackGoes(true, { ...SERVICE, repository }), repository).toThrow(
        "is not a repository",
      );
    }
  });

  it("says where the coffee link leads, or that there is none, and stops at one that is no address", () => {
    expect(whereCoffeeLeads("")).toMatch(/^coffee: no address in app\/src\/feedback\/setting\.ts/);
    expect(whereCoffeeLeads("https://example.com/me")).toBe(
      "coffee: the link leads to https://example.com/me",
    );
    expect(() => whereCoffeeLeads("javascript:alert(1)")).toThrow("is not an https address");
  });
});
