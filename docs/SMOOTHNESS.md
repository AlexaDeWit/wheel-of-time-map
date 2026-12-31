# The smoothness check

Averages hide hitches, so this flies the same routes every time and reports the worst frames and what caused them. Run it about once a week, and after any change to how things load or draw.

```
npm ci
npm run build
npm run hiding
npm run smoothness -- --save
```

It takes about four minutes. It uses the baked world if `dist/` holds one, else the test world; `--world test-world` forces the test world. `--flight city-low` flies one route. The exit code is 1 if something got clearly worse than last time.

`npm run hiding` takes about a minute. It looks from 24 places low in the mountains and over towns, with and without hiding what stands behind things, and fails if any picture differs. If it does, one of the three promises in [ENGINE.md](ENGINE.md) is broken: find which layer's things vanish.

## Reading it

- **Late frames** missed the screen's 60-a-second beat by half a frame or more. A few are fine. A cluster is a hitch.
- **Worst frames** are listed with their time in the flight and their causes: shaders made, textures or geometry uploaded, downloads arriving, memory clean-ups, a slow layer, or work between frames.
- **Counts carry over to real devices:** draw calls, triangles, uploads, shaders made in flight. **Times do not**, quite: drawing itself is skipped, since this environment draws in software, and a phone is imitated by slowing the processor four times. So the check can't see a graphics card that is overloaded. Watch triangles and draw calls for that, against the phone budget in [ENGINE.md](ENGINE.md).
- Shaders made in flight are the likeliest hitch on a phone, and take far longer there than here. Aim for none.

Every frame of the last run is in `out/smoothness/`.

## Comparing with last time

Each saved run is one line in `tools/smoothness/history.jsonl`, and every run is compared with the last saved one of the same world. Counts are compared as they are. Times first allow for how fast the machine is (`machineMs`). Commit the new line through a pull request, also when it is worse, and say in the pull request what got worse and why.

If something is worse, run that flight again before believing it: `npm run smoothness -- --flight city-low`. Then look at what merged since the commit in the last line. Fix it, or write down why it is worth it.

## Adding a flight

When a place gets rich, add a route to `tools/smoothness/flights.json`:

- `at`: a place id, or `[x, y]` in miles. `testAt`: the same for the test world, so the route also runs there.
- `keys`: at least two of `[miles east, miles north, miles above the ground, heading, pitch]`, spaced evenly over `seconds`. The camera glides through them.
- `why`: what it is meant to catch.

Fly as a person would, 10 to 20 seconds, low and through the densest part. Changing a flight breaks its comparison, so add a new one instead. Keep about eight, and drop the dullest.
