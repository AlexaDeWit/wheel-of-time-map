# The smoothness check

An average can look fine while the map stutters. So this check flies the same routes every time, and reports the worst frames and what caused them. Run it about once a week, and after any change to how things load or draw.

```
npm ci
pip install -r tools/requirements.txt
npm run bake      # the real world, about 13 minutes the first time. Leave it out to fly the test world
npm run build
npm run smoothness -- --save
```

It takes a few minutes. It uses the baked world if `dist/` holds one, else the test world; `--world test-world` forces the test world. `--flight city-low` flies one route, and `--screen phone` does without the desktop. The exit code is 1 if something got clearly worse than last time.

## Reading it

- **Late frames** started half a beat or more late, at 60 beats a second. A few are fine. A cluster is a hitch.
- **Worst frames** are listed with their time in the flight and their causes: shaders made, textures or geometry uploaded, downloads arriving, memory clean-ups, a slow layer, or work between frames.
- **Counts carry over to real devices:** draw calls, triangles, uploads, shaders made in flight. **Times do not**, quite: drawing and compute passes are skipped, since this environment draws in software, and a phone is imitated by slowing the processor four times. Trees are missing from its triangles, because the graphics card picks them; the flight check counts them. So the check can't see a graphics card that is overloaded. Watch triangles and draw calls for that, against the phone budget in [ENGINE.md](ENGINE.md).
- **Memory** is read at the end of each flight, at rest and after a clean-up: what the map holds on the graphics card, and in the page. A phone closes a tab that takes too much. Above `MEMORY_LIMIT` in `report.mjs`, both together, the check fails. Find what can go before you raise it. The canvas isn't in it, nor the edge smoothing that real graphics cards add, about 25 MB on a phone.
- Shaders made in flight are the likeliest hitch on a phone, and take far longer there than here. Those not made in the background stop the page: aim for none. A material's first use can also cost `render` 20 to 40 ms on the imitated phone with no shader counted, while three.js writes the shader's text. Both go away with `warm()` from `src/core/shader.ts`, once for each material, before it is needed.

Every frame of the last run is in `out/smoothness/`.

Lines in the history up to 1 January 2027 were drawn with WebGL, and later ones with WebGPU. The first WebGPU line also has the towns drawn from their streets, which brought more triangles and uploads.

## Comparing with last time

Each saved run is one line in `tools/smoothness/history.jsonl`, and every run is compared with the last saved one of the same world. Counts are compared as they are. Times first allow for how fast the machine is (`machineMs`), and late frames are left out on a machine a quarter slower. Layers build within a time budget, so counts can differ a little between runs. Commit the new line through a pull request, also when it is worse, and say in the pull request what got worse and why.

If something is worse, don't believe it until you have flown that route again: `npm run smoothness -- --flight city-low`. Then look at what merged since the commit in the last line. Fix it, or write down why it is worth it.

## Adding a flight

When a place gets rich, add a route to `tools/smoothness/flights.json`:

- `at`: a place id, or `[x, y]` in miles. `testAt`: the same for the test world, so the route also runs there.
- `keys`: at least two of `[miles east, miles north, miles above the ground, heading, pitch]`, spaced evenly over `seconds`. The camera glides through them.
- `why`: what it is meant to catch.

Fly as a person would, 10 to 20 seconds, low and through the densest part. Changing a flight breaks its comparison, so add a new one instead. Keep about eight, and drop the dullest.

## On a real phone

Nothing above can show how a real phone keeps time. Open the live map with `?record` at the end of its address and press Start. The map flies itself for a little over a minute over Tar Valon, Caemlyn, Dragonmount and the woods by Emond's Field, with the keys held as a hand would. It then shows one page to take a screenshot of, or to copy as a few lines of text. It sends nothing anywhere. `?record=short` keeps each leg to a second, to try the recorder itself.

- **uneven**: frames that stayed up at least half a screen beat longer or shorter than the one before. This is what jitter looks like, also at a good average.
- **late**: frames that took over 1.5 times the usual time of that leg. **worst**: the longest, in ms.
- **script** and **card**: the page's and the graphics card's time a frame, usual and one in twenty, in ms. The card's is missing where the browser won't tell.
- **loading**: frames in which some ground in view was still coarser than it should be, because its finer piece had not loaded.
- **Roofs, sharper** repeats the view before it with 1.8 times the pixels, and **Cruising, sharper** does the same to **Cruising again**. If the card's time grows nearly as much, pixels are the cost, and not shapes.
- **Late frames** put each long gap down to the work of the frame before it. "Script only" means nothing stood out on the page: if that time is far below the gap, the wait was for the graphics card or the phone. Other work is seen only from 50 ms.

The code is in `src/recorder/` and loads only when asked for.

First recording, a Pixel 9 on 1 January 2027 (release 14, low tier, 616 by 1131 pixels): every leg held 60 frames a second with none late. The card took 4 to 6 ms of its 16.7 over roofs, woods and mountains, 7.3 flying to Caemlyn and 8.1 cruising high, 11.9 at its slowest. Halving the pixels over the roofs saved only 0.7 of 4.9 ms. The page took 7 to 9 ms, half of it towns being laid out, which a worker does now. That room went into bringing detail in from farther out. About 1,030 MB were sent to the card in 54 seconds, 330 KB a frame: nearly all of it the rows that say where each block of a town stands from the camera, 260 KB sent anew every frame, and ground tiles on arrival. That is a small copy each frame and no cause for worry.

Second recording, the same phone, day and size (release 19, with cities at the size the books give, farms between towns, and detail from twice as far): again 60 frames a second in all thirteen legs, none late and none uneven. The card took 5 to 9 ms, 10.9 at its slowest, and the page 6 to 9, of which towns took 4. With 1.8 times the pixels the card took 7.2 ms instead of 5.5 over the roofs, and 8.6 instead of 7.9 cruising. So the low tier now draws 2 pixels for each point of the screen, where it drew 1.5. A phone that stays below 40 frames a second for about four seconds goes back to 1.5 by itself.

## The popping check

`npm run popping` flies short routes over Tar Valon, Caemlyn, the country, through a wood, over mountains and from high up, with the keys held. It compares each frame with the one before, in blocks of 16 pixels, and reports blocks that change far more once than they do just before and after. Steady motion never does that: a house, a tile or a color that switches does. Time moves a sixtieth of a second a frame however slow this machine is, so what loads late here looks better than it is. It takes about a minute a route, two at a time. Run it after `npm run bake` and `npm run build`, and after any change to how detail comes and goes. `--flight roofs,climb` flies only those, and `--tier high` flies them as a desktop draws them.

It prints the share of the picture that jumps in a second and the worst moments, each with a before-and-after picture in `out/popping/`. Look at them: flying through smoke or close past a wall also counts as a jump. It doesn't fail by itself.

## The drift check

`npm run drift` looks straight down on Cairhien, Tear and Tar Valon from 6 to 45 miles up, step by step. It lays each picture over the one from lower down, at the same scale, and looks for shapes that are still there but in another place. It was written after Cairhien grew with the camera's height and ran over its river: it then found 12 to 23% of the shapes moved, against at most 9% with the city at its true size, which are fields dividing. It fails above 11%. It takes about a minute and a half a place, so `--at cairhien-city` does one. The pictures are in `out/drift/`.

## The steadiness check

`npm run steady` turns the camera once round on the spot at four places, on a phone-sized screen, and fails if the ground changes: detail that reaches nearer or further, pieces that change size or fade in, or a picture that differs after a full turn. Only the ground is drawn, because water, sky and smoke move by themselves. It takes about a minute, after `npm run bake` and `npm run build`. Run it after any change to how the ground loads or is colored. `--at valley` does one place, and the pictures are in `out/steady/`.

It can't see changes that come from moving the camera, such as a pattern that switches at a fixed distance.
