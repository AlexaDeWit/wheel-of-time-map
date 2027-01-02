# Time in the story

The whole map has one date. On a first visit it opens on the morning when Rand and Tam take the cart to Emond's Field, the day before Bel Tine (EotW 1). A visitor moves the date on the timeline along the bottom, and a journey moves it along its road.

## The date

`src/story/when.ts` counts it as the novels do: a book and a chapter, `at('EotW', 7)`. A prologue is chapter 0, and an epilogue comes after the last, in the books that have one. Few calendar days are known, and chapters tell side by side what happens side by side, so two places can be some days apart at one date. New Spring goes back twenty years and has no date.

`src/story/date.ts` holds it on the page: `story.now`, `story.on(cb)`, and `story.glide(when)`, which rewinds or runs on while the sky turns. Redraw when `cb` says `settled`: on the way there a hundred chapters may pass.

`src/story/calendar.ts` gives every chapter a rough day, `dayOf(when)`, for anything that needs a sense of how long things took. The books tell a handful of days, mostly by a feast, and readers have worked out a few more. All the rest are our estimates, spread evenly between those. Each pin in the file says which of the three it is. If you find a better one in a book, put it there with its word, and keep the days in order: a test checks that.

`src/story/moments.ts` lists the great moments of the story, each with its chapter, its place and a sentence about it. A name alone gives a book away, so ask for `momentsUpTo(story.limit)` and never for the whole list.

The browser keeps the date for the next visit (`src/story/kept.ts`), beside the opened books. So a layer may start at any date: ask `story.now` in `init`, and never take the opening for granted. A recording with `?record` always starts at the opening.

## Spoilers

`story.now` never passes the last book that the visitor has opened, which is the same setting as "I have finished" in the journeys (`src/layers/ui/reading.ts`). Opening the next book is always the visitor's own act. Until then **nothing may hint at it**: no name, count, mark, search result, place card or news. Of an unopened book only the title shows, in the list of books and on the button at the edge of the timeline. That list (`src/layers/ui/books.ts`) is the only place where books are opened. A tick there opens nothing yet: the button under the list does, so one stray press gives nothing away. Past the last open book the timeline is bare. It has no thread, name or number there, only the seasons, which everybody knows will come. Text about a place must be true at the opening, or be dated. The card names no chapter of a novel that isn't open, and says only that some of its sources are still to come.

- A name that comes with the story goes in `NAMED` in `changes.ts`, and one that goes with its place in `FORGOTTEN`. Labels, search, cards and "What's new" then leave the place out until its day, and the notes on our work there until its last change has come.
- A place whose name is known, but whose description tells what somebody only finds out later, gets a plainer one in `src/story/held.ts` until that chapter's book is open. So has Rhuidean, whose fog hides what is in it.
- A note in `news/` about something from later in the story must not give it away. Name in `at` the place it is about, and if the place itself is no secret, say only that there is more to find as the story goes on.

## Dating something

Add a subject to `SUBJECTS` in `src/story/changes.ts`, with its chapters read in the novel. Each turn has the date `from` which it holds, how it stands (`is`), a sentence for readers (`what`) and its `basis`. Leave `what` out where the change itself is a guess. No sentence may give away a later book.

- **A named building of a kit**: use its id. `gone` and `burnt` work by themselves (`src/kits/burnt.ts`), and the streets stay as they are.
- **A part of one**: `when: '<subject>'` on the part. The gallery shows all of them but those with a `!` (see below).
- **A share of a town's houses** that burns: set `b.burning` while they are added, as in `emonds-field.ts`.
- **A whole village that burns**: use the place's id. Nobody walks its streets then.
- **Anything else in a town**: ask `stateOf('<subject>', b.set.now)` in its plan. Draw on every chance number as before, so that nothing else moves.
- **The ground itself**: a hole goes in `src/core/hollows.ts`, and opens when its place is `gone`. The terrain makes the tiles that it touches again, and the sea stays out of it however deep it is. Ask `floorFt()` for the ground that one can come down to, never `Math.max(0, elevFt())`.
- **The ground, in any other way**: a `Form` in `src/core/reshape/`, which gets the state of its subject and can have a lake. Rhuidean's valley is one. See "Ground that changes" in [ENGINE.md](ENGINE.md).
- **A landmark**, or a part of one: name its subjects in `dated`. Shayol Ghul has four. See "Landmarks" in [ENGINE.md](ENGINE.md).
- **Another layer**: ask `stateOf('<subject>', story.now)` and listen with `story.on()`.

A town is laid out anew when something dated about it changes, and the old one stands until the new one is ready.

- **Ships in a harbour**: list them under `dated` in `world/harbours.json` by subject, with `harbour: true` on the subject, and lay the harbours again.
- **Strangers who hold a town**: `heldAt` in `src/layers/townsfolk/who.ts` says which people they are, how many of each walk the streets, and with `full` how busy those are. `posted` in `src/layers/settlements/falme.ts` puts guards at a door or a gate. Their flying beasts are in `SKIES` in `src/layers/raken/`.
- **A crowd that gathers**: `gathered` in `src/layers/settlements/alcair-dal.ts` gives every person a post, by kind (`Guard` in `acts.ts`), and `GUESTS` in `src/layers/townsfolk/rounds.ts` says who each kind is and how they wait.

A part's `when` may begin with `!`, for what is only there while the subject isn't. A subject with `aloft: true` is drawn by a layer, so that the town isn't laid out again for it.

Every other town shows its own people at all dates. What is true at the opening needs no date.

Falme uses nearly all of this, so it is the one to copy from. Its subjects begin with `falme-` in `changes.ts`. Ebou Dar is the other: `ebou-dar-held` for who walks and stands guard there, seven subjects for its harbour, and `swovan-night` for a festival with dancing in the squares (`dances` on a town's plan). The fight over it is the layer `src/layers/falme/`, and its fog is in `src/layers/fog/`.

## The seasons

Rooms have dates too. An `inside` lists them in its `turns` and furnishes itself for the day: see [ROOMS.md](ROOMS.md). `src/kits/tar-valon/tower-rooms.ts` has ten.

Each subject in `changes.ts` with `weather: true` is about the weather, and `src/story/seasons.ts` says what each of its states does to the land: dead grass, bare trees, idle fields, snow, scorched leaves, autumn colours, dry rivers, cloud, rain. Where two hold at once, the worse counts. The `season` layer lets it all come and go over a few seconds, and `src/core/season.ts` hands it to the shaders: `weatherAt(part)` for a place on the ground or water, `uHere` and `uHereToo` for plants and roofs, which only show near the camera. Nothing is laid out or built again for it.

A place can go its own way. `ROUND` in `seasons.ts` lists such patches, whether their fields lie idle, their land stays green or their sky is open. The Green Man's garden is green all through the opening winter, and on its own last morning its leaves have fallen in the middle of everybody else's spring: that is the kind `fallen`. The shader has room for two places with idle fields at one date, and for one each of the green and the fallen.

A garden on a height can be kept green by itself, as a `tended` patch in `TENDED` of `seasons.ts`. What stands higher than `over` feet above the town there stays in leaf, and the slope and the streets below it follow the weather. The Queen's garden in Caemlyn is one until spring comes, because an Aes Sedai has made it bloom (EotW 40). In the drought it wilts like any other (LoC 9).

Woven keeps its dyes for all this in `src/styles/woven/winter.ts`. A style without `winter` and `weather` stays as it is, and one without the uniform `uGloom` keeps its clear sky. Trees that drop their leaves and crops that aren't sown yet are listed in `WEARS` in `src/trees/grow.ts`. A bare tree has the same triangles as a green one: one corner of each stays, and two draw back to the trunk.

What the books say, in order:

| From | The land | Read in |
|---|---|---|
| EotW 1 | A winter that won't end. Dead grass, bare fields, and the last snow where close trees keep deep shade. | EotW 1, 13, 35, 39, 48 |
| EotW 53 | Spring, all at once. | EotW 53 |
| TGH 37 | Late autumn on Toman Head, while round Tar Valon the leaves have only begun to turn. | TGH 37, 39, 40, 45 |
| TDR 1, 7 | The end of winter in the lowlands, then the first flowers. | TDR 1, 7, 10 |
| TFoH 1 | No rain for weeks. Leaves brown early, and the Eldar runs between banks of mud. | TFoH 1, 8, 18, 49 |
| LoC 0 | It should be winter, and it only grows hotter. Trees are bare, evergreens brown, streams nearly gone. | LoC prologue, 1, 9, 38; TPoD 7 |
| TPoD 12 | Rain in Cairhien and Illian. | TPoD 10, 12, 13 |
| TPoD 15 | Deep snow in Murandy and Andor, and endless rain along the southern coasts. | TPoD 15, 20, 21, 30; WH 1, 7; CoT 8, 25 |
| TPoD 21 | The cemaros: one gale after another along the southern coasts, with thunder. We let it last until KoD 0. | TPoD 21, 22; WH 15, 29; CoT 28 |
| KoD 0, 10 | The thaw, and then a green spring in Altara. | KoD prologue, 1, 4, 5, 10, 23 |
| KoD 13 | Heavy rain at Caemlyn, and rain in Tear and Tar Valon. | KoD 13, 18, 20, 24, 35 |
| TGS 0 | The land is brown again, seed doesn't sprout, and cloud covers it all. | TGS prologue, 1, 8, 30, 32 |
| ToM 1 | Leaves come, but yellow, and fruit withers. From ToM 33 the sky is open round Caemlyn. | ToM 1, 17, 33, 44, 47 |
| AMoL 1 | Nothing buds or grows, but for the grass at Merrilor from AMoL 7. The Mora runs dry at Merrilor from AMoL 37 to 42. The clouds burn away in AMoL 48, and by the epilogue Thakan'dar is green. | AMoL 1, 7, 13, 16, 37, 43, 48, epilogue |

Much of it is inferred. The books show a few places at a time and we let all the Westlands follow. Snow gives way to rain between Abila, Malden and So Habor, which are white, and Far Madding, which has only patches of it. The winter of the opening is milder towards the southern sea. Lands beyond the Westlands stay as they are, because the books hardly ever give their weather. Oaks are bare in winter, though a later book counts them among the evergreens (TPoD 23). How wide the mud lies along a river is ours, and so is the distance that hunger reaches round Cairhien. Nobody tells when the land grew green after the Last Battle, so the map leaves it brown.

Snow on the mountains has a height of its own, `caps` in `Weather`. The bake draws the snow of an ordinary summer, and the shader brings its lower edge down in a long winter or a deep one and lifts it in the drought, without a new bake. The books give the direction and we give the feet. Snow holds on in the Mountains of Mist when the lowlands are nearly rid of it (TDR 1), the Spine of the World keeps its white peaks even in the worst heat (TFoH 20), and in the drought it takes a steady stream of wagons to bring enough ice down to Amador (LoC prologue). `LOWER` and `HIGHER` in `src/core/season.ts` say how far the edge moves. It hangs lower on north slopes, thins on steep ones, and its tears are of fixed sizes so that they stay put as one flies. Trees on a mountain go by the height of their own feet.

Rain and snow fall round the camera in showers, drawn by `src/layers/season/falling.ts`: snow where snow lies, and rain elsewhere. The sky greys while it lasts. How hard it falls and how long a shower takes are ours.

Lightning comes with it wherever a state has `thunder`, and `src/layers/season/thunder.ts` draws it. In rain about half the bolts come down. Under the clouds of the last books, which bring thunder but hardly ever rain (TGS prologue, 35; ToM 2, 4, 21; AMoL 6, 13), nearly all of them stay up there. Flashes are seconds apart and die away softly, and whoever asks for less motion sees none. `gale` is the wind of the cemaros, and reaches as far as the south's winter rain. It drives the rain inland, bends the trees and keeps most ships in harbour (inferred from WH 29). The storm at Tear in CoT 24 came from the Spine of the World, and we let the sea's gales last beside it.

Single storms last a chapter or two round one place, as `storm` patches: Four Kings (EotW 32), Toman Head (TGH 41), Illian (TDR 43), Tear (TDR 49) and the Two Rivers (TSR 40). How far each reaches is ours. Left out are the thunder with snow at Tar Valon (WH prologue), the short storm when the heat breaks (TPoD 10), and all storms that the Power made.

## Marks for scenes

A few scenes have a mark at the very spot, such as the place in the palace garden where Rand meets Elayne. They are the list `SCENES` in `src/story/scenes.ts`. A mark is a small slanted name that shows from a few hundred feet away at most, and only once the date has come to its chapter. A tap opens its card, which tells the scene in our own words, says what is our guess, and has a button to stand there. The place's own card lists its scenes under "Scenes from the story".

- Keep them few. A mark is for a scene that people will go looking for.
- Tie the spot to what it belongs to, not to numbers. This one is measured from Rand's seat on the wall (`src/kits/andor/palace-hill.ts`), so it moves along if the wall does.
- Give `on` where a kit has raised the ground. Without it the name counts as lying under the hill, and vanishes when one stands beside it.
- A test checks that nothing stands where the visitor is set down, and that they look at the right thing. Look at it yourself as well.

## Towns that burn or empty

Give the place a subject of its own id in `changes.ts`, and say in `FATES` in `src/story/towns.ts` what each of its states does:

- `burnt` is the share of houses that are lost, and `where` keeps that to the south of town or round its square. The same houses are lost on every visit.
- `breach` opens one hole in the town wall: Maradon's in the north, and the one through which Caemlyn was entered (ToM 28, AMoL 1).
- `RAVAGED` is country that an army burned its way through, as a line between two places. Farms and villages there burn or are spared whole.
- With `walls`, stone houses stand on as roofless walls, black with soot, as in Taien, Eianrod and Malden (TFoH 20, 31, CoT 9). Without it little more than hearths is left, as in Sidon.
- `is` is what the place is meanwhile. Nobody walks or trades in an abandoned, ruined or destroyed town, and its card says so.
- `smoke` raises a few columns over the town. Give the state after it a turn of its own, or the town smokes for ever.

Named buildings burn with their town by the same share, unless they have a subject of their own or stand in `OUTLASTS`. Walls, gates and bridges stay. A state `burnt` without a line in `FATES` is burnt to the ground.

A dead village that comes back to life needs more than `FATES`: Salidar's (`src/layers/settlements/salidar.ts`) sets out the same plots at every date, and turns each house into a ruin until the sisters come. Draw the same random numbers on every path, or the houses move when the date does.

Shares, smoke and how long it lasts are ours, and so is which houses burn, except in Malden and Whitebridge.

## What still needs a date

Chapters are from `changes` in `research/`. Read them in the novel first.

- **Ground:** the edge of the Blight moves (TSR 17, TGS 22).
- **Towns:** the Stag and Lion at twice its size, the other towns of Kandor (ToM epilogue, AMoL 9).
- **Buildings:** the White Tower's are done: the practice yard, the student quarters and the raid. Repairs to it in the last two books are not, nor is the Sun Palace under scaffolding (CoT prologue).
- **Camps:** those of the Tuatha'an have their dates (`src/layers/settlements/camps.ts` says where their circles stand, `changes.ts` when), and so have the sisters' (`sisters-camps.ts`), Perrin's (`perrins-camps.ts`), Luca's show (`show.ts`) and the Shaido's round Malden (`malden.ts`), which leaves trampled ground and litter behind. The eight camps round Caemlyn (`siege-camps.ts`) come and go together, and their horse lines stand empty on the day of the attack. The log huts in the Mountains of Mist stay when their people go, because a hut does. Still to do: the two Aiel camps on Chaendaer, which its card already tells of (TSR 23).
- **Waygates:** Fal Dara, Tear and Manetheren have theirs (`src/layers/settlements/waygates.ts`). The one in Caemlyn, when it breaks open (AMoL prologue), is still to do. Which of them opens depends on the date as well: [WAYS.md](WAYS.md).
- **Who holds what:** the Seanchan, the Shaido, the Dragon's banners. Show it in the land and on the streets, never as coloured territory.
- **Earlier Ages:** not begun.
