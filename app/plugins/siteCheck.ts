import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { HOME, OLD_HOST } from "../src/home.ts";
import { pageProblems, pngSize, SHARE_PICTURE, SHARE_SIZE } from "./pageCheck.ts";

/** Cloudflare Pages' free plan. */
export const MAX_FILES = 20_000;
export const MAX_BYTES = 25 * 1024 * 1024;

const NO_STORE = "Cache-Control: no-store";
const LONG = "Cache-Control: public, max-age=31536000, immutable";
export const HEADERS: Record<string, string> = {
  "/sw.js": NO_STORE,
  "/assets/*": LONG,
  "/audio/*": LONG,
};

const filesIn = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: "utf8" })
        .filter((f) => statSync(join(dir, f)).isFile())
        .map((f) => relative(dir, join(dir, f)).split(sep).join("/"))
    : [];

const ROBOTS = `User-agent: *\nAllow: /\n\nSitemap: ${HOME}/sitemap.xml\n`;
/** Added by the host's side of the build; the worker stores none of them. */
const HOST_FILES = ["_headers", "robots.txt", "sitemap.xml", "404.html", SHARE_PICTURE] as const;

const digest = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** A _headers file as the lines under each path. */
export function headerRules(text: string): Map<string, string[]> {
  const rules = new Map<string, string[]>();
  let lines: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    if (/^\s/.test(line)) lines.push(line.trim());
    else rules.set(line.trim(), (lines = []));
  }
  return rules;
}

/** Why a build must not be published; none for a good one. `notForSite`: folders and files. */
export function siteProblems(site: string, notForSite: readonly string[]): string[] {
  const files = filesIn(site);
  const read = (file: string) =>
    files.includes(file) ? readFileSync(join(site, file), "utf8") : "";
  const problems: string[] = [];

  for (const file of ["index.html", "sw.js", ...HOST_FILES])
    if (!files.includes(file)) problems.push(`missing: ${file}`);

  // Help and every report name the version, and the number must be the right one.
  if (!/<meta name="version" content="\d+ · \d{1,2} \w+ \d{4}"/.test(read("index.html")))
    problems.push("index.html has no version: build from a whole git history");

  const rules = headerRules(read("_headers"));
  for (const [path, header] of Object.entries(HEADERS))
    if (rules.get(path)?.join("\n") !== header) problems.push(`_headers: ${path} needs ${header}`);
  for (const path of rules.keys())
    if (!(path in HEADERS)) problems.push(`_headers: unexpected rule ${path}`);

  // Search engines may list the page, under its one address.
  problems.push(...pageProblems(read("index.html")));
  if (/noindex/i.test(read("_headers"))) problems.push("_headers asks not to be listed");
  if (read("robots.txt") !== ROBOTS) problems.push(`robots.txt must be:\n${ROBOTS}`);
  const listed = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
  if (listed.join("\n") !== `${HOME}/`) problems.push(`sitemap.xml must list ${HOME}/ alone`);
  if (!read("404.html").includes('<meta name="robots" content="noindex" />'))
    problems.push("404.html may be listed");
  const picture = files.includes(SHARE_PICTURE)
    ? pngSize(readFileSync(join(site, SHARE_PICTURE)))
    : undefined;
  if (picture?.join() !== SHARE_SIZE.join())
    problems.push(`${SHARE_PICTURE} must be a PNG of ${SHARE_SIZE.join(" by ")}`);
  for (const file of files)
    if (
      /^[^/]*(\.(html|txt|xml|webmanifest)|_headers)$/.test(file) &&
      read(file).includes(OLD_HOST)
    )
      problems.push(`names the old address: ${file}`);

  // Some browsers keep progress for the old address, so nobody there may be sent on.
  for (const file of ["_redirects", "_worker.js"])
    if (files.includes(file)) problems.push(`could redirect a visitor: ${file}`);
  if (/http-equiv="refresh"/i.test(read("index.html")))
    problems.push("could redirect a visitor: index.html");

  // The host serves no /_headers, so a worker that stores it fails to install; the rest is not the
  // app's, and would only make its download bigger.
  for (const file of HOST_FILES)
    if (read("sw.js").includes(`/${file}`)) problems.push(`sw.js stores /${file}`);

  // Cached for a year, so each name must change with its contents.
  for (const file of files)
    if (file.startsWith("assets/") && !/-[\w-]{8}\.\w+$/.test(file))
      problems.push(`not named by its contents: ${file}`);

  // Compared by contents too, so a renamed copy is still caught.
  const secret = new Set(
    notForSite
      .flatMap((path) =>
        existsSync(path) && statSync(path).isFile()
          ? [path]
          : filesIn(path).map((f) => join(path, f)),
      )
      .filter((f) => statSync(f).size > 0)
      .map(digest),
  );
  for (const file of files)
    if (/(^|\/)(docs|exam-materials)\/|\.md$/.test(file) || secret.has(digest(join(site, file))))
      problems.push(`not for the site: ${file}`);

  if (files.length > MAX_FILES) problems.push(`too many files: ${String(files.length)}`);
  for (const file of files)
    if (statSync(join(site, file)).size > MAX_BYTES) problems.push(`too large: ${file}`);

  return problems;
}
