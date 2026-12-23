import { gzipSync } from "node:zlib";
import { z } from "zod";
import { HOME } from "../src/home.ts";

/**
 * Compressed. The page is 512 bytes with its version and nothing for a search engine to read, and
 * the first load may grow by 1 kB for that; the app's line at the old address takes 240 of it.
 */
export const MAX_PAGE_BYTES = 512 + 760;
/** The picture of a shared link, as Open Graph and X show it. */
export const SHARE_PICTURE = "share.png";
export const SHARE_SIZE = [1200, 630] as const;

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

const tags = (html: string, name: string): string[] =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];

/** The contents of the page's <meta> tags of one name or property. */
const metas = (html: string, name: string): string[] =>
  tags(html, "meta")
    .filter((tag) => (attribute(tag, "name") ?? attribute(tag, "property")) === name)
    .map((tag) => attribute(tag, "content") ?? "");

const inside = (html: string, open: RegExp, close: string): string => {
  const start = open.exec(html);
  if (!start) return "";
  const from = start.index + start[0].length;
  const to = html.indexOf(close, from);
  return to === -1 ? "" : html.slice(from, to);
};

const words = (html: string): string =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** What the JSON-LD may say: strict, so a rating or a made-up figure is refused. */
const JsonLd = z.strictObject({
  "@context": z.literal("https://schema.org"),
  "@graph": z.tuple([
    z.strictObject({
      "@type": z.literal("WebSite"),
      name: z.literal("Redel"),
      url: z.literal(`${HOME}/`),
    }),
    z.strictObject({
      "@type": z.literal("WebApplication"),
      name: z.literal("Redel"),
      url: z.literal(`${HOME}/`),
      description: z.string().min(1),
      image: z.literal(`${HOME}/${SHARE_PICTURE}`),
      applicationCategory: z.literal("EducationalApplication"),
      operatingSystem: z.literal("Any"),
      offers: z.strictObject({
        "@type": z.literal("Offer"),
        price: z.literal(0),
        priceCurrency: z.literal("EUR"),
      }),
    }),
  ]),
});

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Why the built index.html is not one a search or a shared link can use; none for a good one. */
export function pageProblems(html: string): string[] {
  const problems: string[] = [];
  const need = (holds: boolean, problem: string) => {
    if (!holds) problems.push(`index.html: ${problem}`);
  };
  const head = inside(html, /<head>/, "</head>");

  const title = words(inside(head, /<title>/, "</title>"));
  need(
    title.includes("Redel") && title.includes("Estonian"),
    "the title does not say what Redel is",
  );
  const [description = "", ...more] = metas(head, "description");
  need(description !== "" && more.length === 0, "needs one description");

  const canonical = tags(html, "link").filter((tag) => attribute(tag, "rel") === "canonical");
  need(
    canonical.length === 1 &&
      head.includes(canonical[0] ?? "") &&
      attribute(canonical[0] ?? "", "href") === `${HOME}/`,
    `its one canonical address must be ${HOME}/`,
  );
  need(!/noindex/i.test(html), "asks not to be listed");

  const shared: Record<string, string> = {
    "og:type": "website",
    "og:url": `${HOME}/`,
    "og:title": title,
    "og:description": description,
    "og:image": `${HOME}/${SHARE_PICTURE}`,
    "og:image:width": String(SHARE_SIZE[0]),
    "og:image:height": String(SHARE_SIZE[1]),
    "twitter:card": "summary_large_image",
  };
  for (const [name, value] of Object.entries(shared))
    need(metas(head, name).join("\n") === value, `${name} must be "${value}"`);
  need((metas(head, "og:image:alt")[0] ?? "") !== "", "og:image:alt is missing");

  const data = JsonLd.safeParse(
    parsed(inside(head, /<script type="application\/ld\+json">/, "</script>")),
  );
  need(data.success, "its JSON-LD is missing, broken or says more than is agreed");
  need(
    data.success && data.data["@graph"][1].description === description,
    "its JSON-LD describes the app in other words than the page",
  );

  const served = inside(html, /<div id="app">\s*<main class="screen served">/, "</main>");
  need(words(inside(served, /<h1>/, "</h1>")).includes("Estonian"), "serves no heading");
  const text = words(served.replace(/<h1>.*?<\/h1>|<noscript>.*?<\/noscript>/gs, ""));
  for (const said of ["free", "no account", "Estonian", "B1"])
    need(text.includes(said), `its served text does not say "${said}"`);

  // Both before the body, so the served text is never drawn where the app runs.
  need(
    /<script>\s*document\.documentElement\.className = "js";\s*<\/script>/.test(head) &&
      /\.js \.served\s*\{\s*display:\s*none;?\s*\}/.test(head),
    "its served text would flash before the app",
  );

  for (const tag of [...tags(html, "script"), ...tags(html, "img"), ...tags(html, "iframe")])
    need(!/^(https?:)?\/\//.test(attribute(tag, "src") ?? ""), `loads from another site: ${tag}`);
  for (const tag of tags(html, "link"))
    need(
      canonical.includes(tag) || !/^(https?:)?\/\//.test(attribute(tag, "href") ?? ""),
      `loads from another site: ${tag}`,
    );

  const size = gzipSync(html, { level: 9 }).length;
  need(size <= MAX_PAGE_BYTES, `${String(size)} bytes compressed, over ${String(MAX_PAGE_BYTES)}`);
  return problems;
}

/** A PNG's width and height, from its header. */
export function pngSize(file: Uint8Array): [number, number] | undefined {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.byteLength < 24 || view.getUint32(0) !== 0x89504e47) return undefined;
  return [view.getUint32(16), view.getUint32(20)];
}
