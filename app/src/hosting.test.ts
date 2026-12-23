// @vitest-environment node
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hosting, HOSTING_DIR, smallPage } from "../plugins/hosting";
import { MAX_PAGE_BYTES } from "../plugins/pageCheck";
import { MAX_BYTES, siteProblems } from "../plugins/siteCheck";
import { versionTag } from "../plugins/version";

const PAGE = fileURLToPath(new URL("../index.html", import.meta.url));
let root = "";
const site = () => join(root, "dist");
const put = (path: string, text: string | Buffer) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const problems = () =>
  siteProblems(
    site(),
    ["docs", "exam-materials", "content/curriculum.md"].map((path) => join(root, path)),
  );
const edit = (file: string, from: string, to: string) => {
  const text = readFileSync(join(site(), file), "utf8");
  expect(text).toContain(from);
  writeFileSync(join(site(), file), text.replace(from, to));
};

/** The page as the build makes it, with its version. */
const page = (tag: string) => readFileSync(PAGE, "utf8").replace(versionTag("dev"), tag);

const HOST_FILES = ["_headers", "robots.txt", "sitemap.xml", "404.html", "share.png"];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "redel-site-"));
  put("dist/index.html", smallPage(page(versionTag("412 · 23 December 2026"))));
  put("dist/sw.js", "worker");
  put("dist/assets/index-AbC_12-x.js", "app");
  put("docs/releasing.md", "a doc");
  put("content/curriculum.md", "the map");
  put("exam-materials/harno/task.pdf", "a task");
  cpSync(HOSTING_DIR, site(), { recursive: true });
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("what may be published", () => {
  it("a build with the host's files as committed is fit", () => {
    expect(problems()).toEqual([]);
  });

  it("the build copies the host's files into its output", () => {
    const plugin = hosting();
    const hook = (name: "configResolved" | "closeBundle") =>
      plugin[name] as (...args: unknown[]) => unknown;
    rmSync(site(), { recursive: true });
    hook("configResolved")({ root, build: { outDir: "dist" } });
    hook("closeBundle")();
    for (const file of HOST_FILES) expect(readFileSync(join(site(), file), "utf8")).not.toBe("");
  });

  it.each(HOST_FILES)("a build without %s is refused", (file) => {
    rmSync(join(site(), file));
    expect(problems()).toContain(`missing: ${file}`);
  });

  it("the worker is never cached", () => {
    edit("_headers", "/sw.js\n  Cache-Control: no-store\n", "");
    expect(problems()).toEqual(["_headers: /sw.js needs Cache-Control: no-store"]);
  });

  it("no rule is added that the check does not know", () => {
    edit("_headers", "/sw.js\n", "/index.html\n  Cache-Control: max-age=60\n/sw.js\n");
    expect(problems()).toEqual(["_headers: unexpected rule /index.html"]);
  });

  it.each(HOST_FILES)("the worker does not store %s, which is not the app's", (file) => {
    put("dist/sw.js", `["/${file}"]`);
    expect(problems()).toEqual([`sw.js stores /${file}`]);
  });

  it("a file cached for a year is named by its contents", () => {
    put("dist/assets/logo.svg", "logo");
    expect(problems()).toEqual(["not named by its contents: assets/logo.svg"]);
  });

  it("nothing from exam-materials/ or docs/, nor the curriculum map, is in it, under any name", () => {
    put("dist/audio/renamed.mp3", "a task");
    put("dist/note.txt", "a doc");
    put("dist/map.txt", "the map");
    put("dist/docs/new.png", "other");
    put("dist/curriculum.md", "an older map");
    expect(problems().sort()).toEqual([
      "not for the site: audio/renamed.mp3",
      "not for the site: curriculum.md",
      "not for the site: docs/new.png",
      "not for the site: map.txt",
      "not for the site: note.txt",
    ]);
  });

  it("the page is published without its comments", () => {
    expect(readFileSync(PAGE, "utf8")).toContain("<!--");
    expect(readFileSync(join(site(), "index.html"), "utf8")).not.toContain("<!--");
  });

  it.each(["dev", "without a number", "without a number · 23 December 2026"])(
    "a page whose version is '%s' is refused",
    (name) => {
      put("dist/index.html", smallPage(page(versionTag(name))));
      expect(problems()).toEqual(["index.html has no version: build from a whole git history"]);
    },
  );

  it("no file is over the host's size limit", () => {
    put("dist/big.bin", Buffer.alloc(MAX_BYTES + 1));
    expect(problems()).toEqual(["too large: big.bin"]);
  });
});

describe("the page a search engine or a shared link reads", () => {
  /** One change to the page, and the one problem it makes. */
  const change = (from: string, to: string, problem: string) => {
    edit("index.html", from, to);
    expect(problems()).toEqual([`index.html: ${problem}`]);
  };
  const CANONICAL = "its one canonical address must be https://redel.beaverinblazer.site/";
  const JSON_LD = "its JSON-LD is missing, broken or says more than is agreed";

  it("robots.txt lets search engines in and names the sitemap", () => {
    edit("robots.txt", "Allow: /", "Disallow: /");
    expect(problems()).toEqual([expect.stringContaining("robots.txt must be")]);
    cpSync(join(HOSTING_DIR, "robots.txt"), join(site(), "robots.txt"));
    edit("robots.txt", "Sitemap:", "# Sitemap:");
    expect(problems()).toEqual([expect.stringContaining("robots.txt must be")]);
  });

  it("the sitemap lists the one page at its one address", () => {
    edit("sitemap.xml", "https://redel.beaverinblazer.site/", "https://example.com/");
    expect(problems()).toEqual(["sitemap.xml must list https://redel.beaverinblazer.site/ alone"]);
  });

  it("no header asks search engines not to list it", () => {
    edit("_headers", "/sw.js\n", "/sw.js\n  X-Robots-Tag: noindex\n");
    expect(problems()).toContain("_headers asks not to be listed");
  });

  it("no tag asks search engines not to list it", () => {
    change("<title>", '<meta name="robots" content="noindex" /><title>', "asks not to be listed");
  });

  it("the not-found page stays out of a search", () => {
    edit("404.html", 'content="noindex"', 'content="all"');
    expect(problems()).toEqual(["404.html may be listed"]);
  });

  it("the canonical address is the new one", () => {
    change('rel="canonical" href="https://redel', 'rel="canonical" href="https://old', CANONICAL);
  });

  it("there is one canonical address, not two", () => {
    change("<title>", '<link rel="canonical" href="https://a.example/" /><title>', CANONICAL);
  });

  it.each(["index.html", "robots.txt", "manifest.webmanifest"])(
    "%s does not name the old address",
    (file) => {
      const path = join(site(), file);
      const text = file === "manifest.webmanifest" ? "" : readFileSync(path, "utf8");
      writeFileSync(path, `${text}<!-- redelapp.pages.dev -->`);
      expect(problems()).toContain(`names the old address: ${file}`);
    },
  );

  it.each(["_redirects", "_worker.js"])(
    "nothing redirects from the old address, where progress is kept: no %s",
    (file) => {
      put(`dist/${file}`, "/* https://redel.beaverinblazer.site/:splat 301");
      expect(problems()).toEqual([`could redirect a visitor: ${file}`]);
    },
  );

  it("the page itself redirects nobody", () => {
    edit("index.html", "<title>", '<meta http-equiv="refresh" content="0; url=/x" /><title>');
    expect(problems()).toContain("could redirect a visitor: index.html");
  });

  it("the app's code sends nobody to another address", () => {
    const src = fileURLToPath(new URL(".", import.meta.url));
    // Another place in the app, `location.replace("#/today")`, is fine.
    const sends =
      /\blocation\s*\.\s*(replace|assign)\b(?!\("#)|\blocation(\.(href|host|hostname))?\s*=[^=]/;
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
    );
    expect(files).toContain("main.tsx");
    expect(files.filter((file) => sends.test(readFileSync(join(src, file), "utf8")))).toEqual([]);
  });

  it("the title says what Redel is", () => {
    const text = readFileSync(join(site(), "index.html"), "utf8");
    writeFileSync(
      join(site(), "index.html"),
      text.replace(/<title>.*<\/title>/, "<title>Redel</title>"),
    );
    expect(problems()).toContain("index.html: the title does not say what Redel is");
  });

  it("it has a description", () => {
    edit("index.html", 'name="description"', 'name="summary"');
    expect(problems()).toContain("index.html: needs one description");
  });

  it("a shared link has its title, description, address and picture", () => {
    for (const name of ["type", "url", "title", "description", "image"])
      edit("index.html", `property="og:${name}"`, `property="x:${name}"`);
    edit("index.html", "summary_large_image", "summary");
    edit("index.html", 'property="og:image:alt"', 'property="x:alt"');
    expect(problems()).toHaveLength(7);
  });

  it("the shared picture is 1200 by 630", () => {
    cpSync(
      fileURLToPath(new URL("../public/icons/icon-512.png", import.meta.url)),
      join(site(), "share.png"),
    );
    expect(problems()).toEqual(["share.png must be a PNG of 1200 by 630"]);
  });

  it("the JSON-LD claims no rating or anything else not agreed", () => {
    edit(
      "index.html",
      '"operatingSystem": "Any",',
      '"operatingSystem": "Any", "aggregateRating": { "ratingValue": 5 },',
    );
    expect(problems()).toContain(`index.html: ${JSON_LD}`);
  });

  it("the JSON-LD describes the app in the page's words", () => {
    change(
      '"description": "Learn',
      '"description": "The best way to learn',
      "its JSON-LD describes the app in other words than the page",
    );
  });

  it("the served page has a heading without JavaScript", () => {
    change("<h1>Learn Estonian", "<h1>Learn", "serves no heading");
  });

  it("the served text says what it teaches, that it is free and needs no account", () => {
    change(
      "There is no account",
      "There is one account",
      'its served text does not say "no account"',
    );
  });

  it("the served text is never drawn where the app runs", () => {
    change('className = "js"', 'className = ""', "its served text would flash before the app");
  });

  it("nothing is loaded from another site", () => {
    const script = '<script src="https://stats.example/x.js">';
    change("<title>", `${script}</script><title>`, `loads from another site: ${script}`);
  });

  it("the page stays within 1 kB compressed of what it was", () => {
    const noise = Array.from({ length: MAX_PAGE_BYTES }, (_, i) => (i * i * 7919).toString(36));
    edit("index.html", "</main>", `</main><!--${noise.join("")}-->`);
    expect(problems()).toEqual([expect.stringMatching(/bytes compressed, over/)]);
  });
});
