// The parts of Northharbor and Southharbor. From the books: a ring of high white wall thrust out into the river, one long
// wharf round its inside under wooden roofs, water gates, an iron chain with links a pace long, and an arch of polished
// redstone over broad steps. How the stones, sheds and gates are made is ours.
import { arched } from '../andor/arch';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** A stretch of the ring: its length, the wall's height and its thickness. All heights here are from the water. */
export const RING = 142, WALL = 170, THICK = 44;
/** How high the wharf is, and how broad. How high the city's street lies. */
export const QUAY = 8, WHARF = 64, STREET = 22;
/** Half the way out between the two towers of a harbor's mouth. */
export const MOUTH = 100;

function ring(m: Model, rich: boolean) {
  const L = RING / 2, T = THICK / 2;
  m.at(0.99).box(-L, -10, -T, L, WALL, T, 'btlr').at(1.05).quad([-L, WALL, T], [L, WALL, T], [L, WALL, -T], [-L, WALL, -T]);
  for (const s of [1, -1]) {
    const face = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => (s > 0 ? m.quad([x0, y0, T + z0], [x1, y0, T + z0], [x1, y1, T + z1], [x0, y1, T + z1]) : m.quad([x1, y0, -T - z0], [x0, y0, -T - z0], [x0, y1, -T - z1], [x1, y1, -T - z1]));
    m.at(0.96); face(-L, -10, 2.4, L, 24, 0); // it spreads at the foot
    for (const y of rich ? [62, 112, 160] : [160]) { m.at(0.74); face(-L, y - 1.6, 0, L, y, 2.2); m.at(1.07); face(-L, y, 2.2, L, y + 3, 2.2); m.at(1.1); face(-L, y + 3, 2.2, L, y + 3.5, 0); }
    if (!rich) continue;
    const rows = 24, high = (WALL - 26) / rows;
    for (let j = 1; j < rows; j++) { m.at(0.8); face(-L, 25 + j * high - 0.14, 0.12, L, 25 + j * high + 0.14, 0.12); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < 12; i++) {
      if (chance(i + (s > 0 ? 0 : 50), j + 320) > 0.3) continue;
      const w = RING / 12, x = Math.min(L - w, -L + (i + (j % 2) / 2) * w), y = 25 + j * high, o = 0.5 + 0.5 * chance(i, j + 321);
      m.at(0.94 + 0.12 * chance(i, j + 322)); face(x + 0.15, y + 0.2, o, x + w - 0.15, y + high - 0.2, o); m.at(0.7); face(x + 0.15, y + 0.2, 0, x + w - 0.15, y + 0.2, o);
    }
  }
  m.at(0.95).quad([L, -10, T], [L, -10, -T], [L, WALL, -T], [L, WALL, T]).quad([-L, -10, -T], [-L, -10, T], [-L, WALL, T], [-L, WALL, -T]); // its ends, for a wall that has lost its neighbour
  // Teeth towards the river (-z), and a plain rail towards the harbor.
  m.at(1).box(-L, WALL, -T - 1, L, WALL + 4.4, -T + 2, 'blr').box(-L, WALL, T - 1.6, L, WALL + 3.6, T, 'blr');
  const teeth = rich ? 16 : 8; for (let i = 0; i < teeth; i++) { const w = RING / teeth, x = -L + (i + 0.5) * w, k = w * 0.29; m.at(1.02).box(x - k, WALL + 4.4, -T - 1, x + k, WALL + 8.6, -T + 2, rich ? 'b' : 'blr'); if (rich) m.at(0.2).quad([x + 0.3, WALL + 5, -T - 1.1], [x - 0.3, WALL + 5, -T - 1.1], [x - 0.3, WALL + 7.8, -T - 1.1], [x + 0.3, WALL + 7.8, -T - 1.1]); }
}
function quay(m: Model, rich: boolean) {
  const L = RING / 2, Z = WHARF / 2, n = rich ? 14 : 1, k = rich ? 6 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const x = -L + (i * RING) / n, z = -Z + (j * WHARF) / k; m.at(rich ? 0.76 + 0.12 * chance(i, j + 330) : 0.82).quad([x, QUAY, z + WHARF / k], [x + RING / n, QUAY, z + WHARF / k], [x + RING / n, QUAY, z], [x, QUAY, z]); }
  m.at(0.9).quad([-L, -10, Z], [L, -10, Z], [L, QUAY, Z], [-L, QUAY, Z]);
  m.at(1.06).box(-L, QUAY - 1.6, Z, L, QUAY + 0.5, Z + 1, 'lr'); if (rich) { m.box(-L, QUAY, Z - 1.6, L, QUAY + 0.5, Z, 'lrbf'); for (let i = 1; i < 14; i++) m.at(0.7).quad([-L + i * 10.14 - 0.12, -2, Z + 0.06], [-L + i * 10.14 + 0.12, -2, Z + 0.06], [-L + i * 10.14 + 0.12, QUAY - 1.6, Z + 0.06], [-L + i * 10.14 - 0.12, QUAY - 1.6, Z + 0.06]); }
}
/** A shed of posts under shingles, 34 deep. Its foot is the wharf. */
function shed(m: Model, rich: boolean) {
  const L = RING / 2, Z = 17, eave = 13, rise = 9, bays = 10, w = RING / bays;
  for (let i = 0; i < bays; i++) for (const z of [-14, 14]) { const x = -L + (i + 0.5) * w; m.at(0.82).box(x - 0.55, 0, z - 0.55, x + 0.55, eave, z + 0.55, 'tb'); if (rich) for (const s of [-1, 1]) m.at(0.75).beam([x, 8.6, z], [x + s * 3.8, 12.4, z], 0.55, 0.45, false); }
  for (const z of [-14, 14]) m.at(0.86).box(-L, eave - 1, z - 0.5, L, eave, z + 0.5, 'lr');
  if (rich) for (let i = 0; i < bays; i++) { const x = -L + (i + 0.5) * w; m.at(0.7).box(x - 0.35, eave - 0.8, -14, x + 0.35, eave, 14, 'fk'); }
  const rows = rich ? 9 : 1, cols = rich ? 30 : 1, y = (t: number) => eave - 1 + (rise + 1) * (1 - t);
  for (const s of [1, -1]) {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = -L + (i * RING) / cols, b = a + RING / cols, t0 = j / rows, t1 = (j + 1) / rows, up = rich ? 0.35 : 0, q: V[] = [[a, y(t1) + up, s * Z * t1], [b, y(t1) + up, s * Z * t1], [b, y(t0), s * Z * t0], [a, y(t0), s * Z * t0]];
      m.at(rich ? 0.98 + 0.24 * chance(i * 3 + j, s + 340) : 1.08); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
    }
    if (rich) for (let j = 1; j < rows; j++) { const t = j / rows, z = s * Z * t, top = y(t) + 0.35, q: V[] = [[-L, y(t) - 0.1, z], [L, y(t) - 0.1, z], [L, top, z], [-L, top, z]]; m.at(0.6); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } // the edge of each course
    const u: V[] = [[-L, y(1) - 0.2, s * Z], [L, y(1) - 0.2, s * Z], [L, y(0) - 0.4, 0], [-L, y(0) - 0.4, 0]]; m.at(0.5); if (s > 0) m.quad(u[2], u[1], u[0], u[3]); else m.quad(u[0], u[1], u[2], u[3]);
    m.at(0.9); if (s > 0) m.quad([-L, y(1) - 0.3, Z], [L, y(1) - 0.3, Z], [L, y(1) + 0.4, Z], [-L, y(1) + 0.4, Z]); else m.quad([L, y(1) - 0.3, -Z], [-L, y(1) - 0.3, -Z], [-L, y(1) + 0.4, -Z], [L, y(1) + 0.4, -Z]);
    const e = s * L, g: V[] = [[e, y(1), -Z], [e, y(1), Z], [e, y(0), 0]]; m.at(0.8); if (s > 0) m.tri(g[1], g[0], g[2]); else m.tri(g[0], g[1], g[2]);
  }
}
/** Lamps under the beams of a shed. */
const lamps = (m: Model, rich: boolean) => { for (let i = 0; i < 5; i++) for (const z of [-14, 14]) m.at(1).lathe(rich ? [[0.3, 10.5], [0.45, 10.7], [0.45, 11.7], [0.1, 12.2]] : [[0.5, 10.5], [0.5, 12.2]], rich ? 7 : 3, undefined, -RING / 2 + (i * 2 + 1) * (RING / 10) + 1.2, z); };

/** Half the chain, from the tower at -x to the middle, where it hangs lowest: links a pace long, every other one on edge. */
const HALF = MOUTH + 6, SAG = 3.2;
function chain(m: Model, rich: boolean) {
  const y = (x: number) => SAG * (x / HALF) ** 2, n = 40, one = HALF / n;
  if (!rich) { for (let i = 0; i < 5; i++) { const a = -HALF + (i * HALF) / 5, b = a + HALF / 5; m.at(1).beam([a + HALF / 2, y(a), 0], [b + HALF / 2, y(b), 0], 1.3, 1.3, false); } return; }
  for (let i = 0; i < n; i++) {
    const c = -HALF + (i + 0.5) * one, flat = i % 2, long = 1.5, wide = 0.82, p = (k: number): V => { const a = (k / 8) * TAU + TAU / 16, u = long * Math.cos(a) * 1.02, v = wide * Math.sin(a); return [c + u + HALF / 2, y(c + u) + (flat ? 0 : v), flat ? v : 0]; };
    for (let k = 0; k < 8; k++) m.at(0.9 + 0.3 * chance(k, i % 5)).beam(p(k), p(k + 1), 0.34, 0.34, false);
  }
}
/** The chain let down: it drops from its port into the water. */
function slack(m: Model, rich: boolean) { const n = 9; if (!rich) { m.at(1).beam([0, 9, 0], [5, 4, 0], 1.3).beam([5, 4, 0], [7.5, -4, 0], 1.3); return; } const at = (t: number): V => [7.5 * Math.sin((t * Math.PI) / 2), 9 - 13 * t ** 1.5, 0]; for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), q: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]; for (const s of [-1, 1]) { const o: V = i % 2 ? [q[0], q[1], 0.8 * s] : [q[0] + 0.6 * s, q[1] + 0.4 * s, 0]; m.at(1 + 0.2 * (i % 2)).beam(a, o, 0.36).beam(o, b, 0.36); } } }
/** The mouth in a tower that the chain runs out of, framed like the lip of a shell. */
function port(m: Model, rich: boolean) { const n = rich ? 14 : 6, p = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * TAU), 6 + 1.15 * r * Math.sin((i / n) * TAU), z]; for (let i = 0; i < n; i++) m.at(i % 2 || !rich ? 1.06 : 0.9).quad(p(i, 4, 3), p(i, 6, 1.4), p(i + 1, 6, 1.4), p(i + 1, 4, 3)).at(0.85).quad(p(i, 6, -2), p(i + 1, 6, -2), p(i + 1, 6, 1.4), p(i, 6, 1.4)).at(0.14).tri([0, 6, 1], p(i, 4, 1), p(i + 1, 4, 1)).at(0.45).quad(p(i + 1, 4, 1), p(i, 4, 1), p(i, 4, 3), p(i + 1, 4, 3)); }

/** Half of one leaf of the water gates: timbers on end, and the bronze that holds them. */
const GW = 51, GH = 58;
function waterGate(m: Model, rich: boolean) { const n = rich ? 18 : 1, w = GW / n; m.at(0.8).box(-GW / 2, -6, -1.4, GW / 2, GH, 1.4); if (rich) for (let i = 0; i < n; i++) for (const s of [-1, 1]) m.at(0.86 + 0.26 * chance(i, 350 + s)).box(-GW / 2 + i * w + 0.1, -6, s > 0 ? 1.4 : -1.9, -GW / 2 + (i + 1) * w - 0.1, GH + 1.2 * chance(i, 351), s > 0 ? 1.9 : -1.4, s > 0 ? 'kb' : 'fb'); else m.at(0.98).quad([-GW / 2, -6, 1.8], [GW / 2, -6, 1.8], [GW / 2, GH + 0.5, 1.8], [-GW / 2, GH + 0.5, 1.8]).quad([GW / 2, -6, -1.8], [-GW / 2, -6, -1.8], [-GW / 2, GH + 0.5, -1.8], [GW / 2, GH + 0.5, -1.8]); }
function gateStraps(m: Model, rich: boolean) {
  for (const y of [3, 15, 27, 39, 51]) { m.at(1).box(-GW / 2, y, -2.3, GW / 2, y + 2.4, 2.3); if (rich) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const x = -GW / 2 + (i + 0.5) * (GW / 12); m.at(1.2).box(x - 0.5, y + 0.7, s > 0 ? 2.3 : -2.8, x + 0.5, y + 1.7, s > 0 ? 2.8 : -2.3, s > 0 ? 'k' : 'f'); } }
  for (const s of [-1, 1]) m.at(0.92).beam([-GW / 2, 4, s * 2], [GW / 2, 52, s * 2], 1.8, 0.5);
}
function stairs(m: Model, rich: boolean) { // 30 wide, down from the street to the wharf, towards +z; a low wall on each side
  const rise = STREET - QUAY, n = rich ? 20 : 5, run = 28 / n; for (let i = 0; i < n; i++) { const y = rise * (1 - i / n), z = i * run; m.at(1.04).quad([-15, y, z + run], [15, y, z + run], [15, y, z], [-15, y, z]).at(0.72).quad([-15, y - rise / n, z + run], [15, y - rise / n, z + run], [15, y, z + run], [-15, y, z + run]); }
  for (const s of [-1, 1]) { const a = s > 0 ? 15 : -17.4, b = a + 2.4, q = (x: number): V[] => [[x, 0, 0], [x, 0, 29], [x, 2.6, 29], [x, rise + 2.6, 0]], [l, r] = [q(a), q(b)]; m.at(0.97).quad(l[0], l[1], l[2], l[3]).quad(r[2], r[1], r[0], r[3]).at(1.08).quad(l[2], r[2], r[3], l[3]).at(0.9).quad(l[1], r[1], r[2], l[2]); }
}
const two = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const WAY = { W: RING, H: WALL - STREET, D: THICK, R: 15.2, RISE: 15, SPRING: 17, ring: 4 }, RED = { W: 50, H: 44, D: 5, R: 15, RISE: 15, SPRING: 17, ring: 4.5, deep: 0.8 };
const sheet = (m: Model) => m.at(1).box(-0.5, 0, -0.5, 0.5, 1, 0.5, 'b');
export const harborParts: Forms = {
  'wild-water': { size: [1, 1, 1], stretch: Infinity, fine: sheet, plain: sheet },
  'ring-wall': two([RING, WALL, THICK], ring, { stretch: 1.2 }),
  'ring-arch': two([RING, WAY.H, THICK], (m, rich) => arched(m, rich ? 21 : 9, rich, WAY), { stretch: 1.2 }),
  'redstone-arch': two([RED.W, RED.H, RED.D], (m, rich) => arched(m, rich ? 21 : 9, rich, RED)),
  'terrace-quay': two([RING, QUAY + 10, WHARF], quay, { stretch: 1.3 }),
  'wharf-shed': two([RING, 22, 34], shed, { stretch: 1.3 }), 'shed-lamps': two([RING, 12.2, 28], lamps, { stretch: 1.3 }),
  'steps-harbor': two([35, STREET - QUAY + 2.6, 29], stairs),
  'harbor-chain': two([HALF, 2.4, 2], chain, { keep: 1 }), 'chain-slack': two([8, 13, 1.8], slack), 'chain-port': two([12, 13, 5], port),
  'wharf-bollard': { size: [2.4, 3, 2.4], stretch: 1.4, fine: (m) => m.at(1).lathe([[1, 0], [0.8, 0.5], [0.7, 2], [1.15, 2.5], [1, 3], [0, 3.05]], 10), plain: (m) => m.at(1).lathe([[0.9, 0], [1, 3], [0, 3.05]], 5) },
  'water-gate': two([GW, GH + 6, 3.8], waterGate), 'water-gate-straps': two([GW, 52, 5.6], gateStraps, { keep: 2 }),
};
