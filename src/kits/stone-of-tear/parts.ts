// What the Stone of Tear is made of: its battlements and its dome outside, and in its halls the columns, lamps and gilding, the
// iron of its cells, and what lies about in the Great Holding. Much of it stands in rooms alone: see docs/ROOMS.md.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { across, both, round, skin, TAU } from '../power/shape';
import { parts as power } from '../power/parts';

const ring = (r: number, y: number, n: number, x = 0, z = 0, flat = 1, from = 0): V[] => round(n, r, r * flat, from).map(([u, v]): V => [x + u, y, z - v]);
/** A flat shape with no thickness that lies against a wall, as seen from in front of it. */
const pane = (m: Model, x0: number, x1: number, y0: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A strip on the floor, or on cloth, along a run of points. */
const strip = (m: Model, run: readonly (readonly [number, number])[], wide: number, y: number) => { for (let i = 1; i < run.length; i++) { const [a, b] = [run[i - 1], run[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = ((b[1] - a[1]) / l) * wide * 0.5, nz = (-(b[0] - a[0]) / l) * wide * 0.5; m.quad([a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz]); } };
/** A limb of an animal or a figure, thick at some points and thin at others. */
const limb = (m: Model, path: V[], r: number[], sides: number, tone = 1) => { m.at(tone); skin(m, path.map((p, k) => { const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)]; return across(p, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], round(sides, r[k]), [0, 0, 1]); }), { tone: (i) => tone * (0.94 + 0.1 * (i % 2)) }); };
/** An animal that stands on four legs and looks along +x, `long` from chest to tail and `high` at the back. */
function beast(m: Model, rich: boolean, { long, high, body, neck, head, tail }: { long: number; high: number; body: number; neck: V; head: number; tail: V }) {
  const s = rich ? 8 : 4, x = long / 2;
  limb(m, [[-x, high - body * 0.2, 0], [-x * 0.6, high, 0], [x * 0.1, high - body * 0.1, 0], [x * 0.75, high, 0], [x, high - body * 0.1, 0]], [body * 0.5, body * 0.95, body * 0.8, body, body * 0.6], s);
  limb(m, [[x * 0.8, high, 0], neck, [neck[0] + head, neck[1] + head * 0.1, 0], [neck[0] + head * 2.4, neck[1] - head * 0.35, 0]], [body * 0.75, body * 0.45, head * 0.62, head * 0.26], s);
  limb(m, [[-x * 0.95, high, 0], tail], [body * 0.3, body * 0.14], rich ? 5 : 3);
  for (const [u, v] of [[-0.75, 1], [-0.68, -1], [0.72, 1], [0.66, -1]] as const) limb(m, [[x * u, high - body * 0.2, v * body * 0.5], [x * u + (u < 0 ? -0.06 : 0.04) * long, high * 0.5, v * body * 0.55], [x * u, 0, v * body * 0.55]], [body * 0.55, body * 0.25, body * 0.24], rich ? 6 : 3);
  for (const v of [-1, 1]) m.tri([neck[0] + head * 0.1, neck[1] + head * 0.4, v * head * 0.5], [neck[0] + head * 0.7, neck[1] + head * 0.4, v * head * 0.45], [neck[0] + head * 0.3, neck[1] + head * 1.1, v * head * 0.6]).tri([neck[0] + head * 0.7, neck[1] + head * 0.4, v * head * 0.45], [neck[0] + head * 0.1, neck[1] + head * 0.4, v * head * 0.5], [neck[0] + head * 0.3, neck[1] + head * 1.1, v * head * 0.6]);
}
/** Carved scrolls in a flat field, all starting from a middle line: runs of points, for carpets and carving. */
const scroll = (x: number, z: number, r: number, turn: number, way: number, n = 12): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = turn + way * t * 5.2, q = r * (1 - 0.82 * t); return [x + q * Math.cos(a), z + q * Math.sin(a)]; });
/** A door of rough planks, seen from both sides, its back at z = 0. `split` has lost a piece of it beside the lock. */
const planks = (m: Model, rich: boolean, split: boolean) => {
  const n = rich ? 6 : 3, w = 3.4 / n;
  for (let i = 0; i < n; i++) {
    const x = -1.7 + i * w, tone = 0.86 + 0.24 * chance(i, split ? 3 : 1), gone = split && i >= n - (rich ? 2 : 1);
    m.at(tone).box(x + 0.012, 0.04, 0.06, x + w - 0.012, gone ? 2.5 - 0.5 * chance(i, 9) : 6.6, 0.42);
    if (gone) m.box(x + 0.012, 3.9 + 0.7 * chance(i, 4), 0.06, x + w - 0.012, 6.6, 0.42);
  }
  for (const y of [1, 5.5]) m.at(0.34).box(-1.7, y, 0.42, split ? 0.6 : 1.66, y + 0.3, 0.5).box(-1.7, y, 0, split ? 0.6 : 1.66, y + 0.3, 0.06);
  if (!rich) return;
  for (const y of [1, 5.5]) for (let i = 0; i < (split ? 4 : 6); i++) m.at(0.5).stone(-1.45 + i * 0.58, y + 0.15, 0.07, 0.07, 0.56, 5);
  if (!split) m.at(0.3).box(0.95, 2.9, 0.42, 1.6, 3.8, 0.6).at(0.12).box(1.18, 3.1, 0.6, 1.3, 3.45, 0.61, 'k');
  m.at(0.2).slab(-0.5, 5.02, 0.42, 0.5, 5.28, 0.47); // the slot one looks in by
};
/** Something standing under a canvas: a skin over rings that lean and bulge by chance. */
const draped = (m: Model, rich: boolean, seed: number) => {
  const n = rich ? 18 : 7, rows = rich ? 9 : 4, at = (i: number, k: number): V => { const t = k / rows, a = (i / n) * TAU, fold = rich ? 0.13 * Math.sin(i * 2.1 + seed) * (1 - t) : 0, r = (1 - t ** 3.2) ** 0.5 * (1.05 + 0.22 * Math.sin(a * 2 + seed) + 0.14 * Math.sin(a * 3 + seed * 2) * (1 - t) + fold) * (1.28 - 0.42 * t); return [2.05 * r * Math.cos(a), 5 * t * (1 - 0.13 * (0.5 + 0.5 * Math.sin(a + seed)) * (t > 0.5 ? 1 : 0)), -1.6 * r * Math.sin(a)]; };
  skin(m, Array.from({ length: rows + 1 }, (_, k) => Array.from({ length: n }, (_, i) => at(i, k))), { ends: 'both', tone: (i, k) => 0.88 + 0.16 * Math.sin(i * 2.1 + seed + 1.2) * (rich ? 1 : 0) + 0.06 * (k / rows) });
};
const mirror = (m: Model, w: number, y0: number, y1: number, z: number, rich: boolean) => { // a gilded frame, with leaves round it
  const a = w / 2; m.at(0.96).slab(-a, y0, 0, -a + 0.42, y1, z).slab(a - 0.42, y0, 0, a, y1, z).slab(-a + 0.42, y0, 0, a - 0.42, y0 + 0.42, z).slab(-a + 0.42, y1 - 0.42, 0, a - 0.42, y1, z);
  m.at(1.1).plate([[-a * 0.62, y1 - 0.05], [a * 0.62, y1 - 0.05], [a * 0.34, y1 + 0.42], [0, y1 + 0.72], [-a * 0.34, y1 + 0.42]], 0, z * 0.9);
  if (rich) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) m.at(1.05 + 0.15 * (i % 2)).stone(s * (a - 0.21), y0 + 0.5 + ((y1 - y0 - 1) * i) / 8, 0.17, 0.27, z + 0.12, 6);
};

/** Things that only ever stand in a room, where nobody is far enough away for a plain form. */
const within = (size: Form['size'], make: (m: Model, rich: boolean) => unknown, more: Partial<Form> = {}): Form => ({ size, fine: (m) => make(m, true), plain: 'bare', ...more });
export const parts: Forms = {
  // ---------- Outside ----------
  /** Battlements along the edge of a wall: two teeth and the gaps beside them. Its back is towards whoever stands behind it. */
  merlons: both([12, 7.5, 2.6], (m, rich) => { m.at(0.97).box(-6, 0, 0, 6, 3.4, 2.6); for (const x of [-4.9, 1.1]) { m.at(1.01).box(x, 3.4, 0, x + 3.8, 7, 2.6, 'b'); if (rich) m.at(1.08).box(x - 0.15, 7, -0.15, x + 3.95, 7.5, 2.75).at(0.28).slab(x + 1.72, 3.9, 2.6, x + 2.08, 6.3, 2.62); } }, { stretch: 1.7 }),
  /** A slit to shoot from, in a hollow cut for the archer's aim. */
  arrowslit: both([3, 9, 0.5], (m, rich) => { m.at(1.07).slab(-1.5, 0, 0, -0.9, 9, 0.45).slab(0.9, 0, 0, 1.5, 9, 0.45).slab(-0.9, 8.4, 0, 0.9, 9, 0.45).slab(-0.9, 0, 0, 0.9, 0.5, 0.45); m.at(0.62); pane(m, -0.9, -0.24, 0.5, 8.4, 0.05); m.at(0.72); pane(m, 0.24, 0.9, 0.5, 8.4, 0.05); m.at(0.14); pane(m, -0.24, 0.24, 0.5, 8.4, 0.05); if (rich) m.at(0.14).box(-0.62, 4, 0.05, 0.62, 4.5, 0.07, 'k'); }, { stretch: 2 }),
  /** A tall narrow window, dark from outside. */
  'window-frame': both([5.4, 13, 0.6], (m, rich) => { m.at(0.2); pane(m, -1.7, 1.7, 1, 11.4, 0.04); m.at(1.06).slab(-2.5, 0.4, 0, -1.7, 11.6, 0.5).slab(1.7, 0.4, 0, 2.5, 11.6, 0.5).slab(-2.7, 0, 0, 2.7, 1, 0.6).slab(-2.6, 11.4, 0, 2.6, 12.3, 0.55); if (rich) m.at(1.1).plate([[-2, 12.3], [2, 12.3], [0, 13]], 0, 0.4).at(0.34).slab(-0.07, 1, 0.04, 0.07, 11.4, 0.1); }, { stretch: 1.6 }),
  /** Where the rain comes off the roofs, and its mark on the wall below. */
  spout: both([2, 15, 6], (m, rich) => { m.at(0.94).beam([0, 13.4, 0], [0, 12.9, 5.6], 1.7, 1.5); if (rich) m.at(0.3).box(-0.42, 12.55, 5.55, 0.42, 13.4, 5.75, 'k'); m.at(0.72); pane(m, -0.5, 0.5, 0, 12.4, 0.04); }, { stretch: 2 }),
  /** The dome over the Heart on its drum, as one sees it from the roofs. */
  'keep-dome': both([134, 92, 134], (m, rich) => m.lathe(rich ? [[67, 0], [67, 3], [64, 4], [64, 33], [67, 36], [67, 40], [63.5, 41], [62.5, 50], [59, 60], [53, 69], [44.5, 77], [34, 83.4], [22, 88], [11, 90.6], [5, 91.4], [0, 92]] : [[67, 0], [64, 4], [66, 38], [59, 60], [44.5, 77], [22, 88], [0, 92]], rich ? 56 : 15, rich ? [1.05, 1.08, 0.96, 1.02, 1.08, 1.05, 1, 1.02, 1, 1.02, 1, 1.02, 1, 1.05, 1.1] : undefined), { stretch: 1.3 }),
  /** The round tower with the anteroom in it. */
  'keep-drum': both([180, 54, 180], (m, rich) => m.lathe(rich ? [[89, 0], [87, 4], [86, 42], [90, 46], [90, 54], [0, 54]] : [[89, 0], [86, 42], [90, 46], [90, 54], [0, 54]], rich ? 48 : 16, rich ? [1.05, 1, 0.84, 1.05, 0.95] : [1, 0.84, 1.05, 0.95]), { stretch: 1.3 }),
  /** The stone round a great door fourteen feet wide and twenty high, with nothing in it. */
  'door-frame': both([25, 29, 2.6], (m, rich) => { for (const s of [-1, 1]) { const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]), put = (a: number, b: number, y0: number, y1: number, z: number, tone: number) => { const [p, q] = x(a, b); m.at(tone).slab(p, y0, 0, q, y1, z); }; put(7.1, 9.4, 0, 20.4, 1.4, 1.02); put(9.4, 12, 0, 20.4, 2.4, 1.06); if (rich) { put(9.1, 12.3, 0, 1.6, 2.6, 1.1); put(9.1, 12.3, 18.8, 20.4, 2.6, 1.1); } } m.at(1.04).slab(-12.5, 20.4, 0, 12.5, 23.4, 2.4).at(1.1).slab(-12.5, 23.4, 0, 12.5, 24.4, 2.6).at(0.98).plate([[-11, 24.4], [11, 24.4], [0, 29]], 0, 1.8); }, { stretch: 3 }),
  /** Two tall leaves of iron-bound oak, as flat as rooms need it: nothing of them has a back. */
  'great-door-to-rooms': both([14, 20, 0.1], (m, rich) => { const n = rich ? 14 : 2; for (let i = 0; i < n; i++) { m.at(0.84 + 0.2 * chance(i, 2)); pane(m, -7 + (i * 14) / n, -7 + ((i + 1) * 14) / n, 0, 20, 0.02); } for (const y of [2, 7.3, 12.6, 17.9]) { m.at(0.36); pane(m, -6.9, -0.15, y, y + 0.7, 0.06); pane(m, 0.15, 6.9, y, y + 0.7, 0.06); } m.at(0.2); pane(m, -0.08, 0.08, 0, 20, 0.07); if (rich) for (const y of [2, 7.3, 12.6, 17.9]) for (let i = 0; i < 12; i++) { const x = -6.4 + i * 1.16; m.at(0.62); pane(m, x - 0.13, x + 0.13, y + 0.2, y + 0.46, 0.09); } }, { stretch: 3 }),
  /** The same as a leaf that swings. */
  'great-door-leaf': within([14, 20, 0.7], (m, rich) => { const n = rich ? 12 : 3; for (let i = 0; i < n; i++) m.at(0.84 + 0.2 * chance(i, 2)).box(-7 + (i * 14) / n + 0.02, 0.1, 0.1, -7 + ((i + 1) * 14) / n - 0.02, 20, 0.6); for (const y of [2, 7.3, 12.6, 17.9]) m.at(0.36).box(-6.9, y, 0.6, 6.9, y + 0.7, 0.7).box(-6.9, y, 0, 6.9, y + 0.7, 0.1); }, { stretch: 3 }),

  // ---------- The Heart of the Stone ----------
  /** One of the forest of columns: polished redstone, ten feet through, from its plinth to where the vault springs. */
  'redstone-column': both([11.6, 54, 11.6], (m, rich) => {
    m.at(0.94).box(-5.8, 0, -5.8, 5.8, 1.5, 5.8, 'b');
    m.lathe(rich ? [[5.55, 1.5], [5.7, 2.1], [5.25, 2.7], [5.4, 3.3], [5, 4], [5, 14], [5, 25], [5, 36], [5, 46.4], [5.4, 47], [5.1, 47.6], [5.3, 48.6], [6, 51]] : [[5.6, 1.5], [5, 4], [5, 46.5], [6, 51]], rich ? 22 : 9, rich ? [1.05, 1.12, 0.85, 1.05, 1, 1, 1, 1, 0.9, 1.1, 0.95, 1.08] : undefined);
    m.at(1.03).box(-5.8, 51, -5.8, 5.8, 54, 5.8, 't');
  }, { stretch: [3, 3, 3] }),
  /** A golden lamp on its golden chain, with four wicks. */
  'hall-lamp': within([3.2, 24, 3.2], (m, rich) => {
    const s = rich ? 12 : 5; m.lathe([[0, 0], [0.16, 0.12], [0.1, 0.4], [0.7, 0.75], [1.3, 1.25], [1.5, 1.75], [1.38, 1.85], [0.4, 1.5], [0.22, 2.2], [0.34, 2.5], [0, 2.9]], s, [1, 0.9, 1.1, 1, 1.08, 1.15, 0.7, 0.9, 1.1, 1]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.at(1).beam([1.38 * Math.cos(a), 1.8, 1.38 * Math.sin(a)], [0.1 * Math.cos(a), 5, 0.1 * Math.sin(a)], 0.08, 0.08, false); }
    const n = rich ? 18 : 2, h = 19 / n; for (let i = 0; i < n; i++) { const y = 5 + i * h, w = rich ? 0.17 : 0.08; m.at(0.9 + 0.2 * (i % 2)); if (rich && i % 2) m.box(-0.045, y - 0.08, -w, 0.045, y + h + 0.08, w); else m.box(-w, y - 0.08, -0.045, w, y + h + 0.08, 0.045); }
  }, { stretch: [1.6, 2.6, 1.6] }),
  'hall-lamp-flames': both([2.6, 0.9, 2.6], (m, rich) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5, x = 1.1 * Math.cos(a), z = 1.1 * Math.sin(a); m.at(1 + 0.1 * (i % 2)).lathe([[0.05, 0], [0.2, 0.28], [0.13, 0.56], [0, 0.9]], rich ? 6 : 3, [0.85, 1.1, 1.3], x, z); } m.at(0.95).lathe([[1.2, 0.02], [0, 0.12]], rich ? 12 : 4); }, { stretch: 2 }),
  /** A tall gilded stand with four lamps on its arms, and their flames. */
  'stand-lamp': within([2.8, 7, 2.8], (m, rich) => { const s = rich ? 10 : 5; m.lathe([[1, 0], [1.05, 0.2], [0.55, 0.5], [0.2, 0.9], [0.13, 2.4], [0.24, 2.7], [0.12, 3], [0.1, 5.6], [0.22, 5.9], [0.1, 6.2], [0, 6.9]], s, [0.9, 1.1, 1, 1, 1.1, 0.9, 1, 1.1, 1, 1]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, c = Math.cos(a), d = Math.sin(a); m.at(1).beam([0.1 * c, 5.3, 0.1 * d], [1.02 * c, 6, 1.02 * d], 0.12, 0.12, false); m.lathe([[0.04, 5.85], [0.3, 6.05], [0.36, 6.35], [0, 6.3]], rich ? 8 : 4, [0.9, 1.1, 0.7], 1.05 * c, 1.05 * d); } }, { stretch: 1.4 }),
  'stand-flames': both([2.5, 0.5, 2.5], (m, rich) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; m.at(1).lathe([[0.03, 0], [0.11, 0.16], [0, 0.5]], rich ? 6 : 3, [0.9, 1.25], 1.05 * Math.cos(a), 1.05 * Math.sin(a)); } }, { stretch: 1.4 }),
  /** The hole that the sword left in a floorstone. */
  'sword-hole': both([0.3, 0.02, 0.09], (m) => m.at(0.1).quad([-0.13, 0.015, 0.04], [0.13, 0.015, 0.04], [0.13, 0.015, -0.04], [-0.13, 0.015, -0.04]), { stretch: 2 }),
  'floor-cracks': power['floor-cracks'], callandor: power.callandor, 'callandor-sunk': power['callandor-sunk'], 'callandor-laid': power['callandor-laid'], 'sword-stand': power['sword-stand'], 'stand-gems': power['stand-gems'], 'stand-gems-b': power['stand-gems-b'], 'redstone-doorway': power['redstone-doorway'],

  // ---------- Halls and the king's rooms ----------
  /** Cloth on a wall, and what is woven into it: a border, hills, and a rider under a rising sun. */
  'tapestry-cloth': both([9, 11, 0.3], (m, rich) => { const n = rich ? 9 : 1; for (let i = 0; i < n; i++) { const x = -4.5 + (i * 9) / n; m.at(0.92 + 0.14 * (i % 2)).slab(x, 0, 0, x + 9 / n, 10.7, 0.16 + 0.05 * (i % 2)); } m.at(0.5).beam([-4.9, 10.8, 0.15], [4.9, 10.8, 0.15], 0.24, 0.24); }, { stretch: 1.7 }),
  'tapestry-cloth-woven': both([9, 11, 0.32], (m, rich) => {
    const z = 0.235; m.at(1.05); pane(m, -4.2, -3.8, 0.5, 10.2, z); pane(m, 3.8, 4.2, 0.5, 10.2, z); pane(m, -3.8, 3.8, 0.5, 0.9, z); pane(m, -3.8, 3.8, 9.8, 10.2, z);
    const sun: V[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [1.5 + 1.1 * Math.cos(a), 6 + 1.1 * Math.sin(a), z]; }); for (let i = 1; i < 9; i++) m.at(1.15).tri([1.5, 6, z], sun[i - 1], sun[i]);
    if (!rich) { m.at(0.9); pane(m, -3, 2.6, 2, 4.4, z); return; }
    for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.15, y = 2 + 1.1 * Math.sin(i * 1.9); m.at(0.85 + 0.2 * (i % 2)).tri([x - 0.9, 1.3, z], [x + 1.3, 1.3, z], [x + 0.2, y + 1.3, z]); }
    m.at(1.1).plate([[-2.6, 4.2], [-0.4, 4.2], [-0.2, 5.4], [-0.9, 5.2], [-1, 5.9], [-1.5, 6], [-1.6, 5.2], [-2.6, 5.1]], z - 0.02, z); for (const x of [-2.4, -2, -0.9, -0.5]) pane(m, x, x + 0.16, 3.2, 4.25, z);
  }, { stretch: 1.7 }),
  pedestal: both([2.2, 3.6, 2.2], (m, rich) => { m.at(1.05).box(-1.1, 0, -1.1, 1.1, 0.4, 1.1, 'b'); m.lathe([[0.9, 0.4], [0.66, 0.9], [0.62, 2.9], [0.86, 3.2]], rich ? 12 : 6, [1, 1, 0.9]); m.at(1.08).box(-1.05, 3.2, -1.05, 1.05, 3.6, 1.05); }, { stretch: 1.5 }),
  /** Figures of gold and silver: a stag and a wolf from a mantel, a leopard and the deer it has caught. */
  stag: within([2.4, 3, 0.9], (m, rich) => { beast(m, rich, { long: 1.5, high: 1.35, body: 0.26, neck: [0.95, 2, 0], head: 0.15, tail: [-0.95, 1.5, 0] }); for (const s of [-1, 1]) { const p = (t: number, out = 0): V => [0.95 - 0.25 * t + out * 0.3, 2.15 + 0.85 * t, s * (0.06 + 0.3 * Math.sin(t * 2))]; limb(m, [p(0), p(0.5), p(1)], [0.045, 0.04, 0.015], rich ? 5 : 3, 1.1); if (rich) for (const t of [0.25, 0.5, 0.75]) limb(m, [p(t), [p(t)[0] + 0.24, p(t)[1] + 0.2, p(t)[2] * 1.15]], [0.035, 0.012], 4, 1.1); } }, { stretch: 1.5 }),
  wolf: within([2.3, 1.6, 0.8], (m, rich) => beast(m, rich, { long: 1.4, high: 0.95, body: 0.27, neck: [0.85, 1.25, 0], head: 0.17, tail: [-1, 0.55, 0] }), { stretch: 1.5 }),
  /** What was left of them once Rand had been angry. */
  'melted-lump': both([1.6, 0.6, 1.1], (m, rich) => m.lathe([[0.75, 0], [0.7, 0.16], [0.42, 0.3], [0.3, 0.48], [0, 0.58]], rich ? 9 : 5, [0.9, 1.05, 0.95, 1.1]), { stretch: 1.8 }),
  'wolf-eyes': both([0.1, 0.06, 0.3], (m) => { for (const s of [-1, 1]) m.at(1.2).box(-0.03, 0, s * 0.1 - 0.025, 0.03, 0.06, s * 0.1 + 0.025); }, { stretch: 2 }),
  leopard: within([2.6, 1.5, 0.8], (m, rich) => beast(m, rich, { long: 1.7, high: 0.9, body: 0.24, neck: [1, 1.05, 0], head: 0.17, tail: [-1.2, 1.4, 0] }), { stretch: 1.5 }),
  /** A bed for five, with heavy gilded posts, and what lies on it. */
  'great-bed': within([11, 11, 9], (m, rich) => {
    for (const x of [-5.2, 5.2]) for (const z of [0.4, 8.4]) m.lathe(rich ? [[0.34, 0], [0.3, 0.8], [0.42, 1.3], [0.26, 1.9], [0.24, 5], [0.36, 5.5], [0.22, 6], [0.2, 9.8], [0.34, 10.2], [0.34, 10.6]] : [[0.32, 0], [0.24, 5], [0.34, 10.6]], rich ? 9 : 4, undefined, x, z);
    m.at(0.95).box(-5.2, 1, 0.3, 5.2, 1.9, 8.5).at(1.05).slab(-5, 1.9, 0.15, 5, 5.2, 0.5).plate([[-4.6, 5.2], [4.6, 5.2], [2.4, 6.5], [0, 7.1], [-2.4, 6.5]], 0.15, 0.45, true); m.at(0.9).slab(-5, 1.9, 0, 5, 5.2, 0.15);
    for (const [x0, z0, x1, z1] of [[-5.5, 0, 5.5, 0.5], [-5.5, 8.2, 5.5, 8.8], [-5.5, 0.5, -4.9, 8.2], [4.9, 0.5, 5.5, 8.2]]) m.at(1.06).box(x0, 10.3, z0, x1, 11, z1);
    if (rich) for (let i = 0; i < 9; i++) m.at(1.15).stone(-4.2 + i * 1.05, 3.6 + 0.9 * Math.sin((i / 8) * Math.PI), 0.3, 0.42, 0.62, 7);
  }, { stretch: 1.3 }),
  'great-bedding': both([10.2, 2.2, 8], (m, rich) => { m.at(1).box(-5, 0, 0.6, 5, 1.1, 8, 'b'); m.at(0.93).box(-5.1, 0.25, 2.6, 5.1, 1.25, 8.05, 'b'); if (rich) for (let i = 0; i < 4; i++) m.at(1.08 + 0.04 * (i % 2)).lathe([[0.95, 1.1], [1.05, 1.5], [0.7, 1.95], [0, 2.1]], 9, undefined, -3.6 + i * 2.4, 1.7); else m.box(-4.4, 1.1, 0.9, 4.4, 1.9, 2.4, 'b'); }, { stretch: 1.3 }),
  'bed-curtains': both([11, 9, 9], (m, rich) => { const fold = rich ? 6 : 1; for (const [x, z] of [[-5.2, 0.9], [5.2, 0.9], [-5.2, 7.6], [5.2, 7.6]]) for (let i = 0; i < fold; i++) { const w = 1.4 / fold; m.at(0.86 + 0.2 * (i % 2)).box(x - 0.1 - 0.05 * (i % 2), 0.3, z - 0.4 + i * w, x + 0.1 + 0.05 * (i % 2), 9, z - 0.4 + (i + 1) * w); } m.at(1).box(-5.3, 8.2, 8.5, 5.3, 9, 8.62); }, { stretch: 1.3 }),
  'gilt-chair': both([2.8, 5, 2.6], (m, rich) => { for (const x of [-1.15, 1.15]) { m.at(0.95).box(x - 0.14, 0, -1.2, x + 0.14, 4.2, -0.9).box(x - 0.14, 0, 0.9, x + 0.14, 2.5, 1.2).box(x - 0.16, 2.5, -0.95, x + 0.16, 2.75, 1.25); } m.at(1).box(-1.25, 1.3, -1.2, 1.25, 1.6, 1.2).at(1.06).box(-1.05, 2.1, -1.15, 1.05, 4.2, -0.95).plate([[-1.3, 4.2], [1.3, 4.2], [0.7, 4.75], [0, 5], [-0.7, 4.75]], -1.18, -0.9, true); if (rich) for (let i = 0; i < 5; i++) m.at(1.2).stone(-0.8 + i * 0.4, 3.9 + 0.15 * Math.sin((i / 4) * Math.PI), 0.13, 0.16, -0.85, 6); }, { stretch: 1.3 }),
  'gilt-wardrobe': both([6.4, 9.4, 2.6], (m, rich) => { m.at(0.9).box(-3, 0.4, 0, 3, 8.4, 2.3).at(1.05).box(-3.2, 0, 0, 3.2, 0.5, 2.5).box(-3.2, 8.4, 0, 3.2, 9, 2.5).plate([[-2.6, 9], [2.6, 9], [0, 9.4]], 0.2, 2.2, true); for (const s of [-1, 1]) { const a = s < 0 ? -2.8 : 0.1; m.at(1.02).slab(a, 0.8, 2.3, a + 2.7, 8.1, 2.42); if (rich) for (const y of [1.1, 3.5, 5.9]) m.at(0.82).slab(a + 0.3, y, 2.42, a + 2.4, y + 1.9, 2.46).at(1.2).plate([[a + 0.6, y + 0.95], [a + 1.35, y + 0.35], [a + 2.1, y + 0.95], [a + 1.35, y + 1.6]], 2.46, 2.52); m.at(1.25).slab(s * 0.3 - 0.07, 4, 2.42, s * 0.3 + 0.07, 4.9, 2.6); } }, { stretch: 1.4 }),
  'gilt-chest': both([4.8, 2.9, 2.3], (m, rich) => { m.at(0.72).box(-2.2, 0.35, -1, 2.2, 1.9, 1); const lid = (k: number): [number, number] => { const a = (k / 6) * Math.PI; return [1.02 * Math.cos(a), 1.9 + 0.9 * Math.sin(a)]; }; for (let k = 0; k < 6; k++) { const [z0, y0] = lid(k), [z1, y1] = lid(k + 1); m.at(0.78 + 0.05 * (k % 2)).quad([-2.25, y0, z0], [2.25, y0, z0], [2.25, y1, z1], [-2.25, y1, z1]).tri([2.25, 1.9, 0], [2.25, y1, z1], [2.25, y0, z0]).tri([-2.25, 1.9, 0], [-2.25, y0, z0], [-2.25, y1, z1]); } for (const x of [-1.9, 0, 1.9]) m.at(1.15).box(x - 0.16, 0.3, -1.08, x + 0.16, 1.98, 1.08); for (const x of [-2, 2]) for (const z of [-0.85, 0.85]) m.at(1).box(x - 0.2, 0, z - 0.2, x + 0.2, 0.4, z + 0.2); if (rich) m.at(1.25).slab(-0.25, 1.3, 1.08, 0.25, 1.95, 1.16); }, { stretch: 1.4 }),
  'wall-mirror': both([4.8, 7.8, 0.5], (m, rich) => mirror(m, 4.8, 0, 7, 0.36, rich), { stretch: 1.4 }),
  'mirror-glass': both([4, 6.3, 0.1], (m, rich) => { m.at(1.25); pane(m, -2, 2, 0, 6.3, 0.06); if (rich) { m.at(1.5).quad([-1.5, 1, 0.075], [-0.9, 1, 0.075], [1.5, 5.6, 0.075], [0.9, 5.6, 0.075]); } }, { stretch: 1.6 }),
  /** Doors, hearth and hangings fit for kings. */
  'marble-mantel': both([13, 13, 3.4], (m, rich) => { m.at(0.2); pane(m, -4, 4, 0, 6, 0.2); for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-6.2, -4] : [4, 6.2]; m.at(0.5); if (s < 0) m.quad([-4, 0, 2.2], [-4, 0, 0], [-4, 6, 0], [-4, 6, 2.2]); else m.quad([4, 0, 0], [4, 0, 2.2], [4, 6, 2.2], [4, 6, 0]); m.at(1).slab(a, 0, 0, b, 6, 2.2); if (rich) m.at(1.08).slab(a + 0.3, 0.7, 2.2, b - 0.3, 5.4, 2.4).at(1.1).slab(a - 0.1, 0, 0, b + 0.1, 0.6, 2.5); } m.at(0.45).quad([-4, 6, 0], [4, 6, 0], [4, 6, 2.2], [-4, 6, 2.2]); m.at(1.02).slab(-6.2, 6, 0, 6.2, 7.3, 2.3).at(1.12).slab(-6.5, 7.3, 0, 6.5, 7.8, 3.4).at(0.96).slab(-5.4, 7.8, 0, 5.4, 12.3, 1.3).at(1.08).slab(-5.8, 12.3, 0, 5.8, 13, 1.7); if (rich) for (let i = 0; i < 11; i++) m.at(1.14).stone(-5 + i, 6.65, 0.34, 0.42, 2.45, 7); }, { stretch: 1.3 }),
  'silk-curtains': both([7, 13, 0.7], (m, rich) => { for (const s of [-1, 1]) { const n = rich ? 7 : 1; for (let i = 0; i < n; i++) { const x = s * (1.9 + (i * 1.6) / n) - (s < 0 ? 1.6 / n : 0); m.at(0.84 + 0.24 * (i % 2)).box(x, 0, 0.1, x + 1.6 / n, 12.6, 0.38 + 0.1 * (i % 2)); } } m.at(0.95).box(-3.5, 11.9, 0.1, 3.5, 12.9, 0.62); }, { stretch: 1.4 }),
  /** The eagles on them, in gold thread, and the rod they hang by. */
  'curtain-eagles': both([7, 13, 0.8], (m, rich) => { m.at(1).beam([-3.5, 13, 0.3], [3.5, 13, 0.3], 0.26, 0.26); for (const s of [-1, 1]) for (const y of rich ? [1.6, 4.6, 7.6, 10.4] : [3, 8]) { const x = s * 2.7, z = 0.53, k = rich ? 0.62 : 0.9; m.at(1.1).tri([x - k, y + k * 1.1, z], [x - 0.1 * k, y, z], [x, y + k * 0.7, z]).tri([x, y + k * 0.7, z], [x + 0.1 * k, y, z], [x + k, y + k * 1.1, z]).tri([x - 0.3 * k, y - 0.6 * k, z], [x + 0.3 * k, y - 0.6 * k, z], [x, y + k * 0.9, z]); } }, { stretch: 1.4 }),
  /** A carpet from Tarabon, and its scrolls in two more colours. */
  'rug-great': both([20, 0.08, 14], (m) => m.at(0.95).box(-10, 0, -7, 10, 0.05, 7, 'b'), { stretch: 1.8 }),
  'rug-scrolls': both([20, 0.1, 14], (m, rich) => { m.at(1); for (const [x0, z0, x1, z1] of [[-9.6, -6.6, 9.6, -6.1], [-9.6, 6.1, 9.6, 6.6], [-9.6, -6.1, -9.1, 6.1], [9.1, -6.1, 9.6, 6.1]]) m.quad([x0, 0.075, z1], [x1, 0.075, z1], [x1, 0.075, z0], [x0, 0.075, z0]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) strip(m, scroll(-7 + i * 3.5, s * 2.9, 1.8, i * 1.3, s, rich ? 14 : 4), 0.3, 0.075); }, { stretch: 1.8 }),
  'rug-scrolls-b': both([20, 0.12, 14], (m, rich) => { m.at(1); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) strip(m, scroll(-5.2 + i * 3.5, s * 1.1 + s * 3.4 * (i % 2), 1.3, i * 2.1, -s, rich ? 12 : 4), 0.26, 0.095); for (const s of [-1, 1]) strip(m, [[-8.7, s * 5.7], [8.7, s * 5.7]], 0.25, 0.095); }, { stretch: 1.8 }),
  /** Gold in a floor of black marble, as the veins run. */
  'floor-veins': within([46, 0.03, 46], (m, rich) => { for (let i = 0; i < (rich ? 16 : 6); i++) { let x = -21 + 42 * chance(i, 1), z = -21 + 42 * chance(i, 2), a = chance(i, 3) * 6.28; const run: [number, number][] = [[x, z]]; for (let k = 0; k < (rich ? 11 : 4); k++) { a += (chance(i * 7 + k, 4) - 0.5) * 1.1; x = Math.max(-22.6, Math.min(22.6, x + 2.4 * Math.cos(a))); z = Math.max(-22.6, Math.min(22.6, z + 2.4 * Math.sin(a))); run.push([x, z]); } m.at(0.8 + 0.5 * chance(i, 5)); strip(m, run, 0.06 + 0.1 * chance(i, 6), 0.02); } }, { stretch: 2 }),

  // ---------- The cells ----------
  'cell-door': both([3.4, 6.6, 0.6], (m, rich) => planks(m, rich, false), { stretch: 1.4 }),
  'cell-door-split': both([3.4, 6.6, 0.6], (m, rich) => planks(m, rich, true), { stretch: 1.4 }),
  /** A gate of iron bars, with an enormous lock. */
  'bar-gate': both([5, 8, 0.5], (m, rich) => { const n = rich ? 9 : 5; for (let i = 0; i < n; i++) { const x = -2.3 + (4.6 * i) / (n - 1); if (rich) m.lathe([[0.09, 0], [0.09, 8]], 6, [0.95 + 0.1 * (i % 2)], x, 0); else m.at(1).box(x - 0.09, 0, -0.09, x + 0.09, 8, 0.09); } for (const y of [0.3, 3.9, 7.4]) m.at(0.9).box(-2.5, y, -0.13, 2.5, y + 0.3, 0.13); m.at(1.1).box(1, 3.5, -0.24, 2, 4.5, 0.24); if (rich) m.at(0.2).box(1.43, 3.75, 0.24, 1.57, 4.15, 0.25, 'k'); }, { stretch: 1.5 }),
  /** A bundle of rushes in an iron bracket, and its flame. */
  'rush-torch': both([0.8, 3, 1.6], (m, rich) => { m.at(0.5).slab(-0.2, 0.6, 0, 0.2, 1.6, 0.1).beam([0, 1, 0.1], [0, 1.1, 0.9], 0.13, 0.13); m.lathe([[0.3, 0.95], [0.36, 1.2], [0.3, 1.25]], rich ? 8 : 4, [0.5, 0.6], 0, 0.95); skin(m, [ring(0.12, 0.1, rich ? 7 : 4, 0, 0.9), ring(0.17, 1.4, rich ? 7 : 4, 0, 0.95), ring(0.27, 2.5, rich ? 7 : 4, 0, 1.02), ring(0.2, 2.9, rich ? 7 : 4, 0, 1.03)], { tone: (i, k) => (k === 3 ? 0.35 : 0.9 + 0.2 * (i % 2)) }); }, { stretch: 1.4 }),
  'torch-flame': both([0.7, 1.6, 0.7], (m, rich) => m.lathe([[0.12, 0], [0.32, 0.4], [0.24, 0.85], [0.1, 1.25], [0, 1.6]], rich ? 8 : 4, [0.85, 1.05, 1.2, 1.35]), { stretch: 1.6 }),
  shackles: within([2, 3.4, 0.7], (m, rich) => { m.at(0.8).slab(-0.25, 2.9, 0, 0.25, 3.4, 0.15); for (const s of [-1, 1]) { const n = rich ? 9 : 2; for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, p = (v: number): V => [s * 0.75 * v, 3.1 - 2.2 * v ** 0.8, 0.2 + 0.1 * v]; m.at(0.85 + 0.3 * (i % 2)).beam(p(t), p(u), i % 2 ? 0.05 : 0.13, i % 2 ? 0.13 : 0.05); } m.at(1).lathe([[0.26, 0.55], [0.3, 0.6], [0.3, 0.9], [0.26, 0.95], [0.2, 0.9], [0.2, 0.6], [0.26, 0.55]], rich ? 9 : 4, undefined, s * 0.78, 0.32); } }, { stretch: 1.3 }),
  /** What hangs on the guardroom's wall: whips in coils, pincers and irons. */
  'guard-irons': within([8, 4.4, 0.6], (m, rich) => { m.at(0.7).slab(-4, 3.9, 0, 4, 4.3, 0.25); for (let i = 0; i < 9; i++) { const x = -3.5 + i * 0.88; m.at(0.5).beam([x, 4.1, 0.25], [x, 4.15, 0.55], 0.1, 0.1); if (i % 3 === 0) { for (const s of [-1, 1]) m.at(1).beam([x + s * 0.06, 2.9, 0.4], [x + s * 0.24, 4, 0.4], 0.09, 0.09).beam([x - s * 0.06, 2.9, 0.44], [x - s * 0.26, 1.7, 0.44], 0.1, 0.1); } else if (i % 3 === 1 && rich) { const loop = (k: number): V => { const a = (k / 12) * TAU; return [x + 0.34 * Math.sin(a), 3.1 + 0.85 * Math.cos(a), 0.36 + 0.05 * (k % 2)]; }; for (let k = 0; k < 12; k++) m.at(0.55).beam(loop(k), loop(k + 1), 0.09, 0.09, false); m.at(0.45).beam([x + 0.2, 2.4, 0.4], [x + 0.3, 1.2, 0.4], 0.15, 0.15); } else m.at(0.8).beam([x, 4, 0.4], [x, 1.5, 0.4], 0.09, 0.09).beam([x - 0.25, 1.5, 0.4], [x + 0.25, 1.5, 0.4], 0.12, 0.1); } }, { stretch: 1.3 }),
  /** Words that somebody scratched into the stone, past reading. */
  scratches: both([3.4, 1.3, 0.03], (m, rich) => { for (let i = 0; i < (rich ? 44 : 14); i++) { const row = Math.floor((i * 3) / (rich ? 44 : 14)), x = -1.6 + 3.1 * (((i * 3) / (rich ? 44 : 14)) % 1) + 0.05 * chance(i, 1), y = 1.1 - row * 0.44, l = 0.1 + 0.16 * chance(i, 2), a = (chance(i, 3) - 0.5) * 1.9 + 1.57, c = Math.cos(a) * l, s = Math.sin(a) * l; m.at(1.5); m.quad([x - c - 0.014, y - s, 0.02], [x - c + 0.014, y - s, 0.02], [x + c + 0.014, y + s, 0.02], [x + c - 0.014, y + s, 0.02]); } }, { stretch: 1.5 }),
  'bedding-straw': both([3, 0.5, 6.4], (m, rich) => { m.at(0.8).box(-1.4, 0, -3.1, 1.4, 0.3, 3.1, 'b'); if (rich) for (let i = 0; i < 70; i++) { const x = -1.3 + 2.6 * chance(i, 1), z = -2.9 + 5.8 * chance(i, 2), a = chance(i, 3) * 6.28, c = 0.35 * Math.cos(a), s = 0.35 * Math.sin(a); m.at(0.8 + 0.5 * chance(i, 4)).beam([x - c, 0.32, z - s], [x + c, 0.34 + 0.12 * chance(i, 5), z + s], 0.04, 0.05, false); } }, { stretch: 1.4 }),

  // ---------- The Great Holding ----------
  crate: both([3.6, 3, 3], (m, rich) => { m.at(0.7).box(-1.7, 0.05, -1.4, 1.7, 2.9, 1.4); if (!rich) { m.at(1).box(-1.8, 0, -1.5, 1.8, 0.35, 1.5).box(-1.8, 2.65, -1.5, 1.8, 3, 1.5); return; } for (const y of [0, 2.6]) m.at(1).box(-1.8, y, -1.5, 1.8, y + 0.4, 1.5); for (const x of [-1.8, 1.4]) for (const z of [-1.5, 1.14]) m.at(0.94).box(x, 0.4, z, x + 0.4, 2.6, z + 0.36, 'tb'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.at(0.8 + 0.2 * chance(i, s + 2)).box(-1.4, 0.45 + i * 0.54, s > 0 ? 1.4 : -1.45, 1.4, 0.95 + i * 0.54, s > 0 ? 1.45 : -1.4); m.at(0.9).beam([-1.4, 0.45, 1.47], [1.4, 2.55, 1.47], 0.3, 0.06); }, { stretch: 1.9 }),
  'canvas-shape': both([5.4, 5, 4.2], (m, rich) => draped(m, rich, 1.3), { stretch: 1.9 }),
  'canvas-shape-b': both([5.4, 5, 4.2], (m, rich) => draped(m, rich, 4.1), { stretch: 1.9 }),
  /** A door gone to rot and fallen against the wall, its foot forward. */
  'rotted-door': both([4, 7.4, 2.4], (m, rich) => { const n = rich ? 6 : 2, w = 4 / n; for (let i = 0; i < n; i++) { const x = -2 + i * w, top = 7.2 - 1.7 * chance(i, 6), y = top / 7.4; m.at(0.62 + 0.3 * chance(i, 2)).beam([x + w / 2, 0, 2.1], [x + w / 2, top, 2.1 - 1.9 * y], 0.22, w - 0.06); } for (const t of rich ? [0.18, 0.62] : [0.4]) m.at(0.4).beam([-1.9, 7.2 * t, 2.28 - 1.9 * t], [1.9, 7.2 * t, 2.28 - 1.9 * t], 0.24, 0.1); }, { stretch: 1.3 }),
  /** Small things of the Power that nobody has names for: figures, a ring, a rod, a ball. */
  curios: within([2.6, 1.3, 1.6], (m, rich) => { const s = rich ? 9 : 4; m.lathe([[0.22, 0], [0.18, 0.15], [0.1, 0.4], [0.16, 0.7], [0.08, 0.86], [0.11, 1.02], [0, 1.18]], s, [0.9, 1, 1.1, 1, 0.95, 1.05], -0.9, 0.1); m.lathe([[0.18, 0], [0.13, 0.3], [0.17, 0.5], [0.07, 0.62], [0.09, 0.74], [0, 0.84]], s, undefined, -0.35, -0.4); m.ball(0.35, 0.24, 0.35, 0.24, rich ? 12 : 5, rich ? 8 : 4); m.at(1.1).beam([0.3, 0.07, -0.55], [1.25, 0.07, -0.15], 0.1, 0.1); const n = rich ? 12 : 5; for (let i = 0; i < n; i++) { const p = (k: number): V => [0.95 + 0.25 * Math.cos((k / n) * TAU), 0.06, 0.42 + 0.25 * Math.sin((k / n) * TAU)]; m.at(0.95).beam(p(i), p(i + 1), 0.1, 0.1, false); } }, { stretch: 2 }),
  /** Where feet have gone through the dust of an Age. */
  footprints: both([2.6, 0.02, 11], (m, rich) => { const n = rich ? 9 : 4; for (let i = 0; i < n; i++) { const z = -5 + (10 * i) / (n - 1), x = (i % 2 ? 1 : -1) * 0.42 + 0.2 * (chance(i, 1) - 0.5); m.at(0.55); for (const [a, b, w] of [[-0.5, 0.05, 0.17], [0.12, 0.45, 0.15]]) m.quad([x - w, 0.012, z + b], [x + w, 0.012, z + b], [x + w, 0.012, z + a], [x - w, 0.012, z + a]); } }, { stretch: 1.8 }),
  // ---------- At table, and in the kitchens ----------
  /** Five cards that lie face down, and a few on top of each other. */
  'cards-laid': within([1, 0.05, 0.6], (m, rich) => { for (let i = 0; i < (rich ? 5 : 1); i++) { const x = -0.3 + i * 0.15, a = (i - 2) * 0.12, y = 0.012 + i * 0.006, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): V => [x + u * c - v * s, y, u * s + v * c]; m.at(0.95 + 0.1 * (i % 2)).quad(at(-0.12, 0.19), at(0.12, 0.19), at(0.12, -0.19), at(-0.12, -0.19)).at(0.45).quad([...at(-0.09, 0.16).slice(0, 1), y + 0.003, at(-0.09, 0.16)[2]] as unknown as V, [at(0.09, 0.16)[0], y + 0.003, at(0.09, 0.16)[2]], [at(0.09, -0.16)[0], y + 0.003, at(0.09, -0.16)[2]], [at(-0.09, -0.16)[0], y + 0.003, at(-0.09, -0.16)[2]]); } }, { stretch: 1.6 }),
  /** Coins in small stacks, and some that lie about. */
  coins: both([0.6, 0.24, 0.5], (m, rich) => { for (let i = 0; i < (rich ? 9 : 3); i++) { const a = i * 2.4, r = 0.06 * Math.sqrt(i) + (i ? 0.05 : 0), h = 0.03 + 0.19 * chance(i, 4) * (i < 5 ? 1 : 0.15); m.at(0.9 + 0.3 * chance(i, 2)).lathe([[0.055, 0], [0.055, h], [0, h]], rich ? 8 : 4, undefined, r * 1.2 * Math.cos(a), r * Math.sin(a)); } }, { stretch: 3 }),
  goblet: both([0.34, 0.58, 0.34], (m, rich) => m.lathe([[0.14, 0], [0.13, 0.03], [0.03, 0.08], [0.03, 0.24], [0.12, 0.32], [0.16, 0.46], [0.15, 0.58], [0.12, 0.56], [0.08, 0.38], [0, 0.34]], rich ? 10 : 5, [0.9, 1.05, 0.95, 1, 1.05, 1.1, 1.15, 0.7, 0.6]), { stretch: 1.5 }),
  /** A bench with turned feet, and its cushion. */
  'padded-bench': within([7, 1.3, 2.2], (m, rich) => { m.at(0.95).box(-3.4, 0.95, -1, 3.4, 1.3, 1); for (const x of [-3, 0, 3]) for (const z of [-0.75, 0.75]) m.lathe([[0.12, 0], [0.2, 0.14], [0.1, 0.4], [0.18, 0.95]], rich ? 7 : 4, undefined, x, z); }, { stretch: 1.3 }),
  'bench-pad': both([7, 1.75, 2.2], (m, rich) => { m.at(1).box(-3.3, 1.3, -0.95, 3.3, 1.66, 0.95, 'b'); if (rich) for (let i = 0; i < 6; i++) m.at(0.6).stone(-2.7 + i * 1.08, 1.66, 0.06, 0.05, 0, 5); }, { stretch: 1.3 }),
  /** Two stands and a spit with a joint on it, before a fire. */
  spit: within([9, 3.6, 1.2], (m, rich) => { for (const x of [-4.2, 4.2]) m.at(0.8).beam([x, 0, 0], [x, 3.5, 0], 0.14, 0.14).beam([x, 0.05, -0.5], [x, 0.05, 0.5], 0.14, 0.1).beam([x, 2.9, 0], [x, 3, 0.3], 0.08, 0.08); m.at(0.95).beam([-4.5, 2.95, 0.12], [4.5, 2.95, 0.12], 0.08, 0.08); limb(m, [[-1.5, 2.95, 0.12], [-1, 2.95, 0.12], [0.3, 2.95, 0.12], [1.3, 2.95, 0.12], [1.9, 2.95, 0.12]], [0.1, 0.46, 0.52, 0.3, 0.08], rich ? 9 : 5, 0.7); }, { stretch: 1.4 }),
  /** A fish on a board, for a city on a river full of them. */
  fish: both([2, 0.4, 0.7], (m, rich) => { m.at(0.5).box(-1, 0, -0.34, 1, 0.07, 0.34); limb(m, [[-0.85, 0.2, 0], [-0.55, 0.2, 0], [0, 0.22, 0], [0.5, 0.2, 0], [0.72, 0.18, 0]], [0.05, 0.13, 0.17, 0.1, 0.03], rich ? 8 : 4, 1.1); m.at(1).tri([0.68, 0.18, 0], [0.95, 0.2, 0.17], [0.95, 0.2, -0.17]).tri([0.68, 0.18, 0], [0.95, 0.2, -0.17], [0.95, 0.2, 0.17]); }, { stretch: 1.6 }),
  /** A long trough of stone against a wall, half full of water. */
  'wash-trough': both([8, 3, 2.6], (m) => { m.at(0.95).box(-4, 0, 0, 4, 1.6, 2.5); for (const [a, b, c, d] of [[-4, 0, 4, 0.3], [-4, 2.2, 4, 2.5], [-4, 0.3, -3.7, 2.2], [3.7, 0.3, 4, 2.2]]) m.at(1.05).box(a, 1.6, b, c, 2.9, d); m.at(0.35).quad([-3.7, 2.4, 2.2], [3.7, 2.4, 2.2], [3.7, 2.4, 0.3], [-3.7, 2.4, 0.3]); }, { stretch: 1.3 }),
  /** A wide basket, heaped with roots. */
  'basket-of': both([2.4, 1.7, 2.4], (m, rich) => { m.lathe([[0.8, 0], [1.05, 0.7], [1.18, 1.2], [1.06, 1.16], [0, 1.1]], rich ? 14 : 7, [0.7, 0.9, 1, 0.5]); for (let i = 0; i < (rich ? 13 : 5); i++) { const a = i * 2.4, q = 0.26 * Math.sqrt(i); m.at(0.85 + 0.5 * chance(i, 3)).stone(q * Math.cos(a), 1.1 + 0.42 * (1 - q), 0.26, 0.22, q * Math.sin(a), rich ? 7 : 4); } }, { stretch: 1.5 }),
};
