// The Shaido's camp round Malden, and the aqueduct with its windmills in the hills above it. From Crossroads of Twilight 8 and 9 and
// Knife of Dreams 5, 26, 28 and 29. Tents come several to a part, for there are thousands.
import type { Form, Forms } from '../format';
import { plaza } from '../aiel/plaza';
import { parts as sisters } from '../camp-sisters/parts';
import { Model, chance, type V } from '../model';
import { SMALL, WALLED, tent, type Cut } from '../travelers/tents';
import { things as tarabon } from '../taraboner/things';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.3, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
type Spot = readonly [x: number, z: number, turn: number];
/** Draws the same thing at several spots. */
function copies(m: Model, spots: readonly Spot[], draw: (i: number) => void) {
  spots.forEach(([x, z, turn], i) => { const from = m.pos.length; draw(i); const c = Math.cos(turn), s = Math.sin(turn); for (let k = from; k < m.pos.length; k += 3) { const u = m.pos[k], v = m.pos[k + 2]; m.pos[k] = x + u * c - v * s; m.pos[k + 2] = z + u * s + v * c; } });
}
/** Half a dozen low tents, each pitched as its owner pleased. */
const LOW_A: readonly Spot[] = [[-33, -25, 0.3], [-3, -31, -0.4], [31, -22, 0.9], [-29, 14, 1.3], [5, 9, 0.1], [34, 25, -0.5], [-5, 35, 1.9]], LOW_B: readonly Spot[] = [[-31, -30, -0.6], [8, -20, 0.5], [36, -31, 0.1], [-35, 7, 0.2], [25, 15, 1.5], [-9, 27, -0.3]];
const low = (spots: readonly Spot[]) => (m: Model, rich: boolean) => copies(m, spots, (i) => {
  const t = 0.9 + 0.2 * chance(i, 31);
  if (rich) { const from = m.shade.length; plaza['tent-low'].fine(m); for (let k = from; k < m.shade.length; k++) m.shade[k] *= t; return; }
  const a: V = [-8.2, 0, 7.2], b: V = [8.2, 0, 7.2], c: V = [8.2, 0, -7.2], d: V = [-8.2, 0, -7.2], p: V = [-4, 4.3, 0], q: V = [4, 4.3, 0];
  m.at(t).quad(a, b, q, p).quad(c, d, p, q).at(t * 0.92).tri(b, c, q).tri(d, a, p).at(0.2).tri([-1.9, 0, 7.3], [1.9, 0, 7.3], [0, 2.6, 4.6]);
});
/** Tents that were somebody else's, all facing the same way: peaked ones, or walled ones. */
const PEAKED: readonly Spot[] = [[-30, -22, 0], [-9, -27, 0], [12, -19, 0], [31, -25, 0], [-22, 18, 0], [1, 14, 0], [25, 20, 0]], WALLS: readonly Spot[] = [[-26, -21, 0], [3, -25, 0], [30, -18, 0], [-15, 19, 0], [17, 23, 0]];
const several = (spots: readonly Spot[], c: Cut) => (m: Model, rich: boolean) => copies(m, spots, (i) => {
  if (rich) { tent(m, { ...c, panels: Math.min(c.panels, 4), ropes: 1, edge: undefined }, true); return; } // with fewer folds and ropes than a tent by itself
  const w = c.w / 2, d = c.d / 2, h = c.h, e = c.wall, t = 0.94 + 0.1 * chance(i, 37);
  m.at(t).quad([w, e, d], [w, e, -d], [0, h, -d], [0, h, d]).quad([-w, e, -d], [-w, e, d], [0, h, d], [0, h, -d]).at(t * 0.9).quad([w, -0.3, d], [w, -0.3, -d], [w, e, -d], [w, e, d]).quad([-w, -0.3, -d], [-w, -0.3, d], [-w, e, d], [-w, e, -d]);
  for (const s of [1, -1]) { const q: V[] = [[-w * s, -0.3, d * s], [w * s, -0.3, d * s], [w * s, e, d * s], [0, h, d * s], [-w * s, e, d * s]]; m.at(t * 0.93).tri(q[0], q[1], q[2]).tri(q[0], q[2], q[3]).tri(q[0], q[3], q[4]); }
  m.at(0.13).tri([-1.6, 0, d + 0.08], [1.6, 0, d + 0.08], [0, h * 0.7, d + 0.08]);
});
/** Cloth and poles that nobody came back for. */
const fallen = (m: Model, rich: boolean) => copies(m, [[-19, -9, 0.4], [9, 6, 2], [25, -14, -0.7], [-12, 20, 1.2]], (i) => {
  const nx = rich ? 6 : 2, nz = rich ? 5 : 2, p = (a: number, b: number): V => { const u = (a / nx) * 2 - 1, v = (b / nz) * 2 - 1, edge = (1 - Math.abs(u) ** 2) * (1 - Math.abs(v) ** 2); return [u * 7.5 + 1.1 * Math.sin(b * 2 + i), edge > 0.01 ? 0.25 + 1.5 * edge * (0.5 + chance(a + i * 9, b)) : 0, v * 6 + 0.9 * Math.sin(a * 2.4 + i)]; };
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) m.at(0.8 + 0.3 * chance(a + i, b + 3)).quad(p(a, b + 1), p(a + 1, b + 1), p(a + 1, b), p(a, b));
  m.at(0.6).beam([-6, 0.5, -3 + i], [7, 1.9, 2], 0.3, 0.3);
});
/** What a hundred thousand people leave lying: rags, broken baskets and pots, bones, ashes. */
/** Which of it one still sees from afar: a few, as far from each other as they can be. */
const farOut = (() => { const at = Array.from({ length: 46 }, (_, i) => { const r = 27 * Math.sqrt(chance(i, 41)); return [r * Math.cos(i * 2.4), r * Math.sin(i * 2.4)]; }), some = new Set([0]), alone = (i: number) => Math.min(...[...some].map((j) => Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]))); while (some.size < 15) some.add(at.reduce((p, _, i) => (alone(i) > alone(p) ? i : p), 0)); return some; })();
const litter = (m: Model, rich: boolean) => { for (let i = 0; i < 46; i++) { if (!rich && !farOut.has(i)) continue; const a = i * 2.4, r = 27 * Math.sqrt(chance(i, 41)), x = r * Math.cos(a), z = r * Math.sin(a), k = 0.5 + 1.3 * chance(i, 42), t = chance(i, 43) * 3, c = Math.cos(t) * k, s = Math.sin(t) * k, y = 0.12 + 0.35 * chance(i, 44); m.at(0.45 + 0.75 * chance(i, 45)).quad([x - c + s, 0.05, z - s - c], [x - c - s, y, z - s + c], [x + c - s, 0.05, z + s + c], [x + c + s, y, z + s - c]); } };

// ---------- The water
/** Feet from pier to pier, and the depth of the channel with its walls and roof. */
export const SPAN = 36, DECK = 8;
/** One arch, so high to the top of its roof. */
const arch = (top: number) => (m: Model, rich: boolean) => {
  const n = rich ? 12 : 5, r = 13.2, spring = Math.max(1, top - DECK - r - 2), D = 4.6, half = SPAN / 2, deck = top - 3, p = (i: number): [number, number] => [-r * Math.cos((i / n) * Math.PI), spring + Math.min(r, top - DECK - 2 - spring) * Math.sin((i / n) * Math.PI)], foot = -0.06 * top - 2;
  const wide = D + 0.018 * top; // tall piers are thicker at the foot
  for (const s of [1, -1]) {
    const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)), at = (x: number, y: number): V => [x, y, s * (wide + ((D - wide) * Math.max(0, y)) / top)];
    m.at(s > 0 ? 1 : 0.95); q(at(-half, foot), at(-r, foot), at(-r, spring), at(-half, spring)); q(at(r, foot), at(half, foot), at(half, spring), at(r, spring));
    q(at(-half, spring), at(-r, spring), at(-r, deck), at(-half, deck)); q(at(r, spring), at(half, spring), at(half, deck), at(r, deck));
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); q(at(...a), at(...b), at(b[0], deck), at(a[0], deck)); }
    if (rich) for (let j = 0; j < top / 3.2; j++) for (const e of [-1, 1]) { const y = j * 3.2, x = e * (r + 2.4) + 0.6 * (chance(j, e + 50) - 0.5); if (y + 3 > deck || chance(j, e + 51) > 0.7) continue; m.at(0.9 + 0.2 * chance(j, e + 52)); const z = s * (wide + ((D - wide) * y) / top + 0.14); q([x - 1.9, y, z], [x + 1.9, y, z], [x + 1.9, y + 2.9, z], [x - 1.9, y + 2.9, z]); }
  }
  m.at(0.62); for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); m.quad([...b, D], [...a, D], [...a, -D], [...b, -D]); }
  m.at(0.72).quad([-r, foot, wide], [-r, foot, -wide], [-r, spring, -D], [-r, spring, D]).quad([r, foot, -wide], [r, foot, wide], [r, spring, D], [r, spring, -D]);
  channel(m, top, rich);
  m.at(1.08).box(-half, top - DECK, -D - 0.5, half, top - DECK + 0.8, D + 0.5, 'lr');
  for (const e of [1, -1]) { const x = e * half; m.at(0.9).quad([x, foot, e * wide], [x, foot, -e * wide], [x, deck, -e * D], [x, deck, e * D]); }
};
/** The roof: slabs two feet wide laid across the channel, so that it is like a tunnel. */
function channel(m: Model, top: number, rich: boolean) {
  const half = SPAN / 2, D = 3.1;
  m.at(1.03).box(-half, top - 3.2, -D - 0.8, half, top - 0.55, D + 0.8, 'b');
  const n = rich ? 18 : 1; for (let i = 0; i < n; i++) { const w = SPAN / n; m.at(n > 1 ? 0.95 + 0.16 * chance(i, 61) : 1.04).box(-half + i * w + (n > 1 ? 0.06 : 0), top - 0.55, -D, -half + (i + 1) * w - (n > 1 ? 0.06 : 0), top, D, 'b'); }
}
/** Along a ridge it lies on the ground, as high as a tall man's shoulder. */
export const LOW_TOP = 5.4;
const ground = (m: Model, rich: boolean) => {
  const half = SPAN / 2, D = 3.9, top = LOW_TOP - 0.6;
  for (const s of [1, -1]) {
    const q = (x0: number, y0: number, x1: number, y1: number, z: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]) : m.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]));
    m.at(s > 0 ? 1 : 0.95); q(-half, -3, half, top, D);
    if (rich) for (let i = 0; i < 28; i++) { const j = i % 2, x = -half + 2.55 * (i >> 1) + j * 1.1; if (x + 2.3 > half) continue; m.at(0.88 + 0.24 * chance(i, s + 62)); q(x + 0.1, j * 2.3 + 0.1, x + 2.3, j * 2.3 + 2.2, D + 0.12); }
  }
  m.at(0.9).quad([half, -3, D], [half, -3, -D], [half, top, -D], [half, top, D]).quad([-half, -3, -D], [-half, -3, D], [-half, top, D], [-half, top, -D]);
  channel(m, LOW_TOP, rich);
};

// ---------- The mills
/** How high the axle is, and how long a sail from the axle to its tip. */
export const HUB = 40, ARM = 32;
const mill = (m: Model, rich: boolean) => {
  m.at(1).lathe([[13, -4], [12.4, 3], [10.2, 20], [8.6, 35], [9, 35.6], [9, 36.6]], rich ? 24 : 8, [0.92, 1, 1.04, 1.1, 1.1]);
  if (rich) for (let j = 0; j < 11; j++) for (let i = 0; i < 12; i++) { if (chance(i, j + 70) > 0.45) continue; const y = 1 + j * 3.1, r = 12.5 - 3.9 * (y / 35) + 0.02, a = ((i + (j % 2) / 2) / 12) * 6.283, b = a + 0.3, q = (t: number, h: number): V => { const o = 12.5 - 3.9 * ((y + h) / 35) + 0.16; return [o * Math.cos(t), y + h, o * Math.sin(t)]; }; if (r > 0) m.at(0.86 + 0.24 * chance(i, j)).quad(q(b, 0), q(a, 0), q(a, 2.6), q(b, 2.6)); }
  m.at(0.12).quad([-2, 0, 12.9], [2, 0, 12.9], [2, 7.4, 12.1], [-2, 7.4, 12.1]); m.at(1.15).beam([-2.5, 0, 12.7], [-2.5, 7.6, 11.9], 0.9, 0.9, false).beam([2.5, 0, 12.7], [2.5, 7.6, 11.9], 0.9, 0.9, false).box(-3.1, 7.4, 11.2, 3.1, 8.6, 12.7);
  for (const [t, y] of [[1.57, 19], [0.2, 15], [3.4, 23], [4.8, 15]] as const) { const turn = Math.PI / 8, near = (((t % (2 * turn)) + 2 * turn) % (2 * turn)) - turn, r = (12.5 - 3.9 * (y / 35)) * (rich ? 1 : Math.cos(turn) / Math.cos(near)) + 0.17, c = Math.cos(t), s = Math.sin(t), q = (u: number, h: number): V => [r * c - u * s, y + h, r * s + u * c]; m.at(0.14).quad(q(0.9, 0), q(-0.9, 0), q(-0.9, 2.6), q(0.9, 2.6)); }
};
/** The head, of boards, which turns with the wind: the axle comes out of it towards +z. */
const head = (m: Model, rich: boolean) => {
  m.at(1).lathe([[8.4, 0], [9.4, 0], [9.2, 2.2], [7, 6.6], [3.2, 9.6], [0, 10.4]], rich ? 20 : 8, [0.5, 0.85, 1, 1.1, 1.16]);
  m.at(0.9).box(-2.6, 1.4, 4, 2.6, 6, 10.2, 'k').at(0.7).beam([0, 3.4, 8], [0, 3.4, 13], 1.6, 1.6);
  m.at(0.8).beam([0, 4, -8], [0, -12, -24], 0.9, 0.9, rich); for (const s of [-1, 1]) m.at(0.8).beam([s * 5, 3, -7], [0, -10, -22], 0.5, 0.5, false); // the pole by which it is turned
};
/** Four arms with their lattices, round an axle as high as they are long. `cloth` draws the sails on them. */
const sails = (cloth: boolean) => (m: Model, rich: boolean) => {
  for (let i = 0; i < 4; i++) {
    const a = 0.42 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number, z = 0): V => [u * c - v * s, ARM + u * s + v * c, z];
    if (!cloth) { m.at(1).beam(q(0, 0, 0.3), q(ARM, 0, 0.3), 0.7, 0.7); if (rich) for (let j = 0; j < 12; j++) m.at(0.9).beam(q(7 + j * 2.25, -0.5), q(7 + j * 2.25, 6.4), 0.18, 0.18, false); for (const v of rich ? [3, 6.4] : [6.4]) m.at(0.9).beam(q(6.6, v), q(ARM - 0.3, v), 0.2, 0.2, false); continue; }
    m.lined((o) => { const n = rich ? 6 : 1; for (let j = 0; j < n; j++) { const u = 7 + (j * 24.4) / n, w = u + 24.4 / n, bow = (k: number) => 0.25 + (rich ? 0.35 * Math.sin((k / 24.4) * 3.1) : 0.2); o.at(0.96 + 0.06 * (j % 2)).quad(q(u, 0.3, 0.2), q(w, 0.3, 0.2), q(w, 6.3, bow(w - 7)), q(u, 6.3, bow(u - 7))); } }, 0.85);
  }
};

const pick = (from: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => { if (!from[n]) throw new Error(`no part ${n}`); return [n, from[n]]; }));
export const parts: Forms = {
  ...pick(sisters, 'tent-small tent-walled tent-store tent-command tent-round fire-ring fire-ring-broken faggots embers tripod wash-line washing washing-b horse-line mast crates casks sacks hay beast-horse beast-horse-grazing wagon wagon-hoops wagon-tilt carpet chair-arms lamp-stand water-cart runners wagon-body'),
  ...pick(plaza, 'tent-low'), ...pick(tarabon, 'rug rug-figure'),
  'low-seven': both([92, 4.6, 92], low(LOW_A)), 'low-six': both([92, 4.6, 92], low(LOW_B)),
  'peaked-seven': both([72, SMALL.h, 62], several(PEAKED, SMALL)), 'walled-five': both([78, WALLED.h, 70], several(WALLS, WALLED)),
  'tents-fallen': both([70, 2.4, 62], fallen), litter: both([54, 0.5, 54], litter, { stretch: 1.5 }),
  'arch-20': both([SPAN, 20, 10], arch(20), { stretch: [1.2, 1.5, 1.2] }), 'arch-40': both([SPAN, 40, 11], arch(40), { stretch: [1.2, 1.5, 1.2] }), 'arch-80': both([SPAN, 80, 12], arch(80), { stretch: [1.2, 1.5, 1.2] }), 'arch-120': both([SPAN, 120, 13.6], arch(120), { stretch: [1.2, 1.5, 1.2] }),
  'channel-low': both([SPAN, LOW_TOP, 8], ground, { stretch: [1.2, 2.2, 1.2] }),
  'mill-tower': both([25, 36.6, 25], mill, { stretch: 1.25 }), 'mill-head': both([18.8, 10.4, 37], head, { stretch: 1.25 }),
  'mill-arms': both([2 * ARM, 2 * ARM, 1], sails(false), { stretch: 1.25 }), 'mill-sails': both([2 * ARM, 2 * ARM, 1], sails(true), { stretch: 1.25 }),
};
