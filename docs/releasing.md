# Releasing

For whoever publishes Redel. The site is a folder of files on
[Cloudflare Pages](https://pages.cloudflare.com), on its free plan. Its one address is
<https://redel.beaverinblazer.site>.

## Publishing a new version

```bash
./redel deploy
```

It installs, checks the content, builds, checks the built site and uploads it. Before that:

- **Be on `main`, with everything committed,** and let `./redel check` pass. The command uploads
  whatever is checked out, and it is live at once: `--branch main` in the task only means
  “production” to Cloudflare.
- **Log in once** with `./redel wrangler login`. Instead, `CLOUDFLARE_API_TOKEN` (it may edit Pages) and
  `CLOUDFLARE_ACCOUNT_ID` can be set for one run. Neither ever goes into the repository.

Afterwards open the site and look at the end of Help: it shows the version, such as “412 · 23 December
2026”. The number counts the commits up to the one that was built. `git rev-list --count HEAD` gives
the same.

## Undoing a release

Take the change back on `main` with `git revert`, then `./redel deploy`. For the app this is a new
version like any other, and it reaches learners in the same way. Three things to keep in mind:

- **Never go back to before a raised `PROGRESS_VERSION`.** An older app refuses progress that a newer one
  has saved, and begins with an empty one. Repair forward instead.
- **Never publish a site without `sw.js`.** Learners' devices would keep the old app.
- **Sentence ids must stay,** since progress is kept by them.

## How learners get it

The app looks for a new version when it opens, and each time it comes back to the screen. It loads the
new one beside the old, then switches and reloads by itself.

- **It never interrupts.** The switch waits while a session, its summary or a story is open, and while the
  feedback form holds an unsent message, sends one or says thanks (`app/src/pwa/hold.ts`).
- **Start waits 10 seconds at most** for a new version that is loading. Whoever starts after that
  studies on the old one, and the switch comes after the session.
- **Only what changed is loaded.** Everything else is copied from the old version.

### The files

| File | Name | May be cached |
| --- | --- | --- |
| `sw.js`, the service worker | Always the same | **Never.** The version and the list of all files are inside it |
| `assets/*`, `audio/*` | Changes with the content | For good |
| The page, the icons, the rest | Always the same | Checked with the server each time |

`app/hosting/_headers` tells the host so. There is no content security policy. If you add one, it has to
allow the feedback service: `connect-src 'self' https://bugdrop.neonwatty.workers.dev`.

### Offline use

The first visit saves the app and all texts, then the sound in the background, about 70 MB. If the
connection goes, it carries on from there the next time.

- Safari asks for sound in pieces, and the host answers with the whole file. So the worker
  (`app/src/pwa/worker.ts`) cuts the pieces from its own copy.
- An app on the Home Screen of an iPhone keeps progress and files of its own, apart from Safari's. An export
  and an import join the two.
- Such an app may use as much space as Safari, and WebKit doesn't expect its rule
  that deletes unused sites after seven days to reach it
  ([storage](https://webkit.org/blog/14403/updates-to-storage-policy/),
  [seven days](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). A device
  that runs out of space can still delete everything. That is why the app reminds learners of a backup.

The dev server has no service worker. To try offline use and updates, run `./redel build` and `./redel
preview`, open the page, wait until the course is saved, stop the server and reload.

## What may go online

Only the built site, `app/dist`. `./redel check:site`, a part of `check` and of `deploy`, refuses a site

- that holds anything from `docs/` or `exam-materials/`, even under another name;
- without one of the host's files, or without a version from the whole git history;
- that search engines or shared links would read wrongly;
- over the host's limits: 20,000 files, 25 MiB for each.

## Being found

Every screen is behind a `#`, so a search engine sees one page, `app/index.html`. `check:site` holds
most of these rules.

- **It has one address.** The page names it wherever it is served, so the second address below doesn't
  compete with it.
- **It says something without JavaScript:** a heading and a few sentences, which go away as the app
  starts. Google runs the app and reads the first screen of the intro. Both must say the same.
- **It says only what is true.** The data for search engines calls Redel a free web app for education,
  no more. There are no ratings, so it claims none.
- **It stays small.** All this adds 1 kB at most.
- **The picture of a shared link** is drawn from `app/plugins/share.html` with `./redel share-picture`.

A change to `robots.txt` can take four hours to show, since Cloudflare lets browsers keep the old one.

### Registering with Google and Bing

Done once, by the owner of the domain, with their own accounts. Nothing in the repository changes.

1. **Google.** In [Search Console](https://search.google.com/search-console) add a property of the kind
   **Domain**, `beaverinblazer.site`; it covers every app under it. Google shows a TXT record. Add it in
   Cloudflare's dashboard (the domain, DNS, Records: type TXT, name `@`), then press Verify. Leave the record
   there: without it the site is no longer verified.
2. In that property, under **Sitemaps**, submit `https://redel.beaverinblazer.site/sitemap.xml`. Then paste
   `https://redel.beaverinblazer.site/` into the bar at the top, press **Test live URL** and, if the page can
   be indexed, **Request indexing**. It takes days, sometimes weeks.
3. **Bing**, which DuckDuckGo and others use too. In its [Webmaster
   Tools](https://www.bing.com/webmasters) choose **Import** from Google Search Console. It wants lasting
   access to that account; without it, add the site by hand and prove it with the DNS record that Bing shows.

## Setting it up from nothing

Only for a new account, or for a copy of your own.

1. Make an account at [Cloudflare](https://dash.cloudflare.com/sign-up). A new one may have to wait 48
   hours before it can make a Pages project.
2. Run `./redel wrangler login`.
3. Make the project. `--force` keeps Cloudflare's tool from making another kind of project:

   ```bash
   ./redel wrangler pages project create redelapp --production-branch main --force
   ```

4. Publish once. Then, in Cloudflare's dashboard, open the project and add your address under **Custom
   domains**.

For a copy of your own, change `PAGES_PROJECT` in `mise.toml`, and the project's name in step 3. Replace the
address everywhere in `app/`: `git grep redel.beaverinblazer.site app` finds it in `app/index.html`,
`app/hosting/`, `app/src/home.ts` and the tests. Then set the feedback to your own repository, or switch it
off ([feedback.md](feedback.md)): until then your learners' messages come to ours.

**Files are uploaded directly.** The host isn't connected to GitHub, and a project of this kind can't be
switched to that later.

**The project has a second address,** its own at `pages.dev`, where Redel was before. It still serves the
app, because browsers keep progress for each address and some learners have theirs there. Nothing links to
it. Learn says there where the app has moved, and that an export and an import bring the progress along.
Don't redirect it: that would lock those learners out of their progress. `check:site` refuses a site with a
`_redirects` or a `_worker.js`.
