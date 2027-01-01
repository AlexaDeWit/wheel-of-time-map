// What only the Seanchan army has here: the bank round its camp, its smithies, baskets for raken, and their seats at a parley.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { TAU, cloth } from '../travelers/shapes';

const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const BAY = 24;
/** Its line across: outside is +z. */
const LINE = [[-9, 0], [-5.5, 5.2], [-2.5, 5.6], [-1.6, 8], [0.8, 8], [7.5, 0], [8, 0]] as const;

export const camp: Forms = {
  /** A bay of turf and earth thrown up from the ditch before it: a walk behind, a breast before. Outside is +z. */
  'turf-wall': form([BAY, 8, 16], (m, rich) => {
    const n = rich ? 10 : 1, line = rich ? LINE : [LINE[0], LINE[1], LINE[3], LINE[4], LINE[5]] as const;
    const at = (i: number, j: number): V => { const [z, y] = line[j], k = rich && i % n && y > 0 ? 0.5 * (chance(i, j + 3) - 0.5) : 0; return [-BAY / 2 + (BAY * i) / n, y + k, z + k]; };
    for (let i = 0; i < n; i++) for (let j = 1; j < line.length; j++) { m.at(rich ? 0.88 + 0.22 * chance(i, j + 20) : 1); m.quad(at(i, j), at(i + 1, j), at(i + 1, j - 1), at(i, j - 1)); }
    for (const e of [0, n]) for (let j = 1; j < line.length - 1; j++) { const a: V = [at(e, 0)[0], 0, 0], p = at(e, j), q = at(e, j - 1); m.at(0.9); if (e) m.tri(a, p, q); else m.tri(a, q, p); }
  }),
  /** Sharpened stakes along its breast, slanting out. */
  stakes: form([BAY, 10, 10], (m, rich) => {
    const n = rich ? 13 : 7;
    for (let i = 0; i < n; i++) { const x = -BAY / 2 + ((i + 0.5) * BAY) / n, h = 9.6 + 0.6 * (chance(i, 7) - 0.5), lean = 0.5 * (chance(i, 8) - 0.5); m.at(0.9 + 0.2 * chance(i, 9)).beam([x, 5, 0.6], [x + lean * 0.8, h - 0.9, 3.9], rich ? 0.42 : 0.5, rich ? 0.42 : 0.5, false); const a: V = [x + lean * 0.8, h - 0.9, 3.9], t: V = [x + lean, h, 4.6]; if (rich) m.at(1.35).beam(a, t, 0.2, 0.2); }
  }, { keep: 0.5 }),
  /** A frame of poles across a gap in the bank, thick with points, that a few men can drag aside. */
  'gate-barrier': form([14, 4.6, 5], (m, rich) => { m.at(0.95).beam([-7, 2.3, 0], [7, 2.3, 0], 0.6); const n = rich ? 14 : 6; for (let i = 0; i < n; i++) { const x = -6.4 + (12.8 * i) / (n - 1), s = i % 2 ? 1 : -1; m.at(0.9 + 0.2 * chance(i, 2)).beam([x, 0, -2.3 * s], [x, 4.6, 2.3 * s], 0.28, 0.28, false); } }),
  /** A smith's hearth with its bellows, and an anvil on a block. */
  'field-forge': form([10, 4.4, 5], (m, rich) => {
    m.at(0.8).box(-4.6, 0, -1.6, -1, 2.6, 1.6).at(0.4).box(-4.2, 2.6, -1.2, -1.4, 2.85, 1.2, 'b').at(0.7).box(-4.6, 2.6, -1.9, -1, 4.4, -1.5, 'b');
    m.at(1).box(1.9, 0, -0.7, 3.3, 1.8, 0.7, 'b').at(0.45).box(2.2, 1.8, -0.35, 3, 2.3, 0.35, 'b').box(1.6, 2.3, -0.4, 3.9, 2.8, 0.4); if (!rich) return;
    m.at(0.45).beam([1.6, 2.6, 0], [0.8, 2.72, 0], 0.3, 0.3).at(0.95); cloth(m, 6, 1, (u, v) => [-1 + 2 * v, 2 + 0.9 * Math.sin(u * 3.14) * (1 - 0.7 * v), (u - 0.5) * 1.8 * (1 - 0.6 * v)]); for (const z of [-0.5, 0.5]) m.at(0.85).box(-0.6, 0, z - 0.1, -0.4, 2, z + 0.1, 'tb');
    for (let i = 0; i < 5; i++) m.at(0.5).beam([4.4, 0, -1.5 + i * 0.6], [4.8, 3.2, -1.4 + i * 0.6], 0.12, 0.12, false);
  }),
  /** Broad and deep, for feeding raken. */
  basket: form([4, 2.6, 4], (m, rich) => { const n = rich ? 16 : 8; for (let k = 0; k < (rich ? 6 : 1); k++) { const t = rich ? 6 : 1, y = (i: number) => (2.6 * i) / t, r = (i: number) => 1.45 + (0.55 * i) / t; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = (e: number, j: number, o = 0): V => [(r(j) - o) * Math.cos(e), y(j), (r(j) - o) * Math.sin(e)]; m.at(rich ? ((i + k) % 2 ? 0.85 : 1.1) : 0.97).quad(p(a, k), p(a, k + 1), p(b, k + 1), p(b, k)); m.at(0.6).quad(p(b, k, 0.12), p(b, k + 1, 0.12), p(a, k + 1, 0.12), p(a, k, 0.12)); } } const top = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [1.7 * Math.cos(a), 1.9, 1.7 * Math.sin(a)] as V; }); m.at(0.4); for (let i = 0; i < n; i++) m.tri([0, 2.1, 0], top[(i + 1) % n], top[i]); }),
  /** A chair with a high back, lacquered. It looks along +z. */
  'state-chair': form([2.8, 5.4, 2.6], (m, rich) => {
    m.at(1).box(-1.3, 1.5, -1.1, 1.3, 1.8, 1.2); for (const s of [-1, 1]) { m.at(0.9).box(s * 1.2 - 0.12, 0, -1.2, s * 1.2 + 0.12, 5.2, -0.96, 'b').box(s * 1.2 - 0.12, 0, 0.94, s * 1.2 + 0.12, 2.9, 1.18, 'b').box(s * 1.2 - 0.14, 2.8, -1.1, s * 1.2 + 0.14, 3, 1.3); }
    m.at(1.05).box(-1.1, 2.1, -1.18, 1.1, 4.9, -1.02); if (!rich) return;
    m.at(1.15).plate([[-1.35, 5], [1.35, 5], [0.9, 5.25], [0, 5.4], [-0.9, 5.25]], -1.25, -0.95); for (let i = 0; i < 5; i++) m.at(0.75).box(-0.8 + i * 0.36, 2.4, -1.02, -0.64 + i * 0.36, 4.6, -0.97, 'k');
  }),
  /** A long table with cloth to the floor. */
  'state-table': form([7, 2.6, 3.4], (m, rich) => {
    m.at(1.05).box(-3.5, 2.45, -1.7, 3.5, 2.6, 1.7, 'b'); const n = rich ? 12 : 1;
    for (const [w, d, turn] of [[7, 3.4, 0], [3.4, 7, 1], [7, 3.4, 2], [3.4, 7, 3]] as const) { const c = Math.round(Math.cos((turn * Math.PI) / 2)), s = Math.round(Math.sin((turn * Math.PI) / 2)), p = (x: number, y: number, z: number): V => [x * c + z * s, y, -x * s + z * c]; for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n, f = (x: number) => (rich ? 0.06 * Math.sin(x * 5) : 0); m.at(rich ? (i % 2 ? 0.88 : 1.02) : 0.95).quad(p(a, 0, d / 2 + f(a)), p(b, 0, d / 2 + f(b)), p(b, 2.45, d / 2), p(a, 2.45, d / 2)); } }
  }),
};
