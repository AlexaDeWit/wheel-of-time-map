// The houses of the Asha'man and their wives. They come from Andor and everywhere else, and build as country people do.
import type { House, Plot, Raise, Say } from '../format';
import { houses as country } from '../two-rivers/houses';
import { BLEACHED, book, BRICK, GRAY, THATCH } from './stuffs';

const SAYS: Say[] = [
  { what: 'Houses line the street in a double row, two storeys of straight wooden wall under peaked thatch.', basis: 'book', src: book('ToM', 46) },
  { what: 'By the first winter there were nearly two hundred ordinary houses, and streets as wide as those of Tar Valon.', basis: 'book', src: book('WH', 'prologue') },
  { what: 'The men did as much of the work as they could with the One Power.', basis: 'book', src: book('ToM', 46) },
  { what: 'The doors, windows and chimneys are like those of an Andoran village.', basis: 'inferred', src: book('ToM', 46), why: 'The village is compared to any small town in Andor. Its doors and windows are not described.' },
  { what: 'There is firewood outside, and a bench.', basis: 'guess', why: 'So that the houses look lived in.' },
];
const like = (id: string) => country.find((h) => h.id === id)!;
function face(b: Raise, p: Plot, part: string, from: number) {
  const s = b.walls(p.w, p.deep), floor = (p.h - from) / p.storeys, l = p.place === 'alone' || p.place === 'left', r = p.place === 'alone' || p.place === 'right';
  for (const [side, wide, free] of [[s.front, p.w, true], [s.back, p.w, true], [s.left, p.deep, l], [s.right, p.deep, r]] as const) if (free) for (let k = 0; k < p.storeys; k++) side.bays(part, p.body, wide, from + k * floor, { size: [undefined, floor], seen: 0 });
}
const fits = { w: [24, 46], deep: [20, 30], storeys: [2, 2], roofs: [THATCH] } as const;
const SOME: Say = { what: 'A few houses are of stone or brick.', basis: 'book', src: book('ToM', 46) };

export const houses: House[] = [
  { id: 'straight-boards', name: 'Wooden house', weight: 6, bodies: ['wood'], ...fits, says: SAYS, build: (b, p) => like('boarded').build(b, p) },
  { id: 'plain-stone', name: 'Stone house', weight: 2, bodies: [GRAY], ...fits, says: [...SAYS, SOME], build(b, p) { like('whitewashed').build(b, p); face(b, p, 'cobble', 1.5); } },
  { id: 'plain-brick', name: 'Brick house', weight: 1, bodies: [BRICK], ...fits, says: [...SAYS, SOME], build(b, p) { like('whitewashed').build(b, p); face(b, p, 'brick', 1.5); } },
  { id: 'craft-house', name: 'House in the Craft Town', weight: 2, bodies: ['wood'], ...fits, storeys: [1, 2], says: [
    { what: 'The houses of the craftsfolk are all of wood, under thatch.', basis: 'book', src: [{ book: 'Companion', note: 'Black Tower' }] },
    { what: 'Their town is a good deal larger than the village of the Asha’man.', basis: 'book', src: book('WH', 'prologue') }, { what: 'The size of a house, its doors and windows, the woodpile and the bench.', basis: 'guess', why: 'No house there is described.' }], build: (b, p) => like('boarded').build(b, p) },
  { id: 'bleached-hut', name: 'Bleached hut', weight: 2, bodies: [BLEACHED], ...fits, w: [18, 26], deep: [18, 22], storeys: [1, 1], says: [
    { what: 'The south side has small huts with bleached walls of white wood and worn thatch.', basis: 'book', src: book('ToM', 56) }, ...SAYS.slice(2)], build: (b, p) => like('boarded').build(b, p) },
];
