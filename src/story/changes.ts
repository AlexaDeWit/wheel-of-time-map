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
}
const book = (b: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book: b, ch }));

/** By id: a place, a named building of the kits, or something else that asks for itself by this name. */
export const SUBJECTS: Record<string, Subject> = {
  // ---------- The land
  // Spring is first seen on the way out of the Blight, and then at Fal Dara.
  winter: { place: 'fal-dara', first: 'deep', turns: [
    { from: at('EotW', 53), is: 'gone', what: 'The winter has let go, and the trees are in leaf again. Every bell in Fal Dara is ringing, and even the soldiers wear flowers.', basis: 'book', why: 'The book sees it happen in Shienar. That the rest of the Westlands turned green on the same day is our reading.', src: book('EotW', 53) },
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
  'al-thor-farm': { place: 'al-thor-farm', turns: [
    { from: at('TSR', 29), is: 'burnt', what: 'The al’Thor farm has burned. A chimney is still standing, and so is the stone sheep pen.', basis: 'book', src: book('TSR', 29) },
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

  'shadar-logoth': { place: 'shadar-logoth', turns: [
    { from: at('WH', 35), is: 'gone', what: 'Shadar Logoth is gone, the whole of it. Where the city was, the forest opens on a hole perfectly round, and so wide that its far side is a slope in the distance.', basis: 'book', why: 'How its sides and its bottom look is a guess.', src: book('WH', 35) },
    { from: at('CoT', 19), is: 'gone', what: 'People have gone to look at the hole that was Shadar Logoth. It is about three miles across and perhaps half as deep, though there is water and ice at the bottom and nobody could be certain. Here and there its sides have fallen in.', basis: 'book', why: 'Where they have fallen, and how much of the water is frozen, are guesses.', src: book('CoT', 19) },
  ] },
  'shadar-logoth-waygate': { place: 'shadar-logoth-waygate', turns: [
    { from: at('WH', 35), is: 'gone', basis: 'inferred', why: 'It stood in the city.', src: book('WH', 35) },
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
  avendesora: { place: 'rhuidean', turns: [
    { from: at('TSR', 58), is: 'burnt', what: 'Avendesora has burned. Its trunk is black, and there is not a leaf on its branches.', basis: 'book', src: book('TSR', 58) },
    { from: at('ToM', 48), is: 'as-drawn', what: 'Avendesora spreads its branches over the plaza as if it had never burned.', basis: 'book', why: 'The book shows it whole. When it healed is not told.', src: book('ToM', 48, 49) },
  ] },
  'rhuidean-plaza': { place: 'rhuidean', turns: [
    { from: at('TSR', 58), is: 'tumbled', basis: 'book', src: book('TSR', 58) },
    { from: at('ToM', 48), is: 'clean', what: 'The great plaza of Rhuidean has been swept clean. Families have cleared much of the rubble out of the streets round it too, though a large part of the city still shows its scars.', basis: 'book', src: book('ToM', 48) },
  ] },

  // ---------- Elsewhere in the Westlands
  'sidon-inn': { place: 'sidon', turns: [
    { from: at('TDR', 33), is: 'burnt', what: 'All of Sidon has burned to the ground.', basis: 'book', src: book('TDR', 33) },
  ] },
  foregate: { place: 'cairhien-city', turns: [
    { from: at('TFoH', 30), is: 'burnt', what: 'The Foregate of Cairhien has burned.', basis: 'book', why: 'The book tells of the fire here, and later shows the ash around the walls.', src: book('TFoH', 30, 41, 46) },
  ] },
};
SUBJECTS['illuminators-house-cairhien'] = { place: 'cairhien-city', turns: [{ from: at('LoC', 24), is: 'burnt', what: 'Outside Cairhien the chapter house of the Illuminators has burned as well.', basis: 'book', src: book('LoC', 24) }] };
// Three named buildings that stand in the Foregate, and the village round Sidon's inn.
for (const id of ['bunch-of-grapes', 'foregate-hall', 'foregate-house']) SUBJECTS[id] = { place: 'cairhien-city', turns: SUBJECTS.foregate.turns.map(({ what: _, ...t }) => t) };
SUBJECTS.sidon = { place: 'sidon', turns: SUBJECTS['sidon-inn'].turns.map(({ what: _, ...t }) => t) };

/** How something stands at a date. Anything without a subject is always as drawn. */
export function stateOf(id: string, now: When = START): State {
  const s = SUBJECTS[id];
  if (!s) return 'as-drawn';
  let is = s.first ?? 'as-drawn';
  for (const t of s.turns) if (t.from <= now) is = t.is; else break;
  return is;
}
const byPlace = new Map<string, string[]>();
for (const [id, s] of Object.entries(SUBJECTS)) byPlace.set(s.place, [...(byPlace.get(s.place) ?? []), id]);
/** Everything dated about a place, in one word: the same at two dates if nothing about it has to be drawn anew. */
export const lookOf = (place: string, now: When) => (byPlace.get(place) ?? []).map((id) => stateOf(id, now)).join();

/** Names that come with the story, and when. Before that, no name, search result or news tells of the place. */
const NAMED: Record<string, When> = { 'black-tower': at('LoC', 42), 'raens-camp': at('EotW', 25), 'two-rivers-camp': at('TSR', 41), 'almizar-camps': at('KoD', 12), 'ebou-dar-camps': at('TGS', 49) };
/** Places that leave not even a name behind when they go. Nor does a camp that has moved on. */
const FORGOTTEN = new Set([...Object.keys(NAMED), 'shadar-logoth-waygate']);
export const isNamed = (place: string, now: When) => (NAMED[place] ?? -Infinity) <= now && (!FORGOTTEN.has(place) || stateOf(place, now) !== 'gone');
/** May someone who has opened the books up to this date read what we did on such a place? It tells how the place ends up. */
export const mayTell = (place: string, limit: When) => !FORGOTTEN.has(place) || Math.max(...Object.values(SUBJECTS).filter((s) => s.place === place).flatMap((s) => s.turns.map((t) => t.from))) <= limit;

export interface Told { when: When; place: string; turn: Turn; /** When it is no longer so. */ until: When }
/** Every change that readers are told of, in order. */
export const told: readonly Told[] = Object.values(SUBJECTS).flatMap(({ place, turns }) => turns.flatMap((turn, i) => (turn.what ? [{ when: turn.from, place, turn, until: turns[i + 1]?.from ?? Infinity }] : []))).sort((a, b) => a.when - b.when);
/** What readers are told of a place that is gone at a date, or null while it stands. */
export const goneOf = (place: string, now: When): Turn | null => (stateOf(place, now) === 'gone' ? SUBJECTS[place].turns.filter((t) => t.from <= now && t.is === 'gone' && t.what).at(-1) ?? null : null);
