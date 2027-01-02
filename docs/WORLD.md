# From `world/` to the map

`npm run bake` turns `world/` into `public/world/`: height tiles and `world.json`. It ends by checking the result and fails if anything is wrong. The result isn't in git. The same input always gives the same files, so bake it again instead of copying it about.

| Command | Does |
|---|---|
| `npm run bake -- --max-zoom 2` | A coarse world in under a minute |
| `npm run bake -- --fresh` | Bakes all of it again, and uses nothing from earlier bakes |
| `npm run bake -- --tidy` | Afterwards throws out what this world has no use for from `out/kept` |
| `python3 tools/bake/preview.py out/p.png --box X0 Y0 X1 Y1 --names` | A shaded picture of any box, without baking |
| `npm run harbours` | Lays out the docks and ships of the baked world again |
| `npm run towns` | Lays out every town ahead of time, for a release: see Towns laid out ahead |
| `npm run roads` | Lays the roads of the baked world again. About 4 minutes if all of them have changed |
| `python3 tools/check/world.py` | Checks what is baked, again |
| `python3 tools/check/world.py --against OLD/world.json --target ID` | Also checks that no place outside that area or place moved |

`npm run check` bakes the two coarsest levels and checks them.

## What one bake leaves for the next

Most changes touch a corner of the world, so a bake keeps what it worked out in `out/kept` and next time makes only what comes out differently. Change the words on a card and no tile is drawn. Move a village, and the tiles round it are drawn again, along with the roads that cross them.

Nobody keeps a list of what depends on what, because sooner or later somebody would forget to add to it, and an old tile would turn up on a new map. Each piece goes by a hash of everything it was made from instead:

- **Tiles.** `tools/bake/near.py` cuts out the part of the world that can reach a tile, and the tile is drawn from that part and nothing else. Its name is a hash of the part, the code, the packages and the way the machine rounds. If you give `Field` something new to draw from, add it to `_field` in `near.py`. Until you do, the bake stops with an error.
- **Mountains and low country.** These go by the lines, or the relief and the rivers, that their streams start out from.
- **Roads, harbours and fishing grounds.** While one is laid, `tools/roads/kept.ts` writes down every piece of ground that was looked at. It's used again only if all of those are still the same.

A change to the code in `tools/bake` draws every tile again, though one to its comments doesn't. Roads, harbours and fishing grounds follow the code that they run: `tools/roads/run.mjs` bundles it the way a page is bundled, which leaves out whatever isn't used, and takes a hash of the rest. So a new tower on a landmark lays no road again, and a wider ground under it does.

As a safeguard, one piece in 25 is made again all the same and compared with the one that was kept. If they differ, or if `tools/check/world.py` finds a fault in a world with old pieces in it, those pieces are thrown out and the work is done over.

## Input

`world/skeleton/` holds `geometry.json`, `places.json`, `lines.json`, `regions.json` and `meta.json`. An area adds `world/areas/<id>/area.json` (an `Area`) and any of the first four. A spot adds `spots/<place-id>/spot.json` (a `Spot`) and `geometry.json`, which can't hold rivers or lakes yet. Places, lines and regions have the shapes in `src/contracts.ts`; the bake fills in heights.

`geometry.json` is `{"format": 1, "features": [...]}`. Each feature has `id` and `kind`:

| `kind` | Fields |
|---|---|
| `land` | `ring`, coarse: see Coasts. `hole: true` cuts water out of land. `rough` (0.28) is how ragged the coast is |
| `lake` | `ring`, optional `elevFt`. `exact` keeps the ring as it is, where others are roughened and thinned out |
| `range` | `type` mountains or hills, `path` of `[x, y, peakFt, halfWidthMiles]`, optional `spurs` of `[left, right]`, 0 to 1, and `bare` of `{pos, miles}`: see Mountains |
| `peak` | `pos`, `elevFt`, `radiusMiles`, optional `crater` |
| `pass` | `pos`, `elevFt`, optional `radiusMiles` and `path`. Cuts a notch through the nearest range, which dips towards it, or along `path` |
| `river` | `path` of `[x, y, widthMiles]` from source to mouth, `into` for the river it joins. An arm may start on another river |
| `cliff` | `path`, `dropFt`. The low side is on the right of travel. Two with one id are the walls of a trench |
| `ground` | `ring`, `biome`, `trees` 0 to 1, `edgeMiles`, optional `relief` in feet from valley floor to crest. Later ones win |
| `upland` | `ring`, `elevFt`, `edgeMiles` |

Points can be coarse. Coasts, rivers and ground edges are smoothed and roughened, gently near places. Roads pass through every given place: see Roads. Rivers and lakes go into `world.json` exactly as carved: a lake region takes the rings of the lakes named after it (`thousand-lakes-3` belongs to `thousand-lakes`). Rivers need no heights: each bed is made to fall all the way, its valley is cut to fit, and land beside it that would lie lower is raised. A lake region also gets `levelsFt`, the height of the water in each ring. `tools/check/world.py` fails if a river stands above the land beside it. Small islands without a ring, and places that a rough coast would drown, get a little land.

## Peoples

`world/farming.json` gives each region its crops. See "Farmland" in `ENGINE.md`.

`world/trees.json` gives each region its trees. The bake doesn't read it: the map does, by the ids in `regions.json`. See "Towns and trees" in `ENGINE.md`.

`world/undergrowth.json` does the same for grass, ferns, brambles and the like, by kind of ground and for a few regions. Each entry says whether it is told in the books, inferred or a guess.

How people live is not in `world/`, and the bake doesn't read it. It is in `research/peoples/`, described in `PEOPLES.md`. A record finds its places by `culture` first and then by `region`, as in `places.json`, or by a place id for the odd one out. So a place with the wrong `culture` gets the wrong buildings and the wrong way of life. Ruins whose builders are gone get none.

## Coasts

The `ring` of a `land` gives its broad shape: how many gulfs, capes and arms, and where. `tools/solve/coasts.py` turns it into a coast such as a real one and writes `world/skeleton/coasts.json`, which the bake uses in its place. Land without an entry there, such as the ice, is only roughened. The script takes about three minutes. The bake stops if the skeleton has changed since it was run.

Near the drawn line, land is carried on out to sea and worn by rain into ridges and valleys, as for the mountains. Then the sea rises. Valleys become bays, ridges become headlands and islands. Waves close small bays on low coasts and build barrier islands with lagoons. The line stays as drawn near towns and cliffs, and no road or river is drowned. The middle of every drawn island stays land, and lands that were drawn apart stay apart.

How far all this goes depends on the kind of coast, in `KINDS`. `COASTS` in `tools/solve/design.py` says where the books call for one: the unbroken cliffs of World's End, the reefs and islets of the Shadow Coast and Windbiter's Finger, the dark cliffs of Toman Head. Each has its basis and reason. Elsewhere mountains by the sea give drowned valleys, or fjords in the far north and south, and low country gives bays and beaches. Every single bay, islet and lagoon is our invention.

Where a city's own plan shows how its harbour lies, draw that stretch of shore point by point in `SHORES` in `tools/solve/design.py`. It takes the place of what was made between its two ends, and the bake hardly roughens it. Ebou Dar's bay is the first. Give such a port `"sea": true` in `world/harbours.json`, so that the town stays where it is and its docks go on that shore.

To look at one land and leave `coasts.json` alone: `python3 tools/solve/coasts.py --only westlands --picture out/coast.png --box -2000 -1950 -900 -1150`. Its rings land beside the picture.

## Seanchan

The 1997 guide says that Seanchan is about 4,000 leagues from north to south and 1,500 wide (chapter 15). That is 16,000 book miles on a world that measures 10,950 from pole to pole, so the length can't be true. What the figure is there to say can be kept:

- **Larger than the main continent.** The guide says much larger. South of the Blight ours is 1.2 times as large by true area on the globe. Measured roughly on the guide's own world map it is 1.2 to 1.4 times, depending on how that map is read.
- **Taller than wide.** About 7,950 miles by 6,000. The width is the stated one, and holds at one latitude only. Below it the land narrows to long capes: an even trim of the south looked squat. The guide's map draws it 1.67 times as tall as wide, which at this width would run into the ice.
- **On both sides of the equator**, from about 69 degrees north to 62 south.
- **A long voyage away**: see `world/skeleton/globe-report.md`.

How far south it may reach was weighed against the guide's world map, which shows wide sea before the ice. There it ends well north of the southern end of the Land of the Madmen. In ours most of the south does too, but the longest cape reaches about 265 miles further and the next about 65: Alexandra chose this shape from three, and length was worth more than that detail. That map is no single projection. Its squares are even all the way up, unlike Mercator's, and the northern lands fit its scale bar as it stands. But read that way the southern ice would begin at 89 degrees. Read as Mercator it begins at 66, the Land of the Madmen gets nearly its stated size, and Seanchan ends near 53. As it stands, it ends near 62 to 64. Our longest cape reaches 62 and the next 58, and the rest of the south ends near 47. The ice lies within 500 miles of the Land of the Madmen, as the guide says, and further back elsewhere (`ICE` in `tools/solve/design.py`). Its edge is invention. In the first version the ice covered Seanchan's southern cape.

## River mouths

A river comes to the sea at the first water on its line that goes on for over three miles. `tools/bake/mouths.py` shapes the mouth: over the last stretch, 3 miles for a small river and 12 for the Erinin, the banks draw apart, and land between river and sea too thin to be a real spit is washed away. Towns beside it keep their ground. All of it is our invention. The line in `world.json` runs on a few miles into the sea at height 0, from about where the banks begin to part. The water layer reads that as the stretch over which the river fades into the sea. Tiles go down to z6 round each mouth, as the coarser ones have a sample only every two miles.

## Islands of the open sea

The 1997 guide says that many more small and middling islands lie sprinkled over the ocean than the named ones, known to the Sea Folk alone (`sea-folk-islands` in `research/far-lands.json`). It doesn't say where. So `tools/solve/plates.py` places about a hundred, and every one is our invention: empty, without a name, none much more than ten miles wide. There are few on purpose. Alexandra asked for the small islands of the Pacific, and from orbit the oceans still look empty.

Where they lie follows from a light set of plates (`EDGES`), drawn from what the books give: the Mountains of Dhoom that seem to go on under the sea, the Great Rift that runs out into the Sea of Storms, the long bow on which all the told Sea Folk isles stand, the volcanoes round the Land of the Madmen. The plates are our story, hung on those facts: the Breaking tore the crust only some three thousand years ago, so the new edges are raw and nothing has drifted since. Worn chains and atolls take millions of years, so they are older, and one of them was snapped in two. `CHAINS` holds each group with its reason.

What may never happen is in `faults()`, which a test runs: no island in mid-ocean on the way the Seanchan sailed (a few lie near either shore), none so big that somebody would tell of it, none close to a coast, no more than `MOST`, and at least `LEAST_GAP` miles of open water on every way over the Aryth, since nobody in the Westlands ever found one.

`world/skeleton/isles.json` has one line for each. `tools/bake/isles.py` makes the shape: a volcano heaped up, worn by rain and sunk with age until the sea stands in its valleys, or the ring of reef that is left when one has sunk altogether. `fit` undoes the globe's squeezing, so that each has its true size there. They get tiles down to z6, and a shore line of their own in `world.json` (`coast-wild-...`), by which the settlements know to build nothing there. To look at them: `python3 tools/bake/isles.py out/isles.png`, and `plates.py --picture out/plates.png` for the plates.

Run `plates.py` again after a change of coasts or of `globe.json`. It takes seconds, and the test says when it is needed.

## Mountains

`tools/bake/ranges.py` works out each range on its own grid before any tile is drawn: the ground rises along a belt while streams cut it down. Crests, spurs, side valleys and foothills come out of that. `path` says where a range runs, how high and how wide. The crest wanders off it by up to about the half width, and the belt is broad in one stretch and pinched in the next. Rivers in `geometry.json` cut through or rise in the range, a `pass` makes it dip, and towns and stedding in it lie in valleys. Their courses come from the books. The shape of each valley is invention.

Real chains are trees, not bands, so `tools/bake/spurs.py` lets side ranges leave the crest on both sides: short spurs, long arms that turn to run beside the range, and outliers that stand apart. `spurs` says how many on the left and on the right of the path's direction. An arm is only kept where it stays clear of towns, rivers, lakes, roads, passes, stedding, cliffs, other ranges and the sea, and out of `bare` circles. Nearly all of them are our invention. What the books do say about a range's flanks is in `SPURS_OF` and `BARE` in `tools/solve/design.py`: three small ranges branch off the Spine into the Waste, which are drawn on their own, so the few short spurs we add there stay smaller; the Mountains of Dhoom stand like a wall from the south, the Mountains of Mist end abruptly towards Ghealdan.

Results are kept in `out/kept`, so only the first bake after a change to a range is slow (about two minutes).

## Low country

`tools/bake/plains.py` works out each continent the same way on one grid of about 3.5 miles a cell: the ground rises a little everywhere, and streams run to the sea and to the rivers of the map and cut it down. Low divides and branching valleys come out of that. Only the hills above the valley floors are kept, stretched until their relief is the one asked for, since the broad height of the land comes from `upland` and the distance to the sea. So near the map's rivers the valleys lead down to them, but far inland a valley may end in a slight hollow. Each river runs near the lowest land for 30 miles on either side, and country that would still lie below it is raised with its hills and its lakes. This takes about a minute when the coasts, the rivers or the relief asked for have changed, and the result is kept in `out/kept`.

How hilly a country is comes from `relief`. `RELIEF` in `tools/solve/design.py` holds it with the reason: told by the books, inferred or ours. Flat land is a finding, never a default: a country with no entry rolls as its kind of ground does, and a little more or less from place to place. The novels call nearly all low country rolling or hilly. They tell of flat land at the city of Tear, on the Plains of Maredo, which roll so low that a rise of fifty feet counts as a tall hill, on the east bank of the Arinelle, on a heath in Illian, and in the south of Shienar, where it still rolls gently. Round Tar Valon the plain is "relatively flat" but has slow swells, low hills and hidden valleys. Each entry names its chapter where we know it: a country can change within a day's ride, as Tear does from flat farms to hilly grass. The feet, and the shape of each valley, are invention.

Hills narrower than about 8 miles are too fine for the tiles. The map grows them as people fly closer (`growTile()` in `src/layers/terrain/prepare.ts`). Their height comes from the same `relief`, which the bake writes into `world.json` as a coarse grid (`meta.relief`, a point every 25 miles). They are a fifth as high in a town, since people build where the land is easiest. A great city of `world/cities.json` keeps them low as far as its edge, and its ground is city ground of its size. Where its middle is, back from the water, the bake works out as the map does and writes into `meta.relief.cities`.

## Roads

The bake first draws every road as a plain wandering line. Then `tools/roads` lays it again along the land, and `npm run bake` ends with that. It needs the ground as people see it, hills grown in the map included, so it runs the map's own code from `src/layers/terrain`.

- A road goes through each given point that is a place, in the given order. Points in between only say roughly where it runs: the further from the straight lines between them, the dearer a mile.
- It takes the cheapest way. A cart climbs about one foot in ten. Steeper ground costs far more, so a road goes round a hill, over the lowest gap, along the side of a valley, and back and forth where nothing else is left. Hairpins, bogs, snow and water cost extra. A crossing costs a few miles, so there are few, and straight ones. A road likes to join one that is there already.
- First the broad way is found on a grid of a quarter mile, then each bend near it, on one of 375 feet in the mountains.
- Each point gets the height at which the road is built, never much steeper than one in ten. `src/layers/terrain/beds.ts` digs and fills the ground beside the road to match, in the finest tiles.
- It fails if a road misses a place, is too steep, is drawn off the way it found, or gets more than a quarter longer than it was given. Travel times in the books were turned into miles for roads that wind about as much as these.

- A road to a town behind water goes to the town's own bridge, straight over it and on through the gate (`tools/roads/doors.ts`). Tar Valon's bridges come from its `pad.ts`, and a landmark such as the White Bridge from where it stands. A village at a bridge that no road reaches gets a short one. That one is a guess.
- It fails if a road stops at a landmark's water with no bridge there, or runs into the sea or a lake.

Which places a road joins comes from the books, or from `ROADS` in `tools/solve/design.py`. Every bend is invention, except where a record of the road says otherwise. The causeways of Illian stay straight.

### Sea lanes

`tools/roads/lanes.ts` then finds the ways of ships between the ports under `sea` in `world/trade.json`, and writes them to `world.json` as `lanes`. `npm run roads -- --lanes` does only that and the fields where wagons turn round, in under a minute once the boats are kept. Those come from the traffic layer's own code (`clearings`), and no tree or house stands there. It takes the shortest way over open water on a grid of two miles, some 14 miles off the land where there is room, and wears it to a smooth curve. The ports and trades come from the books. Every lane is invented.

### Fishing grounds

`tools/roads/shoals.ts` runs with the lanes and writes `shoals`: where people live by the sea, and the boats off each place. Towns within 16 miles of the sea have as many as `busy.boats` in `world/trade.json` gives for their people. Where the shore is settled, there is a village that the map does not name every ten miles or so, and some of them have many boats and some none. They lie in groups of one to five. Each boat gets at least 6 ft of water on every side, and keeps off the ships' lanes. The books tell of fishing villages on several coasts. Every single boat is invented.

## Harbours

After the roads, `tools/harbours` lays out the docks and ships of every port, from `world/harbours.json`, and writes them into `world.json`. Docks crowd together unless `apart` says how many feet lie from one to the next, and none goes before the canal mouths listed under `mouths`. `npm run harbours` does it again alone, in a minute or two; add `-- --only tear-city` for one place, which then leaves out all others.

- Before the roads, `tools/harbours/ashore.ts` moves each port of the file whose plan puts it a little way from its water: up to 2 miles to a river (`river` names it where the nearest is another), or up to 12 to the sea, behind open water. The plan is only good to some miles, and no place can know where the bake will bend a river. Roads follow. So a port's `pos` in `world.json` may differ from the one in `world/`.
- It uses the map's own ground. A river town's docks stand on its bank, and a coast town's on the nearest shore with open water before it. Docks grow shorter where the water is narrow.
- A ship lies along a dock or across its end, swings at anchor with all the others, or is under sail. All of her is in the water, clear of docks, other ships and bridges. What finds no room is left out, and the log says so.
- `works` names docks, shipyards and landings that the kits have built, and how far along the bank from the middle of the town each is wanted, in feet: down a river, or to the right as one looks out to sea. Each takes the nearest spot with a straight bank and water enough, before any plain dock does. It is pushed out into the shallows on its own stone until its back lies on the bank. Its measures are in `src/layers/settlements/works.ts`, so a new one needs a line there too.
- `ashore` names buildings that guard a harbour from dry land, such as the ring forts of Tanchico, each with its spots in feet east and south of the place. Each goes to the highest level ground within 900 ft, and woods, fields and farms keep clear of it. That ground is set aside with the lanes, so after `npm run harbours` also run `node tools/roads/run.mjs --lanes`.
- It warns if a port of the file has no water, or no room for a dock or one of its works, and goes on without it. Look for `Warning:` in the log after moving a place.
- `basis` and `src` are about what lies there. `why` says what of it is ours. Falme aside, numbers are far below the hundreds that the books tell of in the great harbours, so say so.
- The map shows each port as the books best describe it, not at one date. What is there for part of the story goes under `dated`, by its subject in `src/story/changes.ts`: Falme has the Seanchan fleet that way, all 210 ships of it, and Ebou Dar seven states from the landing to the charred wrecks. Besides `anchor` such a list takes `arriving`, `leaving`, `burning` and `wrecks`. Ships of different dates may lie in the same water.

## Towns laid out ahead

Laying out a great city takes seconds, and the page can only begin once the ground there has arrived. So `npm run towns` does it beforehand. It lays out every town and harbour of the baked world with the map's own code, on the same fine ground that the roads are laid on, and keeps each in a file. Somebody who comes near only has to open it. `npm run release` runs it, so every published map has the files. Your own copy works without them, and then lays out each town as you get there.

- The files go into `public/world/towns`, and `meta.towns` in `world.json` names them: for each place, one for every look that the story gives it, as `lookAt()` in `src/story/towns.ts` tells them apart. Tar Valon has one with the Tower whole and another with holes torn in it. A large file has a smaller one beside it, without houses, for a city seen from far off.
- `src/layers/settlements/file.ts` writes and reads them. Houses are kept to a thirty-second of a foot, and walls and great buildings to a 256th. Raise `FORM` there when you change how a file is put together.
- A file holds what can be seen from a distance. Streets to walk, rooms and everything close up still come from the worker, which draws up the same town again once somebody is within a few miles. Both have to get the same answer, or a house would jump as you came up to it. So the file carries a number that stands for the whole town (`gist.ts`), and where the worker finds another, the page drops the file and lays that town out afresh.
- The tool stops with an error if any town can't be laid out at some date. The map would have failed there too.
- After a change to the code of the towns, run it again or delete the folder, or you will be looking at the old ones. `npm run towns -- --only tar-valon,whitebridge` does a few.

## A city on an island

`world/isles.json` has the places that stand on an island in a lake and are reached over long bridges. Far Madding is the only one so far. One entry says where the city's wall runs, how wide a strip of ground lies outside it, which ways the bridges go and how long they are, and roughly where the shore of the lake is. Everything else follows from it:

- `tools/solve/skeleton.py` draws the lake, with a spit out to the end of each bridge. Its ring runs from the end of the first spit straight over to the island, round it and back the same way, so that anything that tests whether a point is inside sees water on both sides. That way over is no shore: `seamsOf()` in `src/layers/water/lakes.ts` finds it.
- `tools/roads` leads each road to the bridge nearest to where it comes from, and `tools/harbours` writes the bridges into `world.json` among the `works` of the town's harbour.
- The town takes its wall and its gates from there (`own` in `settlements/kits.ts`), and the roads layer gives the bridges ground to ride over.
- `over` in `world/hills.json` keeps the island level with the bridges, whatever height the bake finds for the lake.

`radiusFt` has to be the same as in `world/cities.json`. A test checks that, and that every bridge runs from land to land.

## Rules for changing `tools/bake`

- Height is a pure function of position and sample spacing. Never let a value depend on which other points are being asked for, such as a maximum over the tile. The check for matching tile edges exists because this happened.
- All noise goes through `noise.py`, which repeats at the seam and drops detail too fine for the spacing. That is why coarse tiles are smooth, and why the same point can differ a little between zoom levels.
- Ground that the bake decides by itself, such as thickets, farmland near towns and the snow line, is invention. `guess` in the tiles says how far a point is from a well-sourced place.
