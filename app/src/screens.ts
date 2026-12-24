import { LADDER_ID, UNIT_ID } from "./content/schema";

/** The four tabs, in order. */
export const SCREENS = [
  { id: "today", label: "Learn" },
  { id: "patterns", label: "Patterns" },
  { id: "progress", label: "Progress" },
  { id: "help", label: "Help" },
] as const;

export type TabId = (typeof SCREENS)[number]["id"];

/** The pages under Help, by their address (`#/help/keys`), each with its title. */
export const HELP_PAGES = {
  method: "The method",
  sounds: "Sounds of Estonian",
  grades: "Grades and when sentences come back",
  keys: "Keyboard shortcuts",
  backup: "Backup, moving and offline",
  flags: "Flagging a sentence",
  privacy: "What is sent",
  feedback: "Give feedback",
} as const;
export type HelpPage = keyof typeof HELP_PAGES;

/** Topics that once had an address of their own, and the page that holds each now. */
const MOVED_TOPICS = new Map<string, HelpPage>([
  ["pronunciation", "sounds"],
  ["schedule", "grades"],
  ["offline", "backup"],
  ["exam", "method"],
]);

const isHelpPage = (id: string): id is HelpPage => Object.hasOwn(HELP_PAGES, id);

/** Settings is reached from Learn, not from the tabs. */
export const SETTINGS_SCREEN = { id: "settings", label: "Settings" } as const;

/** Settings, opened at its Backup part. */
export const BACKUP_HASH = "#/settings/backup";

/** Grammar at a glance is reached from Patterns and Help; Patterns stays lit in the tabs. */
export const GRAMMAR_SCREEN = { id: "grammar", label: "Grammar at a glance" } as const;

/** A story, read as one text: reached from Learn and Progress, `#/story/u06-l17`. */
export const STORY_SCREEN = { id: "story", label: "Story" } as const;

export type ScreenId =
  TabId | typeof SETTINGS_SCREEN.id | typeof GRAMMAR_SCREEN.id | typeof STORY_SCREEN.id;

/** The screen a location hash names (`#/patterns/case-where` names Patterns); Learn when none. */
export function screenFromHash(hash: string): ScreenId {
  const id = hash.replace(/^#\/?/, "").split("/")[0];
  if (id === STORY_SCREEN.id && storyIdFromHash(hash) === undefined) return "today";
  return (
    [...SCREENS, SETTINGS_SCREEN, STORY_SCREEN, GRAMMAR_SCREEN].find((s) => s.id === id)?.id ??
    "today"
  );
}

/** The story ladder a hash opens (`#/story/u06-l17`), or undefined. */
export function storyIdFromHash(hash: string): string | undefined {
  const [screen, id] = hash.replace(/^#\/?/, "").split("/");
  return screen === STORY_SCREEN.id && id !== undefined && LADDER_ID.test(id) ? id : undefined;
}

export const unitHash = (unit: number) => `#/progress/u${String(unit).padStart(2, "0")}`;

/** The unit a hash opens on Progress (`#/progress/u02`), or undefined for the overview. */
export function progressUnitFromHash(hash: string): number | undefined {
  const [screen, id] = hash.replace(/^#\/?/, "").split("/");
  return screen === "progress" && id !== undefined && UNIT_ID.test(id)
    ? Number(id.slice(1))
    : undefined;
}

/** The pattern a hash opens (`#/patterns/case-where`), or undefined for the list. */
export function patternIdFromHash(hash: string): string | undefined {
  const [screen, id] = hash.replace(/^#\/?/, "").split("/");
  return screen === "patterns" && id ? decodeURIComponent(id) : undefined;
}

/** The page a hash opens under Help (`#/help/sounds`), or undefined for Help itself. */
export function helpPageFromHash(hash: string): HelpPage | undefined {
  const [screen, id] = hash.replace(/^#\/?/, "").split("/");
  if (screen !== "help" || id === undefined) return undefined;
  return isHelpPage(id) ? id : MOVED_TOPICS.get(id);
}
