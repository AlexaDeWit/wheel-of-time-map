// How a stedding is put together: a house under its grass, a tree, a path.
import type { Mat } from '../../layers/settlements/kits';
import type { Raise, Say } from '../format';
import { HALL, HOUSE, grassAt, onSlope } from './mounds';
import { BEECH, DARK, FLOWERS, GRASS, GRAY, GREAT, LANE, TROD, OAK, PINE, STONE, SUNG, WHITE } from './stuffs';

export const src = (book: 'TGH' | 'TSR' | 'EotW' | 'LoC' | 'KoD' | 'AMoL' | 'TGS', ch: number) => [{ book, ch }];
export const SAYS = {
  mound: { what: 'Wildflowers cover a grassy mound, and people come up out of it as if out of the ground.', basis: 'book', src: src('TGH', 35) },
  frames: { what: 'The windows are framed in stone that hands do not seem to have shaped. Wind and water might have done it, over generations.', basis: 'book', src: src('TGH', 35) },
  steps: { what: 'Steps go down to the door.', basis: 'inferred', src: src('TGH', 35), why: 'Told of the guests’ house and of the Elders’ hall. We take the other houses to be alike.' },
  door: { what: 'A door sung from one piece of wood, with a vine that is part of it.', basis: 'guess', why: 'Ogier sing wood into shape, but no book says what a door looks like.' },
  size: { what: 'Its size, its chimneys of grown stone, and which flowers grow on it.', basis: 'guess', why: 'Made to fit rooms two spans high and people of ten feet. A fireplace that looks worn by water is told, but not what it looks like outside.' },
  glass: { what: 'A single twig branches over the whole window and holds the glass.', basis: 'guess', why: 'Someone is seen at a kitchen window. What closes it is not told.' },
  bank: { what: 'The bank of earth before the steps.', basis: 'guess', why: 'The floors lie below the ground outside. Here we raise the ground before the door instead.' },
  tree: { what: 'The trunk is ridged and buttressed, and twenty paces thick. Its branches spread like the top of a mushroom, a good hundred paces up, and there are taller trees beyond.', basis: 'book', src: src('TGH', 35) },
  tall: { what: 'It is about six hundred feet to the top.', basis: 'inferred', src: src('TSR', 18), why: 'Loial gives a hundred spans for the Great Trees of a lost grove at Manetheren. We let these be about as tall.' },
  roots: { what: 'Roots as thick as horses spread from it.', basis: 'book', src: src('TGH', 35) },
  wood: { what: 'The woods are oak, hickory, blackgum and beech, with here and there a pine or the white stem of a paperbark, and not much undergrowth.', basis: 'book', src: src('TGH', 35) },
} satisfies Record<string, Say>;

/** A house whose middle is at the middle of `b` and whose door faces +z. `wide` and `high` stretch the usual one. */
export function house(b: Raise, { wide = 1, high = 1, windows = [-2.5, -1.45, -0.62, 0.62, 1.45, 2.5], chimneys = [[-0.2, -0.3]], dyes }: { wide?: number; high?: number; windows?: readonly number[]; chimneys?: readonly (readonly [number, number])[]; dyes?: readonly Mat[] } = {}) {
  const size: [number, number, number] = [HOUSE.rx * 2 * wide, HOUSE.h * high, HOUSE.out * 2 * wide], tone = b.between(0.92, 1.08), face = HOUSE.face * wide, first = Math.floor(b.rng() * 4);
  const flowers = dyes ?? [0, 1, 2].map((k) => FLOWERS[(first + k) % 4]);
  b.put('earth-house', GRASS, 0, 0, 0, { size, seen: 0, shade: tone }).put('grass-house', GRASS, 0, 0, 0, { size, seen: 2, shade: tone * 1.1 });
  flowers.forEach((dye, k) => b.put(`flowers-house-${k}`, dye, 0, 0, 0, { size, seen: 3, shade: 1.08 }));
  b.put('mouth-house', STONE, 0, 0, 0, { size, seen: 0, shade: GRAY }).put('steps-house', STONE, 0, 0, ((HOUSE.foot + HOUSE.top) / 2) * wide, { size: [HOUSE.half * 2 * wide, HOUSE.bank * high, (HOUSE.top - HOUSE.foot) * wide], seen: 0, shade: GRAY * 1.1 });
  b.put('yard', STONE, 0, 0.1, face + 3.4 * wide, { size: [HOUSE.half * 2 * wide, undefined, 7.5 * wide], shade: GRAY * 1.05, seen: 0 });
  b.put('tread-house', LANE, 0, 0, 0, { size, seen: 0, shade: TROD });
  const at = b.from(0, 0, face), k = Math.min(1.15, high);
  at.put('frame-door', STONE, 0, 0, 2, { size: [10 * k, 12.5 * k, undefined], shade: GRAY * 1.16, seen: 3 }).put('door', SUNG, 0, 0, 2.05, { size: [6.6 * k, 10.8 * k, undefined], seen: 3, shade: 1.15 });
  for (const a of windows) window(b, a, wide, high);
  for (const [x, z] of chimneys) { const u = x * HOUSE.rx, v = z * HOUSE.rz; b.put('chimney-grown', STONE, u * wide, grassAt(HOUSE, u, v) * high - 1.2, v * wide, { size: [undefined, b.between(8, 11), undefined], turn: b.rng() * 6, seen: 0, shade: GRAY }); }
}
/** A window in the slope, this way round from the door. */
export function window(b: Raise, a: number, wide = 1, high = 1, big = b.between(0.92, 1.12)) {
  const s = onSlope(HOUSE, a, 3.4 / high), at = b.from(s.x * wide, 0, s.z * wide, s.turn);
  at.put('turf-brow', GRASS, 0, 0, 0, { size: [24 * big, 8.5 * big, undefined], seen: 0 }).put('frame-window', STONE, 0, 1.9, 0, { size: [8.9 * big, 6.75 * big, undefined], shade: GRAY * 1.16, seen: 3 }).put('pane', DARK, 0, 1.9, 0.12, { size: [6.2 * big, 5.4 * big, undefined], seen: 3, shade: 0.75 }).put('twig', SUNG, 0, 1.9, 0.16, { size: [6.2 * big, 5.4 * big, undefined], seen: 1.5, shade: 1.25 });
}
/** The Elders' hall: a hill, for all practical purposes. */
export function hall(b: Raise) {
  const g = HALL;
  b.put('earth-hall', GRASS, 0, 0, 0, { seen: 0 }).put('grass-hall', GRASS, 0, 0, 0, { seen: 2.5, shade: 1.1 });
  [FLOWERS[0], FLOWERS[1], FLOWERS[2]].forEach((dye, k) => b.put(`flowers-hall-${k}`, dye, 0, 0, 0, { seen: 7, shade: 1.08 }));
  b.put('mouth-hall', STONE, 0, 0, 0, { seen: 0, shade: GRAY }).put('steps-hall', STONE, 0, 0, (g.foot + g.top) / 2, { seen: 0, shade: GRAY * 1.1 });
  b.put('yard', STONE, 0, 0.1, g.face + 5.5, { size: [g.half * 2, undefined, 11.5], shade: GRAY * 1.05, seen: 0 });
  b.put('tread-hall', LANE, 0, 0, 0, { seen: 0, shade: TROD }).from(0, 0, g.face).put('frame-hall', STONE, 0, 0, 3.8, { shade: GRAY * 1.16, seen: 0 }).put('door-hall', SUNG, 0, 0, 3.85, { seen: 0, shade: 1.15 });
}

/** A Great Tree. `big` is 1 for one that is twenty paces through and six hundred feet tall. */
export function greatTree(b: Raise, x: number, z: number, big = 1) {
  const at = b.from(x, 0, z, b.rng() * 6.283), up = 356 * big, leaf = b.between(0.94, 1.1), s = (w: number, h: number, d: number): [number, number, number] => [w * big, h * big, d * big];
  at.put('wild-great-trunk', 'trunk', 0, 0, 0, { size: s(84, 356, 84), seen: 0 }).put('wild-great-bark', 'trunk', 0, 0, 0, { size: s(84, 356, 84), seen: 2 });
  at.put('wild-great-limbs', 'trunk', 0, up, 0, { size: s(350, 200, 350), seen: 0 }).put('wild-great-boughs', 'trunk', 0, up, 0, { size: s(350, 200, 350), seen: 6 });
  for (let i = 0; i < 9; i++) { const a = ((i + 0.3 * (at.rng() - 0.5)) / 9) * 6.283, r = 76 * big; at.from(-Math.sin(a) * r, 0, Math.cos(a) * r, a).put('wild-great-root', 'trunk', 0, 0, 0, { size: s(28 * (at.rng() < 0.5 ? 1 : 1.2), 6, 100), seen: 0 }); }
  for (const [n, r, y, w, h, shade] of [[13, 168, 4, 118, 62, 0.94], [10, 120, 50, 126, 74, 1.02], [6, 66, 94, 128, 82, 1.1], [1, 0, 138, 146, 88, 1.16]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + 0.35 * at.rng() + n * 0.1) / n) * 6.283, k = at.between(0.9, 1.14);
    const bough = at.from(r * big * Math.cos(a), up + (y + at.between(-10, 10)) * big, r * big * Math.sin(a), at.rng() * 6), how = { size: s(w * k, h, w * k), shade: shade * leaf * 1.15 };
    bough.put('wild-great-leaves', GREAT, 0, 0, 0, { ...how, seen: 0 }).put('wild-great-sprays', GREAT, 0, 0, 0, { ...how, seen: 2.6 });
  }
}
/** An ordinary tree, `high` feet tall: oak, beech, paperbark or pine. */
export function tree(b: Raise, x: number, z: number, high: number, kind: 'oak' | 'beech' | 'paperbark' | 'pine' = b.pick(['oak', 'oak', 'oak', 'beech', 'beech', 'beech', 'paperbark', 'pine'])) {
  const at = b.from(x, 0, z, b.rng() * 6.283), thin = kind === 'paperbark' ? 0.5 : kind === 'pine' ? 0.55 : 1, k = high / 80, leaf = at.between(0.9, 1.12);
  at.put('wild-trunk', kind === 'paperbark' ? WHITE : 'trunk', 0, 0, 0, { size: [9 * k * thin * 1.15, high * 0.62, 9 * k * thin * 1.15], seen: 0, shade: kind === 'beech' ? 1.25 : 1 });
  if (kind === 'pine') at.put('wild-pine', PINE, 0, high * 0.02, 0, { size: [26 * k, high * 0.9, 26 * k], seen: 0, shade: leaf });
  else { const w = high * (kind === 'oak' ? 0.72 : kind === 'beech' ? 0.6 : 0.42); at.put('wild-crown', kind === 'oak' ? OAK : kind === 'beech' ? BEECH : GRASS, 0, high * 0.4, 0, { size: [w, high * 0.6, w], seen: 0, shade: leaf * (kind === 'paperbark' ? 1.2 : 1) }); }
}
export const ferns = (b: Raise, x: number, z: number, n = 3) => { for (let i = 0; i < n; i++) b.put('wild-fern', BEECH, x + b.between(-7, 7), 0, z + b.between(-7, 7), { turn: b.rng() * 6, seen: 1.5, shade: b.between(0.9, 1.15) }); };
/** A path through points, in lengths of trodden earth that lap over each other. */
export function path(b: Raise, pts: readonly (readonly [number, number])[], wide = 10) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 24));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; b.put('path', LANE, ax + (bx - ax) * t, 0.03 * (k % 2), az + (bz - az) * t, { size: [wide, undefined, (l / n) * 1.16], shade: TROD, turn: Math.atan2(-(bx - ax), bz - az), seen: 0 }); }
  }
}
export { HALL, HOUSE, GRASS };
