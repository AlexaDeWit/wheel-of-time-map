# Working on the engine

`src/contracts.ts` holds the interfaces. This page has what they can't say.

## Running it

| Command | Does |
|---|---|
| `npm run dev` | Opens the map. Builds the test world first if needed |
| `npm test` | Unit tests |
| `npm run bake` | Builds the real world from `world/` into `public/world`, in about 13 minutes on 4 cores the first time. After that it makes only what a change reaches, in 3 or so. Needs `pip install -r tools/requirements.txt`. See `WORLD.md` |
| `npm run flight` | Flies a route over `dist/` on a phone and a desktop screen. Screenshots go to `out/flight`. Run `npm run build` first |
| `npm run smoothness` | Flies fixed routes and reports hitches. See [SMOOTHNESS.md](SMOOTHNESS.md) |
| `npm run popping` | Flies forward over `dist/` and finds whatever jumps from one frame to the next. See [SMOOTHNESS.md](SMOOTHNESS.md) |
| `npm run drift` | Looks straight down from one height after another and finds what lies somewhere else. See [SMOOTHNESS.md](SMOOTHNESS.md) |
| `npm run steady` | Turns on the spot and fails if the ground changes. See [SMOOTHNESS.md](SMOOTHNESS.md) |
| `npm run check` | All of it, as every publish does. Tool tests need `pip install -r tools/requirements.txt` |

If Chromium is missing, run `npx playwright install --no-shell chromium`.

Address options: `?world=test-world`, `?style=<id>`, `?tier=low|mid|high`, and `?record`, which measures how evenly the map moves on this device (see [SMOOTHNESS.md](SMOOTHNESS.md)). In the console, `__map.ctx` is the live context and `__map.stats` has draw calls, triangles and script time by layer.

The loader uses `public/world/world.json`, one file holding `World` with its `meta`, or the test world if that is missing.

## Each frame

1. Flight moves the camera.
2. Space moves the origin if the camera is too far from it: 256 miles seen from high up, 1 mile in a street. Origins are whole miles.
3. The app sets near, far and the shared shader uniforms.
4. The style updates, then each layer in the order in `src/core/layers.ts`.

Layers start at the same time, so `ctx.terrain.elevFt()` can return 0 or a coarse height at first. Re-seat things on `onRefine`. A layer's `update` runs only after its `init` resolves, so a layer that streams should resolve early. A layer that throws is reported and dropped, and the rest of the map carries on.

## Time

The whole map shows one date in the story. Everything that is true for only part of the books asks for it, and nothing else decides when it shows.

1. Say what changes and when: one entry in `SUBJECTS` in `src/story/changes.ts`, such as `'stag-and-lion': { place: 'baerlon', turns: [{ from: at('EotW', 17), is: 'burnt', what, basis, src }] }`. `is` can be any word that your drawing knows.
2. Draw it by that word: `stateOf('stag-and-lion', story.now)`, with `story` from `src/story/date.ts`. Without a turn yet it is `as-drawn`, or what `first` says.
3. Change with it: `const off = story.on((now, settled) => { if (settled) … })`, and call `off()` in `dispose`. Until the date has `settled` it may run past a hundred chapters. Keep the old look until the new one is ready, as with anything that arrives late.

Code in a worker can't import `date.ts`. Send the date along with the work, as `TownOrder.now` in `settlements/draft.ts` does. A town's plan finds it in `b.set.now`, and the town is laid out anew by itself when a subject of its `place` turns.

The timeline, the card, search, labels and journeys follow from the same list. Spoilers, the kits' ready-made states and what still needs a date are in [TIME.md](TIME.md).

## Smooth motion

One rule for every layer: **whatever changes in view changes gradually, and no frame carries a big piece of work.**

- Detail follows size on screen, never a fixed distance or a count. Each piece grows, sinks or fades by its own size, over a range at least twice as wide as where it starts. Nothing flips at a threshold, and nothing flips back by hovering at one.
- **Changing detail never moves or resizes a thing, it only simplifies it.** What is beside the river stays beside the river from any height, at its true size.
- Something that arrives late, because it was loading or being built, comes in over about a third of a second. What it replaces stays on screen until it is complete.
- Get things ready before they are needed: further out than they are drawn, and in the direction of flight. On a trip, `bound.to` in `src/core/bound.ts` is where it ends, and `fromThere()` measures from that point. The land, the towns and the great buildings begin with it as soon as the trip does, because a city takes seconds to build.
- Work that takes over a millisecond here (four on a phone) is cut into pieces. Write it as a generator that yields every half millisecond or so. Work for this very view runs in `update()` with a small limit of its own, as in `water/ribbons.ts`. A layer that builds much as one flies takes that limit from `deadline(ms)` in `src/core/motion.ts`, which shortens it while all layers together take too long. Everything else goes to `wake()` in `src/core/motion.ts`, which runs it between frames and shares the time out among the layers, as in `layers/landmarks`. Work on plain numbers that takes longer than about 50 ms in all belongs in a worker, as in `layers/terrain`.
- Don't start over when the camera moves on: finish the piece in hand, then do the next.
- Prepare shaders with `warm()` before something is shown.
- Each shape of a `Picked` costs a draw call, also when the card picks nothing in it. After `flush()`, leave out with `only()` the shapes that nothing in reach can need.
- `cover()` and `plotAt()` are asked thousands of times a frame. Keep them free of new objects and of sines.
- `f.dt` is evened out (`Clock`), so move things by it and not by your own clock.

## Placing things

- Ask `space.toScene()` each frame, or use `Anchors`. It picks the copy of a point nearest the camera, which is what makes the seam work. Never subtract the origin yourself.
- Ground height on screen is `elevFt / 6000 * space.exaggeration`, and that is 1 from every height. For `Instances` use the placing `seated` in `src/core/shader.ts`: it does this on the GPU, so matrices are written once. In your own shader use `uExaggeration`.
- **Real scale.** Nothing grows, shrinks or moves as the camera climbs, and nothing is made taller to be seen. Relief shows from afar through light, shadow and weave. Less detail may make a thing simpler, but it must cover the same ground. Something too small to see from afar is carried by its name, its marker and the color of its ground. Cairhien used to spread over its river from 3 miles up.
- `meta.xMin` to `meta.xMax` is one lap. Coarse tiles reach past the seam and repeat the far side, so clip them there. Give `toScene()` the middle of the part that is left, not of the whole tile, or it may land on the far side. A line that crosses the seam may jump by a lap between points.
- A Lake sample's height is its water surface.
- A layer that lays ground of its own over the terrain, as Tar Valon's island does, reports its height with `layGround()` in `src/core/ground.ts`. The camera stands on it. `elevFt()` stays the bare terrain, except where a landmark has a `pad.ts` (see "The ground").
- A landmark model fills a circle `sizeFt` across at its place. The settlements layer draws the town outside that circle and leaves the inside clear.
- `scatter` in `src/core` only serves the stubs. Delete it when nothing uses it.

## The ground

`src/layers/terrain` draws all of it in one call, from tiles held in three texture arrays, 8 bytes a sample in all.

- Tiles sharpen near the camera and fade back into their parents' shape far off, so distant ground is drawn coarser than `elevFt()` reports. Anything draped over it needs a lift that grows with distance. Near the camera `elevFt()` reads the very triangles that are drawn, so seat things on it with no lift.
- All the ground round the camera stays loaded, in view or not, so turning changes nothing. `maxTiles` and `reach` are set together for this. Never let what is in view decide how far detail reaches. `npm run steady` checks it: see [SMOOTHNESS.md](SMOOTHNESS.md).
- A landmark that lays its own ground, such as Tar Valon, puts a `pad.ts` in its folder. The terrain is then level just under it, `elevFt()` gives the landmark's floor, and roads and rivers stop at its outline. Its `patch()` must follow `ground.at()` on the banks. See `src/core/pad.ts`.
- `src/layers/terrain/ground.test.ts` fails if `elevFt()` and the drawn ground part, or if Tar Valon leaves its ground.
- Where no finer tile is baked, the layer grows one from its parent: smoothed, plus relief that suits the biome and gullies that run down its slopes. In low country the hills are round, half a mile to a few miles across, and in all about as high as `meta.relief` says for that country (`relief.ts`), so a plain that the books call flat stays nearly so. They are low round towns. `elevFt()` and `cover()` include it, so they match the ground on screen near the camera and not the recorded elevation of a place or line. Lakes, cities and beaches get no added relief. The parent's samples are too far apart to follow a shore, so a grown sample is Lake inside a lake's outline in `world.json`, and outside it takes its kind of ground from the nearest sample that is no lake (if all those round it are, it stays Lake for one more depth).
- Water runs downhill inside its banks. Grown ground knows nothing of rivers, so `channels.ts` cuts each one down to its recorded height, raises lower land beside it, and makes the land slope towards it for about 4 miles. Lake shores are treated the same. `channels.test.ts` walks every river on the ground as drawn, near and far. After a change to either, or to rivers in the bake, run it on the real world: `BAKE=public/world npx vitest run src/layers/terrain/channels.test.ts`.
- Roads lie on a bed. Near a road, `beds.ts` keeps the ground of the finest tiles (depth 10 on) close to the height recorded for the road, so that it doesn't climb each small bump. Water and landmarks win over it. `tools/roads` finds those heights: see "Roads" in `WORLD.md`.
- Baked detail fades out over the last 40 samples beside a missing neighbour, so uneven depth leaves no step. Keep what matters in a spot further in than that.

## Ground that changes

Two things shape the land after the bake, and both may depend on the date.

- **A hole** is one line in `src/core/hollows.ts`. It opens when its place is `gone`.
- **Anything else** is a `Form` in `src/core/reshape/`. Its `shape()` gets the height at a point, in feet from the middle of the place, with the state that the place is in, and answers with the height that it should have, and if you like with the kind of ground and how much of it is wood. It may also name a lake, which fills and drains by itself. Land is drawn in cells of 220 feet where nothing else is asked, so a form with something narrower in it names a circle under `finer`, as `alcair-dal.ts` does for its gorge. `rhuidean.ts` there is the example: a valley, its mountains, and what the story does to both. `merrilor.ts` only adds to the land that is there, which is easier where the land round about matters. Add yours to `FORMS`, and its subject to `src/story/changes.ts`.

Each form stands alone in the country round it, so bring its height back to the land's own before `reach` ends. The baking of the roads knows nothing of forms yet. None that changes a height has a road near it. Should one come near, give `tools/roads/ground.ts` the forms as they stand at the opening, and count them in the name of each tile. The bake loads `index.ts` and the forms all the same, so a new form bakes the world again, and its file goes in both cache keys of `.github/workflows/check.yml`. A test tells you if you forget. A form may also answer `bare(state)` with circles of ground, in feet, where no farm lays its fields and hedges: `emonds-field.ts` there clears the land round a village that gets ready for a fight. `dated.ts` is kept apart so that a new chapter in the story doesn't.

When the date turns one of them, the terrain remakes the tiles that it touches, keeps the old ones on screen until all the new ones are there, and then lets the one pass into the other for a couple of seconds.

`src/layers/fog/` draws banks of fog by date, from the list `BANKS`. Falme's is white all through for a chapter. Rhuidean's is hollow and has two skins, one seen from outside and one from within. The style dyes them in `fog()`, and while the camera is inside the layer sets `uBlind` (how thick the gray is round it) and `uDome` (how much of the light is the dome's own). A style without those has clear air in both.

## Solid things

What looks solid is solid, at every height and whichever layer drew it. The camera slides along a wall, flies under an arch and comes down on a roof. All of it is in `src/core/solids.ts`.

A layer that draws something solid calls `laySolids(source)`. A few times a second, near the ground, the source is asked what stands round the camera, and answers with the triangles it is drawn with. So there are no second shapes to keep in step, and a new building is solid without anybody thinking of it. Towns answer from the numbers they send to the graphics card (`settlements/solid.ts`), and models from their meshes (`putModel()` in `src/core/hull.ts`, which finds the near ones of half a million triangles at once). `src/layers/solid.test.ts` fails if a layer draws something and neither reports it nor says on its list why not. Other tests go round whole kits and every landmark.

- **Some things let one through**: leaves, grass, hedges, water, light, steam, what is painted flat on the ground, and everything that lives or travels. In a landmark that follows from the role a mesh is made for (`madeOf()` in `src/landmarks/kit.ts`), or from `groundData(mesh).soft`.
- **A surface only stops what comes from the side it shows.** So nobody is ever shut in: whoever finds themselves inside a closed house flies straight out.
- **The body** is the height of a brow above the eye and comes down to the knees. It slows for the last foot before a wall and drifts out a little as it goes along one. Below 9 ft, and wherever its feet are on a floor, it walks: it climbs stairs and stops at a table. In the air it has legs, and can stand on a roof. A wall that leans carries nobody up. Pressing on downward from there sets one down in the street.
- **Doors stay the way in.** A door with rooms behind it is a gap in the wall, and someone who flies at it from up to 40 ft away is led into the opening. Indoors the rooms have rules of their own, in [ROOMS.md](ROOMS.md).
- **Trips go through everything**: a search, a journey, a button, a ride. They know where they are going.
- **A roadway over water** is ground to whoever is above it, and a roof to whoever is below. Use `spans()` in `src/core/ground.ts`.

`solidity.on` is the one switch for the whole map, and `flight.solid` is the same one for scripts. A script that flies a fixed route and measures it should turn it off, as the recorder does, or a new house on the route changes what it measures.

## The globe

The world is drawn on a sphere, since Alexandra tried it on 1 January 2027 and chose it. `src/core/globe.ts` explains how it works.

- Work in flat book miles and scene units as always. The globe comes in at the very last step, and near the camera the two agree.
- In a shader, go from a scene position to the screen with `toClip()`, `toView()` or `toClipAlong()`, or put a vector from the eye through `eyed()`. The camera's matrices alone are wrong on the globe. Give `sight()` the vertex's own position, not a varying.
- On the CPU, put a scene position through `bent()` before measuring its distance from the camera, its place on screen or whether it is in view. three.js culls by flat positions, so `src/core/view.ts` does that instead.
- `globe` is null only in the gallery and some tests, whose ground is flat. The shared shader helpers allow for that; the map's own layers needn't. In `src/flight/rig.ts`, move with `go()` and measure with `way()`. Long trips follow `globe.arc()`.
- Round the poles, where no book says anything, `Surface.bare` tells the style how unfinished the map is. Styles may ignore it.
- `node tools/globe/look.mjs OUT orbit pole street` takes pictures.
- Where each place lies on it: `tools/globe/layout.py`, and what gave way: `world/skeleton/globe-report.md`.

## Phone budget

The flight fails above 150 draw calls or 850,000 triangles in total on `low`. It was 500,000 until a recording on a Pixel 9 showed the card idle for half of each frame (SMOOTHNESS.md). Rough shares. They add up to more than the limit, because the ground takes the most from high up, where towns are small:

| Layer | Draw calls | Triangles |
|---|---|---|
| terrain | 60 | 200,000 |
| water and roads | 20 | 45,000 |
| settlements: the graphics card counts them, and details come in later above this | 60 | 550,000 |
| vegetation: thins out the same way, and a wood and a city are never both at their most. Five draw calls for each kind of tree in view | 40 | 300,000 |
| blight: what grows underfoot within 250 to 550 feet, and nothing anywhere else | 6 | 90,000 |
| landmarks | 25 | 50,000 |
| sky | 5 | 5,000 |
| wayfarers: two draw calls for each of three sorts in reach, and one for lanterns | 7 | 80,000 |
| traffic: up to four draw calls for each kind of vessel in reach, and two more | 25 | 20,000 |

## Skipping what is off screen

The app skips an object with `frustumCulled` whose bounds are off screen or behind the globe (`src/core/view.ts`), but it only knows the bounds of geometry as stored. Our shaders raise the ground and place instances, so most layers turn that off and must do the test themselves:

- Split the layer into pieces small enough to skip: a patch of ground, a stand of trees, a block of a big town. Test each against the camera's frustum.
- Or let the graphics card do it: see `Picked` below.
- Keep one instanced mesh for each shape, and copy the visible pieces' matrices into it only when the set of visible pieces changes. Do not make a mesh for each piece.
- If the stored geometry is where it is drawn, as with landmarks, leave `frustumCulled` on. If a shader only lifts it, as with lakes, widen its bounding sphere to match.

**Do not add hiding of what stands behind hills or houses without measuring it on a phone.** We built it and tried it on a Pixel 9 on 31 December 2026. In a street it halved the triangles and saved 1 ms a frame. In the other views it cost more than it saved, because the script that decided what to hide took 4 to 5 ms. The code is in the project's files under `engine-stress/`.

## WebGPU

The map runs on three.js's `WebGPURenderer`, and only there: a browser without WebGPU gets a picture and a few words. Measured on a Pixel 9 on 1 January 2027, in an invented city of 50,000 houses with the Woven cloth, in milliseconds a frame:

| View | WebGL 2 | WebGPU, same work | WebGPU, graphics card picks each house and tree |
|---|---|---|---|
| Street | 13.8 | 10.2 | 6.5 |
| Rooftops | 21.0 | 14.6 | 9.4 |
| Over the city | 19.1 | 18.0 | 13.4 |
| From the mountains | 10.8 | 13.6 | 10.0 |
| Over a city three times as big | 40.4 | 36.5 | 27.9 |

That is one run, each way timed twice, except the bigger city, timed once. Drawing depth first and Babylon.js gave no clear gain. Trees and towns are picked by the graphics card, and everything else is still the middle column.

- Import from `three/webgpu` and `three/tsl`, never from `three`: two copies of three.js don't work together.
- **Never mark a buffer `DynamicDrawUsage`.** This version of three.js then sends all of it every frame, changed or not. Set `needsUpdate`, with `addUpdateRange()` for the part that changed.
- On a machine without a graphics card, Chromium draws WebGPU in software only with the flags in `tools/browser.mjs`, and only the full browser can. Install it with `npx playwright install --no-shell chromium`. Edges aren't smoothed there, because four samples a pixel made every triangle take four times as long. So no automatic check sees smoothing. GitHub's machines also need the package `mesa-vulkan-drivers`, or Chromium's graphics process crashes at its first drawing.
- A page screenshot there misses what WebGPU drew. Read the canvas with `toDataURL()` straight after a frame, as the flight does.

## Shaders

They are written in TSL, three.js's shader language in TypeScript. There is no GLSL, `ShaderMaterial` or `onBeforeCompile`.

- Build a layer's shader with `styledMaterial({ clip, color })` from `src/core/shader.ts`. `clip` is the vertex stage. `color()` runs in the fragment stage and returns linear colour and alpha: call `style.shade.terrain()`, `water()` or another, then `style.shade.haze()`. Hand values over with `varying()`.
- Many of one thing: `new Instances(shape, material, most, { aExtra: 1 })`. Write `matrices` and `extra`, then call `show(n)`.
- So many that sending them hurts: `Picked` in `src/core/picked.ts`. The things stay on the graphics card in slots of a fixed size, and a compute shader picks each frame which to draw and in which shape. The page sends a thing once, and one row of numbers a frame for each slot. What a thing looks like must come from its own numbers, never from its place in the list, which changes from frame to frame. Once sent, the page keeps no copy of it. The lists of what to draw lie end to end in one buffer, so another shape costs next to no memory, but each shape in view is still a draw call. Trees (`src/layers/vegetation/`) are the simple example. Towns (`src/layers/settlements/pool.ts`) have some 75 pairs of a shape and a material, which they add as they meet them, and districts of any length, cut into slots of 32. In a wood from above, a phone draws about 3,500 pieces of wood, most of them four crowns, where it had 2,300 trees, and a turn or a step sends none of those again. The cost on a real phone has not been measured yet.
- A building, tree or landmark takes its material from `style.material(role, { tint, place })`. `place` is a `Placing`, which says where each vertex goes: `inMesh`, `seated`, or your own.
- `toVar()` anything used twice, or its sums are written out again at each use. Only a `toVar()` can be changed inside `If()`. A `return` inside `If()` doesn't leave the function, so set a variable in each branch.
- Values that change each frame are `uniform(...).setGroup(renderGroup)`. In a shader, read the scene's own from `sceneUniforms`.
- `worldAt()` is for patterns only: it runs on across the seam, so it isn't a position.
- Materials write screen colours themselves, which saves a full-screen pass. To restyle, make a new material and dispose the old one.

## Depth

Two surfaces in one plane flicker: the graphics card can't tell which is in front, and bits of both show. Four rules keep that from happening. Only the first asks something of a builder.

1. **What lies on the land is part of the land.** Roads, squares, yards, beds and lawns are painted by the ground's own shader (see below). Never lay a flat part on the ground.
2. **Depth runs backwards**, from 1 near the eye to 0 far off, in 32-bit floats (`reversedDepthBuffer`). It then tells about a ten-millionth of the distance apart, near and far alike: a hundredth of an inch at a mile. The usual way round, seen from the street, it was a quarter of an inch at 1,000 ft and two feet at 2 miles. So a gap of a quarter of an inch holds as far as one can see it.
3. **Where two things share a plane, the smaller one shows.** `solidMaterial()` brings each thing nearer by four millionths of its distance for every time its size halves. That is far less than a pixel, and comes out the same in every frame. Of two parts of a building that are within a halving of each other, the kind that the recipe put there later shows (`late` of a part, from `src/kits/late.ts`; about six kinds of one size are told apart, then it begins again). For an eye a few feet away that only works because a part keeps its place to a few millionths of a foot (`lost()` in `settlements/stock.ts`). Anything without a `place`, such as a landmark's own walls, lies behind, and two of those must be kept apart by hand.
4. **Within one part of a kit, what was modelled later lies in front.** `setApart()` in `src/kits/flicker.ts` moves it out by a quarter of an inch when the shape is made. Ships and wagons are put through it too. Another sort of shape that is built from a `Model` needs the same call.

- A sheet over the whole screen that stands behind everything takes `farthest()` for its `clip`. What the camera sees comes from `sightOf()` in `core/view.ts`: three.js's own sides of the view take depth the other way round.
- `pull()` still brings water and lamplight nearer by a share of their distance, as they lie over ground that is drawn coarser far off.

## Water and roads in a style

- `shade.water()` gets `s.shore` in **miles**, not samples: 0 at the shore, negative outwards. On a river it is the distance in from the nearer bank.
- `flow` is 0 on seas and lakes. On a river it is 1 plus the miles downstream from the source, so `(flow, s.shore)` are coordinates that follow the current.
- In the mouth of a river, the sea's own surface lies under it: `channels.ts` digs the bed deeper from 3 ft above the sea down. Where the line lies at height 0, the river fades out over it from the banks inwards (`left` in `ribbons.ts`), so no style has to draw the change from one water to the other.
- Lines only a few threads apart clash with the screen's own rows where water is seen edge-on, and show as great wavy bands. Woven draws a river's lines only where `seen()` from its `weave()` says threads are wide enough on screen, and broad sheets elsewhere.
- **Roads are part of the land.** Within about 2 miles of the ground there is no road surface at all: the ground's own shader draws it, so it can't float, flicker or tear. `core/ways.ts` keeps plain shapes (a stretch, half its width and a kind: grass, trodden, water, dirt or paved). A layer hands them in with `layWays()`, which gives back what takes them off again. `core/waypaint.ts` sorts them into cells round the camera, and `s.ways(offset, rough)` gives a style the weight of each kind. Yards, garden beds and lawns are ways too: `plotsOf()` is a whole row of yards in one shape, each with something of its own growing in it, and trodden ground marked `BEDDED` has beds wherever nothing else lies. Past 2 miles, `greenOf()` carries how green each piece of town is. Never lay a flat part over a road, a street or a yard. Raised stones over the dirt are fine.
- **A hole in the land** is a shape of the kind `PIT` in the same sheets: the ground's shader draws nothing inside it. Whoever digs one builds its bed and sides, with a kerb or a wall over the edge. `settlements/moat.ts` does it for moats. From about 16 miles off the hole is closed, and by then it must be too narrow to see. `elevFt()` knows nothing of it, so nobody can go down into a moat. A pit wide enough to fly into tells the camera of itself with `digGround()` in `core/ground.ts`. `settlements/dig.ts` makes those, such as the giant’s at Tremonsien: give a lone place a `dig` in `lone-places.ts`, with the subject of `story/changes.ts` after which it opens if it isn’t always there.
- From 1.3 to 1.8 miles up the lines of `water/ribbons.ts` fade in over country roads, as threads for the far view. They call `shade.terrain()` with `s.baseColor` set to `roads.color` and biome `Beach`. `roads.dash` is in CSS pixels.
- Rivers and roads keep their true width on the ground. Once that is under 1.7 CSS pixels they become a thread that wide, and grow fainter instead of wider. They keep one course from every height, to within about two pixels. A town only stays on its bank if it keeps its size on the ground too.
- A road stops at a river. Water under 900 ft across gets a plain stone bridge in the `stone` material, unless a landmark stands there. Wider water gets a ferry, and so does a crossing that `ferries` in `world/trade.json` names with its `road`. `roads/landings.ts` says where, `roads/ferries.ts` draws a jetty on either bank, and the traffic layer has the boat. Bridges and jetties are ours, and so are all ferries but those in that file.

## Style packs

A folder in `src/styles`. `npm test` checks it is complete. `DEFAULT_STYLE` is in `src/core/styles.ts`.

- `sun.dir` points from the ground to the sun: x east, y up, z south.
- CSS properties every pack sets: `--ui-bg`, `--ui-text`, `--ui-muted`, `--ui-accent`, `--ui-border`, `--ui-font`, `--label-text`, `--label-halo`. `--label-font` comes from `labelFont`.
- `shade` holds the pack's shader functions: see `Shade` in the contract. `post` is optional and costs a full-screen pass.
- Outside the packs, `src/` has no colour values.
- Optional extras. The sky layer looks for these uniforms and stands the sky along them: `uWheelDir`, `uSkyRight` and `uSkyUp` (`Vector3`, towards the Wheel, and to the right and up from there), `uMoonDir`, `uMoonRight`, `uMoonUp`, and `uMoonFace` (`Vector2`, see `heavens.ts`). See "The sky" below. `shade.smoke()` draws a whole plume as one shape, from the puffs that `src/layers/sky/smoke.ts` hands it. `shade.cloud()` is one billow of a cloud bank, for any layer or landmark that draws clouds.
- Smoke rises from every visible `Object3D` named `smoke-vent`. Its world scale is the vent's true radius. Vents belong on landmarks that are ground.

### The sky

- The Wheel is the sun. It, the stars and the moon go round the globe by the clock alone (`src/layers/sky/heavens.ts`). **Never let the camera move them**, neither by flying nor by climbing, and never tie them to a place on the ground. Alexandra disliked both.
- A day takes 24 minutes, and over the Westlands the night goes by quickest, so on the far side of the world nights are long. The map opens just after midnight over the Westlands, with the Wheel behind the world. The moon opens in the phase it really has that day.
- The clock button on the timeline chooses an hour and holds it (`ui/hours.ts`, `SkyClock`), so nobody has to sit out the night. Only time itself and this may turn the sky.
- `?hour=6.5` stops the sky at that hour over the Westlands, and `?moon=7` sets the days since new moon. Pictures to compare need both, and `tools/globe/look.mjs` has them as options.
- Any place's hour comes from how high the Wheel stands over it. In Woven, `haze()` dyes everything by that, so whatever is drawn must go through it with its true `miles` and `dir`. Night must stay light enough to read the map by.
- What shines at night sets `shine` in `shade.ts`: cities, coasts, everything in the `glow` role, and `crystal` that is brighter than about 1.2.
- Relief is lit from the Wheel near the ground by day. From high up and at night it is lit from the north-west, as on a shaded map, because mountains lit from the south look like valleys to most people.

### Woven

- Threads are anchored to the ground and double in size with distance, so they stay a few pixels wide. `w.mid()` gives a value at the middle of a thread: use it for anything that varies, so each thread keeps one colour. What varies faster than a few threads gives loose blocks, so light comes from `Surface.broad`, never from `Surface.normal`: from high up the ground's own slopes are finer than a thread, and neighbours would flip between lit and shaded. The terrain reads `broad` from a coarser ancestor of the tile.
- It paints from `biomeA`, `biomeB` and `biomeMix`, not `baseColor`. `Beach` is the exception: it takes `baseColor`, so a road shader should pass `Beach` with its own colour there.
- Call `shade.terrain()` and `shade.water()` outside any branch: they use screen derivatives.
- **It is one cloth, not loose blocks.** Shapes are broad and closed, with stepped edges. Never pick a colour from a thread's own random number: it reads as scattered cubes. Use `swell()` for soft variation, `layers()` for sheets along the land's height, `billow()` for smoke and cloud.
- Colours are mixed as they look on screen. `lin()` turns them linear at the end.
- `Surface.world` repeats every 1,024 miles, so noise needs a period that divides it. Near 1,024 it is too coarse for threads underfoot, so the cloth counts from `uOrigin`, which is whole miles, and the optional `Surface.part`.

## Landmarks

A folder in `src/landmarks`, with the same name as `landmark` on its place. A place may name one that isn't modelled yet.

Write `build` as a generator (`*build`) and `yield` in its loops, every half millisecond or so, with `yield* kit.build(style)` and `yield* patch(...)`. The layer builds it between frames, and the next finer model before the camera gets there. Tests use `buildNow()` and `seatNow()`.

A landmark can have more, all of it in `PlacedLandmark` in `kit.ts`. Shayol Ghul uses every one.

- **`dated`** names the subjects in `src/story/changes.ts` that it goes by. `build` gets the date as `now`, and the model is built again when one of them turns. The old one stands until the new one is ready.
- **`parts`** are pieces with a middle and a size of their own, so that a cave or a camp is only there from close by. They are built, seated and dated like a whole landmark. If a part lays finer ground over the coarse ground of the whole, sink the coarse ground a little under it, and give both the same fixed height to stand on: two that each look for the ground beneath them part ways when the terrain sharpens.
- **`ways`** are paths for the ground to paint, in the shapes of `src/core/ways.ts`. They go on the terrain and on every `patch()` but fog.
- **`rooms` and `decks`** are for a landmark that one can walk into: [ROOMS.md](ROOMS.md). A deck is a terrace or a quay high over the land. Close over it one stands on it, its edges are fenced but for the sides in `open`, and `gaps` leave the doorway free. From further off it is only a part of the model. `STAND_BACK` in `src/flight/landing.ts` can set people down on it.
- **A cave** is an opening in the ground (`hole` of a patch, and a `Way.Pit` shape for what lies beneath it) with a room behind. Ground that should close over the room again has `roofs: true`. `groundData(room).cave` says where its floor, roof and walls are, and the camera then walks in, keeps under the roof and stops at the rock (`src/core/caves.ts`). The land's tiles have flaps under their edges, which would hang down into a cave as shallow as the Eye's: `SHALLOW` there says where they are left off. To look at a cave, `tools/globe/look.mjs --under x,z` counts heights from the ground at one point. What daylight never reaches takes `Shade.pit`, which has a light of its own. A style without it gets plain stone and glow.

## Towns and trees

- `culture` on a place picks a kit in `src/layers/settlements/kits.ts`. An unknown one falls back to the region's kit, then to `generic`. A people with finished houses in `src/kits` lends its plain walls and roofs from those (`lookOf()` in `dress.ts`), so the two can't drift apart. What the books say about one town goes in `own` in the same file. `market` there moves the point where its roads meet away from the middle, as at Whitebridge, where it is the foot of the bridge.
- A town is laid out from the ground it stands on: roads that reach it become gates, and rivers and sea stay clear. One recorded in the water is drawn on the nearer bank.
- Most towns grew and were never planned. `settlements/grown.ts` lays those out in the order that town historians read from real ones. The roads come first, then the market where they meet, as a widening of the road with a shape of its own. Lanes then cut the land behind into smaller and smaller blocks, and each ends at an older one. Last come the plots, narrow in front and deep behind, from the widest streets to the back lanes. No two share any ground. How deep a plot is follows from the people a city is said to have (`plotsOf()` in `plan.ts`). `settlements/market.ts` sets out the stalls, pens and carts. The books give hardly any town's plan, so all of this is ours unless a record says otherwise, and the sources are named at the top of both files. Towns that somebody planned keep their own code: a chart, `layout: 'grid'`, Tar Valon, the holds.
- Between the towns, open country is laid out in squares of four miles round the camera (`roam()` in `index.ts`, `country.ts`): villages, hamlets, farms, manors, inns, mills, houses along the roads from a town's gate, and ruins. `lived.ts` says how settled the land is. What the books say of a stretch is in `research/countryside.json`, where it lies is in `world/country.json`, and it always wins, with how far houses run on outside each town (`suburbs`) and the ground its people keep bare (`bareFt`). Everywhere else it is a guess from nations, towns and roads. No single farm or ruin there comes from the books, and a place they name belongs in `research/` instead.
- Cities stand at their real size, in `world/cities.json`. One marked `open` there has farmland inside its walls (none is now). A great city stands back from a wide river until its edge is on the bank. From far off a city is sent without its houses and smaller blocks (`distant()` in `index.ts`), which would fill a phone's memory, and they are sent for well before they could show. Its largest blocks stand until they are there, also after a jump. Its houses must hold its people, at 3.5 to 8 to a house; `people.test.ts` checks the cities whose numbers are told.
- A city that no one planned is laid out by `quilt: true` in its chart (`charts.ts`), as Caemlyn is. Its wall takes in far more ground than its people could fill, and they all go on foot, so `walking-city.ts` asks at every point how close people would want to live there: closest round the inner city, along the great streets, by the gates and round the inns that the books place. `quilt.ts` fills the land with quarters that each have a direction of their own. In a close one the streets lie about 200 ft apart with lanes cut through, and `rows.ts` builds both sides wall to wall, about a dozen houses to an acre. An open one has lanes round it and fields, orchards, pasture and garden beds inside. In the inner city `wound()` leads the streets round the foot of the palace hill, and the closest houses stand right under it.
- Look from eye height before you call a great building finished. Something huge on open ground can't be overlooked, while the same thing behind four storeys on an 18 ft street can: that is how Rand could climb the palace's wall without knowing it (EotW 39). A building whose real shape is smaller than its rectangle says so in `covers`, so that the houses can come up to it.
- Some close quarters have a market at their heart. `squares.ts` ends the side streets at it, leads one round it, and shares out what is sold: hay and horses near the gates, on trodden ground, cloth near the middle, greens here and there. Cities of the other kinds have their markets from the same file. `ruled()` frees whole blocks of a grid, as far to one side of the middle as to the other, `scattered()` finds ground in a city that winds without a quilt, and Tar Valon, whose quarters come from the same quilt, lets it choose the heart of a quarter. By the water one of them sells fish, except in Tar Valon, which has its Great Fish Market. Which market sells what is ours.
- `views` in a chart names what was laid out to be seen and from where. No building there stands higher than the line of sight. Caemlyn has one: from the palace's garden wall to the last curve of the main street (EotW 39). A test walks the line over the hills.
- A planted street has a green middle (`open` on a `Street`: how wide). `lengths()` in `plan.ts` ends it well before a gate or a crossing, where both halves join, and narrows the paving to the arch.
- `world/hills.json` raises hills under a town that the books tell of, in steps. The page adds them (`core/hills.ts`), so a change there needs no new bake.
- A town there can have `terraces`: hills cut square to a grid of streets, as at Cairhien. Each crossing has a level, and the steps between two levels lie halfway from one street to the next. The town's middle is set so that a step always falls between two samples of the ground, 47 ft apart, since the land can't be any steeper than that. `settlements/terraces.ts` covers that slope with a wall as thick as it is long, and puts a stair through it in a narrow street. Broad streets have ramps, which are in the land itself. The other hills of such a town have to stay outside its walls, and a test checks.
- A town covers the same ground from every height. From afar plain blocks stand for its houses (`settlements/blocks.ts`): each covers the ground of the houses it stands for and no more, and is up before they sink into it.
- A town is split into districts of about 1,000 ft. Far off, plain blocks stand for its houses. Nearer, each terrace is there at its own size. Within about a mile on a phone, less in the busiest views, `close.ts` takes over with row houses, the wings they have grown, and what stands in their yards (`src/kits/yards/`).
- A town's streets, squares and village grass are ways of the land too. Call `b.lane(points, width, way)` for a path, or with `Way.Water` for a stream or a canal too small to be a river of the map, or add a `strip` or `floor` with `Use.Ground`: `paint.ts` turns both into shapes. Where a country road comes in, `armOf()` gives its course, and the street follows it. Say so to `b.ground.take()` as well, or trees and houses will stand in it.
- Towns are drawn up in workers (`settlements/draft.ts`, asked through `desk.ts`), and only arrays of numbers come back (`stock.ts`). There are up to three, two on `low`, and any of them may get any piece of work. So a plan, a district or a shape must come out the same whoever draws it up and whatever came before: draw every chance from a seed of its own, and keep nothing between orders but what is worked out from the order alone. Work waits at the desk, nearest first. A district needs its town's plan, so the others lay a great city out for themselves, and a worker is let go after 20 seconds without work. Each takes about 45 MB, and the plan of a great city 65 more. So `plan.ts`, `blocks.ts`, `close.ts`, `kits.ts` and what they import, with all of `src/kits/`, must stay free of three.js. The page itself imports only `basics.ts` and `size.ts` from them, or it would load every kit twice. The page works out what the plan has to know of the ground first (`survey()` in `site.ts`): roads and rivers as lines, water and farmland as a small grid. It then only sets the parts on the ground and colours them. Without a worker, as in the tests, the page does the same work in small steps. A town that is ready late comes up house by house. To see what a plan costs, run the `Draughtsman` in Node with `--cpu-prof`: a city of ours took 34 seconds once, and nearly all of it was one sum in `src/kits/shapes.ts`.
- **Nothing in a town may switch on or off where people can see it.** Every part grows on the graphics card by its own distance (`standing()` in `pool.ts`), worked out anew each frame. The page only says, every 0.15 s, what share of a district to show (`look()` in `index.ts`), and that share must be at least what the card will show. A detail in `close.ts` needs `seen`, its size in feet: it begins at a few pixels and is whole at twice that. Anything that replaces a far part needs `far`, the height, base and colour it starts out with, and must match the far part exactly. A test compares the two. Over budget, `uSeen` shrinks slowly, so details come in later and never by district.
- Check a town from 5.5 ft up, where one stands, from the air, and while flying forward.
- `standingSpot()` in `settlements/footprint.ts` gives an open place to stand in the nearest street, and the way to look.
- What stands in a town stops people by the box of each part. A part from a kit that leaves much of its box empty, such as an oval hill, is cut into strips as wide as it really is there (`settlements/outline.ts`), and `outline.test.ts` walks the edge of every large building in the kits to see that something is drawn where one is stopped.
- Tar Valon's houses are in `settlements/tar-valon.ts`. They stand on the level of its landmark and use the landmark's ground plan. The Tower, its grounds, the Ogier Grove and the monuments in the squares are in `settlements/tower-grounds.ts`. Near by, the landmark keeps only a thin shaft inside the kit's Tower, because holes are torn in that one from TGS 40.
- The Aiel's holds are canyons among buttes, built by `settlements/hold.ts` on level ground out of sections of `slope()` from their kit. Cold Rocks follows the books. The others are smaller and set by their seed.
- The Rahad, over the river from Ebou Dar, is laid out by `settlements/rahad.ts`: it finds the bank and runs its streets and canals along it. Another city's far bank can have one too, through `across` in `charts.ts`.
- Ebou Dar itself is a city of islands: `canals: true` on its chart sends it through `settlements/ebou-dar.ts`. The great canals and streets are drawn there by hand, and the islands grow round squares between them. `settlements/canals.ts` digs every canal as a pit in the land, with walls and level water, and puts a bridge wherever a street crosses, so a street may simply be laid over the water. Towards the harbour the city ends at a quay that follows the shore (`quayOf()`).
- A place can have a plan of its own, drawn by hand: see `emonds-field.ts` and `drawn` in `plan.ts`. It stays exactly on its position, and it draws its own water, so its river line should start where the plan ends.
- Nothing may read as a loose piece on the cloth. Trees are for low flight only: they stand where tree cover is above 0.35, keep their true size, come to stand for the wood round them as one low canopy with distance, and sink into the ground within a few miles, or as the camera climbs, where the style's own ground shows the woods. Fields join into one quilt, and a town's floor holds its houses together from afar.
- Trees need `cover()` on the terrain service. Without it there are none.
- `src/trees/` makes the trees, for the woods and for anyone else. `species.ts` holds a plan for each of the sixteen kinds: size in feet, trunk, boughs and leaves. `sheets.ts` cuts it from cloth in three levels. Each level starts out as exactly the one before it, because every corner carries its place on the coarser sheet (`aFrom`), and `grownTree()` in `grow.ts` eases it out with nearness. So a level may take over anywhere at or beyond `boughs` and `leaves`, and nothing pops. A test holds every kind to that.
- `world/trees.json` says which kinds stand in which region, with the chapters it rests on, and `also` names the trees of the books that a kind stands in for. `woods.ts` turns it into the tree for a place, with needles favoured up high and in the north, blighted trees in the Blight and scrub on dry land. Deeper in the Blight more and more of them are `clawing`, which tremble and now and then lash out at the ground (EotW 49; the timing is ours): `writhe()` in `grow.ts` does both. It goes by the place alone. Its map of a region is the smallest ring round the place. Stedding have a wood of their own there, lived in or abandoned.
- Towns plant the same trees. `b.tree(use, x, z, room, sort)` in a plan picks a kind that grows round the town (`trees` in `site.ts`), a fruit tree or a willow, no taller than its kind. One part is a whole tree, with the shape `tree-<kind>` and the material `tree`. `settlements/trees.ts` has the rules, and `pool.ts` draws it in the same four shapes as the woods do.
- For a new kind: add its name and plan in `species.ts`, its three colours (leaves, the leaves of some, bark) to `trees` in every style, and its share in `world/trees.json`.
- No wild tree or plant stands on a road, in a river or in a lake: `src/trees/clear.ts` knows their edges to the foot, from `world.json`.
- What grows at the foot of the trees and in open country is `src/layers/undergrowth/`: grass, flowers, ferns, brambles, bushes, reeds and fallen leaves, cut in `src/trees/herbs.ts` in three levels like the trees. All of it keeps its true size. The lattice has ranks: the many of the lowest show for some sixty feet, and each rank above has a quarter as many and shows twice as far, to about a thousand feet. Each plant rises out of the ground by its own distance, so nothing is swapped and no edge shows. On tilled ground crops grow in its place (see Farmland), and towns keep to themselves.
- `world/undergrowth.json` says what share of each kind of ground has which plants, and which regions differ, with chapters where the books speak of it. `src/trees/meadow.ts` turns it into the plant for a place. A new herb needs its cut in `herbs.ts`, three colours in `herbs` in every style, and a share there.

## Farmland

- `world/farming.json` says what each land grows, what stands round its fields, which beasts it keeps, how many people a kind of place has, and how much ground a person needs. Every entry has its basis. For a new land, or a change in one, edit only that file.
- `src/farmland/tilth.ts` says how much of the ground is worked, anywhere. Every inhabited place gets the fields its people need, round its houses. In between, the land is worked as far as `lived.ts` says it is settled: by villages, hamlets and farms (`steadsIn`), each with fields of its own, and without gaps round the great cities. The towns layer puts the houses at the same spots. Nothing is worked on steep ground, rock, sand, swamp or in the Blight.
- It runs in the terrain's workers, for every tile, and lies in the byte of the trees (`packGrowth`). `terrain.cover(p).tilled` gives it back, and `trees` is 0 in a field that is worked.
- `src/farmland/plots.ts` cuts the whole world into fields of about 6 acres, and `shader.ts` does the same on the graphics card. They must agree to the last bit: change both together. A field is worked when the ground there is tilled by more than its own `threshold`. What grows in it follows from its land and its own number, as does what stands on each line between two.
- The colours are `crops` in the style pack. Woven draws fields from near by, parcels of eight or so from a mile or two up, and above that a quilt whose pieces join into ever larger ones.
- What stands in the fields is `src/farmland/standing.ts`: hedges, stone walls and rail fences on the lines that the ground paints, orchards, olive groves, hedgerow trees, haycocks and grazing beasts. All of it follows from the place alone. `src/layers/farmland/` shows it. Each thing rises out of the ground when it is a few pixels tall, by its own distance, so low things show for some 1,500 feet and trees for most of a mile. The beasts round the camera are also in `src/farmland/herds.ts`, for a layer that moves them. Shapes are in `stock.ts`, cut in three levels like the trees, with three colours each in `stock` in every style.
- The crops grow in the undergrowth layer, on its lattice: `tuftAt` moves a plant into its row and keeps lanes and the strip round a field clear. Plants in rows show for some 250 feet, as a few of them far apart look like shrubs.
- Nothing stands in the fields inside a great city yet, only on the ground's cloth, because a city's outline does not say where its open land is.
- `keepClear` keeps fields off ground that a place drawn by hand has other plans for.

## Traffic

`src/layers/traffic/` moves boats along the trading rivers and ships along the sea lanes, at their true size and speed. `world/trade.json` says who sails where, with sources. The numbers and every single vessel are ours.

- **Nobody remembers anything.** Where a vessel is follows from the clock alone (`trips.ts`, `fishing.ts`), so each makes a real voyage, everybody who opens the map sees it at about the same place, and what is out of reach costs nothing but a glance at a table. Keep it that way: no state, no random numbers.
- `track.ts` is the water that a vessel follows, over as many rivers as it takes. Ships keep to the right, and each kind has a lane of its own, so on a river and at anchor none runs into another. A test enforces it. Ferries cut across, and lanes at sea may cross. Routes that share water need different `slot`s.
- Shapes come from the ships in `src/kits/ships`, made once in a worker, in a rich and a plain form. To add a kind, give it a line in each table of `kinds.ts` and a look in `hulls.ts`.
- Rivers are drawn a little above the ground and nearer the eye (`water/ribbons.ts`). What floats on them must be so too, by slightly more: see `PULL` and `LIFT`.
- Berths off a port are shared out among all fleets that go there (`taken`). At anchor the sails are hauled up to their yards, in the shader.
- To look for collisions and plain bridges in the way after a change of routes or rivers: `BAKE=public/world npx vitest run src/layers/traffic`.
- A vessel shows from 2 pixels on, grows to its full size by 4, and never beyond it. At night its lantern shows for six miles as a point of light.
- Lanterns are the same for ships, wagons and riders: `Lanterns` in `light.ts`, a frame and a light that swing from a hook. `LAMP` in `rigs.ts` and `hookOf` in `kinds.ts` say where the hook is, and `crook.ts` draws the pole that ends there. A test fails if a lantern hangs from nothing.
- Fishing boats go by the people of each place on the water (`busy.boats`), but they don't lie evenly along it. `berths` in `fishing.ts` sets them out in groups of one to six, on the outside of bends, where a stream comes in and off the landings, with long empty water between. How many are out follows the hour and the winter (`outNow`): most at first and last light, hardly any by night unless `world/trade.json` says `lantern`. The others lie pulled in at the bank. When the hour or the date changes they row there, no faster than a boat is rowed, so `row` remembers how far each has come while it is in sight. The books tell of the fishing by lantern at Tear (TSR 2) and of the gale that closes a harbour. The rest is our own. Off the coasts the bake finds them water deep enough: `shoals` in `world.json`.
- `crews.ts` puts two or three people aboard each boat that is out and near enough to see them, in the dress of the nearest land. The books give two or three men to a boat at Illian (TDR 41). The rest is ours.
- Another sort of traffic is another `Mover`. One that stays near a place says so in `round`, and costs nothing from afar.

On the roads a second layer, `wayfarers.ts`, moves merchants' trains, riders, farm carts and people on foot:

- **How many there are follows from who lives there** (`busy.ts`, and `busy` in `world/trade.json`). Between two towns go the more travellers the larger and the nearer they are, each by the shortest way, so a road that leads to several cities carries the traffic of them all. Round every town and village go its own people and their carts, most of them not far. Villages that the map doesn't name stand every few miles where the land is settled. The numbers are ours, set so that the roads of which the books tell come out as told.
- `timetable.ts` is for the many: people on foot and carts. Each town has one, like a coach office: a slot every few seconds, and a party that sets out in it is home some turns later, just in time for the same slot. So nobody meets anybody in their lane, and only those within reach are worked out at all, however many there are.
- `afoot.ts` draws the people with the figures of `src/people`, in the dress of the nearest land, and the driver beside each cart. They share the crowd budget of the streets (`src/people/room.ts`): both together settle at about 1,500 at most.
- `stretches.ts` cuts each road of `roads` in `world/trade.json` at towns, at water without a bridge and where two roads are one. `rounds.ts` sends trains and riders round and round on a stretch: out on the right, a turn through a field at the end, and back. All of one sort keep one pace, so nobody has to overtake in their own lane.
- **Everybody keeps on the road.** Trains have the middle, and riders go next to them. Both fit on a plain bridge. Carts go on one side both ways, and people on foot on the other. A road of 30 ft can't hold all of them side by side, so `giveway.ts` has the outer ones step aside for as long as someone needs the room: riders for trains, carts for riders, people on foot for them all. The lanes in `rounds.ts` and `timetable.ts` are the places to which they give way, where nobody is in anybody's way, and `lane()` brings each in from there to the road. Carts and walkers leave the road otherwise only to rest beside it. Neither goes over a plain bridge.
- While a train turns round, and only then, riders and people on foot swing out round it (`Skirt`). Houses and trees keep off a strip 40 ft either way from the middle (`VERGE`, and trees 6 ft more). The fields where trains turn are `clearings` in `world.json`, which trees and houses keep off too: `npm run roads -- --lanes` writes them.
- At a ferry, trains turn round, and riders cross (`ferries.ts`), unless a town leaves them no road beyond it, as at Tear. The boat sails by the clock, and every party rides out just so far that it is back at the landing in time, so there is one party to a passage and nobody waits. Each road's crossing has riders of its own, and other riders keep to the road beyond them.
- `teams.ts` draws trains, riders and carts, each sort as one rigid shape. `aMove` says which corners are on a leg or a wheel, and the shader moves those by how far the wheels have rolled. Riders and drivers are figures of `src/people`, bent once into the seat by `seated.ts`, and `aMove` has how far each corner of them gives with a step. Riders come in four dresses (`RIDERS`), of which two carry a lantern on a pole.
- **The Tuatha'an** travel as caravans among the merchants' trains, in the same lane at the same pace (`busy.tuathaan` in `world/trade.json`, `caravan` in `rounds.ts`). Their wagons are those of `src/kits/travelers/wagon.ts`, painted with the cloth dyes of the style (`INK` in `inks.ts`). Some of their people walk between the wagons: `foot` of a party, drawn by `afoot.ts`. Their camps are towns of a kind: `settlements/camps.ts` has where the circles of wagons stand, `settlements/tuathaan-camp.ts` raises them, and round each great fire people dance (`dancing()` in `townsfolk/rounds.ts`). Show them as the novels do, by the rule in docs/PEOPLES.md.
- In place of an ox-cart, now and then a slot holds a small flock with its herder, or a peddler's wagon (`cartOr` in `rigs.ts`, `busy.among` in `world/trade.json`). Flocks are at home by night. Another thing that goes at a cart's pace within its lane needs a name in `TEAMS`, a length, a shape in `teams.ts` and a share.
- On a bridge everybody goes by the deck under the middle of the road, where the ground is the river bed. There they are lifted and pulled towards the eye a little more than the bridge (`PULL`, `LIFT`), or it paints over them. Near the ground the road is the ground itself, so elsewhere they stand on it as they are. From about a mile up all are lifted, before the road lines of the far view come in (`HIGH`).
- After a change of roads, towns, `roads` or `busy`: `npm run roads -- --lanes`, then `BAKE=public/world npx vitest run src/layers/traffic`.

## Animals

`src/layers/animals` draws herds that graze, look up, walk on, lie down and sleep at night.

- `homes.ts` lists the herds of places that are laid out by hand: the animal, how many, the ground they keep to, and how often they do what. Add a herd there, never as parts of a layout. Say in the comment what the books tell and what is ours.
- `mind.ts` is pure and decides what each animal does next. It changes gait only at the end of a round and by way of standing, keeps animals apart and off ground that `free` refuses, and walks them at the pace of their legs.
- `fields.ts` brings the beasts of the fields to life. `src/farmland/herds.ts` says which stand where near the camera, and they graze round those places, inside their own hedges.
- `wild.ts` says which wild animals live where. The land is cut into squares, each with its own dice, so the same deer are there when you come back and nothing is kept of a square left behind. To add a kind, put a line in `WILD`: its share of the squares by wood, height, season and date, how many go together, and how close you may come before they make off. Say at the top what the books tell.
- `air.ts` is pure too, and moves birds: a hawk soars, gulls wheel, and ravens fly in a loose flock.
- A herd is there only while the camera is near. Each kind of animal is one `Crowd`, made in a worker, and all are measured from below the camera. A kind holds about a megabyte, so those that nobody has needed for a while are let go.

## Journeys

`src/layers/journeys/` shows one character's road through one book and flies along it. Nothing shows, and no book's journeys are fetched, until someone asks.

- It reads `research/journeys/` itself, so a newly traced book needs no code. Its novel must be in `NOVELS` in `src/layers/ui/reading.ts`.
- **Spoilers.** `readUpTo()` and `mayRead()` in that file say how far the reader has come. Anything else that gives the story away should ask them too. Null means they haven't said: show nothing.
- The way between two stops is ours (`ways.ts`): the map's roads where they save a detour, rivers for boats, open sea for ships. None is drawn through the Ways, gateways or Portal Stones, or between two journeys.
- A stop the books only place `near` something is a ring, never a dot, and the strip says it is a guess.
- `flight.follow(ride)` lets a layer steer, one pose a frame. A hand, a panel or another flight ends it, and the promise gives false. After a `flyTo()`, compare `flight.moves` to tell whether it was left alone.
- To put controls along the top, use `topButton()` and `slots.bar` in `src/layers/ui/slots.ts`. Whatever sits at the bottom of the screen must keep clear of the timeline, which tells its height as the CSS property `--foot`.
- The map's date goes along: on `play` the world rewinds or runs on to where the road begins, and then time passes with the traveller (`datesOf()` in `books.ts`). See [TIME.md](TIME.md). When the journey is put away, the date stays.

## The Blight

The books give its look in EotW 48 and 49, TGS 22, the epilogue of ToM and AMoL 34. Four parts share it:

- The bake makes its edge ragged, with sick spots before it and sound ones behind (`_pock()` in `tools/bake/field.py`), but not within a few miles of where people live. How far the spots reach is our guess.
- The style draws the sick ground: in Woven `fester()` in `shade.ts`. It gives the air its reek by `uFoul`, a style uniform that the layer sets to how much of the country round the camera is Blight. A style without that uniform has clear air.
- `src/layers/blight/` grows what stands underfoot, and sends swarms of green lights over the trees at night (AMoL 34). Its dyes are `blight` in every style. That they lean towards the viewer, throb and creep is ours, and so is the pulsing glow of the ground's veins.
- `src/layers/signals/` lets messages run along the signal towers of the Borderlands: mirrors by day, fires by night or under the clouds of the last spring. `relay.ts` says when each tower speaks. The towers are places without a name, in `settlements/signal-places.ts`, and `node tools/signals/run.mjs` chose their hills (EotW 48, ToM prologue). A line stops at a tower that has fallen. The distances, the speed and the pattern of the flashes are ours.
- `src/trees/` and the vegetation layer have its two kinds of tree.
- `storm.ts` in the same layer hangs the storm over Shayol Ghul. It sets `uStorm` and `uFlash`, two more style uniforms, and draws lightning that strikes upward (LoC prologue, AMoL 37). One strike comes every few seconds and dies away softly. Keep it so: fast flashes can harm people. The storm ends with the light of AMoL 48. How far the gloom reaches is ours.
- `lurker.ts` there is what rolls over in the Thousand Lakes after dusk (EotW 48). It picks a spot near the viewer only while it is under water, so it always rises and sinks. Its size and how often it shows itself are ours.
- `garden.ts` there keeps all of this out of the Green Man's garden while he lives: no plant of the Blight, no reek, and butterflies that follow the viewer about. The garden's land is a form, `src/core/reshape/eye-of-the-world.ts`, whose `trees` says how much of it is wood. What stands in it is `src/layers/settlements/green-mans-garden.ts`, from the kit `green-man`, and its own trees and flowers are under `eye-of-the-world` in `world/trees.json` and `world/undergrowth.json`. How it changes in EotW 51, 52, 53 and after is the subject `green-mans-garden` in `changes.ts`.
- `src/landmarks/eye-of-the-world/` is what lies behind the arch: the passage and the cavern of the Eye, dated by the subject `eye-pool`. `hollow.ts` has the sums, `shapes.ts` builds from them, and a style shades it with `Shade.cavern`. The light is worked out once from the crystals that shine and kept in the corners of the rock. The town digs the hole that the first stretch lies in, and from there on the hill is thick enough to cover it. A test measures that against the land as it is drawn, in cells 250 feet wide, which is why the arch is higher than the middle of the clearing.
- `src/landmarks/shayol-ghul/` is the mountain with Thakan'dar, its valley, to the east. `shape.ts` and `hollow.ts` have the sums for the slope, the path, the pass and the cave, and the other files build from them. The books tell of each thing there and give few measures: every height, length and width is ours unless a comment names a chapter. The violet barrier before the cave stands only in the wolf dream (AMoL 49), so the map has none.

## Kits of building parts

`src/kits/` holds detailed parts and recipes for each culture, shown in `gallery.html`. They join the towns one people at a time, by `settlements/dress.ts`. [KITS.md](KITS.md) says how to add one and how it gets on the map.

Some of their buildings have rooms that one can walk into. `src/layers/rooms/` draws them, and [ROOMS.md](ROOMS.md) says how it works and how to furnish one. Behind the Waygates lies a place that is no room at all: see [WAYS.md](WAYS.md).

`src/people/` holds people in each land's dress, who walk the streets through `src/layers/townsfolk/` and are shown in `people.html`. [FIGURES.md](FIGURES.md) says how to dress a people and how to place a crowd.

## The test world

`tools/testworld/build.mjs` writes it to `public/test-world`, which is not in git. Everything in it is invented. It has every biome, place type and line type, tiles from z0 to z10 at uneven depth, a rich spot at `test-capital` with both kinds of fill, and an island on the seam. Its `culture` names are examples: the settlements layer decides the real ones.

## World tools

Python, one folder each in `tools/`. `npm run check:tools` finds `tools/*/test_*.py` (unittest) and runs them.
