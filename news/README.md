# What's new

Every change that a visitor can see gets a small file of its own here, so that two threads never edit the same one. Publishing puts them in the "What's new" panel and in the notes of the release. They are kept out of `world/`, so a note never causes a new bake.

Name it `<date>-<topic>.json`. Within a release, the last name comes first.

```json
{ "note": "The roads have learned the lie of the land, and take the steep places in zigzags.", "at": ["spine", "jangai-pass"] }
```

- `note`: a sentence or two about what there is to see, in the storyteller's voice of [VOICE.md](../docs/VOICE.md), with 260 characters at the most. Leave out files, tools and the people who work on it. If the thing shown is a guess, say so, in a new way each time.
- `at`: ids of areas or places it is about, so that a press on the note flies there. Leave it out for the whole map.
- `release`: only for a change that went out without a note. Otherwise leave it out: publishing numbers the note by itself. Changing a note's text makes it new again.

Write one in the same pull request as the change, once people can see it on the map. Research gets none, and neither does work that is only in the gallery or a repair nobody would notice.
