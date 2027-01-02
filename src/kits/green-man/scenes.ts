// The heart of the Green Man's garden: the clearing before the arch, as Rand and the others find it, and as they leave it. Here it
// is on level ground. src/layers/settlements/green-mans-garden.ts lays it out on the map, with the hill and the cliff.
import type { Building, Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { BANK, PIT } from './parts';
import { BARK, BELL, CHAR, CRIMSON, FUNGUS, GOLDEN, NUT, ROSE, RUSSET, STAR, TURF, WHITE } from './stuffs';

const TAU = Math.PI * 2;
/** Feet from the middle of the clearing to where the arch stands, which looks south, and how wide the clearing is. */
export const ARCH_Z = -128, CLEAR = 150;
/** Where the Green Man stands, and then his oak. It fills half the clearing, and the arch stays free. */
export const KEEPER = [-34, 24] as const;
/** Where fire came up, and what is left of Balthamel. */
export const BURNT = [92, -62] as const, HEAP = [-4, 92] as const;
/** The oak reaches this far on every side, and this far out the grass stays green. */
export const OAK = { high: 108, half: 89, green: 62 } as const;

/** The arch in its bank, with a sweetberry bush beside it and the dark way in. */
export function arch(b: Raise, state: 'whole' | 'bare' | 'lost') {
  const at = b.apart(0, ARCH_Z);
  at.put('eye-bank', state === 'lost' ? RUSSET : TURF, 0, 0, -1.6, { seen: 0, shade: state === 'whole' ? 1 : 0.9 }).put('eye-arch', WHITE, 0, 0, 0, { seen: 0, shade: 1.14 }).put('eye-way', WHITE, 0, 0.1, -2.4, { seen: 0 }).put('eye-sign', WHITE, 0, 20.1, 2.85, { seen: 1.5 });
  const bush = at.from(13.6, 0, 4.4);
  if (state !== 'lost') bush.put('bush', state === 'whole' ? TURF : RUSSET, 0, 0, 0, { seen: 0 });
  if (state === 'whole') bush.put('bush-berries', CRIMSON, 0, 0, 0, { seen: 2 });
}
/** He waits for his guests with a hand held out. */
export function keeper(b: Raise, x: number, z: number, turn: number) {
  b.apart(x, z, turn).put('keeper-body', TURF, 0, 0, 0, { seen: 0, shade: 0.95 }).put('keeper-leaves', TURF, 0, 0, 0, { seen: 0, shade: 1.3 }).put('keeper-hair', TURF, 0, 0, 0, { seen: 0, shade: 1.6 }).put('keeper-bark', BARK, 0, 0, 0, { seen: 0, shade: 1.5 }).put('keeper-eyes', NUT, 0, 0, 0, { seen: 1 });
}
/** An apple tree in flower. On some of them roses have climbed as high as the blossom. */
export function apple(b: Raise, x: number, z: number, high: number, { rose = false, bloom = true } = {}) {
  const at = b.apart(x, z), wide = high * 1.18;
  at.tree(0, 0, high, bloom ? { bloom: [STAR, 1.05], wide } : { kind: 'fruit', wide });
  if (rose && bloom) at.put('crown-bloom-roses', CRIMSON, 0, 0, 0, { size: [wide, high, wide], turn: b.parts.at(-1)!.turn, seen: 4 });
}
/** A patch of flowers in the grass. */
export const patch = (b: Raise, x: number, z: number, mat: Mat, k = 1) => b.apart(x, z, x * 0.7).put('meadow-stars', mat, 0, 0, 0, { size: [12 * k, 1.6, 12 * k], seen: 4, shade: mat === ROSE ? 1.25 : 1 });
/** A wildrose bush: its leaves, and pink or red petals over them. */
export const wildrose = (b: Raise, x: number, z: number, mat: Mat, k = 1, bloom = true) => { const at = b.apart(x, z, z), size = [7 * k, 5 * k, 7 * k] as const; at.put('bush', bloom ? TURF : RUSSET, 0, 0, 0, { size, seen: 0, shade: bloom ? b.between(0.72, 0.92) : 0.85 }); if (bloom) at.put('bush-bloom', mat, 0, 0, 0, { size: [7.6 * k, 5.6 * k, 7.6 * k], seen: 4, shade: mat === ROSE ? 1.25 : 1 }); };
/** The ring of grass and flowers round the foot of the oak, and the oak. `sung`: Loial's song has put the crimson and the white back into it. */
export function oak(b: Raise, state: 'new' | 'sung') {
  const at = b.apart(KEEPER[0], KEEPER[1]);
  at.tree(0, 0, OAK.high, { kind: 'ancient-oak', shade: state === 'sung' ? 1.06 : 1 });
  for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + b.between(-0.05, 0.05), r = b.between(30, OAK.green - 9); b.apart(KEEPER[0] + r * Math.cos(a), KEEPER[1] + r * Math.sin(a), a).put('meadow-tufts', TURF, 0, 0, 0, { size: [15, 1.5, 15], seen: 4, shade: b.between(0.95, 1.15) }); if (i % 2) patch(b, KEEPER[0] + (r + 2) * Math.cos(a), KEEPER[1] + (r + 2) * Math.sin(a), i % 4 === 1 ? STAR : CRIMSON, b.between(0.75, 1.1)); }
}
export function burnt(b: Raise) {
  b.apart(BURNT[0], BURNT[1], 0.4).put('fire-pit', CHAR, 0, 0, 0, { seen: 0 });
  b.apart(HEAP[0], HEAP[1]).put('fungus-heap', FUNGUS, 0, 0, 0, { seen: 0, shade: 1.15 });
}
/** Fallen leaves, deepest where the wood begins. */
export function litter(b: Raise, many: number, far: number, free: (x: number, z: number) => boolean) {
  for (let i = 0; i < many; i++) { const a = i * 2.39996, r = far * Math.sqrt((i + 0.5) / many), x = r * Math.cos(a), z = r * Math.sin(a); if (!free(x, z)) continue; const k = b.between(0.8, 1.9) * (0.6 + 0.5 * (r / far)); b.apart(x, z, i).put(i % 3 ? 'leaf-drift' : 'leaf-scatter', i % 2 ? GOLDEN : RUSSET, 0, 0, 0, i % 3 ? { size: [17 * k, 2 * Math.min(1.1, k), 13 * k], seen: 5, shade: b.between(0.72, 1) } : { seen: 5, shade: b.between(0.8, 1.05) }); }
}
/** Feet that nothing else may stand on: before the arch, in the pit, and under what is there already. */
export const taken = (x: number, z: number) => Math.hypot((x - BURNT[0]) / 1.2, z - BURNT[1]) < PIT + 8 || Math.hypot(x - HEAP[0], z - HEAP[1]) < 7 || (Math.abs(x) < 13 && z < ARCH_Z + 46 && z > ARCH_Z - 8) || (z < ARCH_Z + 1 && Math.abs(x) < BANK.half);

/** The flowers and blossoming trees round the clearing. `bloom` is over by the last morning, but for a few at its edge. */
export function meadow(b: Raise, state: 'whole' | 'bare') {
  const live = state === 'whole';
  for (let i = 0; i < (live ? 64 : 9); i++) { const a = live ? i * 2.39996 : 0.4 + i * 0.72, r = live ? 22 + 122 * Math.sqrt((i + 0.5) / 64) : 138 + 9 * Math.sin(i * 3), x = r * Math.cos(a), z = r * Math.sin(a); if (!taken(x, z) && Math.hypot(x - KEEPER[0], z - KEEPER[1]) > 9) patch(b, x, z, [BELL, STAR, ROSE, BELL, CRIMSON][i % 5], b.between(0.8, 1.5)); }
  for (const [i, [x, z, k]] of ([[-72, -88, 1.25], [66, -104, 1.1], [-118, -28, 1.35], [126, 24, 1.3], [-104, 74, 1.1], [84, 108, 1.4], [20, 138, 1.15], [-52, 130, 1.3], [40, -112, 0.95], [-34, -116, 1]] as const).entries()) wildrose(b, x, z, i % 3 === 1 ? CRIMSON : ROSE, k, live);
  for (const [i, [x, z, h]] of ([[-112, -92, 23], [118, -100, 21], [-148, 20, 25], [150, -18, 24], [-120, 118, 22], [128, 96, 26], [44, 160, 23], [-28, 168, 24]] as const).entries()) apple(b, x, z, h, { rose: i % 2 === 0, bloom: live });
}

const EOTW = (...chs: number[]) => chs.map((ch) => ({ book: 'EotW' as const, ch }));
const ARCH_SAYS: Say[] = [
  { what: 'A tall arch of plain white stone opens in the side of a hill. Its keystone bears the old sign of the Aes Sedai, a circle parted by a winding line, with one half rough and the other smooth. Behind it a passage goes gently down to the Eye of the World.', basis: 'book', src: EOTW(50) },
];
export const garden: Building = {
  id: 'green-mans-garden', name: 'The Green Man’s garden', place: 'eye-of-the-world', ground: [350, 380], sign: null,
  says: [
    ...ARCH_SAYS,
    { what: 'The Green Man has the shape of a man and is made of vines and leaves, with grass for hair and hazelnuts for eyes. He stands as far over an Ogier as an Ogier does over people. A brown scar runs up his cheek and over his head.', basis: 'book', src: EOTW(49) },
    { what: 'Roses climb in among the apple blossom, and there is a sweetberry bush beside the arch.', basis: 'book', src: EOTW(50) },
    { what: 'How high the arch is, and where each tree and flower stands.', basis: 'guess', why: 'The book gives no measure for the arch but that it is tall.' },
  ],
  build(b) { arch(b, 'whole'); keeper(b, KEEPER[0], KEEPER[1], -0.55); meadow(b, 'whole'); },
};
export const greatOak: Building = {
  id: 'green-mans-oak', name: 'The Green Man’s oak', place: 'eye-of-the-world', ground: [350, 380], sign: null,
  says: [
    { what: 'Where the Green Man fell an oak stands that looks five hundred years old. Its trunk is as big round as a house, and it fills half the clearing.', basis: 'book', src: EOTW(50, 52) },
    { what: 'A ring of flowers and grass is left round its foot. Loial has sung to it, so that the Blight can’t have it.', basis: 'book', src: EOTW(53) },
    { what: 'Across the clearing gapes the blackened pit that Moiraine opened under Aginor. A heap of fungus and small plants is all there is of Balthamel.', basis: 'book', src: EOTW(50, 52) },
    { what: 'Where in the clearing each of them is.', basis: 'guess', why: 'The book only says what is there.' },
  ],
  build(b) { arch(b, 'bare'); oak(b, 'sung'); burnt(b); meadow(b, 'bare'); litter(b, 60, CLEAR, (x, z) => !taken(x, z) && Math.hypot(x - KEEPER[0], z - KEEPER[1]) > OAK.green + 6); },
};
