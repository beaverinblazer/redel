# Redel

**Learn Estonian from zero to B1, one sentence at a time: <https://redel.beaverinblazer.site>**

_Redel_ is Estonian for ladder. You learn through whole sentences, never through lists of words, and each
sentence brings one new thing. Tap any word to see what it is made of: `koolis` is `kooli` (school) + `-s`
(in). It is for anybody who learns Estonian, and it leads up to the level of the state exam B1, the one that
citizenship asks for.

It is free and needs no account. Your progress stays in your browser, and after the first visit it works
offline.

<p>
  <img src="docs/screenshots/learn.webp" width="250" alt="The Learn screen: unit 2, ladder 6 of 9, with 52 cards today, about 16 minutes, and one button, Start. Under it the day: 42 reviews and 10 new sentences.">
  <img src="docs/screenshots/card.webp" width="250" alt="A card: “Mari elab esimesel korrusel, mina teisel.” with its English. The word “esimesel” is open and shows its parts: esimese, first, and -l, at or on. Below are the answers Again, Good and Easy.">
  <img src="docs/screenshots/progress.webp" width="250" alt="The Progress screen: 110 of 182 sentences learned in unit 2, 361 words met, 4 days in a row, and a bar for each unit.">
</p>

## What a day looks like

Press **Start**, and Redel leads you through the day:

- **Reviews.** Sentences you have met come back after longer and longer times. First you read them, then you
  only hear them, and in the end you say or type them yourself.
- **New sentences,** ten a day unless you choose another number. A new ending or rule is explained once,
  where you first meet it.
- **A story** at the end of each unit, made of sentences you know by then.

In the first month that is about 40 cards a day, later about 100. There are 3,700 sentences in 12 units,
from “Tere!” to a phone call with an office. With ten new ones a day and no day missed, you have met them all
after about a year.

Redel doesn't practise the exam's own tasks, and nobody talks with you or corrects your texts.
[How it works](docs/how-it-works.md) says more about the method and its limits.

The app shows how to install it on a phone when you first open it there. Backups and moving to another device
are in its **Help**.

## Something is wrong, or missing?

The sentences were written with AI and the voices are synthetic, so some will sound odd to an Estonian. Please
say so: “Report a problem” is on every sentence, and “Give feedback” is in Help. Both need no account, and
make a public issue here. You can also [open an issue](https://github.com/beaverinblazer/redel/issues)
yourself.

## Run it yourself

You need git and [mise](https://mise.jdx.dev), which fetches everything else in the right version. On a Mac
with [Homebrew](https://brew.sh):

```bash
brew install mise
git clone https://github.com/beaverinblazer/redel.git
cd redel
./redel setup
./redel dev
```

Then open <http://localhost:5173>. If the setup can't verify a download, run `brew upgrade mise` and try
again; don't turn that check off.

`./redel` alone lists every command. `./redel check` runs all checks and tests.

## Read more

| Page                                 | For whom                                                                    |
| ------------------------------------ | --------------------------------------------------------------------------- |
| [How it works](docs/how-it-works.md) | You want to know the method, its reasons, and how the content is kept right |
| [The content](content/README.md)     | You want to correct a sentence or write one                                 |
| [The code](docs/development.md)      | You want to change the app                                                  |
| [Releasing](docs/releasing.md)       | You put a new version online                                                |
| [Feedback](docs/feedback.md)         | You look after the messages that learners send                              |

The app is a static site made with Preact and TypeScript. It has no server and no database.
[`CLAUDE.md`](CLAUDE.md) has the working rules for AI coding sessions in this repository.
