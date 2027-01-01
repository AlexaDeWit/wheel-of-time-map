// What a harbour needs besides its ships, for any kit that spreads it into its parts: timber piers, cranes, bollards, cargo.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { palaces } from '../cairhien/palace-parts';
import { parts as ghealdan } from '../ghealdanin/parts';
import { parts as tarValon } from '../tar-valon/parts';
import type { Forms, Raise } from '../format';
import { chance, type Model } from '../model';

/** How high a pier's boards lie over the water. */
export const DECK = 8;
function pier(m: Model, rich: boolean) { // 16 along x by 20 across, on round piles
  const n = rich ? 14 : 1;
  for (let i = 0; i < n; i++) { const a = -8 + (16 * i) / n; m.at(rich ? 0.92 + 0.22 * chance(i, 3) : 1.02).box(a, DECK - 0.5, -10, a + 16 / n - (rich ? 0.1 : 0), DECK, 10, rich ? '' : 'lr'); }
  for (const z of rich ? [-8.6, 0, 8.6] : [-8.6, 8.6]) m.at(0.72).box(-8, DECK - 1.6, z - 0.6, 8, DECK - 0.5, z + 0.6, 'lrt');
  for (const s of [-1, 1]) for (const x of [-5.4, 2.6]) { const top = DECK + (x < 0 ? 2.6 : -0.5); m.lathe(rich ? [[0.75, -3], [0.7, 1.5], [0.62, top], [0, top + 0.2]] : [[0.72, -3], [0.64, top]], rich ? 9 : 3, [0.42, 0.85, 1.2], x, s * 10.4); if (rich) m.at(0.6).beam([x, 0.6, s * 10], [x, DECK - 1.4, -s * 2], 0.4, 0.5); }
}
const SACK: Mat = `sail|${Biome.City}`;
const sheet = (m: Model) => m.at(1).box(-0.5, 0, -0.5, 0.5, 1, 0.5, 'b');
export const harbour: Forms = {
  /** Open water. It was there before the people, and a ruin keeps whatever is wild. */
  'wild-water': { size: [1, 1, 1], stretch: Infinity, fine: sheet, plain: sheet },
  'pier-deck': { size: [16, DECK + 2.8, 22.4], stretch: [1.4, 1.2, 1.4], fine: (m) => pier(m, true), plain: (m) => pier(m, false) },
  crane: palaces.crane, bollard: palaces.bollard, crates: ghealdan.crates, sacks: tarValon.sacks,
};
/** A pier that runs from x = 0 out to `long`, its boards DECK over the water. Returns the frame on its boards. */
export function pierOut(b: Raise, long: number, mat: Mat, { crane = long - 30, load = true, shade = 1 }: { crane?: number | null; load?: boolean; shade?: number } = {}): Raise {
  b.from(long / 2, 0, 0).bays('pier-deck', mat, long, 0, { seen: 0, shade });
  const top = b.from(0, DECK, 0);
  if (crane !== null) top.from(crane, 0, 2, Math.PI / 2).put('crane', mat, 0, 0, 0, { size: [9, 30, 26], seen: 0, shade: shade * 0.9 });
  if (load) for (let i = 0, x = 18; x < long - 46; x += b.between(26, 44), i++) { const z = (i % 2 ? 1 : -1) * 5.4; if (i % 3 === 2) top.put('sacks', SACK, x, 0, z); else if (i % 3) for (const d of [0, 2.5, 5]) top.put('barrel', mat, x + d, 0, z + (d === 2.5 ? 0.8 : 0), { shade: 1.1 }); else top.put('crates', mat, x, 0, z - 2, { shade: 1.05 }); }
  for (let x = 10; x < long; x += 48) for (const s of [-1, 1]) top.put('bollard', DARK, x, 0, s * 8.8, { size: [2.2, 3, 2.2], seen: 3 });
  return top;
}
