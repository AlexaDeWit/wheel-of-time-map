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
- **Another layer**: ask `stateOf('<subject>', story.now)` and listen with `story.on()`.

A town is laid out anew when something dated about it changes, and the old one stands until the new one is ready.

People, ships and animals need it too: who walks in a town can depend on the date, such as the Seanchan in Falme. Every town shows its own people at all dates so far (`folkOf` in `src/layers/townsfolk/who.ts`). What is true at the opening needs no date.

## What still needs a date

Chapters are from `changes` in `research/`. Read them in the novel first.

- **The land's seasons.** It opens in a winter that won't let go: bare trees, old snow in deep shade, brown grass with few fresh patches (EotW 1). Spring breaks at the end of the book (EotW 53). Later come a long heat and a late, hard winter. The map now shows summer green at every date.
- **Ground:** Rhuidean loses its fog and gains a lake (TSR 58, TFoH 2), the hill of Tremalking sinks (WH 35), Natrin's Barrow is erased (TGS 37), the edge of the Blight moves (TSR 17, TGS 22).
- **Towns:** Taien (TFoH 20), Selean (TFoH 24), Samara (TFoH 47), Salidar (TFoH 26, LoC 52), Amador (ACoS 26), Malden (KoD 28), Maradon and its palace (ToM 32), Emond's Field growing into a town (LoC prologue, WH 26), Fal Dara and Fal Moran (AMoL 13), Caemlyn in the Last Battle.
- **Buildings:** the Sun Palace under scaffolding (CoT prologue), the Kin's farm (TPoD 6), Whitebridge's square (EotW 28), the striped pavilion outside Falme, which is there for one day (TGS 35) and is drawn at all dates today.
- **Camps:** the two Aiel camps on Chaendaer, which its card already tells of (TSR 23).
- **Who holds what:** the Seanchan, the Shaido, the Dragon's banners. Show it in the land and on the streets, never as coloured territory.
- **Earlier Ages:** not begun.
