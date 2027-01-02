# Build guide for threads

This is how the map gets built, and who does what. If you'd rather start with the story of it, read the Claude Doc "Wheel of Time 3D map: build plan". For exact interfaces go to `src/contracts.ts`, which wins over anything written here. `FORMAT.md` describes the research records, and `VOICE.md` how to write anything that people will read.

## Ground rules

1. **There is always a working map.** `main` can be published at any moment, so nothing half-done goes in it.
2. **Style lives only in `src/styles/<id>/`**, and with it every constant for colour, light or texture. That is what lets the map change its look without anyone hunting through the layers.
3. **Stay in your folder.** Each folder has one owner at a time (table below). If you need something in another, message its owner.
4. **Data is sourced.** Every feature traces back to a research record. You may guess, as long as the guess is marked `stated: false` and the map shows it as one. The TV series is never a source, and nobody traces published map art.
5. **What has shipped stays where it is.** When research shows that a place is wrong, moving it is a job of its own: see "Moving things".

## Systems before detail

On 31 December 2026 Alexandra asked to get the systems right before adding fidelity. A day later they asked not to hold work back any more, nor to let the phone hold back detail. So this list no longer stops anybody: city plans, hand-drawn places and the kits may go on the map now, as long as a desktop stays smooth. Tell Alexandra before the map would stop running on phones at all.

It is still what to mend first:

- flying down to street level is easy, and nothing floats above the ground or sinks into it
- houses and trees are the right size beside each other and beside the landmarks
- ground, fields and woods keep their pattern as the camera comes closer, with no bands or popping

A system counts as done when it has been checked on the live map, and, where Alexandra reported it, tried on a phone. The release thread then removes its line here, and removes this section when the list is empty. Done so far: the WebGPU engine (1 January 2027, tried on a Pixel 9).

## Stack

TypeScript, Vite, three.js pinned at **0.187.0**, `WebGPURenderer`, with shaders in TSL: see "Shaders" in ENGINE.md. World tools are Python 3 with numpy, scipy and pillow. No server: the result is static files.

## Repository

```
docs/            BUILD.md, VOICE.md, FORMAT.md, TIME.md, PEOPLES.md, STRUCTURES.md and more
research/        copies of the research JSON, append and correct only
  peoples/       one record per people: how they live, govern, dress, work and worship
world/
  skeleton/      coastlines, great ranges, rivers and roads that cross areas; places.solved.json
  cities.json    how large the great cities are, and whether that is told, inferred or a guess
  trade.json     who sails which rivers, and who fishes where
  country.json   where the country lies that the books describe, and how far houses run on outside a town
  areas/<id>/    area.json, geometry.json, places.json, notes.md
                 spots/<place-id>/   one place, raised on its own
  areas/STATUS.json   level, score inputs, who holds it
news/              one small file for each change a visitor can see: see its README
tools/
  merge/ solve/ bake/ check/ release/
src/
  contracts.ts  core/ (app shell, space, bus, quality, loader)
  layers/terrain|water|roads|traffic|vegetation|settlements|landmarks|labels|sky|ui/
  flight/  styles/<id>/  landmarks/<id>/  trees/  farmland/ (who tills what, and where one field ends)
public/world/    baked output, never edited by hand
```

`src/core/layers.ts` lists the layers and the foundation fills it with stubs on day one, so adding a layer never edits a shared file. Styles and landmarks are found by folder glob for the same reason.

## From books to ground

1. **Merge** research files by id. Conflicting values are kept and reported, never silently dropped.
2. **Solve positions.** Weighted robust least squares over all `rel` and `distances`, with Tar Valon fixed at [0,0]. Stated beats inferred, high beats low, ranges are soft bounds. Travel days become miles through one table in `tools/solve/speeds.json`, with road winding factored in. Output: position, uncertainty, and a residual report listing the statements that cannot all be true.
   Rules learned from the first research files:
   - `pos` in research is an estimate, not a fact. Use it as a weak pull, weighted by `pos_err`, so stated distances and directions win.
   - Roughly a third of places are only known to be `in` a region. Spread them plausibly inside it, away from each other, on suitable ground, with a large `posErr`, and mark them as guesses.
   - Longitude wraps every 21,900 miles, so Seanchan has x below -10,950. That is fine: don't fold it back.
   - Take world size and equator from `globe` in `far-lands.json`, unless the distances research differs. These are derived, not from a book.
   - `outline` and `path` coordinates in research are coarse shapes. Smooth and roughen them, keeping the bounds.
   - A feature's `guess` text is invented fill for artists. Never show it as a book fact.
   - The researchers had no access to the novels' text. Every source came through a secondary site or recall, so keep `via` on place cards.
3. **Skeleton.** Coasts, great ranges and long rivers drawn as curves through solved positions. Rivers must run downhill, source to mouth.
4. **Bake.** Height is a pure function of position: skeleton and area geometry give broad shape, then ranges, valleys, river carving and coast shelves, then noise seeded by world coordinates. Because it is a pure function, any tile baked at any time matches its neighbours. Do not use whole-tile erosion simulation: it breaks that. Slope- and flow-based erosion shaping computed from geometry is fine.
5. **Check, then publish.**

### Tiles

Quadtree, root tile 8,192 miles, 257 samples a side. z3 is 4 miles a sample, z5 is 1 mile, z7 a quarter mile (1,500 ft). Closer than that, the terrain shader adds fine detail by ground type. A tile is estimated at 50 to 135 KB, from synthetic terrain; quantise heights to 32 ft at z0 and z1, where samples are 32 and 16 miles apart, and to 8 ft at z2 to z4.

- z0 to z3: whole world. z4: all land. That is the first map, estimated at under 40 MB in total.
- z5 and deeper: only where an area has earned it. The viewer draws the finest tile that exists, so different depths side by side are normal.
- Names contain a content hash. A release adds changed tiles and removes replaced ones.

### Vertical scale

Heights are drawn at their real size from every distance. The first version made them 2 times taller near the ground and up to 20 times from high up. Alexandra chose the real scale instead: from far away the world is a woven map, and it becomes a world as one comes down. So from high up, ranges show through light, shadow, colour and weave, which belong to the style, and never through size. Settlements and landmarks keep one size on the ground from every height too, and turn into markers far out.

### The shape of the world

The plane is one world circumference wide (24,901 modern miles is about 21,900 book miles; the distances research may refine this). Crossing the empty Morenal Ocean between Shara and Seanchan moves the camera by one circumference, so a full lap works. Since 1 January 2027 this plane is laid on a globe as it is drawn: see `ENGINE.md`.

## Fidelity levels

A level belongs to an **area**, or to a **spot**: one place raised on its own. Emond's Field can be level 4 while the Two Rivers around it is level 1 and Saldaea is still level 0. Uneven detail is intended, with no limit on the difference.

| Level | What the area or spot has | Finest tiles |
|---|---|---|
| 0 Outline | Right coast, ranges, great rivers, ground type, capitals and names | z4 |
| 1 Shaped | Every named town, river, road and forest in research; borders; place cards with sources | z5 |
| 2 Built | Settlements in the right culture's architecture; own models for importance 1 and 2; vegetation and farming fit the text | z6, z7 near places |
| 3 Close | Named districts, walls, gates and bridges of its main places; second research pass done; every guess re-examined | z7 or deeper near places |
| 4 Rich | Story locations, seasons, life and light. No ceiling: further passes stay at 4 and add a note | as needed |

### Spots

A spot is a place id plus a radius (`Spot` in `contracts.ts`), kept in `world/areas/<area>/spots/<place-id>/`. Any place can become one, however small.

- Its geometry only adds to the area's, and fades to nothing at the radius, so work inside never changes a tile's edge outside it. Rivers and roads enter and leave at the area's points.
- Its tiles can go much deeper than the area's: z9 is about 375 ft a sample, z12 about 47 ft. Keep the radius small, usually 1 to 10 miles.
- When the area is improved later, the spot stays as it is and is laid over the new ground. The area thread checks that its spots still fit.
- Layers must look right with a rich spot in bare country: read detail from what the data has, never from an area's level.

## Areas

Skeleton owns whatever crosses an edge. Areas own the inside. A river crossing an edge has a fixed crossing point in the skeleton.

`tar-valon` · `two-rivers` · `andor-east` (Caemlyn, Braem Wood) · `andor-west` (Baerlon, Whitebridge, Mountains of Mist) · `caralain-black-hills` · `saldaea` · `kandor-arafel` · `shienar` · `blight` (with Shayol Ghul) · `arad-doman` · `almoth-toman-head` · `tarabon` · `amadicia` · `ghealdan` · `altara` (Ebou Dar, Salidar) · `murandy` · `illian` · `cairhien` · `tear-mayene` (with Haddon Mirk) · `spine` · `aiel-waste` · `shara` · `seanchan-north` · `seanchan-south` · `aryth-isles` (Sea Folk, Tremalking) · `land-of-madmen` · `open-seas-ice`

## Pieces for the first map

| Piece | Owns | Needs | Style needed? |
|---|---|---|---|
| **F Foundation** | repo setup, `src/contracts.ts`, `src/core`, stubs, a small invented test world, `tools/testworld`, `tools/flight`, CI | repository | no |
| **P Positions** | `tools/merge`, `tools/solve`, `world/skeleton/places.solved.json` | research files | no |
| **K Skeleton** | `world/skeleton`, area rings, level 0 of every area | P | no |
| **B Bake** | `tools/bake`, `tools/check` | F | no |
| **T Terrain** | `src/layers/terrain`: tile streaming, level-of-detail grid, `Terrain` service | F | no |
| **V Flight** | `src/flight`: touch, mouse, keyboard, gamepad, fly-to, ground clearance | F | no |
| **N Names** | `src/layers/labels`, `src/layers/ui`: labels, search, place cards with book sources, "what's new" | F | no |
| **W Water and roads** | `src/layers/water`, `src/layers/roads` | F | no |
| **G Settlements and plants** | `src/layers/settlements` (a kit per culture), `src/layers/vegetation` | F | no |
| **M Landmarks** | `src/layers/landmarks`, `src/landmarks/*`, first set: White Tower and Tar Valon, Dragonmount, Stone of Tear, White Bridge, Shayol Ghul | F | no |
| **S Style** | `src/styles/<id>`, `src/layers/sky` | F, **Alexandra's pick** | **yes** |
| **R Release** | `tools/release`, integration, phone check, publishing | all | no |

**Order.** F and P start first, together. When F's stubs and test world are in, B, T, V, N, W, G, M start at once. K follows P. S starts at the pick; a plain neutral pack from F stands in, so nobody waits. R joins up as pieces land and publishes the first map as soon as terrain, flight, names and level 0 work. Settlements, plants and landmarks may arrive in later releases.

F's bar: `npm run dev` shows the test world with every layer stubbed, and `npm run check` passes. Keep it small, because everything waits on it.

## Performance budget

Phone (mid-range, `low` tier): 30 frames a second, under 150 draw calls, under 500k triangles, pixel ratio at most 2, first view after at most 8 MB. Computer: 60 frames a second. Quality drops by itself when frames run slow. Layers read `quality` and never guess the device.

## Filling what the books leave open

Alexandra wants places to feel plausible and lived in, and welcomes historical and academic research on how towns were laid out. The aim is consistency with the story, not only with its stated facts.

Four kinds of detail, never blurred (`Basis` in `contracts.ts`): **book**, **inferred**, **history** (invented, modelled on real places), **guess**.

1. Start with what the books fix: size, wealth, water, defence, trade, climate, rulers, and what the plot needs to be able to happen there.
2. Ask what such a place must have: where water comes from, where grain is milled and stored, how waste leaves, where markets, smiths and stables sit, what it burns and builds with, why the streets run as they do, which parts are oldest.
3. Research real towns that match on those points, not just on looks. Read the source before citing it. Mix influences as the books do instead of copying one real town.
4. Record each choice in `fills` with its reason and source. Keep a short `notes.md` for the target: its history and logic in a paragraph or two, so later passes build on the same story.
5. Fit the date: the world has printing, glass and clocks but no gunpowder weapons in common use. Ruins and Power-built work follow their own rules.

Place cards show fills under their own heading, such as "Imagined from history", with the sources.

## Peoples

The map should show distinct cultures, not only their buildings. `PEOPLES.md` says how: one sourced record per people in `research/peoples/`, what each level adds, and how to treat them fairly. Every target has a people, so steps 2, 3 and 4 of a cycle use its record.

`STRUCTURES.md` covers where the story happens: scenes, named buildings, ruins, stedding, how lived in each stretch of country is, and the order in which to build it all.

## Working without Alexandra

On 31 December 2026 Alexandra asked threads to build on their own and not wait for them on pull requests. They look in every few days or weeks. The coordinator attaches that message to each build thread, and it covers this repository and the map's own published pages, nothing else.

- **Pull requests are the lock and the log.** Branch from `main`, open a draft, and mark it ready when done. The thread that did the work merges it (squash) once the checks pass and a fresh reader who did not write it has passed it. No review is requested from Alexandra.
- **The checks stand in for the human reviewer.** Run `npm run check:changed` in your own container before you mark a pull request ready, and say so in it. If it changes how the map looks or moves, fly it there too and look at the pictures: GitHub doesn't. Then wait until the result called `check` says success on your newest commit. A draft's skipped `check` is no pass. A failed check is never merged, and a check is never loosened in the same pull request as the work it blocks.
- **Keep `main` publishable.** `main` runs the full set after every merge, because two pull requests that are each fine can break together. If it fails, whoever merged last mends it. Until then the last good version can still be published.
- **Stay a draft until you are done**, then push once rather than often. Drafts and changes to notes run nothing. If GitHub refuses to start a run because of the account's billing, your own full `npm run check` and the fresh reader are enough to merge.
- **Old branches go by themselves.** GitHub deletes a branch when its pull request merges. Every Monday `branch-cleanup.yml` deletes what that missed: branches whose last commit was merged or is on `main` already, and `experiment/`, `probe/` or `check/` branches idle for 14 days. Name a branch `keep/...` to hold on to it. Each run lists every branch and its commit, so a deleted one can be restored.
- **Conflicts:** update from `main` and rerun the checks. If two threads need the same shared file, the foundation or integration owner makes that change alone, first.
- **Rollback:** each release is a tag. Revert the offending commit on `main`, and publish the last good tag at once (`RELEASE.md`). No history rewriting on `main`.
- **Watchdog:** each cycle starts by checking that the last publish run was green (`RELEASE.md`). It flies over the live map itself. A broken live map outranks all other work.
- **Two strikes:** a target that fails its checks in two cycles is parked with a note in `STATUS.json`, and the next one is picked. No endless retries.
- **Stay quiet.** Improvements appear in the map's "what's new since your last visit" panel. Write to Alexandra only when something needs them: spending, sharing the map outside, changing hosting, changing the chosen style, or a problem that stops all cycles.

**What GitHub checks.** Alexandra's rule since 1 January 2027 is to add no check that is incoherent or wasteful. This is a fan map, and it can be rolled back in minutes. So before you add one, name the fault it would have caught, see that no other check catches it, and ask whether the machine can judge it at all. Whether a text sounds right, or comes too close to the books, is for whoever writes it to check (`VOICE.md`), and never for GitHub. The details are in `check.yml`.

| Check | Pull request | `main` | What it has caught on GitHub so far |
|---|---|---|---|
| Search for private details and book passages | yes | yes, and again when publishing | only a web address it took for a private folder, mended in PR 192. Strict all the same, as publishing can't be undone |
| Type check | yes | yes | nothing yet, and it takes a second |
| Quick tests | yes | yes | news notes too long, a broken bridge deck, a file missing from a list |
| Slow town tests | if something in the towns changed | yes | nine runs with faults in how towns are laid out and drawn |
| World tools' tests | if the world or its tools changed | yes | a guessed place that didn't say so |
| The built page opens and draws (`OPENS_ONLY` in `tools/flight/run.mjs`) | if the map can change | yes, and once it is live | WebGPU breaking down on start |
| Baking the real world, and the copy to download | no | yes | needed for a publish anyway |
| Laying out all 325 towns ahead of time, in every state the story leaves them in | no | yes, some 3 minutes | needed for a publish anyway, and a town that can't be laid out at some date shows here first |

- **Nothing on GitHub measures drawing.** Its machines have no graphics card. Of some 25 flights that failed there, nearly all failed because the machine was slow. Speed and smoothness are measured on a real graphics card with the recorder (`?record`).
- **The phone holds nothing up.**
- **A pull request takes one machine and about 10 minutes.** The job's own time limit is only for one that hangs. The account's other repositories share the limit on jobs at once. If a check makes it longer, shorten it or move it to `main`.

## The ongoing cycle

One cycle improves one **target**, an area or a single spot, by one level, or by one pass at level 4. Several cycles run at once on different targets. A cycle never tries to lift the whole map.

**1 Pick.** Anything Alexandra asks for comes first, then whatever is left in "Systems before detail". After that choose whatever seems most interesting to dive into that day, and say why in one line in `STATUS.json`. The score `appeal x gap x evidence x wait` gives a shortlist and shows what is being neglected. It guides the choice and doesn't make it:
- appeal 1 to 5: how much of the story happens there
- gap: 5 minus the target's current level
- wait: 1, plus 0.1 for each release since the target was last improved, up to 3, so quiet areas get a turn without holding rich ones back
- evidence 0.2 to 1: share of recorded research not yet on the map

There is no limit on how far ahead a target may get.

Areas sharing an edge are not worked at the same time, nor is an area together with one of its spots. Two spots in one area can be, if their radii don't overlap. The coordinator assigns and records the holder in `STATUS.json`, so two threads never take one target.

**2 Research.** Fill gaps for that target only. New facts go into `research/` first, with sources. From level 2 up, also research history and town design for what the books leave open, as in "Filling what the books leave open". Read the record of the people who live there, and add to it: an entry from its `open` list is a good place to start.

**3 Improve.** Branch `area/<id>-<level>` or `spot/<place-id>-<level>`, touching that target's folder, its landmarks, its people's record, and nothing else. Where the people's `above` list has something that would change how the place looks, draw one or two and note it in `drawn`. Engine or style improvements are separate cycles with their own branch.

**4 Check.** `npm run check` must pass:
- records valid; every feature has a source or is marked as a guess; every `history` fill has a source
- positions outside the target unchanged; spots fade out at their radius; rivers run downhill; places on land
- shared tile edges identical to their neighbours, coarse and fine
- size and performance budgets
- a scripted flight over the target and its surroundings in your own container, no errors, with a look at the pictures

Then someone who did not build it reads the area's facts against the map: right side of the river, right direction, right look, nothing from the TV series. They also ask whether the place makes sense as somewhere people live, and whether any fill contradicts the books or poses as a book fact. They check that the place shows its own people and not a neighbour's, and that nothing makes them a copy of one real culture.

**5 Publish.** The map is a public site on GitHub Pages, chosen by Alexandra on 31 Dec 2026. The repository is public too, since 1 Jan 2027, so anything pushed to any branch, pull request or log can be read by anyone at once: no book text beyond a short quotation (`FORMAT.md`), and no personal details. `NOTICE.md` has the rules for using the books. A workflow publishes every night, so a cycle only has to merge, with a note in `news/` about what people can now see:
- after each merge, `check` on `main` stages the site, sees that nothing private or copied from the books is in it, and opens the exact files
- each night, `publish` takes the newest version that has passed, and stops if that one is already live
- it numbers the release, publishes it, opens the live map, then tags the commit `release-N`

It can also be run by hand. If a step fails before publishing, the live map stays as it was. Details and rollback are in `RELEASE.md`. A failed area never blocks the others.

**6 Repeat** until Alexandra says stop. When they do, pick nothing new, publish what has already passed and leave the rest on branches. The live map stays as it is.

### Moving things

Later research will show some place is wrong. A move is its own cycle: re-solve with everything outside the affected area pinned, list what moves and why, rebake, check neighbours. Moving anything of importance 1 or 2 by over 50 miles is called out in the release note.

### Limits

GitHub Pages allows a site of 1 GB and about 100 GB of traffic a month. Each publish run prints the size and file count. Tiles are joined into packs to keep requests low. If the site nears the limit, hold detail in packs per area or move hosting, which needs Alexandra's decision.

## Commits

Alexandra's own `open-pull-request` skill applies to commits and pull request text, except that merging doesn't wait for them: no sign-off or GPG signature in the agent's name, and `Assisted-by:` for attribution.
