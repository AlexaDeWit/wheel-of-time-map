// Parts of the White Tower: a round shaft in eight rings of thirty-two bays, each ring five floors high and each like the one
// below it but a twentieth smaller, so that two shapes serve the whole of it. Wings, palace and wells are made of straight bays.
// The novels give the heights and the number of floors. What is carved where is ours.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Form, Forms } from '../format';
import { turned } from '../domes';
import { chance, Model, type V } from '../model';

const TAU = Math.PI * 2;
export const SIDES = 32;
/** In feet. The lowest ring stands on the podium, and the roof lies behind a parapet at the top of the crown. */
export const SHAFT = { foot: 150, podium: 178, base: 18, ring: 81.8, rings: 8, floors: 5, less: (100 / 150) ** (1 / 8), lip: 113, crown: 26 } as const;
const wide = (r: number) => 2 * r * Math.tan(Math.PI / SIDES);
/** Where ring `k` begins, how far out its faces stand there, and its size against the lowest. */
export const ringAt = (k: number) => { const q = SHAFT.less ** k; return { q, r: SHAFT.foot * q, y: SHAFT.base + (SHAFT.ring * (1 - q)) / (1 - SHAFT.less) }; };
export const TOP = ringAt(SHAFT.rings).y, ROOF = TOP + 20;
export const SCORCHED: Mat = `stone|${Biome.Snow}`;

type P = readonly [number, number];
/** The outline of an opening with a round head, anticlockwise from its lower right corner. */
const arch = (half: number, spring: number, n: number): P[] => [[-half, 0], [half, 0], ...Array.from({ length: n + 1 }, (_, i): P => { const a = (i / n) * Math.PI; return [half * Math.cos(a), spring + half * Math.sin(a)]; })];
const move = (p: readonly P[], x: number, y: number): P[] => p.map(([a, b]) => [a + x, b + y]);

interface Bay { w: number; h: number; floors: number; /** Middles of its windows, half their width, their sill above the floor and the height where the arch springs. */ at: readonly number[]; half: number; sill: number; spring: number; rib: number; /** How far it leans back over its height, and how much narrower it gets. */ lean?: number; /** One of its windows is a door down to the floor, to a balcony that stands before it: its floor, and which of `at`. */ door?: readonly [floor: number, which: number] }
/** What `draw` makes of an upright bay, leant back and narrowed as the shaft is. */
function leant(m: Model, { h, lean = 0 }: Bay, draw: (m: Model) => void) {
  const t = new Model(), k = lean ? (1 - SHAFT.less) / h : 0; draw(t);
  for (let i = 0; i < t.pos.length; i += 3) { const y = t.pos[i + 1]; t.pos[i] *= 1 - k * y; t.pos[i + 2] -= (lean * y) / h; }
  for (const v of t.pos) m.pos.push(v); for (const v of t.shade) m.shade.push(v);
}
const face = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** Dressed stone between two ribs, a window or two on every floor, a sill course under each row and a cornice over all. */
const bay = (b: Bay, rich: boolean) => (m: Model) => leant(m, b, (t) => {
  const { w, h, floors, at, half, sill, spring, rib } = b, one = h / floors, X = w / 2;
  if (rich) { const rows = Math.round(h / 8), n = 4; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? 0.5 : 0, x0 = Math.max(-X, -X + ((i - o) * w) / n), x1 = i === n - 1 ? X : -X + ((i + 1 - o) * w) / n; face(t.at(0.95 + 0.07 * chance(i, j + 31)), x0, (j * h) / rows, x1, ((j + 1) * h) / rows, 0); } }
  else face(t.at(0.98), -X, 0, X, h, 0);
  for (const s of [-1, 1]) { const e = s * X, i = s * (X - rib); t.at(1.05); if (s > 0) face(t, i, 0, e, h, rib); else face(t, e, 0, i, h, rib); t.at(0.8); if (s > 0) t.quad([i, 0, 0], [i, 0, rib], [i, h, rib], [i, h, 0]); else t.quad([i, 0, rib], [i, 0, 0], [i, h, 0], [i, h, rib]); }
  t.at(1.06).slab(-X, h - 2.6, 0, X, h - 1.4, rib * 1.1).at(1.02).slab(-X, h - 1.4, 0, X, h, rib * 1.5);
  if (!rich) { for (let k = 1; k < floors; k++) t.at(0.92).slab(-X + rib, k * one + sill - 1, 0, X - rib, k * one + sill - 0.4, rib * 0.45); return; }
  for (let i = 0, n = Math.round(w / 2); i < n; i++) { const x = -X + ((i + 0.5) * w) / n; t.at(0.85).slab(x - 0.45, h - 3.5, 0, x + 0.45, h - 2.6, rib * 0.85); }
  for (let k = 0; k < floors; k++) {
    const y = k * one + sill; if (b.door?.[0] !== k) t.at(1.02).slab(-X + rib, y - 1, 0, X - rib, y - 0.45, rib * 0.45);
    for (const [j, x] of at.entries()) {
      const down = b.door?.[0] === k && b.door[1] === j, foot = down ? k * one : y;
      const o = half + 0.75, N = 6, p = (i: number, r: number, z: number): V => { const a = (i / N) * Math.PI; return [x + r * Math.cos(a), y + spring + r * Math.sin(a), z]; };
      if (!down) t.at(1.06).slab(x - o - 0.3, y - 0.45, 0, x + o + 0.3, y, rib * 0.6);
      for (const s of [-1, 1]) { const a = s < 0 ? x - o : x + half; t.at(1).slab(a, foot, 0, a + 0.75, y + spring, rib * 0.35); }
      for (let i = 0; i < N; i++) t.at(1.05).quad(p(i, half, 0.5), p(i, o + 0.25, 0.5), p(i + 1, o + 0.25, 0.5), p(i + 1, half, 0.5)).at(0.72).quad(p(i + 1, half, 0), p(i, half, 0), p(i, half, 0.5), p(i + 1, half, 0.5)).at(0.95).quad(p(i, o + 0.25, 0), p(i + 1, o + 0.25, 0), p(i + 1, o + 0.25, 0.5), p(i, o + 0.25, 0.5));
    }
  }
});
/** The dark of its windows, with lead between the panes: a part of its own, as it is not of stone. */
const panes = (b: Bay, rich: boolean) => (m: Model) => leant(m, b, (t) => {
  const one = b.h / b.floors;
  for (let k = 0; k < b.floors; k++) for (const [j, x] of b.at.entries()) {
    const y = k * one + b.sill; if (b.door?.[0] === k && b.door[1] === j) face(t.at(rich ? 0.24 : 0.3), x - b.half, k * one, x + b.half, y, 0.1); t.at(rich ? 0.24 : 0.3).plate(move(arch(b.half, b.spring, rich ? 6 : 2), x, y), 0.1, 0.1);
    if (rich) { t.at(0.7); face(t, x - 0.1, y, x + 0.1, y + b.spring + b.half * 0.9, 0.16); for (const u of [0.36, 0.72]) face(t, x - b.half * 0.95, y + b.spring * u, x + b.half * 0.95, y + b.spring * u + 0.16, 0.16); }
  }
});
const SHAFT_BAY: Bay = { w: wide(SHAFT.foot), h: SHAFT.ring, floors: SHAFT.floors, at: [0], half: 2.3, sill: 4, spring: 7, rib: 2.6, lean: SHAFT.foot * (1 - SHAFT.less) };
export const WING = { bay: 24, tier: 50, storeys: 5 } as const;
const WING_BAY: Bay = { w: WING.bay, h: WING.tier, floors: WING.storeys, at: [-4.6, 4.6], half: 1.35, sill: 2.9, spring: 4.1, rib: 1.5 };
const HALL_BAY: Bay = { w: 24, h: 50, floors: 2, at: [0], half: 4.2, sill: 4, spring: 12, rib: 1.5 };
/** Where the Amyrlin lives: two bays' height of taller windows, in pairs. See tower-rooms.ts. */
export const PAIR = { off: 5.6, half: 2.4, sill: 3, spring: 8.5, bays: 5, floor: 20 } as const;
const HIGH_BAY: Bay = { w: 24, h: 100, floors: 5, at: [-PAIR.off, PAIR.off], half: PAIR.half, sill: PAIR.sill, spring: PAIR.spring, rib: 1.5 };
const pair = (b: Bay): [Form, Form] => { const size = [b.w, b.h, (b.lean ?? 0) + b.rib * 1.5] as const; return [{ size, stretch: 1.5, fine: bay(b, true), plain: bay(b, false) }, { size, stretch: 1.5, fine: panes(b, true), plain: panes(b, false) }]; };
const [shaftBay, shaftPanes] = pair(SHAFT_BAY), [wingBay, wingPanes] = pair(WING_BAY), [hallBay, hallPanes] = pair(HALL_BAY), [highBay, highPanes] = pair(HIGH_BAY), [leftBay, leftPanes] = pair({ ...HIGH_BAY, door: [2, 0] }), [rightBay, rightPanes] = pair({ ...HIGH_BAY, door: [2, 1] });

/** A side of something round, `w` wide at its foot and standing `r` out: its floor and its faces run on into the next. */
const sector = (m: Model, r0: number, r1: number, y: number, r: number, up = true) => { const k = Math.tan(Math.PI / SIDES), q: V[] = [[-r1 * k, y, r1 - r], [r1 * k, y, r1 - r], [r0 * k, y, r0 - r], [-r0 * k, y, r0 - r]]; if (up) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); };
const rail = (m: Model, half: number, y: number, z: number, high: number, n: number) => {
  m.at(1.05).box(-half, y + high - 0.5, z - 0.5, half, y + high, z + 0.5, 'lr').at(0.98).box(-half, y, z - 0.45, half, y + 0.4, z + 0.45, 'lrb');
  for (let i = 0; i < n; i++) { const x = -half + ((i + 0.5) * 2 * half) / n; m.at(0.98).lathe([[0.18, y + 0.4], [0.36, y + high * 0.36], [0.16, y + high * 0.62], [0.26, y + high - 0.5]], n > 9 ? 4 : 5, undefined, x, z); }
};
function podium(m: Model, rich: boolean) {
  const r = SHAFT.podium, h = SHAFT.base, X = wide(r) / 2;
  m.at(0.96); face(m, -X, -2, X, h, 0); m.at(1.02).slab(-X, -2, 0, X, 2.4, 1.6).at(1.05).slab(-X, h - 2, 0, X, h - 0.9, 0.9).at(1).slab(-X, h - 0.9, 0, X, h, 1.5);
  m.at(0.98); sector(m, SHAFT.foot - 6, r, h, r); if (rich) rail(m, X, h, -0.7, 3.6, 14); else m.at(0.9).box(-X, h, -1, X, h + 3.6, -0.4, 'lrb');
  for (let i = 0; i < 3; i++) { // blind arches, each with a flame cut in it
    const x = (i - 1) * (X * 0.62), p = move(arch(4.2, 6.2, rich ? 8 : 3), x, 3.4); m.at(0.72).plate(p, 0, 0.12);
    if (!rich) continue;
    for (let k = 1; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length], big = ([u, v]: P): P => [x + (u - x) * 1.18, v > 3.5 ? v + 0.75 : v]; const A = big(a), B = big(b); if (k === p.length - 1) continue; m.at(1.06).quad([a[0], a[1], 0.55], [A[0], A[1], 0.55], [B[0], B[1], 0.55], [b[0], b[1], 0.55]).at(0.8).quad([b[0], b[1], 0.1], [a[0], a[1], 0.1], [a[0], a[1], 0.55], [b[0], b[1], 0.55]); }
    m.at(1.1).plate([[x, 4.2], [x + 1.5, 5.8], [x + 1.7, 7.6], [x + 0.9, 9.6], [x, 12], [x - 0.8, 9.9], [x - 1.7, 7.6], [x - 1.5, 5.8]], 0.12, 0.5);
  }
}
/** The crown: corbels that carry the last ring out over the shaft, and a parapet to somebody's waist. */
function crown(m: Model, rich: boolean) {
  const a = ringAt(SHAFT.rings).r, r = SHAFT.lip, k = Math.tan(Math.PI / SIDES), X = r * k, q = (R: number, y: number, s: number): V => [s * R * k, y, R - r];
  const line: P[] = rich ? [[a, 0], [a + 1.6, 4], [a + 5.2, 8], [r - 1.2, 11]] : [[a, 0], [r - 1.2, 11]];
  for (let i = 1; i < line.length; i++) { const [r0, y0] = line[i - 1], [r1, y1] = line[i]; m.at(0.66 + 0.06 * i).quad(q(r0, y0, -1), q(r0, y0, 1), q(r1, y1, 1), q(r1, y1, -1)); }
  if (rich) for (let i = 0; i < 5; i++) { const x = (i - 2) * (X * 0.4), z = (R: number) => R - r, pts: V[] = [[x, 1.5, z(a + 1)], [x, 6, z(a + 4.2)], [x, 9.5, z(r - 2)], [x, 11.2, z(r - 0.4)]]; for (let j = 1; j < 4; j++) m.at(1.04).beam(pts[j - 1], pts[j], 1.5, 1.5, j === 3); }
  m.at(0.99); face(m, -X, 11, X, 20, 0); m.at(0.6).quad([-X, 11, 0], [-X, 11, -1.4], [X, 11, -1.4], [X, 11, 0]); m.at(1.06).slab(-X, 11, 0, X, 12.4, 0.9);
  for (let i = 0; i < (rich ? 3 : 1); i++) { const x = rich ? (i - 1) * X * 0.62 : 0, w = rich ? 1 : 5; m.at(0.62); face(m, x - w, 14, x + w, 18, 0.08); if (rich) m.at(1.08).plate([[x, 13.6], [x + 1.1, 15.2], [x + 0.6, 16.9], [x, 18.6], [x - 0.6, 16.9], [x - 1.1, 15.2]], 0.08, 0.45); }
  m.at(1.05).slab(-X, 20, 0, X, 21.2, 1.1).at(1).box(-X, 20, -1.5, X, 23.4, 0, 'lrb').at(1.06).box(-X, 23.4, -1.8, X, 24, 0.3, 'lr');
}
/** The flat roof: paving in rings round its middle. */
const roof = (rich: boolean) => (m: Model) => { const R = SHAFT.lip - 1, n = rich ? 9 : 2, s = rich ? 64 : 32; for (let k = 0; k < n; k++) for (let i = 0; i < s; i++) { const p = (r: number, a: number): V => [r * Math.cos((a / s) * TAU), 0.5, r * Math.sin((a / s) * TAU)], r0 = (R * k) / n, r1 = (R * (k + 1)) / n; m.at(0.86 + (rich ? 0.1 * chance(i >> 1, k + 5) : 0.05)); if (k) m.tri(p(r0, i), p(r1, i + 1), p(r1, i)).tri(p(r0, i), p(r0, i + 1), p(r1, i + 1)); else m.tri([0, 0.5, 0], p(r1, i + 1), p(r1, i)); } };
/** A balcony with room for a table, on three corbels. */
function balcony(m: Model, rich: boolean) {
  const n = rich ? 10 : 3, W = 9, D = 6.4, p = (i: number, k = 1): V => { const a = (i / n) * Math.PI; return [W * k * Math.cos(a), 0, D * k * Math.sin(a) ** 0.8]; }, at = (v: V, y: number): V => [v[0], y, v[2]];
  for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1), c = p(i, 0.94), d = p(i + 1, 0.94); m.at(1).tri([0, 1, 0], at(b, 1), at(a, 1)).at(0.5).tri([0, 0, 0], at(a, 0), at(b, 0)).at(1.04).quad(at(a, 0), at(a, 1), at(b, 1), at(b, 0)).quad(at(b, 0), at(b, 1), at(a, 1), at(a, 0));
    m.at(1.06).quad(at(a, 4), at(a, 4.5), at(b, 4.5), at(b, 4)).quad(at(b, 4), at(b, 4.5), at(a, 4.5), at(a, 4)).quad(at(c, 4), at(d, 4), at(d, 4.5), at(c, 4.5)).quad(at(d, 4), at(c, 4), at(c, 4.5), at(d, 4.5)).at(1.08).quad(at(c, 4.5), at(a, 4.5), at(b, 4.5), at(d, 4.5)).quad(at(d, 4.5), at(b, 4.5), at(a, 4.5), at(c, 4.5)).at(0.55).quad(at(c, 4), at(d, 4), at(b, 4), at(a, 4)).quad(at(a, 4), at(b, 4), at(d, 4), at(c, 4));
    if (i) m.at(0.98).lathe(rich ? [[0.2, 1], [0.42, 2.2], [0.2, 4]] : [[0.3, 1], [0.3, 4]], rich ? 6 : 3, undefined, c[0], c[2]);
    if (rich) { const e = p(i + 0.5, 0.94); m.lathe([[0.2, 1], [0.42, 2.2], [0.2, 4]], 6, undefined, e[0], e[2]); }
  }
  for (const x of [-5.5, 0, 5.5]) m.at(0.85).beam([x, -5, 0], [x, -0.3, D * 0.62], 1.4, 1.4);
}
/** A flight of `n` steps, `w` wide, with a low wall on each side that ends in a block for a statue. */
export const STAIRS = { w: 150, steps: 14, tread: 5, rise: SHAFT.base / 14 } as const;
function stairs(m: Model, rich: boolean) {
  const { w, steps, tread, rise } = STAIRS, X = w / 2, deep = steps * tread, n = rich ? steps : 7, k = steps / n;
  for (let i = 0; i < n; i++) { const z1 = deep - i * tread * k, z0 = z1 - tread * k, y = (i + 1) * rise * k; m.at(0.82).quad([-X, y - rise * k, z1], [X, y - rise * k, z1], [X, y, z1], [-X, y, z1]); const c = rich ? 10 : 1; for (let j = 0; j < c; j++) { const x = -X + (j * w) / c; m.at(rich ? 1 + 0.05 * (chance(i, j + 9) - 0.5) : 1).quad([x, y, z1], [x + w / c, y, z1], [x + w / c, y, z0], [x, y, z0]); } if (rich) m.at(1.07).slab(-X, y - 0.35, z1 - 0.05, X, y + 0.02, z1 + 0.25); }
  for (const s of [-1, 1]) { const a = s < 0 ? -X - 9 : X, b = a + 9; for (const [z0, z1, h] of [[0, deep * 0.5, SHAFT.base + 2], [deep * 0.5, deep + 6, SHAFT.base * 0.5 + 2]]) m.at(0.97).box(a, -2, z0, b, h, z1, 'b').at(1.05).box(a - 0.6, h, z0 - 0.6, b + 0.6, h + 1.1, z1 + 0.6); }
}
/** The way in: a porch as high as four houses, cut back in steps round its arch. The opening is 32 ft wide. */
export const PORCH = { w: 72, h: 78, deep: 24, half: 16, spring: 34 } as const;
function porch(m: Model, rich: boolean) {
  const { w, h, deep, half, spring } = PORCH, X = w / 2, N = rich ? 14 : 6;
  const ring = (r: number, k: number, z: number): V => { const t = Math.max(0, Math.min(N, k)); const a = (t / N) * Math.PI; return [r * Math.cos(a), spring + r * Math.sin(a), z]; };
  const orders = rich ? [[half, 0], [half + 3, 5], [half + 6, 10], [half + 9, 15], [half + 12, deep]] : [[half, 0], [half + 12, deep]];
  for (let o = 1; o < orders.length; o++) { const [r0, z0] = orders[o - 1], [r1, z1] = orders[o]; for (let i = 0; i < N; i++) { const tone = o % 2 ? 0.92 : 1.02; if (rich) m.at(tone).quad(ring(r0, i, z1), ring(r1, i, z1), ring(r1, i + 1, z1), ring(r0, i + 1, z1)).at(tone * 0.7).quad(ring(r0, i + 1, z0), ring(r0, i, z0), ring(r0, i, z1), ring(r0, i + 1, z1)); else m.at(0.8).quad(ring(r0, i, z0), ring(r1, i, z1), ring(r1, i + 1, z1), ring(r0, i + 1, z0)); }
    for (const s of [-1, 1]) { const q = (r: number, y: number, z: number): V => [s * r, y, z], f = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)); if (rich) { m.at(o % 2 ? 0.92 : 1.02); f(q(r0, 0, z1), q(r1, 0, z1), q(r1, spring, z1), q(r0, spring, z1)); m.at(0.72); f(q(r0, 0, z0), q(r0, 0, z1), q(r0, spring, z1), q(r0, spring, z0)); m.at(1.04).lathe([[1.1, 0], [1.1, 1.6], [0.75, 2], [0.7, spring - 2.4], [1.2, spring]], 9, undefined, s * (r0 + 0.4), z1 + 0.2); } else { m.at(0.8); f(q(r0, 0, z0), q(r1, 0, z1), q(r1, spring, z1), q(r0, spring, z0)); } }
  }
  const R = half + 12; for (let i = 0; i < N; i++) { const a = ring(R, i, deep), b = ring(R, i + 1, deep), e = (v: V): V => { const u = v[0] / R, c = (v[1] - spring) / R, t = Math.min(X / Math.max(1e-6, Math.abs(u)), (h - 8 - spring) / Math.max(1e-6, c)); return [u * t, spring + c * t, deep]; }; const A = e(a), B = e(b); m.at(0.98).quad(a, A, B, b); if (Math.abs(A[0]) > X - 0.01 !== Math.abs(B[0]) > X - 0.01) m.tri(A, [Math.sign(A[0] + B[0]) * X, h - 8, deep], B); }
  for (const s of [-1, 1]) { const a = s > 0 ? R : -X, b = s > 0 ? X : -R; m.at(0.98); face(m, a, 0, b, spring, deep); }
  m.at(0.95).box(-X, 0, -8, X, h - 8, deep, 'fb').at(1.05).box(-X - 1.5, h - 8, -8, X + 1.5, h - 5.5, deep + 1.5).at(1).box(-X, h - 5.5, -8, X, h - 1.6, deep, 'b').at(1.07).box(-X - 1, h - 1.6, -8, X + 1, h, deep + 1);
  for (let i = 0; i <= N; i++) if (rich && i < N) { const t = i + 0.5; m.at(1.06).beam(ring(R + 0.8, t - 0.5, deep + 0.3), ring(R + 0.8, t + 0.5, deep + 0.3), 1.3, 1.3, false); }
}
/** What fills the round of the great doorway over its leaves: the Flame on rays. */
const tympanum = (m: Model, rich: boolean) => { const R = PORCH.half, n = rich ? 14 : 6, p = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * Math.PI), r * Math.sin((i / n) * Math.PI), z]; for (let i = 0; i < n; i++) m.at(i % 2 ? 0.9 : 1).tri([0, 0, 0.1], p(i, R, 0.1), p(i + 1, R, 0.1)); m.at(1.06).slab(-R, 0, 0, R, 1, 0.6); if (rich) { for (let i = 1; i < n; i++) m.at(1.05).beam(p(i, 8, 0.2), p(i, R, 0.2), 0.35, 0.3, false); m.at(1.15).plate([[0, 1.6], [2.2, 4.2], [2.5, 6.6], [1.4, 9.4], [0, 13], [-1.3, 9.8], [-2.5, 6.6], [-2.2, 4.2]], 0.3, 0.9); } };
/** Two bays of the west wing's end, with the rose window of the Hall in them, or the hole that the raid left there. */
export const ROSE_BAY = { w: 47.5, h: 100, y: 51.6, r: 13.6 } as const;
const roseBay = (hole: boolean) => (rich: boolean) => (m: Model) => {
  const { w, h, y, r } = ROSE_BAY, X = w / 2, rib = 1.5, n = rich ? 48 : 10, at = (i: number, k: number, z: number): V => { const a = (i / n) * TAU, q = hole ? r * 1.35 * (1 + 0.3 * (chance(Math.floor(i % n), 81) - 0.35)) : r; return [q * k * Math.cos(a), y + q * k * Math.sin(a), z]; };
  const edge = (i: number): V => { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.min(X / Math.max(1e-6, Math.abs(c)), (s > 0 ? h - y : y) / Math.max(1e-6, Math.abs(s))); return [k * c, y + k * s, 0]; };
  for (let i = 0; i < n; i++) { const A = edge(i), B = edge(i + 1), soot = hole ? 0.55 : 1; m.at(0.96).quad(at(i, 1.25, 0), A, B, at(i + 1, 1.25, 0)).at(0.96 * soot).quad(at(i, 1, 0), at(i, 1.25, 0), at(i + 1, 1.25, 0), at(i + 1, 1, 0)); if (Math.abs(Math.abs(A[0]) - X) < 0.01 !== Math.abs(Math.abs(B[0]) - X) < 0.01) m.at(0.96).tri(A, [Math.sign(A[0] + B[0]) * X, A[1] + B[1] > 2 * y ? h : 0, 0], B); m.at(0.1).tri([0, y, 0.05], at(i, 1, 0.05), at(i + 1, 1, 0.05)); }
  for (const s of [-1, 1]) m.at(1.05).slab(s > 0 ? X - rib : -X, 0, 0, s > 0 ? X : -X + rib, h, rib); m.at(1.06).slab(-X, h - 2.6, 0, X, h - 1.4, rib * 1.1).at(1.02).slab(-X, h - 1.4, 0, X, h, rib * 1.5).slab(-X, 17, 0, X, 18.2, rib);
  if (hole || !rich) return;
  for (let i = 0; i < n; i++) m.at(1.05).quad(at(i, 1, 0.9), at(i, 1.16, 0.9), at(i + 1, 1.16, 0.9), at(i + 1, 1, 0.9)).at(0.75).quad(at(i + 1, 1, 0), at(i, 1, 0), at(i, 1, 0.9), at(i + 1, 1, 0.9)).at(0.95).quad(at(i, 1.16, 0), at(i + 1, 1.16, 0), at(i + 1, 1.16, 0.9), at(i, 1.16, 0.9));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; m.at(0.98).beam([0.32 * r * Math.cos(a), y + 0.32 * r * Math.sin(a), 0.3], [r * Math.cos(a), y + r * Math.sin(a), 0.3], 0.5, 0.5, false); }
  for (const q of [0.32, 0.62]) for (let i = 0; i < n; i++) m.at(1).quad(at(i, q - 0.02, 0.5), at(i, q + 0.02, 0.5), at(i + 1, q + 0.02, 0.5), at(i + 1, q - 0.02, 0.5));
};
/** The dark hall behind the doors, which stand open. */
const hall = (n: number) => (m: Model) => { m.at(0.16).plate(arch(PORCH.half - 0.02, PORCH.spring, n), 0, 0.15); };
/** A leaf of a great door, for a doorway such as the porch's. */
function leaf(m: Model, rich: boolean) {
  const W = PORCH.half, H = PORCH.spring + PORCH.half, top = (x: number) => PORCH.spring + Math.sqrt(Math.max(0, W * W - (W - x) ** 2)), n = rich ? 8 : 3;
  for (let i = 0; i < n; i++) { const a = (i * W) / n, b = a + W / n; for (const s of [0, 1]) { const z = s ? 0.6 : -0.6, q: V[] = [[a, 0, z], [b, 0, z], [b, top(b), z], [a, top(a), z]]; m.at(0.95); if (s) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } m.at(0.9).quad([a, top(a), 0.6], [b, top(b), 0.6], [b, top(b), -0.6], [a, top(a), -0.6]); }
  m.at(0.8).quad([W, 0, 0.6], [W, 0, -0.6], [W, H, -0.6], [W, H, 0.6]).quad([0, 0, -0.6], [0, 0, 0.6], [0, top(0), 0.6], [0, top(0), -0.6]);
  if (rich) for (const s of [1, -1]) for (let j = 0; j < 5; j++) for (const x of [4.2, 11.4]) { // panels, each with a vine round a flame
    const y = 2 + j * 8, c: V[] = [[x - 2.9, y, 0.95 * s], [x + 2.9, y, 0.95 * s], [x + 2.9, y + 6.6, 0.95 * s], [x - 2.9, y + 6.6, 0.95 * s]];
    for (let k = 0; k < 4; k++) m.at(1.12).beam(c[k], c[(k + 1) % 4], 0.5, 0.5); m.at(1.2); const f: P[] = [[0, 0.9], [1.3, 2.4], [0.8, 4.2], [0, 5.9], [-0.8, 4.2], [-1.3, 2.4]]; for (let k = 0; k < 6; k++) { const a = f[k], b = f[(k + 1) % 6], A: V = [x + a[0], y + a[1], 0.7 * s], B: V = [x + b[0], y + b[1], 0.7 * s], o: V = [x, y + 3, 1.15 * s]; if (s > 0) m.tri(o, A, B); else m.tri(o, B, A); }
  }
}
/** One bay of a well: three galleries with a stone rail, and the doors of the rooms behind them. */
function gallery(m: Model, rich: boolean) {
  const X = 6; m.at(0.86); face(m, -X, 0, X, 30, 0);
  for (let k = 0; k < 3; k++) { const y = k * 10; m.at(1).box(-X, y, 0, X, y + 0.7, 5, 'lrkb').at(0.45).quad([-X, y, 0], [X, y, 0], [X, y, 5], [-X, y, 5]); if (rich) rail(m, X, y + 0.7, 4.6, 3, 6); else m.at(0.85).box(-X, y + 0.7, 4.4, X, y + 3.7, 4.8, 'lrb'); m.at(0.98).box(-X, y + 0.7, 4.1, -X + 0.8, y + 10, 5, 'tb'); if (rich) m.at(1.04).quad([-X + 0.8, y + 8.6, 4.8], [X, y + 8.6, 4.8], [X, y + 10, 4.8], [-X + 0.8, y + 10, 4.8]).at(0.6).quad([X, y + 8.6, 4.3], [-X + 0.8, y + 8.6, 4.3], [-X + 0.8, y + 10, 4.3], [X, y + 10, 4.3]).at(0.5).quad([-X + 0.8, y + 8.6, 4.3], [X, y + 8.6, 4.3], [X, y + 8.6, 4.8], [-X + 0.8, y + 8.6, 4.8]); }
}
const doors = (m: Model) => { for (let k = 0; k < 3; k++) m.at(0.5).plate(move(arch(1.5, 5.4, 3), 0, k * 10 + 0.7), 0.12, 0.12); };

// ---- what goes on the roofs ----
/** Tar Valon's dome: the bud of a water lily cut in stone, three rows of petals round a closed heart, their tips just opening. */
const BELL: readonly P[] = [[47, 0], [48, 6], [46.5, 15], [43, 26], [37, 37], [29, 47], [19, 55.5], [9, 61], [0, 63]];
const budAt = (t: number): number => { for (let i = 1; i < BELL.length; i++) if (BELL[i][1] >= t) { const [r0, y0] = BELL[i - 1], [r1, y1] = BELL[i]; return r0 + ((r1 - r0) * (t - y0)) / (y1 - y0); } return 0; };
const ROWS = [[11, 0, 44, 1.12, 13], [9, 18, 61, 1.16, 12], [6, 38, 80, 1.25, 8]] as const;
const bell = (rich: boolean) => (m: Model) => {
  turned(m.at(0.72), rich ? BELL : BELL.filter((_, i) => i % 2 === 0), { sides: rich ? 24 : 11 });
  ROWS.forEach(([n, from, to, lap, curl], row) => { for (let i = 0; i < n; i++) {
    const mid = ((i + (row % 2) / 2) / n) * TAU, K = rich ? 5 : 1, half = rich ? 2 : 1;
    /** `t` up the petal, `u` across it from -1 to 1, a little thicker in its middle. */
    const at = (t: number, u: number, o: number): V => { const y = from + (to - from) * t, r = Math.max(budAt(Math.min(61, y)), 3) + 1.4 + curl * t ** 4 + 1.6 * (1 - u * u) + o, w = ((lap * Math.PI) / n) * (1 - t ** 2.6) * (0.86 + 0.5 * t * (1 - t)), a = mid + u * w * (1 + 0.35 * t); return [r * Math.cos(a), y, r * Math.sin(a)]; };
    for (let k = 0; k < K; k++) for (let j = -half; j < half; j++) { const t0 = k / K, t1 = (k + 1) / K, u0 = j / half, u1 = (j + 1) / half, tip = k === K - 1, tone = 0.9 + 0.13 * t1 + 0.04 * (j < 0 ? 1 : -1); for (const o of [0, rich ? -1.2 : -0.3]) { const A = at(t0, u0, o), B = at(t0, u1, o), C = at(t1, u1, o), D = at(t1, u0, o); m.at(o ? 0.6 : tone); if (o) { m.tri(A, B, tip ? D : C); if (!tip) m.tri(A, C, D); } else { m.tri(B, A, tip ? D : C); if (!tip) m.tri(C, A, D); } } }
  } });
  m.at(1.06).lathe([[3, 60], [4.4, 66], [3.6, 73], [1.6, 80], [0, 88]], rich ? 10 : 5);
};
/** The same dome as the raid left it: one side stands, and its edge is ragged. Lined, as one looks into it. */
const shell = (rich: boolean) => (m: Model) => m.lined((t) => { const n = rich ? 72 : 20, rows = rich ? BELL.length : 5, line = rich ? BELL : BELL.filter((_, i) => i % 2 === 0), from = 0.1, to = 0.62; for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, mid = (a + b) / 2, high = 64 * Math.sin(((mid - from) / (to - from)) * Math.PI) ** 0.7 * (0.72 + 0.28 * chance(i, 3)); for (let k = 1; k < rows; k++) { if (line[k][1] > high + 6) break; const p = (j: number, u: number): V => [line[j][0] * Math.cos(u * TAU), Math.min(line[j][1], high), -line[j][0] * Math.sin(u * TAU)]; t.at(0.72 + 0.14 * chance(i, k)).quad(p(k - 1, a), p(k - 1, b), p(k, b), p(k, a)); } } }, 0.45);
const drumWall = (rich: boolean) => (m: Model) => { const n = rich ? 48 : 12; m.at(0.96).lathe([[52, 0], [52, 24], [54, 25.5], [54, 28], [50, 28]], n, [0.96, 0.8, 1.06, 1]); m.at(0.96).lathe([[54.5, 0], [54.5, 3], [52, 3.6]], n, [1.02, 1.08]); for (let i = 0; i < 24; i++) { const a = (rich ? (i + 0.5) / 24 : (Math.floor(i / 2) + 0.5) / 12) * TAU, r = rich ? 51.9 : 52 * Math.cos(Math.PI / n), k = rich ? 0 : i % 2 ? 6.8 : -6.8, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(r + o) * c + (u + k) * s, y, (r + o) * s - (u + k) * c]; m.at(0.3).quad(at(-2.4, 5, 0.35), at(2.4, 5, 0.35), at(2.4, 18, 0.35), at(-2.4, 18, 0.35)); if (rich) { m.tri(at(-2.4, 18, 0.35), at(2.4, 18, 0.35), at(0, 21, 0.35)); const b = (i / 24) * TAU; m.at(1.05).lathe([[1.2, 3.6], [0.9, 5], [0.85, 21], [1.4, 24]], 7, undefined, 52.9 * Math.cos(b), 52.9 * Math.sin(b)); } } };
/** A round turret for a corner, with a belt of arches under its eaves. `turret-roof` goes on it. */
const turret = (rich: boolean) => (m: Model) => {
  const n = rich ? 24 : 8; m.at(0.97).lathe([[28, 0], [26, 6], [24, 9], [23, 150], [26.5, 158], [26.5, 176], [28, 178], [28, 181]], n, [1, 1.05, 0.97, 0.75, 0.98, 0.85, 1.07]);
  const many = rich ? 12 : 8, face = rich ? 26.6 : 26.5 * Math.cos(Math.PI / n) + 0.3, half = rich ? 2.4 : 3.2; for (let i = 0; i < many; i++) { const a = ((i + 0.5) / many) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [o * c + u * s, y, o * s - u * c]; m.at(0.28).quad(at(-half, 160.5, face), at(half, 160.5, face), at(half, 170, face), at(-half, 170, face)); if (!rich) continue; m.tri(at(-2.4, 170, 26.6), at(2.4, 170, 26.6), at(0, 173, 26.6)); m.at(1.05).beam(at(-2.9, 160, 26.9), at(-2.9, 171, 26.9), 0.9, 0.9).beam(at(2.9, 160, 26.9), at(2.9, 171, 26.9), 0.9, 0.9); for (let k = 0; k < 6; k++) { const y = 18 + k * 22 + (i % 4) * 4; if (i % 2) continue; const o = 23.9 - (y / 150) * 0.8; m.at(0.28).quad(at(-1.2, y, o + 0.3), at(1.2, y, o + 0.3), at(1.2, y + 7, o + 0.2), at(-1.2, y + 7, o + 0.2)); } }
  if (rich) for (const y of [50, 100]) m.at(1.05).lathe([[23.4, y - 1], [24.8, y], [24.8, y + 1], [23.2, y + 1.6]], n, [0.75, 1.05, 1.08]);
};
const turretRoof = (rich: boolean) => (m: Model) => {
  const H = 62, R = 30.5, r = (t: number) => R * (1 - t) ** 1.18 + 0.6, rows = rich ? 16 : 3, n = rich ? 36 : 12;
  m.at(0.5).lathe([[0, 0], [R + 0.4, 0]], n);
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const o = k % 2 && rich ? 0.5 : 0, p = (u: number, q: number, y: number): V => [q * Math.cos(((u + o) / n) * TAU), y, -q * Math.sin(((u + o) / n) * TAU)], t0 = k / rows, t1 = (k + 1) / rows, lip = rich ? 0.5 : 0; m.at(rich ? 0.94 + 0.12 * chance(i, k) : 1).quad(p(i, r(t0) + lip, H * t0), p(i + 1, r(t0) + lip, H * t0), p(i + 1, r(t1), H * t1), p(i, r(t1), H * t1)); if (rich && k) m.at(0.6).quad(p(i, r(t0), H * t0), p(i + 1, r(t0), H * t0), p(i + 1, r(t0) + lip, H * t0), p(i, r(t0) + lip, H * t0)); }
};
const finial = (m: Model, n: number) => m.at(1).lathe([[1.4, 0], [1.1, 3], [2.1, 5], [1, 7], [0.7, 10], [1.3, 12.5], [0.6, 15], [0, 20]], n);
/** A spire as slender as a reed. Its flutes wind round it, and it swells twice where a belt of leaves holds it. */
const REED: readonly P[] = [[9, 0], [9, 3], [7.4, 5], [6.9, 20], [6.5, 35], [6.1, 50], [5.8, 62], [8, 67], [5.6, 72], [5.1, 84], [4.7, 96], [4.4, 107], [6.2, 111.5], [3.9, 116], [3, 132], [2, 150], [0, 178]];
const spire = (rich: boolean) => (m: Model) => { const line = rich ? REED : REED.filter((_, i) => i < 2 || i % 3 === 1 || i === 16 || i === 12), n = rich ? 30 : 7, wound = (row: number, i: number) => 0.5 + 0.5 * Math.cos((i / n) * 6 * TAU + line[Math.min(line.length - 1, row)][1] * 0.11); turned(m.at(1), line, { sides: n, ...(rich && { swell: (r, i) => (r < 2 ? 1 : 0.86 + 0.16 * wound(r, i)), tone: (r, i) => (r < 2 ? 1.02 : 0.82 + 0.24 * wound(r, i)) }) }); };
/** A length of parapet on a straight wall. */
function parapet(m: Model, rich: boolean) { const X = 12; m.at(1).box(-X, 0, -1.4, X, 3.4, 0, 'lrb').at(1.06).box(-X, 3.4, -1.8, X, 4.1, 0.4, 'lr'); if (rich) for (let i = 0; i < 6; i++) { const x = -10 + i * 4; m.at(0.75); face(m, x - 1.3, 0.7, x + 1.3, 2.9, 0.06); m.at(1.05).box(x + 1.6, 0, -0.1, x + 2.4, 3.4, 0.35, 'bk'); } }

// ---- what the raid left ----
/** Three bays side by side with a hole blown through them. One looks in on broken floors, and the wall over it is black.
 *  `r` is how far out the middle one stands, if they are part of something round. Made in one piece, as no edge of a bay runs through a hole. */
const breach = (b: Bay, rx: number, ry: number, r = Infinity) => (rich: boolean) => (m: Model) => {
  const { w, h, floors, at, half, sill, spring, rib, lean = 0 } = b, cols = rich ? 9 : 3, rows = rich ? 27 : 7, one = h / floors, deep = 15, round = Number.isFinite(r);
  const on = (f: number, u: number, y: number, o: number): V => { const R = round ? r - (lean * y) / h : 0, t = (u * w * (round ? R / r : 1)) / 2; if (!round) return [f * w + t, y, o]; const a = (f * TAU) / SIDES; return [(R + o) * Math.sin(a) + t * Math.cos(a), y, (R + o) * Math.cos(a) - t * Math.sin(a) - r]; };
  const far = (i: number, j: number) => { const x = ((i + 0.5) / cols - 1.5) * w, y = ((j + 0.5) / rows) * h, a = Math.atan2(y - h / 2, x); return { x, y, d: Math.hypot(x / rx, (y - h / 2) / ry) * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7)) }; };
  const gone = (i: number, j: number) => i >= 0 && i < cols * 3 && j >= 0 && j < rows && far(i, j).d < 1;
  const q = (i: number, j: number, o: number): V => { const f = Math.min(2, Math.max(0, Math.floor(i / cols))); return on(f - 1, ((i - f * cols) / cols) * 2 - 1, (j * h) / rows, o); };
  /** At the seam of two faces a corner belongs to the face of its own cell. */
  const c = (i: number, j: number, di: number, dj: number, o: number): V => { const f = Math.floor(i / cols); return on(f - 1, ((i + di - f * cols) / cols) * 2 - 1, ((j + dj) * h) / rows, o); };
  for (let i = 0; i < cols * 3; i++) for (let j = 0; j < rows; j++) {
    if (gone(i, j)) continue;
    const { x, y, d } = far(i, j), over = y > h / 2 ? Math.max(0, 1 - Math.abs(x) / (rx * 1.15)) * 1.5 : 0, black = Math.min(0.86, Math.max(over, 1.55 - d) * 0.85);
    m.at((0.95 + 0.07 * chance(i, j + 31)) * (1 - Math.max(0, black))).quad(c(i, j, 0, 0, 0), c(i, j, 1, 0, 0), c(i, j, 1, 1, 0), c(i, j, 0, 1, 0)).at(0.34); // and the thickness of the wall where it broke
    if (gone(i + 1, j)) m.quad(c(i, j, 1, 0, 0), c(i, j, 1, 0, -3), c(i, j, 1, 1, -3), c(i, j, 1, 1, 0)); if (gone(i - 1, j)) m.quad(c(i, j, 0, 0, -3), c(i, j, 0, 0, 0), c(i, j, 0, 1, 0), c(i, j, 0, 1, -3)); if (gone(i, j + 1)) m.quad(c(i, j, 0, 1, 0), c(i, j, 1, 1, 0), c(i, j, 1, 1, -3), c(i, j, 0, 1, -3)); if (gone(i, j - 1)) m.quad(c(i, j, 0, 0, -3), c(i, j, 1, 0, -3), c(i, j, 1, 0, 0), c(i, j, 0, 0, 0));
  }
  // The rooms behind: a dark wall, and floors that end in the air.
  for (let f = 0; f < (round ? 3 : 1); f++) { const l = f * cols, e = round ? l + cols : cols * 3; m.at(0.1).quad(q(l, 0, -deep), q(e, 0, -deep), q(e, rows, -deep), q(l, rows, -deep)).quad(q(l, rows, -deep), q(e, rows, -deep), q(e, rows, 0), q(l, rows, 0)).quad(q(l, 0, 0), q(e, 0, 0), q(e, 0, -deep), q(l, 0, -deep)); }
  m.at(0.12).quad(c(0, 0, 0, 0, 0), c(0, 0, 0, 0, -deep), c(0, rows, 0, 0, -deep), c(0, rows, 0, 0, 0)).quad(c(cols * 3 - 1, 0, 1, 0, -deep), c(cols * 3 - 1, 0, 1, 0, 0), c(cols * 3 - 1, rows, 1, 0, 0), c(cols * 3 - 1, rows, 1, 0, -deep));
  const n = rich ? 27 : 3; for (let k = 1; k < floors; k++) for (let i = 0; i < n; i++) { const g = Math.min(2, Math.floor((i * 3) / n)), u = (v: number) => ((v * 3) / n - g) * 2 - 1, y = k * one, out = -1 - 8 * chance(i, k + 20), p = (v: number, o: number, dy: number): V => on(g - 1, u(v), y + dy, o); m.at(0.5).quad(p(i, out, -1), p(i + 1, out, -1), p(i + 1, out, 0), p(i, out, 0)).at(0.4).quad(p(i, out, 0), p(i + 1, out, 0), p(i + 1, -deep, 0), p(i, -deep, 0)).at(0.15).quad(p(i, -deep, -1), p(i + 1, -deep, -1), p(i + 1, out, -1), p(i, out, -1)); }
  // What still stands of the ribs, the cornice and the windows.
  const bare = (x: number, y: number) => { const a = Math.atan2(y - h / 2, x); return Math.hypot(x / rx, (y - h / 2) / ry) * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7)) > 1.14; };
  for (const f of [-1, 0, 1]) {
    if (rich) for (const s of [-1, 1]) for (let k = 0; k < floors; k++) if (bare(f * w + (s * w) / 2, (k + 0.5) * one) && bare(f * w + (s * w) / 2, k * one + 1) && bare(f * w + (s * w) / 2, (k + 1) * one - 1)) { const e = s, i = s * (1 - (2 * rib) / w), y0 = k * one, y1 = y0 + one; m.at(0.9); if (s > 0) m.quad(on(f, i, y0, rib), on(f, e, y0, rib), on(f, e, y1, rib), on(f, i, y1, rib)).at(0.7).quad(on(f, i, y0, 0), on(f, i, y0, rib), on(f, i, y1, rib), on(f, i, y1, 0)); else m.quad(on(f, e, y0, rib), on(f, i, y0, rib), on(f, i, y1, rib), on(f, e, y1, rib)).at(0.7).quad(on(f, i, y0, rib), on(f, i, y0, 0), on(f, i, y1, 0), on(f, i, y1, rib)); }
    if (bare(f * w, h - 2)) m.at(0.95).quad(on(f, -1, h - 2.6, rib * 1.4), on(f, 1, h - 2.6, rib * 1.4), on(f, 1, h, rib * 1.4), on(f, -1, h, rib * 1.4)).at(0.55).quad(on(f, -1, h - 2.6, 0), on(f, 1, h - 2.6, 0), on(f, 1, h - 2.6, rib * 1.4), on(f, -1, h - 2.6, rib * 1.4)).at(1).quad(on(f, -1, h, rib * 1.4), on(f, 1, h, rib * 1.4), on(f, 1, h, 0), on(f, -1, h, 0));
    for (let k = 0; k < floors; k++) for (const x of at) { const y = k * one + sill; if (!bare(f * w + x, y + 4)) continue; const u = (v: number) => ((x + v) * 2) / w; m.at(0.14).quad(on(f, u(-half), y, 0.2), on(f, u(half), y, 0.2), on(f, u(half), y + spring + half * 0.5, 0.2), on(f, u(-half), y + spring + half * 0.5, 0.2)); }
  }
};
/** What is left of a length of wall: its top runs up and down, and there are holes where windows were. */
const torn = (rich: boolean) => (m: Model) => {
  const n = rich ? 12 : 6, top = (i: number) => 50 * (0.35 + 0.6 * chance(rich ? i : i * 2 + 1, 51)), T = 2.4; for (let i = 0; i < n; i++) { const a = -12 + (24 * i) / n, b = a + 24 / n, h = top(i), g = i ? top(i - 1) : 0, k = i < n - 1 ? top(i + 1) : 0; m.at(0.7 + 0.2 * chance(i, 52)).quad([a, 0, T], [b, 0, T], [b, h, T], [a, h, T]).at(0.5).quad([b, 0, -T], [a, 0, -T], [a, h, -T], [b, h, -T]).at(0.8).quad([a, h, T], [b, h, T], [b, h, -T], [a, h, -T]); if (h > g) m.at(0.55).quad([a, g, -T], [a, g, T], [a, h, T], [a, h, -T]); if (h > k) m.quad([b, k, T], [b, k, -T], [b, h, -T], [b, h, T]); }
  if (rich) for (let k = 0; k < 2; k++) for (const x of [-5, 5]) { m.at(0.15).plate(move(arch(1.7, 4, 4), x, k * 10 + 2.8), T + 0.1, T + 0.1); }
};
/** Where a wing was cut off: one looks into its rooms, floor over floor, from outside. */
const rooms = (rich: boolean) => (m: Model) => { m.at(0.14); face(m, -12, 0, 12, 50, 0.1); const n = rich ? 6 : 2; for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) { const a = -12 + (i * 24) / n, out = 3 + 9 * chance(i, k + 70); m.at(0.66).box(a, k * 10, 0, a + 24 / n, k * 10 + 1.1, out, 'k'); } if (rich) for (let k = 0; k < 5; k++) { const x = k % 2 ? 4 : -5; m.at(0.5).box(x - 0.6, k * 10 + 1.1, 0, x + 0.6, k * 10 + 10, 3 + 4 * chance(k, 75), 'kb'); } };
const fallen = (rich: boolean) => (m: Model) => { const n = rich ? 74 : 11; if (rich) for (let i = 0; i < n; i++) { const a = chance(i, 61) * TAU, r = Math.sqrt(chance(i, 62)), x = 26 * r * Math.cos(a), z = 20 * r * Math.sin(a), h = 13 * (1 - r) ** 0.8, s = 1.6 + 3.2 * chance(i, 63); m.at(0.55 + 0.4 * chance(i, 64)).beam([x - s, h * 0.5 + 0.4, z], [x + s * 0.9, h * (0.9 + 0.5 * chance(i, 65)) + 0.6, z + s * (chance(i, 66) - 0.5) * 2], s * 0.9, s * 1.2); } const t = rich ? 18 : 10; m.at(0.6).lathe([[28, -0.5], [20, 4], [10, 9], [0, 12.5]], t, [0.6, 0.7, 0.8]); };

const two = (size: Form['size'], draw: (rich: boolean) => (m: Model) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.5, fine: draw(true), plain: draw(false), ...more });
const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => two(size, (rich) => (m) => draw(m, rich), more);
export const towerParts: Forms = {
  'shaft-bay': shaftBay, 'shaft-panes': { ...shaftPanes, keep: 4 }, 'wing-bay': wingBay, 'wing-panes': { ...wingPanes, keep: 3.4 }, 'hall-bay': hallBay, 'hall-panes': { ...hallPanes, keep: 6 },
  'podium-bay': both([wide(SHAFT.podium), 22, 36], podium), 'crown-bay': both([wide(SHAFT.lip), SHAFT.crown, 14], crown), 'tower-roof': two([226, 0.6, 226], roof, { stretch: 1.3 }),
  'tower-balcony': both([18.6, 10, 6.6], balcony), 'great-stairs': both([STAIRS.w + 20, 22, 78], stairs, { stretch: 2.6 }), 'great-porch': both([PORCH.w + 3, PORCH.h, PORCH.deep + 10], porch, { stretch: 2.1 }), 'great-hall': { size: [32, 50, 0.2], stretch: 2.1, fine: hall(14), plain: hall(6) }, 'great-door': both([16, 50, 1.9], leaf, { stretch: 2.1 }), 'great-tympanum': both([32, 16, 0.9], tympanum, { stretch: 2.1 }),
  'high-bay': highBay, 'high-panes': { ...highPanes, keep: 4 }, 'high-bay-left': leftBay, 'high-panes-left': { ...leftPanes, keep: 4 }, 'high-bay-right': rightBay, 'high-panes-right': { ...rightPanes, keep: 4 }, 'rose-bay': two([ROSE_BAY.w, 100, 2.3], roseBay(false)), 'rose-bay-broken': two([ROSE_BAY.w, 100, 2.3], roseBay(true)),
  'gallery-bay': both([12, 30, 5.1], gallery), 'gallery-doors': { size: [12, 30, 0.2], stretch: 1.5, fine: doors, plain: doors },
  'bell-dome': two([122, 88, 122], bell, { stretch: 3 }), 'bell-dome-broken': two([104, 64, 104], shell, { stretch: 3 }), 'bell-drum': two([109, 28, 109], drumWall, { stretch: 3 }),
  'wing-turret': two([56, 181, 56], turret, { stretch: 1.9 }), 'turret-tiles': two([62, 62, 62], turretRoof, { stretch: 1.9 }), 'turret-tip': { size: [4.2, 20, 4.2], stretch: 2, fine: (m) => finial(m, 10), plain: (m) => finial(m, 4) },
  'reed-spire': two([18, 178, 18], spire, { stretch: 2.1 }), 'wing-parapet': both([24, 4.1, 2.2], parapet, { stretch: 2.1 }),
  'shaft-breach': two([3 * SHAFT_BAY.w, SHAFT.ring, 26], breach(SHAFT_BAY, 27, 31, SHAFT.foot)), 'wing-breach': two([3 * WING_BAY.w, WING.tier, 18], breach(WING_BAY, 24, 20)),
  'cut-rooms': two([24, 50, 12], rooms), 'torn-wall': two([24, 48, 5], torn, { stretch: 1.7 }), 'fallen-wall': two([56, 16, 46], fallen, { stretch: 2.5 }),
};
