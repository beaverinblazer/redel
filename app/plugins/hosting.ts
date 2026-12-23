import { cpSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

export const HOSTING_DIR = fileURLToPath(new URL("../hosting", import.meta.url));

/** The page without its comments and indentation, which every visitor would load. */
export const smallPage = (html: string): string =>
  html.replace(/<!--.*?-->/gs, "").replace(/\n\s+/g, "\n");

/** Makes the page small and adds the host's files to the build, outside public/ so the service worker does not store them. */
export function hosting(): Plugin {
  let outDir = "dist";
  return {
    name: "redel-hosting",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: { order: "post", handler: smallPage },
    closeBundle() {
      cpSync(HOSTING_DIR, outDir, { recursive: true });
    },
  };
}
