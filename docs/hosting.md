# Hosting

Redel is a static site on Cloudflare Pages' free plan. Its one address is
<https://redel.beaverinblazer.site> (`app/src/home.ts`); every text and link names that one. No
Functions, storage or Access. The repository is not connected to Cloudflare: `./redel deploy`
uploads the built folder (Direct Upload). A Direct Upload project cannot later be switched to Git
deploys; that would be a new project.

The Pages project is called `redelapp`: Wrangler needs that name to publish. A project also has
an address of its own at `pages.dev`, and it is where Redel was before. It goes on serving the
same app, since browsers keep progress per address and some have theirs there. Nothing links to
it and nothing redirects from it (`check:site` refuses a `_redirects` file); Learn says there, in
one line that can be put away, where the app's home is and that Export and Import bring the
progress along (`app/src/pwa/Moved.tsx`).

## Setting it up again

Only for a new account or project.

1. Create a free account at <https://dash.cloudflare.com/sign-up> and verify the email. A new
   account may not be able to create a Pages project for its first 48 hours.
2. Log the tool in. A browser opens; approve it. The login is kept outside the repository.

   ```bash
   ./redel wrangler login
   ```

3. Create the project. Its name, `redelapp`, is only for Cloudflare's tool:

   ```bash
   ./redel wrangler pages project create redelapp --production-branch main --force
   ```

   `--force` (once, only here) keeps Wrangler from making a Workers project instead.

   For another name, change `PAGES_PROJECT` in `mise.toml` too.
4. Publish once (below). Then give it its address: in the dashboard, Workers & Pages → the project →
   Custom domains → Set up a custom domain → `redel.beaverinblazer.site`. Cloudflare adds the DNS
   record itself when the domain is in the same account.

## Publishing

```bash
./redel deploy
```

It needs the tool logged in (`./redel wrangler login`), or `CLOUDFLARE_API_TOKEN` (with Pages edit
rights) and `CLOUDFLARE_ACCOUNT_ID` set for that run. Neither is kept in the repository.

It installs, checks the content, builds, checks the build (`check:site`) and uploads `app/dist` as
the live site, from whatever is checked out. `--branch main` in the task means "production" to
Cloudflare, whatever the git branch is.

## What is published

Only `app/dist`. `check:site` (also part of `./redel check`) refuses a build that holds anything
from `docs/` or `exam-materials/`, by name or contents, lacks one of the host's files
(`app/hosting/`) or a version made from a whole git history (`docs/feedback.md`), breaks a rule of
[Found in a search](#found-in-a-search), or breaks the free plan's limits (20,000 files, 25 MiB
each).

## Headers

`app/hosting/_headers`:

| Path | Header | Why |
| --- | --- | --- |
| `/sw.js` (holds the version) | `Cache-Control: no-store` | a new version is seen at once |
| `/assets/*`, `/audio/*` | `max-age=31536000, immutable` | a changed file gets a new name (audio: from voice, speed and text) |

Everything else has Pages' default, checked with the server on each use. The 404 page makes a
missing file a 404 instead of the app's page.

No header keeps search engines away. There is no content security policy. One that is ever added
must let the app connect to the feedback service (`connect-src https://bugdrop.neonwatty.workers.dev`).

Pages answers a byte-range request with the whole file (200). The service worker cuts ranges from
its stored copy.

## Found in a search

The screens are behind `#`, so a search engine sees one page, `app/index.html`. `check:site` holds
the built page to these rules (`app/plugins/pageCheck.ts`, `siteCheck.ts`):

- **Listed, under one address.** `robots.txt` lets everybody in and names `sitemap.xml`, which lists
  the one page. The page's canonical address is the home one wherever it is served, so the
  project's `pages.dev` address does not compete with it. A missing page answers 404; the 404 page
  also says `noindex`, since the host answers `/404` itself with 200.
- **Something to read without JavaScript.** The page is served with a title, a description, a heading
  and a few sentences inside `#app`. Where JavaScript runs, a line in the head hides them before
  anything is drawn and `main.tsx` takes them away as the app starts, so nobody sees or hears
  them twice. Google runs the app and lists what that shows a newcomer: the intro's first screen.
  Keep both true, and saying the same.
- **Shared links.** Open Graph and X tags, with `app/hosting/share.png` (1200 by 630), drawn by
  `./redel share-picture` from `app/plugins/share.html`.
- **Only what is true.** The JSON-LD says that it is a free web app for education and nothing more:
  without ratings Google shows no stars for it, and Redel has none to show.
- **Small, and nobody told.** The page is at most 1 kB bigger, compressed, than an empty one. Nothing
  loads from other sites. The worker does not store the host's files.

After a deploy, `https://redel.beaverinblazer.site/robots.txt` may be the old one for up to four
hours: Cloudflare lets browsers and crawlers keep it that long.

### Registering with Google and Bing

Once, by the owner, with their own accounts. Nothing in the app or the repository changes.

1. **Google.** Open <https://search.google.com/search-console>, Add property, **Domain**,
   `beaverinblazer.site`. This covers every app under the domain. Google shows a TXT record: add it
   in the Cloudflare dashboard (the domain → DNS → Records → Add record: type TXT, name `@`, the
   text as the content), go back and press Verify. Keep the record; without it the site is no
   longer verified.
2. In that property: **Sitemaps** → enter `https://redel.beaverinblazer.site/sitemap.xml` → Submit.
   Then paste `https://redel.beaverinblazer.site/` into the bar at the top (URL inspection), press
   **Test live URL**, and if it can be indexed, **Request indexing**. It takes days, sometimes weeks.
3. **Bing** (also behind DuckDuckGo and others). Open <https://www.bing.com/webmasters>, sign in and
   choose **Import** from Google Search Console: it brings the site and its sitemaps along without
   another check. It needs lasting access to the Search Console account; without that, add the
   site by hand and prove it with the DNS record Bing shows.
