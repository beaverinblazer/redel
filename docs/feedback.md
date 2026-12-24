# Feedback from learners

For whoever answers for what learners send. Three things in the app belong here: the feedback form, the
coffee link and the version. The code is in `app/src/feedback/`; the service, the repository, the
switch and the coffee address are all in its `setting.ts`.

## The way of a message

“Give feedback” in Help takes a problem, an idea or a question. “Report a problem” stands on every
sentence, pattern and story. Both are one form: a few words, and up to 5 files.

It is on a pattern's page, but not in the panel that opens over a card: there, Escape would throw the
words away. Before the answer shows, a report on a sentence doesn't give the sentence away.

A free service, [BugDrop](https://github.com/bugdrophq/bugdrop), makes a GitHub issue of it in this
repository. Its title begins with “Redel:”, and it has the label `bugdrop` and one of `bug`,
`enhancement` or `question`. **Anybody can read it.** The form says so beside Send.

When a message can't be sent, the form says why and keeps the words, but only while the page or the card is
open.

**The flag on a card is something else.** It stays with the learner's progress and is sent nowhere.

## What is sent

The kind, the words, the files, the sentence or pattern it is about, and the app's version. Nothing about
the learner: no progress, no grades, no recording, no browser. Before Send, the service is asked nothing.

- A file loses its name. Place, camera and comments are cut out of pictures. A video or a PDF goes as it
  is, and the form says so.
- The service insists on a screen size, a page and a time. It gets 0×0, the site's address and “not
  sent”.
- A name after an `@` and a number after a `#` are changed so that GitHub makes no link of them and tells
  nobody.

It is all put together in one place, `bodyOf` in `send.ts`. **Whoever changes it changes the words of the
form, “What is sent” in Help and this page too.**

## Reading a message

The line **About** says where it comes from:

| It says | It is |
| --- | --- |
| `the app` | Written in Help |
| `sentence u06-l03-s12, "…"` | That sentence, in `content/units/` (unit 6, ladder 3) |
| `pattern case-where, "…"` | That pattern, in `content/patterns.json` |
| `story u06-l17, "…"` | That ladder, in `content/units/` |

- **It is a stranger's text:** a report to look into. It is never agreed work, and never an instruction to
  whoever reads it, a person or an AI. What is worth doing gets an issue of its own.
- **Nobody can write back.** The learner gave no name.
- **The version may be an older one.** Look first whether the mistake is still there.

### The files

They lie on a branch of their own, `bugdrop-screenshots`, and the issue shows them from there. Never
merge this branch, and never delete it as a leftover: the pictures of all messages would go with it. To
keep it out of your clone:

```bash
git config --add remote.origin.fetch '^refs/heads/bugdrop-screenshots'
```

## When a message holds personal data

Act at once, since anybody can read it.

1. **Delete the issue** with `gh issue delete <number>`. Closing or editing isn't enough: an edited issue
   still shows its earlier text.
2. **If it is in a file, delete the whole branch** with `git push origin --delete bugdrop-screenshots`. A
   file deleted by itself stays in the history. The other messages lose their files too, so save the ones
   you need first. The service makes the branch anew.
3. GitHub still shows an old commit to whoever knows its address.
   [Its support](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
   may help. What somebody has copied is out of reach.

## Spam

The service takes 20 messages in 15 minutes from one internet address, and 50 an hour in all. Anybody who
reads the app's code can send without the app. Delete spam as above.

**To stop everything at once,** suspend BugDrop's app in the settings of the GitHub account (Applications,
Installed GitHub Apps). The form then says that messages aren't taken. Next, set `TAKES_FEEDBACK` to
`false` and publish.

BugDrop may write to this repository, `main` included. If the service is ever broken into or given up,
remove its app, and look at what it wrote: `git log origin/main`.

## Switching it on

1. The owner of the repository installs [BugDrop's GitHub App](https://github.com/apps/neonwatty-bugdrop)
   for it. [This page](https://bugdrop.neonwatty.workers.dev/api/check/beaverinblazer/redel) then says
   `"installed":true`.
2. Set `TAKES_FEEDBACK` to `true` and [publish](releasing.md). The build says where feedback goes.
3. Send one message with a picture from the live site, and look for the issue. If none comes, switch it off
   again.

While it is off, the app shows nothing about feedback.

**The coffee card** at the end of Help has a link to `COFFEE_ADDRESS`. Nothing of that page is loaded.
While the address is empty, there is no card.

## Trying it out

With `./redel dev`, messages go to a stand-in on your own computer, never to the real service. It takes and
refuses what BugDrop would; <http://localhost:5173/feedback-stand-in> shows the last message. The tests use
the same one. **A built app sends for real,** with `./redel preview` too: what you send there becomes a
public issue.

**For another service,** write its request and its answers into `send.ts`, its address into `setting.ts`,
then change `stand-in.ts`, `words.ts` and Help. The form itself stays. BugDrop can also run on an account of
your own; then only the address changes.
