// What the inland towns have besides houses: pumps, an aqueduct on arches, great barred doors, things for washing day.
import { bar, cut, disc, type Piece } from '../andor/emblems';
import type { Form, Forms } from '../format';
import { chance, type Model } from '../model';
import { things as tarabon } from '../taraboner/things';
import { camp } from '../travelers/camp';
import { parts as murandy } from '../murandian/parts';
import { parts as country } from '../two-rivers/parts';

const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** One arch of the aqueduct: how far from pier to pier, and how high the channel lies. */
export const ARCH = 36, CHANNEL = 30;
const aqueduct = (m: Model, rich: boolean) => {
  const n = rich ? 12 : 6, r = 14, spring = 12, D = 5, p = (i: number): [number, number] => [-r * Math.cos((i / n) * Math.PI), spring + r * Math.sin((i / n) * Math.PI)], top = CHANNEL + 9;
  for (const s of [1, -1]) {
    const q = (a: [number, number], b: [number, number], c: [number, number], d: [number, number], o = D) => (s > 0 ? m.quad([...a, o], [...b, o], [...c, o], [...d, o]) : m.quad([...d, -o], [...c, -o], [...b, -o], [...a, -o]));
    m.at(s > 0 ? 1 : 0.96);
    q([-ARCH / 2, -1], [-r, -1], [-r, spring], [-ARCH / 2, spring]); q([r, -1], [ARCH / 2, -1], [ARCH / 2, spring], [r, spring]); q([-ARCH / 2, spring], [-r, spring], [-r, top], [-ARCH / 2, top]); q([r, spring], [ARCH / 2, spring], [ARCH / 2, top], [r, top]);
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); q(a, b, [b[0], top], [a[0], top]); }
    if (!rich) continue;
    for (let i = 0; i < n; i++) { const e = (k: number, v: number): [number, number] => { const a = ((i + k) / n) * Math.PI; return [-v * Math.cos(a), spring + v * Math.sin(a)]; }; m.at(1.04 + 0.08 * (i % 2)); q(e(0.03, r + 2.2), e(0.03, r), e(0.97, r), e(0.97, r + 2.2), D + 0.25); }
    for (let j = 0; j < 17; j++) for (let i = 0; i < 7; i++) { const x = -ARCH / 2 + (i + (j % 2 ? 0.5 : 0)) * 5.1, y = j * 2.3, mid = Math.abs(x + 2.5); if (chance(i, j + 80) > 0.45 || x + 5 > ARCH / 2 || (mid < 19 && mid > 0 && Math.abs(x) < 18 && y < spring + 17 && (y < spring + Math.sqrt(Math.max(0, 272 - Math.max(0, mid - 2.6) ** 2)) && mid < 18.8))) continue; m.at(0.96 + 0.1 * chance(i, j)); q([x + 0.1, y + 0.1], [x + 5, y + 0.1], [x + 5, y + 2.2], [x + 0.1, y + 2.2], D + 0.2); }
  }
  m.at(0.66); for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); m.quad([...b, D], [...a, D], [...a, -D], [...b, -D]); }
  m.quad([-r, -1, D], [-r, -1, -D], [-r, spring, -D], [-r, spring, D]).quad([r, -1, -D], [r, -1, D], [r, spring, D], [r, spring, -D]);
  for (const y of [CHANNEL, top - 0.8]) m.at(1.08).box(-ARCH / 2, y, -D - 0.5, ARCH / 2, y + 0.8, D + 0.5, 'lr');
  for (const e of [1, -1]) { const x = (e * ARCH) / 2, c: [number, number, number][] = [[x, -1, e * D], [x, -1, -e * D], [x, top, -e * D], [x, top, e * D]]; m.at(0.9).quad(c[0], c[1], c[2], c[3]).tri([x, top, e * D], [x, top, -e * D], [x, top + 3, 0]); }
  const k = rich ? 6 : 3; for (let i = 0; i < k; i++) { const e = (j: number): [number, number] => { const a = (j / k) * Math.PI; return [5.3 * Math.cos(a), top + 3 * Math.sin(a)]; }, [z0, y0] = e(i), [z1, y1] = e(i + 1); m.at(1.02).quad([-ARCH / 2, y0, z0], [ARCH / 2, y0, z0], [ARCH / 2, y1, z1], [-ARCH / 2, y1, z1]); }
};
const ring = (x: number, y: number, r: number): Piece[] => [[1, disc(x, y, r, 6), 0.1], [0.3, disc(x, y, r * 0.58, 5), 0.12]];

export const works: Forms = {
  rug: tarabon.rug, 'rug-figure': tarabon['rug-figure'], wagon: murandy.wagon, 'wagon-canvas': murandy['wagon-canvas'], sacks: camp.sacks, boards: country.boards,
  /** An arch of an aqueduct along x, its channel roofed like a tunnel. */
  'aqueduct-arch': { size: [ARCH, CHANNEL + 12, 11], stretch: [1.35, 1.35, 1.35], keep: 0.6, fine: (m) => aqueduct(m, true), plain: (m) => aqueduct(m, false) },
  /** A pump that two men work from either end of its beam, and the basin under its spout. The wall is behind it. */
  pump: form([9, 7.4, 6], (m, rich) => {
    if (!rich) { m.at(0.95).lathe([[0.75, 0], [0.8, 5.5], [0, 5.6]], 5, undefined, 0, 1.4).beam([0, 4.8, 1.4], [0, 7.1, 1.4], 0.4, 0.5, false).beam([-4.4, 6.2, 1.4], [4.4, 7.2, 1.4], 0.3, 0.3).at(0.9).box(-2, 0, 2.6, 2, 1.7, 5.8, 'bt').at(0.5).quad([-2, 1.7, 5.8], [2, 1.7, 5.8], [2, 1.7, 2.6], [-2, 1.7, 2.6]); return; }
    m.at(0.95).lathe([[0.75, 0], [0.62, 4.6], [0.85, 4.8], [0.85, 5.4], [0, 5.6]], 12, [1, 0.8, 1.1, 1.1], 0, 1.4).beam([0, 4.8, 1.4], [0, 7.1, 1.4], 0.4, 0.5).beam([-4.4, 6.2, 1.4], [4.4, 7.2, 1.4], 0.3, 0.3);
    for (const [x, y] of [[-4.2, 6.25], [4.2, 7.15]]) m.beam([x, y, 0.3], [x, y, 2.5], 0.2, 0.2);
    m.at(1.05).beam([0, 3.9, 1.9], [0, 3.6, 3.8], 0.5, 0.5).at(0.9).box(-2, 0, 2.6, 2, 1.7, 5.8, 'b').at(0.4).quad([-1.7, 1.73, 5.5], [1.7, 1.73, 5.5], [1.7, 1.73, 2.9], [-1.7, 1.73, 2.9]);
  }, { keep: 0.5 }),
  /** A long table whose legs end in the paws of lions. */
  'lion-table': form([16, 2.9, 4.4], (m, rich) => {
    m.at(1).box(-8, 2.5, -2.2, 8, 2.9, 2.2); if (rich) m.at(1.25).box(-7.8, 2.1, -2, 7.8, 2.5, 2, 'tb');
    for (const x of [-7.1, 0, 7.1]) for (const z of [-1.6, 1.6]) { if (!rich) { m.at(0.95).beam([x, 2.5, z], [x, 0, z * 1.12], 0.6, 0.6, false); continue; } m.at(0.95).beam([x, 2.3, z], [x + 0.2, 0.9, z * 1.06], 0.6, 0.6, false).beam([x + 0.2, 0.9, z * 1.06], [x, 0.3, z * 1.12], 0.42, 0.42, false); if (rich) m.at(1.15).box(x - 0.4, 0, z * 1.12 - 0.35, x + 0.4, 0.4, z * 1.12 + 0.45, 'b'); }
  }),
  tub: form([4, 2.2, 4], (m, rich) => { m.lathe([[1.75, 0], [1.95, 2.2], [1.75, 2.2], [1.7, 1.7], [0, 1.7]], rich ? 16 : 7, [0.95, 1.1, 0.6, 1.5]); if (rich) for (const y of [0.4, 1.6]) m.at(0.5).lathe([[1.8 + y * 0.09, y], [1.87 + y * 0.09, y], [1.88 + y * 0.09, y + 0.2], [1.8 + y * 0.09, y + 0.2]], 16); }),
  kettle: form([3.4, 3.2, 3.4], (m, rich) => m.lathe([[0, 0.7], [1.2, 0.9], [1.6, 1.7], [1.4, 2.7], [1.6, 3], [1.35, 3], [1.2, 2.5], [0, 2.5]], rich ? 16 : 7, [0.7, 0.9, 1.05, 1.1, 1.2, 0.5, 0.6])),
  /** A wide pair of doors, shut, with a bar across as thick as a roof beam. */
  'barred-door': form([12, 12, 1.5], (m, rich) => {
    const n = rich ? 10 : 2; m.at(0.75).slab(-6, 0, 0, -5.4, 12, 0.7).slab(5.4, 0, 0, 6, 12, 0.7).slab(-6, 11.2, 0, 6, 12, 0.8);
    for (let i = 0; i < n; i++) { const a = -5.4 + (i * 10.8) / n; m.at(rich ? 0.95 + 0.14 * chance(i, 2) : 1).slab(a + 0.04, 0.1, 0, a + 10.8 / n - 0.04, 11.2, 0.35); }
    if (rich) for (const y of [1.3, 9]) for (const s of [-1, 1]) m.at(0.5).slab(s > 0 ? 1 : -5.4, y, 0.35, s > 0 ? 5.4 : -1, y + 0.5, 0.48);
    m.at(1.15).slab(-6, 4.6, 0.5, 6, 5.8, 1.5); for (const s of [-1, 1]) m.at(0.45).slab(s * 3.4 - 0.25, 4.2, 0.35, s * 3.4 + 0.25, 6.1, 1.62);
  }, { stretch: [1.35, 1.35, 1.35] }),
  'emblem-wells': cut(...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832; return ring(0.98 * Math.cos(a), 1.1 + 0.85 * Math.sin(a), 0.19); }).flat()),
  'emblem-salt': cut([1, [[-0.5, 0.75], [0.5, 0.75], [0, 1.5]], 0.1], [1.1, bar([-0.55, 0.72], [0.55, 0.72], 0.1), 0.12]),
};
