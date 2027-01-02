# Time in the story

The whole map has one date, and it opens on the morning when Rand and Tam take the cart to Emond's Field, the day before Bel Tine (EotW 1). A visitor moves the date in the time strip, and a journey moves it along its road.

## The date

`src/story/when.ts` counts it as the novels do: a book and a chapter, `at('EotW', 7)`. A prologue is chapter 0, and an epilogue comes after the last, in the books that have one. Few calendar days are known, and chapters tell side by side what happens side by side, so two places can be some days apart at one date. New Spring goes back twenty years and has no date.

`src/story/date.ts` holds it on the page: `story.now`, `story.on(cb)`, and `story.glide(when)`, which rewinds or runs on while the sky turns. Redraw when `cb` says `settled`: on the way there a hundred chapters may pass.

## Spoilers

`story.now` never passes the last book that the visitor has opened, which is the same setting as "I have finished" in the journeys (`src/layers/ui/reading.ts`). Opening the next book is always the visitor's own act. Until then **nothing may hint at it**: no name, count, mark, search result, place card or news. Of an unopened book only its title shows, and only the next one's. Text about a place must be true at the opening, or be dated. The card holds back what we noted from a novel that isn't open.

- A name that comes with the story goes in `NAMED` in `changes.ts`, and one that goes with its place in `FORGOTTEN`. Labels, search, cards and "What's new" then leave the place out until its day, and the notes on our work there until its last change has come.
- A note in `news/` about something from later in the story must not give it away. Name in `at` the place it is about, and if the place itself is no secret, say only that there is more to find as the story goes on.

## Dating something

Add a subject to `SUBJECTS` in `src/story/changes.ts`, with its chapters read in the novel. Each turn has the date `from` which it holds, how it stands (`is`), a sentence for readers (`what`) and its `basis`. Leave `what` out where the change itself is a guess. No sentence may give away a later book.

- **A named building of a kit**: use its id. `gone` and `burnt` work by themselves (`src/kits/burnt.ts`), and the streets stay as they are.
- **A part of one**: `when: '<subject>'` on the part. The gallery always shows it.
- **A share of a town's houses** that burns: set `b.burning` while they are added, as in `emonds-field.ts`.
- **A whole village that burns**: use the place's id. Nobody walks its streets then.
- **Anything else in a town**: ask `stateOf('<subject>', b.set.now)` in its plan. Draw on every chance number as before, so that nothing else moves.
- **The ground itself**: a hole goes in `src/core/hollows.ts`, and opens when its place is `gone`. The terrain makes the tiles that it touches again, and the sea stays out of it however deep it is. Ask `floorFt()` for the ground that one can come down to, never `Math.max(0, elevFt())`.
- **The ground, in any other way**: a `Form` in `src/core/reshape/`, which gets the state of its subject and can have a lake. Rhuidean's valley is one. See "Ground that changes" in [ENGINE.md](ENGINE.md).
- **Another layer**: ask `stateOf('<subject>', story.now)` and listen with `story.on()`.

A town is laid out anew when something dated about it changes, and the old one stands until the new one is ready.

People, ships and animals need it too: who walks in a town can depend on the date, such as the Seanchan in Falme (`folkOf` in `src/layers/townsfolk/who.ts`). So far only a place that is gone empties; every town shows its own people at all dates. What is true at the opening needs no date.

## The seasons

`src/story/seasons.ts` says how deep winter lies on the land at a date. The `season` layer lets it come and go over a few seconds, and `src/core/season.ts` hands it to the shaders: `winterAt(part)` for a place on the ground, `uHere` for plants, which only show near the camera. Nothing is laid out or built again for it.

- **Dyes** for the winter are in `src/styles/woven/winter.ts`. A style without `winter` stays as it is.
- **Trees** that drop their leaves and crops that aren't sown yet are listed in `WEARS` in `src/trees/grow.ts`. A bare tree has the same triangles as a green one: one corner of each stays, and two draw back to the trunk.
- **Book:** only trees that keep their leaves in winter are green, the grass is dead and brown with few fresh patches, fields lie bare, and the last snow hangs on where tight clumps of trees keep deep shade (EotW 1, 13). It is the same at Caemlyn (EotW 35, 39) and in Shienar (EotW 48). Spring comes at once (EotW 53).
- **Inferred:** the winter is milder towards the southern sea. Lands that the story hasn't shown by then, beyond the Westlands, stay as they are. Oaks are bare too. The woods north of the Taren are bare but for pine, fir, leatherleaf and a few others (EotW 13), though a later book counts oaks among the evergreens (TPoD 23).

## What still needs a date

Chapters are from `changes` in `research/`. Read them in the novel first.

- **The later seasons.** The map shows this one: see "The seasons". Later come a long heat and a late, hard winter, and the map is still summer green in both.
- **Ground:** the hill of Tremalking sinks (WH 35), Natrin's Barrow is erased (TGS 37), the edge of the Blight moves (TSR 17, TGS 22).
- **Towns:** Taien (TFoH 20), Selean (TFoH 24), Samara (TFoH 47), Salidar (TFoH 26, LoC 52), Amador (ACoS 26), Malden (KoD 28), Maradon and its palace (ToM 32), Emond's Field growing into a town (LoC prologue, WH 26), Fal Dara and Fal Moran (AMoL 13), Caemlyn in the Last Battle.
- **Buildings:** the Sun Palace under scaffolding (CoT prologue), the Kin's farm (TPoD 6), Whitebridge's square (EotW 28), the striped pavilion outside Falme, which is there for one day (TGS 35) and is drawn at all dates today.
- **Camps:** those of the Tuatha'an have their dates (`src/layers/settlements/camps.ts` says where their circles stand, `changes.ts` when). Still to do: the two Aiel camps on Chaendaer, which its card already tells of (TSR 23).
- **Who holds what:** the Seanchan, the Shaido, the Dragon's banners. Show it in the land and on the streets, never as coloured territory.
- **Earlier Ages:** not begun.
