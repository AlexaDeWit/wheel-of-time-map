# Shared format, version 1

Added 31 Dec: `fills`, for details the books leave open (see "Fills"). It is optional, so existing files stay valid.

Changed 31 Dec: the unit is the book mile of 6,000 feet, and leagues and statute miles are recorded as printed.

For every research and build thread. Fields marked **required** must be there. Leave anything else out when you don't know it. Extra fields are fine. Never invent a value to fill a field: a missing value is useful, a made-up one is not.

Peoples have their own, simpler records in `research/peoples/`: see `PEOPLES.md`. Scenes, buildings, ruins and the countryside have theirs too: see `STRUCTURES.md`.

Journeys have theirs in `research/journeys/`: see the end of this page.

## Coordinates

- One flat plane for the whole world, in **book miles**. `x` grows east, `y` grows north. `pos` is `[x, y]`.
- **A book mile is 6,000 feet** (1,000 spans; about 1.136 modern miles), and a league is 4 book miles. Record miles and leagues from the novels as printed. For a figure that comes from a globe or modern-Earth measure, such as a world-map scale, record it as printed and add `"unit": "statute-mile"`. Give leagues as `"leagues": n`; don't convert.
- **Origin `[0, 0]` is the White Tower in Tar Valon.** West and south are negative.
- `elev` is height above sea level in **feet**.
- The plane is world-wide: Seanchan, Shara and the Land of Madmen use the same axes. No second origin, no per-continent grid. Any curvature is a display matter for the viewer.
- **You do not have to work out `pos`.** Record `rel` (below) and the build solves positions from all of them together. Give `pos` only if you have a reasoned estimate, and always with `pos_err`, your honest uncertainty in miles.

## Files

Each file is JSON: `{"format": 1, "source_thread": "...", "features": [...], "distances": [...], "conflicts": [...]}`. `distances` and `conflicts` are optional.

- `id` is lower-case, hyphenated, without "the" and apostrophes: `tar-valon`, `mountains-of-mist`, `emonds-field`, `al-cair-dal`. Use the commonest book name. If two features share a name, add the kind: `tear` (nation), `tear-city`; `cairhien`, `cairhien-city`; `illian`, `illian-city`.
- Refer to a feature you have not recorded yourself by the id it would get under this rule. Another file will probably define it.
- If two files describe the same `id`, the build merges them. Record what you found even if another thread may have it.

## Feature

```json
{
  "id": "whitebridge",
  "name": "Whitebridge",
  "aliases": [],
  "kind": "place",
  "type": "town",
  "region": "andor",
  "importance": 3,
  "status": "inhabited",
  "rel": [
    {"to": "river-arinelle", "how": "on"},
    {"to": "caemlyn", "how": "direction", "dir": "W", "stated": true, "src": [{"book": "EotW", "ch": 26}]}
  ],
  "terrain": "river crossing among low hills",
  "look": "A high, white, seamless bridge that looks like glass and is never slippery.",
  "landmarks": [{"name": "the White Bridge", "look": "..."}],
  "src": [{"book": "EotW", "ch": 26, "note": "arrival by boat"}],
  "confidence": "high",
  "stated": true
}
```

**Required:** `id`, `name`, `kind`, `type`, `src`, `confidence`, `stated`.

| Field | Values |
|---|---|
| `kind` | `place` (a point), `region` (an area), `line` (river, road, coast), `range` (mountains) |
| `type` for places | `city` `town` `village` `farm` `inn` `fortress` `ruin` `stedding` `waygate` `portal-stone` `pass` `peak` `island` `monument` `battlefield` `other` |
| `type` for regions | `nation` `former-nation` `continent` `ocean` `sea` `bay` `lake` `forest` `swamp` `desert` `plain` `hills` `blight` `island-group` `other` |
| `type` for lines | `river` `road` `coast` `cliff` `wall` `border` `other` |
| `type` for ranges | `mountains` `hills` |
| `region` | id of the smallest nation or area containing it |
| `importance` | 1 world landmark, 2 nation or capital, 3 major town, 4 named village, 5 passing mention. Drives when labels appear |
| `status` | `inhabited` `ruined` `abandoned` `destroyed` `unknown` |
| `confidence` | `high` several passages or one explicit one; `medium` one loose passage; `low` guess |
| `stated` | `true` if the text says it, `false` if inferred |

The map opens on the day before Bel Tine, 998 NE, and time can move on from there: see [TIME.md](TIME.md). Describe a place as it is **then**. Put later changes in `"changes": [{"what": "...", "src": [...]}]` instead of overwriting the starting look.

## `rel`: position relative to something else

`how` is one of: `direction` (with `dir`: N, NNE, NE, ENE, ...), `on`, `in`, `near`, `between` (then `to` is a list of two ids), `upstream`, `downstream`, `mouth`, `source`, `north-end`, `south-end`, `borders`.
Optional on any of them: `dir`, `miles`, `miles_range` `[low, high]`, `days` with `mode`, `stated`, `src`, `note`. Directions are read as "this feature is `dir` **of** `to`".

## Lines and ranges

`path` is an ordered list of ids, `[x, y]` pairs, or `{"near": "id", "dir": "S", "miles": 20}`. A river runs **source to mouth**. Also useful: `"width": "a mile across at Tar Valon"`, `"tributary_of": "river-erinin"`, `"character": "slow, silty, shoals"`. For ranges: `"spread_miles"`, `"peak_elev"`, `"snowline": "year-round" | "winter" | "none"`, `"passes": [ids]`.

## Regions

`outline` is an ordered ring written like `path`, or omit it and give `bounds`: `{"N": "id", "E": "id", "S": "id", "W": "id"}`. Also useful: `climate`, `ground` (soil, vegetation, farming), `towns` (ids), `architecture`, `banner`. Architecture belongs here once instead of on every town.

## Distances

```json
{"from": "tar-valon", "to": "caemlyn", "miles": null, "miles_range": null,
 "days": 0, "mode": "horse", "route": "road", "conditions": "", "dir": null,
 "stated": true, "confidence": "medium", "src": [{"book": "TGH", "ch": 0}]}
```

(The zeros above only show the shape.) `mode`: `foot` `horse` `hard-ride` `wagon` `army` `riverboat` `ship` `flight`. `route`: `road` `trail` `cross-country` `river` `sea` `straight`. Give the raw days from the book. Do not convert days to miles: the build uses one conversion table for everything. Travel by the One Power, the Ways or Portal Stones gives no distance.

## Sources

`{"book": "...", "ch": 26, "note": "..."}`. `ch` is a number, `"prologue"`, `"epilogue"` or `"glossary"`. If you only know the book, omit `ch`. Never guess a chapter number. If a fact comes from a secondary source such as a wiki or an interview, add `"via": "url"`; if you recall it but could not check it, add `"via": "recall"` and use at most `medium` confidence.

Book codes: `NS` `EotW` `TGH` `TDR` `TSR` `TFoH` `LoC` `ACoS` `TPoD` `WH` `CoT` `KoD` `TGS` `ToM` `AMoL`, plus `World` (*The World of Robert Jordan's The Wheel of Time*), `Companion`, `Map` (a map printed in a book), `RJ` (an author interview, with `via`). The TV series is never a source.

## Fills

Books only describe what the story needs. A lived-in place needs more, and real history can supply it. Put such details in `fills` on the feature, never in `look`, `terrain` or `src`:

```json
"fills": [{"what": "Long, narrow house plots run back from the green to a shared lane.",
           "why": "Suits an unwalled farming village with no lord.",
           "basis": "history",
           "src": [{"work": "title", "author": "name", "url": "https://...", "note": "what it says"}]}]
```

`basis` is `history` (modelled on real places or scholarship, `src` required) or `guess` (judgement only), or `inferred` (worked out from the books, with `src` naming them as on a feature). List only sources actually read. A fill may never contradict the books. If a later book fact disagrees, the fill goes.

## Conflicts

`{"about": "id", "claim_a": "...", "src_a": [...], "claim_b": "...", "src_b": [...], "suggest": "..."}`. Text beats maps; an explicit figure beats an impression; Robert Jordan's own words beat secondary books.

## Wording

Write `look` and `terrain` in your own words. Keep any quotation under about 15 words. Do not trace or copy published map artwork: we record facts and draw our own map.

## Journeys

`research/journeys/<book>.json` follows the travellers through one novel, for routes that can be flown and a map that changes with the story. The map shows them when someone asks: see "Journeys" in `ENGINE.md`. A new file appears there by itself. `npm run check:tools` checks them.

- A **journey** is one group on one way: `who`, and its `stops` in order. When a group splits, each part is a new journey, `from` the one before. Journeys with the same `order` happen side by side.
- A **stop** has `at`, a place id, or `near`, one or more ids, when the books don't say where. Never turn a `near` into a point without showing that it is a guess. The id can also be a line, a river or a region, such as `braem-wood`: use `near` for those.
- `days` is `[fewest, most]` from arriving at the stop before to arriving at this one, nights spent there included, and 0 is the same day or night. Leave it out when nothing supports a number, and say in `reckoned` how it was worked out if the book gives none. `after` says how the books put it, in our own words, and `by` how they travelled. `dream` is for someone who goes through the World of Dreams in the flesh. A dream visit that leaves the body behind is no stop.
- `basis` is `book`, or `inferred` with a `why`. Give the chapters actually read.
- `who` on a stop means only they went there. Someone who came only part of the way, such as "Nynaeve, from Baerlon", must be missing from the `who` of every stop they didn't make, or the map will say they were there. Name people the same way throughout a book: the map offers each name to choose from, and reads "Nynaeve, from Baerlon" as Nynaeve. Groups without a name, such as "his drivers", are left out.
- `spoils` is the book a reader must have finished before seeing it. A stop whose place only a later book names has its own.
- `doubts` lists where a journey and the map disagree. Settle one by moving the place in its own change, then take it off the list.
