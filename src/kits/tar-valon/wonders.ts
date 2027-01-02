// What stands in Tar Valon's squares, and its houses like shells, waves and cliffs. Each function builds one of them about its
// own middle with its front to +z. settlements/tower-grounds.ts stands them all over the city.
import { Biome } from '../../contracts';
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { bench } from '../andor/palace-build';
import { book, lamp } from './build';
import { GILT } from './free-hand';
import { looks, WAVE, wave } from './library-parts';
import { PAVING, POOL, REDSTONE, WHITE } from './mats';
import { cliff, SHELL } from './wonder-parts';

const TAU = Math.PI * 2, SAND: Mat = `stone|${Biome.Beach}`;
const statue = (b: Raise, x: number, y: number, z: number, k: number, turn = 0, mat: Mat = WHITE) => b.put('statue', mat, x, y, z, { size: [6 * k, 13 * k, 6 * k], turn, seen: 7 * k, shade: 1.08 });
const pool = (b: Raise, x: number, z: number, wide: number) => b.put('basin', WHITE, x, 0, z, { size: [wide, 3, wide], seen: 0 }).put('water', POOL, x, 1.9, z, { size: [wide * 0.86, undefined, wide * 0.86], seen: 0 });
const ring = (n: number, r: number, each: (x: number, z: number, a: number, i: number) => void) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; each(r * Math.sin(a), r * Math.cos(a), -a, i); } };

/** A column a hundred and fifty feet high with somebody on top whom few could name. */
export function pillar(b: Raise) { b.put('great-column', WHITE, 0, 0, 0, { seen: 0 }); statue(b, 0, 145.2, 0, 1.9); ring(4, 26, (x, z, a) => bench(b, x, z, a)); }
/** Two queens' worth of water: bowls that run over, with horses coming out of the basin. */
export function horses(b: Raise) {
  pool(b, 0, 0, 62 / 1.15); b.put('fountain-bowls', WHITE, 0, 0.6, 0, { size: [26, 22, 26], seen: 0 }).put('fountain-falls', WATER, 0, 0.6, 0, { size: [26, 22, 26], seen: 3, shade: 1.2 });
  ring(4, 15, (x, z, a) => { const h = b.from(x, -1, z, a), k = 0.5; h.put('surf-horse', WHITE, 0, 0, 0, { size: [13 / 1.4, 37 / 1.4, 36 / 1.4], seen: 0, shade: 1.03 }).put('surf-mane', WHITE, 0, 0, 0, { size: [10 / 1.4, 36 / 1.4, 30 / 1.4], seen: 8, shade: k + 0.58 }); });
}
/** A woman in old-fashioned armour and the men who stood round her. */
export function queen(b: Raise) {
  b.put('box', WHITE, 0, -0.5, 0, { size: [44, 2.5, 44], seen: 0 }).put('box', WHITE, 0, 2, 0, { size: [34, 7, 34], seen: 0, shade: 0.96 }).put('box', WHITE, 0, 9, 0, { size: [37, 1.4, 37], seen: 0, shade: 1.04 }).put('box', WHITE, 0, 10.4, 0, { size: [11, 8, 11], seen: 0, shade: 0.97 });
  statue(b, 0, 18.4, 0, 2); ring(3, 11.5, (x, z, a) => statue(b, x, 10.4, z, 1.45, a)); ring(4, 29, (x, z, a) => bench(b, x, z, a));
}
/** The Flame of Tar Valon, thirty feet of it, over still water. */
export function flame(b: Raise) { pool(b, 0, 0, 44); b.put('pedestal', WHITE, 0, 0, 0, { size: [15, 9, 15], seen: 0 }).put('great-flame', WHITE, 0, 9, 0, { seen: 0, shade: 1.06 }); ring(8, 30, (x, z, a, i) => { if (i % 2) bench(b, x, z, a); }); }
/** Birds that leave a pillar one after the other. */
export function birds(b: Raise, mat: Mat = GILT) { b.put('pedestal', WHITE, 0, 0, 0, { size: [14, 30, 14], seen: 0 }); b.put('pedestal', WHITE, 0, 29, 0, { size: [8, 22, 8], seen: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.35, r = 9 - i * 1.2, k = 0.75 + 0.06 * i; b.from(r * Math.cos(a), 24 + i * 8.5, r * Math.sin(a), a).put('marble-bird', mat, 0, 0, 0, { size: [34 * k, 31 * k, 24 * k], seen: 0, shade: 1.05 }); } ring(4, 22, (x, z, a) => bench(b, x, z, a)); }
/** Three fish that stand on their tails in a pool and spout. */
export function fishes(b: Raise) { pool(b, 0, 0, 40); ring(3, 6.4, (x, z, a) => b.from(x, 1.2, z, a + Math.PI / 2).put('stone-fish', WHITE, 0, 0, 0, { size: [7, 13, 7], seen: 0, shade: 1.06 })); b.put('pedestal', WHITE, 0, 0, 0, { size: [8, 16, 8], seen: 0 }); statue(b, 0, 16, 0, 1.1); ring(8, 27, (x, z, a, i) => { if (!(i % 2)) bench(b, x, z, a); }); }
export const MONUMENTS = [pillar, horses, flame, birds, fishes, queen] as const;

const light = (at: Raise, mat: Mat, y: number, k = 1) => at.put('lid-window', mat, 0, y, 0.4, { size: [6 * k, 7.6 * k, 11], seen: 4, shade: 0.98 }).put('lid-pane', 'wood', 0, y + 0.45, 0.4, { size: [3.9 * k, 6.1 * k, undefined], seen: 3 });
const way = (at: Raise, mat: Mat, k = 1) => at.put('portal', mat, 0, 0.6, 0, { size: [10 * k, 13.6 * k, 1.5], shade: 1.02 }).put('door-arched', 'wood', 0, 0.6, 0.15, { size: [5.9 * k, 12 * k, undefined], shade: 1.1 }).put('steps', mat, 0, -0.4, 0.3, { size: [6.6 * k, 1.1, 2.9] });
/** A sea snail's shell of four turns, as high as ten storeys. The street door is in its mouth. */
export function snail(b: Raise, mat: Mat = WHITE) {
  b.put('snail-house', mat, 0, 0, 0, { seen: 0 });
  const { turns, each, R, r, mid, tip } = SHELL;
  for (const [y, from, to, n] of [[11, 0.72, 0.965, 9], [25, 0.72, 0.965, 9], [39, 0.73, 0.9, 6], [0, 0.44, 0.69, 7], [0, 0.17, 0.4, 5]] as const) for (let i = 0; i < n; i++) { // rows in the wall, and one in each turn above it
    const u = from + ((to - from) * (i + 0.5)) / n, g = each ** ((1 - u) * turns), high = mid * g + tip * (1 - g), up = y || high + 2, s = up < high ? (up - high) / (high + 1) : (up - high) / (r * g), a = (u - 1) * turns * TAU; if (Math.abs(s) > 0.8) continue;
    const out = R * g + r * g * Math.sqrt(1 - s * s) ** (up < high ? 0.55 : 0.9) - 1; light(b.from(out * Math.cos(a), 0, out * Math.sin(a), Math.atan2(-Math.cos(a), Math.sin(a))), mat, up - 4, y ? 1 : 0.9);
  }
  way(b.from(SHELL.R, 0, 0.8), mat, 1.01);
}
/** A hall under half of a great scallop. */
export function scallop(b: Raise, mat: Mat = WHITE) { b.put('fan-house', mat, 0, 0, 0, { seen: 0 }).put('fan-front', WHITE, 0, 0, 0, { seen: 0 }).put('fan-glass', 'wood', 0, 0, 0, { seen: 9 }); way(b.from(0, 0, 24.1), WHITE, 0.8); b.put('strip', PAVING, 0, 0, 38, { size: [120, 0.16, 26], seen: 0 }); for (const s of [-1, 1]) lamp(b.from(s * 3.6, 0, 25.2), 0, 7); }
/** A house of stone that wind seems to have carved, bed by bed, with its windows in the hollows. */
export function carved(b: Raise, mat: Mat = SAND) { b.put('terrace-cliff', mat, 0, 0, 0, { seen: 0 }).put('cliff-hollows', 'wood', 0, 0, 0, { seen: 24 }); for (const a of [Math.PI / 2, -Math.PI / 2, 0.3]) { const p = cliff(a, 0.03), q = cliff(a, 0.1); way(b.from((Math.max(Math.abs(p[0]), Math.abs(q[0])) + 0.6) * Math.sign(p[0] || 1) * (Math.abs(Math.cos(a)) < 0.01 ? 0 : 1), 0, (Math.max(Math.abs(p[2]), Math.abs(q[2])) + 0.6) * Math.sign(p[2]), Math.atan2(-Math.cos(a), Math.sin(a))), mat, 1.01); } }
/** Two waves, one about to break over the other, with people living in them. */
export function breakers(b: Raise, mat: Mat = WHITE) {
  for (const [z, turn, k] of [[-34, 0.06, [0.62, 0.66, 0.5]], [26, -0.07, [0.52, 0.46, 0.44]]] as const) {
    const at = b.from(0, 0, z, turn), size = [(WAVE.long / 3) * k[0], WAVE.high * k[1], WAVE.deep * k[2]] as const; for (let c = 0; c < 3; c++) at.put(`terrace-breaker-0${c}`, mat, ((c - 1) * WAVE.long * k[0]) / 3, 0, 0, { size, seen: 0, shade: 1.02 }).put(`streaks-0${c}`, mat, ((c - 1) * WAVE.long * k[0]) / 3, 0, 0, { size, seen: 30, shade: 0.72 });
    for (const [v, n] of [[0.1, 9], [0.2, 7], [0.29, 5], [0.9, 7]] as const) for (let i = 0; i < n; i++) { const u = 0.5 + ((i + 0.5) / n - 0.5) * 0.6, p = looks(0, u, v); if (wave(0, u, 0.4)[1] < 50 || (v > 0.5 && i === 3)) continue; light(at.from(p.at[0] * k[0], 0, p.at[2] * k[2], p.turn), mat, Math.max(2, p.at[1] * k[1] - 3.5), 0.85); }
    const p = looks(0, 0.5, 0.985); way(at.from(p.at[0] * k[0], 0, p.at[2] * k[2] + 0.4, p.turn), WHITE, 1);
  }
}
/** What Ogier made where nobody told them what to make, with the stones it may be of. */
export const ONE_OFFS: readonly (readonly [build: (b: Raise, mat: Mat) => void, mats: readonly Mat[]])[] = [[snail, [WHITE, SAND]], [scallop, [WHITE, GILT, REDSTONE]], [carved, [SAND, WHITE]], [breakers, [WHITE, SAND]]];

const guess = (what: string, why: string): Say => ({ what, basis: 'guess', why }), OGIER: Say = { what: 'Ogier built it, and nobody told them what to make.', basis: 'book', src: book('NS', 4, ['TDR', 11]) };
export const wonders: readonly Building[] = [
  { id: 'tar-valon-squares', name: 'What stands in Tar Valon’s squares', place: 'tar-valon', ground: [330, 220], sign: null,
    says: [
      { what: 'Wherever streets cross or open into a square there is a fountain, a monument or a statue. Some stand on columns as high as a tower.', basis: 'book', src: book('TDR', 11) },
      { what: 'Some of the plinths are fifty paces tall.', basis: 'book', src: book('NS', 4) },
      { what: 'The woman with three men about her is Eleyan al’Landerin with her Warders. She stands in the south-west of the city.', basis: 'book', src: book('TGS', 26) },
      guess('Who or what the others show.', 'No book tells of them one by one.'),
      guess('Here six of them stand side by side.', 'In the city they are spread over its squares.'),
    ],
    build(b) { b.put('strip', PAVING, 0, 0, 0, { size: [326, 0.16, 216], seen: 0 }); MONUMENTS.forEach((m, i) => m(b.from(-110 + (i % 3) * 110, 0, i < 3 ? -54 : 54, 0))); } },
  ...([['tar-valon-snail-house', 'The house like a sea snail', snail, 'a sea snail’s shell', [170, 170]], ['tar-valon-scallop-hall', 'The hall under a scallop', scallop, 'a great scallop', [170, 130]], ['tar-valon-wind-cliff', 'The house like a cliff', carved, 'a cliff that the wind has carved', [190, 160]], ['tar-valon-breakers', 'The houses like breakers', breakers, 'two waves about to break', [230, 210]]] as const).map(([id, name, make, like, ground]): Building => ({
    id, name, place: 'tar-valon', ground, sign: null,
    says: [{ what: `Among the city’s buildings are some like shells, some like breaking waves and some like cliffs that wind has shaped. This one is like ${like}.`, basis: 'book', src: book('TDR', 11, ['TSR', 1]) }, OGIER, guess('Where its doors and windows are, how large it is, and who lives in it.', 'The books only name the likeness.')],
    build(b) { make(b); },
  })),
];
