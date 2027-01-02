# The Ways

Nine Waygates on the map open. Walk up to one and its leaves swing out. Step through, and you are on a stone road in the dark with a lantern, following a white line to the first Guiding. Signposts stand where the bridges and ramps begin, and the strip at the foot of the screen tells you which gates lie that way. Walk up to another gate and it opens onto its own piece of country.

The gates are Tear, Illian, Manetheren, Katar, Fal Dara, Maradon, Cairhien, Ebou Dar and New Braem. Those in stedding, in Tar Valon and in Caemlyn's cellar stay shut for now.

## What is from the books, and what isn't

Out of *The Eye of the World* 44 and 45 and *The Shadow Rising* 27 come the islands, rails and pits, the bridges that nothing holds up, the ramps that come out right above where they began, the Guidings with their silver script, and the white line. So do the bridge with a hole in it, and the one where Trollocs sank into the stone.

We inferred how big things are, from a party with horses having room to camp.

The rest is invented. The books give a journey of a day or two and say that neighbours in the Ways needn't be neighbours outside, but not which island lies beside which. We have eleven islands, and any gate is a few minutes' walk from any other. A lantern in the books shows ten feet or so. Ours shows about forty, because nobody could find a bridge otherwise.

## Which gates open when

`opensAt()` in `src/otherworlds/ways/hang.ts` reads the states in `src/story/changes.ts`.

- **Manetheren** can't be opened from within once Loial has locked it (TSR 27 to 42), unless one came in by it, and not at all after its leaves are gone (TSR 53).
- **Fal Dara** has a hole burned through it from EotW 45, so it is always open, until masons shut it in (EotW 53).

After five minutes in there a wind rises and the lantern shrinks. Less than a minute later whoever is still about is set down outside. The strip calls it Machin Shin only from EotW 45 on, as until then the book hasn't told anyone.

## How it works

| Where | What |
|---|---|
| `src/kits/ogier/ways.ts` | The pieces: island, bridge, ramp, rail, Guiding, signpost, leaves |
| `src/otherworlds/ways/net.ts` | Which island is where, what one stands on, and what each part is called |
| `src/otherworlds/ways/spread.ts` | Where each piece goes, some nine hundred in all |
| `src/otherworlds/ways/hang.ts` | Ties the Ways to the map at one gate |
| `src/otherworlds/ways/index.ts` | Draws it, swings the leaves, and carries the lantern and the wind |

It goes through the same doors as [rooms](ROOMS.md): it sets `open.now`, and `src/flight/indoors.ts` does the walking. Its `Plan` has an `own`, which answers for itself what is underfoot. One is in there only after going through the gate from its front, since the same spot on the map is a field behind a slab.

**Nobody sees through.** An open gate shows a dull shimmer from outside and dark glass from within, as in the books. So the Ways can lie in the same place as the country behind the gate, and only one of them is ever drawn.

**There is one network for all gates.** It hangs on the map by the gate one came in at. When somebody walks out towards another, `open.next` hangs it there and takes them along. Nothing round them changes, and the land outside that gate loads while they walk up to it. The gate waits for it, eight seconds at the most.

**The slab stays where it is.** The town's own scene draws the gate shut. The open leaves and the shimmer are laid just in front of it, so `SLABS` in `src/layers/settlements/waygate-folds.ts` has to say how each slab is turned and stretched.

**Light** is worked out at each point and not in the corners, through `lamp` in a `Placing`. An island can then be a few large triangles. Only pieces within reach of the lantern are drawn, and every piece of a kind is one call.

## Look at it

```
npx vite build
node tools/ways/look.mjs /tmp/out maradon-waygate hub=30,5.5,0,90,0
```

The numbers are feet as in `net.ts`, then the way one looks and its tilt.

`npx vitest run src/otherworlds` walks the whole network in two-foot steps. Every island must be within reach of every gate, no step may lead off an edge, and no bridge may hang too low over a ramp.

## Left to do

The Ways make no sound. Other gates could open, and a piece of an island where grass and fruit trees used to grow would be worth a detour.
