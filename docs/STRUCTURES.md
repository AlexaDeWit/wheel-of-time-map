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

## Gaps

No ordinary house is described in Arafel, Mayene, Malkier, Shara or the Sea Folk isles, and only Maradon in Saldaea. Those entries are marked as guesses. `state` lines in the scenes are the least checked part.
