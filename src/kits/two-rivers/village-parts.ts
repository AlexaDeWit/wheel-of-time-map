// Parts for what a Two Rivers village works with: its bridges, the smithy and the mill. Our own shapes, after how such things
// are built in many countries. What the books say of each is in village.ts.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** A point on a wheel that stands in the plane of x, its middle at height c. */
const spin = (t: number, r: number, c: number, z: number): V => [r * Math.cos(t * TAU), c + r * Math.sin(t * TAU), z];
/** A flat ring in that plane, `wide` along z: its two faces, its rim and its inside. */
function hoop(m: Model, r0: number, r1: number, c: number, z0: number, z1: number, n: number, inside = true) {
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, p = (t: number, r: number, z: number) => spin(t, r, c, z);
    m.quad(p(a, r0, z1), p(a, r1, z1), p(b, r1, z1), p(b, r0, z1)).quad(p(b, r0, z0), p(b, r1, z0), p(a, r1, z0), p(a, r0, z0)).quad(p(a, r1, z1), p(a, r1, z0), p(b, r1, z0), p(b, r1, z1));
    if (inside) m.quad(p(b, r0, z1), p(b, r0, z0), p(a, r0, z0), p(a, r0, z1));
  }
}

/** A timber bridge along x. Its deck humps a little, and its ends come down to the road. y = 0 is the road. */
function planked(m: Model, { long, wide, hump, planks, bents, rail }: { long: number; wide: number; hump: number; planks: number; bents: readonly number[]; rail: number }, rich: boolean) {
  const deck = (x: number) => 0.5 + hump * (1 - ((2 * x) / long) ** 2), half = wide / 2, n = rich ? 7 : 3, X = (i: number, of: number) => -long / 2 + (long * i) / of, beam = wide > 12 ? 1.1 : 0.7;
  if (rich) for (let i = 0; i < planks; i++) { // each a little longer or shorter than the next
    const a = X(i, planks) + 0.03, b = X(i + 1, planks) - 0.03, y = deck((a + b) / 2), out = half + 0.35 * (chance(i, 3) - 0.4);
    m.at(0.92 + 0.2 * chance(i, 4)).box(a, y - 0.35, -out, b, y + 0.06 * chance(i, 5), out, i ? '' : 'l');
  }
  for (let i = 0; i < n; i++) {
    const a = X(i, n), b = X(i + 1, n), ya = deck(a), yb = deck(b);
    if (!rich) m.at(1).beam([a, ya - 0.18, 0], [b, yb - 0.18, 0], 0.36, wide, i === 0 || i === n - 1);
    for (const z of rich ? [-half + 1, ...(wide > 12 ? [-half / 3, half / 3] : []), half - 1] : []) m.at(0.62).beam([a, ya - 0.35 - beam / 2, z], [b, yb - 0.35 - beam / 2, z], beam, beam * 0.8, false);
    for (const s of [-1, 1]) {
      const z = s * (half - 0.35);
      m.at(1.06).beam([a, ya + rail, z], [b, yb + rail, z], 0.34, 0.42, rich);
      if (rich) m.at(0.94).beam([a, ya + rail * 0.52, z], [b, yb + rail * 0.52, z], 0.3, 0.22, false).at(0.8).beam([a, ya + 0.22, z], [b, yb + 0.22, z], 0.45, 0.5, false);
    }
  }
  const posts = rich ? n * 2 : n;
  for (let i = 0; i <= posts; i++) for (const s of [-1, 1]) {
    const x = Math.min(long / 2 - 0.3, Math.max(-long / 2 + 0.3, X(i, posts))), z = s * (half - 0.35), y = deck(x);
    if (!rich) { m.at(0.85).box(x - 0.2, y, z - 0.2, x + 0.2, y + rail, z + 0.2, 'bt'); continue; }
    m.at(0.86).box(x - 0.22, y - 0.5, z - 0.22, x + 0.22, y + rail + 0.1, z + 0.22, 'b');
    if (i % 2) m.at(0.74).beam([x, y + rail * 0.7, z], [x, y - 0.5, z + s * 0.9], 0.24, 0.24, false); // leans on the end of a deck beam
  }
  for (const x of bents) for (const z of wide > 12 ? [-half + 1, -half / 3, half / 3, half - 1] : [-half + 0.9, half - 0.9]) { // piles in the stream, under a cross beam
    m.at(0.55).box(x - 0.5, -5, z - 0.5, x + 0.5, deck(x) - 1.3, z + 0.5, 'bt');
    if (rich && z < half - 1.1) m.at(0.5).box(x - 0.45, deck(x) - 2, z, x + 0.45, deck(x) - 1.2, z + (wide > 12 ? (half * 2) / 3 : wide - 1.8));
  }
}

const SPAN = 15, ARCH_L = 78, ARCH_W = 27, CROWN = 4.8;
/** A broad stone bridge of one low arch along x, with a wall to each side. y = 0 is the road. */
function arched(m: Model, rich: boolean) {
  const K = 0.35, road = (x: number) => 0.2 + (CROWN * Math.max(0, Math.hypot(1, K) - Math.hypot((2 * x) / ARCH_L, K))) / (Math.hypot(1, K) - K), n = rich ? 16 : 4, under = (x: number) => -3 + (CROWN + 1) * Math.sqrt(Math.max(0, 1 - (x / SPAN) ** 2)), half = ARCH_W / 2, top = 2.9;
  const xs = [-ARCH_L / 2, ...(rich ? [-32, -26, -20] : []), ...Array.from({ length: n + 1 }, (_, i) => -SPAN * Math.cos((i / n) * Math.PI)), ...(rich ? [20, 26, 32] : []), ARCH_L / 2];
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], open = Math.abs((a + b) / 2) < SPAN, la = open ? under(a) : -4, lb = open ? under(b) : -4, ya = road(a) + top, yb = road(b) + top;
    for (const s of [-1, 1]) {
      const z = s * half, q = (p: V, r: V, t: V, u: V) => (s > 0 ? m.quad(p, r, t, u) : m.quad(t, r, p, u));
      m.at(0.98); q([a, la, z], [b, lb, z], [b, yb, z], [a, ya, z]);
      m.at(0.9); q([b, road(b), z - s * 1.6], [a, road(a), z - s * 1.6], [a, ya, z - s * 1.6], [b, yb, z - s * 1.6]);
      m.at(1.08); q([a, ya, z], [b, yb, z], [b, yb, z - s * 1.6], [a, ya, z - s * 1.6]);
    }
    m.at(0.86).quad([a, road(a), half - 1.6], [b, road(b), half - 1.6], [b, road(b), -half + 1.6], [a, road(a), -half + 1.6]);
    if (open) m.at(0.55).quad([b, lb, half], [a, la, half], [a, la, -half], [b, lb, -half]);
  }
  for (const s of [-1, 1]) { m.at(0.92); const x = (s * ARCH_L) / 2; for (const z of [-1, 1]) m.box(x - 1.4, -2, z * (half - 0.8) - 1.3, x + 1.4, top + 1.2, z * (half - 0.8) + 1.3, 'b'); }
  if (!rich) return;
  const around = 17;
  for (const s of [-1, 1]) {
    for (let i = 0; i < around; i++) { // the wedges of the arch
      const at = (k: number, r: number): V => { const a = ((i + k) / around) * Math.PI; return [-(SPAN + r) * Math.cos(a), -3 + (CROWN + 1 + r) * Math.sin(a), s * (half + (i === 8 ? 0.42 : 0.26))]; }, key = i === 8 ? 2.8 : 2;
      const q = [at(0.04, 0), at(0.96, 0), at(0.96, key), at(0.04, key)];
      m.at(1.2 + 0.12 * (i % 2)); if (s > 0) m.quad(q[3], q[0], q[1], q[2]); else m.quad(q[2], q[1], q[0], q[3]);
      const r = [at(0.04, key), at(0.96, key)], back = (p: V): V => [p[0], p[1], s * half]; m.at(0.6); if (s > 0) m.quad(r[0], r[1], back(r[1]), back(r[0])); else m.quad(r[1], r[0], back(r[0]), back(r[1]));
    }
    for (let i = 0; i < 26; i++) { const a = -ARCH_L / 2 + (i * ARCH_L) / 26, b = a + ARCH_L / 26, z = s * (half - 0.8); m.at(1 + 0.14 * chance(i, 12)).beam([a + 0.04, road(a) + top + 0.1, z], [b - 0.04, road(b) + top + 0.1, z], 0.6, 2.1, false); } // coping
    for (let i = 0; i < 70; i++) { // courses that catch the light
      const x = (chance(i, 31) - 0.5) * (ARCH_L - 5), y = Math.floor(chance(i, 32) * 9) * 1.3 - 1, w = 1.2 + chance(i, 33), low = Math.abs(x) + w < SPAN + 3 ? -3 + (CROWN + 3.5) * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - w) / (SPAN + 3)) ** 2)) : -1, z = s * half;
      if (y < low || y + 1.2 > road(Math.abs(x) + w) + top - 0.3) continue;
      m.at(1.02 + 0.2 * chance(i, 34)); const o = z + s * 0.14; if (s > 0) m.quad([x - w, y, o], [x + w, y, o], [x + w, y + 1.15, o], [x - w, y + 1.15, o]); else m.quad([x + w, y, o], [x - w, y, o], [x - w, y + 1.15, o], [x + w, y + 1.15, o]);
    }
  }
}

const sack = (m: Model, x: number, y: number, z: number, k: number, lying: boolean) => {
  if (!lying) { m.at(0.95).lathe([[0.7 * k, y], [0.95 * k, y + 0.5], [0.85 * k, y + 1.7], [0.25, y + 2.3], [0.4, y + 2.6], [0, y + 2.5]], 8, [0.75, 0.98, 1.05, 0.8, 1.05], x, z); return; }
  for (const [d, s, t] of [[0, 1, 1], [0.35, 0.72, 1.1]] as const) m.at(0.95 * t).beam([x - 1.35 * k * s, y + 0.45 + d, z], [x + 1.35 * k * s, y + 0.5 + d, z], 0.75, 1.5 * k * s);
};

/** Half a loaf of earth, `nu` by `nv`, its edge a little under the ground. */
function mound(m: Model, nu: number, nv: number, rough: number) {
  const at = (i: number, j: number): V => { const u = (i / nu) * 2 - 1, v = (j / nv) * 2 - 1, edge = i === 0 || i === nu || j === 0 || j === nv; return [1.5 * u * Math.sqrt(1 - v * v * 0.3), edge ? -0.4 : Math.sqrt(Math.max(0, (1 - u * u) * (1 - v ** 4))) + rough * (chance(i, j + 70) - 0.5), 3.5 * v]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.at(0.92 + 0.16 * chance(i, j + 80)).quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
}

export const villageParts: Forms = {
  'wagon-deck': { size: [54, 8.5, 22], stretch: [1.35, 1.2, 1.25], fine: (m) => planked(m, { long: 54, wide: 21.4, hump: 4.2, planks: 62, bents: [-8.5, 8.5], rail: 3.5 }, true), plain: (m) => planked(m, { long: 54, wide: 21.4, hump: 4.2, planks: 0, bents: [-8.5, 8.5], rail: 3.5 }, false) },
  'foot-deck': { size: [34, 7, 6.6], stretch: [1.35, 1.2, 1.3], fine: (m) => planked(m, { long: 34, wide: 6, hump: 2.9, planks: 46, bents: [-5, 5], rail: 3.2 }, true), plain: (m) => planked(m, { long: 34, wide: 6, hump: 2.9, planks: 0, bents: [-5, 5], rail: 3.2 }, false) },
  'green-arch': { size: [80, 9.5, 27], stretch: [1.25, 1.2, 1.25], fine: (m) => arched(m, true), plain: (m) => arched(m, false) },

  /** A mill wheel that the stream pushes from below. It stands in the plane of x, its axle along z towards the mill at -z. */
  'mill-wheel': {
    size: [18, 18, 8.4], stretch: [1.3, 1.3, 1.2],
    fine: (m) => {
      for (const z of [-2, 1.6]) { m.at(0.95); hoop(m, 7, 7.9, 9, z, z + 0.4, 24); }
      for (let i = 0; i < 24; i++) { // floats, each on its two rims
        const t = i / 24, c = Math.cos(t * TAU), s = Math.sin(t * TAU), p = (r: number, o: number, z: number): V => [r * c - o * s, 9 + r * s + o * c, z];
        m.at(0.88 + 0.22 * chance(i, 6));
        m.quad(p(6.6, 0.11, 2.2), p(9, 0.11, 2.2), p(9, 0.11, -2.2), p(6.6, 0.11, -2.2)).quad(p(9, -0.11, 2.2), p(6.6, -0.11, 2.2), p(6.6, -0.11, -2.2), p(9, -0.11, -2.2)).quad(p(9, 0.11, 2.2), p(9, -0.11, 2.2), p(9, -0.11, -2.2), p(9, 0.11, -2.2));
        m.quad(p(6.6, -0.11, 2.2), p(9, -0.11, 2.2), p(9, 0.11, 2.2), p(6.6, 0.11, 2.2)).quad(p(6.6, 0.11, -2.2), p(9, 0.11, -2.2), p(9, -0.11, -2.2), p(6.6, -0.11, -2.2));
      }
      for (let i = 0; i < 8; i++) for (const z of [-1.8, 1.8]) m.at(0.82).beam(spin(i / 8, 0.9, 9, z), spin(i / 8, 7.4, 9, z), 0.5, 0.34, false);
      m.at(0.7).beam([0, 9, -5.4], [0, 9, 3], 1.5, 1.5).at(0.45); hoop(m, 0.3, 1.2, 9, -2.3, -1.4, 10, false); hoop(m, 0.3, 1.2, 9, 1.4, 2.3, 10, false);
    },
    plain: (m) => {
      m.at(0.92); hoop(m, 6.8, 8.4, 9, -2, 2, 8);
      for (let i = 0; i < 2; i++) m.at(0.82).beam(spin(i / 4, -7.4, 9, 0), spin(i / 4, 7.4, 9, 0), 0.6, 3.4, false);
      for (let i = 0; i < 9; i++) { const t = i / 9; m.at(0.95).quad(spin(t, 6.8, 9, 2.1), spin(t, 9, 9, 2.1), spin(t, 9, 9, -2.1), spin(t, 6.8, 9, -2.1)).quad(spin(t, 9, 9, -2.1), spin(t, 9, 9, 2.1), spin(t, 6.8, 9, 2.1), spin(t, 6.8, 9, -2.1)); }
      m.at(0.7).beam([0, 9, -5.4], [0, 9, 3], 1.5, 1.5, false);
    },
  },
  /** A gate that lets water into a race, half drawn up. It stands across x. */
  sluice: {
    size: [11, 9, 1.8], stretch: [1.3, 1.2, 1.2],
    fine: (m) => {
      for (const s of [-1, 1]) m.at(0.72).box(s * 4.9 - 0.5, -2, -0.6, s * 4.9 + 0.5, 8.2, 0.6, 'b').at(0.66).beam([s * 4.9, 4, 0.5], [s * 4.9, 0, 0.9], 0.4, 0.4, false);
      m.at(0.85).box(-5.5, 7.6, -0.5, 5.5, 8.3, 0.5); for (let i = 0; i < 6; i++) m.at(0.86 + 0.16 * chance(i, 9)).box(-4.4, 1.4 + i * 0.55, -0.16, 4.4, 1.9 + i * 0.55, 0.16);
      for (const x of [-1.5, 1.5]) { m.at(0.75).box(x - 0.22, 1.4, 0.1, x + 0.22, 9, 0.4); for (let i = 0; i < 5; i++) m.at(0.4).box(x - 0.1, 6 + i * 0.6, 0.4, x + 0.1, 6.2 + i * 0.6, 0.47); }
      m.at(0.6).beam([-3.2, 8.5, 0.35], [3.2, 8.5, 0.35], 0.4, 0.4);
    },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.72).box(s * 4.9 - 0.5, -2, -0.6, s * 4.9 + 0.5, 8.2, 0.6, 'b'); m.at(0.85).box(-5.5, 7.6, -0.5, 5.5, 8.4, 0.5).at(0.9).box(-4.4, 1.4, -0.16, 4.4, 4.7, 0.16); for (const x of [-1.5, 1.5]) m.at(0.75).box(x - 0.22, 1.4, 0.1, x + 0.22, 9, 0.4, 'kb'); },
  },
  /** A worn millstone that leans against a wall, with the furrows that did the grinding. */
  millstone: {
    size: [4.4, 4.4, 1.6], stretch: 1.3,
    fine: (m) => {
      const n = 20, lean = (p: V): V => [p[0], p[1], p[2] + 0.75 * (1 - p[1] / 4.4)], q = (t: number, r: number, z: number) => lean(spin(t, r, 2.2, z));
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.at(1).quad(q(a, 0.5, 0.75), q(a, 2.2, 0.75), q(b, 2.2, 0.75), q(b, 0.5, 0.75)).at(0.85).quad(q(a, 2.2, 0.75), q(a, 2.2, 0), q(b, 2.2, 0), q(b, 2.2, 0.75)).at(0.35).quad(q(b, 0.5, 0.75), q(b, 0.5, 0.4), q(a, 0.5, 0.4), q(a, 0.5, 0.75)).tri(lean([0, 2.2, 0.4]), q(a, 0.5, 0.4), q(b, 0.5, 0.4)); if (i % 2) m.at(0.62).quad(q(a, 0.7, 0.78), q(a + 0.05, 2.1, 0.78), q(a + 0.065, 2.1, 0.78), q(a + 0.02, 0.7, 0.78)); }
    },
    plain: (m) => { const q = (t: number, z: number): V => { const p = spin(t, 2.2, 2.2, z); return [p[0], p[1], p[2] + 0.75 * (1 - p[1] / 4.4)]; }; for (let i = 0; i < 10; i++) m.at(0.92).tri([0, 2.2, 1.12], q(i / 10, 0.75), q((i + 1) / 10, 0.75)).at(0.85).quad(q(i / 10, 0.75), q(i / 10, 0), q((i + 1) / 10, 0), q((i + 1) / 10, 0.75)); },
  },
  /** Grain in sacks, some standing and some thrown down. */
  sacks: {
    size: [7.4, 2.7, 4], stretch: 1.3,
    fine: (m) => { sack(m, -2.6, 0, -0.9, 1, false); sack(m, -0.5, 0, -1, 0.95, false); sack(m, 1.5, 0, -0.8, 1, false); sack(m, -1.4, 0, 1, 0.95, true); sack(m, 1.9, 0, 1.1, 1, true); },
    plain: (m) => { for (const x of [-2.6, -0.5, 1.5]) m.at(0.95).lathe([[0.8, 0], [0.9, 1.5], [0, 2.5]], 5, [0.95, 0.95], x, -0.9); for (const x of [-1.4, 1.9]) m.at(1).beam([x - 1.3, 0.5, 1], [x + 1.3, 0.5, 1], 1, 1.4); },
  },
  /** A little boarded room that hangs out under a gable, with the chain that lifts sacks to it. y = 0 is its floor. */
  lucam: {
    size: [7.6, 11, 6.6], stretch: 1.25,
    fine: (m) => {
      for (let i = 0; i < 8; i++) { const y = i * 0.95; m.at(0.9 + 0.16 * chance(i, 7)); for (const s of [-1, 1]) m.box(s > 0 ? 2.8 : -3.1, y, 0, s > 0 ? 3.1 : -2.8, y + 0.9, 5.6, 'k'); if (i > 5) m.box(-2.8, y, 5.3, 2.8, y + 0.9, 5.6); }
      m.at(0.5).box(-3.1, -0.3, 0, 3.1, 0, 3, 'k').at(0.25).quad([-2.8, 0, 1], [2.8, 0, 1], [2.8, 5.7, 1], [-2.8, 5.7, 1]); // the dark of the loft behind
      for (const s of [-1, 1]) { m.at(0.7).beam([s * 2.9, -4, 0.1], [s * 2.9, -0.2, 4.6], 0.5, 0.4, false).box(s * 2.95 - 0.25, -0.3, 5.2, s * 2.95 + 0.25, 7.6, 5.75, 'b'); }
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { // boards on its roof
        const x0 = s * (3.8 - k * 0.95), x1 = s * (3.8 - (k + 1) * 0.95), y0 = 7.3 + k * 0.92, y1 = y0 + 0.92, o = 0.16; m.at(0.8 + 0.07 * k);
        const q: V[] = [[x0, y0 + o, 6.4], [x0, y0 + o, 0], [x1, y1, 0], [x1, y1, 6.4]], f: V[] = [[x0, y0 - 0.1, 6.4], [x0, y0 - 0.1, 0], [x1, y1 - 0.25, 0], [x1, y1 - 0.25, 6.4]];
        if (s > 0) m.quad(q[0], q[1], q[2], q[3]).at(0.5).quad(f[3], f[2], f[1], f[0]); else m.quad(q[2], q[1], q[0], q[3]).at(0.5).quad(f[0], f[1], f[2], f[3]);
      }
      m.at(0.88).tri([-2.9, 7.6, 5.5], [2.9, 7.6, 5.5], [0, 10.5, 5.5]).at(0.6).beam([0, 7, 0.5], [0, 7, 5], 0.7, 0.6).at(0.35).beam([0, 6.7, 4.2], [0, -3.4, 4.2], 0.14, 0.14, false).at(0.4).lathe([[0, -4], [0.24, -3.9], [0.24, -3.5], [0, -3.3]], 6, undefined, 0, 4.2);
    },
    plain: (m) => {
      for (const s of [-1, 1]) m.at(0.97).box(s > 0 ? 2.8 : -3.1, 0, 0, s > 0 ? 3.1 : -2.8, 7.6, 5.6, 'k').at(0.7).beam([s * 2.9, -4, 0.1], [s * 2.9, -0.2, 4.6], 0.5, 0.4, false);
      m.at(0.95).box(-2.8, 5.7, 5.3, 2.8, 7.6, 5.6).at(0.5).box(-3.1, -0.3, 0, 3.1, 0, 3, 'k').at(0.25).quad([-2.8, 0, 1], [2.8, 0, 1], [2.8, 5.7, 1], [-2.8, 5.7, 1]).at(0.9).quad([3.8, 7.4, 6.4], [3.8, 7.4, 0], [0, 11, 0], [0, 11, 6.4]).quad([0, 11, 6.4], [0, 11, 0], [-3.8, 7.4, 0], [-3.8, 7.4, 6.4]).at(0.5).quad([0, 10.8, 6.4], [0, 10.8, 0], [3.8, 7.2, 0], [3.8, 7.2, 6.4]).quad([-3.8, 7.2, 6.4], [-3.8, 7.2, 0], [0, 10.8, 0], [0, 10.8, 6.4]).at(0.88).tri([-2.9, 7.6, 5.5], [2.9, 7.6, 5.5], [0, 10.5, 5.5]).at(0.35).beam([0, 10.6, 4.2], [0, -3.8, 4.2], 0.2, 0.2, false);
    },
  },

  /** A raised hearth of stone for a smith, with a hood that gathers the smoke. */
  'forge-hearth': {
    size: [8.4, 10, 5.6], stretch: 1.25,
    fine: (m) => {
      const ring = (x0: number, x1: number, z: number, y0: number, y1: number, j: number) => { const n = 5 - (j % 2); for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; m.at(0.88 + 0.2 * chance(i, j + 50)).slab(x0 + i * w + 0.05, y0 + 0.05, z, x0 + (i + 1) * w - 0.05, y1 - 0.05, z + 0.12 + 0.1 * chance(i, j)); } };
      m.at(0.7).box(-4, -0.5, 0, 4, 2.9, 5.2, 'bkt'); for (let j = 0; j < 4; j++) ring(-4, 4, 5.2, j * 0.72, (j + 1) * 0.72, j);
      m.at(1.05).box(-4.2, 2.9, 0, 4.2, 3.2, 1, 'k').box(-4.2, 2.9, 4.4, 4.2, 3.2, 5.55).box(-4.2, 2.9, 1, -2, 3.2, 4.4).box(2, 2.9, 1, 4.2, 3.2, 4.4).at(0.2).quad([-2, 2.75, 4.4], [2, 2.75, 4.4], [2, 2.75, 1], [-2, 2.75, 1]);
      for (const s of [-1, 1]) m.at(0.85).box(s * 3.5 - 0.5, 3.2, 0, s * 3.5 + 0.5, 6, 2.2, 'bk');
      for (let j = 0; j < 5; j++) { const t = j / 5, u = (j + 1) / 5, w = 4 - 2.1 * t, d = 4.6 - 2.2 * t; m.at(0.92 + 0.06 * (j % 2)).box(-w, 6 + t * 4, 0, w, 6 + u * 4 - 0.06, d, j ? 'kb' : 'k').at(0.65).box(-w + 0.1, 6 + u * 4 - 0.06, 0, w - 0.1, 6 + u * 4, d - 0.1, 'kbt'); }
    },
    plain: (m) => m.at(0.86).box(-4, -0.5, 0, 4, 3.1, 5.3, 'bk').at(0.85).box(-4, 3.1, 0, 4, 6, 2.2, 'bk').at(0.92).box(-3.8, 6, 0, 3.8, 8, 4.2, 'k').box(-2.6, 8, 0, 2.6, 10, 3, 'kb'),
  },
  embers: { size: [3.6, 0.9, 2.8], stretch: 1.5, fine: (m) => { m.at(0.8).lathe([[1.6, 0], [1, 0.45], [0, 0.7]], 9); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.5 * Math.sqrt(chance(i, 2)), x = r * Math.cos(a), z = r * 0.8 * Math.sin(a), k = 0.25 + 0.2 * chance(i, 3); m.at(0.7 + 0.6 * chance(i, 4)).beam([x - k, 0.35, z], [x + k, 0.5 + 0.3 * chance(i, 5), z + k * 0.5], k, k); } }, plain: (m) => m.at(0.95).lathe([[1.7, 0], [1, 0.6], [0, 0.85]], 7) },
  /** Great leather bellows on a frame, their nose towards +z, with the pole that works them. */
  bellows: {
    size: [4.2, 7.6, 9.6], stretch: 1.25,
    fine: (m) => {
      const n = 9, lung = (t: number, k: number): V[] => Array.from({ length: n }, (_, i) => { const z = -4.3 + (6.3 * i) / (n - 1), w = (1 - ((z + 4.3) / 6.9) ** 2) * 1.9 + 0.12; return [t * w * k, 0, z]; });
      for (let f = 0; f < 4; f++) for (const s of [-1, 1]) { // folds
        const a = lung(s, 1), b = lung(s, 0.84), y = (i: number, g: number) => 2.9 + (g / 4) * (0.5 + 2 * (1 - i / (n - 1)));
        for (let i = 0; i < n - 1; i++) { const P = (q: V[], j: number, g: number): V => [q[j][0], y(j, g), q[j][2]], w = (A: V, B: V, C: V, D: V) => (s > 0 ? m.quad(A, B, C, D) : m.quad(C, B, A, D)); m.at(0.72); w(P(a, i + 1, f), P(a, i, f), P(b, i, f + 0.5), P(b, i + 1, f + 0.5)); m.at(1.1); w(P(b, i + 1, f + 0.5), P(b, i, f + 0.5), P(a, i, f + 1), P(a, i + 1, f + 1)); }
      }
      const edge = lung(1, 1.05), other = lung(-1, 1.05);
      for (const [g, o] of [[0, -0.2], [4, 0.2]] as const) for (let i = 0; i < n - 1; i++) { const y = (j: number) => 2.9 + (g / 4) * (0.5 + 2 * (1 - j / (n - 1))) + o; m.at(o > 0 ? 1.25 : 0.55); const q: V[] = [[other[i + 1][0], y(i + 1), other[i + 1][2]], [edge[i + 1][0], y(i + 1), edge[i + 1][2]], [edge[i][0], y(i), edge[i][2]], [other[i][0], y(i), other[i][2]]]; if (o > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
      m.at(0.8).box(-1.9, 2.7, -4.45, 1.9, 5.6, -4.3).at(0.45).beam([0, 3, 1.9], [0, 3, 4.8], 0.45, 0.45);
      for (const s of [-1, 1]) { m.at(0.95).box(s * 2 - 0.18, 0, -2.2, s * 2 + 0.18, 7, -1.8, 'b').box(s * 1.3 - 0.18, 0, 0.9, s * 1.3 + 0.18, 2.8, 1.3, 'bt'); }
      m.at(1).box(-2.1, 6.8, -2.2, 2.1, 7.2, -1.8).beam([0, 7.3, -4.4], [0, 7.4, 3.6], 0.3, 0.3).at(0.5).beam([0, 7.3, -4.2], [0, 5.6, -4.2], 0.1, 0.1, false).beam([0, 7.3, 3.4], [0, 4.4, 3.5], 0.1, 0.1, false);
    },
    plain: (m) => { m.at(0.95).box(-1.9, 2.7, -4.4, 1.9, 5.3, -1.6, 'b').box(-1.3, 2.7, -1.6, 1.3, 4.2, 1.9, 'kb').at(0.95).box(-1.5, 0, 0.9, 1.5, 2.7, 1.2, 'btkf').at(0.45).beam([0, 3, 1.2], [0, 3, 4.8], 0.45, 0.45); for (const s of [-1, 1]) m.at(0.95).box(s * 2 - 0.18, 0, -2.2, s * 2 + 0.18, 7.2, -1.8, 'b'); m.at(1).beam([0, 7.3, -4.4], [0, 7.4, 3.6], 0.3, 0.3, false).beam([-2, 7, -2], [2, 7, -2], 0.4, 0.4, false).at(0.5).beam([0, 7.3, 3.4], [0, 4.4, 3.5], 0.12, 0.12, false); },
  },
  /** An anvil, to stand on a stump. */
  anvil: {
    size: [3.4, 1.3, 1.1], stretch: 1.25,
    fine: (m) => { m.at(0.8).box(-0.9, 0, -0.5, 0.9, 0.3, 0.5, 'b').box(-0.5, 0.3, -0.3, 0.5, 0.7, 0.3, 'bt').at(1).box(-1.2, 0.7, -0.42, 0.9, 1.25, 0.42).at(1.35).quad([-1.2, 1.26, 0.42], [0.9, 1.26, 0.42], [0.9, 1.26, -0.42], [-1.2, 1.26, -0.42]); const n = 8, p = (i: number): V => [0.9, 0.98 + 0.27 * Math.sin((i / n) * TAU), 0.34 * Math.cos((i / n) * TAU)]; for (let i = 0; i < n; i++) m.at(0.9 + 0.3 * Math.max(0, Math.sin(((i + 0.5) / n) * TAU))).tri(p(i + 1), p(i), [2, 1.15, 0]); },
    plain: (m) => m.at(0.8).box(-0.7, 0, -0.45, 0.7, 0.7, 0.45, 'bt').at(1.1).box(-1.2, 0.7, -0.42, 0.95, 1.26, 0.42).tri([0.95, 0.75, 0.35], [0.95, 0.75, -0.35], [2, 1.15, 0]).tri([0.95, 1.25, -0.35], [0.95, 1.25, 0.35], [2, 1.15, 0]).tri([0.95, 0.75, -0.35], [0.95, 1.25, -0.35], [2, 1.15, 0]).tri([0.95, 1.25, 0.35], [0.95, 0.75, 0.35], [2, 1.15, 0]),
  },
  stump: { size: [2.3, 2, 2.3], stretch: 1.5, fine: (m) => { m.lathe([[1.15, -0.3], [1.02, 0.5], [1, 2], [0, 2]], 14, [0.72, 0.8, 1.2]); for (const y of [0.5, 1.5]) m.at(0.4).lathe([[1.03, y], [1.08, y], [1.08, y + 0.14], [1.02, y + 0.14]], 14); }, plain: (m) => m.lathe([[1.1, -0.3], [1, 2], [0, 2]], 7, [0.78, 1.2]) },
  /** Hammers, tongs and chisels in a rack on the wall. */
  'smith-tools': {
    size: [7, 4, 0.55], stretch: 1.3,
    fine: (m) => {
      m.at(1).slab(-3.5, 2.9, 0, 3.5, 3.2, 0.35).slab(-3.5, 1.2, 0, 3.5, 1.45, 0.3);
      for (let i = 0; i < 9; i++) { const x = -3.1 + i * 0.775, kind = i % 3; if (kind === 0) m.at(1.15).slab(x - 0.07, 0.4, 0.35, x + 0.07, 3.4, 0.46).at(0.45).slab(x - 0.34, 3.3, 0.28, x + 0.34, 3.75, 0.55); else if (kind === 1) for (const s of [-1, 1]) m.at(0.45).beam([x + s * 0.2, 0.2, 0.42], [x - s * 0.05, 2.7, 0.42], 0.08, 0.08).beam([x - s * 0.05, 2.7, 0.42], [x + s * 0.14, 3.5, 0.42], 0.1, 0.1); else m.at(0.5).slab(x - 0.1, 0.9, 0.3, x + 0.1, 3.3, 0.42); }
    },
    plain: (m) => { m.at(1).slab(-3.5, 2.9, 0, 3.5, 3.2, 0.35).slab(-3.5, 1.2, 0, 3.5, 1.45, 0.3); for (let i = 0; i < 5; i++) { const x = -3.1 + i * 1.55; m.at(0.6).quad([x - 0.2, 0.4, 0.45], [x + 0.2, 0.4, 0.45], [x + 0.2, 3.7, 0.45], [x - 0.2, 3.7, 0.45]); } },
  },
  /** Bars of iron that lean on a wall. */
  'iron-bars': { size: [5, 9, 2], stretch: 1.35, fine: (m) => { for (let i = 0; i < 11; i++) { const x = -2.2 + i * 0.44, h = 6 + 2.9 * chance(i, 8); m.at(0.8 + 0.4 * chance(i, 9)).beam([x, 0, 1.9 - 0.3 * chance(i, 3)], [x + 0.5 * (chance(i, 4) - 0.5), h, 0.12], 0.14, i % 3 ? 0.14 : 0.34); } }, plain: (m) => { for (let i = 0; i < 6; i++) m.at(1).beam([-2.1 + i * 0.84, 0, 1.75], [-2.1 + i * 0.84, 6.4 + 2.4 * chance(i, 8), 0.12], 0.2, 0.2, false); } },
  /** A round stone to sharpen on, in a frame with a crank. */
  grindstone: {
    size: [3.4, 4, 2.6], stretch: 1.25,
    fine: (m) => { m.at(1.05); hoop(m, 0, 1.45, 2.5, -0.25, 0.25, 18, false); for (const s of [-1, 1]) { for (const x of [-1.5, 1.5]) m.at(0.62).beam([x, 0, s * 0.75], [x * 0.35, 2.6, s * 0.5], 0.24, 0.24); m.beam([-1.3, 2.5, s * 0.5], [1.3, 2.5, s * 0.5], 0.26, 0.2); } m.at(0.45).beam([0, 2.5, -0.9], [0, 2.5, 1.1], 0.14).beam([0, 2.5, 1.05], [0.5, 1.8, 1.05], 0.13).beam([0.5, 1.8, 1], [0.5, 1.8, 1.45], 0.16); },
    plain: (m) => { m.at(0.45).beam([0, 2.5, 0.2], [0, 2.5, 1.1], 0.14, 0.14, false).beam([0.2, 2.1, 1.05], [0.5, 1.8, 1.4], 0.16, 0.16, false).at(1); hoop(m, 0, 1.45, 2.5, -0.25, 0.25, 7, false); for (const s of [-1, 1]) for (const x of [-1.5, 1.5]) m.at(0.62).beam([x, 0, s * 0.75], [x * 0.35, 2.6, s * 0.5], 0.24, 0.24, false); },
  },
  /** An upright of a timber front, with a brace to each side under the beam it carries. */
  'post-braced': {
    size: [6, 10, 0.9], stretch: [1.3, 1.5, 1.4],
    fine: (m) => { m.at(0.94).box(-0.42, 0.5, -0.42, 0.42, 10, 0.42, 'bt').at(0.8).box(-0.6, -0.6, -0.45, 0.6, 0.5, 0.45, 'b'); for (const s of [-1, 1]) { const q: V[] = [[s * 0.35, 6.6, 0], [s * 1, 8.2, 0], [s * 2.9, 9.8, 0]]; for (let i = 1; i < 3; i++) m.at(0.86).beam(q[i - 1], q[i], 0.6, 0.45, false); } for (const y of [6.9, 9.3]) m.at(0.55).box(-0.08, y, 0.42, 0.08, y + 0.16, 0.5, 'k'); },
    plain: (m) => { m.at(0.92).box(-0.45, -0.6, -0.42, 0.45, 10, 0.42, 'bt'); for (const s of [-1, 1]) m.at(0.86).beam([s * 0.35, 6.8, 0], [s * 2.8, 9.8, 0], 0.55, 0.45, false); },
  },
  /** A wheel off a cart, leaning on a wall. */
  'cart-wheel': {
    size: [4.8, 4.8, 1.5], stretch: 1.3,
    fine: (m) => { const lean = (p: V): V => [p[0], p[1], p[2] + 1 * (1 - p[1] / 4.8)], q = (t: number, r: number, z: number) => lean(spin(t, r, 2.4, z)), n = 18; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.at(0.85).quad(q(a, 1.95, 0.4), q(a, 2.4, 0.4), q(b, 2.4, 0.4), q(b, 1.95, 0.4)).at(0.45).quad(q(a, 2.4, 0.4), q(a, 2.4, 0.05), q(b, 2.4, 0.05), q(b, 2.4, 0.4)).at(0.7).quad(q(b, 1.95, 0.4), q(b, 1.95, 0.05), q(a, 1.95, 0.05), q(a, 1.95, 0.4)); } for (let i = 0; i < 10; i++) m.at(0.9).beam(q(i / 10, 0.25, 0.22), q(i / 10, 2, 0.22), 0.2, 0.2, false); m.at(0.7).beam(lean([0, 2.4, 0]), lean([0, 2.4, 0.6]), 0.7, 0.7); },
    plain: (m) => { const q = (t: number, r: number): V => { const p = spin(t, r, 2.4, 0.3); return [p[0], p[1], p[2] + 1 - p[1] / 4.8]; }; for (let i = 0; i < 9; i++) m.at(0.78).quad(q(i / 9, 1.85), q(i / 9, 2.45), q((i + 1) / 9, 2.45), q((i + 1) / 9, 1.85)); for (let i = 0; i < 4; i++) m.at(0.85).beam(q(i / 8, -2), q(i / 8, 2), 0.25, 0.25, false); },
  },
  /** One slope of roof against a wall at z = 0, thick and cut round at its edge. y = 0 is its lower edge. */
  'lean-roof': {
    size: [12, 4, 9], stretch: [1.5, 1.4, 1.4],
    fine: (m) => { const N = 6, K = 4, on = (x: number, t: number, o: number): V => [x, 4 * (1 - t) * 0.86 + o, 9 * t]; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = -6 + i * 2, b = a + 2, t0 = k / K, t1 = (k + 1) / K, w = (j: number) => (j === 0 || j === N ? 0 : 0.03 * (chance(j, k + 20) - 0.5)); m.at(0.94 + 0.03 * k + 0.05 * (chance(i, k) - 0.5)).quad(on(a, t1 + (k < 3 ? w(i) : 0), 0.56), on(b, t1 + (k < 3 ? w(i + 1) : 0), 0.56), on(b, t0, 0.36), on(a, t0, 0.36)).at(0.65).quad(on(a, t1, 0.3), on(b, t1, 0.3), on(b, t1, 0.56), on(a, t1, 0.56)); } m.at(0.55).quad(on(-6, 1, -0.1), on(6, 1, -0.1), on(6, 1, 0.5), on(-6, 1, 0.5)).quad(on(-6, 0, -0.2), on(6, 0, -0.2), on(6, 1, -0.1), on(-6, 1, -0.1)); for (const s of [-1, 1]) { const q = [on(s * 6, 1, -0.1), on(s * 6, 0, -0.2), on(s * 6, 0, 0.4), on(s * 6, 1, 0.5)]; m.at(0.72); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } },
    plain: (m) => { const on = (x: number, t: number, o: number): V => [x, 4 * (1 - t) * 0.86 + o, 9 * t]; m.at(0.96).quad(on(-6, 1, 0.5), on(6, 1, 0.5), on(6, 0, 0.4), on(-6, 0, 0.4)).at(0.55).quad(on(-6, 1, -0.1), on(6, 1, -0.1), on(6, 1, 0.5), on(-6, 1, 0.5)).quad(on(-6, 0, -0.2), on(6, 0, -0.2), on(6, 1, -0.1), on(-6, 1, -0.1)); for (const s of [-1, 1]) { const q = [on(s * 6, 1, -0.1), on(s * 6, 0, -0.2), on(s * 6, 0, 0.4), on(s * 6, 1, 0.5)]; m.at(0.72); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } },
  },
  /** A farm cart on two wheels, its shafts on the ground towards +x. */
  cart: {
    size: [17, 5.4, 6.6], stretch: 1.2,
    fine: (m) => {
      const tip = (x: number, y: number, z: number): V => [x, y - x * 0.13, z]; // it rests on its shafts
      for (let i = 0; i < 7; i++) m.at(0.9 + 0.2 * chance(i, 5)).beam(tip(-6.5, 2.9, -1.95 + i * 0.65), tip(3, 2.9, -1.95 + i * 0.65), 0.2, 0.6);
      for (const s of [-1, 1]) {
        for (const y of [3.4, 4.3]) m.at(0.95).beam(tip(-6.5, y, s * 2.2), tip(3, y, s * 2.2), 0.55, 0.16); for (const x of [-6.2, -3.2, 0, 2.8]) m.at(0.72).beam(tip(x, 2.6, s * 2.32), tip(x, 4.7, s * 2.32), 0.3, 0.16);
        m.at(0.8).beam(tip(-5, 2.6, s * 1.5), tip(3, 2.6, s * 1.45), 0.4, 0.34).beam(tip(2.8, 2.63, s * 1.45), [9, 0.2, s * 1.3], 0.4, 0.34);
        const w = s * 2.75; for (let i = 0; i < 14; i++) { const a = i / 14, b = (i + 1) / 14, p = (t: number, r: number, z: number): V => { const q = spin(t, r, 2.3, z); return [q[0] - 1.5, q[1], q[2]]; }; for (const z of [w - 0.14, w + 0.14]) { const f = z > w; m.at(0.78); if (f) m.quad(p(a, 1.9, z), p(a, 2.3, z), p(b, 2.3, z), p(b, 1.9, z)); else m.quad(p(b, 2.3, z), p(a, 2.3, z), p(a, 1.9, z), p(b, 1.9, z)); } m.at(0.45).quad(p(a, 2.3, w + 0.14), p(a, 2.3, w - 0.14), p(b, 2.3, w - 0.14), p(b, 2.3, w + 0.14)).at(0.7).quad(p(b, 1.9, w + 0.14), p(b, 1.9, w - 0.14), p(a, 1.9, w - 0.14), p(a, 1.9, w + 0.14)); if (i < 10) m.at(0.85).beam(p(i / 10, 0.2, w), p(i / 10, 2, w), 0.18, 0.18, false); }
      }
      m.at(0.9).beam(tip(-6.45, 3.9, -2.1), tip(-6.45, 3.9, 2.1), 1.5, 0.16).at(0.6).beam([-1.5, 2.3, -3.2], [-1.5, 2.3, 3.2], 0.5, 0.5).box(-1.75, 2.5, -1.9, -1.25, 2.95, 1.9, 'tb');
    },
    plain: (m) => { const tip = (x: number, y: number, z: number): V => [x, y - x * 0.13, z]; m.at(1).beam(tip(-6.5, 2.9, 0), tip(3, 2.9, 0), 0.2, 4.4); for (const s of [-1, 1]) { m.at(0.92).beam(tip(-6.5, 3.9, s * 2.2), tip(3, 3.9, s * 2.2), 1.5, 0.16, false).at(0.8).beam(tip(3, 2.6, s * 1.45), [9, 0.2, s * 1.3], 0.4, 0.34, false); for (let i = 0; i < 7; i++) { const p = (t: number): V => { const q = spin(t, 2.3, 2.3, s * 2.8); return [q[0] - 1.5, q[1], q[2]]; }, a = p(i / 7), b = p((i + 1) / 7), c: V = [-1.5, 2.3, s * 2.8]; m.at(0.72).tri(c, a, b).tri(c, b, a); } } m.at(0.9).beam(tip(-6.45, 3.9, -2.1), tip(-6.45, 3.9, 2.1), 1.5, 0.16); },
  },
  /** A grave, its length along z: a low mound, higher in the middle. */
  grave: {
    size: [3, 1, 7], stretch: [1.4, 5, 1.6],
    fine: (m) => mound(m, 8, 9, 0.1), plain: (m) => mound(m, 4, 3, 0),
  },
  /** A board at the head of a grave, with a round top and a few carved lines. */
  headpiece: {
    size: [2.1, 3.6, 0.3], stretch: [1.2, 1.7, 1.4],
    fine: (m) => { m.at(1).plate([[-1, -0.6], [1, -0.6], [1, 2.9], [0.75, 3.35], [0.3, 3.58], [-0.3, 3.6], [-0.75, 3.35], [-1, 2.9]], -0.14, 0.14, true).at(0.55); for (const [y, w] of [[2.7, 0.5], [2.15, 0.7], [1.7, 0.62], [1.25, 0.4]]) m.box(-w, y, 0.14, w, y + 0.14, 0.155, 'k'); },
    plain: (m) => m.at(0.98).plate([[-1, -0.6], [1, -0.6], [1, 2.9], [0, 3.6], [-1, 2.9]], -0.14, 0.14, true),
  },
  /** What the smith's sign shows: a horseshoe over an anvil. */
  'emblem-anvil': { size: [2.4, 1.05, 0.16], stretch: 1.2, fine: (m) => m.at(1).plate([[-0.55, 0], [0.55, 0], [0.3, 0.3], [-0.3, 0.3]], 0, 0.12).plate([[-0.75, 0.3], [0.7, 0.3], [0.75, 0.9], [-1.2, 0.9]], 0, 0.14), plain: (m) => m.at(1).plate([[-0.5, 0], [0.5, 0], [0.75, 0.9], [-1.2, 0.9]], 0, 0.12) },
  'emblem-shoe': { size: [1.3, 1.3, 0.14], stretch: 1.2, fine: (m) => { const p = (i: number, r: number, z: number): V => { const a = -0.9 + (i / 12) * 4.94; return [r * 0.9 * Math.cos(a), 1.6 + r * Math.sin(a), z]; }; for (let i = 0; i < 12; i++) m.at(1.05 + 0.06 * (i % 2)).quad(p(i, 0.36, 0.13), p(i, 0.62, 0.13), p(i + 1, 0.62, 0.13), p(i + 1, 0.36, 0.13)).at(0.7).quad(p(i, 0.62, 0.13), p(i, 0.62, 0), p(i + 1, 0.62, 0), p(i + 1, 0.62, 0.13)); }, plain: (m) => { const p = (i: number, r: number): V => { const a = -0.9 + (i / 6) * 4.94; return [r * 0.9 * Math.cos(a), 1.6 + r * Math.sin(a), 0.13]; }; for (let i = 0; i < 6; i++) m.at(1.05).quad(p(i, 0.36), p(i, 0.62), p(i + 1, 0.62), p(i + 1, 0.36)); } },
};
