# Working on the engine

`src/contracts.ts` holds the interfaces. This page has what they can't say.

## Running it

| Command | Does |
|---|---|
| `npm run dev` | Opens the map. Builds the test world first if needed |
| `npm test` | Unit tests |
| `npm run flight` | Flies a route over `dist/` on a phone and a desktop screen. Screenshots go to `out/flight`. Run `npm run build` first |
| `npm run check` | All of it, as CI does. Tool tests need `pip install -r tools/requirements.txt` |

If Chromium is missing, run `npx playwright install chromium`.

Address options: `?world=test-world`, `?style=<id>`, `?tier=low|mid|high`. In the console, `__map.ctx` is the live context and `__map.stats` has draw calls and triangles.

The loader uses `public/world/world.json`, one file holding `World` with its `meta`, or the test world if that is missing.

## Each frame

1. Flight moves the camera.
2. Space sets `exaggeration` and `propScale` from the camera's height, and moves the origin if the camera is over 256 miles from it.
3. The app sets near, far and the shared shader uniforms.
4. The style updates, then each layer in the order in `src/core/layers.ts`.

Layers start at the same time, so `ctx.terrain.elevFt()` can return 0 or a coarse height at first. Re-seat things on `onRefine`. A layer that throws is reported and dropped, and the rest of the map carries on.

## Placing things

- Ask `space.toScene()` each frame, or use `Anchors`. It picks the copy of a point nearest the camera, which is what makes the seam work. Never subtract the origin yourself.
- Ground height on screen is `elevFt / 6000 * space.exaggeration`. Buildings, trees and landmarks are not exaggerated: they scale by `space.propScale` in all directions. In a shader use `uExaggeration` and `uPropScale`.
- `meta.xMin` to `meta.xMax` is one lap. Coarse tiles reach past the seam and repeat the far side, so clip them there. A line that crosses the seam may jump by a lap between points.
- A Lake sample's height is its water surface.
- `scatter` and `draped` in `src/core` only serve the stubs. Delete each when nothing uses it.

## Shaders

Build them with `styledMaterial()`. It joins the shared uniforms, the `Surface` struct and the pack's chunks. Write linear colour to `gl_FragColor`: tone mapping and colour space are added after it. To restyle, make a new material and dispose the old one.

## Style packs

A folder in `src/styles`. `npm test` checks it is complete. `DEFAULT_STYLE` is in `src/core/styles.ts`.

- `sun.dir` points from the ground to the sun: x east, y up, z south.
- CSS properties every pack sets: `--ui-bg`, `--ui-text`, `--ui-muted`, `--ui-accent`, `--ui-border`, `--ui-font`, `--label-text`, `--label-halo`. `--label-font` comes from `labelFont`.
- `stylePost` can also read `uniform vec2 uResolution` and `uniform vec2 uNearFar`.
- Outside the packs, `src/` has no colour values.

## Landmarks

A folder in `src/landmarks`, with the same name as `landmark` on its place. A place may name one that isn't modelled yet.

## The test world

`tools/testworld/build.mjs` writes it to `public/test-world`, which is not in git. Everything in it is invented. It has every biome, place type and line type, tiles from z0 to z10 at uneven depth, a rich spot at `test-capital` with both kinds of fill, and an island on the seam. Its `culture` names are examples: the settlements layer decides the real ones.

## World tools

Python, one folder each in `tools/`. `npm run check:tools` finds `tools/*/test_*.py` (unittest) and runs them.
