// What a version is called, for people: made from git by the build, with no step by hand.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/** How the page says what its version is called; index.html says "dev" until a build. */
export const versionTag = (name: string) => `<meta name="version" content="${name}" />`;

const written = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * "412 · 23 December 2026": how many commits led to the one checked out in `folder`, which only
 * rises, and that commit's date. Without the whole history there is no right number, so it says that.
 */
export function nameFrom(folder: string): string {
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: folder,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  try {
    // A copy without git may lie inside another repository, whose commits are not its own.
    git("ls-files", "--error-unmatch", "package.json");
    const date = written(git("log", "-1", "--format=%cs"));
    const whole = git("rev-parse", "--is-shallow-repository") === "false";
    return `${whole ? git("rev-list", "--count", "HEAD") : "without a number"} · ${date}`;
  } catch {
    return "without a number";
  }
}

/** Writes the version's name into the page, and so into what the worker's own version is made of. */
export function version(folder = fileURLToPath(new URL("..", import.meta.url))): Plugin {
  return {
    name: "redel-version",
    apply: "build",
    transformIndexHtml(page) {
      if (!page.includes(versionTag("dev")))
        throw new Error("index.html has no version to fill in");
      return page.replace(versionTag("dev"), versionTag(nameFrom(folder)));
    },
  };
}
