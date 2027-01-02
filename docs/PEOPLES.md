# Peoples and their ways of life

Alexandra wants the map to show how differently its peoples live and govern themselves, not only how they build. This is a lasting part of the map, added a little at a time.

The cards of places and nations show these records since January 2027 (`src/layers/ui/peoples.ts`). So whatever is written here can be read on the map after the next publish.

## The records

`research/peoples/<id>.json` holds one people each, and `westlands.json` what most of the nations share. `npm run check:tools` checks them.

| Field | Holds |
|---|---|
| `title` | The heading on the card, where "How the ... live" made from `name` would read badly |
| `regions`, `cultures`, `places` | Where they live: region ids, settlement kits (`culture` on a place), and single places that neither covers |
| `details` | Short sentences in our own words, each on one subject (`about`): homes, town, power, dress, work, food, customs, worship, feasts, death, neighbours |
| `above` | What could show from the air. `drawn` lists the places where it does |
| `open` | What is still unknown, and what was searched for and not found |

Every entry has a `basis`, as in `BUILD.md`: **book**, **inferred**, **history** or **guess**. Anything but book needs a `why`. Book and inferred need a book and chapter; history needs the real work that was read. `World` is the 1997 guide and `Companion` the Companion. Where they differ from the novels, the novels win.

To add a fact, read the passage first. Then write one plain sentence that could stand on a place card, and give its chapter. No extracts, and nothing from the TV series.

## Judgement

- **Nobody is a stand-in for a real people.** The books mix their sources, and so do we. When history fills a gap, match it on need (water, slope, trade, defence), take it from more than one place, and say which.
- **Say Tuatha’an, or the Traveling People.** Not the other name that the novels use: in our world it is an old term for Travelling peoples, often said with contempt. Show them as those who meet them in the novels and come to know them do: the Way of the Leaf, the search for the song, their mending, music, painted wagons and welcome at the fire. The tales that villagers tell about them are prejudice in the books too, so don’t repeat them. Add nothing that the novels don’t have and that caricatures of real Travelling peoples do, such as hoop earrings, head scarves or fortune-telling. Where we learned from real craft, such as the building of living wagons, credit the people it comes from.
- **Describe, don't rank.** Say what people do and what it means to them. Where the books only show outsiders' gossip, as with Shara and the Tuatha'an, say who is talking.
- **Keep differences inside a nation.** The marriage knife is Ebou Dar's, not Altara's. The Two Rivers is not Caemlyn.
- **Cruelty is said plainly and never decorated.** Slavery in Seanchan and Shara is stated. It is not scenery.
- **Daily life comes first.** The card describes people as they live around 998 NE. Put what happens later in `open`, for a view of a later time.
- No temples or priests were found in the novels' nations, so no town gets one. The guide says the Children of the Light were founded as a priesthood, which is a different thing from a temple in every town.

## Drawing it

A cycle that takes a place reads its people's record in step 2, adds what it learns, and picks one or two things from `above` that change the picture most. It lists the place in `drawn`. By level:

| Level | What a people adds |
|---|---|
| 1 | "Ways of life" on the cards of their nation and places, each fact under its own basis heading |
| 2 | Town shape that follows from who holds power and what they fear: cleared ground, no walls, terraces, lit streets; the right crops and herds |
| 3 | Working places: markets, kilns, salt pans, horse pasture, wagon yards, burial grounds |
| 4 | Life and seasons: feast days, people at work, signal fires, a travelling camp |

Big shapes beat small props. A mile of bare ground round Fal Dara or Cairhien's stepped hills shows from high up; a beard never will, so it goes on the card.

Good first steps, in order:

1. Ways of life on place and nation cards. Done.
2. The Aiel at Cold Rocks Hold, as the worked example. The general `hold` layout has crops on the canyon floor and bare rock above. The text has the reverse: an open floor, with roof gardens climbing halfway up both sides (TSR 49).
3. Borderland towns: cleared ground, lit streets, signal towers.
4. The Tuatha'an travel the roads (`src/layers/traffic`) and camp where the novels have them (`src/layers/settlements/tuathaan-camp.ts`): music and dancing round their fires.
