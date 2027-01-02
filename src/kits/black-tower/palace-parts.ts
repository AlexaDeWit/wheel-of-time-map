// What only Taim's palace has: marble walls without a window, the fist and lightning on its doors, the throne room, and the Stone.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { two } from './stone-parts';

type P = readonly [number, number];
const TAU = Math.PI * 2;
/** The throne room: a ring of this many flat sides. Feet from its middle: its walls, its columns, and the foot of its dome. */
export const SIDES = 24, WALL = 30, COLUMNS = 21, DOME = 22, /** How high its ceiling is. */ CEILING = 19;
const SIDE = 2 * WALL * Math.tan(Math.PI / SIDES);

/** One bay of a blind marble wall: a panel between flat piers. */
const marble = (m: Model, rich: boolean) => {
  m.at(1); for (const s of [-1, 1]) m.slab(s > 0 ? 5.1 : -6.25, 0, 0, s > 0 ? 6.25 : -5.1, 18, 0.8); m.at(1.06).slab(-6.25, 0, 0, 6.25, 1.8, 1.2).slab(-6.25, 16.4, 0, 6.25, 18, 1.2);
  if (!rich) return; m.at(0.8); for (const [x0, y0, x1, y1] of [[-4.2, 3, 4.2, 3.25], [-4.2, 15, 4.2, 15.25], [-4.2, 3, -3.95, 15.25], [3.95, 3, 4.2, 15.25]]) m.slab(x0, y0, 0, x1, y1, 0.25);
  for (const y of [7.1, 11.1]) m.at(0.82).quad([-3.9, y, 0.04], [3.9, y, 0.04], [3.9, y + 0.1, 0.04], [-3.9, y + 0.1, 0.04]); for (const s of [-1, 1]) m.at(1.08).slab(s * 5.7 - 0.7, 1.8, 0, s * 5.7 + 0.7, 2.7, 1).slab(s * 5.7 - 0.7, 15.5, 0, s * 5.7 + 0.7, 16.4, 1);
};
const column = (m: Model, rich: boolean) => { if (!rich) { m.lathe([[1.25, 0], [1, 1], [0.9, 15.6], [1.3, 17]], 7); return; } m.lathe([[1.35, 0], [1.35, 0.5], [1.15, 0.8], [1.2, 1.1], [1, 1.4], [1.02, 6], [0.88, 15.4], [1.02, 15.7], [1.3, 16.4], [1.3, 17]], 16, [0.95, 1.1, 0.9, 1.05, 1, 1, 0.8, 1, 1.05]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = (y: number, r: number, d: number): V => [r * Math.cos(a + d), y, r * Math.sin(a + d)]; m.at(0.72).quad(q(1.8, 1.05, 0.09), q(1.8, 1.05, -0.09), q(15, 0.93, -0.09), q(15, 0.93, 0.09)); } };
/** Cut in a spiral, three ropes of stone wound up from foot to head. */
const twist = (m: Model, rich: boolean) => {
  m.at(1.1).lathe([[1.9, 0], [1.9, 0.9], [1.5, 1.3]], rich ? 16 : 6).lathe([[1.5, 15.4], [2, 16.2], [2, 17]], rich ? 16 : 6); const n = rich ? 18 : 6, k = rich ? 26 : 1;
  const r = (i: number, j: number) => (rich ? 1.15 + 0.3 * Math.cos(3 * ((i / n) * TAU - (j / k) * 7)) : 1.25), p = (i: number, j: number): V => { const a = (i / n) * TAU; return [r(i, j) * Math.cos(a), 1.3 + (j / k) * 14.1, r(i, j) * Math.sin(a)]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) m.at(rich ? 0.3 + 1.05 * ((r(i + 0.5, j + 0.5) - 0.85) / 0.6) : 1).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1));
};
/** The inside of the dome, in rings that each overhang the one below. It shows only from within. */
const gilt = (m: Model, rich: boolean) => {
  const rings = rich ? 11 : 4, n = rich ? 48 : 11, q: P[] = []; for (let j = 0; j <= rings; j++) { const a = (j / rings) * 1.45, R = DOME * Math.cos(a), y = 25 * Math.sin(a); if (rich && j) q.push([q[q.length - 1][0], y - 0.01]); q.push([R, y]); }
  q.push([0, q[q.length - 1][1]]); const p = (k: number, i: number): V => { const a = ((i % n) / n) * TAU; return [q[k][0] * Math.cos(a), q[k][1], q[k][0] * Math.sin(a)]; };
  for (let k = 1; k < q.length; k++) for (let i = 0; i < n; i++) { m.at((rich && k % 2 ? 0.95 : 0.72) + (i % 2 && rich ? 0.1 : rich ? 0 : 0.06)); const a = p(k - 1, i), b = p(k - 1, i + 1), c = p(k, i + 1), d = p(k, i); m.tri(a, b, c); if (q[k][0] > 0) m.tri(a, c, d); }
};
const bay = (m: Model, rich: boolean) => { const e = SIDE / 2; m.at(1).box(-e, 0, -1, e, CEILING, 0, 'btlr'); if (!rich) return; m.at(1.08).slab(-e, 0, 0, e, 1.4, 0.35).slab(-e, CEILING - 1.6, 0, e, CEILING, 0.6).at(0.86); for (const [x0, y0, x1, y1] of [[-2.9, 3, 2.9, 3.2], [-2.9, 15.6, 2.9, 15.8], [-2.9, 3, -2.7, 15.8], [2.7, 3, 2.9, 15.8]]) m.slab(x0, y0, 0, x1, y1, 0.16); };
/** Broad stairs, going up towards the wall behind them. */
const flight = (m: Model, rich: boolean) => { const n = rich ? 26 : 5, H = 18, D = 30; for (let i = 0; i < n; i++) { const y = ((i + 1) * H) / n, z = D / 2 - (i * D) / n, d = D / n; m.at(0.84).quad([-22, y - H / n, z], [22, y - H / n, z], [22, y, z], [-22, y, z]).at(1.05).quad([-22, y, z], [22, y, z], [22, y, z - d], [-22, y, z - d]); } for (const s of [-1, 1]) { const q: V[] = [[s * 22, -1, D / 2], [s * 22, -1, -D / 2], [s * 22, H, -D / 2], [s * 22, 0.4, D / 2]]; m.at(0.95); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } };
/** The sloping wall at the side of the stairs. */
const cheek = (m: Model) => { const D = 15, x = 1.5, q = (s: number): V[] => [[s * x, -1, D], [s * x, -1, -D], [s * x, 21, -D], [s * x, 21, -D + 2], [s * x, 3, D - 1], [s * x, 3, D]]; for (const s of [1, -1]) { const p = q(s); m.at(1); for (let i = 1; i < p.length - 1; i++) if (s > 0) m.tri(p[0], p[i], p[i + 1]); else m.tri(p[0], p[i + 1], p[i]); } const a = q(-1), b = q(1); for (let i = 2; i < 5; i++) m.at(1.1).quad(a[i + 1], b[i + 1], b[i], a[i]); m.at(0.96).quad([-x, -1, D], [x, -1, D], [x, 3, D], [-x, 3, D]); };

const leaf = (m: Model, rich: boolean) => { m.at(1).slab(-3, 0, 0, 3, 14.5, 0.35); if (!rich) return; for (const [x0, y0, x1, y1] of [[-2.9, 0.1, -2.4, 14.4], [2.4, 0.1, 2.9, 14.4], [-2.4, 0.1, 2.4, 0.8], [-2.4, 13.7, 2.4, 14.4], [-2.4, 2.9, 2.4, 3.3]]) m.at(1.2).slab(x0, y0, 0.35, x1, y1, 0.55); };
/** A mailed fist, seen from the front, that holds three bolts of lightning. */
const fist = (m: Model, rich: boolean) => {
  const bolt = (turn: number) => { const c = Math.cos(turn), s = Math.sin(turn), at = (x: number, y: number): P => [x * c - y * s, 5 + x * s + y * c], q: P[] = [[0.1, 4.9], [-0.75, 2.5], [0.6, 2.9], [-0.35, 0.6]]; for (const k of [1, -1]) for (let i = 1; i < q.length; i++) { const w = (j: number) => 0.06 + 0.14 * j, [ax, ay] = q[i - 1], [bx, by] = q[i], f = ([x, y]: P) => at(k * x, k * y), a0 = f([ax - w(i - 1), ay]), a1 = f([ax + w(i - 1), ay]), b0 = f([bx - w(i), by]), b1 = f([bx + w(i), by]), v = ([x, y]: P, z = 0.3): V => [x, y, z]; m.at(1.25); if (ay > by) m.quad(v(b0), v(b1), v(a1), v(a0)); else m.quad(v(a1), v(b1), v(b0), v(a0)); if (rich) m.at(0.6).quad(v(b1), v(b1, 0), v(a1, 0), v(a1)).quad(v(a0), v(a0, 0), v(b0, 0), v(b0)); } };
  bolt(0); bolt(0.5); bolt(-0.5);
  m.at(0.6).plate([[-0.85, 1.6], [0.85, 1.6], [0.7, 4], [-0.7, 4]], 0, 0.5); m.at(rich ? 0.35 : 0.9).plate([[-1.35, 3.8], [1.35, 3.8], [1.5, 5.9], [1.1, 6.4], [-1.1, 6.4], [-1.5, 5.9]], 0, 0.55); // the cuff, and the hand
  if (!rich) return;
  for (let i = 0; i < 4; i++) { const x = -1.1 + i * 0.73; m.at(1.3).slab(x - 0.27, 4.85, 0.5, x + 0.27, 6.3, 0.9).at(0.5).slab(x - 0.28, 5.5, 0.5, x + 0.28, 5.62, 0.95); }
  m.at(1.2).slab(-1.4, 4.05, 0.5, 0.6, 4.6, 1); for (let j = 0; j < 3; j++) m.at(1.1).slab(-0.95 + j * 0.05, 1.7 + j * 0.75, 0.4, 0.95 - j * 0.05, 2.2 + j * 0.75, 0.65);
};

/** The Stone: one black block, its faces like a mirror, with two steps cut in its back. */
const block = (m: Model) => { m.at(1).box(-4, -0.1, -1.4, 4, 4.6, 3, 'b').at(1.2).box(-1.6, -0.1, -2.6, 1.6, 3, -1.4, 'bf').box(-1.6, -0.1, -3.8, 1.6, 1.5, -2.6, 'bf').box(-4, -0.1, -3.8, -1.6, 4.6, -1.4, 'bf').box(1.6, -0.1, -3.8, 4, 4.6, -1.4, 'bf'); };
/** What light does on a face like that. */
const sheen = (m: Model) => { for (const [a, w] of [[-3.1, 1.1], [-1.5, 0.4], [1.3, 1.6]]) m.at(1).quad([a, 0.1, 0.02], [a + w, 0.1, 0.02], [a + w + 1, 4.5, 0.02], [a + 1, 4.5, 0.02]); };
/** A shallow niche of stone two feet deep, for the board where names are posted. */
const niche = (m: Model, rich: boolean) => { m.at(1).box(-5, -0.5, -1, -4.2, 7.4, 1, 'b').box(4.2, -0.5, -1, 5, 7.4, 1, 'b').box(-4.2, -0.5, -1, 4.2, 1.8, 1, 'blr').box(-4.2, 1.8, -1, 4.2, 7.4, -0.6, 'btlr').at(1.1).box(-5.4, 7.4, -1.3, 5.4, 8, 1.4); if (rich) m.at(1.15).box(-4.2, 1.8, 0.4, 4.2, 2, 1.1, 'lrb'); };
const papers = (m: Model, rich: boolean) => { const n = 11; for (let i = 0; i < n; i++) { const x = -3.4 + (i % 4) * 2 + 0.4 * chance(i, 2), y = 2.5 + Math.floor(i / 4) * 1.6 + 0.3 * chance(i, 3), t = 0.16 * (chance(i, 4) - 0.5); m.at(0.95 + 0.1 * chance(i, 5)).quad([x - 0.5, y - t, 0.02], [x + 0.5, y + t, 0.02], [x + 0.5 - t, y + 1.3 + t, 0.02], [x - 0.5 - t, y + 1.3 - t, 0.02]); if (rich) for (let k = 0; k < 4; k++) m.at(0.45).quad([x - 0.35, y + 0.25 + k * 0.25, 0.04], [x + 0.3, y + 0.25 + k * 0.25, 0.04], [x + 0.3, y + 0.32 + k * 0.25, 0.04], [x - 0.35, y + 0.32 + k * 0.25, 0.04]); } };

const throne = (m: Model, rich: boolean) => {
  m.at(0.95).box(-1.9, 0, -1.7, 1.9, 2, 1.7, 'b').at(1).box(-2.1, 2, -1.8, 2.1, 9, -1.1, 'b'); for (const s of [-1, 1]) m.at(1.05).box(s * 2.1 - 0.4, 0, -1.8, s * 2.1 + 0.4, 4.1, 1.9, 'b'); m.at(1.1).plate([[-2.1, 9], [2.1, 9], [1.1, 10.4], [0, 11.2], [-1.1, 10.4]], -1.8, -1.1);
  if (!rich) return;
  for (const s of [-1, 1]) { m.at(1.25).lathe([[0, 4], [0.55, 4.3], [0.55, 4.8], [0, 5.1]], 8, undefined, s * 2.1, 1.6).lathe([[0.3, 9], [0.45, 9.6], [0, 10.6]], 7, undefined, s * 1.95, -1.45); for (let j = 0; j < 3; j++) m.at(j % 2 ? 1.25 : 0.7).box(s * 2.1 - 0.42, 0.6 + j, -1.5 + j * 0.2, s * 2.1 + 0.42, 1.1 + j, 1.6 - j * 0.2); }
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a); m.at(i % 2 ? 1.3 : 0.75).quad([c * 0.5 - s * 0.14, 7 + s * 0.5 - c * 0.14, -1.05], [c * 0.5 + s * 0.14, 7 + s * 0.5 + c * 0.14, -1.05], [c * 1.6 + s * 0.14, 7 + s * 1.6 + c * 0.14, -1.05], [c * 1.6 - s * 0.14, 7 + s * 1.6 - c * 0.14, -1.05]).quad([c * 1.6 + s * 0.14, 7 + s * 1.6 + c * 0.14, -1.05], [c * 0.5 + s * 0.14, 7 + s * 0.5 + c * 0.14, -1.05], [c * 0.5 - s * 0.14, 7 + s * 0.5 - c * 0.14, -1.05], [c * 1.6 - s * 0.14, 7 + s * 1.6 - c * 0.14, -1.05]); }
};
const dais = (m: Model) => { for (let i = 0; i < 3; i++) m.at(0.94 + 0.05 * i).box(-8 + i * 1.3, i, -5, 8 - i * 1.3, i + 1, 5 - i * 1.3, 'bk'); };
/** A tall stand with a round mirror behind its lamp. */
const stand = (m: Model, rich: boolean) => { m.at(1).lathe([[1, 0], [0.9, 0.2], [0.2, 0.5], [0.14, 5.6], [0.4, 5.9]], rich ? 10 : 4).plate(Array.from({ length: rich ? 18 : 7 }, (_, i): P => { const a = (i / (rich ? 18 : 7)) * TAU; return [1.15 * Math.cos(a), 6.9 + 1.15 * Math.sin(a)]; }), -0.5, -0.35); if (rich) m.at(1.5).plate(Array.from({ length: 18 }, (_, i): P => { const a = (i / 18) * TAU; return [0.95 * Math.cos(a), 6.9 + 0.95 * Math.sin(a)]; }), -0.34, -0.34); };
const lamp = (m: Model, rich: boolean) => m.at(1).lathe([[0, 0], [0.5, 0.3], [0.85, 1], [0.85, 1.2], [0.2, 1.9], [0, 2.1]], rich ? 10 : 5, [0.8, 1, 1.3, 1, 1.1]);
const checks = (m: Model) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) m.at(1).quad([-6 + i * 2, 0.06, -4 + j * 2], [-4 + i * 2, 0.06, -4 + j * 2], [-4 + i * 2, 0.06, -6 + j * 2], [-6 + i * 2, 0.06, -6 + j * 2]); };
/** A battle on a wall hanging: two hosts and their lances. The cloth is a part of its own. */
const battle = (m: Model, rich: boolean) => {
  const n = rich ? 7 : 3; for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const x = -3 + (i * 6) / (n - 1), y = 2 + row * 3.4, k = (i < n / 2 ? 1 : -1) * 0.9, w = rich ? 0.34 : 0.7; m.at(row ? 0.8 : 1.05).plate([[x - w, y], [x + w, y], [x + w * 0.6, y + 1.7], [x - w * 0.6, y + 1.7]], 0.02, 0.02); if (rich) { m.plate(Array.from({ length: 6 }, (_, q): P => [x + 0.25 * Math.cos(q * 1.047), y + 2 + 0.28 * Math.sin(q * 1.047)]), 0.02, 0.02); m.at(1.25); const a: V = [x - k * 0.2, y + 0.9, 0.05], b: V = [x + k, y + 2.9, 0.05]; if (k > 0) m.quad(a, [a[0] + 0.12, a[1] - 0.05, 0.05], [b[0] + 0.12, b[1] - 0.05, 0.05], b); else m.quad([a[0] - 0.12, a[1] - 0.05, 0.05], a, b, [b[0] - 0.12, b[1] - 0.05, 0.05]); } }
};
const cloth = (m: Model, rich: boolean) => { const n = rich ? 9 : 1, z = (x: number) => 0.2 + (rich ? 0.05 * Math.sin(x * 2.2) : 0); for (let i = 0; i < n; i++) { const a = -3.8 + (7.6 * i) / n, b = a + 7.6 / n; m.at(1).quad([a, 0, z(a)], [b, 0, z(b)], [b, 10, z(b)], [a, 10, z(a)]); } if (rich) m.at(0.5).beam([-4.1, 10, 0.2], [4.1, 10, 0.2], 0.25); };

export const palaceParts: Forms = {
  'marble-bay': { size: [12.5, 18, 1.2], stretch: 1.3, ...two(marble) }, 'walk-column': { size: [2.7, 17, 2.7], stretch: [1.4, 1.3, 1.4], ...two(column) },
  'twist-column': { size: [4, 17, 4], stretch: 1.3, ...two(twist) }, 'gilt-dome': { size: [44, 25, 44], stretch: 1.3, ...two(gilt) }, 'rotunda-bay': { size: [SIDE, CEILING, 1.6], stretch: 1.3, ...two(bay) },
  /** The ceiling over the walk behind the columns, and the ring they carry. Seen from below. */
  'rotunda-ceiling': { size: [63, 2, 63], stretch: 1.1, ...two((m, rich) => m.lathe([[DOME, 2.1], [DOME, 0], [31.4, 0], [31.4, 2.1], [DOME, 2.1]], rich ? 48 : 12, [1, 0.85, 0.9, 1])) },
  flight: { size: [44, 18, 30], stretch: [1.3, 1.3, 1.3], ...two(flight) }, 'flight-wall': { size: [3, 21, 30], stretch: 1.3, ...two(cheek) },
  'fist-door': { size: [6, 14.5, 0.6], stretch: 1.3, ...two(leaf) }, 'fist-lightning': { size: [4.9, 10, 1], stretch: 1.4, keep: 1, ...two(fist) },
  'pedestal-stone': { size: [8, 4.6, 6.8], stretch: 1.2, ...two(block) }, 'stone-sheen': { size: [8, 4.6, 0.1], stretch: 1.3, plain: 'bare', fine: sheen },
  'pedestal-niche': { size: [10.8, 8, 2.7], stretch: 1.2, ...two(niche) }, 'posted-names': { size: [8.4, 6, 0.1], stretch: 1.2, ...two(papers) },
  throne: { size: [5, 11.2, 3.7], stretch: 1.3, ...two(throne) }, 'steps-dais': { size: [16, 3, 10], stretch: 1.3, ...two(dais) }, 'stand-lamp': { size: [2.3, 8.1, 2], stretch: 1.2, ...two(stand) }, 'gilt-lamp': { size: [1.7, 2.1, 1.7], stretch: 1.4, ...two(lamp) },
  'dark-tiles': { size: [12, 0.1, 12], stretch: 1.4, keep: 2, ...two(checks) }, 'battle-cloth': { size: [7.6, 10.2, 0.4], stretch: 1.3, ...two(cloth) }, 'battle-hosts': { size: [7.6, 9, 0.1], stretch: 1.3, keep: 1, ...two(battle) },
};
