// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { serviceWorker } from "../../plugins/serviceWorker";
import { nameFrom, version, versionTag } from "../../plugins/version";

const scratch = mkdtempSync(join(tmpdir(), "redel-version-"));
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});
let count = 0;
const folder = () => {
  const dir = join(scratch, String(count++));
  mkdirSync(dir);
  writeFileSync(join(dir, "package.json"), "{}");
  return dir;
};
const git = (dir: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=x", "-c", "user.email=x@x.test", ...args], {
    cwd: dir,
    stdio: "ignore",
    env: { ...process.env, GIT_COMMITTER_DATE: "2026-12-23T23:30:00+02:00" },
  });
const commit = (dir: string) =>
  git(dir, "commit", "--allow-empty", "--no-gpg-sign", "--no-verify", "-m", "x");
/** A repository of its own with as many commits. */
const repository = (commits: number) => {
  const dir = folder();
  git(dir, "init");
  git(dir, "add", ".");
  for (let i = 0; i < commits; i++) commit(dir);
  return dir;
};

const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const builtIn = (dir: string, html = page) =>
  (version(dir).transformIndexHtml as (html: string) => string)(html);

describe("the name of a version", () => {
  it("is the number of commits, which rises with each, and the day of the last", () => {
    const dir = repository(3);
    expect(nameFrom(dir)).toBe("3 · 23 December 2026");
    commit(dir);
    expect(nameFrom(dir)).toBe("4 · 23 December 2026");
  });

  it("says that there is no number where only a part of the history is there", () => {
    const shallow = join(scratch, "shallow");
    git(scratch, "clone", "--depth", "1", `file://${repository(3)}`, shallow);
    expect(nameFrom(shallow)).toBe("without a number · 23 December 2026");
  });

  it("says so without git too, and takes no number from a repository around it", () => {
    expect(nameFrom(folder())).toBe("without a number");
    const inside = join(repository(3), "inside");
    mkdirSync(inside);
    writeFileSync(join(inside, "package.json"), "{}");
    expect(nameFrom(inside)).toBe("without a number");
  });
});

describe("the page", () => {
  it("says dev until a build puts the version's name in it", () => {
    expect(page).toContain(versionTag("dev"));
    expect(version().apply).toBe("build");
    expect(builtIn(repository(2))).toBe(
      page.replace(versionTag("dev"), versionTag("2 · 23 December 2026")),
    );
  });

  it("with no place for the version stops the build", () => {
    const without = page.replace(versionTag("dev"), "");
    expect(() => builtIn(scratch, without)).toThrow("no version");
  });

  it("under another name is another version for the worker too, or an app would keep the old one", async () => {
    const entry = fileURLToPath(new URL("./sw.ts", import.meta.url));
    const workerFor = async (name: string) => {
      const root = folder();
      mkdirSync(join(root, "dist"));
      mkdirSync(join(root, "public"));
      writeFileSync(join(root, "dist/index.html"), versionTag(name));
      const plugin = serviceWorker(entry, () => []);
      const hook = (which: "configResolved" | "writeBundle" | "closeBundle") =>
        plugin[which] as (...args: unknown[]) => unknown;
      const publicDir = join(root, "public");
      hook("configResolved")({ base: "/", root, build: { outDir: "dist" }, publicDir });
      hook("writeBundle")({}, { "index.html": {} });
      await hook("closeBundle")();
      return readFileSync(join(root, "dist/sw.js"), "utf8");
    };
    const [one, same, next] = await Promise.all(["412", "412", "413"].map(workerFor));
    expect(same).toBe(one);
    expect(next).not.toBe(one);
  });
});
