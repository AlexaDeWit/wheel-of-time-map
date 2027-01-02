# People

Small, true-size people in each land's dress, for the map's streets, where `src/layers/townsfolk/` puts them. They also stand in a gallery of their own, `people.html`. Code in `src/people/`, colors in `src/styles/<id>/cloth.ts`. Nobody is a named character or a likeness, and dress comes from the novels, never from the TV series.

## Look at them

Run `npm run build`, then `node tools/gallery/look.mjs OUT --page people tear/all`. Items are `<people>/all`, `<people>/street`, `<people>/<look>`, `moves/<frame>` and `crowd/500`, `2000` or `5000`. `--level 1` or `2` shows a plainer degree of detail from close by: always look at all three. `tools/gallery/round.mjs` draws one sheet from all round: see "All round" in [KITS.md](KITS.md).

## Add a people

Write `src/people/folk/<id>.ts`, one file for each people. It is found by itself.

- `people` is the id of its record in `research/peoples/`.
- `skin` and `hair` list dyes. One that is named twice is twice as common.
- Each look has a `build`, a height, the `moves` that suit it (the first is its pose for pictures), dyes for its slots `a` to `f`, and `wear`, which dresses it from the skin out.
- A people needs a man, a woman, somebody old and a child. `weight` says how common a look is in a street, 0 keeps it out of them for somebody who is only found indoors, and `where` keeps it to towns or to cities. Somebody must walk and somebody stand in a village too. Then name the people in `DRESS` in `src/layers/townsfolk/who.ts`, or its streets stay empty. A city that dresses unlike its land, as Ebou Dar does, goes in `OWN` there.
- The household of one great building can be a file of its own, such as `white-tower.ts`. Give every look in it `weight: 0`, and leave it out of `DRESS`.
- `says` tells readers where each detail comes from: `book('…', 'TDR 48')`, `inferred('…', 'why', 'TDR 48')` or `guess('…', 'why')`, in your own words. Say what one person wears as one person's, not as the whole people's. Have somebody who didn't write it check every line against the novels. The first ten peoples had 38 lines or garments wrong or too strong.

The garments are the methods of `Tailor` in `tailor.ts`. Four things to know:

- Call `breeches` before boots, coats and long shirts, which then make room for them.
- Heights are shares of a grown man's: knee 0.28, hip 0.53, waist 0.61, shoulder 0.81. They fit any frame.
- All cloth round the trunk shares one grid of columns and rows, so that no layer shows through the next. Use `wrap` for a new garment.
- No two cloths may lie in one plane, or they flicker. `limb` sees to it for sleeves: one that goes over another ends half an inch sooner, and the cuff under it shows. The tests look at every garment of every look.

## Movements

`moves.ts` has twenty-six. Nineteen are for everybody: stand, talk, listen, walk, dance, pipe, carry, hold, shoulder, staff, guard, sit, lean, squat, hoe, hammer, knead, proud, ride. In `hold` somebody stands still with what they `carry`, `lean` sits with the arms on a table, and `proud` stands with the chin up and a hand at the sword. Five more, juggle, balance, prop, teeter and draw, are what showfolk do, and the last two, wash and crank, are done at tanks and wells. Only men and women have them, because every row of the table costs memory wherever there are people. Each is a stance for each moment of a round. `human.ts` turns a stance into bones, and keeps the feet where they are put. Hands hold what they carry by two bones, `tool` and `load`, and skirts and cloaks have bones of their own. For somebody who sits or rides, `seatOf` gives the height of the seat and `LAP` how far the seat's middle is behind the feet.

## On the map

`src/layers/townsfolk/` fills the streets within about half a mile of a camera near the ground.

- `who.ts` says who lives where, how many are out for each foot of a street, and how few at night. The books never count them, so these numbers are ours.
- `rounds.ts` cuts the streets and paths of a town into stretches. Walkers go round in lanes, each lane at one pace, so nobody walks through the one in front. Others stand along the walls in ones, twos and threes, and in the country somebody may be about before a house. Streets come from `Walk.ways` and houses from `Walk.doors` in `settlements/spot.ts`.
- Sellers stand behind the stalls and barrows, up to three people before them, and old people sit on some of the benches: `Walk.stalls` and `Walk.benches`, filled from the streets' things by `keepers()` in `settlements/laying.ts`.
- At wells and washing places (`Walk.wells`), `atWell()` has women at the tank, somebody at the crank and others in talk. `handsFor()` in `who.ts` says whose look suits that work. A look with `fine: true` is too rich or too heavily armed for it.
- Where somebody is follows from the clock, and who they are from the town. Streets out of reach keep nothing. People come and go only behind the camera, when a street comes within reach, or as specks.
- Shapes are sewn in a worker (`src/people/dress.worker.ts`) when the first street of their people comes near.
- More in view than `MOST` in `index.ts`, and everybody shows only from nearer by, which changes slowly.

## Put them somewhere else

```ts
const crowd = new Crowd(ctx, style, await clothOf(style.id), humanBones());
crowd.at.set(x, y, z);                       // miles
await crowd.model(modelOf(folk, look));      // once for each look, and done when it can be drawn without a stall
const who = crowd.add({ ...somebody(folk, look, seed, 'walk'), x, z, yaw });   // feet from crowd.at; keep its own y, which stands it on its clogs
who.z += speedOf(look, who, 'walk') * dt;    // feet don't slide at this speed
crowd.update(camera, dt);                    // each frame
```

On the live map, `dressed(folk)` in `src/people/dresser.ts` has the shapes and the bones sewn away from the page, once for all layers that ask. A layer makes a `Crowd` of its own, with its own limit. See `src/layers/townsfolk/index.ts`.

`Crowd` knows nothing of human bones. It takes any table that `bake` in `rig.ts` makes, so animals can use it. `shift(who, move, pace)` in `crowd.ts` takes somebody from one movement to another in a third of a second. Indoors, pass `true` as its last option: each person then carries the light of their spot in `lit`. In a building you need none of this, as `r.who()` and `r.goes()` do it all: see [ROOMS.md](ROOMS.md).

Don't export anything named `then` from a module: it can't be imported lazily then.

## What they cost

The graphics card bends the figures, so a walker costs the page a few numbers a frame. A look is at most 10,200 triangles close by, 2,400 across a street and 500 from afar, and the tests hold it to that. Half of the looks are below 6,100, 1,400 and 300.

| In view, high tier | Triangles | Draw calls | Page's own work |
| --- | --- | --- | --- |
| 472 people of ten lands | 0.70 million | 115 | 0.6 ms |
| 2,822 people of ten lands | 1.60 million | 168 | 1.7 ms |

These were measured at 1280 by 800 without a graphics card, so they say nothing of frame rates. One town's people are a tenth of the looks, and so of the draw calls: 50 people in a street of Cairhien took 17.

## Left out

- Seanchan *damane* and *da'covale*, whom the Seanchan hold as property.
- Faces that differ by people: Saldaean eyes and noses, for one.
- Horses, which are made with the animals. Riders sit on a trestle until then.
- Sharans, the Amayar and the last Malkieri, of whose dress the novels say too little.
