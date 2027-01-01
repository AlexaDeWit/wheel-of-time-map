# What's new

One small file for each change that a visitor can see, so that two threads never edit the same one. Publishing puts them in the "What's new" panel and in the notes of the release. They are not part of `world/`, so a note never causes a new bake.

Name it `<date>-<topic>.json`. Within a release, the last name comes first.

```json
{ "note": "Roads wind through the mountains instead of cutting straight over them.", "at": ["spine", "jangai-pass"] }
```

- `note`: one or two plain sentences about what one sees now, in our own words. No names of files, tools or people who work on it. Say so if the thing shown is a guess.
- `at`: ids of areas or places it is about, so that a press on the note flies there. Leave it out for the whole map.
- `release`: only for a change that went out without a note. Otherwise leave it out: publishing numbers the note by itself. Changing a note's text makes it new again.

Write one in the same pull request as the change, once people can see it on the map. Work that stands only in the gallery, research and repairs nobody would notice get none.
