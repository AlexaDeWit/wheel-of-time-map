# Working on the engine

`src/contracts.ts` holds the interfaces. This page has what they can't say.

## Running it

| Command | Does |
|---|---|
| `npm run dev` | Opens the map. Builds the test world first if needed |
| `npm test` | Unit tests |
| `npm run flight` | Flies a route over `dist/` on a phone and a desktop screen. Screenshots go to `out/flight`. Run `npm run build` first |
| `npm run smoothness` | Flies fixed routes and reports hitches. See [SMOOTHNESS.md](SMOOTHNESS.md) |
| `npm run check` | All of it, as CI does. Tool tests need `pip install -r tools/requirements.txt` |

If Chromium is missing, run `npx playwright install chromium`.

Address options: `?world=test-world`, `?style=<id>`, `?tier=low|mid|high`. In the console, `__map.ctx` is the live context and `__map.stats` has draw calls, triangles and script time by layer.

The loader uses `public/world/world.json`, one file holding `World` with its `meta`, or the test world if that is missing.

## Each frame

1. Flight moves the camera.
2. Space sets `exaggeration` and `propScale` from the camera's height, and moves the origin if the camera is over 256 miles from it.
3. The app sets near, far, the shared shader uniforms and `ctx.culling`.
4. The style updates, then each layer in the order in `src/core/layers.ts`.

Layers start at the same time, so `ctx.terrain.elevFt()` can return 0 or a coarse height at first. Re-seat things on `onRefine`. A layer's `update` runs only after its `init` resolves, so a layer that streams should resolve early. A layer that throws is reported and dropped, and the rest of the map carries on.

## Placing things

- Ask `space.toScene()` each frame, or use `Anchors`. It picks the copy of a point nearest the camera, which is what makes the seam work. Never subtract the origin yourself.
- Ground height on screen is `elevFt / 6000 * space.exaggeration`. Buildings, trees and landmarks are not exaggerated: they scale by `space.propScale` in all directions. For instanced things use `seated()` in `src/core/shader.ts`: it does both on the GPU, so matrices are written once. In your own shader use `uExaggeration` and `uPropScale`.
- `meta.xMin` to `meta.xMax` is one lap. Coarse tiles reach past the seam and repeat the far side, so clip them there. Give `toScene()` the middle of the part that is left, not of the whole tile, or it may land on the far side. A line that crosses the seam may jump by a lap between points.
- A Lake sample's height is its water surface.
- A landmark model fills a circle `sizeFt` across at its place. The settlements layer draws the town outside that circle and leaves the inside clear.
- `scatter` in `src/core` only serves the stubs. Delete it when nothing uses it.

## Phone budget

The flight fails above 150 draw calls or 500,000 triangles in total on `low`. Rough shares, so that pieces that pass alone also pass together:

| Layer | Draw calls | Triangles |
|---|---|---|
| terrain | 60 | 250,000 |
| water and roads | 20 | 45,000 |
| settlements | 25 | 80,000 |
| vegetation | 10 | 60,000 |
| landmarks | 25 | 50,000 |
| sky | 5 | 5,000 |

## Hiding what cannot be seen

three.js skips what is off screen, but only for objects whose bounds it knows, and ours move in the shader. It never skips what stands behind something else. `ctx.culling` (`src/core/culling.ts`) does both.

**How.** Everything in this world stands on the ground, so for each compass direction there is a skyline: nothing beyond it shows unless its top rises above it. Once a frame, when a layer first asks, the culling reads the skyline from `terrain.elevFt()` out to about 350 miles and adds the solid boxes that towns have given it within half a mile. `sees(group)` then compares a group's top with the skyline in front of it. It errs towards showing. Above 20 miles it only skips what is off screen.

**Ask for groups, not things.** One tile of ground, one city block (up to about 30 houses, 300 to 400 ft across), one stand of trees, one landmark. A group is one round area with one height, so a long thin or very uneven group is rarely hidden. Keep loading by distance and view, not by `sees()`: what a ridge hides now may show next second.

**Draw calls stay flat.** Keep one instanced mesh for each shape and copy the visible groups' matrices into it, only when the set of visible groups changes. Each group's instances sit together, so a group is one copy. Do not make a mesh for each group.

**What each layer does**

| Layer | Asks `sees()` for | Gives solids |
|---|---|---|
| terrain | each patch it would draw, `sizeFt: 0` | no, its heights are read |
| settlements | each block of a big town, or a small town whole | one a terrace or block, from the ground to the lowest eaves, plus town walls and keeps |
| vegetation | each stand | never, since you can see through trees |
| landmarks | each model | its solid core, if it is big |

**Three promises keep it right.** Break one and things vanish that should show:

1. A solid is never wider or taller than what is drawn, and has no gap to see through. Take it away while its town is drawn thinned out or enlarged.
2. Ground drawn far off is no more than about 8 pixels (a slope of 0.01) lower than `elevFt()`. Less detail on `low` than today could break this.
3. `onRefine` fires whenever `elevFt()` changes, also when it gets coarser.

**What an area's data must carry.** Nothing new in the tiles. A town plan needs its blocks: which houses belong to each, the lowest and highest ground, the tallest part, and the runs of wall with no gap. The layer can work these out when it lays the town out.

**Checking it.** `npm run hiding` checks that the picture stays the same with and without it. `?cull=off` in the address turns it off. `__map.stats.culling` has what was asked, off screen and hidden.

## Why three.js and WebGL 2

Tested on 31 December 2026, when Alexandra asked if three.js would last. The stress scenes and results are in the project's files under `engine-stress/`.

- The world's size doesn't matter to the engine, because tiles and instancing are ours. What costs is how much is in view, which culling and level of detail decide.
- Hiding what is behind things is ours to write in any engine. three.js on WebGPU and Babylon.js offer hardware occlusion queries, whose answers come a frame or more late, so things pop in.
- WebGPU can choose what to draw on the graphics card, which helps past some hundreds of thousands of objects in view. It isn't on every phone, and three.js's WebGPU renderer doesn't run our GLSL: every style, terrain and water shader would have to be rewritten.
- To keep a later switch cheap: GLSL only in style packs and in shaders built by `styledMaterial()` or a layer's own material file, no direct WebGL calls in layers, and culling through `ctx.culling` alone.
- Look again if a place needs more than about 100,000 instances in view on a computer after culling, or if script time for culling passes 4 ms on a phone.

## Shaders

Build them with `styledMaterial()`. It joins the shared uniforms, the `Surface` struct and the pack's chunks. Write linear colour to `gl_FragColor`: tone mapping and colour space are added after it. `worldAt()` is for patterns only: it runs on across the seam, so it isn't a position. To restyle, make a new material and dispose the old one.

## Water and roads in a style

- `styleWater()` gets `s.shore` in **miles**, not samples: 0 at the shore, negative outwards. On a river it is the distance in from the nearer bank.
- `flow` is 0 on seas and lakes. On a river it is 1 plus the miles downstream from the source, so `(flow, s.shore)` are coordinates that follow the current.
- Roads call `styleTerrain()` with `s.baseColor` set to `roads.color` and biome `Beach`. `roads.dash` is in CSS pixels.
- A road stops at a river. Water under 900 ft across gets a plain stone bridge in the `stone` material, unless a landmark stands there. Wider water gets none.

## Style packs

A folder in `src/styles`. `npm test` checks it is complete. `DEFAULT_STYLE` is in `src/core/styles.ts`.

- `sun.dir` points from the ground to the sun: x east, y up, z south.
- CSS properties every pack sets: `--ui-bg`, `--ui-text`, `--ui-muted`, `--ui-accent`, `--ui-border`, `--ui-font`, `--label-text`, `--label-halo`. `--label-font` comes from `labelFont`.
- `stylePost` can also read `uniform vec2 uResolution` and `uniform vec2 uNearFar`.
- Outside the packs, `src/` has no colour values.
- Two optional extras the sky layer looks for. `uniforms.uWheelDir` is a `Vector3` it points at the Wheel, which hangs over Dragonmount. `glsl.smoke` is `vec4 styleSmoke(vec2 q, float age, float seed)`: one puff, q from -1 to 1, age 0 to 1, alpha 0 or 1.
- Smoke rises from every visible `Object3D` named `smoke-vent`. Its world scale is the vent's true radius. The plume is stretched by `space.exaggeration`, like the mountain under it, so vents belong on landmarks that are ground and don't grow with `propScale`.

### Woven

- Threads are anchored to the ground and double in size with distance, so they stay a few pixels wide. `wvAt()` gives a value at the middle of a thread: use it for anything that varies, so each thread keeps one colour.
- It paints from `biomeA`, `biomeB` and `biomeMix`, not `baseColor`. `Beach` is the exception: it takes `baseColor`, so a road shader should pass `Beach` with its own colour there.
- Call `styleTerrain` and `styleWater` outside any branch: they use screen derivatives.
- Colours are mixed as they look on screen. `wvLin()` turns them linear at the end.
- `Surface.world` repeats every 1,024 miles, so noise needs a period that divides it.

## Landmarks

A folder in `src/landmarks`, with the same name as `landmark` on its place. A place may name one that isn't modelled yet.

## Towns and trees

- `culture` on a place picks a kit in `src/layers/settlements/kits.ts`. An unknown one falls back to the region's kit, then to `generic`. What the books say about one town goes in `own` in the same file.
- A town is laid out from the ground it stands on: roads that reach it become gates, and rivers and sea stay clear. One recorded in the water is drawn on the nearer bank.
- A town scales with `propScale` round its centre, streets and all, so it uses `placed()` in `settlements/seat.ts` and not `seated()`. A pack's material must take scene positions from `mvPosition`.
- Trees need `cover()` on the terrain service. Without it there are none.

## The test world

`tools/testworld/build.mjs` writes it to `public/test-world`, which is not in git. Everything in it is invented. It has every biome, place type and line type, tiles from z0 to z10 at uneven depth, a rich spot at `test-capital` with both kinds of fill, and an island on the seam. Its `culture` names are examples: the settlements layer decides the real ones.

## World tools

Python, one folder each in `tools/`. `npm run check:tools` finds `tools/*/test_*.py` (unittest) and runs them.
