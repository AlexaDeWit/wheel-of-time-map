// What a harbour needs besides its ships, for any kit that spreads it into its parts: timber piers, cranes, bollards, cargo.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { palaces } from '../cairhien/palace-parts';
import { parts as ghealdan } from '../ghealdanin/parts';
import { parts as tarValon } from '../tar-valon/parts';
import type { Forms, Raise } from '../format';
import { chance, type Model, type V } from '../model';

/** How high a pier's boards lie over the water. */
export const DECK = 8;
function pier(m: Model, rich: boolean) { // 16 along x by 20 across, on round piles
  const n = rich ? 14 : 1;
  for (let i = 0; i < n; i++) { const a = -8 + (16 * i) / n; m.at(rich ? 0.92 + 0.22 * chance(i, 3) : 1.02).box(a, DECK - 0.5, -10, a + 16 / n - (rich ? 0.1 : 0), DECK, 10, rich ? '' : 'lr'); }
  for (const z of rich ? [-8.6, 0, 8.6] : [-8.6, 8.6]) m.at(0.72).box(-8, DECK - 1.6, z - 0.6, 8, DECK - 0.5, z + 0.6, 'lrt');
  for (const s of [-1, 1]) for (const x of [-5.4, 2.6]) { const top = DECK + (x < 0 ? 2.6 : -0.5); m.lathe(rich ? [[0.75, -3], [0.7, 1.5], [0.62, top], [0, top + 0.2]] : [[0.72, -3], [0.64, top]], rich ? 9 : 3, [0.42, 0.85, 1.2], x, s * 10.4); if (rich) m.at(0.6).beam([x, 0.6, s * 10], [x, DECK - 1.4, -s * 2], 0.4, 0.5); }
}
/** Sixteen feet of a stone dock, 24 across: big facing stones, a coping, and slabs on top. */
function dock(m: Model, rich: boolean) {
  m.at(0.8).box(-8, -3, -11.6, 8, DECK - 0.9, 11.6, 'lrt');
  if (rich) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = -8 + (i * 16) / 3, y = 0.1 + j * 2.33; m.at(0.72 + 0.24 * chance(i + 3 * j, s + 5)).box(a + 0.1, y, s > 0 ? 11.5 : -11.85, a + 16 / 3 - 0.1, y + 2.2, s > 0 ? 11.85 : -11.5, 'lr'); }
  for (let i = 0; i < (rich ? 4 : 1); i++) for (let j = 0; j < (rich ? 4 : 1); j++) { const u = 16 / (rich ? 4 : 1), v = 20 / (rich ? 4 : 1), g = rich ? 0.07 : 0; m.at(rich ? 0.94 + 0.16 * chance(i, j + 9) : 1.02).box(-8 + i * u + g, DECK - 0.9, -10 + j * v + g, -8 + (i + 1) * u - g, DECK, -10 + (j + 1) * v - g, 'b'); }
  for (const s of [-1, 1]) m.at(0.9).box(-8, DECK - 0.9, s > 0 ? 9.9 : -12, 8, DECK + 0.25, s > 0 ? 12 : -9.9);
}
/** A roof on posts over sixteen feet of a pier, ridge along x. */
function roofing(m: Model, rich: boolean) {
  for (const s of [-1, 1]) m.at(0.8).box(-7.6, 0, s * 8.4 - 0.45, -6.7, 13, s * 8.4 + 0.45, rich ? '' : 'b');
  for (const s of [-1, 1]) for (let i = 0, n = rich ? 5 : 1; i < n; i++) { // laps of boards, seen from above and from below
    const z0 = 12 * (1 - i / n), z1 = 12 * (1 - (i + 1) / n), y0 = 18.4 - z0 / 2 + (rich ? 0.25 : 0), y1 = 18.4 - z1 / 2, p: V[] = [[-8, y0, s * z0], [8, y0, s * z0], [8, y1, s * z1], [-8, y1, s * z1]], q = [...p].reverse();
    for (const [on, tone] of [[s > 0 ? p : q, rich ? 0.86 + 0.07 * i : 1], [s > 0 ? q : p, 0.6]] as const) m.at(tone).quad(on[0], on[1], on[2], on[3]);
  }
}
const SACK: Mat = `sail|${Biome.City}`;
const sheet = (m: Model) => m.at(1).box(-0.5, 0, -0.5, 0.5, 1, 0.5, 'b');
export const harbour: Forms = {
  /** Open water. It was there before the people, and a ruin keeps whatever is wild. */
  'wild-water': { size: [1, 1, 1], stretch: Infinity, fine: sheet, plain: sheet },
  'pier-deck': { size: [16, DECK + 2.8, 22.4], stretch: [1.4, 1.2, 1.4], fine: (m) => pier(m, true), plain: (m) => pier(m, false) },
  'dock-stone': { size: [16, DECK + 3.25, 24], stretch: [1.4, 1.2, 2], keep: 0.4, fine: (m) => dock(m, true), plain: (m) => dock(m, false) },
  'pier-roof': { size: [16, 18.4, 24], stretch: 1.4, keep: 0.3, fine: (m) => roofing(m, true), plain: (m) => roofing(m, false) },
  crane: palaces.crane, bollard: palaces.bollard, crates: ghealdan.crates, sacks: { ...tarValon.sacks, stretch: 2 },
};
/** A pier that runs from x = 0 out to `long`, its boards DECK over the water. Returns the frame on its boards. */
export function pierOut(b: Raise, long: number, mat: Mat, { crane = long - 30, load = true, shade = 1, part = 'pier-deck', wide, wood = mat }: { crane?: number | null; load?: boolean; shade?: number; part?: 'pier-deck' | 'dock-stone'; wide?: number; /** Of casks, crates and the crane. */ wood?: Mat } = {}): Raise {
  b.from(long / 2, 0, 0).bays(part, mat, long, 0, { seen: 0, shade, size: [undefined, undefined, wide] });
  const top = b.from(0, DECK, 0);
  if (crane !== null) top.from(crane, 0, 2, Math.PI / 2).put('crane', wood, 0, 0, 0, { size: [9, 30, 26], seen: 0, shade: shade * 0.9 });
  if (load) for (let i = 0, x = 18; x < long - 46; x += b.between(26, 44), i++) { const z = (i % 2 ? 1 : -1) * 5.4; if (i % 3 === 2) top.put('sacks', SACK, x, 0, z); else if (i % 3) for (const d of [0, 2.5, 5]) top.put('barrel', wood, x + d, 0, z + (d === 2.5 ? 0.8 : 0), { shade: 1.1 }); else top.put('crates', wood, x, 0, z - 2, { shade: 1.05 }); }
  for (let x = 10; x < long; x += 48) for (const s of [-1, 1]) top.put('bollard', DARK, x, 0, s * 8.8, { size: [2.2, 3, 2.2], seen: 3 });
  return top;
}
