// Amadicia's own parts. From the books: simple stone houses, mostly under thatch. Lords' houses of wood, all carved balconies
// and columns, on the stone stumps of old fortresses, with a ramp up to the door. How the carving looks is ours.
import { parts as andor } from '../andor/parts';
import { borderland as north } from '../borderland/parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, pitched } from '../roofs';
import { mine as shienar } from '../shienar/parts';
import { parts as west } from '../two-rivers/parts';
import { emblems } from './emblems';
import { fortress } from './fortress-parts';
import { harbour } from '../ships/harbour';
import { ball } from '../travelers/shapes';

const slates = pitched(SLATES, [8, 14, 30]), broad = pitched(PANTILE, [14, 24, 62]), long = pitched(PANTILE, [16, 18, 37]), high = pitched(SLATES, [10, 20, 44]), hall = pitched(SLATES, [13, 26, 70]);
const FROM_WEST = ['thatch', 'thatch-end', 'boards', 'footing', 'door', 'barn-door', 'window', 'window-small', 'chimney'] as const;
const FROM_ANDOR = ['ashlar', 'ashlar-high', 'brick', 'brick-high', 'quoins', 'band', 'cornice', 'surround', 'casement', 'window-tall', 'portal', 'door-arched', 'dormer', 'dormer-roof', 'chimney-brick', 'chimney-stack', 'tiles', 'tiles-end'] as const;
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** Small panes: thin bars over the dark. */
const bars = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number, nx: number, ny: number) => { for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; pane(m, x - 0.045, y0, x + 0.045, y1, z); } for (let j = 1; j < ny; j++) { const y = y0 + ((y1 - y0) * j) / ny; pane(m, x0, y - 0.045, x1, y + 0.045, z); } };

/** Stones from the fields, split to a face and laid in courses as they come. */
const fieldstone: Form = {
  size: [10, 9, 0.35], stretch: 1.5, plain: 'bare',
  fine: (m) => {
    m.at(0.72); pane(m, -5, 0, 5, 9, 0.04);
    const rows = [0.95, 1.2, 0.8, 1.05, 1.25, 0.75, 1.1, 0.9, 1];
    for (let j = 0, y = 0; j < rows.length; y += rows[j++]) {
      const n = 5 + Math.floor(chance(j, 12) * 3), one = 10 / n, off = j % 2 ? 0.5 : 0;
      const edge = (i: number) => -5 + (i + off + (((i % n) + n) % n === 0 ? 0 : 0.34 * (chance(i % n, j + 3) - 0.5))) * one;
      for (let i = off ? -1 : 0; i < n; i++) { // what is cut off at one edge goes on beyond the other
        const x0 = Math.max(-5, edge(i)), x1 = Math.min(5, edge(i + 1)), y1 = y + rows[j], e = 0.11, o = 0.17 + 0.12 * chance((i + n) % n, j + 7);
        if (x1 - x0 < 0.15) continue;
        const a = x0 === -5 ? 0 : e, b = x1 === 5 ? 0 : e;
        m.at(0.94 + 0.16 * chance((i + n) % n, j + 30)).quad([x0 + a, y + e, o], [x1 - b, y + e, o], [x1 - b, y1 - e, o], [x0 + a, y1 - e, o]);
        m.at(0.8).quad([x0, y + 0.03, 0.05], [x1, y + 0.03, 0.05], [x1 - b, y + e, o], [x0 + a, y + e, o]).at(1.03).quad([x0 + a, y1 - e, o], [x1 - b, y1 - e, o], [x1, y1 - 0.03, 0.05], [x0, y1 - 0.03, 0.05]);
      }
    }
  },
};
/** A solid slope that rises towards +x against a wall, paved, with a low parapet on its open side. */
const ramp = (w: number, h: number, d: number): Form => {
  const at = (x: number) => ((x + w / 2) / w) * h, p = Math.min(3.2, h * 0.26 + 0.6), t = 1.1;
  const body = (m: Model, low: number) => { m.at(0.97).quad([-w / 2, -1, d], [w / 2, -1, d], [w / 2, h + p, d], [-w / 2, p, d]).at(low).quad([-w / 2, 0, d - t], [w / 2, h, d - t], [w / 2, h, 0], [-w / 2, 0, 0]).at(0.8).quad([w / 2, h, d - t], [-w / 2, 0, d - t], [-w / 2, p, d - t], [w / 2, h + p, d - t]).at(1.08).quad([-w / 2, p, d], [w / 2, h + p, d], [w / 2, h + p, d - t], [-w / 2, p, d - t]).at(0.9).quad([w / 2, -1, d], [w / 2, -1, 0], [w / 2, h, 0], [w / 2, h, d]).quad([-w / 2, -1, d - t], [-w / 2, -1, d], [-w / 2, p, d], [-w / 2, p, d - t]).quad([w / 2, h, d], [w / 2, h, d - t], [w / 2, h + p, d - t], [w / 2, h + p, d]); };
  return {
    size: [w, h, d], stretch: [1.6, 1.5, 1.4], plain: (m) => body(m, 0.92),
    fine: (m) => {
      body(m, 0.92);
      const row = Math.max(1.5, h / 16), long = row * 2.3;
      for (let j = 0; j * row < h; j++) for (let i = 0; i * long < w; i++) { // squared blocks, where there is room for them
        const x0 = -w / 2 + (i + (j % 2 ? 0.5 : 0)) * long + 0.08, x1 = Math.min(w / 2, x0 + long - 0.16), y = j * row;
        if (x1 - x0 < 0.5 || at(x0) < y + row || chance(i, j + 15) < 0.45) continue;
        m.at(0.96 + 0.1 * chance(i, j)).slab(x0, y + 0.08, d, x1, y + row - 0.08, d + 0.25);
      }
      const n = Math.round(w / 2.5);
      for (let i = 0; i < n; i++) { // stones set across the way, for hooves
        const x = -w / 2 + ((i + 0.5) * w) / n, y = at(x) + 0.07, k = (0.16 * h) / w;
        m.at(0.68).quad([x - 0.16, y - k, d - t], [x + 0.16, y + k, d - t], [x + 0.16, y + k, 0.1], [x - 0.16, y - k, 0.1]);
      }
      const c = Math.round(w / 5), one = w / c;
      for (let i = 0; i < c; i++) { const a = -w / 2 + i * one, b = a + one - 0.1; m.at(1.06 + 0.06 * (i % 2)).beam([a, at(a) + p + 0.12, d - t / 2], [b, at(b) + p + 0.12, d - t / 2], 0.34, t + 0.35); }
    },
  };
};
const battens = (w: number, h: number): Form => ({ size: [w, h, 0.35], stretch: 1.5, plain: 'bare', fine: (m) => { for (let i = 0; i < w; i++) { const x = i - w / 2; m.at(0.94 + 0.1 * chance(i % 12, 24)); pane(m, x, 0, x + 1, h, 0.08); m.at(1.06).box(x, 0, 0.08, x + 0.2, h, 0.24, 'ktb'); } } });
/** A rail of boards sawn to a waist, so that light falls through between them, along x from a to b and about z. */
function pierced(m: Model, a: number, b: number, y: number, z: number, n: number) {
  const one = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * one, w = one * 0.47, s = one * 0.2, rows: [number, number][] = [[0, w], [0.55, w], [0.95, s], [1.35, w * 0.85], [1.75, s], [2.1, w], [2.7, w]];
    for (let k = 1; k < rows.length; k++) { const [y0, w0] = rows[k - 1], [y1, w1] = rows[k]; m.at(0.94 + 0.1 * (i % 2)).quad([c - w0, y + y0, z], [c + w0, y + y0, z], [c + w1, y + y1, z], [c - w1, y + y1, z]).at(0.75).quad([c + w0, y + y0, z - 0.12], [c - w0, y + y0, z - 0.12], [c - w1, y + y1, z - 0.12], [c + w1, y + y1, z - 0.12]); }
  }
  m.at(1.1).box(a, y + 2.65, z - 0.3, b, y + 2.95, z + 0.2, 'lr').at(0.9).box(a, y - 0.05, z - 0.24, b, y + 0.15, z + 0.12, 'lr');
}
const railing = (m: Model, a: number, b: number, y: number, z: number) => m.at(0.84).quad([a, y, z], [b, y, z], [b, y + 2.9, z], [a, y + 2.9, z]).at(0.7).quad([b, y, z - 0.1], [a, y, z - 0.1], [a, y + 2.9, z - 0.1], [b, y + 2.9, z - 0.1]);
/** Leaves and a stem that winds between x0 and x1, carved on a face at z. */
function vine(m: Model, x0: number, x1: number, y0: number, y1: number, z: number, turns: number) {
  const n = turns * 6, c = (x0 + x1) / 2, r = (x1 - x0) * 0.3, p = (i: number): V => [c + r * Math.sin((i / 6) * Math.PI), y0 + ((y1 - y0) * i) / n, z];
  for (let i = 0; i < n; i++) m.at(1.12).beam(p(i), p(i + 1), 0.12, 0.12, false);
  for (let i = 1; i < n; i += 2) { const [x, y] = p(i), s = x > c ? -1 : 1, l = (x1 - x0) * 0.3; const q: [number, number][] = [[x, y], [x + s * l * 0.5, y - l * 0.35], [x + s * l, y + l * 0.15], [x + s * l * 0.5, y + l * 0.4]]; m.at(1.2).plate(s > 0 ? q : q.reverse(), z - 0.05, z + 0.08); }
}
/** `n` bays of balcony in one part. */
function balcony(n: number): Form {
  const E = 4 * n, mids = Array.from({ length: n }, (_, k) => 8 * (k + 0.5) - E);
  return {
    size: [8 * n, 5.1, 4.6], stretch: [1.4, 1.25, 1.3],
    fine: (m) => {
      m.at(0.95).quad([-E, 2, 4.5], [E, 2, 4.5], [E, 2, 0], [-E, 2, 0]).at(0.55).quad([-E, 1.75, 0], [E, 1.75, 0], [E, 1.75, 4.5], [-E, 1.75, 4.5]).at(1.02).quad([-E, 1.45, 4.55], [E, 1.45, 4.55], [E, 2.1, 4.55], [-E, 2.1, 4.55]);
      for (let i = 0; i < 8 * n; i++) { const x = i + 0.5 - E; m.at(0.92).plate([[x - 0.5, 1.5], [x, 0.95], [x + 0.5, 1.5]], 4.45, 4.56); } // points along the edge
      for (const x of mids.flatMap((c) => [c - 2, c + 2])) { const q: [number, number][] = [[0, 0], [0.5, 0.15], [1, 0.75], [2.1, 1.05], [3.6, 1.75], [0, 1.75]]; for (let i = 0; i < 4; i++) { const [a, b] = [q[i], q[i + 1]]; m.at(0.8).quad([x - 0.2, a[1], a[0]], [x + 0.2, a[1], a[0]], [x + 0.2, b[1], b[0]], [x - 0.2, b[1], b[0]]); for (const s of [-1, 1]) { const c: V = [x + s * 0.2, 1.75, 0], A: V = [x + s * 0.2, a[1], a[0]], B: V = [x + s * 0.2, b[1], b[0]]; m.at(0.9); if (s > 0) m.tri(c, A, B).tri(c, B, A); else m.tri(c, B, A).tri(c, A, B); } } }
      for (const c of mids) { m.at(1).box(c - 4, 2, 4.15, c - 3.72, 5.1, 4.5, 'b').box(c + 3.72, 2, 4.15, c + 4, 5.1, 4.5, 'b'); pierced(m, c - 3.72, c + 3.72, 2.15, 4.36, 8); }
    },
    plain: (m) => { m.at(0.95).quad([-E, 2, 4.5], [E, 2, 4.5], [E, 2, 0], [-E, 2, 0]).at(0.55).quad([-E, 1.5, 0], [E, 1.5, 0], [E, 1.5, 4.5], [-E, 1.5, 4.5]).at(0.96).quad([-E, 1.25, 4.55], [E, 1.25, 4.55], [E, 2.15, 4.55], [-E, 2.15, 4.55]); for (const x of mids.flatMap((c) => [c - 2, c + 2])) m.at(0.8).beam([x, 0.3, 0], [x, 1.6, 3.2], 0.4, 0.4, false); railing(m, -E, 4, 2.15, 4.4); },
  };
}
const frieze = (w: number, n = w): Form => { const E = w / 2, k = w / n; return {
    size: [w, 2.4, 0.9], stretch: [1.5, 1.4, 1.4],
    fine: (m) => { m.at(0.95).slab(-E, 0.85, 0, E, 1.9, 0.3).at(1.08).slab(-E, 1.9, 0, E, 2.4, 0.8); for (let i = 0; i < n; i++) { const x = (i + 0.5) * k - E; m.at(0.98).plate([[x - 0.48 * k, 0.9], [x - 0.3 * k, 0.42], [x, 0], [x + 0.3 * k, 0.42], [x + 0.48 * k, 0.9]], 0, 0.26).at(1.16).stone(x, 1.35, 0.34, 0.34, 0.2, 6).at(0.55); for (const s of [-1, 1]) pane(m, x + s * 0.5 * k - 0.05, 0.95, x + s * 0.5 * k + 0.05, 1.85, 0.32); } },
    plain: (m) => m.at(0.98).slab(-E, 0.45, 0, E, 1.9, 0.3).at(1.08).slab(-E, 1.9, 0, E, 2.4, 0.8),
}; };
const LEAF: [number, number][] = [[-0.3, 0], [0.3, 0], [0.42, 0.7], [0, 1.3], [-0.42, 0.7]];

/** What an animal the size of a shed leaves of a door and the wall round it. */
const HOLE: [number, number][] = [[-4.6, 0], [4.9, 0], [5.3, 2.4], [4.5, 4.3], [5.1, 6.4], [3.9, 8.4], [2.6, 10.2], [0.3, 10.9], [-2.1, 10.1], [-4.1, 9], [-4.7, 6.6], [-5.3, 4.6], [-4.8, 2.3]];
/** A bush clipped round, with leaves that catch the light. */
function leafy(m: Model, r: number, up: number) {
  const N = 16, R = 9, at = (i: number, j: number): V => { const b = (j / R) * Math.PI, a = ((i % N) / N) * 6.28319, o = r * (j < R ? 1 + 0.05 * (chance(i % N, j + 71) - 0.5) : 1), q = Math.sin(b) * o; return [q * Math.cos(a), Math.max(0.1, up - Math.cos(b) * o), q * Math.sin(a)]; };
  for (let j = 1; j < R; j++) for (let i = 0; i < N; i++) { m.at(0.8 + 0.3 * (j / R) + 0.12 * (chance(i, j + 72) - 0.5)); if (j < R - 1) m.tri(at(i, j), at(i, j + 1), at(i + 1, j + 1)); m.tri(at(i, j), at(i + 1, j + 1), at(i + 1, j)); }
}
function horse(m: Model, sides: number) {
  const limb = (pts: readonly (readonly [number, number, number, number])[], squash = 1) => { // rings along x and y, round or flat
    for (let k = 1; k < pts.length; k++) for (let i = 0; i < sides; i++) {
      const [ax, ay, az, ar] = pts[k - 1], [bx, by, bz, br] = pts[k], n = Math.hypot(bx - ax, by - ay) || 1, ux = -(by - ay) / n, uy = (bx - ax) / n;
      const p = (e: number, x: number, y: number, z: number, r: number): V => { const a = (e / sides) * 6.28319; return [x + ux * r * Math.cos(a), y + uy * r * Math.cos(a), z + squash * r * Math.sin(a)]; };
      m.at(0.94 + 0.14 * (sides > 5 ? chance(i, k + 20) : 0.4)).quad(p(i, ax, ay, az, ar), p(i + 1, ax, ay, az, ar), p(i + 1, bx, by, bz, br), p(i, bx, by, bz, br));
    }
  };
  limb([[-3.3, 4.9, 0, 0.1], [-3, 5, 0, 1.15], [-1.4, 5.6, 0, 1.35], [0.4, 6.1, 0, 1.25], [1.7, 6.8, 0, 1.3], [2.5, 7.2, 0, 0.1]]); limb([[1.4, 6.9, 0, 1.15], [2.6, 8, 0, 0.8], [3.4, 9.2, 0, 0.6], [3.5, 9.6, 0, 0.05]], 0.7); limb([[3, 9.4, 0, 0.1], [3.3, 9.2, 0, 0.58], [4.6, 8.5, 0, 0.36], [4.9, 8.3, 0, 0.05]], 0.8);
  for (const z of [-0.65, 0.65]) { limb([[1.6, 6.2, z, 0.6], [3.3, 5.9, z, 0.38], [2.9, 4.7, z, 0.26]]); limb([[-2.5, 4.6, z, 0.85], [-3.6, 3.3, z, 0.48], [-3.1, 2, z, 0.36], [-3.4, 0.6, z, 0.5]]); }
  limb([[-3, 5.4, 0, 0.4], [-4.3, 5, 0, 0.5], [-5.2, 3.7, 0, 0.1]]);
  m.at(0.8).lathe([[2.3, 0], [2.2, 1], [1.3, 1.7], [0, 1.9]], sides, [0.75, 0.9, 1], -2.9);
}

/** A bush clipped into a bear that stands on its hands. */
function bear(m: Model, rich: boolean) {
  const [n, k] = rich ? [12, 7] : [6, 2], b = (x: number, y: number, z: number, r: V, t = 1) => ball(m, [x, y, z], rich ? r : [r[0] * 1.2, r[1] * 1.2, r[2] * 1.2], n, k, t);
  m.at(0.85).box(-2.6, 0, -2, 2.6, 1.5, 2, 'b'); b(0, 5.6, 0, [1.9, 2.7, 1.7]); b(1.5, 3.3, 0, [1.25, 1.1, 1.1], 1.08);
  for (const s of [-1, 1]) { b(0.3, 2.5, s * 1.25, [0.62, 1.6, 0.6], 0.94); b(-0.5 - s * 0.7, 8.9, s * 0.95, [0.75, 1.9, 0.75], 1.05); if (rich) b(1.7, 2.35, s * 0.8, [0.35, 0.4, 0.35], 1.1); }
  if (rich) b(2.7, 3.1, 0, [0.6, 0.5, 0.5], 1.12);
}
/** What fire leaves of a frame: posts burnt to points, beams that hang by one end. Runs along x. */
function charred(m: Model, rich: boolean) {
  const post = (x: number, z: number, h: number, lean: number) => { m.at(0.7 + 0.5 * chance(x * 3, z)).beam([x, -0.4, z], [x + lean, h, z + lean * 0.4], 0.95, 0.95, false); if (!rich) return; const t: V = [x + lean * 1.1, h + 1.1, z + lean * 0.5]; for (let i = 0; i < 4; i++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], a = c[i], e = c[(i + 1) % 4], q = (d: number[]): V => [x + lean + d[0] * 0.47, h, z + lean * 0.4 + d[1] * 0.47]; m.tri(q(a), t, q(e)); } };
  for (const [x, z, h, l] of [[-9, -3, 11, 0.5], [-3, -3.4, 7, -1], [4, -2.8, 13, 0.9], [9, -3, 5, 0.3], [-8, 3, 4.4, 0.8], [1, 3.4, 8.6, -0.7], [8.6, 3, 10, -0.9]]) post(x, z, h, l);
  const beam = (a: V, b: V, q = 0.8) => m.at(0.65 + 0.5 * chance(a[0], b[1])).beam(a, b, q, q, rich);
  beam([-9, 9.6, -3], [-3.4, 0.4, -1]); beam([4.4, 10, -2.7], [9.6, 4.4, -3]); beam([-8, 4, 3], [1, 0.3, 1]); beam([1, 7.6, 3.2], [8.4, 8.8, 3]);
  if (rich) { beam([-4, 0.5, -2], [5, 0.9, 2], 1); beam([-2, 1.1, 3], [6, 0.5, -2], 0.9); beam([2, 1.3, -3], [10, 0.4, 1], 0.7); beam([-10.4, 0.5, 0.6], [-4, 0.6, 3.4], 0.9); for (let i = 0; i < 7; i++) beam([-9 + i * 2.6, 0.3, -2 + 4 * chance(i, 8)], [-7.5 + i * 2.6, 0.5 + chance(i, 9), -3 + 6 * chance(i, 10)], 0.5); }
}
/** Broken timbers, laths and door posts thrown on a heap of stones. */
/** The boards that reach furthest out, which are all one sees from far away. */
const HEAP = [3, 14, 0, 1, 7, 15, 2, 5, 17, 18, 12];
function wreck(m: Model, rich: boolean) {
  for (let i = 0; i < 8; i++) { const p = (k: number): V => [10 * Math.cos((k / 8) * 6.28319), -0.3, 6.4 * Math.sin((k / 8) * 6.28319)]; m.at(0.55 + 0.1 * (i % 2)).tri([0, 5, 0], p(i + 1), p(i)); }
  for (let i = 0; i < 22; i++) { if (!rich && !HEAP.includes(i)) continue; const a = 6.28 * chance(i, 31), q = 1.5 + 5 * chance(i, 32), x = q * Math.cos(a) * 1.3, z = q * Math.sin(a) * 0.8, t = 6.28 * chance(i, 33), l = 2.4 + 4 * chance(i, 34), y = 4.6 * (1 - q / 7.5) + 0.4, r = 0.25 + 0.3 * chance(i, 35); m.at(0.75 + 0.5 * chance(i, 36)).beam([x - Math.cos(t) * l * 0.5, Math.max(0.1, y - l * 0.16), z - Math.sin(t) * l * 0.5], [x + Math.cos(t) * l * 0.5, y + l * (0.1 + 0.35 * chance(i, 37)), z + Math.sin(t) * l * 0.5], r, r * 1.5, rich); } }
export const parts: Forms = {
  'clipped-bear': { size: [5, 10.8, 4], stretch: 1.4, fine: (m) => bear(m, true), plain: (m) => bear(m, false) },
  charred: { size: [22, 14.5, 8], stretch: 1.5, keep: 0.8, fine: (m) => charred(m, true), plain: (m) => charred(m, false) },
  wreckage: { size: [17, 7.5, 10], stretch: 1.6, keep: 0.5, fine: (m) => wreck(m, true), plain: (m) => wreck(m, false) },
  /** A fluted column on its base, with nothing on top. */
  'fluted-column': {
    size: [4.4, 22, 4.4], stretch: 1.5,
    fine: (m) => { const n = 32, r = (i: number, q: number) => q * (i % 2 ? 0.9 : 1), ring = (y: number, q: number) => (i: number): V => { const a = ((i % n) / n) * 6.28319; return [r(i % n, q) * Math.cos(a), y, r(i % n, q) * Math.sin(a)]; }; for (const [y0, q0, y1, q1] of [[1.6, 1.62, 9, 1.55], [9, 1.55, 19.6, 1.34]]) { const a = ring(y0, q0), b = ring(y1, q1); for (let i = 0; i < n; i++) m.at(0.94 + 0.12 * (i % 2)).quad(a(i), b(i), b(i + 1), a(i + 1)); } m.at(1).box(-2.2, 0, -2.2, 2.2, 0.8, 2.2, 'b').lathe([[2.05, 0.8], [2.1, 1.2], [1.7, 1.7]], 16).lathe([[1.36, 19.5], [1.9, 20.6], [1.9, 20.9]], 16, [0.9, 1.05]).at(1.05).box(-2.1, 20.9, -2.1, 2.1, 22, 2.1); },
    plain: (m) => m.at(1).box(-2.2, 0, -2.2, 2.2, 1.2, 2.2, 'b').lathe([[1.6, 1.2], [1.32, 20.6]], 7).at(1.05).box(-2.05, 20.6, -2.05, 2.05, 22, 2.05),
  },
  /** Cut turf laid in squares where flowers were, some of it dead. */
  sod: { size: [20, 0.4, 8], stretch: [2.2, 1.5, 2.2], keep: 1, fine: (m) => { for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const x = -10 + i * 2, z = -4 + j * 2, h = 0.22 + 0.14 * chance(i, j + 91); m.at(0.72 + 0.5 * chance(i, j + 90)).box(x + 0.05, 0, z + 0.05, x + 1.95, h, z + 1.95, 'b'); } }, plain: (m) => m.at(0.97).box(-10, 0, -4, 10, 0.3, 4, 'b') },
  'wild-water': harbour['wild-water'],
  ...Object.fromEntries(FROM_WEST.map((k) => [k, west[k]])), ...Object.fromEntries(FROM_ANDOR.map((k) => [k, andor[k]])), spire: north.spire, forge: shienar.forge, ...emblems, ...fortress,
  slates: slates.bay, 'slates-end': slates.end, 'tiles-broad': broad.bay, 'tiles-broad-end': broad.end, 'slates-broad': high.bay, 'slates-broad-end': high.end, 'slates-hall': hall.bay, 'slates-hall-end': hall.end, 'tiles-long': long.bay, 'tiles-long-end': long.end,
  fieldstone,
  /** The edge of a great foundation: a course that stands out, and a row of blocks under it. */
  coping: { size: [30, 3, 2], stretch: 1.5, fine: (m) => { m.at(0.95).slab(-15, 0, 0, 15, 0.5, 0.5).at(1.04).slab(-15, 1.7, 0, 15, 3, 1.9); for (let i = 0; i < 12; i++) { const x = -13.75 + i * 2.5; m.at(0.94).box(x - 0.6, 0.5, 0, x + 0.6, 1.7, 1.4, 'kt'); } }, plain: (m) => m.at(0.9).slab(-15, 0, 0, 15, 1.7, 0.6).at(1.04).slab(-15, 1.7, 0, 15, 3, 1.9) },
  /** One long stone over a door or a window. */
  lintel: { size: [5, 1, 0.5], stretch: 1.5, fine: (m) => m.at(1.05).plate([[-2.5, 0.04], [2.5, 0], [2.42, 0.95], [-2.45, 1]], 0, 0.42), plain: (m) => m.at(1.03).slab(-2.48, 0, 0, 2.48, 0.97, 0.4) },
  /** Broad slabs of granite in a street, worn smooth. */
  slabs: {
    size: [12, 0.2, 12], stretch: 1.4, plain: (m) => m.at(0.98).quad([-6, 0.14, 6], [6, 0.14, 6], [6, 0.14, -6], [-6, 0.14, -6]),
    fine: (m) => { m.at(0.6).quad([-6, 0.1, 6], [6, 0.1, 6], [6, 0.1, -6], [-6, 0.1, -6]); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const o = j % 2 ? 1.1 : 0, x0 = Math.max(-5.96, -6 + i * 3 + (i ? o : 0) + 0.05), x1 = Math.min(5.96, -6 + (i + 1) * 3 + (i < 3 ? o : 0) - 0.05), z = -6 + j * 2.4; m.at(0.95 + 0.14 * chance(i, j + 18)).quad([x0, 0.16, z + 2.34], [x1, 0.16, z + 2.34], [x1, 0.16, z + 0.05], [x0, 0.16, z + 0.05]); } },
  },

  ramp: ramp(40, 10, 8), 'ramp-long': ramp(100, 26, 16), 'ramp-great': ramp(150, 50, 22),

  // ---------- Carved wood ----------
  /** Upright boards, with a batten over every joint, for the high walls of a lord's house. */
  battens: battens(12, 12), 'battens-high': battens(24, 20),
  /** A bay of balcony on brackets, its floor 2 above the foot of the part. */
  'balcony-carved': balcony(1), 'balcony-long': balcony(3),
  /** The rail across the end of a balcony. */
  rail: { size: [4.4, 3.1, 0.5], stretch: [1.4, 1.25, 1.3], fine: (m) => pierced(m, -2.2, 2.2, 0.1, 0.1, 5), plain: (m) => railing(m, -2.2, 2.2, 0.1, 0.1) },
  /** A column turned and carved: a ringed foot, a shaft with two bands that wind round it, and a crown of leaves. */
  'carved-column': {
    size: [2.2, 12, 2.2], stretch: [1.4, 1.5, 1.4],
    fine: (m) => {
      m.at(0.95).box(-1, 0, -1, 1, 0.7, 1, 'b').lathe([[0.95, 0.7], [1, 1], [0.7, 1.3], [0.86, 1.7], [0.62, 2.1], [0.72, 4.5], [0.6, 9.2], [0.82, 9.5], [0.6, 9.8], [0.62, 10.6], [0.95, 11.3]], 12, [0.9, 1.05, 0.8, 1, 0.85, 0.96, 0.96, 1.1, 0.8, 0.85, 0.9]).at(1.08).box(-1.1, 11.3, -1.1, 1.1, 12, 1.1, 't');
      for (let h = 0; h < 2; h++) for (let i = 0; i < 20; i++) { const p = (k: number): V => { const a = (k / 20) * 9.42 + h * Math.PI, r = 0.72 - 0.006 * k; return [r * Math.cos(a), 2.3 + k * 0.34, r * Math.sin(a)]; }; m.at(1.14).beam(p(i), p(i + 1), 0.22, 0.2, false); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, o: number): V => [(0.66 + o) * c - u * s, 9.9 + v, (0.66 + o) * s + u * c], q = LEAF.map(([x, y]) => at(x * 0.8, y, y * 0.25)); m.at(1.1); for (let k = 1; k < 4; k++) m.tri(q[0], q[k + 1], q[k]); }
    },
    plain: (m) => m.at(0.97).box(-1, 0, -1, 1, 0.8, 1, 'b').lathe([[0.85, 0.8], [0.68, 2.2], [0.66, 9.8], [0.95, 11.3]], 7, [0.92, 0.98, 0.9]).at(1.05).box(-1.1, 11.3, -1.1, 1.1, 12, 1.1, 't'),
  },
  /** A carved board between floors and under eaves: a moulding above, and drops below. y = 0 is the tip of the drops. */
  frieze: frieze(8), 'frieze-long': frieze(24, 16),
  /** Carved boards along the edges of a gable, with a spike where they meet. As wide as the walls are deep, as high as the roof rises. */
  barge: {
    size: [30, 17, 0.9], stretch: [2.2, 2.2, 1.5],
    fine: (m) => m.lined(() => {
      const n = 11, x = (t: number) => 18 * t, y = (t: number) => 17 - 18 * t;
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, c = (a + b) / 2, q = (t: number, d: number, z: number): V => [s * x(t), y(t) + d, z], f = (A: V, B: V, C: V, D: V) => (s > 0 ? m.quad(A, B, C, D) : m.quad(C, B, A, D));
        m.at(1); f(q(a, -1.3, 0.5), q(b, -1.3, 0.5), q(b, 0.3, 0.5), q(a, 0.3, 0.5)); m.at(1.12); f(q(a, -0.25, 0.75), q(b, -0.25, 0.75), q(b, 0.3, 0.75), q(a, 0.3, 0.75)); m.at(0.6); f(q(a, -1.3, 0), q(b, -1.3, 0), q(b, -1.3, 0.5), q(a, -1.3, 0.5));
        m.at(0.94); const A = q(a, -1.3, 0.48), B = q(b, -1.3, 0.48), C = q(c, -2.5, 0.48); if (s > 0) m.tri(A, C, B); else m.tri(B, C, A);
        m.at(0.35); const k = 0.28, o = q(c, -0.8, 0.54); m.quad([o[0] - k, o[1], 0.54], [o[0], o[1] - k, 0.54], [o[0] + k, o[1], 0.54], [o[0], o[1] + k, 0.54]);
      }
      m.at(1.1).lathe([[0.3, 13.6], [0.5, 14.4], [0.28, 15], [0.3, 17.5], [0.55, 18], [0.25, 18.5], [0, 20]], 8, undefined, 0, 0.5);
    }),
    plain: (m) => { for (const s of [-1, 1]) { const q: V[] = [[0, 15.2, 0.5], [s * 18, -2.8, 0.5], [s * 18, -0.7, 0.5], [0, 17.3, 0.5]]; m.at(1).quad(q[0], q[1], q[2], q[3]).quad(q[2], q[1], q[0], q[3]); } m.lathe([[0.35, 13.6], [0.38, 18], [0, 20]], 4, undefined, 0, 0.5); },
  },
  /** A tall window in a carved frame, with a board cut like a wave above it. */
  'window-carved': {
    size: [5, 8.4, 0.7], stretch: 1.4,
    fine: (m) => {
      m.at(0.2); pane(m, -1.55, 0.9, 1.55, 6.4, 0.08); m.at(0.85); bars(m, -1.55, 0.9, 1.55, 6.4, 0.14, 4, 6);
      m.at(0.98).slab(-2, 0.6, -0.35, -1.5, 6.7, 0.35).slab(1.5, 0.6, -0.35, 2, 6.7, 0.35).slab(-0.12, 0.9, 0, 0.12, 6.4, 0.26).at(1.08).slab(-2.4, 0.3, 0, 2.4, 0.75, 0.7).slab(-2.3, 6.4, 0, 2.3, 6.9, 0.55);
      m.at(0.98).plate([[-2.3, 6.9], [2.3, 6.9], [2, 7.45], [1, 7.5], [0.45, 8.15], [0, 8.4], [-0.45, 8.15], [-1, 7.5], [-2, 7.45]], 0, 0.32).at(1.18).stone(0, 7.55, 0.4, 0.4, 0.5, 8);
      for (const s of [-1, 1]) m.at(0.9).plate([[s * 1.75 - 0.28, 0.3], [s * 1.75 - 0.05, -0.3], [s * 1.75 + 0.05, -0.3], [s * 1.75 + 0.28, 0.3]], 0, 0.4);
    },
    plain: (m) => { m.at(0.95).slab(-2, 0.4, -0.35, 2, 7.1, 0.2).at(1).plate([[-2.3, 6.9], [2.3, 6.9], [1, 7.6], [0, 8.4], [-1, 7.6]], 0, 0.32); m.at(0.34); pane(m, -1.55, 0.9, 1.55, 6.4, 0.26); },
  },
  /** Double doors carved all over with a vine. */
  'door-vines': {
    size: [7, 10.4, 0.8], stretch: 1.35,
    fine: (m) => {
      m.at(0.95).slab(-3.5, 0, 0, -2.7, 9.6, 0.5).slab(2.7, 0, 0, 3.5, 9.6, 0.5).at(1.08).slab(-3.7, 9.3, 0, 3.7, 10.4, 0.75);
      for (const s of [-1, 1]) { const a = s < 0 ? -2.7 : 0.05, b = a + 2.65; m.at(0.72).slab(a, 0, 0, b, 9.3, 0.18).at(0.95).slab(a, 0, 0.18, a + 0.28, 9.3, 0.3).slab(b - 0.28, 0, 0.18, b, 9.3, 0.3).slab(a + 0.28, 0, 0.18, b - 0.28, 0.5, 0.3).slab(a + 0.28, 8.8, 0.18, b - 0.28, 9.3, 0.3); vine(m, a + 0.3, b - 0.3, 0.6, 8.7, 0.25, 4); vine(m, s * 3.1 - 0.35, s * 3.1 + 0.35, 0.3, 9.1, 0.53, 6); m.at(0.35).lathe([[0, 4.2], [0.13, 4.3], [0.13, 4.5], [0, 4.6]], 6, undefined, s * 0.3, 0.42); }
    },
    plain: (m) => { m.at(0.96).slab(-3.5, 0, 0, 3.5, 9.6, 0.16).slab(-3.7, 9.3, 0, 3.7, 10.4, 0.7); m.at(0.45); pane(m, -0.08, 0, 0.08, 9.3, 0.2); },
  },

  // ---------- Shops and yards ----------
  /** A shop's window of many small panes, over a panelled foot. There is room behind the bars for `bolt`. */
  'shop-window': {
    size: [8, 8, 1.1], stretch: 1.35,
    fine: (m) => {
      m.at(0.18); pane(m, -3.6, 2.4, 3.6, 7, 0.05); m.at(0.92).slab(-4, -0.5, 0, 4, 2.3, 0.6); for (let i = 0; i < 4; i++) m.at(1.06).slab(-3.7 + i * 1.88, 0.45, 0.6, -2.06 + i * 1.88, 1.85, 0.7);
      m.at(1.08).slab(-4.1, 2.25, 0, 4.1, 2.55, 1.05); m.at(0.96).slab(-4, 2.5, 0, -3.6, 7.1, 0.75).slab(3.6, 2.5, 0, 4, 7.1, 0.75).slab(-0.14, 2.5, 0.5, 0.14, 7, 0.75);
      m.at(0.98); bars(m, -3.6, 2.5, -0.14, 7, 0.62, 4, 5); bars(m, 0.14, 2.5, 3.6, 7, 0.62, 4, 5); m.at(1.05).slab(-4.1, 7, 0, 4.1, 7.6, 0.85).at(0.9).slab(-4.25, 7.6, 0, 4.25, 8, 1.1);
    },
    plain: (m) => { m.at(0.96).slab(-4, -0.5, 0, 4, 2.5, 0.7).slab(-4.15, 7, 0, 4.15, 8, 0.95).slab(-4, 2.5, 0, -3.6, 7, 0.7).slab(3.6, 2.5, 0, 4, 7, 0.7); m.at(0.3); pane(m, -3.6, 2.4, 3.6, 7, 0.05); m.at(0.95); pane(m, -0.14, 2.5, 0.14, 7, 0.62); },
  },
  /** A bolt of cloth on end, a length of it hanging loose. */
  bolt: { size: [1.2, 3.4, 0.4], stretch: 1.4, fine: (m) => { m.at(0.95).slab(-0.5, 0, 0, 0.5, 3.4, 0.25); for (let i = 0; i < 4; i++) m.at(0.82 + 0.1 * (i % 2) * 2).slab(-0.5 + i * 0.25, 0, 0.25, -0.27 + i * 0.25, 2.2 - 0.25 * i, 0.38); }, plain: (m) => m.at(0.94).slab(-0.5, 0, 0, 0.5, 3.4, 0.3) },
  /** Shutters closed over a shop's window, a bar across them. */
  shuttered: {
    size: [8, 7, 0.7], stretch: 1.35,
    fine: (m) => { m.at(0.75).slab(-4, 0, 0, 4, 7, 0.1); for (let i = 0; i < 10; i++) m.at(0.88 + 0.2 * chance(i, 64)).slab(-3.7 + i * 0.74 + 0.02, 0.5, 0, -2.96 + i * 0.74 - 0.02, 6.5, 0.3); m.at(0.95).slab(-4.1, 0, 0, 4.1, 0.5, 0.65).slab(-4, 6.5, 0, 4, 7, 0.5).slab(-4, 0.5, 0, -3.7, 6.5, 0.45).slab(3.7, 0.5, 0, 4, 6.5, 0.45).at(0.7).slab(-3.9, 3.2, 0.3, 3.9, 3.75, 0.55); },
    plain: (m) => m.at(0.94).slab(-4, 0, 0, 4, 7, 0.35).at(0.72).slab(-3.9, 3.2, 0.35, 3.9, 3.75, 0.55),
  },
  /** The Yellow Ajah's signal: small flowers hung by their stalks, which are bound in white, with a yellow end split in three. */
  'signal-flowers': {
    size: [0.9, 2, 0.5], stretch: 1.3,
    fine: (m) => { for (let i = 0; i < 26; i++) { const r = 0.4 * Math.sqrt(chance(i, 41)), a = chance(i, 42) * 6.28, x = r * Math.cos(a) * (0.6 + 0.4 * chance(i, 43)), y = 0.15 + 0.62 * chance(i, 44); m.at(0.9 + 0.35 * chance(i, 45)).stone(x, y, 0.1, 0.1, 0.16 + 0.22 * (1 - r * 2), 5); } for (const k of [-1, 0, 1]) m.at(1.05).quad([0.12 + k * 0.1, 0.72 - 0.05 * k, 0.42], [0.2 + k * 0.1, 0.72 - 0.05 * k, 0.42], [0.1 + k * 0.03, 1.5, 0.36], [0.04 + k * 0.03, 1.5, 0.36]); },
    plain: (m) => m.at(1.05).plate([[-0.38, 0.3], [0, 0.05], [0.38, 0.3], [0.3, 0.75], [-0.3, 0.75]], 0, 0.3).quad([0, 0.7, 0.4], [0.3, 0.7, 0.4], [0.13, 1.5, 0.36], [0.01, 1.5, 0.36]),
  },
  'signal-ribbon': { size: [0.3, 1.3, 0.4], stretch: [1.3, 1.3, 3], fine: (m) => { m.at(0.6).beam([0, 1.2, 0.18], [0, 1.2, -0.5], 0.06); for (let i = 0; i < 8; i++) m.at(i % 2 ? 0.88 : 1.05).lathe([[0.15 - i * 0.008, i * 0.15], [0.14 - i * 0.008, i * 0.15 + 0.16]], 7, undefined, 0, 0.18); }, plain: (m) => m.at(0.97).lathe([[0.15, 0], [0.09, 1.25]], 4, undefined, 0, 0.18) },
  /** A leaf of a yard gate: rough boards on a frame. Hinged at x = -3, and the same from behind. */
  'plank-gate': {
    size: [6, 7.5, 0.5], stretch: 1.5,
    fine: (m) => { for (let i = 0; i < 7; i++) { const x = -3 + i * 0.857, h = 7.2 + 0.3 * chance(i, 52); m.at(0.88 + 0.2 * chance(i, 51)).box(x + 0.03, 0.3, -0.08, x + 0.82, h, 0.08); } for (const s of [1, -1]) { for (const y of [1.2, 5.6]) m.at(0.75).box(-3, y, s > 0 ? 0.08 : -0.24, 3, y + 0.5, s > 0 ? 0.24 : -0.08); } m.at(0.75).beam([-2.8, 1.6, 0.16], [2.8, 5.7, 0.16], 0.45, 0.15, false); },
    plain: (m) => m.at(0.94).box(-3, 0.3, -0.1, 3, 7.4, 0.1).at(0.74).box(-3, 1.2, -0.22, 3, 1.7, 0.22, 'lr').box(-3, 5.6, -0.22, 3, 6.1, 0.22, 'lr'),
  },
  /** High close boards round a yard, the same from both sides. */
  'board-fence': {
    size: [9, 8.5, 0.6], stretch: 1.4,
    fine: (m) => { for (let i = 0; i < 12; i++) { const x = -4.5 + i * 0.75, h = 8 + 0.45 * chance(i, 54); m.at(0.86 + 0.22 * chance(i, 53)).box(x + 0.02, -0.5, -0.06, x + 0.73, h, 0.06, 'b'); } m.at(0.78).box(-4.5, -1, -0.28, -4.1, 8.2, 0.28, 'b'); for (const y of [1.4, 6]) m.at(0.78).box(-4.5, y, -0.2, 4.5, y + 0.4, -0.06, 'lr'); },
    plain: (m) => m.at(0.95).box(-4.5, -0.5, -0.07, 4.5, 8.25, 0.07, 'b').at(0.8).box(-4.5, -1, -0.26, -4.1, 8.2, 0.26, 'b'),
  },
  /** A narrow flight of stone steps, rising towards +x along a wall. */
  stair: {
    size: [8, 5.25, 3.4], stretch: 1.4,
    fine: (m) => { for (let i = 0; i < 8; i++) { const x = -4 + i, y = (i + 1) * 0.656; m.at(0.9).box(x, -1, 0, x + 1, y - 0.16, 3.25, 'bklrt').at(0.72).quad([x, y - 0.66, 0], [x, y - 0.66, 3.25], [x, y, 3.25], [x, y, 0]).at(1.06).box(x - 0.1, y - 0.16, 0, x + 1, y, 3.4, 'kr'); } m.at(0.9).quad([4, -1, 3.25], [4, -1, 0], [4, 5.25, 0], [4, 5.25, 3.25]); },
    plain: (m) => m.at(0.95).quad([-4, 0.4, 3.3], [4, 5.25, 3.3], [4, 5.25, 0], [-4, 0.4, 0]).at(0.9).quad([-4, -1, 3.3], [4, -1, 3.3], [4, 5.25, 3.3], [-4, 0.4, 3.3]).quad([4, -1, 3.3], [4, -1, 0], [4, 5.25, 0], [4, 5.25, 3.3]).quad([-4, -1, 0], [-4, -1, 3.3], [-4, 0.4, 3.3], [-4, 0.4, 0]),
  },
  /** A house for pigeons on a roof, and the trapdoor beside it, thrown open. Its foot goes into the slope. */
  cote: {
    size: [5.6, 7, 3], stretch: 1.3,
    fine: (m) => {
      m.at(0.9).box(-2.6, 0, -1.3, 0.6, 5, 1.3, 'bt'); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = -2.1 + i * 1.1, y = 2.2 + j * 1.35; m.at(0.18).plate([[x - 0.25, y], [x + 0.25, y], [x + 0.25, y + 0.5], [x, y + 0.75], [x - 0.25, y + 0.5]], 1.3, 1.33); m.at(1.1).box(x - 0.4, y - 0.18, 1.3, x + 0.4, y - 0.06, 1.75, 'k'); }
      for (const s of [1, -1]) { m.at(0.95); const q: V[] = [[-2.95, 4.8, s * 1.65], [0.95, 4.8, s * 1.65], [0.95, 6.8, 0], [-2.95, 6.8, 0]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); m.at(0.5); if (s > 0) m.quad(q[2], q[1], q[0], q[3]); else m.quad(q[3], q[0], q[1], q[2]); } m.at(0.85).tri([0.6, 5, 1.3], [0.6, 5, -1.3], [0.6, 6.6, 0]).tri([-2.6, 5, -1.3], [-2.6, 5, 1.3], [-2.6, 6.6, 0]);
      m.at(0.75).box(1.1, 0, -1.2, 2.7, 2.6, 1.2, 'bt').at(0.15).quad([1.2, 2.5, 1.1], [2.6, 2.5, 1.1], [2.6, 2.5, -1.1], [1.2, 2.5, -1.1]).at(0.9).beam([1.9, 2.6, -1.2], [1.9, 4.7, -1.7], 0.14, 1.6);
    },
    plain: (m) => { m.at(0.86).box(-2.6, 0, -1.3, 0.6, 5, 1.3, 'bt'); m.at(0.95).quad([-2.95, 4.8, 1.65], [0.95, 4.8, 1.65], [0.95, 6.8, 0], [-2.95, 6.8, 0]).quad([0.95, 4.8, -1.65], [-2.95, 4.8, -1.65], [-2.95, 6.8, 0], [0.95, 6.8, 0]).at(0.8).tri([0.6, 5, 1.3], [0.6, 5, -1.3], [0.6, 6.8, 0]).tri([-2.6, 5, -1.3], [-2.6, 5, 1.3], [-2.6, 6.8, 0]); m.at(0.75).box(1.1, 0, -1.2, 2.7, 2.6, 1.2, 'b').at(0.9).beam([1.9, 2.6, -1.2], [1.9, 4.7, -1.7], 0.14, 1.6); },
  },

  // ---------- The King's Lancer, after the boar-horse ----------
  /** The dark of a room behind a wall that has been broken through, and the torn stones round it. */
  breach: { size: [11, 11, 0.6], stretch: 1.25, fine: (m) => m.at(0.16).plate(HOLE, 0, 0.42), plain: (m) => m.at(0.16).plate(HOLE, 0, 0.42) },
  'breach-edge': {
    size: [14, 12.5, 1.4], stretch: 1.25, plain: (m) => { for (let i = 1; i < HOLE.length - 1; i++) { const [a, b] = [HOLE[i], HOLE[i + 1]], k = (p: readonly [number, number], r: number): V => [p[0] * r, 4 + (p[1] - 4) * r, 0.62]; m.at(0.98).quad(k(a, 1), k(a, 1.16), k(b, 1.16), k(b, 1)); } },
    fine: (m) => { for (let i = 1; i < HOLE.length - 1; i++) { const [a, b] = [HOLE[i], HOLE[i + 1]], n = 2; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, r = 0.75 + 0.4 * chance(i, k + 80), s = Math.sign(x) || 1; m.at(0.9 + 0.2 * chance(i, k + 81)).beam([x - s * 0.15, y, -0.1], [x + s * 0.1, y + 0.1, 0.55 + 0.6 * chance(i, k + 82)], r * 0.95, r * 1.5); } } },
  },
  /** Poles lashed together against a wall, with boards to stand on at 6. */
  scaffold: {
    size: [12, 13, 5], stretch: 1.3,
    fine: (m) => { for (const x of [-5.6, 0, 5.6]) { m.at(0.9).beam([x, -0.5, 4.4], [x + 0.15, 13, 4.3], 0.32, 0.32); for (const y of [6, 11]) m.at(0.85).beam([x, y, 0], [x, y, 4.8], 0.26, 0.26); } for (const y of [6.2, 11.2]) m.at(0.95).beam([-6, y, 4.4], [6, y + 0.1, 4.4], 0.28, 0.28); m.at(0.85).beam([-5.6, 0.3, 4.6], [5.5, 10.8, 4.6], 0.24, 0.24); for (let i = 0; i < 4; i++) m.at(0.95 + 0.16 * chance(i, 88)).box(-5.9 + 0.4 * chance(i, 89), 6.2, 0.5 + i * 0.95, 5.6 + 0.4 * chance(i, 90), 6.4, 1.35 + i * 0.95); },
    plain: (m) => { for (const x of [-5.6, 0, 5.6]) m.at(0.9).beam([x, -0.5, 4.4], [x + 0.15, 13, 4.3], 0.32, 0.32, false); for (const x of [-5.6, 0, 5.6]) m.beam([x, 11, 0], [x, 11, 4.8], 0.26, 0.26, false); m.at(0.95).beam([-6, 11.2, 4.4], [6, 11.3, 4.4], 0.28, 0.28, false).at(1.02).box(-5.8, 6, 0.5, 5.8, 6.4, 4.4).at(0.85).beam([-5.6, 0.3, 4.6], [5.5, 10.8, 4.6], 0.24, 0.24, false); },
  },

  // ---------- A merchant who would be a lord ----------
  'clipped-cube': {
    size: [5, 5.4, 5], stretch: 1.5, plain: (m) => m.at(0.98).box(-2.4, 0, -2.4, 2.4, 5.3, 2.4, 'b'),
    fine: (m) => { // the faces meet where their edges do, so only what lies inside a face is uneven
      const N = 6, face = (f: (u: number, v: number, o: number) => V, salt: number, low: boolean) => { const at = (i: number, j: number) => f(i / N, j / N, i % N && j % N ? 0.1 * (chance(i, j + salt) - 0.3) : 0); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) m.at((low ? 0.78 + (0.24 * j) / N : 1.06) + 0.14 * (chance(i, j + salt + 7) - 0.5)).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); };
      for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], t = [0, 1, 0, -1][k]; face((u, v, o) => { const x = (u - 0.5) * 4.8, z = 2.4 + o; return [x * c + z * t, v * 5.3, z * c - x * t]; }, 20 * k, true); }
      face((u, v, o) => [(u - 0.5) * 4.8, 5.3 + o * 0.5, (0.5 - v) * 4.8], 90, false);
    },
  },
  'clipped-ball': { size: [5, 5.2, 5], stretch: 1.5, fine: (m) => { leafy(m, 2.5, 2.7); m.at(0.5).lathe([[0.35, -0.3], [0.3, 0.5]], 6); }, plain: (m) => m.at(0.98).lathe([[0.9, -0.3], [1.2, 0.4], [2.35, 1.9], [2.35, 3.5], [1.3, 4.8], [0, 5.15]], 8, [0.5, 0.75, 0.95, 1, 1.08]) },
  /** A bush clipped into a horse that leaps. */
  'clipped-horse': {
    size: [11, 10, 3.2], stretch: 1.3,
    fine: (m) => horse(m, 9),
    plain: (m) => { m.at(0.95).beam([-3.2, 5, 0], [2.2, 6.9, 0], 2.3, 2.3).beam([1.6, 7, 0], [3.5, 9.5, 0], 1.5, 0.9, false).beam([3.1, 9.3, 0], [4.9, 8.3, 0], 0.9, 0.7, false); for (const z of [-0.65, 0.65]) m.beam([1.6, 6.1, z], [3.1, 5.1, z], 0.9, 0.7, false).beam([-2.6, 4.8, z], [-3.3, 0.6, z], 0.9, 0.9, false); m.at(0.85).box(-5, 0, -1.7, -0.8, 1.6, 1.7, 'b'); },
  },
  /** Two leaves of wrought iron. Nothing closes the way between the bars. */
  'iron-gates': {
    size: [14, 11, 0.5], stretch: 1.25,
    fine: (m) => {
      const top = (x: number) => 8 + 2.4 * Math.cos((x / 7) * 1.5);
      for (let i = 0; i <= 24; i++) { const x = -6.8 + (i * 13.6) / 24, h = top(x); m.at(1).box(x - 0.07, 0.3, -0.07, x + 0.07, h, 0.07, 'tb'); if (i % 2) m.at(1.3).lathe([[0, h - 0.05], [0.17, h + 0.25], [0, h + 0.75]], 4, undefined, x, 0); }
      for (const y of [0.5, 3.6, 4.6]) m.at(1.1).box(-6.9, y, -0.12, 6.9, y + 0.22, 0.12); for (let i = 0; i < 20; i++) { const a = -6.8 + i * 0.68; m.at(1.1).beam([a, top(a) - 0.5, 0], [a + 0.68, top(a + 0.68) - 0.5, 0], 0.2, 0.2, false); }
      for (let i = 0; i < 12; i++) { const c = -6.23 + i * 1.133; for (let k = 0; k < 8; k++) { const p = (j: number): V => [c + 0.42 * Math.cos((j / 8) * 6.283), 4.2 + 0.36 * Math.sin((j / 8) * 6.283), 0.02]; m.at(1.25).beam(p(k), p(k + 1), 0.08, 0.08, false); } }
      m.at(1).box(-0.22, 0.2, -0.18, 0.22, 10.5, 0.18);
    },
    plain: (m) => { const top = (x: number) => 8 + 2.4 * Math.cos((x / 7) * 1.5); for (let i = 0; i < 9; i++) { const x = -6.8 + i * 1.7, h = top(x); for (const s of [1, -1]) m.at(1.05).quad([x - s * 0.1, 0.3, s * 0.05], [x + s * 0.1, 0.3, s * 0.05], [x + s * 0.1, h, s * 0.05], [x - s * 0.1, h, s * 0.05]); } for (const y of [0.5, 4.1]) m.at(1.1).box(-6.9, y, -0.1, 6.9, y + 0.4, 0.1, 'lrtb'); },
  },
};
