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
  // ---------- The Two Rivers
  'fang-winespring': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('EotW', 7), is: 'as-drawn', what: 'Someone has scrawled the Dragon’s Fang on the door of the Winespring Inn.', basis: 'book', src: book('EotW', 7) },
    { from: at('EotW', 14), is: 'gone', basis: 'guess', why: 'No book says when it was cleaned off. No innkeeper would leave it there for long.', src: [] },
  ] },
  'emonds-field-houses': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', what: 'The morning after Winternight, about half the houses of Emond’s Field lie in ashes.', basis: 'book', why: 'Which houses is a guess.', src: book('EotW', 7, 9) },
    { from: at('TGH', 1), is: 'as-drawn', basis: 'guess', why: 'They stand again when the story returns to the village (TSR 29).', src: [] },
  ] },
  'bel-tine': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', basis: 'book', src: book('EotW', 8) },
    { from: at('TGH', 1), is: 'gone', basis: 'inferred', why: 'The festival is long over.', src: book('EotW', 53) },
  ] },
  'luhhans-forge': { place: 'emonds-field', turns: [
    { from: at('EotW', 7), is: 'burnt', what: 'Master Luhhan’s forge and his house have burned.', basis: 'book', src: book('EotW', 7, 8) },
    { from: at('TGH', 1), is: 'as-drawn', basis: 'guess', why: 'It stands again before the Whitecloaks come.', src: [] },
    { from: at('TSR', 29), is: 'burnt', what: 'Whitecloaks have burned Master Luhhan’s forge.', basis: 'book', src: book('TSR', 29, 45) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'inferred', why: 'He is at work with two partners by then.', src: book('LoC', 'prologue') },
  ] },
  'fang-two-rivers': { place: 'emonds-field', first: 'gone', turns: [
    { from: at('TSR', 29), is: 'as-drawn', what: 'The Dragon’s Fang has been scrawled on a few doors in the Two Rivers.', basis: 'book', why: 'Which doors is a guess.', src: book('TSR', 29, 33) },
    { from: at('TSR', 45), is: 'gone', basis: 'guess', why: 'The village forbids it when it takes in the Whitecloaks.', src: book('TSR', 45) },
  ] },
  'al-thor-farm': { place: 'al-thor-farm', turns: [
    { from: at('TSR', 29), is: 'burnt', what: 'The al’Thor farm has burned. A chimney and the stone sheep pen still stand.', basis: 'book', src: book('TSR', 29) },
  ] },
  'thanes-mill': { place: 'emonds-field', turns: [
    { from: at('TSR', 56), is: 'burnt', what: 'Master Thane’s mill has burned in the fight for the Two Rivers.', basis: 'book', src: book('TSR', 56) },
    { from: at('LoC', 0), is: 'as-drawn', basis: 'guess', why: 'A village that grows this fast needs its mill.', src: [] },
  ] },

  // ---------- Andor
  'fang-baerlon': { place: 'baerlon', first: 'gone', turns: [
    { from: at('EotW', 13), is: 'as-drawn', what: 'The Dragon’s Fang has turned up on some doors in Baerlon.', basis: 'book', why: 'Which doors, and how many, is a guess.', src: book('EotW', 13) },
    { from: at('TGH', 1), is: 'gone', basis: 'guess', why: 'No book says when the marks were cleaned off.', src: [] },
  ] },
  'stag-and-lion': { place: 'baerlon', turns: [
    { from: at('EotW', 17), is: 'burnt', what: 'The Stag and Lion in Baerlon burns down in the night.', basis: 'book', src: book('EotW', 17) },
    { from: at('TGH', 24), is: 'as-drawn', what: 'The Stag and Lion is being built again.', basis: 'book', why: 'The book says twice as large. The map still shows its old size.', src: book('TGH', 24) },
  ] },
  'fang-caemlyn': { place: 'caemlyn', first: 'gone', turns: [
    { from: at('EotW', 35), is: 'as-drawn', what: 'Every night the Dragon’s Fang is scrawled on more doors in Caemlyn.', basis: 'book', why: 'Which doors, and how many, is a guess.', src: book('EotW', 35, 39, 40) },
    { from: at('TGH', 1), is: 'gone', basis: 'guess', why: 'No book says when the marks were cleaned off.', src: [] },
  ] },
  'black-tower': { place: 'black-tower', first: 'gone', turns: [
    { from: at('LoC', 11), is: 'farm', what: 'On a farm in the woods south of Caemlyn, the first men learn to channel.', basis: 'book', src: book('LoC', 3, 11) },
    { from: at('LoC', 42), is: 'named', what: 'The farm has a new name: the Black Tower.', basis: 'book', src: book('LoC', 42) },
    { from: at('WH', 0), is: 'village', what: 'The Black Tower has become a village with barracks, a palace and the start of a wall.', basis: 'book', why: 'How it lies within the wall is a guess.', src: book('WH', 'prologue') },
    { from: at('ToM', 46), is: 'founded', what: 'The foundations of the Black Tower itself are being laid.', basis: 'book', src: book('ToM', 46) },
    { from: at('AMoL', 3), is: 'walled', what: 'The black wall stands round the whole of the Black Tower.', basis: 'book', why: 'The date is a guess: it is told of as finished later in the book.', src: book('AMoL', 3, 21) },
  ] },

  // ---------- Elsewhere in the Westlands
  'sidon-inn': { place: 'sidon', turns: [
    { from: at('TDR', 33), is: 'burnt', what: 'All of Sidon has burned to the ground.', basis: 'book', src: book('TDR', 33) },
  ] },
  foregate: { place: 'cairhien-city', turns: [
    { from: at('TFoH', 46), is: 'burnt', what: 'The Foregate of Cairhien is a band of ash round the city walls.', basis: 'book', src: book('TFoH', 46) },
  ] },
};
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
const NAMED: Record<string, When> = { 'black-tower': at('LoC', 42) };
export const isNamed = (place: string, now: When) => (NAMED[place] ?? -Infinity) <= now;

export interface Told { when: When; place: string; turn: Turn }
/** Every change that readers are told of, in order. */
export const told: readonly Told[] = Object.values(SUBJECTS).flatMap(({ place, turns }) => turns.filter((t) => t.what).map((turn) => ({ when: turn.from, place, turn }))).sort((a, b) => a.when - b.when);
