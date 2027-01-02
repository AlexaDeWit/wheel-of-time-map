// Whatever else a ship, a boat or a yard needs.
import type { Form, Forms } from '../format';
import { marsh } from './marsh';
import { shipParts } from '../mayener/ship-parts';
import { great } from '../tear/great-parts';
import { chance, type Model, type V } from '../model';

const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.4, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const some = (of: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((k) => [k, of[k]]));
export const gear: Forms = {
  ...marsh,
  ...Object.fromEntries(Object.entries(some(great, 'baskets fish fruit sacks bollard crane')).map(([k, f]) => [k, k === 'crane' ? f : { ...f, stretch: 1.7 }])), ...some(shipParts, 'timber-stack sawpit shears try-pot embers windlass net-rack net-poles'),
  /** Flames of a great fire, tongue beside tongue. */
  blaze: form([34, 44, 30], (m, rich) => {
    const sides = rich ? 5 : 4, turn = (2 * Math.PI) / sides;
    for (let i = 0; i < (rich ? 13 : 6); i++) {
      const a = i * 2.4, r = 3.4 * Math.sqrt(i), x = r * Math.cos(a) * 1.15, z = r * Math.sin(a), high = 44 * (1 - r / 18) * (0.72 + 0.28 * chance(i, 1)) + 6, wide = 4.2 + 2.4 * chance(i, 2), lx = 5 * (chance(i, 3) - 0.3), lz = 4 * (chance(i, 4) - 0.5);
      const ring = (t: number, k: number): V[] => Array.from({ length: sides }, (_, j): V => [x + lx * t * t + k * wide * Math.cos(j * turn + t), high * t, z + lz * t * t + k * wide * Math.sin(j * turn + t)]), rows = [ring(0, 0.7), ring(0.28, 1), ring(0.62, 0.55)], tip: V = [x + lx * 1.5, high, z + lz];
      rows.forEach((row, n) => { m.at(1.25 - 0.28 * n); for (let j = 0; j < sides; j++) { const q = (j + 1) % sides, up = rows[n + 1]; if (up) m.quad(row[q], row[j], up[j], up[q]); else m.tri(row[q], row[j], tip); } });
    }
  }, { stretch: 3 }),
  /** Two long poles swung out from the sides of a fishing boat. `net-out` hangs from them. */
  'poles-out': form([3, 9, 40], (m) => { for (const s of [1, -1]) m.at(0.9).beam([0, 2, s * 2.6], [0, 8.6, s * 20], 0.28, 0.28).at(0.55).beam([0, 8, 0], [0, 8.6, s * 20], 0.08, 0.08, false); m.at(0.95).beam([0, 0.6, 0], [0, 8.2, 0], 0.32, 0.32); }),
  'net-out': form([10, 8, 38], (m, rich) => {
    const nu = rich ? 8 : 2, nv = rich ? 6 : 2;
    for (const s of [1, -1]) { const p = (u: number, v: number): V => { const z = 5 + 14.4 * u, top = 2 + ((z - 2.6) / 17.4) * 6.6; return [-9 * v, top + (0.1 - top) * v ** 0.75 - 0.9 * Math.sin(Math.PI * u) * v * (1 - v), s * (z - 1.8 * v * u)]; };
      if (!rich) { for (const t of [[0, 1], [0.34, 0.5], [0.72, 0.84]]) m.at(0.95).quad(p(0, t[0]), p(1, t[0]), p(1, t[1]), p(0, t[1])).quad(p(1, t[1]), p(1, t[0]), p(0, t[0]), p(0, t[1])); continue; }
      for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) m.at(0.95).beam(p(i / nu, j / nv), p(i / nu, (j + 1) / nv), 0.1, 0.1, false); for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) m.at(1).beam(p(i / nu, j / nv), p((i + 1) / nu, j / nv), j === 0 ? 0.2 : 0.1, j === 0 ? 0.2 : 0.1, false); }
  }),
  /** Cloth on four posts over a trader's goods. */
  'boat-awning': form([9, 6, 8], (m, rich) => { for (const x of [-4.2, 4.2]) for (const z of [-3.6, 3.6]) m.at(0.6).beam([x, 0, z], [x, 4.8, z], 0.2, 0.2, false); const n = rich ? 6 : 1; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = -4.5 + (i * 9) / n, b = a + 9 / n, q: V[] = [[a, 4.6, s * 4], [b, 4.6, s * 4], [b, 6, 0], [a, 6, 0]]; m.at(rich ? (i % 2 ? 0.8 : 1.15) : 0.97); if (s > 0) m.quad(q[0], q[1], q[2], q[3]).at(0.6).quad(q[2], q[1], q[0], q[3]); else m.quad(q[2], q[1], q[0], q[3]).at(0.6).quad(q[0], q[1], q[2], q[3]); } }),
  /** A ladder of rope down a ship's side, its top at the rail. Its back is at z = 0. */
  'rope-ladder': form([1.6, 16, 0.3], (m, rich) => { for (const x of [-0.7, 0.7]) m.at(0.6).box(x - 0.07, 0, 0, x + 0.07, 16, 0.15, 'tb'); for (let i = 0; i < (rich ? 15 : 4); i++) m.at(1).box(-0.75, 0.6 + i * (rich ? 1.05 : 4), 0, 0.75, 0.75 + i * (rich ? 1.05 : 4), 0.28); }, { stretch: [1.3, 1.6, 1.3] }),
  /** A plank walk with rails of rope. Its foot is at x = -12 and its head, 7 feet up, at x = 12. */
  gangway: form([24, 10.4, 4.6], (m, rich) => { m.at(1.1).beam([-12, 0.2, 0], [12, 7.1, 0], 0.35, 4); for (const s of [1, -1]) { for (let i = 0; i < (rich ? 7 : 2); i++) { const x = -11.6 + (i * 23.2) / (rich ? 6 : 1), y = 0.2 + ((x + 12) / 24) * 6.9; m.at(0.9).box(x - 0.1, y, s * 2 - 0.1, x + 0.1, y + 3.2, s * 2 + 0.1, 'b'); } m.at(0.65).beam([-11.6, 3.2, s * 2], [11.6, 9.9, s * 2], 0.16, 0.16, false); } }),
  /** Props against a ship's side and the greased ways under her, for a hull 130 feet long. Her keel stands 4 feet up. */
  'stocks-great': form([140, 15, 54], (m, rich) => stocks(m, rich, 70, 21, 14)),
  'stocks-small': form([76, 9, 32], (m, rich) => stocks(m, rich, 38, 11.5, 8)),
  /** The slope a ship goes down, from the land on the left into the water on the right. */
  'terrace-slip': form([80, 6, 26], (m, rich) => { m.at(0.8).quad([-40, 5.9, 13], [40, -1, 13], [40, -1, -13], [-40, 5.9, -13]).at(0.7).tri([-40, -1, 13], [40, -1, 13], [-40, 5.9, 13]).tri([-40, -1, -13], [-40, 5.9, -13], [40, -1, -13]); for (const s of [1, -1]) m.at(1.1).beam([-40, 6.4, s * 7.5], [40, -0.5, s * 7.5], 1.3, 1.6); if (rich) for (let i = 0; i < 16; i++) { const x = -37 + i * 4.9, y = 5.9 - ((x + 40) * 6.9) / 80; m.at(1).beam([x, y, -12.6], [x, y, 12.6], 0.7, 1.1); } }, { stretch: [1.4, 1.5, 1.7] }),
  /** A bay of a raised earth road, 30 feet of it, with its banks. The road runs from left to right. */
  'terrace-bank': form([30, 5, 76], (m, rich) => { const n = rich ? 5 : 1; for (const e of [1, -1]) for (const s of [1, -1]) { const x = 15 * e, q: V[] = [[x, -0.5, 0], [x, -0.5, s * 38], [x, 2.6, s * 33.6], [x, 5, s * 29], [x, 5, 0]]; m.at(0.72); for (let k = 1; k < 4; k++) if (e * s < 0) m.tri(q[0], q[k], q[k + 1]); else m.tri(q[0], q[k + 1], q[k]); } /* its ends */ for (let i = 0; i < n; i++) { const a = -15 + (30 * i) / n, b = a + 30 / n; m.at(1).quad([a, 5, 29], [b, 5, 29], [b, 5, -29], [a, 5, -29]); for (const s of [1, -1]) { const w = (x: number) => (rich && Math.abs(x) < 14 ? 1.4 * (chance(Math.round(x), s + 2) - 0.5) : 0), p: V[] = [[a, -0.5, s * 38], [b, -0.5, s * 38], [b, 2.6, s * (33.6 + w(b))], [a, 2.6, s * (33.6 + w(a))], [b, 5, s * 29], [a, 5, s * 29]]; for (const [q, t] of [[[p[0], p[1], p[2], p[3]], 0.78], [[p[3], p[2], p[4], p[5]], 0.9]] as const) { m.at(t); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } } } }, { stretch: [1.4, 1.3, 1.3] }),
  /** A flat bridge of stone slabs on low piers, for the same road to go over. */
  'terrace-bridge': form([64, 9, 62], (m, rich) => {
    for (const x of [-30, -10, 10, 30]) { m.at(0.86).box(x - 2, -1, -29, x + 2, 3.4, 29, 'bt'); if (rich) for (const s of [1, -1]) m.at(0.92).plate([[x - 2, -1], [x + 2, -1], [x + 2, 3.4], [x - 2, 3.4]], 0, 0).at(0.95).beam([x, -1, s * 30], [x, 3.4, s * 29.6], 3.2, 2.6); }
    for (let i = 0; i < (rich ? 3 : 1); i++) { const w = rich ? 20 : 60, a = -30 + i * w; for (let j = 0; j < (rich ? 9 : 1); j++) { const d = rich ? 58 / 9 : 58, z = -29 + j * d; m.at(rich ? 0.96 + 0.1 * chance(i, j) : 1).box(a + 0.1, 3.4, z + 0.06, a + w - 0.1, 5, z + d - 0.06, rich ? 'lr' : ''); } }
    for (const s of [1, -1]) { m.at(1.05).box(-32, 5, s * 30 - 0.9, 32, 7.2, s * 30 + 0.9, 'b'); if (rich) for (const x of [-32, 32]) m.at(1.1).box(x - 1.3, 3, s * 30 - 1.3, x + 1.3, 8, s * 30 + 1.3, 'b'); }
  }, { stretch: [1.3, 1.3, 1.3] }),
  /** Weed that hangs on stone where the sea wets it. Its back is at z = 0. */
  weed: form([8, 7, 0.7], (m, rich) => { for (let i = 0; i < (rich ? 34 : 17); i++) { const k = rich ? 34 : 17, x = -3.9 + (i * 7.8) / (k - 1), y = 5.4 + 1.6 * chance(i, 1), l = 2 + 3.4 * chance(i, 2), w = rich ? 0.2 : 0.55; m.at(0.8 + 0.35 * chance(i, 3)).tri([x - w, y, 0.1], [x + 0.4 * (chance(i, 4) - 0.5), y - l, 0.6], [x + w, y, 0.1]); } }, { stretch: [1.5, 1.5, 1.5] }),
  /** A stage of poles and planks along a ship's side, its back to her. */
  stage: form([30, 20, 5], (m, rich) => { for (const x of rich ? [-14, -4.7, 4.7, 14] : [-14, 1, 14]) { for (const z of [0.3, 4.6]) m.at(0.9).beam([x, -0.5, z], [x, 20, z], rich ? 0.36 : 0.5, undefined, false); } for (const y of [6.5, 13]) { m.at(1.1).box(-15, y, 0.3, 15, y + 0.25, 4.6); if (rich) for (const z of [0.3, 4.6]) m.at(0.85).beam([-15, y - 0.2, z], [15, y - 0.2, z], 0.28); } if (rich) m.at(0.8).beam([-14, 0, 4.7], [-4.7, 13, 4.7], 0.25).beam([14, 0, 4.7], [4.7, 13, 4.7], 0.25).at(1).beam([8, 0, 5], [6, 13.4, 4.7], 0.2).beam([9.4, 0, 5], [7.4, 13.4, 4.7], 0.2); }),
  /** Crooked pieces of oak, sorted for ribs. */
  crooks: form([16, 3.4, 12], (m, rich) => { if (!rich) { for (let i = 0; i < 8; i++) m.at(0.97).box((i % 4 ? -7.2 : -8) + (i % 4) * 3.2, 0, i < 4 ? -4.9 : 0, -4 + (i % 4) * 3.2, (i + (i >> 2)) % 2 ? 2.6 : 1.9, i < 4 ? 0 : 4.5, 'b'); return; } for (let i = 0; i < 16; i++) { const x = -5.5 + chance(i, 1) * 9, z = -5 + (i % 8) * 1.35, y = i > 7 ? 1.25 : 0.4, l = 3.6; m.at(0.85 + 0.3 * chance(i, 2)).beam([x - l, y + 0.1, z], [x, y + 0.2, z + 0.3], 0.9).beam([x, y + 0.2, z + 0.3], [x + l * 0.8, y + 1.3, z + 0.2], 0.85); } }),
  /** An anchor leaning on its stock. */
  anchor: form([7, 9, 5], (m, rich) => { m.at(1).beam([0, 0.3, 1.6], [0, 8.8, -1.4], 0.6, 0.6).beam([-3.3, 8, -1.1], [3.3, 8, -1.1], 0.5, 0.6); for (const s of [1, -1]) { const p: V[] = [[0, 0.3, 1.6], [s * 1.8, 0.6, 1.5], [s * 3, 2.6, 0.9]]; m.at(1).beam(p[0], p[1], 0.55).beam(p[1], p[2], 0.5); if (rich) m.at(1.15).beam([s * 2.4, 2, 1.2], [s * 3.3, 3, 0.7], 0.3, 1.5); } }),
  /** Rope, coiled. */
  'rope-coil': form([5, 2.2, 5], (m, rich) => { for (let k = 0; k < (rich ? 5 : 1); k++) { const y = rich ? k * 0.42 : 0, t = rich ? 0.42 : 2.1; m.lathe([[1.5, y], [2.3, y + t * 0.15], [2.4, y + t * 0.5], [2.3, y + t * 0.85], [1.5, y + t]], rich ? 14 : 7, rich ? [0.6, 0.95, 1.1, 1] : [0.75, 0.95, 0.95, 1]); } }),
  /** Ropes laid out on trestles, in a long open shed. */
  'rope-lines': form([40, 3.6, 7], (m, rich) => { for (const x of rich ? [-18, -6, 6, 18] : [-18, 18]) { for (const s of [-1, 1]) m.at(0.75).beam([x, 0, s * 3], [x, 2.8, s * 2.4], 0.3, 0.3, false); m.at(0.85).beam([x, 2.9, -3.3], [x, 2.9, 3.3], 0.35); if (rich) for (let i = 0; i < 6; i++) m.at(0.85).box(x - 0.1, 3, -2.75 + i * 1.1, x + 0.1, 3.5, -2.65 + i * 1.1, 'b'); } for (let i = 0; i < 5; i += rich ? 1 : 2) m.at(1.15).beam([-20, 3.15, -2.2 + i * 1.1], [20, 3.15, -2.2 + i * 1.1], 0.2, 0.2, false); }),
};
function stocks(m: Model, rich: boolean, half: number, out: number, high: number) {
  if (!rich) m.at(0.92).box(-half * 0.9, 0, -2, half * 0.9, 3.6, 2, 'b'); else for (let i = 0; i < 11; i++) { const x = -half * 0.9 + (i * half * 1.8) / 10; m.at(0.85).box(x - 1, 0, -2.2, x + 1, 1.9, 2.2, 'b').at(1).box(x - 0.9, 1.9, -1.8, x + 0.9, 3.6, 1.8, 'b'); }
  for (const s of [1, -1]) {
    m.at(0.8).box(-half, 0, s * out * 0.42 - 0.9, half, 1.3, s * out * 0.42 + 0.9, 'b');
    for (let i = 0; i < (rich ? 11 : 2); i++) { const k = -0.86 + (i * 1.66) / (rich ? 10 : 1), w = out * (k > 0 ? 1 - k ** 4 * 0.75 : 1 - 0.3 * k * k); m.at(0.95 + 0.15 * (chance(i, s + 2) - 0.5)).beam([k * half, -0.4, s * (w + high * 0.42)], [k * half, high * (0.86 + 0.14 * chance(i, 4)), s * w * 0.92], rich ? 0.7 : 0.9, undefined, false); }
  }
}
