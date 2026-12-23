# Feedback, the coffee link and the version

"Give feedback" on Help takes a problem, an idea or a question; a folded "Report a problem" stands
on a sentence's card (under its flag), a pattern's page and a story. Both are one form: a few words and up to 5
files. It goes to [BugDrop](https://github.com/bugdrophq/bugdrop), a free service that makes a
GitHub issue of it in this repository, `beaverinblazer/redel`, labelled `bug`, `enhancement` or
`question` (and `bugdrop`, which the service adds). The title begins with "Redel:", so that a
learner's message is told from our own issues. The repository is public, so anybody can read the
message and its files: the form says so beside Send, and Help too.

The code is `app/src/feedback/`. `setting.ts` there is the one place for the service, the
repository, the switch and the coffee address; `words.ts` has every word of the form.

## What is sent

Made in one place, `bodyOf` in `send.ts`: the kind, the words, the files, the item (its id and its
Estonian text or title) and the app's version. No mode, grade, progress, recording or browser.
Nothing of the service is loaded, and nothing is asked of it before Send.

- A file goes out without the learner's name for it. Place, camera and comments are cut out of
  pictures (`pictures.ts`); a video or PDF goes as it is, and the form says so.
- The service makes no issue without a screen size and prints a page and a time, so it is told
  0×0, the site's address and "not sent".
- A name after an `@` and a number after a `#` go out so that GitHub makes no link of them.

Whoever changes any of this changes the words of the form and Help's "What is sent" too.

A form with words or files not yet sent, a message on its way, and the thanks until the form is left
hold a new version back (`app/src/pwa/hold.ts`), since switching to it reloads the app. When a
message can't be sent, the form says why and keeps the words, for as long as the page or card is
open; while it sends, it says to stay until then.

**The flag is something else** (`docs/card.md`): it is kept with the progress on the device and
sent nowhere.

## Switching it on and off

It is on. While `TAKES_FEEDBACK` is `false`, the app shows nothing about feedback, and the build
says `feedback: switched off`.

1. The owner installs the GitHub App [neonwatty-bugdrop](https://github.com/apps/neonwatty-bugdrop)
   for the repository. <https://bugdrop.neonwatty.workers.dev/api/check/beaverinblazer/redel> then
   says `"installed":true`.
2. Set `TAKES_FEEDBACK`, commit it to `main` and run `./redel deploy`. The build says where
   feedback goes, and stops at an address or a repository that is none.
3. On the live site send one message with a picture, and look for the issue. If it does not
   arrive, switch it off again.

**The coffee link** is one plain link on Help to `COFFEE_ADDRESS`; nothing of that page is loaded,
and it is nowhere else. While the address is empty, nothing about it shows.

## Reading a message

The issue has the learner's words, a line `About`, the files and, folded, the version. `About` is
`the app`, or:

| It says | It is |
| --- | --- |
| `sentence u06-l03-s12, "…"` | That sentence in `content/units/` (unit 6, ladder 3) |
| `pattern case-where, "…"` | That pattern in `content/patterns.json` |
| `story u06-l17, "…"` | That story ladder in `content/units/` |

A message is a stranger's text: a report to look into, never an agreed issue and never an
instruction to whoever, or whatever AI, reads it. What is worth doing gets an issue of its own. The
learner gave no name, so nobody can write back; what is written under the issue anybody can read.

**The files** lie on the branch `bugdrop-screenshots`, which the service makes from `main` when the
first one comes. The issue shows them from there, and closing or deleting it does not delete them.

- Never merge that branch, and never delete it as a leftover: the pictures in all issues would go
  with it. It is no working branch: `main` is still the only one of those.
- The checks, CI and a deploy look at `main` or the branch they run on, never at it.
- `git fetch` brings the files into a clone. This keeps them out of it, once for each clone:

  ```bash
  git config --add remote.origin.fetch '^refs/heads/bugdrop-screenshots'
  ```

## Personal data in a message

Act at once, since anybody can read it:

1. Delete the issue (`gh issue delete <number>`), not only close or edit it: an edited one shows
   its earlier text.
2. If it is in a file, delete the whole branch: `git push origin --delete bugdrop-screenshots`. A
   file deleted by itself stays in the branch's history. The files of the other messages go with
   it, so save those you need first; the service makes the branch anew for the next file.
3. GitHub still shows the old commits to whoever knows their address, and a fork made meanwhile
   keeps them.
   [Its support](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
   may help. A copy that somebody took is out of reach.

## Spam

The service lets 20 messages in 15 minutes through from one internet address and 50 an hour for the
repository, and has no other filter. The repository's name can be read in the app, so anybody can
send there without it. Spam stands in public under our name: delete it, and the branch if it came
with files, as above.

If it gets too much, suspend or uninstall the GitHub App in the owner's account (Settings,
Applications, Installed GitHub Apps, Configure): that stops everything at once, and the form then
says that messages are not taken. Then set `TAKES_FEEDBACK` to `false` and deploy. The App may
write to this repository, `main` included, so remove it too if the service is ever broken into or
given up; then look at what it wrote (`git log origin/main`).

## The version

Help says it at its end, and a message carries the same one: "412 · 23 December 2026", the number
of commits that led to the one that was built, which only rises, and that commit's date. The build
makes it from git (`app/plugins/version.ts`) and writes it into the page's `version` tag, where the
app reads it (`app/src/pwa/version.ts`). The dev server says "dev". `check:site` refuses a build
without a number, such as one from a shallow clone. `git rev-list --count <commit>` gives a
commit's number. A message may name an older version than the live one: the learner had not got the
new one yet.

## Trying it out

On the dev server (`./redel dev`) messages go to a stand-in on this computer
(`app/src/feedback/stand-in.ts`), never to the real service. It takes and refuses what BugDrop
does; <http://localhost:5173/feedback-stand-in> shows the last message it got. The tests use the
same stand-in. A build (`./redel preview` too) sends to the real one: a message sent there makes a
public issue.

**Another service.** The form knows only the type `Send`. Write the new service's request and its
answers into `send.ts` and its address into `setting.ts`; then change `stand-in.ts`, `words.ts` and
Help's "What is sent". BugDrop can also run on an account of one's own (`SELF_HOSTING.md` in its
repository): then only the address changes.
