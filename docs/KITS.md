# Building kits

A kit is how one culture builds: shared parts, and recipes that put them together. Thousands of houses then cost little to draw, because the graphics card holds each part once. A named inn is a recipe plus the few pieces only it has, such as its sign. True one-offs, like the White Tower, stay in `src/landmarks/`.

Kits join the map one people at a time: `KIT` in `src/layers/settlements/dress.ts` says who has. See "On the map" below. Every kit is in the gallery, `gallery.html`, which draws through the towns' own pool (`src/layers/settlements/pool.ts`). So a thing looks there, and comes and goes with distance, as it does on the map.

The worked example is `src/kits/two-rivers/`. Read it beside this page. `src/kits/andor/` shows what a larger country needs: houses by quarter, a dozen buildings that share one helper (`inns.ts`), and a gate.

## Files

| File | Holds |
|---|---|
| `src/kits/<culture>/index.ts` | `CultureKit`. Found by its folder, so a new kit edits no shared file |
| `src/kits/<culture>/parts.ts` | The parts that give this people its look |
| `src/kits/<culture>/houses.ts` | Ordinary houses, each with how common it is |
| `src/kits/<culture>/<building>.ts` | One named building. Its `id` is that of its record in `research/structures/`, the catalogue of named buildings, which has a pull request of its own |
| `src/kits/borderland/` | What Shienar, Arafel, Kandor and Saldaea share: big shingles, low eaves, hoardings, shutters. Not a kit: each of the four spreads `parts.ts` into its own parts and calls `build.ts` |
| `src/kits/ships/` | Every ship and boat (`vessels.ts`, put on the water by `afloat.ts`), docks and piers (`harbour.ts`), and whole ports for the map (`port.ts`). `hulls.ts` and `moor.ts` are an older set that Falme's and Bandar Eban's docks in the gallery use. A kit with a harbour spreads the parts into its own |
| `src/kits/beasts/` | Every animal and creature, each pose a part. `place` and `herd` put them into any recipe. See [BEASTS.md](BEASTS.md) |
| `src/kits/streets/` | Paving of separate stones, stalls, lamps, fountains and the rest of a street, for every people. Its buildings are samples. See "Streets" below |
| `src/kits/furniture/` | What stands in rooms, for every people: hearths, tables, beds, lamps, crockery. Part of `common` |
| `src/kits/yards/` | What stands behind a house, for every people: privies, hens, washing, kitchen beds, fences, and the wings that houses grow. Also seventeen trades with their workshops and signs, four of them the town's own: its guild hall, watch house, baths and school, and the market hall. Its buildings are samples. See "Yards and wings" below |
| `src/kits/common.ts` | Parts that could stand anywhere: benches, barrels, fences, a sign. Shared, so add to it in a small pull request of its own |
| `src/kits/walls.ts` | The part of `common` that is for walls, towers and gates. See below |
| `src/kits/toman-head/rooms.ts` | A room by itself, with its ceiling and one wall left off: Turak's, with the Horn. It waits in the gallery for its building to be opened, as [ROOMS.md](ROOMS.md) explains |
| `src/kits/format.ts`, `model.ts` | The types, `Raise` (places parts) and `Model` (builds a shape). Owned by the kit thread: ask before changing them |
| `src/kits/roofs.ts` | Makes roof parts of tile or slate in any size, for a pitched or a hip roof |
| `src/kits/ruin.ts` | Turns any finished building into a ruin |

One builder has one culture's folder. `src/kits/` must run in a worker, so only `geometry.ts` and `all.ts` may import three.js.

## A part

```ts
window: {
  size: [6, 4.8, 0.55],        // width, height, depth in feet, as modelled
  stretch: 1.3,                // how far a recipe may stretch it, each way
  fine: (m) => { ... },        // for an eye a few steps away
  plain: (m) => { ... },       // the same outline and broad tones, in few triangles
}
```

- **Feet, at true size.** x runs along the wall and y is up. A part for a wall has its back at z = 0 and comes out towards +z. Anything else has z = 0 in its middle. Its foot is at y = 0.
- **A part is a whole thing.** A window with its frame and shutters is one part. Its planks are not. Aim for 5 to 40 parts on a house front, not hundreds.
- **One material for each part.** Shade within it by `m.at(brightness)`, near 1 on average. Something in another material, such as the light in a lantern, is a part of its own.
- **No colours.** A recipe picks a material from `settlements/kits.ts`, and the style gives it its dye.
- **Nothing reads as loose cubes.** Close the shapes, join them, and lay them in broad layers, as the thatch does. Don't give neighbours strongly different tones: it breaks up the cloth.
- **You can't cut a hole in a wall.** Frame the opening and put a dark pane just proud of the wall. It reads as deep. A building that people can walk into is the same outside, and has its rooms in a file of its own: [ROOMS.md](ROOMS.md).
- **Two faces in one plane don't flicker**, so you needn't keep them apart by hundredths. The smaller part shows, of two about as large the one you put there later, and within one part what you model later: `docs/ENGINE.md`, "Depth". For a large thing to show over a small one, give it 0.05 ft of room or more.
- Bays that stand side by side must meet: nothing may waver at their edges.
- Faces wind anticlockwise as seen from outside. `box`, `slab`, `beam`, `lathe`, `plate` and `stone` see to that.

### How detail fades

Two things happen by themselves, both worked out on the graphics card for each part from its own size on screen:

1. **A detail grows in** once it is a few pixels big. `seen` is that size in feet, taken from the part if you don't give it. `seen: 0` is for what makes up the building's outline, and is always there.
2. **The plain form takes over from the fine one** once the two differ by less than a pixel or two. The gap is measured from the two shapes, so you can't get it wrong by guessing. A plain form that strays less is used sooner and costs less. With `plain: 'bare'` nothing is drawn at all from there on, for stones or boards that only roughen a wall. If such a thing shows by its colour, like dark beams on white, give `keep`: how many feet wide it is.

Nothing ever moves or changes size. The top form is made for a desktop. A phone takes the plain one a little sooner.

## A recipe

`build(b)` gets a `Raise`. It stands in feet, with the front towards +z.

- `b.put(part, material, x, y, z, { size, turn, shade, seen })` places one part.
- `b.walls(w, d)` gives `front`, `back`, `left` and `right`, each with x along that wall and z out of it. Use it for everything that hangs on a wall.
- `b.bays(part, material, length, y)` fills a length with whole bays.
- `b.roof()` and `b.gables()` lay a pitched roof and close its ends. A roof part comes in two: `thatch`, and `thatch-end` with its edge at +x.
- `b.hip()` lays a hip roof, out of two halves.
- `signs()` hangs a sign on a wall and puts what it shows on both sides of its board. **Every inn gets one.** If the books don't say what it shows, invent something that fits its name and mark it as a guess.
- `b.from(x, y, z, turn)` gives a frame of its own, for a stable across the yard.
- Use `b.rng`, `b.between` and `b.pick` for chance, and never `Math.random`: the same seed must give the same house.
- **Borrow before you model.** A kit may list another kit's parts among its own (`andor/parts.ts` does), and a part of the same name as a common one takes its place. A gate that calls its great vault `archway` is kept by `ruin()` as any arch is.

Plain shapes from the towns can be used by name: `body` and `block` go on below the ground, for slopes, and `common`'s `box` has an underside, for what hangs over.

### Ordinary houses

A house gets a `Plot` and must cover exactly the plain house that stands there from afar: one `body` of the plot's size marked `as: 'walls'`, and a roof over it marked `as: 'roof'`, both in the plot's own two materials. All else is detail. `shape` and `pitch` say what the plain house looks like, and must agree with this people's entry in `settlements/kits.ts`:

| `shape` | Walls | Roof |
|---|---|---|
| `gable` | `body` | `b.roof()` and `b.gables()` |
| `hip` | `body` | `b.hip()` with a part from `hipped()`. Its two halves together have the town's own outline. Only for houses that stand alone: the towns put a pitched roof on a row |
| `cone` | `body` | One part of size `[w * EAVES, rise, deep]` at y = `h`. Its plain form must match the town's own `cone`. The town's shape itself will do for a start |
| `flat` | `block`, which has a lid | None. What stands on it is detail. See below |
| `stack` | `stack`, or one part with its outline | None |

`gable`, `hip` and `flat` have been built and looked at. Whoever makes the first ordinary house of another shape checks it closely from near and far, and improves this page. Give a `flat` house the `pitch` of its neighbours all the same: the first house of a row sets the rise for the whole row.

**Flat roofs** (`altaran/houses.ts`). The `block` is the whole plain house. Lay the floor of the roof on its lid as one more part in the roof's material, and stand the parapet 1.1 in from the wall's face, both `seen: 0`. Give people a way up: a hatch, or a stair outside. From afar the towns draw the lid in the colour of the walls, so a roof of another colour comes in with the near house.

**Domes.** Each land has an outline of its own, so that one dome is enough to say where you are. Don't borrow a neighbour's.

| Land | Outline | From |
|---|---|---|
| Altara | A turnip on a narrow neck, and a pear, both banded | The books (LoC 47, ACoS 14) |
| Tarabon | Ribbed, straight into its point, the tip capped in gold | Pointed and gilded in the books; the ribs are Cairo's |
| Saldaea | A half-closed umbrella, sixteen folds | Pointed in the books; the folds are Armenia's |
| Arad Doman | A sugarloaf of scalloped tiers | Slender and pointed in the books; the tiers are Imam al-Dur's |
| Andor | Eight ribs and a lantern | Golden in the books; the shape is Florence's |
| Kandor | Onions in facets, twists and zigzags for the Aesdaishar, plain helmets for the bank | Only the colours are in the books; the shapes are Russia's |
| Tar Valon | The bud of a water lily, three rows of petals with their tips curling open | Only that there are domes is in the books; the lily is ours |
| Tear, Far Madding, Amador | Squared; half a ball; one great round dome | The books |

We take a way of building from the real world, never one building's whole design. Turn a dome on the lathe, or use `turned()` in `kits/domes.ts` when it has ribs, folds or scallops. From afar a town's domes are drawn by `settlements/shapes.ts`, and `dome` in `settlements/kits.ts` picks the outline there. Coloured bands are a second part of the same size, put at the same place in another material: a part has one material. Give both the same `keep`, or one of them turns plain before the other and they cut through each other.

**White on white.** A white part on a white wall disappears in the light of noon. Put something dark behind it: the shade under a balcony, the gaps of a shutter, the depth of an arch.

Steep roofs need care of their own. Above a pitch of 1.2 the roof is most of what one sees, so its courses must be deep enough to throw a line of shade, and it needs a plain sheet under the shingles, or sky shows through between them. `lowEaves()` in `borderland/build.ts` carries a roof on towards the ground over a low wall, and `slope()` says where its surface is, for a dormer, a porch or a chimney. The roof over the plot stays the town's own, so the far house still fits. `cone-roof` and `spire` there are for towers, not yet for houses.

For tile, slate or shingle, don't model a roof by hand. `pitched(cover, [bay, height, depth])` in `roofs.ts` gives a bay and its end, and `hipped(cover, [w, rise, deep])` half a hip roof, both with a plain form that fits. Model one at the middle of the sizes you need: it stretches by about half as much again each way. The larger the part, the larger its tiles, because a part may have only so many triangles. So give a great roof a part of its own.

**Wooden houses on a stone hill** (`amadician/shell.ts`). `foundation()` makes the base, with the ramp and the parapet put on its front, and `timber()` raises storeys with a balcony round each. Carving in the wall's own wood vanishes unless it is brighter than the wall: pass the trim a shade of `CARVED`.

**A great round hall one can go into** (`amadician/fortress-parts.ts`). The Dome of Truth is a ring of 32 equal sides, so one wall bay, one alcove and one column serve all the way round, and a way in is a side left out. The dome has an outer skin and an inner one, each a single part that faces one way. A windowless room shows sky at every gap: let the ceiling reach past what it meets. `pierced()` in `amadician/fortress.ts` makes a wall with slits one can really see out of.

**Gray stone** is white stone in the dye of slate (`GRAY` in `amadician/mats.ts`). Name such a dye in the kit's `lasts`, or a ruin loses those walls as if they were wood.

**Corners that turn up**, as in Tear, are detail laid over the town's own hip: `corners()` in `tear/build.ts` puts two sweeps and a horn on each corner. One piece fits a roof of any shape, because each is stretched by the two slopes it joins. So the far house still fits, and nothing of the plain roof has to change.

**A small plastered inn of Ebou Dar** is one call to `white()` in `altaran/white.ts`. **Hills and cliffs** that a building needs of its own are in `altaran/outdoors.ts` (`terrace-hill`, `terrace-crag`), named `terrace-…` so that a ruin keeps them. That file joins the kit in `index.ts` and not in `parts.ts`, because other kits import `altaran/parts` and would go round in a circle.

**A great white palace of Tear** is made of `block`, `tower` and `dome` in `tear/palace.ts`, from parts in `tear/great-parts.ts`. A wall with a canal or a river at its foot needs its street raised on a `terrace`: see `crossing()` in `illianer/canal.ts` and `tear/docks.ts`, which also has a Sea Folk raker 300 feet long.

**Ships and boats** for any harbour are in `ships/`. `afloat(b, 'raker', x, z, turn, { wood, band, sails: 'set' })` puts a whole one on the water, and the kit that calls it joins its parts with `boats('raker', …)` from `ships/yard.ts`. A new kind is one entry in `ships/vessels.ts`: a few measures of the hull and a list of masts. `stocks()` puts a hull on the slip at any stage, from bare ribs to nearly ready. Tall marsh grass is `reeds()` in `ships/shore.ts`. A wooden hull leaves a wreck in a ruin if the kit's `lasts` has its wood.

**A frieze under the eaves**, as in Ghealdan, needs room above the top windows. Give the row of windows a limit to stay below: `frieze()` and `rows()` in `ghealdanin/build.ts`.

**A round building** is a ring of flat sides, as the Hall of the Counsels is (`far-madding/counsels.ts`): thirty-two of them, with `side(radius)` in `civic-parts.ts` for how wide each is. Every part is as wide as one side, so a column, a carving and a step are each drawn once.

**Trees** come from the same woods as the map's (`src/trees/`). `b.tree(x, z, high)` plants a whole one, of a kind that grows in the kit's country: `kits/trees.ts` reads that from `world/trees.json`. Name a `kind` if the books do. `bloom` gives a fruit tree in flower, and needs the part `crown-bloom`. A tree looks after its own detail. Each kind takes four of the places for shapes that can be drawn at once, so keep to a few in one building.

**Low eaves over the street**, as in Far Madding, are a strip of their own hung below the town's roof line: `hall()` in `far-madding/build.ts`, asked for `eaves`. Stand doors clear of the footing (0.6) and window panes clear of the wall's stones (0.3), or the stones show through them.

**A building that is a sculpture**, like Tar Valon's Blue Cat, is a few large one-off shapes (`tar-valon/cat-parts.ts`) built from rings along a curve. The same curve then places the doors and windows on its skin, so they always lie on the surface. Break up a great smooth body with brows, lines and a second tone.

The fish market, the guild hall of horses and the bank of birds (`tar-valon/free-parts.ts`) go on from there. `limb()` makes a neck or a leg from a few rows of numbers, and `side()` says where a fish's flank is, for its doors. Close both ends of a skin, or the sky shows through it.

**A bridge that rises** (`tar-valon/bridge-parts.ts`). A part can't lean, so the arch is made of straight stretches, each with a slope and a bay of its own. Six slopes are enough: they meet at a degree or so, which nobody sees. `bridgeSpan(b, baysFor(feet))` in `tar-valon/bridge.ts` lays one over any width of water, with its road level with the ground at x = ± half its length, 60 feet wide. `{ far: true }` gives the same arch in two parts, for miles away. `bridgeGate()` and `harbor()` put up the rest. All of it is at book size, with walls 170 feet high. `settlements/shining-walls.ts` stands it on the map, along the lines in `landmarks/white-tower/plan.ts`.

**A gatehouse** comes from `arched()` in `andor/arch.ts`: give it a width, a height, a depth and the arch, and it cuts the vault through. The gates of Caemlyn and Lugard use it. `murandian/more.ts` shows a town wall with breaches in it.

**Water that a ruin keeps** is a part whose name starts with `wild-`, such as `wild-river` at the ferry landing (`two-rivers/taren-ferry.ts`). A `strip` of water goes when the people do.

**A house that is not finished** takes `bare-roof` where its thatch or tiles would go, with `scaffold` against the wall (`two-rivers/manor.ts`). One that nobody has kept leans by its parts, not by turning them: see `sick-` in `two-rivers/later-parts.ts`. In a wing turned by a quarter (`from(x, 0, z, Math.PI / 2)`) the wall called `right` looks to the front and `front` looks to the left.

**A town between two peoples**, like Maerone, has a small kit of its own that borrows parts from others (`maerone/`).

**Roofs that are gardens, and cliffs** (`aiel/`). `garden()` in `build.ts` lays beds and crops over any flat roof or terrace. Rock that a building leans on is a part whose name starts with `terrace-`, so a ruin keeps it: `terrace-cliff` in bays, `terrace-butte` whole, `terrace-rock` for what is solid behind them. Give rock flat faces and steps, not waves: the Woven light falls in bands, and turns every slight curve into a stripe.

**Stained glass** (`aiel/rhuidean.ts`). `great()` lays one part for each colour of glass over the one before, all of one size and all with the same `keep`. Its figure, sunrise, stars and hills can be dyed afresh for another window.

**Rhuidean's palaces and plaza** (`aiel/`). `palaces.ts` makes the nameless ones out of a few masses and towers, each from a number, with windows from `windows.ts` and ragged masonry where the builders stopped. `columns.ts` has the glass columns, and `plaza.ts` what lies about in the square. The city itself, and what the story does to it, is `src/layers/settlements/rhuidean.ts`. Its chance numbers belong to each building by name, so taking one away moves none of the rest.

`quarter` says where a house is found: `village`, `outer` (the outer town round a city), `city` or `inner` (its finest part). Each quarter gets a lane in the gallery and is counted by itself for the limit on kinds.

**A fine window is several parts.** A surround in cut stone, a casement in wood and a balcony in iron can each be used with others, where one part could have only one material. Set each further out than what lies under it, and remember that a facing such as `ashlar` stands out from the wall too.

In a row, leave out windows on the sides that touch a neighbour (`plot.place`). The test checks all of it.

### Named buildings

`says` lists what is known, as in [PEOPLES.md](PEOPLES.md): each line is **book**, **inferred**, **history** or **guess**. Book and inferred need a chapter. Anything but book needs a `why`, and history names in `read` the real work that you read. Write in your own words. Check the novels and not only a wiki, and never commit text, pictures or traced plans from them. `ground` is the land it covers, as a rectangle. If a large building leaves the corners of that free, give its outline in `covers`, and the town builds up to it.

A palace runs out of its allowance of parts on wall facing and ornament. Face it in broad bays (Ghealdan's `hall({ broad: true })` and `longer()`, Arad Doman's `broadly()`), and keep the small bays for houses.

### People who travel

`travelers/` is no kit: it holds what the Tuatha'an, the Seanchan army and Luca's show share, and their kits spread its parts into their own. `wagon.ts` has the house on wheels in pieces that all go in one place at one size, each in a paint of its own (`houseWagon()` in `build.ts` puts them up), and cages on the same wheels. `tents.ts` has tents from a soldier's to a general's, an open pavilion and a showground's canvas wall. `beasts.ts` has horses, dogs, lions, bears, boar-horses and raken; `camp.ts` has fires, horselines, washing, poles, stores and broad oaks. `stuffs.ts` names the paints. Call `settle(b.parts)` at the end of a recipe that uses `RED`.

Cloth seen from both sides needs two faces a little apart (`cloth()` does that), and it should hardly billow: a wide, wavy sheet breaks into patches of light and shade.

## Walls and towers

`common` has parts for fortifications that carry nobody's style (`src/kits/walls.ts`). Use them by name from any kit, and keep what gives a people its look, such as the shape of a tower's roof, in that people's own folder.

- **The wall itself is a `block`**, as thick and high as it should be. Everything else dresses it: `ashlar` faces a house or a low wall, `ashlar-great` a town's, `ashlar-vast` a fortress with sides over 45 feet. `arrowslit-row` is a whole row of slits in one part. All facings are bare from afar, so they cost nothing there. `batter` is a sloping foot.
- **`battlement`** is a bay of parapet with its walk at y = 0 and its middle at z = 0. Put it 1.2 in from the wall's outer face, or 3 out on `corbels` for a tower whose top juts out.
- **A round tower** is a `drum` and a `drum-top`. A drum 36 wide takes a top 42 wide, its floor 5 above its foot. Keep both in that proportion.
- **A real way through:** `archway` has nothing in its opening. Put one at each end of a passage, and close the sides and the top in between with `box`. A `portcullis` hangs inside it and two `gate-leaf` stand folded against the sides.
- **People who look on** at a race or a show go in the building's `crowd`, row by row. The gallery leaves them out.
- **A hole in the ground can't be dug in the gallery.** For a moat, raise what is round it: a `terrace` carries the ground inside, and the land outside slopes up to the moat's edge. A ruin keeps terraces, and breaks what stands on them from there up.
- **Cost:** a stretch of town wall with a gate and four towers comes to about 200 parts. Give what makes up the outline `seen: 0`, and dressing its own size.

## Stacked shapes

Cairhien (`src/kits/cairhien/`) proves towers and palaces that go up in steps. `masonry.ts` there has the helpers.

- **A storey is a part.** Name it `tier`, or end its name with `-tier`, and stack it with `put`, each narrower than the one below. It has its own lid, cornice and windows. Let it stretch a lot (about 4 times in width, 2.5 in height), so that one shape serves a gatehouse and a great tower. Close the top with a crown.
- **The step is the lid of the storey below.** Nothing need meet exactly, so a stack can't crack open from any side.
- **A great block is a `block` and its faces**, long bays laid on each side that can be seen. One bay of 70 feet with piers, windows and cornice costs far less than the dozen parts it replaces. Keep faces off sides that nobody can see.
- **Ends of bays are flush.** Let a cornice stop at the bay's edge and not wrap round it, or neighbours run into each other. Where such bays stand out from a corner, set a post on it, or the corner shows a notch.
- **Dark stone hides its own relief.** Give edges, sills and cornices a brightness near 1.5 and the wall near 1. The plain form needs the same, or the building changes tone as it comes near.
- **A palace on a platform** stands on a `terrace`, in the frame `b.from(0, height, 0)`. Ruins then treat the platform's top as the ground.
- **Ruins** keep only the lowest storey of a stack, broken: what stood on it is gone.

## Streets
`src/kits/streets/` paves and furnishes a street for any people. On the map, `src/layers/settlements/paved.ts` says which streets of which town have stones (`TOLD`: what the books say of a single town), and `laying.ts` lays them on `Town.streets` and puts things along them. A planned street can say `way`, `quarter` and `open` (a strip for trees) itself. At a crossing the widest street runs through, and the others stop at its edge. A district gets its stones only within about a thousand feet, and they come up out of the ground, so the land's own road has to have their colour.

- `street(b, { people, quarter, line, width, life })` does all of it: `people.ts` says what each people lays for each quarter and what stands there, with its sources. `pave()` and `field()` in `lay.ts` lay only the stones, along a line or over a square. Both give back the corners of every piece, which the tests use.
- `THINGS` in `things.ts` is everything that can stand by a street, each with the ground it takes. Market places in the towns use the same list, and `pen` (hurdles with sheep, goats or pigs in them) stands only there.
- There is no slab. Each stone stands half a foot deep in the land's own dirt road, which shows in the joints. Nothing may lie in the plane of the ground, or it flickers. Stones keep 1.5 ft inside the road's edge with a kerb and 3 ft without, since that edge wanders.
- Any bed fits beside any other of its kind, and after half a turn: courses stick out at the sides by turns, by the same amount in every bed. In a bend each lane has its own number of single courses. `fan` runs in waves and needs a straight street: in a bend `sett` takes its place.
- Stones go long before they are too small to see, and then the land's own road has to carry their colour.
- On a slope, `apart` gives each thing along the street its own ground. Each piece of paving is a part that `rises` (`Part` in `settlements/plan.ts`): it is seated by itself and leans as the ground does.
- A sample's id starts with `street-`, so that it can't hide a building of the catalogue.

## Yards and wings
`src/kits/yards/` fills the ground behind ordinary houses. `close.ts` calls it for every house in a town that has a yard, so a new people gets yards without doing anything.

- `behind(b, yard)` puts things in one yard, large ones first, each with room round it, and fences it in. `who.ts` says how often each people has each thing, which fences it puts up and what colours hang on the line. Give a new people a line in `BY`. Without one it gets a stone-built town's yard.
- It goes by what the ground shows there: kale and beanpoles where the land draws beds, a chopping block on bare earth. Nothing is in leaf that wouldn't be at the end of a long winter.
- `wing(kit, parts, plot, yard, seed)` adds a wing or a lean-to to a finished house. It knows none of the peoples. It takes the courses off the house's own back wall, one of its windows and its roof, and lays them over something smaller, at half their size at the least. So name a window part something with `window`, `sash`, `slit`, `lattice`, `shutters` or `vent` in it and a door something with `door`, or a wing can't tell them from brick.
- A wing keeps clear of the back door, under the ridge and within the yard. `yards.test.ts` tries every house of every kit.
- **Trades.** `settlements/trades.ts` says who works where: bakers all over a town, smiths and stables on the roads, potters and tanners out at the edge, dyers by the water, stores where goods are unloaded, the town's weigher by its market, the guild hall near that, the Watch by the roads in. `WORK` in `work.ts` says what each trade hangs over its door, keeps in its yard and sets out in front. A new trade is an entry in both, and its tools are parts in `trade-parts.ts`.
- **Wells and washing places.** `settlements/commons.ts` gives a town its water: a well for so many houses, beside the street where there's room, the first of a village on its green, and a tank under a roof to wash in, by the water if there is any. `wells` in `streets/people.ts` says how a people raises a bucket. Villages often use a long pole. Places drawn by hand, such as Emond's Field, set out their own, and so do lands whose streets nobody has looked up yet. Tar Valon has its fountains and Malden its cistern, so they get none. The unnamed villages of the open country get wells, washing places and graveyards by the same rules, and `country.ts` adds them to its `details`.
- **Graveyards.** `commons.ts` also lays one just past the last houses and the wall, near a road, and up to five round a city: carved boards in a village, stones behind a wall in a town, and plain mounds in the Borderlands (`bare` in `streets/people.ts`). Places with fewer than twenty houses get none, and neither do those that get no wells. The books mention graveyards and hardly ever say where one is, so the places are ours. `gate` in `things.ts` keeps one open to walkers, and nothing is sown there.
- **Market halls.** `onPosts()` in `hall.ts` takes one of a people's own houses, lifts it onto posts and puts a bell on the roof. A town whose streets have grown by themselves has one on its chief market, where there's room, and so has every cloth market in a city, and some of a city's other markets too.
- The samples show three houses of a people from behind, the trades at work and three halls. They hold whole houses out of other kits, which `borrows` in the kit's `index.ts` says, so the gallery can't ruin them.

## More kinds of houses

The books describe a house or two for each people, and a town made of those alone looks stamped out. Each kit's `own/range.ts` holds the houses we added for it: what people there live from, how the crowded and the roomy streets build, and what the real places behind that land did. Every `says` line tells which part is book and which is ours. Parts that only these houses use are in `own/parts.ts`.

- `choose()` in `settlements/dress.ts` first looks for the right number of storeys, then the width, then the materials, and only then at `weight`. A kind that alone has four storeys takes every house of four storeys, however light it is. Give a new kind the storeys that a few others have too.
- `mixed.test.ts` plans the towns and counts. A kind we added may be a third of a town at most, all of them together six houses in ten, and each has to live somewhere. Run it with `MIX=1` to see the shares. A kit with a new range needs a line in its `FILLED` list.
- What stands in the yard keeps close to the house, within half its diagonal and 12 ft. Anything farther out is missing when the house is seen from afar, and a test will say so.
- **Years of wear.** `settlements/years.ts` makes the houses of one row differ: a storey more or less, a wall or a roof rebuilt in something else, one stretch of a gabled roof laid again. It draws from the `bodies` and `roofs` of the row's first house, as often as each stands there, so write those in the proportions that the books give a place. A recipe with one material gives rows of one material. `dressed()` in `plan.ts` leaves a house out of some rows of four or more, but not in the best streets, nor in the cities that `WELL_KEPT` names.
- **Corner houses.** Where the end of a row stands along a street or a market, `settlements/corners.ts` marks it, and `cornered()` in `src/kits/yards/corner.ts` hangs the windows of its front on that side as well, in the same rhythm, and sometimes its door. It knows them by their names, so a part that is a window needs `window`, `casement`, `sash`, `slit`, `lattice`, `mullion`, `shutter`, `grille` or `screen` in its name. A side that already has as many windows is left as it is, and so is a whole people in `BARE_SIDES`. No window goes where a chimney, a stair or a sloping foot is, and a house with it still has 110 parts at most.

## Banners

- **One drawing of each emblem.** `src/kits/heraldry/arms.ts` holds the banners of the nations and of the people in the story: what the books say of each, and where and when it flies. Never draw a second lion. A new bearer is an entry there, built from `beasts.ts`, `birds.ts` and `things.ts`.
- **Put one up** with `heraldry/banner.ts`: `fly()` for a flag from a staff, `hang()` for one down a wall, `carve()` for the emblem alone in stone or metal, `board()` for a sign, `cast()` for a drawing in metal on a door. They choose the parts and the dyes, and every kit has the parts.
- **Dyes** are the style's `dyes`, as in the material `sail|red`. The names are in `contracts.ts`.
- **Drawn for the eye far off:** a strong outline, limbs clear of the body, few dyes. Look at `heraldry/banner-all` in the gallery from 100 and from 600 feet.
- **They are gone from any ruin.** Cloth does not outlast people.
- A place that flew another banner at another time has both in `flies`. Each place now shows one of them.

## Houses under the grass

The Ogier (`src/kits/ogier/`) live in mounds, among trees six hundred feet tall. They have no streets, so the kit has no ordinary houses: `ogier-house` is the one a stedding repeats, and `house()` in `build.ts` puts it up in any size.

- **One function for the ground.** `grassAt()` in `mounds.ts` says how high the turf is at any point. The turf, the grass, the flowers, the rock of the doorway and the path all ask it, so they fit. `onSlope()` finds where a window belongs.
- **Steps that go down:** raise a bank before the door, and go down behind it.
- **A window in a slope** needs a swell of turf over it (`turf-brow`), or its frame looks like a pipe.
- **Stone that looks grown** (`stone.ts`): `ring()` frames any opening, and `water()` wears a surface in layers.
- **Trees** (`trees.ts`): `greatTree()` is sixty feet through and about six hundred tall. `tree()` makes an oak, a beech, a pine or a paperbark for the stedding. Other kits use `b.tree()`.
- **On the map** every stedding is laid out by `src/layers/settlements/stedding.ts` out of this kit: `living()`, `left()` for an abandoned one, and `fallen()` for the one with Hawkwing's statue. The plants between the houses come from the vegetation layer.
- **More than houses** (`own/places.ts`): eight places that no book tells of, such as a mason's yard, an orchard and a pond with a bridge of living roots. `PLACES` says how much ground each needs and how many homes share one, and `living()` finds room for them before the plain mounds.
- **Hawkwing's statue** (`giant.ts`, `left.ts`): an eye, a hand, three plain lumps, brambles and a small pool.

## Ruins

`ruin(kit, parts, 'empty' | 'fallen' | 'buried')` works on any building. What rots goes, walls of the kit's `lasts` materials break, chimneys stand, and creepers, roots and trees come in. In a kit with `land: 'dry'`, such as the Aiel's, sand drifts against the walls instead, scrub grows in the rooms, the stone is rounded and eaten away near the ground, and gardens die (`crop-`, `fruit-` and `-ears` parts go). With `land: 'blight'`, what comes in is the Blight's: low wide trees with black trunks, bruise-coloured creepers and swellings like fungus. To add a land, give it an entry in `GROWTH`. Masonry over 24 feet falls in long slopes and breaches, round towers lose their tops, and arches mostly stand. A free wall, such as one round a yard, breaks along its length. Nothing extra is needed in a recipe, but name things alike so that it knows them: `chimney`, `footing`, `steps` (with or without an ending, like `steps-broad`), `tier`, `stone-wall`, `drum`, `archway` (or a name ending in `-arch`), `buttress`, `waygate`, `terrace`, `flight`, `span`, `quay`, `pedestal`, `basin`, and roofs in pairs (`x` and `x-end`).

Animals leave, and so do fires: call an animal `beast-` something, and the glow of a fire `embers`. What needs nobody, such as a wild tree, is `wild-` something, and a ruin leaves it alone. The sea in a harbour is `wild-water` for the same reason. Turf heaped over a house is `earth-` something: it sinks, and trees grow on it.

Dressed stone and plaster leave pieces that people know. Give a kit a second form named `x-broken`, and a ruin puts it where `x` was, as long as `x` is of a material that lasts: a dome lies on the ground as a broken shell, a colonnade stands as stumps, and a window stays only where its wall still stands. Model it at the scale of the whole one.

Vanished peoples, such as the Ten Nations, get kits of their own, which are then mostly seen in ruin.

Shadar Logoth (`src/kits/aridhol`) is built broken, without `ruin()`, because the story depends on what still stands where. Each recipe has a `Fate`: how high the walls stand at any point. Bays, floors, posts and domes all ask it, so a breach runs on round a corner and a floor hangs only from a wall that is there. With `WHOLE` in its place the same plan gives the palace as it was. Its great domes come whole, `-hacked`, `-half` and `-shard`. A street by night is a building of its own.

Ruins and wonders that belong to no one people's towns stand in `src/kits/old-stones`: the Tower of Ghenjei, Portal Stones, Manetheren, the kings of the Arinelle and other statues. Add the next one there. `carved.ts` makes heads from one set of features (`hair`, `beard`, `grim`, `crown`, `worn`). Its `weather()` darkens what faces down, because a face on its shaded side would otherwise vanish in the weave. On the map, `settlements/lone-places.ts` says where each stands, and `lone.ts` sets it on the map's own ground. Loose stones get a foot each there, so that they follow a slope. Give a new one its own place in the skeleton (`research/` and `MOVE` in `tools/solve/design.py`), so that it has a name and a card. Shadar Logoth is laid out in `settlements/shadar-logoth.ts`: the twelve places that the books tell of, and nameless ruins from `aridhol/nameless.ts` between them. The map opens by day, before Mashadar. Still to build: the snowline remains above the Jangai Pass, of which nothing is told but that they are large.

## Crystal and the One Power

`src/kits/power` has the things of the One Power: Callandor, the twisted doorways, the keys to the great statues, the Bowl of the Winds, the cavern of the Eye, Far Madding's floor and Merrilor's crystal. Most belong inside a building that nobody can enter yet, so they wait in the gallery. When you build the room, put the part there by its name, from that kit's `parts`, and give it its date (`docs/TIME.md`).

Crystal and glass take the material `crystal`, plain or dyed (`crystal|red`, `crystal|7`). It is drawn solid, and the style paints a bent world into it, so it costs no more than stone and needs no sorting. What lies inside or behind it can't be seen: let it come up to the skin. From a shade of about 1.2 it starts to shine by itself, and at 3 it blazes. A dark dye needs more. Facets look best flat, and balls round: `ball()` in `model.ts` gives a smooth one.

## Fields of battle

`src/kits/war` has what a battle leaves behind: burnt wagons and flames, banks of torn earth, arrows, dropped spears, graves. `scenes.ts` puts them together, and `settlements/fields-of-battle.ts` lays out Dumai's Wells with them, a different field at each date. Merrilor has its own `merrilor.ts` in both folders, and the kit's camps, palisade, stakes and dragons came with it. `tents()` pitches an army's camp of any size anywhere. For the next field, add its parts and scenes to the kit and its ground to `world/hills.json`, or to `src/core/reshape/` if round hills won't do. Nothing of a battle may show before its chapter, not even a word on the card (`docs/TIME.md`). The dead are never drawn, only their graves. Smoke that should be seen from miles off goes in `src/layers/sky/fires.ts`.

## The sisters' camps

`src/kits/camp-sisters` has what the sisters who left the Tower live in: patched tents, walkways of planks, the Hall's pavilion, wagons on runners, brush shelters and a stockade. `settlements/sisters-camps.ts` lays out four places with them, each for its own chapters. A tent comes from the travelers' parts, and `tent()` in `scenes.ts` lays patches over it. For another army, use `tent-four`: four soldiers' tents in one part, so that fifty thousand men cost about 1,300 parts. `bivouac()` and `shelter()` do the same for men who have no tents.

People walk where `streets` in what a lone place returns says they can. Who they are is in `CAMPERS` in `townsfolk/who.ts`. The lake that freezes is a form in `src/core/reshape`.

## Perrin's camps

`src/kits/camp-perrin` adds what Perrin's people build for themselves: log huts, huts of woven boughs, the Mayeners' ruled lines of horses and fires, and a belt of sharpened stakes. All else comes from the travelers', the sisters' and the Aiel's parts. `settlements/perrins-camps.ts` lays out six places with them. For lancers of any nation call `lancers()` in `scenes.ts`, which takes the number of rows and how long they are, and leaves room in the middle for a lord's tents. `friends()` is the opposite: a fire and whoever likes each other.

Several peoples share these camps, and a place can only have one file of dress. So `people/folk/perrins-camp.ts` borrows looks from six of them, and `CAMPERS` says how common each is in each camp.

The hollow in the Mountains of Mist is a form in `src/core/reshape`. `hollowFt` gives its height at any point, for whoever wants to put something more on its slopes.

## The Shaido at Malden

`src/kits/camp-shaido` is for a camp too large to pitch one tent at a time. `cluster()` in `scenes.ts` puts down five to seven of them at once, as a single part with one dye. Give it the share that should be the Aiel's own low tents, and the rest come out looted. A cluster lies flat, so use it only where the ground is nearly level: `valleyFt` in `src/core/reshape/malden.ts` keeps the valley floor within eight feet.

It also has the aqueduct. `length()` lays 36 feet of it for any height you ask, from a roofed channel on the ground to arches of 150 feet, and `windmill()` sets a mill beside it. Hardan's mills in cloth and Jurador's salt pumps could use the same parts. `settlements/malden.ts` lays out both places.

## Luca's show

`src/kits/lucas-show` has the show at two ages: `early.ts` while it was one menagerie among others, and `show.ts` once it had grown to the size of a village. `settlements/show.ts` pitches it in six places, each for its own chapters, with its way in towards the road. A scene takes a `Cast`, where it writes down who belongs where: a beast, a performer, or somebody who came to watch. Those become a place's `posts`, and the layers of people and animals read them back through `settlements/acts.ts`. To give another place somebody with a fixed task, add an act there and a look in `src/people/folk/`.

## Limits the tests hold

| What | At most |
|---|---|
| Triangles in a part: fine | 2,600 |
| plain | 120, or a seventh of the fine form if that is more |
| Parts in an ordinary house | 110 |
| Parts in a named building | 600, or 160 for each acre of its ground if that is more |
| Triangles in it, if all of it were drawn fine at once | 162,000, or 61,000 for each acre |
| Kinds (a part in a material) that a street of ordinary houses needs | 32 |

Each kind costs a draw call and a place in the pool, and two if it has a plain form. Where the plain form would hardly save anything, in a part of 120 triangles at most, the rich one is drawn from any way off and the part counts once. `small` in `streets/stalls.ts` makes such a part. A part borrowed from another kit counts once too if it says whose it is, with `of`. So prefer a dye to a new role: all dyed materials (`role|biome`) count as one. Crystal is the exception and keeps its own.

## Checking your work

```
npx vitest run src/kits
npx vite build && node tools/gallery/look.mjs out/look <kit>/<building> --yaw=30 --back=60 --at=0,8,20
```

`look.mjs` takes pictures. `--yaw`, `--pitch` and `--back` take lists for several views, `--at` is the point to look at, `--ruin` takes a state, `--tier=low --size=390x844` is a phone. Then have someone who didn't build it read the facts against the book.

### All round

Nobody knows where a visitor will stand. They walk behind a thing, crouch under it and fly over it, so nothing is done until its maker has looked at it from all round:

```
npx vite build && node tools/gallery/round.mjs out/round common:well street:cart <kit>/<building>
node tools/gallery/round.mjs out/round --page people tear/all
```

`round.mjs` draws one sheet for each model. On it are eight sides at the height of somebody's eyes, the view up from the ground, from right under it, from a roof and from the sky. Large things are also seen from close up, and what one can stand in from its middle. The last row is the simple form, which most visitors see first. It takes anything the gallery shows, a single part (`<kit>:<part>`) or a thing from a street (`street:<thing>`). Look at every picture on the sheet, and ask of each:

- What holds this up? Each part has to touch another that stands, or the ground. A roof needs posts that reach it, a shaft a cart, a sign an arm.
- Does the sky show where it shouldn't, between boards or under a ridge?
- Has it a back, an underside and ends?
- Would it work? A door needs room to open, a crank a hand's height, a wheel an axle.

Put the sheet in front of you again after every change, and say in the pull request that you looked. Rooms have a tool of their own: see [ROOMS.md](ROOMS.md).

### No holes

Only the front of a face is drawn, so a wall without an end, or a roof without an underside, is a hole that one looks straight through. `hollow.test.ts` walks round every building, near and from afar, looks up at it from the street, and walks round what ruin and fire leave of it, and names the part that shows its inside. Ships, wagons and the beasts that draw them belong to no building, so `src/layers/traffic/traffic.test.ts` walks round those, and there a hole as large as a hand is too much. Most of what the tests find is one of these:

- A wall or a beam needs both its ends and its top, unless another part always covers them. A wall that stands free needs a back.
- A cloth, a shell or a flat leaf has two sides: wrap its drawing in `lined()`, or give `plate()` a back.
- A pitched roof over a room or a shed that one can look into needs `inside()`, and a broad eave `shutEaves()`.
- A capital or a base that is wider than its shaft needs an underside or a top that reaches in to the shaft. No test stands inside a building, so look up from the floor of any you can get into. If it has an inside worth seeing, give it real rooms: [ROOMS.md](ROOMS.md).
- A back that is a copy of its front must split each `quad` along the same diagonal, or the two cross: turn `quad(a, b, c, d)` into `quad(c, b, a, d)`.
- A part that leans on a wall may have no back. `backs.ts` gives it one when a ruin or a fire takes the wall away, if its name says what it is: `footing`, `window`, `door`, `arch`, `flight` and so on.

### Nothing floats

Every part stands on the ground or touches one that is held up. `held.test.ts` asks that of every building, ordinary house, lane, yard and thing in the street, near by and in the simple form. Parts touch when they come within three inches of each other, or seven in the simple form, which is only seen from far off. It names the part, the building, and how wide the gap is. Most of what it finds is one of these:

- A roof, a rail or a sign that stops short of its posts. Run the post up into what it carries.
- Something hung on a wall, with air behind it. Parts for walls start at z = 0 and are often put a little in front of the wall, so let the frame, the hook or the arm reach back to z = -0.35 or further. The wall hides the rest.
- A cloth beside its line, a sail beside its yard, a ring under its rail. Work both out from the same sum.
- A simple form that lost the rope, strut or axle between two parts. Keep that one, and leave out something else.
- A thing set down on a roof, or on a yard that isn't flat, at the wrong height.

What may float is listed in the test with its reason: fog, sparks, birds on the wing, and what the One Power holds. `held-known.ts` lists the faults found when the test was written. Mend one and take its name out; the test says which are done. A new model never goes on that list.

## On the map

**Houses.** Add the people to `KIT` in `settlements/dress.ts`. Give `town` if its lesser towns shouldn't look like the `outer` quarter of its great city. A place that the books describe otherwise goes in `PLACE`, with the recipes that come nearest, or null while none do. Their towns then choose a recipe for each stretch of houses when they are laid out (`choose()`), so from afar a stretch already has the recipe's size, shape, materials and brightness. Near by, `close.ts` raises the recipe on each plot of the stretch. Its `as` parts start out as the far stretch (`far`) and ease into their own shape, and the rest grows in by its own size. Nothing else is needed, but look at the result: a village, a city street and the town from the air.

**A named building.** `b.build(standing('winespring-inn'), x, z, turn)` stands it in a plan drawn by hand, as in `emonds-field.ts`. Parts with `seen: 0` are its outline and are seen from any distance in their plain form, so keep them few. `standing()` leaves out the flat yards, which would part from a slope: the plan lays its own.

In a town that is laid out by the computer it needs no line at all: a building whose `place` is that town gets a plot with its front on a street, and one wider or deeper than 215 ft takes its ground before the streets, which end at it (`settlements/plots.ts`). If the books say where it stands, which building it is next to or how many there are, write that in `ADDRESS` in `settlements/addresses.ts`, in shares of the town's radius. `by: 'market'` stands it at the edge of the chief market, looking over it. `instead` names the town's plain palace or keep that it takes the place of. What a town doesn't place itself is in `LEFT_OUT` there with the reason. Docks, shipyards and long bridges are laid out with the harbour: [WORLD.md](WORLD.md), "Harbours". The Black Tower is drawn by hand in `black-tower.ts`. A building that stands for only part of the story gets a date: see [TIME.md](TIME.md).

**A gate.** List it in `GATES` in `settlements/addresses.ts`, with how far its own stretch of wall reaches and the side of the town it is for. `ringWall()` in `settlements/plan.ts` puts it where the road crosses the wall, and the town's wall runs up to both its ends. Give the town's wall in `kits.ts` the height, thickness and stone that the gate has. A gate with a moat says in its `moat` how deep that is and where it lies. The town then digs one all round its wall (`settlements/moat.ts`), and what raised the ground in the gallery stays out (`standing()` in `dress.ts`).

**On a foundation.** A palace that fills the middle of a city, or a building too wide for its slope, gets a seat in `SEATS` in `settlements/named.ts` instead: where it stands, which plain building it takes the place of, and a `plinth`, a level foundation with a stair. Its lawns and pools then lie level too. What is smaller than 60 ft in its outline comes in by its own size, so that thousands of parts cost little from afar. `heart` keeps the streets off it. Seandar is the example.

**The Dragon's Fang.** `scrawl(parts)` in `src/kits/scrawl.ts` marks the front door of a building. In towns where the books speak of marked doors, `scrawled` in `PLACE` gives the share of houses that have one. The marks come and go with the story: see [TIME.md](TIME.md). Min foresees an inn in the Two Rivers with the mark inlaid on its door as a sign of hope (ToM 25), which no date shows yet.

**The ground.** All parts of a building stand on the ground under its middle. A shed, a well or a wall some way off would hang in the air or sink on a slope, so raise it in `b.apart(x, z, turn)`, which takes the ground at that point.

**Where it runs.** Recipes are raised and parts modelled in the towns' worker, so `src/kits/` stays free of three.js, and the page gets each shape once. Anything the map imports from `settlements/plan.ts` or `dress.ts` would load every kit a second time: use `basics.ts` and `size.ts`. The pool makes room for new shapes by reusing those no town needs any more.

**Ships and docks.** `world/harbours.json` says what lies at each port, with chapters, and `usual` what a town on the water gets of which no book tells. `tools/harbours` finds the water and lays everything out when the world is baked: see "Harbours" in `WORLD.md`. `ships/port.ts` raises it, and the towns draw it as a small town of its own, where each ship and each dock stands at the height of the water. A new kind of ship is an entry in `ships/vessels.ts` and a name in that file. Keep a port to about eight kinds: each takes up to ten of the pool's.

**Gray and purple** (`murandian/stuffs.ts`). In the Woven style `stone` is warm, `metal` is gold, and the Blight's dye is brown. For a gray that reads as gray, dye stone with `Biome.Ice` and give it a shade of 0.4 to 0.6. For purple tile, take `Biome.BlastedLands` at a shade of 2.

The houses of a town take their materials from the recipe. Its walls, towers and halls still take the towns' own, in `settlements/kits.ts`. The two should match: the towns' `BRICK` is dyed orange (`wall|Desert`), and the books' brick in Andor is red, which the kit dyes `wall|Rock`. The towns' `SLATE` is red too, in the Woven style.

Arad Doman's shape changes too: the towns draw `stack`, with each floor a little askew, and the books say perfectly square with a ridge at each floor. So the kit's city houses are `flat`, and their woods and washes are dyes (`domani/mats.ts`) where the towns use the bare roles.

Toman Head's walls are `stone|Snow` laid at shade 0.16 (`toman-head/mats.ts`), because the towns' `DARK` comes out the colour of wine in Woven and the books say dark stone. So when they are joined the far house needs the same dye and the same shade. Its villages are `flat`, and those of Almoth Plain are white under thatch, in a kit of their own: the towns draw all of them as Falme.

**Canals and quays** (`illianer/canal.ts`). Raise the streets on a `terrace` and leave the water at the bottom. Put a thin `block` in the stone of the quay along the edge, or the paving shows between its facing stones. A house can stand in the water: `house()` there takes `water`, the depth below the street, and gives it a cellar and a water gate. Fittings on rough stone start 0.38 ft out, past anything laid over the stones, such as the Badger's green veins.

**Many domes and towers** (`taraboner/build.ts`). `domed()` and `towered()` put up a whole dome or tower with its drum, gold, lace and spike, and `range()` in `palaces.ts` a wing of a palace out of `facade` bays 24 ft wide. The Panarch's Palace covers twenty acres with them. `fretwork` is a ceiling to look up at, and `twin()` in `curves.ts` draws Tarabon's double-pointed arch.

**A palace on a hill** (`andor/palace*.ts`). The Royal Palace in Caemlyn is the largest recipe, 4,500 parts on 47 acres. `palace-hill.ts` holds the line of its wall as a list of corners, and the hill, the slope, the wall and the street all follow it. A custom hill needs plain `terrace` boxes just under its surface, or `ruin()` takes what stands on it for something in the air. `palace-build.ts` has what another palace can use: `range` (a wing with floors, balconies and a roof), `towered`, `domed`, `walk` (a path along a bent line) and the flowers, hedges, ponds and arbours. Its parts need nearly all of the 256 kinds that the gallery's pool can hold.

**Glazed tile** (`kandori/`). Chachin covers whole houses in bright tile. A wall of `glaze` bays with a `glaze-figure` laid over it gives a pattern in two dyes for two parts a bay, and `frieze` and `lozenges` in `build.ts` do the same for a band and a roof. Shienar's wall helpers can be used in another stone: build with them inside `grayed`.

**Pointed domes, corner turrets and a sloped foot** (`saldaean/`). `pointed-dome` on a `dome-collar` is the style of Saldaea, and `domed()` in `cordamora.ts` stacks one with its tip. `turret()` in `build.ts` hangs a round turret on the corner of any house, and `footed()` runs a sloping foot along a wall with gaps for the doors. `beast-horse` is a standing horse, and a ruin drops it.

**A fort on a hill, tents and great crossbows** (`saldaean/`). `step()` in `hill-fort.ts` raises one step of earth with slopes, rounded corners, a trench and stakes; stack several. `archers-tower`, `stake-row` and `great-crossbow` are in `war-parts.ts`. `mass`, `lights`, `domed` and `spired` in `cordamora.ts` make any great building of Maradon.

**River ships and docks** (`shienar/river-parts.ts`). `river-ship` with `river-masts` and `river-sails` is small, stout and two-masted, and floats with its foot at minus `WATERLINE`. `boom` lifts what hangs at `REACH`, and `canvas-cradle` holds a horse. `quay-stones` faces a low wall in the water.

**Towers in the clouds, and the Blight** (`malkieri/`). Stack `tower-tier` and `tower-crown`, as `seamless()` does. `terrace-stump` is what is left of one. It can stand unseen inside a whole tower, so that a ruin always has it. `terrace-scree` is the hill of stone that fell from it, and `terrace-husk` a house with only its broken walls left, in one part, for a city of them. `sickly()` in `build.ts` plants the Blight, and `terrace-lake` and `terrace-shore` are ground with an uneven edge.

**Bells, roses and rock** (`arafellin/`). `cote()` stands a bell in an arch on a ridge, `belfry` is an open floor of a tower to hang bells in, and `chimes()` hangs small ones under eaves. Flowers are a second part of the same size as their leaves, one for each dye: `roses()`, `bed()` and `bush()` in `build.ts`. `terrace-cliff` is a bay of sheer rock whose ends meet. A ruin keeps it, as it does anything named `terrace`. A facing that hides a wall of another material needs a plain form in its own colour (`stone-floor`), or the wall changes colour as one comes near.

**A palace the size of a town** (`kandori/aesdaishar*.ts`). The Aesdaishar fills fifty hides, 103 acres, with about 13,500 parts. `grid()` runs wings along a grid and drops what comes too near the edge; `PLAN` says what each court holds. The fronts are large: one bay is 48 ft wide and holds the pattern or the windows of two storeys. `domed()` lays facets, a twist or zigzags in a second dye over a tiled onion dome. `aesdaishar-hill.ts` is the mountaintop: a list of corners, each with how high the ground comes up the rock there, scaled so that the top has exactly the area in the book. Only the top 225 ft of the mountain are in the model, so set it into the terrain that deep less whatever the land there already has. In the gallery's software renderer one picture takes about 40 seconds: ask for one or two at a time.

**A place that grows** (`black-tower/`). The Black Tower is a farm in one book and a walled town eight books later, so its kit has one recipe for each state that the books describe. The `stages` in `research/structures/black-tower.json` list what stood when, with chapters. Two recipes show one spot at two times: `black-tower-farm` and `black-tower-farm-named`, `black-tower-gate` and `black-tower-gate-finished`. The map shows the last of them, just before the Last Battle. The others wait for a map that can show other times.

Its black stone is `stone|Snow` at shade 0.075 (`INK`), and `blackened()` turns anything built of plain `stone` into it, such as Shienar's wall helpers. Taim's palace follows two sources. The Companion gives its plan and the last chapter of Knife of Dreams its look, and where they differ the novel wins. Not built: the quartermaster's storehouse, Craft Town, the canal, the practice canyon, the Traitor's Tree and the cells under the foundations.

**Galleries, rooms one can look into, and ships** (`mayener/`). `glazed()` in `build.ts` runs a glazed gallery along any wall, over as many floors as it has. `pierced()` in `palace.ts` builds a wall out of boxes round real openings, so that a hall or a bedchamber has an inside, and `vault` is a ceiling like a hull turned over. On a wall faced with `ashlar-great`, windows start 0.34 ft out. Where a palace would need too many bays, `run()` and `nine()` in `parts.ts` make one long part out of several. `hull-planks` and `hull-ribs` are a ship half built, and `boat-hull` is a fishing boat.

**Plated roofs, moon gates and the emptiest rooms** (`seanchan-home/`). The books describe no house in Seanchan, so this look is grown from what its people wear and carry: roofs in overlapping plates like their armor, plumes on the ridge like their helmets, lacquer, and lattice like an insect's wing. Each `says` line tells which is which. `plated()` in `build.ts` picks the roof part that fits a size, and `skirt()` runs a lower eave round a building, so a hall can have two or three. `halls.ts` has `moonGate()`, `openHall()` (a room one can look into), `hall()`, `range()` and `walk()` for covered walks, and `courtWall()` joins them up. Red is the `roof` role, so end a recipe with `settle(b.parts)`. The Court of the Nine Moons stands on ninety acres with 13,500 parts, and its plan is invented: nine gates whose moons grow from a sliver to full.

**Rough black fortresses** (`seanchan-home/hewn.ts`, `midnight.ts`). The Towers of Midnight are thirteen clusters of leaning shafts on 280 acres. `blocks()` covers any wall with split stones, and `hewn-tier` is a storey that leans in and stretches from a corner tower to a keep. Black stone has to be far lighter in the recipe than it should look, and its blocks must differ in brightness by half, or their relief is lost. Each fortress stands `apart`, so that it follows the ground under it.
