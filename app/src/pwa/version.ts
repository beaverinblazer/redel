/** What the version that is running is called, as its page says it; "dev" on the dev server. */
export const versionName = (page: Document = document): string =>
  page.querySelector<HTMLMetaElement>('meta[name="version"]')?.content ?? "unknown";
