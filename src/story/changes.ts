// What on the map changes while the novels go on, and when. This is the one list: towns, names, search, news and the time
// panel all read it. To date something, give it a subject here and ask `stateOf()`: see "Time" in docs/ENGINE.md.
// Pure, so that the workers can use it too.
import { at, START, type State, type Turn, type When } from './when';

export interface Subject {
  /** The place on the map that it belongs to. */
  place: string;
  /** Until the first turn. 'as-drawn' if not given. */
  first?: State;
  /** In the order of their dates. */
  turns: Turn[];
  /** It lies on whole lands: see seasons.ts. Nothing is built anew for it. */
  weather?: true;
  /** A layer draws it, and no town is laid out anew for it. */
  aloft?: true;
  /** It is about the harbour there, and the town stays as it is. */
  harbour?: true;
}
const book = (b: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book: b, ch }));

/** By id: a place, a named building of the kits, or something else that asks for itself by this name. */
export const SUBJECTS: Record<string, Subject> = {
  // ---------- The land
  // What each of these does to the land is in seasons.ts. Spring is first seen on the way out of the Blight, and then at Fal Dara.
  winter: { place: 'fal-dara', first: 'deep', weather: true, turns: [
    { from: at('EotW', 53), is: 'gone', what: 'The winter has let go, and the trees are in leaf again. Every bell in Fal Dara is ringing, and even the soldiers wear flowers.', basis: 'book', why: 'The book sees it happen in Shienar. That the rest of the Westlands turned green on the same day is our reading.', src: book('EotW', 53) },
  ] },
  autumn: { place: 'falme', first: 'gone', weather: true, turns: [
    { from: at('TGH', 37), is: 'late', what: 'Four months have slipped by, and on Toman Head the wind is stripping the last bright leaves from the trees.', basis: 'book', why: 'Around Tar Valon the leaves have only begun to turn by then. We let the whole of the Westlands turn at once.', src: book('TGH', 37, 39, 45) },
    { from: at('TDR', 1), is: 'winter', place: 'jarra', what: 'Another winter is nearly over in the lowlands, but up in the Mountains of Mist it still has its grip.', basis: 'book', src: book('TDR', 1, 2) },
    { from: at('TDR', 7), is: 'gone', place: 'jarra', what: 'On the way down from the Mountains of Mist the snow gives out, and wildflowers are coming up in the grass.', basis: 'book', why: 'It is still an early spring. The map goes straight to the green of summer.', src: book('TDR', 7, 10) },
  ] },
  drought: { place: 'kore-springs', first: 'gone', weather: true, turns: [
    { from: at('TFoH', 1), is: 'begun', what: 'It hasn’t rained for weeks. Leaves are going brown before their time, and the springs that gave Kore Springs its name run low.', basis: 'book', why: 'How far the heat reaches by now is inferred.', src: book('TFoH', 1, 8, 18, 49) },
    { from: at('LoC', 0), is: 'deep', place: 'caemlyn', what: 'Winter should be near, yet the heat only grows. The streams of Andor have shrunk between banks of baked mud, and the fields gave nothing in the fall.', basis: 'book', why: 'Every land the book visits is as dry as this. How low each river runs is a guess.', src: book('LoC', 'prologue', 1, 9, 38) },
    { from: at('TPoD', 12), is: 'broken', place: 'cairhien-city', what: 'Rain has come to Cairhien, cold and blustering, and the long heat is broken. It is too late for the grass.', basis: 'book', src: book('TPoD', 10, 12, 13) },
    { from: at('TPoD', 15), is: 'gone', basis: 'book', src: book('TPoD', 15) },
  ] },
  snow: { place: 'lugard', first: 'gone', weather: true, turns: [
    { from: at('TPoD', 15), is: 'deep', what: 'The winter has come months late, and all in a rush. Snow lies deep on Murandy and Andor, while along the southern coasts it rains without end.', basis: 'book', why: 'Where the snow gives way to rain is inferred from the places that the books visit.', src: book('TPoD', 13, 15, 20, 21, 30) },
    { from: at('KoD', 0), is: 'melting', place: 'malden', what: 'The snow is nearly gone. Under it the grass has been pressed flat and brown, but a few flowers are already pushing through.', basis: 'book', src: book('KoD', 'prologue', 1, 4, 5) },
    { from: at('KoD', 10), is: 'gone', place: 'maderin', what: 'It is a green spring in southern Altara. The grass is a foot high already and full of wildflowers.', basis: 'book', why: 'How far north the green has come by then is a guess.', src: book('KoD', 10, 23) },
  ] },
  'spring-rain': { place: 'caemlyn', first: 'gone', weather: true, turns: [
    { from: at('KoD', 13), is: 'wet', what: 'The rain won’t leave Caemlyn alone. It pours on the walls and on the camps outside them.', basis: 'book', why: 'It also rains in Tear and Tar Valon. That all the lands between are as wet is inferred.', src: book('KoD', 13, 18, 20, 24, 35) },
    { from: at('TGS', 0), is: 'gone', basis: 'guess', why: 'The next book has cloud, and hardly any rain.', src: [] },
  ] },
  'failed-spring': { place: 'tar-valon', first: 'gone', weather: true, turns: [
    { from: at('TGS', 0), is: 'brown', what: 'Spring ought to be well on its way, but round Tar Valon the land stays brown. Clouds have settled over it and will not move on.', basis: 'book', why: 'The last book showed green in places. That it has all gone back to brown by one date is our way of telling it.', src: book('TGS', 'prologue', 1, 8, 30) },
    { from: at('ToM', 1), is: 'sickly', place: 'dragonmount', what: 'The orchards under Dragonmount did come into leaf, but the leaves are yellow and the fruit drops before it can grow.', basis: 'book', src: book('ToM', 1, 17, 44) },
    { from: at('AMoL', 1), is: 'dead', place: 'emonds-field', what: 'No tree in the Westwood has a bud on it, and pine needles lie in brown heaps. Nothing grows in the fields of the Two Rivers.', basis: 'book', why: 'The book follows the wind from the Westwood to the north and east, and finds the same everywhere.', src: book('AMoL', 1, 13) },
    { from: at('AMoL', 48), is: 'clear', place: 'dragonmount', what: 'After all those months the clouds are gone, and the sky is open from one end to the other.', basis: 'book', why: 'No book tells when the land grew green again, so the map leaves it brown.', src: book('AMoL', 48, 'epilogue') },
  ] },
  // The sky opens round Caemlyn, and nobody writes of it again once the city burns.
  'caemlyn-sky': { place: 'caemlyn', first: 'gone', weather: true, turns: [
    { from: at('ToM', 33), is: 'open', what: 'The clouds have drawn back in a ring round Caemlyn, and the sun is shining on the city. Everywhere else the gloom goes on.', basis: 'book', why: 'How wide the ring is, is a guess.', src: book('ToM', 33, 45, 47) },
    { from: at('AMoL', 0), is: 'gone', basis: 'guess', why: 'No book says when they closed again.', src: [] },
  ] },
  // Grass and flowers, in the middle of all that dead land.
  'merrilor-green': { place: 'field-of-merrilor', first: 'gone', weather: true, turns: [
    { from: at('AMoL', 7), is: 'green', what: 'On the Field of Merrilor the grass has come up thick and green, in the middle of a dead land.', basis: 'book', why: 'How far the green reaches is a guess.', src: book('AMoL', 7, 16) },
    { from: at('AMoL', 37), is: 'gone', basis: 'book', src: book('AMoL', 37, 'epilogue') },
  ] },
  // Winter storms of the south, and single storms that the books tell of.
  cemaros: { place: 'illian-city', first: 'gone', weather: true, turns: [
    { from: at('TPoD', 21), is: 'storm', what: 'The cemaros is months late this winter, and people say it is making up for lost time. One storm after another drives in off the sea, and the country round Illian has turned to mud.', basis: 'book', why: 'That these storms lash the whole southern coast, and that few ships put out while they last, is inferred.', src: book('TPoD', 21, 22) },
    { from: at('WH', 15), is: 'storm', place: 'ebou-dar', what: 'No snow falls on Ebou Dar. Winter there is thunder and icy rain from the sea, and in between a dampness that gets into the bones.', basis: 'book', src: book('WH', 15, 29) },
    { from: at('CoT', 24), is: 'storm', place: 'tear-city', what: 'A storm has come down on Tear, off the Dragonwall this time. In a manor house far out in the country the lamps are burning by midafternoon, and the windows shake with every clap.', basis: 'book', why: 'This one came from inland. That gales still blow in from the sea as well is inferred.', src: book('CoT', 24) },
    { from: at('KoD', 0), is: 'gone', basis: 'guess', why: 'No book says when the last of them blew over. In the north the snow is melting by then.', src: [] },
  ] },
  'storm-four-kings': { place: 'four-kings', first: 'gone', weather: true, turns: [
    { from: at('EotW', 32), is: 'storm', what: 'It has been muttering over Four Kings since before dark. Once the storm breaks there is nothing to see of the town but what the lightning shows.', basis: 'book', why: 'Nobody says how far it reached, so we guessed.', src: book('EotW', 32, 33) },
    { from: at('EotW', 34), is: 'gone', basis: 'inferred', why: 'It doesn’t rain again on the way to Caemlyn.', src: book('EotW', 34) },
  ] },
  'storm-toman-head': { place: 'falme', first: 'gone', weather: true, turns: [
    { from: at('TGH', 41), is: 'storm', what: 'A cold rain has settled on the hills of Toman Head, and the thunder goes on into the night. In one village nobody is left to hear it.', basis: 'book', why: 'How far the storm reaches is a guess.', src: book('TGH', 41) },
    { from: at('TGH', 42), is: 'gone', basis: 'inferred', why: 'The next chapter has no rain.', src: book('TGH', 42) },
  ] },
  'storm-illian': { place: 'illian-city', first: 'gone', weather: true, turns: [
    { from: at('TDR', 43), is: 'storm', what: 'Clouds have come over Illian so thick that evening falls early, and everybody with a roof has gone under it. Then comes the rain, and the thunder with it.', basis: 'book', why: 'The books follow it in the city alone. Its edges are ours.', src: book('TDR', 43, 44) },
    { from: at('TDR', 45), is: 'gone', basis: 'inferred', why: 'It dies down in the same night.', src: book('TDR', 44) },
  ] },
  'storm-tear': { place: 'tear-city', first: 'gone', weather: true, turns: [
    { from: at('TDR', 49), is: 'storm', what: 'It has rained on Tear for three days and as many nights, some of them with thunder. Outside the walls a street is as deep in mud as a field.', basis: 'book', why: 'How far the rain reaches is a guess.', src: book('TDR', 49) },
    { from: at('TDR', 50), is: 'gone', basis: 'book', src: book('TDR', 50, 52) },
  ] },
  'storm-two-rivers': { place: 'emonds-field', first: 'gone', weather: true, turns: [
    { from: at('TSR', 40), is: 'storm', what: 'The Waterwood drips from end to end. It has poured four times in a week, and one of those evenings the clouds were black and full of lightning.', basis: 'book', why: 'How far the storms reach is a guess. An Aes Sedai had called up the first of them.', src: book('TSR', 40) },
    { from: at('TSR', 41), is: 'gone', basis: 'guess', why: 'No book says when the weather cleared.', src: [] },
  ] },
  'hunger-cairhien': { place: 'cairhien-city', first: 'gone', weather: true, turns: [
    { from: at('TDR', 37), is: 'idle', what: 'Cairhien is at war with itself. Villages along the Erinin lie empty, and the smoke of others can be seen from the river.', basis: 'book', why: 'That the fields lie idle too, and how far, is inferred.', src: book('TDR', 37) },
    { from: at('KoD', 0), is: 'gone', basis: 'guess', why: 'New farmers were to be settled there by the next year.', src: book('LoC', 17) },
  ] },
  'hunger-so-habor': { place: 'so-habor', first: 'gone', weather: true, turns: [
    { from: at('CoT', 26), is: 'idle', what: 'The farms round So Habor have been deserted, and the grain in its warehouses is crawling with weevils.', basis: 'book', src: book('CoT', 26, 27) },
  ] },

  // ---------- The Two Rivers
  'fang-winespring': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('EotW', 7), is: 'as-drawn', what: 'Someone has scrawled the Dragon’s Fang on the door of the Winespring Inn.', basis: 'book', src: book('EotW', 7) },
    { from: at('EotW', 14), is: 'gone', basis: 'guess', why: 'No book says when it was cleaned off. No innkeeper would leave it there for long.', src: [] },
  ] },
  'emonds-field-houses': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', what: 'It is the morning after Winternight, and about half the houses of Emond’s Field lie in ashes.', basis: 'book', why: 'Which houses is a guess.', src: book('EotW', 7, 9) },
    { from: at('TGH', 1), is: 'as-drawn', what: 'The houses that burned in Emond’s Field have been built again.', basis: 'guess', why: 'No book says when they were built.', src: [] }, // they stand in TSR 29
  ] },
  'bel-tine': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', basis: 'book', src: book('EotW', 8) },
    { from: at('TGH', 1), is: 'gone', basis: 'inferred', why: 'The festival is long over.', src: book('EotW', 53) },
  ] },
  'peddlers-wagon': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('EotW', 3), is: 'as-drawn', what: 'The first peddler of the year has come over the Wagon Bridge with a wagon full of pots, pins and news. He pulls up in front of the inn, and the whole village comes running.', basis: 'book', src: book('EotW', 2, 3) },
    { from: at('EotW', 7), is: 'gone', basis: 'book', src: book('EotW', 8) },
  ] },
  'peddlers-wagon-burnt': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('EotW', 7), is: 'as-drawn', basis: 'book', src: book('EotW', 8) },
    { from: at('TGH', 1), is: 'gone', basis: 'inferred', why: 'The village has cleared up after the fire.', src: book('EotW', 53) },
  ] },
  'luhhans-forge': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', what: 'Master Luhhan has lost his forge to the fire, and his house as well.', basis: 'book', src: book('EotW', 7, 8) },
    { from: at('TGH', 1), is: 'as-drawn', basis: 'guess', why: 'No book says when it was built again.', src: [] }, // it stands in TSR 29
    { from: at('TSR', 45), is: 'burnt', what: 'Master Luhhan’s forge has burned a second time. This time it was Whitecloaks.', basis: 'book', src: book('TSR', 45) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'inferred', why: 'He is at work with two partners by then.', src: book('LoC', 'prologue') },
  ] },
  'fang-two-rivers': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('TSR', 29), is: 'as-drawn', what: 'The Dragon’s Fang has been scrawled on a few doors in the Two Rivers.', basis: 'book', why: 'Which doors is a guess.', src: book('TSR', 29, 33) },
    { from: at('TSR', 45), is: 'gone', basis: 'guess', why: 'The village forbids it when it takes in the Whitecloaks.', src: book('TSR', 45) },
  ] },
  'emonds-field-town': { place: 'emonds-field', turns: [
    { from: at('TSR', 42), is: 'staked', what: 'Sharpened stakes ring Emond’s Field, with six catapults behind them. The forest has been cut back a long bowshot, and a red wolf’s head flies over the Green.', basis: 'book', why: 'Where each catapult stands is a guess.', src: book('TSR', 42, 44, 45) },
    { from: at('TFoH', 49), is: 'growing', what: 'Emond’s Field has more houses than before, and the frames of others are going up. On the Green stands a tall stone carved all over with names.', basis: 'book', why: 'No book says when the stakes came out. The great house going up just outside is taken for Perrin’s.', src: book('TFoH', 49) },
    { from: at('WH', 26), is: 'town', what: 'Emond’s Field is a town now. A third of its houses are stone, tiles outnumber thatch, and a wall with towers is going up around it.', basis: 'book', why: 'Where the streets and the wall run is a guess.', src: book('WH', 26) },
    { from: at('ToM', 18), is: 'walled', what: 'The stone wall round Emond’s Field is finished.', basis: 'inferred', why: 'Perrin sees the town with its wall in the wolf dream, and nothing about it seems unfinished.', src: book('ToM', 18) },
  ] },
  'al-thor-farm': { place: 'al-thor-farm', turns: [
    { from: at('TSR', 29), is: 'burnt', what: 'The al’Thor farm has burned. A chimney is still standing, and so is the stone sheep pen.', basis: 'book', src: book('TSR', 29) },
  ] },
  'aybara-farm': { place: 'aybara-farm', turns: [
    { from: at('TSR', 29), is: 'burnt', what: 'The Aybara farm has burned, and nobody who lived there is left. Men from Emond’s Field have buried all fourteen on the low hill, among the apple trees.', basis: 'book', src: book('TSR', 29, 40) },
  ] },
  'aybara-graves-new': { place: 'aybara-farm', first: 'gone', turns: [{ from: at('TSR', 29), is: 'as-drawn', basis: 'book', src: book('TSR', 29, 40) }] },
  'al-seen-kin': { place: 'al-seen-farm', first: 'gone', turns: [
    { from: at('TSR', 32), is: 'as-drawn', what: 'Kin and neighbours have moved in with Jac al’Seen, away from the woods, and their carts fill his yard. Boys with bows keep watch from the thatch.', basis: 'book', src: book('TSR', 32) },
    { from: at('TSR', 33), is: 'gone', basis: 'book', src: book('TSR', 33) },
  ] },
  'al-seen-farm': { place: 'al-seen-farm', turns: [
    { from: at('TSR', 33), is: 'empty', what: 'Jac al’Seen has hitched up every wagon and gone off to the village with his whole household. The flock and the cattle went along.', basis: 'book', src: book('TSR', 33) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'guess', why: 'No book says when he went home.', src: [] },
  ] },
  'whitecloak-camp-watch-hill': { place: 'watch-hill', first: 'gone', turns: [
    { from: at('TSR', 29), is: 'as-drawn', what: 'The Children of the Light have come to the Two Rivers. Their white tents lie below Watch Hill in long straight rows, enough of them for a second village.', basis: 'book', src: book('TSR', 29, 31, 33) },
    { from: at('TSR', 45), is: 'gone', what: 'The Whitecloaks’ camp below Watch Hill is empty.', basis: 'inferred', why: 'They ride down to Emond’s Field and are still there when the fighting ends. Nobody sees a camp when Watch Hill is next described.', src: book('TSR', 45, 53, 56) },
  ] },
  'watch-hill-ringed': { place: 'watch-hill', first: 'gone', turns: [
    { from: at('TSR', 53), is: 'as-drawn', what: 'Watch Hill has shut itself in behind a ring of wagons and carts. On a tall pole before the White Boar flies the Red Eagle of old Manetheren.', basis: 'book', src: book('TSR', 53) },
    { from: at('LoC', 0), is: 'gone', basis: 'guess', why: 'The Trollocs are beaten by then, and the road is open.', src: book('LoC', 'prologue') },
  ] },
  'deven-ride-ringed': { place: 'deven-ride', first: 'gone', turns: [
    { from: at('TSR', 53), is: 'as-drawn', what: 'Wagons and carts block every way into Deven Ride. Trollocs are camped round about, and the village waits for them.', basis: 'book', src: book('TSR', 53) },
    { from: at('LoC', 0), is: 'gone', basis: 'guess', why: 'The Trollocs are beaten by then, and the road is open.', src: book('LoC', 'prologue') },
  ] },
  'thanes-mill': { place: 'emonds-field', turns: [
    { from: at('TSR', 56), is: 'burnt', what: 'Master Thane’s mill has burned in the fight for the Two Rivers.', basis: 'book', src: book('TSR', 56) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'guess', why: 'A village that grows this fast needs its mill.', src: [] },
  ] },

  // ---------- Andor
  'fang-baerlon': { place: 'baerlon', first: 'gone', turns: [
    { from: at('EotW', 13), is: 'as-drawn', what: 'In Baerlon the Dragon’s Fang has turned up on some of the doors.', basis: 'book', why: 'Which doors, and how many, is a guess.', src: book('EotW', 13) },
    { from: at('TGH', 1), is: 'gone', basis: 'guess', why: 'No book says when the marks were cleaned off.', src: [] },
  ] },
  'stag-and-lion': { place: 'baerlon', turns: [
    { from: at('EotW', 17), is: 'burnt', what: 'The Stag and Lion in Baerlon burns down in the night.', basis: 'book', src: book('EotW', 17) },
    { from: at('TGH', 24), is: 'as-drawn', what: 'The Stag and Lion is being built again.', basis: 'book', why: 'The book says that it will be twice as large. Here it still has its old size.', src: book('TGH', 24) },
  ] },
  'fang-caemlyn': { place: 'caemlyn', first: 'gone', turns: [
    { from: at('EotW', 39), is: 'as-drawn', what: 'Every night the Dragon’s Fang is scrawled on more doors in Caemlyn.', basis: 'book', why: 'Which doors, and how many, is a guess.', src: book('EotW', 35, 39, 40) },
    { from: at('TGH', 1), is: 'gone', what: 'The marks on the doors of Caemlyn have been cleaned off.', basis: 'guess', why: 'No book says when.', src: [] },
  ] },
  'black-tower': { place: 'black-tower', first: 'gone', turns: [
    { from: at('LoC', 3), is: 'farm', what: 'On a farm in the woods south of Caemlyn, men gather to learn to channel.', basis: 'book', src: book('LoC', 3, 11) },
    { from: at('LoC', 42), is: 'named', what: 'The farm has been given a new name. It is the Black Tower.', basis: 'book', src: book('LoC', 42) },
    { from: at('WH', 0), is: 'village', what: 'The Black Tower has grown into a village. It has barracks and a palace, and somebody has begun on a wall.', basis: 'book', why: 'How it lies within the wall is a guess.', src: book('WH', 'prologue') },
    { from: at('KoD', 'epilogue'), is: 'gated', what: 'The Black Tower has a great black gate, though there are no doors in it yet.', basis: 'book', why: 'How high the wall is by now is a guess.', src: book('KoD', 'epilogue') },
    { from: at('ToM', 46), is: 'founded', what: 'The foundations of the Black Tower itself are being laid.', basis: 'book', src: book('ToM', 46) },
    { from: at('AMoL', 3), is: 'walled', what: 'The black wall runs all the way round the Black Tower.', basis: 'book', why: 'The date is a guess. Later in the book the wall is finished.', src: book('AMoL', 3, 21) },
  ] },

  // ---------- Houses, posts and villages by themselves
  'borderpost-wildrose': { place: 'blight-border-towers', first: 'gone', turns: [
    { from: at('EotW', 53), is: 'as-drawn', what: 'A wild rose is climbing the post on the border with Malkier, where there was bare stone.', basis: 'book', why: 'How far up it has grown is a guess.', src: book('EotW', 53) },
  ] },
  'star-juggler-village': { place: 'star-juggler-village', turns: [
    { from: at('TGH', 41), is: 'emptied', what: 'On Toman Head stands a village without a soul in it. The three largest houses on its square are heaps of black rubble.', basis: 'book', why: 'It happened earlier, and nobody saw it. The map shows it when the story comes through.', src: book('TGH', 41) },
  ] },
  'tellaens-door': { place: 'tellaens-manor', turns: [
    { from: at('TGS', 11), is: 'gone', what: 'A fire has taken the front door of Lord Tellaen’s log house and a good piece of the wall with it.', basis: 'book', src: book('TGS', 11) },
  ] },

  'shadar-logoth': { place: 'shadar-logoth', turns: [
    { from: at('WH', 35), is: 'gone', what: 'Shadar Logoth is gone, the whole of it. Where the city was, the forest opens on a hole perfectly round, and so wide that its far side is a slope in the distance.', basis: 'book', why: 'How its sides and its bottom look is a guess.', src: book('WH', 35) },
    { from: at('CoT', 19), is: 'gone', what: 'People have gone to look at the hole that was Shadar Logoth. It is about three miles across and perhaps half as deep, though there is water and ice at the bottom and nobody could be certain. Here and there its sides have fallen in.', basis: 'book', why: 'Where they have fallen, and how much of the water is frozen, are guesses.', src: book('CoT', 19) },
  ] },
  'shadar-logoth-waygate': { place: 'shadar-logoth-waygate', turns: [
    { from: at('WH', 35), is: 'gone', basis: 'inferred', why: 'It stood in the city.', src: book('WH', 35) },
  ] },

  // ---------- Towns that burn, empty or fill again. What each state does to a town is in towns.ts.
  whitebridge: { place: 'whitebridge', turns: [
    { from: at('EotW', 28), is: 'scarred', what: 'The houses round the square in Whitebridge have burned, and nobody there will say how.', basis: 'book', src: book('EotW', 28) },
    { from: at('TGH', 1), is: 'as-drawn', basis: 'guess', why: 'No book says when they were built again.', src: [] },
  ] },
  taien: { place: 'taien', turns: [
    { from: at('TFoH', 20), is: 'burnt', what: 'The Shaido have been through Taien. Nothing is left but sooty walls and fallen roofs.', basis: 'book', src: book('TFoH', 20, 21) },
  ] },
  selean: { place: 'selean', turns: [
    { from: at('TFoH', 23), is: 'burnt', what: 'Selean has been destroyed by the Shaido, and so have the farms on its hills.', basis: 'book', why: 'That its houses burned as those of Taien did is inferred.', src: book('TFoH', 23, 43) },
  ] },
  'farms-shaido': { place: 'selean', first: 'gone', turns: [
    { from: at('TFoH', 24), is: 'burnt', what: 'The Shaido are moving west from Selean and laying the country waste as they go. Farms and villages stand burned out on both sides of their way to Cairhien.', basis: 'book', why: 'Which farms were spared, and how far to each side the Shaido ranged, is a guess.', src: book('TFoH', 24, 43) },
  ] },
  eianrod: { place: 'eianrod', turns: [
    { from: at('TFoH', 31), is: 'shells', what: 'Nobody lives in Eianrod any more. The Houses fought over the town until most of its fine marble buildings were burned out.', basis: 'book', why: 'It was empty before anyone in the novels came to see it. The map waits until it is told.', src: book('TFoH', 31) },
  ] },
  samara: { place: 'samara', turns: [
    { from: at('TFoH', 48), is: 'burning', what: 'There are riots in Samara, and smoke is rising from six fires inside the walls.', basis: 'book', why: 'How much of the town burned is a guess.', src: book('TFoH', 48) },
    { from: at('LoC', 0), is: 'scarred', basis: 'inferred', why: 'The fires are long out by then.', src: book('TFoH', 48) },
  ] },
  salidar: { place: 'salidar', turns: [
    { from: at('TFoH', 27), is: 'mending', what: 'Salidar stood empty for years, and the forest had grown through it. Now Aes Sedai who have fled the Tower are clearing it, laying new thatch and cleaning out its wells.', basis: 'book', src: book('TFoH', 26, 27, 49) },
    { from: at('LoC', 0), is: 'lived', what: 'Fresh thatch covers all of Salidar, and its dirt streets are full from morning to night.', basis: 'book', src: book('LoC', 'prologue', 8) },
    { from: at('LoC', 52), is: 'emptied', what: 'The Aes Sedai and their army have marched away from Salidar.', basis: 'book', why: 'That nobody stayed behind is a guess.', src: book('LoC', 52) },
  ] },
  'salidar-mending': { place: 'salidar', first: 'gone', turns: [
    { from: at('TFoH', 27), is: 'as-drawn', basis: 'book', src: book('TFoH', 26) },
    { from: at('LoC', 0), is: 'gone', basis: 'book', src: book('LoC', 'prologue') },
  ] },
  'salidar-folk': { place: 'salidar', first: 'gone', turns: [
    { from: at('TFoH', 27), is: 'as-drawn', basis: 'book', src: book('TFoH', 26) },
    { from: at('LoC', 52), is: 'gone', basis: 'book', src: book('LoC', 52) },
  ] },
  'kins-farm': { place: 'kins-farm', turns: [
    { from: at('TPoD', 6), is: 'burnt', what: 'The Kin got away in time. Where their farm stood there is burning rubble, and bare foundations.', basis: 'book', src: book('TPoD', 6) },
  ] },
  malden: { place: 'malden', turns: [
    { from: at('CoT', 9), is: 'taken', what: 'The Shaido have taken Malden. Fire got loose while they were looting it, and the southern end of the town is a ruin.', basis: 'book', why: 'The people were driven out or made captives, so the streets are drawn empty.', src: book('CoT', 9) },
  ] },
  maradon: { place: 'maradon', turns: [
    { from: at('ToM', 24), is: 'emptied', what: 'Most of the people have left Maradon, and its walls are manned against the Trollocs.', basis: 'book', src: book('ToM', 24) },
    { from: at('ToM', 28), is: 'breached', what: 'A great piece of Maradon’s northern wall is gone, and the Trollocs are coming in over the stones.', basis: 'book', why: 'How wide the gap is, and how near to the gate, is a guess.', src: book('ToM', 28) },
    { from: at('ToM', 32), is: 'burning', what: 'Maradon is burning. The Trollocs got in, and the defenders set fire to the palace with hundreds of them inside.', basis: 'book', why: 'How much of the city is lost is a guess.', src: book('ToM', 32) },
    { from: at('AMoL', 0), is: 'ruined', basis: 'inferred', why: 'The fires were being put out already.', src: book('ToM', 32) },
  ] },
  'cordamora-palace': { place: 'maradon', turns: [
    { from: at('ToM', 32), is: 'burnt', basis: 'book', src: book('ToM', 32) },
  ] },
  'heeth-tower': { place: 'heeth-tower', turns: [
    { from: at('ToM', 'epilogue'), is: 'burning', what: 'The towers on the border of Kandor have fallen. Smoke is rising from Heeth Tower.', basis: 'book', src: book('ToM', 'epilogue') },
    { from: at('AMoL', 9), is: 'burnt', basis: 'guess', why: 'No book says when the fire went out.', src: [] },
  ] },
  caemlyn: { place: 'caemlyn', turns: [
    { from: at('ToM', 'epilogue'), is: 'burning', what: 'Trollocs have come out of the Waygate in the middle of Caemlyn. From miles away one can see the city burn.', basis: 'book', src: book('ToM', 'epilogue') },
    { from: at('AMoL', 1), is: 'lost', what: 'Caemlyn is lost. Much of the city has burned, and those who could get away are on the roads.', basis: 'book', why: 'Not all of it burned. Which part did is a guess.', src: book('AMoL', 1, 2, 5) },
    { from: at('AMoL', 14), is: 'ruined', basis: 'guess', why: 'No book says when the last fires went out.', src: [] },
  ] },
  chachin: { place: 'chachin', turns: [
    { from: at('AMoL', 9), is: 'rubble', what: 'Kandor is burning, and there is little left of Chachin but rubble.', basis: 'book', why: 'The palace still stands here, because no book says what became of it.', src: book('AMoL', 9) },
  ] },
  'fal-dara': { place: 'fal-dara', turns: [
    { from: at('AMoL', 13), is: 'burning', what: 'The people of Fal Dara have been sent south, and its own soldiers have set the city on fire, so that the Trollocs will find nothing to eat.', basis: 'book', src: book('AMoL', 13, 16) },
    { from: at('AMoL', 24), is: 'burnt', basis: 'guess', why: 'No book says when the fires went out.', src: [] },
  ] },
  'natrins-barrow': { place: 'natrins-barrow', turns: [
    { from: at('TGS', 37), is: 'gone', what: 'Natrin’s Barrow is gone. Balefire has burned the whole palace out of the Pattern, with everybody in it, and left the bare top of the ridge.', basis: 'book', why: 'That the ridge itself is unharmed is inferred: only the palace is said to have gone.', src: book('TGS', 37) },
  ] },
  'farms-shienar': { place: 'fal-dara', first: 'gone', turns: [
    { from: at('AMoL', 13), is: 'burnt', what: 'The farmland of Shienar is being burned before the Trollocs reach it, and its people are on the road to Tar Valon.', basis: 'book', why: 'We burn it between Fal Dara and Fal Moran, the way the Trollocs come. How much was left standing is a guess.', src: book('AMoL', 13) },
  ] },
  'fal-moran': { place: 'fal-moran', turns: [
    { from: at('AMoL', 13), is: 'burning', what: 'Fal Moran has been burned by its own side. The smoke can be seen from far down the Mora.', basis: 'book', src: book('AMoL', 13, 16) },
    { from: at('AMoL', 24), is: 'burnt', basis: 'guess', why: 'No book says when the fires went out.', src: [] },
  ] },
  'ankor-dail': { place: 'ankor-dail', turns: [
    { from: at('AMoL', 13), is: 'burning', basis: 'inferred', why: 'The book tells of the order to burn it.', src: book('AMoL', 13) },
    { from: at('AMoL', 24), is: 'burnt', basis: 'guess', why: 'No book says when the fires went out.', src: [] },
  ] },
  medo: { place: 'medo', turns: [
    { from: at('AMoL', 13), is: 'burning', basis: 'inferred', why: 'The book tells of the order to burn it.', src: book('AMoL', 13) },
    { from: at('AMoL', 24), is: 'burnt', basis: 'guess', why: 'No book says when the fires went out.', src: [] },
  ] },

  // ---------- Camps of the Tuatha'an, which never stay for long
  'raens-camp': { place: 'raens-camp', first: 'gone', turns: [
    { from: at('EotW', 25), is: 'as-drawn', what: 'Raen’s band of the Tuatha’an has stopped among the trees, and there is room at the fire for travelers.', basis: 'book', why: 'The spot is a guess.', src: book('EotW', 25, 27) },
    { from: at('EotW', 28), is: 'gone', basis: 'inferred', why: 'They were going on south and east a little every day.', src: book('EotW', 27) },
  ] },
  'two-rivers-camp': { place: 'two-rivers-camp', first: 'gone', turns: [
    { from: at('TSR', 41), is: 'as-drawn', what: 'The Tuatha’an have drawn up their wagons round a few oaks in the Two Rivers. They nurse the wounded who come to them.', basis: 'book', why: 'The spot is a guess.', src: book('TSR', 41, 42) },
    { from: at('TSR', 45), is: 'gone', what: 'Trollocs have destroyed the camp of the Tuatha’an by night. Those who got away have found shelter in Emond’s Field.', basis: 'book', src: book('TSR', 45) },
  ] },
  'almizar-camps': { place: 'almizar-camps', first: 'gone', turns: [
    { from: at('KoD', 12), is: 'as-drawn', what: 'Five caravans of the Tuatha’an have met in the fields round Almizar, and when so many come together they celebrate for days.', basis: 'book', why: 'They were scattered round the town. That they stand together on this side of it is a guess.', src: book('KoD', 12) },
    { from: at('KoD', 20), is: 'gone', basis: 'guess', why: 'No book says when they went on.', src: [] },
  ] },
  'ebou-dar-camps': { place: 'ebou-dar-camps', first: 'gone', turns: [
    { from: at('TGS', 49), is: 'as-drawn', what: 'Great camps of the Tuatha’an have settled outside Ebou Dar. They take in travelers who come after the gates have closed.', basis: 'book', why: 'How many caravans, and on which side of the city, is a guess.', src: book('TGS', 49) },
  ] },

  // ---------- Ebou Dar: a festival, and how the Seanchan take the city and settle in
  'swovan-night': { place: 'ebou-dar', first: 'gone', turns: [
    { from: at('ACoS', 21), is: 'as-drawn', what: 'It is Swovan Night in Ebou Dar. People with sprigs of evergreen in their hair dance in the streets to flutes, drums and horns, and fireworks go up north of the city.', basis: 'book', why: 'In which squares they dance is a guess.', src: book('ACoS', 21) },
    { from: at('ACoS', 22), is: 'gone', basis: 'book', why: 'It lasts one night.', src: book('ACoS', 21) },
  ] },
  'ebou-dar': { place: 'ebou-dar', turns: [
    { from: at('ACoS', 39), is: 'struck', what: 'Ships with ribbed sails have come in from the sea, and the Seanchan are taking Ebou Dar. Vessels burn all over the bay, smoke goes up in a dozen places in the city, and winged beasts circle above it.', basis: 'book', why: 'Where the fires are is a guess.', src: book('ACoS', 39) },
    { from: at('TPoD', 7), is: 'as-drawn', what: 'Ebou Dar belongs to the Seanchan. Soldiers and sul’dam walk its streets.', basis: 'inferred', why: 'We only hear that they have it. When the last fires went out is a guess.', src: book('TPoD', 6, 10) },
  ] },
  'ebou-dar-held': { place: 'ebou-dar', first: 'gone', turns: [
    { from: at('ACoS', 39), is: 'battle', basis: 'book', src: book('ACoS', 39) },
    { from: at('TPoD', 7), is: 'as-drawn', basis: 'inferred', src: book('TPoD', 6, 10) },
    { from: at('WH', 16), is: 'return', what: 'So many Seanchan have landed at Ebou Dar that one can hardly move in the streets. Most of them are farmers and craftsfolk, with their families, their animals and their tools.', basis: 'book', src: book('WH', 16, 18) },
    { from: at('CoT', 1), is: 'settled', what: 'The Seanchan settlers are leaving Ebou Dar in long trains of wagons, to farm the country round it. Out in the harbour their great ships still lie at anchor by the hundred.', basis: 'book', src: book('CoT', 1) },
  ] },
  'ebou-dar-races': { place: 'ebou-dar', turns: [
    { from: at('ACoS', 39), is: 'gone', basis: 'guess', why: 'Nobody goes to the races on the day a city falls. When they stopped for the winter is not told.', src: [] },
    { from: at('CoT', 1), is: 'gone', what: 'Nobody sits in the stands of Ebou Dar’s race courses, and the awnings have been put away for the winter.', basis: 'book', why: 'We only see one course. That the others are closed too is a guess.', src: book('CoT', 1) },
    { from: at('KoD', 10), is: 'as-drawn', basis: 'guess', why: 'By then it is spring in Altara.', src: [] },
  ] },
  'ebou-dar-free': { place: 'ebou-dar', harbour: true, turns: [{ from: at('ACoS', 39), is: 'gone', basis: 'book', src: book('ACoS', 39) }] },
  'ebou-dar-landing': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [{ from: at('ACoS', 39), is: 'as-drawn', basis: 'book', src: book('ACoS', 39) }, { from: at('TPoD', 7), is: 'gone', basis: 'inferred', why: 'The fighting is over by then.', src: book('TPoD', 6, 10) }] },
  'ebou-dar-fleet': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [{ from: at('TPoD', 7), is: 'as-drawn', basis: 'inferred', why: 'These are the ships that took the city, and those they captured.', src: book('ACoS', 39) }, { from: at('WH', 16), is: 'gone', basis: 'book', src: book('WH', 16) }] },
  'ebou-dar-return': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [
    { from: at('WH', 16), is: 'as-drawn', what: 'The harbour of Ebou Dar is so full that it looks as if one could walk over to the Rahad from deck to deck. Every day more ships come in from over the ocean.', basis: 'book', src: book('WH', 16, 18) },
    { from: at('WH', 31), is: 'gone', basis: 'book', src: book('WH', 31) },
  ] },
  'ebou-dar-breakout': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [
    { from: at('WH', 31), is: 'as-drawn', what: 'The Sea Folk held at Ebou Dar are trying to take back their ships by night and fight their way out to sea. The harbour is on fire.', basis: 'inferred', why: 'We hear what they mean to do, and only later how it went. How many ships burn is a guess.', src: book('WH', 31) },
    { from: at('WH', 32), is: 'gone', basis: 'inferred', why: 'It was over in one night.', src: book('WH', 31) },
  ] },
  'ebou-dar-after': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [{ from: at('WH', 32), is: 'as-drawn', basis: 'inferred', why: 'These are the ships that were left.', src: book('WH', 31) }] },
  'ebou-dar-wrecks': { place: 'ebou-dar', harbour: true, first: 'gone', turns: [
    { from: at('WH', 32), is: 'as-drawn', basis: 'inferred', why: 'They burned the night before.', src: book('WH', 31) },
    { from: at('CoT', 1), is: 'as-drawn', what: 'Burned ships lie on their sides in the shallows off Ebou Dar. Divers go down to others that sank.', basis: 'book', why: 'How many there are, and where, is a guess.', src: book('CoT', 1) },
    { from: at('KoD', 10), is: 'gone', basis: 'guess', why: 'They were being raised. No book says when that was done.', src: [] },
  ] },

  // ---------- Shayol Ghul and Thakan'dar
  'thakandar-forge': { place: 'thakandar', turns: [
    { from: at('AMoL', 23), is: 'fallen', what: 'The hearths of Thakan’dar have gone cold. The great forge has fallen in, and the pens beside it have been broken open.', basis: 'book', why: 'How it fell, and how much of its walls is left, is a guess.', src: book('AMoL', 23, 24) },
  ] },
  'thakandar-war': { place: 'thakandar', turns: [
    { from: at('AMoL', 24), is: 'held', what: 'Seven walls of thorn lie one behind the other across the pass into Thakan’dar. Aiel and Tairens have pitched their tents under the mountain, and the fog is thinning.', basis: 'book', why: 'Where each wall and each tent stands is a guess.', src: book('AMoL', 24, 30, 33) },
    { from: at('AMoL', 31), is: 'pressed', what: 'The walls of thorn have been broken through. The defenders hold the mouth of the pass from behind banks of earth, with bonfires burning all along them.', basis: 'book', src: book('AMoL', 31) },
    { from: at('AMoL', 37), is: 'overrun', what: 'The pass is lost. The wind has torn the fog out of the valley, and under it the camp lies trampled.', basis: 'book', why: 'When each of the steamwagons broke down is inferred. The last of them lies near the foot of the path.', src: book('AMoL', 37, 44) },
    { from: at('AMoL', 42), is: 'sprouting', what: 'Small green plants have come up in patches all over Thakan’dar, out of ground that was bare rock and dust.', basis: 'book', src: book('AMoL', 42, 46) },
    { from: at('AMoL', 'epilogue'), is: 'bloom', what: 'Thakan’dar is in flower. Grass is growing up round the weapons that lie where they fell, and the healers have a great tent at the foot of the mountain.', basis: 'book', why: 'Which flowers they are, and how far up the slopes they grow, is a guess.', src: book('AMoL', 'epilogue') },
  ] },
  'pit-of-doom': { place: 'shayol-ghul', turns: [
    { from: at('AMoL', 25), is: 'nothing', what: 'The lake of fire under Shayol Ghul is gone, and so is its strange sky. The tunnel ends at a darkness that pulls the very air into itself.', basis: 'book', why: 'How that looks is hard to draw. The threads in it are ours.', src: book('AMoL', 25, 34, 49) },
    { from: at('AMoL', 'epilogue'), is: 'sealed', what: 'The cave in the side of Shayol Ghul has closed. Its stone teeth have bitten together.', basis: 'book', src: book('AMoL', 'epilogue') },
  ] },
  'shayol-sky': { place: 'shayol-ghul', turns: [
    { from: at('AMoL', 40), is: 'contested', what: 'White clouds have come up against the black over Shayol Ghul, and the two are turning round each other.', basis: 'book', why: 'How far they reach is a guess.', src: book('AMoL', 40, 45) },
    { from: at('AMoL', 48), is: 'beam', what: 'A shaft of light stands on the top of Shayol Ghul and goes straight up into the sky. The tip of the mountain is melting, and every cloud is gone.', basis: 'book', src: book('AMoL', 48) },
    { from: at('AMoL', 'epilogue'), is: 'clear', what: 'The sky over Shayol Ghul is clear.', basis: 'book', src: book('AMoL', 'epilogue') },
  ] },

  // ---------- The White Tower
  'student-quarters': { place: 'tar-valon', turns: [
    { from: at('TSR', 47), is: 'burnt', place: 'white-tower', what: 'Smoke is rising over the grounds of the White Tower. It comes from near the quarters of the young men who trained there with the Warders.', basis: 'book', why: 'That the building itself burned down is a guess.', src: book('TSR', 47) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'guess', why: 'No book says whether it was built again.', src: [] },
  ] },
  'warders-yard': { place: 'tar-valon', turns: [
    { from: at('ACoS', 0), is: 'dug-up', place: 'white-tower', what: 'The Warders have lost their practice yard. Where they used to train there are ditches now, and cranes, because the Amyrlin wants a palace of her own.', basis: 'book', why: 'That the Warders got a new yard somewhere else at the same time is inferred.', src: book('ACoS', 'prologue') },
  ] },
  'white-tower': { place: 'tar-valon', turns: [
    { from: at('TGS', 40), is: 'holed', place: 'white-tower', what: 'The Seanchan have struck the White Tower by night. Its sides are full of black holes, and a great part of the east wing has come down.', basis: 'book', why: 'The book shows it all by daylight a little later. Which floors were hit is a guess.', src: book('TGS', 40, 41, 45, 46) },
  ] },
  'tower-hall': { place: 'tar-valon', turns: [
    { from: at('TGS', 40), is: 'holed', basis: 'book', src: book('TGS', 46) }, // told of with the rest of the Tower
    { from: at('ToM', 3), is: 'glazed', place: 'white-tower', what: 'The hole in the far wall of the Hall of the Tower has become a rose window. Egwene wanted the raid remembered, so she had it glazed instead of closed.', basis: 'book', src: book('TGS', 'epilogue').concat(book('ToM', 3, 14)) },
  ] },

  // ---------- The Aiel Waste
  // The land itself follows this one: src/core/reshape/rhuidean.ts.
  rhuidean: { place: 'rhuidean', first: 'fog', turns: [
    { from: at('TSR', 58), is: 'lake', what: 'The fog over Rhuidean has blown away, and half its great buildings lie in heaps. A mountain that shut the valley in the north is gone. In the south, where the ground has sunk, a lake is rising out of the earth.', basis: 'book', why: 'Which buildings fell, and how the rift runs, is a guess.', src: book('TSR', 58) },
  ] },
  'rhuidean-folk': { place: 'rhuidean', first: 'gone', turns: [
    { from: at('TFoH', 2), is: 'as-drawn', what: 'People are living in Rhuidean. Aiel have planted beans, squash and zemai down the middle of its broad streets, where nobody ever got round to planting trees.', basis: 'book', why: 'Which streets is a guess.', src: book('TFoH', 2, 3) },
  ] },
  'kaderes-wagons': { place: 'rhuidean', first: 'gone', turns: [
    { from: at('TFoH', 2), is: 'as-drawn', basis: 'book', src: book('TFoH', 2) },
    { from: at('TFoH', 7), is: 'gone', basis: 'book', src: book('TFoH', 7) },
  ] },
  'rhuidean-fountains': { place: 'rhuidean', first: 'dry', turns: [
    { from: at('TFoH', 7), is: 'as-drawn', what: 'Water leaps in the fountains of Rhuidean, in the middle of the Waste.', basis: 'book', src: book('TFoH', 7) },
  ] },
  'alcair-dal-fair': { place: 'alcair-dal', first: 'gone', turns: [
    { from: at('TSR', 49), is: 'gathering', what: 'The Goshien and the Shaarad have come to Alcair Dal before all the others. They have a blood feud, and only the peace that every clan owes this place stands between them.', basis: 'book', src: book('TSR', 49) },
    { from: at('TSR', 57), is: 'as-drawn', what: 'Five camps look down on the fair in the hollow, yet hardly anybody is trading. Most of those who came are in the bowl, thousands of them, sitting on its slopes to hear the chiefs. Outside the gap the Taardad stand singing on both sides of the Shaido.', basis: 'book', src: book('TSR', 57) },
    { from: at('TSR', 58), is: 'broken', what: 'Rain has fallen on Alcair Dal and turned its floor to mud. The Shaido are gone, and so are many from the other clans. Some of those threw down their spears and ran.', basis: 'book', src: book('TSR', 57, 58) },
    { from: at('TFoH', 2), is: 'gone', basis: 'inferred', why: 'By then the clans are camped round Rhuidean.', src: book('TFoH', 2) },
  ] },
  avendesora: { place: 'rhuidean', turns: [
    { from: at('TSR', 58), is: 'burnt', what: 'Avendesora has burned. Its trunk is black, and there is not a leaf on its branches.', basis: 'book', src: book('TSR', 58) },
    { from: at('ToM', 48), is: 'as-drawn', what: 'Avendesora spreads its branches over the plaza as if it had never burned.', basis: 'book', why: 'The book shows it whole. When it healed is not told.', src: book('ToM', 48, 49) },
  ] },
  'access-keys': { place: 'rhuidean', turns: [{ from: at('ACoS', 33), is: 'gone', basis: 'book', src: book('ACoS', 33) }] },
  'rhuidean-plaza': { place: 'rhuidean', turns: [
    { from: at('TSR', 58), is: 'tumbled', basis: 'book', src: book('TSR', 58) },
    { from: at('ToM', 48), is: 'clean', what: 'The great plaza of Rhuidean has been swept clean. Families have cleared much of the rubble out of the streets round it too, though a large part of the city still shows its scars.', basis: 'book', src: book('ToM', 48) },
  ] },

  // ---------- The garden in the Blight. The land follows this one too: src/core/reshape/eye-of-the-world.ts.
  'green-mans-garden': { place: 'eye-of-the-world', turns: [
    { from: at('EotW', 51), is: 'oak', what: 'The Green Man is gone. Where he fell an oak spreads over half the clearing, as thick as if it had been growing for five centuries, and not far from it a blackened pit gapes in the grass.', basis: 'book', why: 'Where in the clearing each of them is, is a guess.', src: book('EotW', 50, 52) },
    { from: at('EotW', 52), is: 'shedding', what: 'The Green Man’s oak has begun to drop its leaves. They lie brown in the grass of the clearing, with petals from the flowers among them.', basis: 'book', src: book('EotW', 52) },
    { from: at('EotW', 53), is: 'fallen', what: 'With the Green Man dead his garden is dying. By morning the trees are all but bare, and their leaves lie almost knee-deep. Only the oak has kept half of its own, and the flowers round its foot are fresh, for Loial has sung to it.', basis: 'book', src: book('EotW', 53) },
    { from: at('TGH', 0), is: 'lost', what: 'The Blight has closed over the Green Man’s garden. His oak is still green, with a ring of grass and flowers at its foot.', basis: 'inferred', why: 'The travellers see the Blight where the garden was as soon as they are over the hill, and Loial has made the oak safe from it. No one in the books comes back to look.', src: book('EotW', 53) },
  ] },
  'eye-pool': { place: 'eye-of-the-world', turns: [
    { from: at('EotW', 52), is: 'empty', what: 'The pool under the Green Man’s hill is empty. A column of crystal is left in the middle, and steps lead to it.', basis: 'book', why: 'How deep the pool is, and which way the steps run, is a guess.', src: book('EotW', 52) },
  ] },

  // ---------- Elsewhere in the Westlands
  'dumais-wells': { place: 'dumais-wells', turns: [
    { from: at('LoC', 55), is: 'battle', what: 'Aes Sedai have drawn up their wagons round the copse at Dumai’s Wells, and the Shaido come at them from every side. Many of the wagons are burning, and outside their ring the ground has been torn open.', basis: 'book', why: 'How many wagons there are, and which of them burn, is a guess.', src: book('LoC', 55) },
    { from: at('ACoS', 1), is: 'graves', what: 'The fighting at Dumai’s Wells is over, and ravens cover the field. Those who won it have camped on a hill to the south, where the Banner of Light flies, and the graves of their own dead are on the slopes to either side. The Shaido lie where they fell.', basis: 'book', why: 'Where the hills lie follows the book. How each of them looks is a guess.', src: book('ACoS', 1, 2) },
    { from: at('ACoS', 3), is: 'left', what: 'Everyone has gone from Dumai’s Wells except the dead and the birds. About a thousand Aiel are buried standing in the slope to the west, so that they can see the sun rise.', basis: 'inferred', why: 'The book shows the graves, and how everyone went away. It doesn’t come back to the place, so what stayed behind is our reading.', src: book('ACoS', 2, 3) },
  ] },
  // ---------- Battles in the Borderlands. core/reshape/battlegrounds.ts makes the land, by the three subjects that end in -land.
  'tarwins-gap-land': { place: 'tarwins-gap', turns: [
    { from: at('EotW', 51), is: 'broken', basis: 'book', why: 'Ridges of earth run away to the north, and what fell from the mountains lies against both walls. How far it reaches is a guess, and so is that it still lies there in the later books.', src: book('EotW', 51, 53) },
    { from: at('AMoL', 7), is: 'heaped', basis: 'book', src: book('AMoL', 7) },
  ] },
  'tarwins-gap': { place: 'tarwins-gap', turns: [
    { from: at('EotW', 51), is: 'battle', what: 'The lances of Shienar are fighting the Trollocs in Tarwin’s Gap. A wall of fire has gone roaring up the pass from south to north, and behind it the ground rose and rolled like the sea.', basis: 'book', why: 'Who stood where along the pass is a guess. We show the banners and the loose horses, and leave out the two armies.', src: book('EotW', 51) },
    { from: at('EotW', 53), is: 'won', what: 'The battle in Tarwin’s Gap is won. In Fal Dara the soldiers talk of a miracle, and of mountains that fell on the Trollocs and buried them.', basis: 'book', why: 'Shienar’s own dead aren’t shown, and we don’t know where they were buried.', src: book('EotW', 53) },
    { from: at('TGH', 1), is: 'quiet', basis: 'inferred', why: 'The soldiers are home, and no book comes back here for a long time.', src: book('EotW', 53) },
    { from: at('ToM', 'epilogue'), is: 'riders', what: 'Lan has come home to Tarwin’s Gap, with everyone who joined him on the way. At the far end of the pass wait at least ten times as many Trollocs.', basis: 'book', why: 'The tents are a guess. The book tells of a camp behind his lines a little later.', src: book('ToM', 'epilogue') },
    { from: at('AMoL', 6), is: 'held', what: 'Lan and his riders have driven the Trollocs back into Tarwin’s Gap, and hold them where the pass is narrow. Their wounded are in a camp on the plain behind them.', basis: 'book', why: 'The size of the camp is a guess.', src: book('AMoL', 6) },
    { from: at('AMoL', 7), is: 'host', what: 'The armies of the Borderlands have come to help Lan at Tarwin’s Gap. Bonfires burn round their camp, and across the mouth of the pass Asha’man have heaped up the dead Trollocs like a row of low hills.', basis: 'book', why: 'Which nation camps where is a guess. The map draws the heaps as burnt earth.', src: book('AMoL', 7) },
    { from: at('AMoL', 9), is: 'pyres', what: 'The Borderlanders still hold the mouth of Tarwin’s Gap. Asha’man and an Aes Sedai are setting the dead Trollocs on fire, to slow those who come next.', basis: 'book', src: book('AMoL', 9) },
    { from: at('AMoL', 11), is: 'left', what: 'The Borderlanders have given up Tarwin’s Gap and are falling back through Shienar. The fields they leave behind are set on fire.', basis: 'book', src: book('AMoL', 11) },
  ] },
  'blood-springs-land': { place: 'blood-springs', turns: [{ from: at('AMoL', 28), is: 'scarred', basis: 'inferred', why: 'The book tells of lightning that Dreadlords called down on the lines. Where it struck is a guess.', src: book('AMoL', 25, 28) }] },
  'blood-springs': { place: 'blood-springs', turns: [
    { from: at('AMoL', 24), is: 'host', what: 'The Borderlanders have made a stand beside a river, which guards their western side, and there are archers on the hills.', basis: 'inferred', why: 'Agelmar plans to fight at Blood Springs in an earlier chapter. We take the next battle beside a river to be that one, and the river to be the Mora. Which hill each of them stands on is a guess.', src: book('AMoL', 18, 24) },
    { from: at('AMoL', 28), is: 'battle', what: 'The Borderlanders’ battle by the river is going badly, and lightning falls on their lines.', basis: 'book', why: 'That it is at Blood Springs is our reading.', src: book('AMoL', 25, 28) },
    { from: at('AMoL', 29), is: 'roofless', what: 'The Borderlanders are losing ground by the river. Of their command tent there is hardly more left than a roof on poles.', basis: 'book', why: 'That it is at Blood Springs is our reading.', src: book('AMoL', 29) },
    { from: at('AMoL', 32), is: 'left', what: 'The Borderlanders have lost their battle by the river, and nearly two in three of them are dead. Lan is alive.', basis: 'book', why: 'That it was at Blood Springs is our reading. The news reaches another camp, and the book doesn’t come back to this field.', src: book('AMoL', 29, 32) },
  ] },
  'kandor-ford-land': { place: 'kandor-ford', turns: [
    { from: at('AMoL', 13), is: 'scarred', basis: 'book', why: 'Aes Sedai tear up the plain below the hills. Where each blow fell is a guess.', src: book('AMoL', 13) },
    { from: at('AMoL', 20), is: 'burnt', basis: 'book', src: book('AMoL', 20) },
    { from: at('AMoL', 27), is: 'torn', basis: 'book', why: 'The fighting by the ford rips up both banks. Where each blow fell is a guess.', src: book('AMoL', 27, 29) },
  ] },
  'kandor-ford': { place: 'kandor-ford', turns: [
    { from: at('AMoL', 9), is: 'camped', what: 'Egwene’s army has come to the hills in the south-east of Kandor to meet the Trollocs. Its tents fill a valley on the Kandori side of the border river.', basis: 'book', why: 'Which valley it is, and how many tents, are guesses.', src: book('AMoL', 9) },
    { from: at('AMoL', 13), is: 'fought', what: 'A long line of Aes Sedai has broken the first attack on the hills of Kandor, and the plain in front of them is torn and black.', basis: 'book', src: book('AMoL', 13, 18) },
    { from: at('AMoL', 20), is: 'gateway', what: 'Behind Egwene’s camp in Kandor a gateway has opened that is almost as wide as the camp itself. An army of Sharans has come through it, and the tents are on fire.', basis: 'book', why: 'We show the gateway and not the army. How high it is, is a guess.', src: book('AMoL', 20) },
    { from: at('AMoL', 21), is: 'taken', what: 'Sharans hold what is left of the camp in the hills of Kandor, and many of its tents have burned.', basis: 'book', why: 'How many still stand is a guess.', src: book('AMoL', 20, 21, 22, 23) },
    { from: at('AMoL', 25), is: 'ford', what: 'What was left of Egwene’s army has drawn up by the ford into Arafel, with its back to the river. The Sharans are gathering on the plain, a mile or two to the west.', basis: 'book', why: 'The Sharans’ tents are ours.', src: book('AMoL', 25) },
    { from: at('AMoL', 27), is: 'burning', what: 'There is fighting on both banks of the ford into Arafel, and smoke over the camp on the Arafellin side. The Seanchan have come to help, and have a camp of their own a few miles to the north.', basis: 'book', why: 'Just where their camp is, and how large, is a guess.', src: book('AMoL', 27, 29, 31) },
    { from: at('AMoL', 33), is: 'left', what: 'Mat has taken the armies away from the ford into Arafel. He doesn’t like the ground.', basis: 'inferred', why: 'He gives the order in the chapter before. How the place looked afterwards is our reading.', src: book('AMoL', 32) },
  ] },
  // ---------- Perrin and those who follow him
  'mist-camp': { place: 'mist-camp', first: 'gone', turns: [
    { from: at('TDR', 1), is: 'as-drawn', what: 'High in the Mountains of Mist some twenty Shienarans have put up log huts in a hollow and are waiting for the passes to clear. Over their cook fires flies the banner of the Dragon.', basis: 'book', why: 'The book tells of a winter spent there, though not who cut which log.', src: book('TDR', 1, 2) },
    { from: at('TDR', 7), is: 'left', what: 'Nobody is left in the hollow in the Mountains of Mist. The banner has gone with its owner, and the huts have their doors open.', basis: 'inferred', why: 'The book follows those who rode away. It never looks back at the huts.', src: book('TDR', 6, 7) },
  ] },
  'bethal-camp': { place: 'bethal-camp', first: 'gone', turns: [
    { from: at('TPoD', 8), is: 'as-drawn', what: 'Perrin has come to Ghealdan with lancers from Mayene, a few hundred bowmen from home and some Aiel, and they have made three camps of it round one hill north of Bethal.', basis: 'book', src: book('TPoD', 7, 8) },
    { from: at('WH', 2), is: 'gone', what: 'The hill near Bethal is quiet again. Perrin’s people have gone on south.', basis: 'inferred', why: 'The day they left isn’t told. We hear of them next in Amadicia.', src: book('WH', 2) },
  ] },
  'abila-camp': { place: 'abila-camp', first: 'gone', turns: [
    { from: at('WH', 2), is: 'as-drawn', what: 'In the snow outside Abila there are four camps round a flat-topped hill, now that the lancers of Ghealdan ride with Perrin too.', basis: 'book', src: book('WH', 2, 5) },
    { from: at('WH', 7), is: 'gone', what: 'Perrin’s four camps near Abila are struck, and the carts have gone off southward on runners.', basis: 'book', src: book('WH', 6) },
  ] },
  'brytan-camp': { place: 'brytan-camp', first: 'gone', turns: [
    { from: at('CoT', 5), is: 'as-drawn', what: 'The last of Brytan’s people have fled, and Perrin’s army lies in their fields. Sharpened stakes go all the way round it, and the men sleep under pine boughs.', basis: 'book', src: book('CoT', 5) },
    { from: at('CoT', 25), is: 'settled', what: 'Nobody meant to stay at Brytan, yet the camp there is taking root. Shelters have turned into huts, tents have been found for a good many, and food is running short.', basis: 'book', src: book('CoT', 25, 27) },
    { from: at('TGS', 17), is: 'gone', what: 'The fields of Brytan lie empty inside their ring of stakes.', basis: 'inferred', why: 'Perrin is far to the north by now. We take everything away together, since the book doesn’t return there.', src: book('TGS', 17) },
  ] },
  'jehannah-road-camp': { place: 'jehannah-road-camp', first: 'gone', turns: [
    { from: at('TGS', 17), is: 'as-drawn', what: 'Perrin is taking thousands home who were prisoners in Malden. A week out from there they have pitched their tents by a stream near the Jehannah Road, each people a little apart from the next.', basis: 'book', why: 'One chapter shows the camp from a hillside and a later one puts it by the stream. We take both for the same camp.', src: book('TGS', 17, 21) },
    { from: at('TGS', 44), is: 'gone', basis: 'inferred', src: book('TGS', 44) },
  ] },
  'sword-arm-camp': { place: 'sword-arm-camp', first: 'gone', turns: [
    { from: at('TGS', 44), is: 'as-drawn', what: 'The great stone arm by the Jehannah Road has company. Perrin has camped at the foot of it, and his following has grown to the size of a city.', basis: 'book', why: 'This chapter only names the place. What the camp is like comes from the book after it.', src: book('TGS', 44) },
    { from: at('ToM', 40), is: 'gone', what: 'The grass beside the stone arm is trampled and bare. Perrin’s people have all gone through gateways.', basis: 'book', src: book('ToM', 40) },
  ] },
  'malden-camp': { place: 'malden-camp', first: 'gone', turns: [
    { from: at('CoT', 8), is: 'as-drawn', what: 'Perrin’s scouts have found the Shaido. There are so many tents round the town of Malden that they cover the valley, from a mile and more on one side of its walls to a mile and more on the other.', basis: 'book', src: book('CoT', 8) },
    { from: at('KoD', 0), is: 'mud', what: 'With the snow gone the lanes of the Shaido camp run with mud, and the looted wagons have their wheels back.', basis: 'inferred', why: 'The mud is in the book. That somebody put the wheels back on is ours.', src: book('KoD', 'prologue', 5) },
    { from: at('KoD', 29), is: 'battle', what: 'Fire is falling on the tents round Malden. Perrin has come down from the western ridge, and the Seanchan from the north and the south along with him.', basis: 'book', why: 'How many tents are lost is a guess.', src: book('KoD', 29, 30) },
    { from: at('TGS', 9), is: 'left', what: 'The Shaido have fled from Malden, and a hundred thousand of their captives are going home. Whatever tents were still good have been packed on wagons. The rest lies in the mud.', basis: 'book', src: book('TGS', 9) },
    { from: at('TGS', 17), is: 'spoiled', what: 'Nobody is left outside Malden. The ground is trodden bare for a mile round the walls and covered with rubbish.', basis: 'inferred', why: 'Perrin’s people are a week away by then, and the book never goes back to look.', src: book('TGS', 9, 17) },
  ] },
  // ---------- The sisters who left the White Tower
  'salidar-camp': { place: 'salidar-camp', first: 'gone', turns: [
    { from: at('LoC', 0), is: 'as-drawn', what: 'The woods near Salidar are full of soldiers. Forges have been set up in the open, and Gareth Bryne has recruiters out looking for more men.', basis: 'book', src: book('LoC', 'prologue', 7, 8, 15, 38, 39) },
    { from: at('LoC', 44), is: 'gone', what: 'The clearings near Salidar are empty. Gareth Bryne has marched his army off to the north.', basis: 'inferred', why: 'By then the sisters have to ride to catch up with it. Nobody in the book goes back to look at the camps.', src: book('LoC', 44, 48) },
  ] },
  'rebel-snow-camp': { place: 'rebel-snow-camp', first: 'gone', turns: [
    { from: at('TPoD', 15), is: 'as-drawn', what: 'Snow has caught the sisters in the north of Murandy. Their wagons go on runners, and the army round them sleeps under brush for want of tents.', basis: 'book', src: book('TPoD', 15, 16, 19) },
    { from: at('TPoD', 19), is: 'trial', what: 'In the one open space of the camp the great patched pavilion has been raised. The Hall is sitting in judgment tonight, and half the camp is trying to hear.', basis: 'book', why: 'When it was taken down again isn’t told. We leave it up until the camp is struck.', src: book('TPoD', 19) },
    { from: at('TPoD', 30), is: 'gone', what: 'The camp in the snow is struck. Its people have left Murandy through a great gateway.', basis: 'book', src: book('TPoD', 30) },
  ] },
  'rebel-lake': { place: 'rebel-lake', turns: [
    { from: at('TPoD', 15), is: 'ice', basis: 'inferred', src: book('TPoD', 15, 17) },
    { from: at('TPoD', 17), is: 'met', what: 'A blue canopy has gone up on a frozen lake in Murandy, with carpets laid on the ice. Lords and ladies of Andor and Murandy have ridden here to tell an Amyrlin to take her army elsewhere.', basis: 'book', src: book('TPoD', 17, 18) },
    { from: at('TPoD', 19), is: 'ice', basis: 'inferred', src: book('TPoD', 19) },
    { from: at('KoD', 0), is: 'as-drawn', basis: 'inferred', src: book('KoD', 'prologue', 1, 4) },
  ] },
  'rebel-siege-camp': { place: 'rebel-siege-camp', first: 'gone', turns: [
    { from: at('TPoD', 30), is: 'pitched', what: 'An army has come out of the air onto the plain below Dragonmount, in falling snow. The sisters who left the Tower pitch their tents there, and the siege of Tar Valon begins.', basis: 'inferred', why: 'The chapter ends as the first of them ride through. How the camp looks we learn from a later book, and we show it so from the first day.', src: book('TPoD', 30) },
    { from: at('TGS', 8), is: 'ringed', what: 'Soldiers’ tents now ring the sisters’ camp before Tar Valon in straight lines. Outside them live those who follow an army, and many of the trees round about have been cut down to stumps.', basis: 'book', why: 'The book doesn’t say when the army moved up round the sisters. It was elsewhere when we last saw the camp.', src: book('TGS', 8, 24) },
    { from: at('TGS', 47), is: 'gone', what: 'The pasture before Dragonmount is empty. The sisters have gone home to the White Tower, and the army has crossed the bridges into the city.', basis: 'inferred', why: 'The book sees most of the army cross. When the last tent came down isn’t told.', src: book('TGS', 45, 46) },
  ] },
  'show-sienda': { place: 'show-sienda', first: 'gone', turns: [
    { from: at('TFoH', 13), is: 'as-drawn', what: 'A traveling menagerie has stopped in a clearing by the road, a few miles west of Sienda. It has lions, a few bears, and three great gray beasts of a kind that nobody here has ever seen.', basis: 'book', src: book('TFoH', 13, 17) },
    { from: at('TFoH', 18), is: 'gone', what: 'Valan Luca has taken his menagerie off towards Ghealdan, and left a trampled clearing behind it near Sienda.', basis: 'inferred', why: 'It is the way that he means to go. Nobody in the book sees the wagons leave, or comes back to look at the clearing.', src: book('TFoH', 17) },
  ] },
  'show-samara': { place: 'show-samara', first: 'gone', turns: [
    { from: at('TFoH', 37), is: 'as-drawn', what: 'Three menageries have put up their canvas outside Samara, and the town streams out to see them. Valan Luca’s has the red sign, and an acrobat who stands so high on other men’s shoulders that he can look back over the fence.', basis: 'inferred', why: 'The book stands four of them on one another inside the fence. That the topmost can see over it is arithmetic.', src: book('TFoH', 37, 38) },
    { from: at('TFoH', 48), is: 'left', what: 'Samara is tearing itself apart. Valan Luca has harnessed his teams and gone within the hour, and the long canvas wall still hangs in the meadow with nothing behind it.', basis: 'inferred', why: 'He means to leave it behind. What became of the canvas, and of the other two menageries, isn’t told.', src: book('TFoH', 47) },
    { from: at('LoC', 0), is: 'gone', basis: 'guess', why: 'Good canvas doesn’t hang in a field for long.', src: book('TFoH', 47) },
  ] },
  'show-ebou-dar': { place: 'show-ebou-dar', first: 'gone', turns: [
    { from: at('WH', 15), is: 'as-drawn', what: 'Valan Luca’s show is wintering north of Ebou Dar. It has grown so much since Samara that it could pass for a village, and in spite of the weather its people are out practising, one of them by her heels from a slack rope.', basis: 'book', src: book('WH', 15) },
    { from: at('CoT', 4), is: 'gone', what: 'The show north of Ebou Dar has taken down its canvas and gone off up the road, with every wagon it owns in one long line.', basis: 'book', src: book('CoT', 3) },
  ] },
  'show-jurador': { place: 'show-jurador', first: 'gone', turns: [
    { from: at('CoT', 29), is: 'as-drawn', what: 'The salt town of Jurador has a show at its gates. The day has hardly begun, and already two dozen people wait between the ropes while a heavy man holds out a glass pitcher for their coins.', basis: 'book', src: book('CoT', 29) },
    { from: at('KoD', 8), is: 'gone', what: 'Jurador woke up to an empty field. The show had packed by torchlight and was on the road before the sun was up.', basis: 'book', src: book('KoD', 8) },
  ] },
  'show-runnien-crossing': { place: 'show-runnien-crossing', first: 'gone', turns: [
    { from: at('KoD', 8), is: 'as-drawn', what: 'Valan Luca has put up his canvas by the small river at Runnien Crossing. The Mayor and the innkeepers are shown round for nothing, and he smiles until they are out of sight.', basis: 'book', src: book('KoD', 8) },
    { from: at('KoD', 9), is: 'gone', what: 'The show has moved on from Runnien Crossing.', basis: 'book', src: book('KoD', 9) },
  ] },
  'show-maderin': { place: 'show-maderin', first: 'gone', turns: [
    { from: at('KoD', 11), is: 'as-drawn', what: 'Valan Luca’s canvas is going up in an idle pasture outside Maderin, and he is hurrying everybody along. They perform today and mean to be gone early in the morning.', basis: 'book', src: book('KoD', 11) },
    { from: at('KoD', 12), is: 'gone', basis: 'guess', why: 'We leave the show in this chapter and don’t see it on the road again.', src: book('KoD', 11) },
  ] },
  'sidon-inn': { place: 'sidon', turns: [
    { from: at('TDR', 33), is: 'burnt', what: 'All of Sidon has burned to the ground.', basis: 'book', src: book('TDR', 33) },
  ] },
  // ---------- The great statues, and other works of the One Power
  'tremonsien-light': { place: 'tremonsien-statue', first: 'gone', turns: [
    { from: at('TSR', 58), is: 'as-drawn', what: 'In the pit near Tremonsien the crystal ball blazes like a sun, and nobody there can say why.', basis: 'book', src: book('TSR', 58) },
    { from: at('TFoH', 0), is: 'gone', basis: 'book', src: book('TSR', 58) },
    { from: at('WH', 35), is: 'as-drawn', what: 'For hours the giant’s crystal ball near Tremonsien lights up the country brighter than a summer noon.', basis: 'book', src: book('WH', 35) },
    { from: at('CoT', 0), is: 'gone', basis: 'book', src: book('WH', 35) },
  ] },
  'tremalking-light': { place: 'tremalking', first: 'gone', turns: [
    { from: at('WH', 35), is: 'as-drawn', what: 'On Tremalking the ball in the great stone hand shines like the sun.', basis: 'book', src: book('WH', 35) },
    { from: at('CoT', 0), is: 'gone', basis: 'book', src: book('WH', 35) },
  ] },
  'tremalking-statue': { place: 'tremalking', turns: [
    { from: at('KoD', 22), is: 'gone', what: 'The Sea Folk bring word that the great hand on Tremalking has melted, and that its hill has become a deep hollow.', basis: 'book', why: 'It happened some weeks before. The map waits until it is told.', src: book('KoD', 22) },
  ] },
  'egwene-crystal': { place: 'field-of-merrilor', first: 'gone', turns: [
    { from: at('AMoL', 37), is: 'as-drawn', what: 'Egwene has died on the slopes of Merrilor. A column of crystal fifty feet high marks the place, and crystal covers the broken ground round it.', basis: 'book', src: book('AMoL', 37) },
  ] },
  'bowl-of-the-winds': { place: 'kins-farm', first: 'gone', turns: [
    { from: at('TPoD', 5), is: 'as-drawn', what: 'On the hilltop over the Kin’s farm a circle of women is using the Bowl of the Winds to mend the weather.', basis: 'book', src: book('TPoD', 5) },
    { from: at('TPoD', 6), is: 'gone', basis: 'book', src: book('TPoD', 6) },
  ] },
  'cairhien-granaries': { place: 'cairhien-city', turns: [
    { from: at('TGH', 34), is: 'burnt', what: 'Fires have broken out in Cairhien, and the granaries over the river are burning.', basis: 'book', why: 'The book tells of it here. What is left of them is from a later book.', src: book('TGH', 34) },
    { from: at('LoC', 54), is: 'mending', what: 'Scaffolds stand round the burned granaries of Cairhien. They are being built up again, though hardly anyone seems to be at work.', basis: 'book', why: 'Which of them come first is a guess.', src: book('LoC', 54) },
  ] },

  'amador-held': { place: 'amador', first: 'gone', turns: [
    { from: at('ACoS', 26), is: 'as-drawn', what: 'The Seanchan have taken Amador in a single night. Their beasts came down out of the dark onto the roofs of the Fortress of the Light, and whoever swears their oath may come and go as before.', basis: 'book', why: 'The hawk over the Fortress is told only in a later book.', src: book('ACoS', 26) },
  ] },
  'samara-crowd': { place: 'samara', first: 'gone', turns: [
    { from: at('TFoH', 33), is: 'as-drawn', what: 'The Prophet is in Samara. His followers have filled the town and spilled out into huts and shanties on every side of its wall, and for miles around they have left hardly a tree standing.', basis: 'book', why: 'No book says when the first of them came. How many huts there are, and where, is a guess.', src: book('TFoH', 33, 37) },
    { from: at('TFoH', 48), is: 'left', what: 'Nobody is to be seen among the shanties outside Samara.', basis: 'book', why: 'The huts stay on the map, since no book says what became of them.', src: book('TFoH', 48) },
  ] },

  // ---------- The Field of Merrilor, where the last book begins and nearly ends
  'merrilor-heights': { place: 'field-of-merrilor', turns: [
    { from: at('AMoL', 37), is: 'scarred', basis: 'book', why: 'The book tells of craters and torn earth on the western slope, and of a part of Dashar Knob’s top that was sheared off. Which pieces are gone is a guess.', src: book('AMoL', 37) },
    { from: at('AMoL', 48), is: 'fallen', what: 'Across the river from Merrilor, Polov Heights has caved in on itself. Where a whole plateau was there is a wide bed of broken ground, and those who died up there are buried under it.', basis: 'book', why: 'How deep it sank, and that some of its edge still holds, is a guess.', src: book('AMoL', 48) },
  ] },
  'mora-dammed': { place: 'field-of-merrilor', first: 'gone', weather: true, turns: [
    { from: at('AMoL', 37), is: 'dry', what: 'Somebody has dammed the Mora a few leagues above Merrilor. Little is left of it but mud, and the Trollocs can walk across.', basis: 'book', src: book('AMoL', 36, 37) },
    { from: at('AMoL', 43), is: 'gone', what: 'The dam upstream has burst, and the Mora comes down on Merrilor in one brown wave.', basis: 'book', src: book('AMoL', 43) },
  ] },
  'merrilor-camps': { place: 'field-of-merrilor', first: 'gone', turns: [
    { from: at('ToM', 53), is: 'gathering', what: 'Rand wants to meet Egwene on the Field of Merrilor, and Egwene has asked one ruler after another to be there and to bring an army. The White Tower’s soldiers hold the east side, behind a new palisade, and nobody has pitched a tent too close to an old enemy.', basis: 'book', why: 'The book places the Tower’s camp, the Dragonsworn, the Illianers and the Tairens. The others stand where we found room.', src: book('ToM', 27, 53, 56) },
    { from: at('ToM', 'epilogue'), is: 'arrived', what: 'Rand has come to Merrilor with the Borderlanders, and he sleeps in a new camp on the field.', basis: 'book', why: 'Where on the field he camps is a guess.', src: book('ToM', 56, 'epilogue') },
    { from: at('AMoL', 'prologue'), is: 'crowded', what: 'Tens of thousands of Aiel are camping on the open ground near the middle of the Field of Merrilor, in low tents.', basis: 'book', why: 'We draw far fewer tents than they would need.', src: book('AMoL', 'prologue') },
    { from: at('AMoL', 5), is: 'meeting', what: 'The Murandians have turned up at Merrilor after all, and the Tairens and the Illianers are camping close together. Rand has put up a huge pavilion on the ground he kept empty in the middle of the field. Where he walks, the brown grass turns green.', basis: 'book', why: 'The camps stand on the sides that the armies come from. How far out they are is a guess.', src: book('AMoL', 5) },
    { from: at('AMoL', 8), is: 'few', what: 'The armies have left Merrilor for the war. Rand still has his tents there, and wagons come and go with stores.', basis: 'inferred', why: 'The armies leave in this chapter and the next. Rand keeps returning to the field in the chapters after it, and later we hear that it has been used for supplies. His camp is in the north of the field by then, but just where is a guess.', src: book('AMoL', 8, 9, 16, 32) },
    { from: at('AMoL', 24), is: 'stores', basis: 'inferred', why: 'By now Rand has gone north.', src: book('AMoL', 23, 32) },
    { from: at('AMoL', 36), is: 'host', what: 'Every army that can still fight has come back to Merrilor. Farmers cut stakes for the palisade, and the Seanchan have pitched their tents below Dashar Knob. Mat has chosen this field, and he means to fight on it.', basis: 'book', why: 'Which camp is where, and the lines of stakes along the river, are guesses.', src: book('AMoL', 32, 36, 37) },
    { from: at('AMoL', 37), is: 'battle', what: 'The Last Battle has come to Merrilor. Fires burn on the slope of Polov Heights and along the bogs, and the house that Mat gave his orders from is in flames.', basis: 'book', why: 'The fight is told in one long chapter and the map has one date for it, so it shows things together that happened hours apart. The Seanchan have left their camp, and that the tents still stand is a guess. So is the fire at the palisade.', src: book('AMoL', 37) },
    { from: at('AMoL', 44), is: 'won', what: 'The fighting at Merrilor is over. People walk over the field looking for the living, and many of the carts that carried the dragons are broken.', basis: 'book', why: 'The gaps in the palisade are ours, and so are the empty tents below Dashar Knob.', src: book('AMoL', 41, 44, 48) },
    { from: at('AMoL', 'epilogue'), is: 'after', what: 'On the south side of Merrilor the Seanchan have made a new camp. Fireworks burst over it in the evening.', basis: 'book', why: 'The rows of graves are ours. In the book many of the dead are still unburied that evening, and we don’t draw them.', src: book('AMoL', 'epilogue') },
  ] },
  'merrilor-pavilion': { place: 'field-of-merrilor', first: 'gone', turns: [
    { from: at('AMoL', 5), is: 'as-drawn', basis: 'book', src: book('AMoL', 5) },
    { from: at('AMoL', 7), is: 'open', basis: 'book', src: book('AMoL', 7) },
    { from: at('AMoL', 8), is: 'gone', basis: 'guess', why: 'No book says when it was taken down.', src: [] },
  ] },
  'merrilor-grove': { place: 'field-of-merrilor', first: 'gone', turns: [
    { from: at('AMoL', 7), is: 'as-drawn', what: 'While the rulers argued in the pavilion, a dozen huge trees grew up round it, each of them hundreds of feet tall.', basis: 'book', why: 'How they stand round the pavilion is a guess.', src: book('AMoL', 7) },
  ] },

  // ---------- Falme: how it was held, the day that ended it, and a meeting there much later
  'falme-held': { place: 'falme', first: 'gone', turns: [
    { from: at('TGH', 29), is: 'as-drawn', what: 'Falme has been conquered from the sea. The Seanchan came over the ocean in more than two hundred great ships, and a golden hawk flies from the roof of the largest house, where the High Lord Turak lives. In the streets people bow when a soldier goes by.', basis: 'book', src: book('TGH', 29, 42) },
    { from: at('TGH', 48), is: 'gone', basis: 'book', src: book('TGH', 48) },
    { from: at('TGS', 31), is: 'again', what: 'Falme lies well inside the lands of the Seanchan again.', basis: 'book', why: 'No book tells of the day they came back. This is where we hear of it.', src: book('TGS', 31) },
  ] },
  'falme-day': { place: 'falme', first: 'gone', aloft: true, turns: [
    { from: at('TGH', 46), is: 'battle', what: 'The streets of Falme have emptied and the shutters are closed. Lightning falls on the town out of a slate-gray sky. It has torn great holes in the cobbles, and some of the roofs are gone.', basis: 'book', why: 'Where it strikes is a guess.', src: book('TGH', 46) },
    { from: at('TGH', 47), is: 'fog', what: 'Somebody has blown the Horn of Valere in the hills above Falme, and fog has covered the town and the whole Seanchan army. Over it two giants fight in the sky, one with a sword and one with a staff and a face of fire, and nobody in Falme can help seeing them.', basis: 'book', why: 'How tall they look is a guess.', src: book('TGH', 47, 49) },
    { from: at('TGH', 48), is: 'flight', what: 'The Seanchan are going home. Some of their ships burn in the harbour and beyond its mouth, and the rest have set their ribbed sails toward the west, where the sun is going down.', basis: 'book', why: 'How many burn is a guess.', src: book('TGH', 48) },
    { from: at('TGH', 49), is: 'gone', what: 'The street artists of Falme have taken up their chalks again, and what they draw is the fight in the sky. There isn’t a Seanchan ship left in the harbour.', basis: 'book', why: 'That the harbour is empty is inferred.', src: book('TGH', 49) },
  ] },
  'falme-sky': { place: 'falme', first: 'gone', weather: true, turns: [
    { from: at('TGH', 46), is: 'gray', basis: 'book', why: 'How far the clouds reach is a guess.', src: book('TGH', 46) },
    { from: at('TGH', 48), is: 'gone', basis: 'inferred', why: 'The sun goes down over the sea that evening, and everybody can see it.', src: book('TGH', 48) },
  ] },
  'falme-changed': { place: 'falme', first: 'gone', turns: [{ from: at('TGH', 29), is: 'as-drawn', basis: 'book', why: 'The garden walls that they tore down, and the new name of an inn. No book says that either was put back.', src: book('TGH', 42, 43) }] },
  'falme-scars': { place: 'falme', first: 'gone', turns: [
    { from: at('TGH', 46), is: 'as-drawn', basis: 'book', src: book('TGH', 46, 47) },
    { from: at('TDR', 1), is: 'gone', what: 'In Falme the holes in the streets have been filled, and there are slates on the roofs again.', basis: 'guess', why: 'The town still stands, we hear. No book says when it was mended.', src: [] }, // TDR 11
  ] },
  'falme-fleet': { place: 'falme', harbour: true, first: 'gone', turns: [
    { from: at('TGH', 29), is: 'as-drawn', basis: 'book', src: book('TGH', 29) },
    { from: at('TGH', 48), is: 'gone', basis: 'book', src: book('TGH', 48) },
  ] },
  'falme-flight': { place: 'falme', harbour: true, first: 'gone', turns: [
    { from: at('TGH', 48), is: 'as-drawn', basis: 'book', src: book('TGH', 48) },
    { from: at('TGH', 49), is: 'gone', basis: 'inferred', why: 'They were small against the horizon by sunset.', src: book('TGH', 48) },
  ] },
  'parley-pavilion-falme': { place: 'falme', first: 'gone', turns: [
    { from: at('TGS', 35), is: 'as-drawn', what: 'Just outside Falme a pavilion striped in black and white has been put up, with two chairs on a dais. The Dragon Reborn has come to talk of peace with the Daughter of the Nine Moons.', basis: 'book', src: book('TGS', 35) },
    { from: at('TGS', 36), is: 'gone', basis: 'guess', why: 'It was put up for that one meeting.', src: [] },
  ] },

  foregate: { place: 'cairhien-city', turns: [
    { from: at('TFoH', 30), is: 'burnt', what: 'The Foregate of Cairhien has burned.', basis: 'book', why: 'The book tells of the fire here, and later shows the ash around the walls.', src: book('TFoH', 30, 41, 46) },
    { from: at('ACoS', 4), is: 'huts', what: 'People have come back to the ashes of Cairhien’s Foregate. Huts of brush and ragged tents crowd up against the city walls.', basis: 'book', why: 'How many there are, and when the first of them went up, is a guess.', src: book('ACoS', 4) },
  ] },
};
SUBJECTS['illuminators-house-cairhien'] = { place: 'cairhien-city', turns: [{ from: at('LoC', 24), is: 'burnt', what: 'Outside Cairhien the chapter house of the Illuminators has burned as well.', basis: 'book', src: book('LoC', 24) }] };
// Three named buildings that stand in the Foregate, and the village round Sidon's inn.
for (const id of ['bunch-of-grapes', 'foregate-hall', 'foregate-house']) SUBJECTS[id] = { place: 'cairhien-city', turns: SUBJECTS.foregate.turns.filter((t) => t.is === 'burnt').map(({ what: _, ...t }) => t) };
SUBJECTS.sidon = { place: 'sidon', turns: SUBJECTS['sidon-inn'].turns.map(({ what: _, ...t }) => t) };

// Who is in the rooms of the White Tower: src/kits/tar-valon/tower-people.ts.
SUBJECTS['tower-petitioners'] = { place: 'tar-valon', turns: [{ from: at('TSR', 47), is: 'gone', place: 'white-tower', basis: 'inferred', why: 'After that day no book shows anybody who comes to ask the Tower for help.', src: book('TSR', 47) }] };
SUBJECTS['tower-without-shawls'] = { place: 'tar-valon', turns: [{ from: at('CoT', 0), is: 'gone', basis: 'book', src: book('CoT', 'prologue') }] };
SUBJECTS['tower-divided'] = { place: 'tar-valon', first: 'gone', turns: [
  { from: at('CoT', 0), is: 'as-drawn', place: 'white-tower', what: 'In the White Tower no sister leaves the quarters of her Ajah without her shawl any more, and few go alone. Their Warders walk behind them with swords on.', basis: 'book', src: book('CoT', 'prologue') },
  { from: at('ToM', 0), is: 'gone', basis: 'inferred', why: 'The two halves of the Tower have joined again at the end of the book before.', src: book('TGS', 'epilogue') },
] };
SUBJECTS['tower-mended'] = { place: 'tar-valon', first: 'gone', turns: [
  { from: at('ToM', 0), is: 'as-drawn', place: 'white-tower', what: 'There are blue shawls in the White Tower again. Sisters who were enemies last week share its corridors, though outside the Hall they still gather by Ajah.', basis: 'book', src: book('ToM', 3) },
  { from: at('AMoL', 0), is: 'gone', place: 'white-tower', what: 'The White Tower has gone quiet. Most of its sisters have left with the Amyrlin for the Field of Merrilor, and the servants have the corridors to themselves.', basis: 'book', why: 'That the servants stay is inferred. Some of them are sent back and forth to fetch things.', src: book('AMoL', 'prologue', 5) },
] };
SUBJECTS['tower-full'] = { place: 'tar-valon', turns: [{ from: at('AMoL', 0), is: 'gone', basis: 'inferred', why: 'Many novices and Accepted go along to the camp at Merrilor.', src: book('AMoL', 5) }] };
SUBJECTS['tower-amyrlins-rooms'] = { place: 'tar-valon', turns: [
  { from: at('ACoS', 0), is: 'gone', basis: 'book', src: book('ACoS', 'prologue') },
  { from: at('TGS', 46), is: 'as-drawn', basis: 'book', src: book('TGS', 46) },
  { from: at('AMoL', 0), is: 'gone', basis: 'book', src: book('AMoL', 5) },
] };
SUBJECTS['tower-cell-watched'] = { place: 'tar-valon', first: 'gone', turns: [
  { from: at('KoD', 24), is: 'as-drawn', place: 'white-tower', what: 'In the cells under the White Tower two sisters sit on a bench before one of the doors, and a Warder keeps them company. Leane Sharif is behind it.', basis: 'book', src: book('KoD', 24) },
  { from: at('TGS', 46), is: 'gone', basis: 'book', src: book('TGS', 46) },
] };
SUBJECTS['tower-hall-sits'] = { place: 'tar-valon', first: 'gone', turns: [
  { from: at('TGS', 46), is: 'as-drawn', place: 'white-tower', what: 'Eleven Sitters have taken their places in the Hall of the Tower, and seven chairs stay empty. The wind comes in through the hole that the raid left and pulls at their shawls.', basis: 'book', src: book('TGS', 46) },
  { from: at('TGS', 47), is: 'gone', basis: 'book', src: book('TGS', 47) },
] };

// Who is in the keep of Fal Dara: src/kits/shienar/keep-people.ts.
SUBJECTS['keep-lived-in'] = { place: 'fal-dara', turns: [{ from: at('AMoL', 13), is: 'gone', basis: 'book', src: book('AMoL', 13) }] };
SUBJECTS['keep-riders'] = { place: 'fal-dara', turns: [
  { from: at('EotW', 48), is: 'gone', what: 'The halls of Fal Dara keep are half empty. Lord Agelmar and his soldiers have ridden out to Tarwin’s Gap, and hardly anybody there expects to win.', basis: 'book', why: 'How empty the halls are is inferred.', src: book('EotW', 46, 47) },
  { from: at('EotW', 53), is: 'as-drawn', basis: 'book', src: book('EotW', 53) },
  { from: at('AMoL', 13), is: 'gone', basis: 'book', src: book('AMoL', 13) },
] };
SUBJECTS['keep-amyrlins-visit'] = { place: 'fal-dara', first: 'gone', turns: [
  { from: at('TGH', 4), is: 'as-drawn', what: 'The Amyrlin Seat is a guest in Fal Dara keep, and sisters in their shawls fill the women’s apartments.', basis: 'book', src: book('TGH', 4) },
  { from: at('TGH', 12), is: 'gone', basis: 'book', src: book('TGH', 12) },
] };
SUBJECTS['keep-cells-guarded'] = { place: 'fal-dara', turns: [{ from: at('TGH', 6), is: 'gone', basis: 'book', src: book('TGH', 6) }] };

// The Stone of Tear: where the crystal sword is, and what else changes in its rooms. One thing each, as a room shows what is there at a date.
SUBJECTS['stone-held-by-aiel'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TDR', 56), is: 'as-drawn', basis: 'book', src: book('TDR', 56) }, { from: at('TSR', 21), is: 'gone', basis: 'inferred', why: 'They go with Rand.', src: book('TSR', 21) }] };
SUBJECTS['stone-card-game'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TSR', 2), is: 'as-drawn', what: 'A hundred feet below Rand’s rooms in the Stone, young lords of Tear play cards with Mat, night after night. Most of their silver ends up with him.', basis: 'book', src: book('TSR', 2) }, { from: at('TSR', 21), is: 'gone', basis: 'inferred', why: 'Mat leaves the Stone with Rand.', src: book('TSR', 21) }] };
SUBJECTS['stone-ring-of-defenders'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TSR', 3), is: 'as-drawn', what: 'Fifty Defenders stand in a ring before Rand’s rooms in the Stone and look very fierce. The six Maidens of the Spear who sit behind the columns are the ones to worry about.', basis: 'book', src: book('TSR', 3) }, { from: at('TSR', 21), is: 'gone', basis: 'inferred', why: 'Rand has left the Stone, and nobody lives in those rooms.', src: book('TSR', 21) }] };
SUBJECTS['stone-heart-guarded'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TSR', 21), is: 'as-drawn', basis: 'inferred', why: 'Rand leaves his sword there, and a sword like that is guarded.', src: book('TSR', 21) }, { from: at('TGS', 48), is: 'gone', basis: 'book', src: book('TGS', 47) }] };
SUBJECTS['stone-defenders-in-the-heart'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TGS', 47), is: 'as-drawn', basis: 'book', src: book('TGS', 47) }, { from: at('TGS', 48), is: 'gone', basis: 'book', src: book('TGS', 47) }] };
SUBJECTS['callandor-in-the-air'] = { place: 'stone-of-tear', turns: [{ from: at('TDR', 55), is: 'gone', what: 'Nothing hangs in the air under the dome of the Stone of Tear any more. Rand has taken Callandor.', basis: 'book', src: book('TDR', 55) }] };
SUBJECTS['callandor-on-its-stand'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TSR', 2), is: 'as-drawn', what: 'In the king’s old rooms in the Stone, Callandor lies on a gilded stand. It was a gift to Rand from the High Lords, and he thinks it ugly.', basis: 'book', src: book('TSR', 2, 7) }, { from: at('TSR', 21), is: 'gone', basis: 'book', src: book('TSR', 21) }] };
SUBJECTS['callandor-in-the-floor'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TSR', 21), is: 'as-drawn', what: 'Callandor stands in the floor of the Heart of the Stone, where Rand drove it in before he left. Half the blade is under the stones.', basis: 'book', src: book('TSR', 21) }, { from: at('TPoD', 27), is: 'gone', what: 'Callandor isn’t in the Stone of Tear any longer. Rand has had it fetched, and only a narrow hole is left in the floor.', basis: 'book', why: 'It was fetched a little earlier, and the map tells of it when the story does.', src: book('TPoD', 27) }] };
SUBJECTS['callandor-taken'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TPoD', 27), is: 'as-drawn', basis: 'book', src: book('TPoD', 27) }] };
SUBJECTS['stone-blown-arrowslit'] = { place: 'stone-of-tear', first: 'gone', turns: [{ from: at('TDR', 54), is: 'as-drawn', what: 'Low down in the face of the Stone of Tear, one arrowslit has become a hole as big as a man. Mat’s fireworks tore it open.', basis: 'book', src: book('TDR', 54) }] };
SUBJECTS['stone-guardroom-irons'] = { place: 'stone-of-tear', turns: [{ from: at('TSR', 5), is: 'gone', what: 'The walls of the guardroom under the Stone of Tear are bare. Rand has had the whips burned and the irons melted.', basis: 'book', src: book('TSR', 5) }] };
SUBJECTS['stone-mantel-figures'] = { place: 'stone-of-tear', turns: [{ from: at('TSR', 7), is: 'gone', basis: 'book', src: book('TSR', 7, 8) }] };

// Waygates. What each state looks like is in layers/settlements/waygates.ts.
SUBJECTS['fal-dara-waygate'] = { place: 'fal-dara-waygate', turns: [
  { from: at('EotW', 45), is: 'broken', what: 'The Waygate near Fal Dara has an arch burned clean through it, and the piece that was cut out lies broken in the bushes. Something dim still shimmers in the gap.', basis: 'book', src: book('EotW', 45) },
  { from: at('EotW', 53), is: 'walled', what: 'Masons from Fal Dara have shut the broken Waygate up in stone, and somebody is always there to watch it.', basis: 'inferred', why: 'Lord Agelmar says that he will have it done. The book doesn’t show it, and the guard’s house is ours.', src: book('EotW', 47) },
] };
SUBJECTS['tear-waygate'] = { place: 'tear-waygate', turns: [
  { from: at('TSR', 18), is: 'found', what: 'Loial has pulled the brush away from the Waygate near Tear. Nobody had seen the front of it for a very long time.', basis: 'book', why: 'How long it had been hidden is inferred.', src: book('TSR', 18) },
  { from: at('LoC', 10), is: 'guarded', what: 'There are guards at the Waygate near Tear, by day and by night.', basis: 'book', why: 'Their fire and their shelter are ours.', src: book('LoC', 10) },
] };
SUBJECTS['manetheren-waygate'] = { place: 'manetheren-waygate', turns: [
  { from: at('TSR', 27), is: 'locked', what: 'Loial has locked the Waygate at Manetheren. Both of its leaves of Avendesora are on the outside, so nobody can open it from within.', basis: 'book', src: book('TSR', 27) },
  { from: at('TSR', 42), is: 'as-drawn', basis: 'book', src: book('TSR', 42) },
  { from: at('TSR', 53), is: 'dead', what: 'Both leaves are gone from the Waygate at Manetheren, and it can never be opened again.', basis: 'book', src: book('TSR', 53) },
] };

// A ball is there when it isn't shining, until it breaks.
SUBJECTS['tremonsien-ball'] = { place: 'tremonsien-statue', turns: [{ from: at('TSR', 58), is: 'gone', src: book('TSR', 58) }, { from: at('TFoH', 0), is: 'as-drawn', src: book('TSR', 58) }, { from: at('WH', 35), is: 'gone', src: book('WH', 35) }, { from: at('CoT', 0), is: 'as-drawn', src: book('WH', 35) }, { from: at('TGS', 50), is: 'gone', what: 'Near Tremonsien the giant’s crystal ball has burst. Rand broke it from far away, by turning its own power against it.', src: book('TGS', 50) }].map((t) => ({ basis: 'book' as const, ...t })) };
SUBJECTS['tremalking-ball'] = { place: 'tremalking', turns: [{ from: at('WH', 35), is: 'gone', basis: 'book', src: book('WH', 35) }, { from: at('CoT', 0), is: 'as-drawn', basis: 'book', src: book('WH', 35) }] };

/** How something stands at a date. Anything without a subject is always as drawn. */
export function stateOf(id: string, now: When = START): State {
  const s = SUBJECTS[id];
  if (!s) return 'as-drawn';
  let is = s.first ?? 'as-drawn';
  for (const t of s.turns) if (t.from <= now) is = t.is; else break;
  return is;
}
/** Does the story say anything about this thing by itself? */
export const isDated = (id: string) => id in SUBJECTS;
/** Is a part there that exists `when` a subject does? After a "!", it is there while the subject isn't. */
export const isThere = (when: string | undefined, now?: When) => !when || (when[0] === '!' ? stateOf(when.slice(1), now) !== 'as-drawn' : stateOf(when, now) === 'as-drawn');
const byPlace = new Map<string, string[]>();
for (const [id, s] of Object.entries(SUBJECTS)) if (!s.weather && !s.aloft) { const at = s.harbour ? `harbour/${s.place}` : s.place; byPlace.set(at, [...(byPlace.get(at) ?? []), id]); }
/** Everything dated about a place, in one word: the same at two dates if nothing about it has to be drawn anew. A harbour is `harbour/<place>`. */
export const lookOf = (place: string, now: When) => (byPlace.get(place) ?? []).map((id) => stateOf(id, now)).join();

/** Names that come with the story, and when. Before that, no name, search result or news tells of the place. */
const NAMED: Record<string, When> = { 'show-sienda': at('TFoH', 13), 'show-samara': at('TFoH', 37), 'show-ebou-dar': at('WH', 15), 'show-jurador': at('CoT', 29), 'show-runnien-crossing': at('KoD', 8), 'show-maderin': at('KoD', 11), 'black-tower': at('LoC', 42), 'raens-camp': at('EotW', 25), 'two-rivers-camp': at('TSR', 41), 'almizar-camps': at('KoD', 12), 'mist-camp': at('TDR', 1), 'bethal-camp': at('TPoD', 8), 'abila-camp': at('WH', 2), 'brytan-camp': at('CoT', 5), 'jehannah-road-camp': at('TGS', 17), 'sword-arm-camp': at('TGS', 44), 'malden-camp': at('CoT', 8), 'salidar-camp': at('LoC', 0), 'rebel-snow-camp': at('TPoD', 15), 'rebel-lake': at('TPoD', 17), 'rebel-siege-camp': at('TPoD', 30), 'ebou-dar-camps': at('TGS', 49), 'moridins-fortress': at('TGS', 0), 'town-in-blight': at('AMoL', 0) };
/** Places that leave not even a name behind when they go. Nor does a camp that has moved on. */
const FORGOTTEN = new Set([...Object.keys(NAMED), 'shadar-logoth-waygate']);
export const isNamed = (place: string, now: When) => (NAMED[place] ?? -Infinity) <= now && (!FORGOTTEN.has(place) || stateOf(place, now) !== 'gone');
/** May someone who has opened the books up to this date read what we did on such a place? It tells how the place ends up. */
export const mayTell = (place: string, limit: When) => !FORGOTTEN.has(place) || Math.max(NAMED[place] ?? -Infinity, ...Object.values(SUBJECTS).filter((s) => s.place === place).flatMap((s) => s.turns.map((t) => t.from))) <= limit;

export interface Told { when: When; place: string; turn: Turn; /** When it is no longer so. */ until: When }
/** Every change that readers are told of, in order. */
export const told: readonly Told[] = Object.values(SUBJECTS).flatMap(({ place, turns }) => turns.flatMap((turn, i) => (turn.what ? [{ when: turn.from, place: turn.place ?? place, turn, until: turns[i + 1]?.from ?? Infinity }] : []))).sort((a, b) => a.when - b.when);
/** What readers are told of a place that is gone at a date, or null while it stands. */
export const goneOf = (place: string, now: When): Turn | null => (stateOf(place, now) === 'gone' ? SUBJECTS[place].turns.filter((t) => t.from <= now && t.is === 'gone' && t.what).at(-1) ?? null : null);
