# The content

The whole course as data: 160 ladders of sentences, the patterns, and a sound file for each
sentence. This page is for changing a sentence or adding one. `./redel content:check` holds almost
every rule here, and names the file, the sentence and the word when one is broken; nothing ships
that fails it.

You need Redel's tools for it: [the README](../README.md#run-it-yourself) says how to get them.

## What is where

| File                             | What it holds                                  | Written by                                                    |
| -------------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| [`curriculum.md`](curriculum.md) | The plan: units, ladders, patterns, core words | hand                                                          |
| `units/u01/u01-l01.json`         | One ladder: its sentences                      | hand                                                          |
| `units/u01/unit.json`            | The unit's part of the plan                    | `./redel content:curriculum`                                  |
| `patterns.json`                  | Every pattern                                  | `./redel content:curriculum`, except each pattern's `details` |
| `forms.json`                     | The dictionary forms of each word              | `./redel content:forms`, except its `overrides`               |
| `sounds.json`                    | The words on Help's Sounds page                | hand                                                          |
| `audio/`                         | The sound files                                | `./redel audio`                                               |

The format is defined once, in [`app/src/content/schema.ts`](../app/src/content/schema.ts), with a
line on each field. The check reads a JSON Schema made from it: after changing the format, run
`./redel content:schema`.

**Ids never change.** A learner's progress is kept by sentence id. So a corrected sentence keeps its
id, a new one takes a number the ladder has never used, and a removed one's number stays unused.

## Changing a sentence

1. Change it in its ladder file: `et`, `en`, and the parts of each word that changed.
2. `./redel content:forms` gives new words their dictionary forms. When it can't decide on them, it
   says so: add an override (below).
3. `./redel audio` fetches the sound of the new text.
4. `./redel format`, then `./redel content:check`, and fix what it names.
5. Listen to the new sound.

## A sentence

```json
{
  "id": "u01-l03-s03",
  "et": "Ma elan linnas, mitte maal.",
  "en": "I live in town, not in the country.",
  "words": [
    { "text": "Ma", "base": "mina", "parts": [{ "text": "Ma", "meaning": "I" }] },
    {
      "text": "elan",
      "base": "elama",
      "parts": [
        { "text": "ela", "meaning": "live" },
        { "text": "n", "meaning": "I", "label": ["1sg"] }
      ]
    }
  ],
  "patterns": ["pronouns", "present", "case-where"],
  "audio": "73835cb07584a774.mp3"
}
```

(The other three words are left out here.)

- **`words`** has every word of `et`, in order, without the punctuation. `base` is the word as a
  dictionary has it. A proper name takes `name: true`; a word of a fixed phrase, such as _tere
  hommikust_, takes `phrase`.
- **`parts`**, joined, spell the word exactly. Each has a `meaning` in plain English and, where it
  carries grammar, a `label`. An irregular form stays whole, with a note that says so: `koju` is one
  part, “to home (illative)”, with the note “irregular: kodu, koju”.
- **`patterns`** names every pattern the sentence uses. A sentence with a pattern of kind `R`
  (recognise only), or with more than 7 words, is never asked in Recall.
- **`notes`** holds short notes under the sentence. One with a `pattern` introduces that pattern, and
  stands on the first sentence that uses it, only there. One without tells, for example, that a known word
  has a second meaning here.
- **`alt`** lists other right wordings of the same English, for typed answers. Another word order
  within a clause and `mina` for `ma` are accepted without it.
- **`audio`** is written by `./redel audio`. Leave it out of a new sentence.

### How a meaning reads

A part that carries a case or the plural names it, in one of four shapes:

| Shape                 | When                                   | Examples                                            |
| --------------------- | -------------------------------------- | --------------------------------------------------- |
| `English (name)`      | It means an English word               | `-s` = `in (inessive)`, `-ga` = `with (comitative)` |
| `English (name, use)` | The same, with what the case does here | `jope` = `jacket (genitive, whole object)`          |
| `name (use)`          | It is only grammar                     | `-t` = `partitive (object)`                         |
| `name`                | Only grammar, nothing more to say      | `-d` = `plural`                                     |

There is one pair of parentheses, at the end. A part without a case or the plural names none: `-n` is
`I`, `-ksin` is `I would`.

### Labels

| Labels                                      | Mean                                                      |
| ------------------------------------------- | --------------------------------------------------------- |
| `sg` `pl`                                   | Singular, plural                                          |
| `nom` `gen` `part`                          | Nominative, genitive, partitive                           |
| `ill` `in` `el`                             | Into, in, out of (`ill` also for the short form, `koju`)  |
| `all` `ad` `abl`                            | Onto, on, off                                             |
| `tr` `ter` `es` `ab` `kom`                  | `-ks`, `-ni`, `-na`, `-ta`, `-ga`                         |
| `1sg` `2sg` `3sg` `1pl` `2pl` `3pl`         | Who does it                                               |
| `pres` `past` `cond` `imp` `quot`           | Present, past, conditional, imperative, reported (`-vat`) |
| `neg` `imps`                                | Negative, impersonal                                      |
| `da` `ma` `mas` `mast` `maks` `mata` `tama` | The infinitives                                           |
| `des` `nud` `tud` `v` `tav`                 | The gerund and the participles                            |
| `comp` `super`                              | Comparative, superlative                                  |
| `gi`                                        | The ending `-gi` or `-ki`                                 |

The check reads each word with [Vabamorf](https://github.com/Filosoft/vabamorf), and the labels must
fit one of its readings with that `base`. `sg`, `nom` and `pres` may be left out. The cut must be
Vabamorf's too: `kooli` + `s`, not `koo` + `lis`. A form without an ending is one part with the label.

Some of its readings are not what you would expect:

- `ma, sa, ta` have the bases `mina, sina, tema`. `me, te, nad` are their plurals, and `need` is the
  plural of `see`: they are labelled `pl`.
- `palun` (please) is `palu` + `n`, “I ask”.
- After `ei` the verb is the bare stem, labelled `neg`: `ei ela`. `pole` is `olema`, also `neg`.
- `-sid` in the past is both _you_ and _they_: label the one that the sentence means.
- `oleks` serves every person: `cond`, with or without the person.
- A comparative is a base of its own: `odavam` is `odava` + `m`, with `comp` on the `m`.
- A noun used only in the plural has its singular as the base: `püksid` has `püks`.

## Writing a new ladder

1. Its place, its title and its number of sentences come from the [curriculum map](curriculum.md).
   Change the map first if it needs changing, then run `./redel content:curriculum`.
2. Each sentence brings one new thing; the map's [principles](curriculum.md#1-principles) say what counts
   as one. A ladder with a new pattern begins as a chain of 5 to 10
   sentences, each changing one thing from the one before. A story is one connected text.
3. Write what an Estonian would say, at the level of the unit. When in doubt, simpler. Use only
   patterns that have been introduced.
4. Tag **constructions** yourself, such as the perfect or `ei` with `-nud`. From the labels alone the
   check sees an untagged ending, but not a construction.
5. Then go on as for a changed sentence, from step 2.

What the check can't tell is whether a sentence sounds natural. Have an Estonian read it if you can.

## Patterns

A pattern's title, rule, kind and place are in the [curriculum map](curriculum.md). Its longer
explanation, `details`, is written by hand in `patterns.json` and stays when the rest is written anew.
It is a list of blocks:

```json
[
  { "text": "Put `-s` (in) or `-l` (on, at) on the genitive stem: `linna-s`." },
  {
    "table": {
      "caption": "Where?",
      "head": ["", "where?"],
      "rows": [["in town", { "et": "linna-s", "base": "linn", "label": ["in"] }]]
    }
  },
  { "examples": ["u01-l03-s02", "u01-l03-s06"] }
]
```

- Estonian in a text stands in backticks. The check reads it too.
- A cell is English text, one form, or a list of forms that are read together (`ei ole`). In a form,
  a hyphen stands before each ending.
- Words and examples come from the pattern's unit or an earlier one.

**A diagram** is drawn in [`app/src/diagrams/`](../app/src/diagrams/), 320 wide, with an
`aria-label` that says everything the picture says. Add its name to `DIAGRAMS` in the schema, run
`./redel content:schema`, and give it a line above the patterns' table in
the curriculum map, such as ``- Diagram `clock`: `clock`.``: the diagram first, then its patterns.

## Dictionary forms

`forms.json` has three forms of each noun, adjective and number (`keel, keele, keelt`) and of each verb
(`rääkima, rääkida, räägin`). Vabamorf makes them. Where it gives two answers or none, choose with an
entry in `overrides`:

```json
{
  "kool": { "forms": ["kool", "kooli", "kooli"] },
  "jõulud": { "forms": ["jõulud", "jõulude", "jõule"], "note": "plural only" },
  "ära": { "note": "the word for don't: ära, ärge, no infinitives" }
}
```

An entry with only a note shows no forms. If a base has two senses with different forms, `forms` has
the more frequent one, and `words` has the forms for the words with the other: `"words": { "koorega":
["koor", "koore", "koort"] }`.

## Sound

`./redel audio` fetches what is missing from the University of Tartu's
[speech service](https://github.com/TartuNLP/text-to-speech-api), two requests at a time, and writes
each `audio` field. If it stops halfway, run it again. The files are part of the repository, so the
app itself never asks the service for anything.

- **Voices**: Mari, Kalev, Liivika and Indrek take turns, by the number in the sentence's id. So a new
  sentence never changes another one's voice.
- **A file's name** comes from its voice, speed and text, so a changed text gets a new file. Remove the
  old ones with `./redel audio:prune`, after `./redel audio`.
- **Another voice or speed** makes every file new, so every learner downloads all of the sound again.
- **After a change to the encoder**, which is not in the name, delete `content/audio/` and run
  `./redel audio`: it fetches everything anew.
- **On the Sounds page** the words of a pair share one voice, so that only the sound differs. The
  service doesn't make every contrast clear in every voice. Listen to a pair after you change it, and
  try another voice if you can't hear the difference.
