# Rooms

Some buildings on the map have an inside. A visitor goes in by the door, on foot, and walks about among the tables. The Winespring Inn was the first: `src/kits/two-rivers/winespring-rooms.ts`. Read it beside this page.

Any building of a kit can have one, and so can a landmark. A cave is another thing: see `src/core/caves.ts`. You write one file with the rooms, hang it on the building's recipe, and the rest follows: loading, light, doors that open, stairs, the button that takes people in, and the way out.

## Furnish a building

```ts
export const inside: Inside = {
  says: [{ what: '…', basis: 'book', src: [{ book: 'EotW', ch: 2 }] }],
  build(r) {
    r.room({ id: 'hall', name: 'The hall', x: [-15, 15], z: [-10, 10], y: [1, 11], floor: { mat: 'wood', lay: 'boards' }, walls: { mat: 'whitestone' }, ceiling: { mat: 'whitestone' } });
    r.door({ at: [0, 11.5], turn: 0, w: 4.1, h: 7.5, y: 1, out: 0.97, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.3 } });
    r.window({ at: [-8, 11.5], turn: 0, w: 2.6, h: 4, y: 3.8, out: 0.35, mat: 'whitestone', trim: 'wood' });
    r.on('hall').put('trestle-table', 'wood', 4, 0, 2);
    r.light(4, 8, 2, 1);
  },
};
```

Then give the recipe `inside`, as in `winespring-inn.ts`. Everything is in feet, in the building's own frame, with its front towards +z.

- **A room** is a box, or any shape without a hollow corner by `plan`. Its `x`, `z` and `y` are the faces of its walls, floor and ceiling. Leave about half a foot between two rooms. The `name` is what a visitor reads on coming in.
- **A door or window** is a hole. It cuts every wall within about 3 feet of `at` that runs along it, and gets sides of its own between them, so one door serves two rooms. `turn` is the way out through it, as in `Raise.from`: 0 is +z and a quarter turn is -x.
- **To the open air** a hole needs `out`: how many feet the building's outside lies beyond `at`, door frame included. A `leaf` there swings by itself when somebody comes. What is fixed to the leaf, such as a carving in gold, goes in its `on`. With `twin` the door has two leaves that swing apart, each half as wide, and `twin` holds what is on the second: see `black-tower/palace-rooms.ts`. Its `mark` names a change in `src/story/changes.ts` that scrawls the Dragon's Fang on it. Between rooms a doorway stays open. For a room you know nothing of, put a shut `door` on the wall.
- **Stairs** are `climb`, and the hole above them is `well`. With `thick` the steps are only that deep, and one can walk under the high end. Leave 6 feet over people's heads all the way up, and 4 feet of floor before the first step.
- **A hall on rows of columns** has `vault: { rise: groinsRise(g), groins: g }` with the sizes from `src/kits/groins.ts`: crossing vaults from column to column and, over the middle, a dome. You place the columns yourself, at odd multiples of half a `bay`. See `heart.ts` of the Stone of Tear.
- **Furniture** comes from `r.on(room)`, which is a `Raise` with y = 0 on that room's floor. Use parts of `src/kits/furniture`, of `common` or of the kit. Town shapes such as `body` don't work in here.
- **Light** comes by itself from windows and doors. Each flame needs an `r.light` too, a little in front of it: 1 is a good lamp, 4 a great fire. It is worked out once and kept in the corners of the walls, so it costs nothing to draw. Tables and chairs throw shadows.

Write in `says` what the books tell and what is ours, as for any building. The gallery shows it.

## How visitors find it

Nobody has to announce a building. Once its recipe has an `inside`, its name stands over its nearest door with the mark of a small open door, the card of its place lists it under "Step inside" with a button that goes in, and the search offers it. The name of its town carries the same mark, so one sees from high up that there is something to go into. All of that reads one list, `src/core/doors.ts`, which the towns' worker makes from the kits for the story's date: a building that has burned or isn't there yet is left out (where a town decides that in its own layout, give the `inside` the date in `opens`), and so is one in a place that the story hasn't named.

So give the building and its rooms names that say what somebody will see. The card shows the first four rooms with a `spot`, so put the best ones first. The first door with `out` that isn't high up is the one that the button goes to. If all of them are high up, as in a keep with a raised court, it goes to the lowest. At a door with steps or a court before it, one arrives level with the sill.

A cave has a line in `mouths` of its landmark instead. There the button stops outside, and the visitor walks in. A gate that opens by itself, as a Waygate does, calls `addCave()` with `opens`, and the button goes right through it.

## Great buildings

The White Tower has more than thirty rooms in `src/kits/tar-valon/tower-rooms.ts`, and needed more than an inn does.

- **Ceilings.** `vault: { rise }` lays a dome over a round or many-sided room, and with `along: 'x'` or `'z'` a barrel over a long one. `y` ends where the vault springs. `sky: true` leaves the ceiling out, for a court.
- **Doors.** `arch` gives a hole a round head that high. `stands` is the angle in degrees at which the outer leaves always stay open. A door with `out` may open high up, as onto a balcony. Whoever walks out of it is in the air, and can come in again the same way. Windows with `bare` have neither bars nor sill, for a hole that somebody has blown in a wall.
- **Ramps.** A `climb` with `smooth` has no steps, and `rails: [left, right]` keeps people on it. Use `unseen` for a floor that a part of the furniture already shows.
- **Floors.** `lay` also takes `'slabs'`, `'tiles'` and `'diamonds'`, the last two with the colours in `mats`, in turn.
- **Parts.** Give rooms that are seen together the same `part`. Only parts within two doors of a visitor are drawn, so put a corridor between two rich ones.
- **Dates.** `build(r, now)` gets the story's date. List in `turns` every date on which something in there changes, and the rooms are built afresh when it passes one. Furniture may change and so may windows. The rooms and doors stay where they are, and a test holds you to it.
- **The list of rooms.** A building with more than a handful shows a button that lists the rooms with a `spot: [x, z, turn]`, and takes people there. A fourth number is the height of a gallery to land on. Name a room for what somebody sees in it, as the list shows all names at every date.

Walking is quicker under a high ceiling, or the Tower's halls would take minutes to cross.

## The outside has to agree

The house on the map is a solid shape. Nothing is cut out of it: what shows through an open door is drawn over it.

- Put windows and doors where the recipe has them, or the view will not fit.
- **The recipe's own door has to be flat**, such as `door-to-rooms`: its leaf a few planes that face outwards. From inside one looks at the back of the whole building, which isn't drawn, so a plank with sides would hang in the doorway. The same goes for stones and footings behind it. A test says what is in the way.
- The arch over a round-headed door stays shut, with its fan of glass: a doorway's hole is a plain oblong. Andor's `entrance(…, true)` does this.
- Steps and sill end at the height of the room's floor.
- A box that juts out of the front, such as a bay or a porch, has a back that looks into the rooms behind it. From there every window shows that back. Give it none: Andor's `jutting` has only the sides and the front.

## Furniture

`src/kits/furniture/parts.ts` has hearths, tables, seats, beds, shelves, casks, lamps and crockery for any people. They follow the rules of [KITS.md](KITS.md), and the same test holds them. A part with `flame` in its name flickers. One goes through curtains, rugs, hung cloths, flames and bedding. Everything else taller than a foot stands in the way: see `SOFT` in `rooms-drawn.ts`.

A thing that hangs in the air can turn: give it `turns`, the seconds for one round. It holds still for people who have asked for less motion.

`fine-parts.ts` beside it has what great houses need: lamps on tall stands, rings of lamps, hangings, carved tables and chairs, paintings, and the spits, ovens and bars of kitchens and cells.

A people's own furniture belongs in its own kit. What two peoples would share comes here. If a kit has a part of the same name, its own wins: Andor's `mug` is an inn's sign. Write `common:mug` for the one on the table.

**Don't place a tavern's mugs one by one.** `src/kits/furniture/setting.ts` sets whole tables with their seats and lights, racks of casks, a wall of a kitchen, shelves of books, a hearth with its fire, and a bedroom. `stairwell()` makes a stair through every storey of a house, cellar and attic too, with its landings and rails, in a space 24 feet by 12. `src/kits/andor/inn-rooms.ts` lays four houses out with it. It also finds which of the recipe's windows fall within a room, and cuts only those.

## People

Anybody from `src/people/folk` can be in a room: see [FIGURES.md](FIGURES.md). Two calls put them there, and the Winespring Inn has both.

```ts
r.who('hall', 'two-rivers/councilman', 'sit', 10.6, 9.6, -1, { seat: 1.5 });
r.goes('kitchen', 'two-rivers/tray', 'carry', [[-23, -9.5, 8], [-13.6, -9.5], [-2.6, -7.5], [-2.6, 5.6, 7]]);
```

- **`who`** stays in one place. Give the room, the look, what they do, x, z and the way they face. This turn is like any other here: 0 is +z and a quarter turn is -x.
- **Sitting** takes `seat`, the height of the seat in feet, and x and z are the middle of the seat. `sit` sits upright, and `lean` has the arms on a table.
- **`goes`** walks from point to point and back again. A third number is how many seconds they rest there. The way may lead through doors and up stairs. With `round: true` they go from the last point to the first. Somebody who carries a thing sets off and rests with it in hand.
- **`follows`** adds somebody to the last round: the look, what they do, how many feet behind and how many to the left. They set off, stop and wait together. A sister with two Warders, or an Accepted with a class of novices, is one round.

```ts
r.goes('west-corridor', 'tar-valon/sister', 'walk', [[-58, 82], [-240, 82, 9], [-240, 87], [-58, 87, 6]], { round: true, dyes: { f: 'green' } })
  .follows('white-tower/gaidin', 'walk', 6, 0);
```

- **Dyes** are left to chance. `dyes` sets those that mean something, such as the fringe of a shawl (slot `f`).
- **Galleries.** People start on the floor of their room. Give `y` for those who start higher up, on a gallery or a ramp.
- **Times.** `hours: 'day'` or `'night'` keeps somebody to half of the day, and they come and go only where the visitor isn't looking. `when` names a subject in `src/story/changes.ts`, for people who are there for a part of the story only. Use that, and not `now`, so the rooms needn't be built again for them.
- **Looks** for indoors, such as a cook or a guest without a hat, go in the people's own file with `weight: 0`. That keeps them off the streets.

Nobody walks through anybody. A visitor is stopped by people as by a table, though never so that they can't step away. Somebody who walks stops about 4 feet before a visitor, and turns back after three seconds.

Put each route at least 2 feet from tables, from people who stand and from other routes. A test walks every route, and says who is in whose way and who stands in the dark. Before a narrow door leave room for a visitor to pass.

People cost the page very little, and the graphics card draws fewer threads of those far off. Fifty Defenders round one visitor make about 1.5 million triangles in view, so that is about the most for a room.

## Look at it

```
npx vite build
node tools/rooms/look.mjs /tmp/out emonds-field winespring-inn fire=8,6.5,12,235,-6 night=…  --hour 22
```

The numbers are where the eye is in the recipe's own feet, which way it looks (0 is out of the front) and its tilt. The eye of somebody standing is 5.5 feet over the floor.

`npx vitest run src/kits/rooms.test.ts` tries every building that has an inside. Everyone must be able to walk from the front door into every room and out again, no wall may gape, and the whole may take 9 MB. The Tower may take 32, since a visitor only sees a few of its parts at once, and its tests walk in longer steps.

## How it works

| Where | What |
|---|---|
| `src/kits/rooms.ts` | The format, and `footing()`: what one stands on at a point, what hangs over it and whether the way is free |
| `src/kits/rooms-drawn.ts` | Turns an `inside` into triangles with light in them. The towns' worker does this when somebody comes near |
| `src/core/doors.ts` | All that one can go into, for names, cards and the search |
| `src/kits/rooms-people.ts` | Works out the way of each person, the floor under it and the light on it, also in the worker |
| `src/core/rooms.ts` | `layRooms()`: who has rooms and where. `open`: the building whose rooms are there now |
| `src/layers/rooms/` | Draws them, and swings the doors. `people.ts` has the people: who shows now, and where each one is |
| `src/flight/indoors.ts` | Walking in there, and the way in and out |

A town reports its buildings by itself. A landmark has `rooms`: the id of a building in a kit that has the `inside`, and where in the model it stands. It draws that building's outside with `recipe()` from `src/landmarks/recipe.ts`, and gives it a terrace in `decks` if its door is high over the ground: see [ENGINE.md](ENGINE.md). The Stone of Tear has two such doors.

**Only one building has its rooms at a time.** They are asked for within 240 feet of its middle and let go of at 420. A building on a great plot says how far its rooms reach in `ground`. Nothing of them is drawn until a door opens.

**The world is kept out by a mask.** Rooms are drawn first. From outside, an open door then marks what shows through it as being as deep as its sill, so the front wall can't cover it. From inside, all walls mark themselves as right before the eye, so the world shows through windows and doors alone. Both leave the same picture on the sill, and nobody sees a change. From outside, the windows at the far end of a room get plain panes of daylight (`panes`), as the map's own house is still shut there.

**Styles** get `indoors` in a `Solid`: how much day and how much lamplight falls on a point. They choose both colours, and the hour dims the day.

## Nobody gets stuck

The one rule for controls holds in here too: see [ENGINE.md](ENGINE.md). Besides the doors, these lead out of every room:

- the button at the foot of the screen, or Enter
- the button that rises into the air
- pushing up against the ceiling for a moment, by key, button or pinch
- any trip, such as a search or a journey

Each sets one down on the doorstep of the nearest door, behind a short veil. A new trip goes through `outside()` in `src/flight/index.ts` first. What only moves one about has to walk: `shift()`, `step()` and `stepTo()` of `rig.ts` ask what is in the way, and `put()`, which drags the ground to the finger, does nothing while `rig.within`. So in a room a drag slides one along, and the wheel and a pinch only change the height.

## Left to do

Doors between rooms don't move, and animals don't come in. People keep to their own round: nobody gets up from a table, and nobody looks at a visitor. In a court with galleries only one of them can be walked on, and whoever rises from below goes through the others. From outside, windows are painted and show nothing of the rooms.
