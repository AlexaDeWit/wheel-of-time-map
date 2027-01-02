// Dumai's Wells: the copse on any day, the wagons drawn up round it while the battle is fought, and the camp on the hill the
// morning after. Here it is from above on level ground. src/layers/settlements/fields-of-battle.ts lays the whole field.
import type { Building, Raise, Say } from '../format';
import { fly } from '../heraldry/banner';
import { place } from '../beasts/herd';
import { lay, fire } from '../travelers/build';
import { ASH, BROWN, CANVAS, DUN, HIDE, HORSES, IRON, STONE, TAN } from '../travelers/stuffs';
import { CHAR, LOAM, SCORCHED } from './parts';

const TAU = Math.PI * 2;
/** Feet from the middle of the copse to the line of the wagons, and how many there are. */
export const RING = 185, WAGONS = 34;
/** Every wagon has canvas on hoops but this one. */
const OPEN = 21;
export type Fate = 'burning' | 'scorched' | 'whole' | 'open';
export const fateOf = (i: number): Fate => (i === OPEN ? 'open' : [1, 2, 4, 7, 8, 9, 12, 14, 15, 17, 18, 19, 23, 24, 26, 28, 30, 31, 33].includes(i) ? 'burning' : i % 3 ? 'scorched' : 'whole');
const BURNING = Array.from({ length: WAGONS }, (_, i) => i).filter((i) => fateOf(i) === 'burning');
/** Those that could still roll. */
export const LEFT = WAGONS - BURNING.length;

const WELLS = [[-24, 9], [16, 24], [9, -25]] as const;
/** The trees: [x, z, height]. They stand apart, with a clearing round the wells. */
const TREES = [[-58, -34, 34], [-66, 8, 41], [-52, 46, 29], [-20, 62, 38], [22, 68, 33], [55, 48, 42], [70, 12, 30], [58, -28, 37], [33, -58, 31], [-8, -64, 44], [-38, -66, 27], [-88, -22, 33], [-84, 38, 36], [-46, 84, 31], [2, 96, 40], [48, 86, 27], [90, 40, 35], [96, -10, 39], [80, -52, 28], [44, -90, 36], [-4, -98, 30], [-62, -78, 40]] as const;
/** At the edge, on the west side. */
export const RIVEN = [-106, 8] as const;

/** Its wells and its trees. `split`: lightning has come down in it. */
export function copse(b: Raise, split: boolean) {
  for (const [i, [x, z]] of WELLS.entries()) lay(b.apart(x, z), 'well-coping', STONE, 0, 0, 0, { turn: i * 1.3, shade: b.between(0.9, 1.1), seen: 0 });
  for (const [x, z, high] of TREES) b.apart(x, z).tree(0, 0, high, { shade: 0.95 });
  const edge = b.apart(RIVEN[0], RIVEN[1]);
  if (split) lay(edge, 'tree-riven', CHAR, 0, 0, 0, { turn: 0.5, shade: 1.6, seen: 0 }); else edge.tree(0, 0, 38);
}
/** One wagon, which points to +x. */
export function wagon(b: Raise, fate: Fate | 'charred', { team = false } = {}) {
  const burnt = fate === 'burning' || fate === 'charred';
  if (burnt) lay(b, 'wagon', CHAR, 0, 0, 0, { shade: b.between(0.8, 1.7), seen: 0 }); else lay(b, 'wagon', b.pick([ASH, BROWN, DUN]), 0, 0, 0, { shade: b.between(0.85, 1.1), seen: 0 });
  if (fate !== 'open') lay(b, 'wagon-hoops', IRON, 0, 7, 0, { shade: burnt ? 0.6 : 1, seen: fate === 'whole' ? 1 : 3 });
  if (fate === 'whole') lay(b, 'wagon-tilt', b.rng() < 0.7 ? CANVAS : TAN, 0, 7, 0, { shade: b.between(0.9, 1.02), seen: 0 });
  else if (fate === 'burning' || fate === 'scorched') lay(b, 'wagon-rags', SCORCHED, 0, 7, 0, { shade: burnt ? 0.5 : b.between(0.85, 1.1), seen: 0 });
  if (fate === 'burning') for (const [x, k] of [[-2, 1.25], [3.5, 0.95]] as const) b.put('flames', 'glow', x, 5.2, 0, { size: [12 * k, 8 * k * b.between(1, 1.5), 5.6], turn: b.between(-0.3, 0.3), seen: 0 });
  if (team) for (const z of [-2.1, 2.1]) { const k = b.between(0.94, 1.04); lay(b, 'beast-horse', b.pick(HORSES), 13.2, 0, z, { size: [8 * k, 8 * k, 2 * k], turn: b.between(-0.12, 0.12), seen: 0 }); }
}
/** The ring in the battle, or the burnt wagons that were left standing in it. */
export function laager(b: Raise, when: 'battle' | 'after') {
  for (let i = 0; i < WAGONS; i++) {
    const a = (i / WAGONS) * TAU, r = RING + b.between(-4, 4), fate = fateOf(i), at = b.apart(r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2 + b.between(-0.1, 0.1));
    if (when === 'battle') wagon(at, fate, { team: fate !== 'burning' });
    else if (fate === 'burning') { if (i % 4 === 2) for (const part of ['wagon-gear-broken', 'wagon-rims-broken', 'wagon-spokes-broken', 'wagon-spokes-b-broken']) lay(at, part, CHAR, 0, 0, 0, { shade: 1.3, seen: 0 }); else wagon(at, 'charred'); }
  }
}
/** The wagons that could still roll, in a circle on a hilltop, and the crimson banner over them. */
export function camp(b: Raise) {
  const R = 74;
  for (let i = 0; i < LEFT; i++) { const a = (i / LEFT) * TAU + 0.2, at = b.apart(R * Math.cos(a), R * Math.sin(a), a + Math.PI / 2 + b.between(-0.12, 0.12)); wagon(at, i % 4 === 1 ? 'whole' : 'scorched'); }
  const a = 0.2, staff = b.apart(R * Math.cos(a), R * Math.sin(a)); // lashed to the first wagon's hoops
  lay(staff, 'sapling', ASH, -3.4, 4, 0, { seen: 0 }); fly(staff, 'light', -3.3, 24, 0, 9.5, { turn: 0.25 });
  for (const [x, z] of [[-22, -14], [26, 18], [-6, 34], [14, -36]] as const) fire(b.apart(x, z, x), { logs: 1, lit: x > 0 });
}
/** Spears and bucklers where they were thrown down, round a point. */
export function dropped(b: Raise, x: number, z: number) { lay(b, 'spears-dropped', ASH, x, 0, z, { turn: b.between(0, TAU), seen: 1 }); for (let i = 0; i < 2; i++) lay(b, 'buckler', HIDE, x + b.between(-6, 6), 0, z + b.between(-6, 6), { shade: b.between(0.8, 1.2), seen: 1 }); }

const LC = (...chs: number[]) => chs.map((ch) => ({ book: 'LoC', ch })), CS = (...chs: number[]) => chs.map((ch) => ({ book: 'ACoS', ch }));
const SAYS: Say[] = [
  { what: 'Three wells with low stone copings stand in a small copse, a little way off the road to Tar Valon.', basis: 'book', src: LC(55) },
  { what: 'The trees stand apart from each other and have hardly a leaf.', basis: 'book', src: LC(55), why: 'Ours still have theirs, as the map has no trees yet that the drought has stripped.' },
  { what: 'Which trees they are, how many, and how the wells lie among them.', basis: 'guess', why: 'No book says.' },
];

export const ring: Building = {
  id: 'dumais-wells-ring', name: 'The wagons at Dumai’s Wells', place: 'dumais-wells', ground: [460, 460], sign: null,
  says: [
    ...SAYS,
    { what: 'Wagons stand in a ring all round the trees with their teams still in harness. All but one have a canvas on hoops.', basis: 'book', src: LC(55) },
    { what: 'Many of the wagons burn. Lightning has split a tree at the edge of the copse.', basis: 'book', src: LC(55) },
    { what: 'Thirty-four wagons, two horses to each, and which of them are on fire.', basis: 'guess', why: 'No number is given. These go once round a copse of this size.' },
  ],
  build(b) { copse(b, true); laager(b, 'battle'); for (const [x, z] of [[-212, 60], [204, -80], [-70, 215], [30, -214]] as const) lay(b, 'arrows-shot', ASH, x, 0, z, { seen: 1 }); },
};
export const hill: Building = {
  id: 'dumais-wells-camp', name: 'The camp above Dumai’s Wells', place: 'dumais-wells', ground: [230, 230], sign: null,
  says: [
    { what: 'The wagons that came through are drawn up in a circle on a hilltop. Fire has browned their canvas or eaten it off the iron hoops.', basis: 'book', src: CS(1) },
    { what: 'The crimson banner flies from a dead young tree that is tied to the hoops of a wagon.', basis: 'book', src: CS(1) },
    { what: 'Ravens and vultures have come down on the torn earth.', basis: 'book', src: CS(1, 2) },
    { what: 'The graves are fresh earth. The dead of the Aiel stand upright in theirs, turned to where the sun comes up.', basis: 'book', src: CS(2) },
    { what: 'How many wagons are left, and the fires among them.', basis: 'guess', why: 'No number is given.' },
  ],
  build(b) {
    camp(b);
    for (const [x, z] of [[-98, -92], [-90, -92], [-82, -92]] as const) lay(b, 'earth-grave', LOAM, x, 0, z, { turn: Math.PI / 2, seen: 0 });
    for (let i = 0; i < 6; i++) lay(b, 'earth-shaft', LOAM, 66 + i * 7, 0, -98 + (i % 2) * 7, { seen: 0 });
    lay(b, 'earth-bank', LOAM, -84, 0, 92, { seen: 0 }); lay(b, 'earth-clods', LOAM, -60, 0, 92, { seen: 2 }); dropped(b, -40, 98);
    place(b, 'raven', -88, 78, { pose: 'peck', turn: 1 }); place(b, 'raven', -80, 76, { turn: 2.4 }); place(b, 'vulture', -66, 84, { turn: 4 });
  },
};
