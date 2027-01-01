# From `world/` to the map

`npm run bake` turns `world/` into `public/world/`: height tiles and `world.json`. It ends by checking the result and fails if anything is wrong. The result isn't in git. The same input always gives the same files, so bake it again instead of copying it about.

| Command | Does |
|---|---|
| `npm run bake -- --max-zoom 2` | A coarse world in under a minute |
| `python3 tools/bake/preview.py out/p.png --box X0 Y0 X1 Y1 --names` | A shaded picture of any box, without baking |
| `python3 tools/check/world.py` | Checks what is baked, again |
| `python3 tools/check/world.py --against OLD/world.json --target ID` | Also checks that no place outside that area or place moved |

`npm run check` bakes the two coarsest levels and checks them.

## Input

`world/skeleton/` holds `geometry.json`, `places.json`, `lines.json`, `regions.json` and `meta.json`. An area adds `world/areas/<id>/area.json` (an `Area`) and any of the first four. A spot adds `spots/<place-id>/spot.json` (a `Spot`) and `geometry.json`, which can't hold rivers or lakes yet. Places, lines and regions have the shapes in `src/contracts.ts`; the bake fills in heights.

`geometry.json` is `{"format": 1, "features": [...]}`. Each feature has `id` and `kind`:

| `kind` | Fields |
|---|---|
| `land` | `ring`. `hole: true` cuts water out of land. `rough` (0.28) is how ragged the coast is |
| `lake` | `ring`, optional `elevFt` |
| `range` | `type` mountains or hills, `path` of `[x, y, peakFt, halfWidthMiles]` |
| `peak` | `pos`, `elevFt`, `radiusMiles`, optional `crater` |
| `pass` | `pos`, `elevFt`, optional `radiusMiles` and `path`. Cuts a notch through the nearest range, which dips towards it, or along `path` |
| `river` | `path` of `[x, y, widthMiles]` from source to mouth, `into` for the river it joins. An arm may start on another river |
| `cliff` | `path`, `dropFt`. The low side is on the right of travel. Two with one id are the walls of a trench |
| `ground` | `ring`, `biome`, `trees` 0 to 1, `edgeMiles`. Later ones win |
| `upland` | `ring`, `elevFt`, `edgeMiles` |

Points can be coarse. Coasts, rivers and ground edges are smoothed and roughened, gently near places. Roads pass through every given point and wander between them. Rivers and lakes go into `world.json` exactly as carved: a lake region takes the rings of the lakes named after it (`thousand-lakes-3` belongs to `thousand-lakes`). Rivers need no heights: each bed is made to fall all the way, its valley is cut to fit, and land beside it that would lie lower is raised. A lake region also gets `levelsFt`, the height of the water in each ring. `tools/check/world.py` fails if a river stands above the land beside it. Small islands without a ring, and places that a rough coast would drown, get a little land.

## Peoples

How people live is not in `world/`, and the bake doesn't read it. It is in `research/peoples/`, described in `PEOPLES.md`. A record finds its places by `culture` first and then by `region`, as in `places.json`, or by a place id for the odd one out. So a place with the wrong `culture` gets the wrong buildings and the wrong way of life. Ruins whose builders are gone get none.

## Mountains

`tools/bake/ranges.py` works out each range on its own grid before any tile is drawn: the ground rises along a belt while streams cut it down. Crests, spurs, side valleys and foothills come out of that. `path` says where a range runs, how high and how wide. The crest wanders off it by up to about half the width. Rivers in `geometry.json` cut through or rise in the range, a `pass` makes it dip, and towns and stedding in it lie in valleys. Their courses come from the books. The shape of each valley is invention.

Results are kept in `out/ranges`, so only the first bake after a change to a range is slow (about a minute).

## Rules for changing `tools/bake`

- Height is a pure function of position and sample spacing. Never let a value depend on which other points are being asked for, such as a maximum over the tile. The check for matching tile edges exists because this happened.
- All noise goes through `noise.py`, which repeats at the seam and drops detail too fine for the spacing. That is why coarse tiles are smooth, and why the same point can differ a little between zoom levels.
- Ground that the bake decides by itself, such as thickets, farmland near towns and the snow line, is invention. `guess` in the tiles says how far a point is from a well-sourced place.
