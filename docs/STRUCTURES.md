# Places, buildings and what to build next

These files hold what the novels say about where the story happens, and what it would take to build it. They are the shopping list, and the kits in `src/kits` are what has been built from it. `tools/check/test_structures.py` keeps the files honest.

| File | What is in it |
| --- | --- |
| `research/scenes/<book>.json` | Every scene that matters: where (`at`, an id in locations), chapter, what happens, `weight` 1 to 5, the `state` of the place then, and what it `change`s |
| `research/locations.json` | Every place a scene happens, indoors and out, and what it needs: terrain, structures, one-offs. `in` names the building a room belongs to |
| `research/structures/<region>.json` | Named inns, palaces, gates, bridges and shops, and the ordinary house of each town. A place that changed during the books has `stages`: what stood when |
| `research/structures/ways-of-building.json` | How each people builds an ordinary house, and the `parts` its kit needs |
| `research/ruins.json` | Ruins, who built them, why the land emptied. `ruin` and `overgrown` run from 0 to 5 |
| `research/stedding.json` | What every stedding shares (`common`), then each one the novels say something about |
| `research/countryside.json` | How often a traveller meets a farm, road by road, and what lies outside city walls. `farms` is none, rare, scattered, regular or dense |
| `research/build-order.json` | What to build first. Made by `python3 tools/order/build_order.py`, never by hand |
| `research/to-build.json` | Everything still worth building, as jobs for one thread each, best first. [TO-BUILD.md](TO-BUILD.md) links to its readable page on the live site |

## Rules

- Write in our own words, as [VOICE.md](VOICE.md) asks. Never copy a sentence from a book.
- A line of looks has `basis`, `src` and, unless the basis is `book`, a `why`. They mean what they do in [PEOPLES.md](PEOPLES.md).
- `place` is an id from `world/skeleton/places.json`. Use `near` when the thing has no place of its own.
- Every inn and tavern has a `sign`. If the books don't describe it, its basis is `guess`, and its card must say so.
- A structure's `id` is also the id of its recipe in the kits. Don't rename one.
- `make.how`: `recipe` uses only its people's parts, `recipe-plus` adds the pieces in `unique`, and `one-off` is a model of its own.

## Build order

A building's value is the weight of the scenes in it, plus twice its `worth`. An ordinary house gets the scenes in the streets around it. The order takes the people whose kit gives the most value for each new part, counts those parts as made, and asks again. Within a kit, buildings with few unique pieces come first. Palaces and other one-offs are listed by value.

Take it as advice. Look in `src/kits` and `src/landmarks` first for what already exists, and mend what "Systems before detail" in [BUILD.md](BUILD.md) lists before you add more.

## Everything left to build

`research/to-build.json` is the long list. To take a job, read its `items`: `from` names our records of it with their chapters, `src` gives chapters where we have no record, `at` the places, `when` the part of the story it is true for, `builds` the gallery models that already exist. `touches` lists the folders the job works in, so that two threads don't meet in one.

- When something stands, set its `state` to `map` and its `level`, and write in `next` what would raise it one step. Delete a `next` once it is done. An item with `builds` gets its state from the script, and level 2 once its models are drawn.
- Then run `node tools/order/to_build.mjs`, which recounts the kits against the map. The release build makes the page anew. It is not kept in git: every pull request rewrote its totals, so no two merged without a conflict.
- Give any higher level only after you have looked at the thing on the map.
- An item with a `basis` is partly or wholly ours, and its card must say so. Jobs that start with `needs-` hold what no book tells of and every town needs.

## Gaps

No ordinary house is described in Arafel, Mayene, Malkier, Shara or the Sea Folk isles, and only Maradon in Saldaea. Those entries are marked as guesses. `state` lines in the scenes are the least checked part.
