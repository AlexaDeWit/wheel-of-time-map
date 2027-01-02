// What Maradon fights with. From the books: crossbows that shoot quarrels nearly as big as spears (ToM 28), and the trenches,
// bulwarks and archers' towers of the hill fort by the ford (ToM 18). How each is made is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { borderland } from '../borderland/parts';
import { camp } from '../travelers/camp';
import { tents } from '../travelers/tents';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

/** A crossbow as wide as a man is tall and half as much again, on a stand that turns. It points to +z, a little down. */
const crossbow = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) for (const z of [-1.9, 1.5]) m.at(0.82).beam([0, rich ? 2.9 : 3.6, z * 0.2], [s * 1.9, 0, z], 0.34, 0.34, rich);
  if (rich) m.at(0.95).box(-0.3, 2.7, -0.3, 0.3, 3.6, 0.3, 'bt');
  const at = (u: number, z: number, up = 0): V => [u, 4 + up - z * 0.07, z];
  m.at(1.05).beam(at(0, -4.2), at(0, 3.6), 0.62, 0.55);
  const n = rich ? 6 : 2, bow = (k: number): V => at(4.6 * k, 3.1 - 1.7 * k * k, 0.1);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) m.at(0.5).beam(bow((s * i) / n), bow((s * (i + 1)) / n), 0.46 - (0.2 * i) / n, 0.36, rich && i === n - 1);
  for (const s of [-1, 1]) { const [p, q, o, e] = [bow(s), at(0, -1.9, 0.42), at(0, -1.9, 0.5), at(0, -2, 0.45)]; if (rich) m.at(1.3).beam(p, q, 0.07, 0.07, false); else m.at(1.3).tri(p, q, o).tri(p, o, e).tri(p, o, q); } // drawn
  m.at(1.25).beam(at(0, -1.9, 0.45), at(0, 4.3, 0.45), 0.14, 0.14, rich); // a quarrel like a spear
  if (rich) {
    m.at(0.45).beam(at(0, 4.2, 0.45), at(0, 4.9, 0.45), 0.24, 0.1); for (const s of [-1, 1]) m.at(0.9).quad(at(0, -1.8, 0.45), at(s * 0.3, -1.8, 0.62), at(s * 0.3, -1, 0.62), at(0, -0.8, 0.45)).quad(at(s * 0.3, -1, 0.62), at(s * 0.3, -1.8, 0.62), at(0, -1.8, 0.45), at(0, -0.8, 0.45));
    m.at(0.7).beam([-1, 3.9, -3.6], [1, 3.9, -3.6], 0.36, 0.36); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; m.at(1).beam([s * 1.1, 3.9 - 0.9 * Math.sin(a), -3.6 - 0.9 * Math.cos(a)], [s * 1.1, 3.9 + 0.9 * Math.sin(a), -3.6 + 0.9 * Math.cos(a)], 0.13, 0.13); }
  }
};
/** Stakes set in the outer face of a bank, points up and out. The bank is a part of its own. */
const stakes = (m: Model, rich: boolean) => {
  const n = rich ? 15 : 10;
  for (let i = 0; i < n; i++) { const x = -5.6 + (i * 11.2) / (n - 1), h = 0.55 * (chance(i * (rich ? 1 : 2), 3) - 0.5), a: V = [x, 0.2, 0], b: V = [x + 0.3 * (chance(i, 5) - 0.5), (rich ? 4 : 5) + h, rich ? 2.9 : 3.6]; m.at(0.85 + 0.25 * chance(i, 6)).beam(a, b, 0.38, 0.38, false); if (!rich) continue; const t: V = [b[0], b[1] + 1.1, b[2] + 0.75]; m.at(1.35).beam(b, t, 0.22, 0.22, false); }
};
/** An archers' tower of timber: four legs, braces, a boarded floor with a breastwork, and a ladder at the back. */
const H = 24;
const tower = (m: Model, rich: boolean) => {
  const leg = (x: number, z: number, y: number): V => [x * (6.6 - y * 0.045), y, z * (6.6 - y * 0.045)], sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (const [x, z] of sq) m.at(0.85).beam(leg(x, z, -1), leg(x, z, rich ? H + 6 : H + 9), 0.8, 0.8, false);
  for (let i = 0; i < 4; i++) { const [a, b] = [sq[i], sq[(i + 1) % 4]]; for (const [y0, y1] of [[1, 11.5], [12, H - 0.5]] as const) { if (!rich) { if (y0 > 1) { const [p, q] = [leg(a[0], a[1], 1), leg(b[0], b[1], H - 0.5)], [u, v] = [[p[0], p[1] + 0.7, p[2]], [q[0], q[1] - 0.7, q[2]]] as unknown as [V, V]; m.at(0.95).tri(p, q, u).tri(u, q, p).tri(p, v, q).tri(q, v, p); } continue; } m.at(0.95).beam(leg(a[0], a[1], y0), leg(b[0], b[1], y1), 0.45, 0.3, false); if (rich) m.beam(leg(b[0], b[1], y0), leg(a[0], a[1], y1), 0.45, 0.3, false); } if (rich) m.at(0.9).beam(leg(a[0], a[1], 11.7), leg(b[0], b[1], 11.7), 0.55, 0.4, false); }
  m.at(1.05).box(-6.6, H, -6.6, 6.6, H + 0.5, 6.6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), p = (x: number, y: number, z: number): V => [x * c + z * s, y, -x * s + z * c], n = rich ? 11 : 1;
    for (let k = 0; k < n; k++) { const x0 = -6.6 + (k * 13.2) / n, x1 = x0 + 13.2 / n - (rich ? 0.1 : 0), y = H + 4.3 + (rich ? 0.35 * chance(k, i) : 0.15); if (i === 2 && rich && (k === 5 || k === 4)) continue; m.at(rich ? 0.92 + 0.22 * chance(k, i + 9) : 1.02).quad(p(x0, H, 6.7), p(x1, H, 6.7), p(x1, y, 6.7), p(x0, y, 6.7)).at(0.7).quad(p(x1, H, 6.5), p(x0, H, 6.5), p(x0, y, 6.5), p(x1, y, 6.5)); }
  }
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2, r = 7.9 * Math.SQRT2, q = Math.PI / 4, e = (t: number): V => [r * Math.cos(t + q), H + 8.4, -r * Math.sin(t + q)]; m.at(0.9).tri([0, H + 13, 0], e(a), e(b)).at(0.5).tri([0, H + 12.7, 0], e(b), e(a)); }
  if (rich) for (const [x, z] of sq) m.at(0.85).beam(leg(x, z, H + 5), [x * 5.4, H + 9.4, z * 5.4], 0.5, 0.5, false);
  if (rich) { for (const x of [-0.8, 0.8]) m.at(0.95).beam([x, 0, -8.6], [x, H + 1.5, -6.9], 0.3, 0.25); for (let k = 1; k < 18; k++) { const y = k * 1.38; m.beam([-0.8, y, -8.6 + (1.7 * y) / (H + 1.5)], [0.8, y, -8.6 + (1.7 * y) / (H + 1.5)], 0.18, 0.18, false); } }
  else m.at(0.95).quad([0.9, 0, -8.6], [-0.9, 0, -8.6], [-0.9, H + 1, -7], [0.9, H + 1, -7]);
};
const pick = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
export const war: Forms = {
  ...pick(borderland, ['shingles', 'shingles-end']), ...pick(tents, ['tent-small', 'tent-walled', 'tent-store']), ...pick(camp, ['fire-ring', 'fire-ring-broken', 'faggots', 'embers', 'tripod', 'horse-line', 'lances', 'crates', 'casks', 'sacks', 'hay']),
  'great-crossbow': both([9.4, 5, 9.2], crossbow, { keep: 0.5 }),
  'stake-row': both([12, 5.6, 4], stakes, { stretch: [1.45, 1.35, 1.35], keep: 0.4 }),
  'archers-tower': both([15.8, 37, 16], tower, { keep: 0.6 }),
};
