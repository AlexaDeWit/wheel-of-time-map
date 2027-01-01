// What only the farm, the village and the diggings have: a barn that leans, frames going up, animals, and a windmill for the fountains.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ball, limb } from '../travelers/shapes';
import { two } from './stone-parts';

type P = readonly [number, number];
const TAU = Math.PI * 2;
/** How far the old barn has gone over: feet to the side for each foot up. */
const LEAN = 0.17, BW = 46, BD = 32, BH = 13, TOP = 31;
const lean = (x: number, y: number, z: number): V => [x + y * LEAN, y, z];
const leaningWalls = (m: Model, rich: boolean) => {
  const a = BW / 2, d = BD / 2, side = (p: (u: number, y: number, o: number) => V, half: number, gable: boolean) => {
    const top = (u: number) => (gable ? BH + (TOP - BH) * (1 - Math.abs(u) / half) : BH), n = rich ? Math.round(half * 2) : 2;
    for (let i = 0; i < n; i++) { const u0 = -half + (i * half * 2) / n, u1 = -half + ((i + 1) * half * 2) / n, e = rich ? 0.03 : 0, o = rich ? 0.05 + 0.14 * chance(i, half) : 0.05, low = rich && chance(i, 7) > 0.8 ? 0.7 : -0.6; m.at(rich ? 0.86 + 0.24 * chance(i, 3) : 0.98).quad(p(u0 + e, low, o), p(u1 - e, low, o), p(u1 - e, top(u1 - e), o), p(u0 + e, top(u0 + e), o)); }
  };
  side((u, y, o) => lean(u, y, d + o), a, false); side((u, y, o) => lean(-u, y, -d - o), a, false); side((u, y, o) => lean(a + o, y, -u), d, true); side((u, y, o) => lean(-a - o, y, u), d, true);
  const door = (m2: Model, x0: number, x1: number) => m2.quad(lean(x0, 0, d + 0.3), lean(x1, 0, d + 0.3), lean(x1, 10.5, d + 0.3), lean(x0, 10.5, d + 0.3)); door(m.at(0.2), -5.5, 0.4); door(m.at(1.2), 0.4, 5.5);
  if (rich) for (const y of [1.4, 5, 9]) m.at(0.75).beam(lean(0.5, y, d + 0.4), lean(5.4, y, d + 0.4), 0.5, 0.2);
  for (const z of [-9, 8]) m.at(0.8).beam([a + 9.5, 0, z], lean(a + 0.2, 10, z), 0.7, 0.7); // props against its fall
};
const leaningThatch = (m: Model, rich: boolean) => {
  const n = rich ? 16 : 2, k = rich ? 7 : 1, x0 = -BW / 2 - 1.3, x1 = BW / 2 + 1.3, D = BD / 2 + 2.6;
  for (const s of [1, -1]) { const p = (i: number, j: number): V => { const t = j / k, x = x0 + ((x1 - x0) * i) / n; return lean(x, TOP + 1.2 - (TOP - BH + 4) * t - (rich ? 1.3 * Math.exp(-((x - 8) ** 2) / 40) * Math.sin(t * 3) : 0), s * D * t); }; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)]; m.at(rich ? 0.88 + 0.2 * chance(i * 3 + j, 5 + s) : 0.98); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[1], q[0], q[3], q[2]); m.at(0.5); const u = q.map(([x, y, z]): V => [x, y - 0.9, z]); if (s > 0) m.quad(u[3], u[2], u[1], u[0]); else m.quad(u[2], u[3], u[0], u[1]); } }
};

/** A bay of roof timbers still waiting for their thatch. */
const rafters = (m: Model, rich: boolean) => { for (const x of rich ? [-3.4, 0, 3.4] : [-3.4, 3.4]) { for (const s of [-1, 1]) m.at(0.95).beam([x, -1.2, s * 23], [x, 27.6, 0], 0.7, 0.5); if (rich) m.at(0.85).beam([x, 12, -12.4], [x, 12, 12.4], 0.6, 0.4); } m.at(1.05).beam([-5, 28, 0], [5, 28, 0], 0.8, 0.6); if (rich) for (const s of [-1, 1]) for (const t of [0.25, 0.5, 0.75]) m.at(1.1).beam([-5, 28 - 28.8 * t, s * 23 * t + s * 0.3], [5, 28 - 28.8 * t, s * 23 * t + s * 0.3], 0.35, 0.4); };
/** A bay of a great frame: posts, a floor, a plate and a brace. Its back is at z = 0. */
const frame = (m: Model, rich: boolean) => { for (const x of [-6, 6]) m.at(0.9).box(x - 0.45, -0.5, 0, x + 0.45, 22, 0.9, 'b'); for (const y of [11, 21.5]) m.at(1.05).box(-6.45, y, 0, 6.45, y + 0.9, 0.9); m.at(0.85).box(-0.35, 0, 0.1, 0.35, 11, 0.8, 'b'); if (!rich) return; m.at(1); for (const y of [0, 11]) for (const s of [-1, 1]) m.beam([s * 5.8, y + 6.6, 0.45], [s * 2, y + 11, 0.45], 0.5, 0.45); };
/** Boards nailed up in rows, with a hole for the hens. */
const coop = (m: Model, rich: boolean) => { m.at(0.92).box(-4, 0.9, -2, 4, 4.2, 2); m.at(1.1).quad([-4.4, 4.1, 2.6], [4.4, 4.1, 2.6], [4.4, 5.6, -2.5], [-4.4, 5.6, -2.5]).at(0.6).quad([-4.4, 5.5, -2.5], [4.4, 5.5, -2.5], [4.4, 4, 2.6], [-4.4, 4, 2.6]); for (const x of [-3.6, 3.6]) for (const z of [-1.7, 1.7]) m.at(0.7).box(x - 0.2, -0.3, z - 0.2, x + 0.2, 0.9, z + 0.2, 'tb'); if (!rich) return; for (let i = 0; i < 4; i++) m.at(0.85 + 0.1 * (i % 2)).slab(-4.02, 0.95 + i * 0.8, 2, 4.02, 1.62 + i * 0.8, 2.07); for (const x of [-2, 2]) m.at(0.15).quad([x - 0.5, 1.2, 2.1], [x + 0.5, 1.2, 2.1], [x + 0.5, 2.3, 2.1], [x - 0.5, 2.3, 2.1]).at(1).beam([x, 0, 3.2], [x, 1.1, 2], 0.14, 0.7); };

// Animals face +x, like those of the travelling people.
const four = (m: Model, rich: boolean, k: number, body: readonly (readonly [number, number, number, number, number])[], head: readonly (readonly [number, number, number, number, number])[], legs: P) => {
  limb(m, rich ? body : [body[0], body[Math.floor(body.length / 2)], body[body.length - 1]], rich ? 9 : 4, rich ? (u, v) => 1 + 0.08 * Math.sin(v * TAU + u) : 1); limb(m, rich ? head : [head[0], head[head.length - 1]], rich ? 7 : 3, 1);
  for (const x of legs) for (const s of [-1, 1]) m.at(0.85).beam([x, 2.6 * k, s * 0.5 * k], [x + 0.05, 0, s * 0.5 * k], 0.32 * k, 0.32 * k, false);
};
const cow = (m: Model, rich: boolean) => { four(m, rich, 1.1, [[-3.4, 3.9, 0, 0.5, 0.6], [-2.9, 3.8, 0, 1, 1.15], [-0.6, 3.5, 0, 1.15, 1.35], [1.6, 3.8, 0, 0.9, 1.15], [2.5, 4, 0, 0.45, 0.7]], [[2.2, 4.1, 0, 0.45, 0.75], [3.3, 4.4, 0, 0.45, 0.6], [4.5, 3.5, 0, 0.3, 0.35]], [-2.6, 1.7]); if (!rich) return; for (const s of [-1, 1]) m.at(1.3).beam([3.2, 4.9, s * 0.35], [3.6, 5.5, s * 0.8], 0.14, 0.14).at(0.8).beam([3.1, 4.7, s * 0.4], [3, 4.5, s * 0.95], 0.3, 0.14); m.at(0.7).beam([-3.5, 4.3, 0], [-3.8, 1.4, 0], 0.16, 0.16); ball(m, [-1.9, 2.35, 0], [0.6, 0.4, 0.45], 7, 4, 1.25); };
const goat = (m: Model, rich: boolean) => { four(m, rich, 0.62, [[-1.6, 2.3, 0, 0.25, 0.3], [-1.2, 2.2, 0, 0.5, 0.6], [0.3, 2.15, 0, 0.55, 0.65], [1.1, 2.4, 0, 0.3, 0.45]], [[1, 2.5, 0, 0.27, 0.4], [1.6, 3.2, 0, 0.22, 0.3], [2.2, 2.9, 0, 0.14, 0.17]], [-1.1, 0.8]); if (!rich) return; for (const s of [-1, 1]) m.at(1.6).beam([1.5, 3.3, s * 0.1], [1.35, 3.6, s * 0.2], 0.1, 0.1); m.at(0.9).beam([2, 2.7, 0], [1.95, 2.4, 0], 0.12, 0.08).beam([-1.6, 2.5, 0], [-1.75, 2.65, 0], 0.14, 0.14); };
const hens = (m: Model, rich: boolean) => { const n = rich ? 7 : 5; for (let i = 0; i < n; i++) { const x = -4 + (i * 8) / (n - 1), z = 5 * (chance(i, 4) - 0.5), a = chance(i, 9) * TAU, c = Math.cos(a), s = Math.sin(a); m.at(0.8 + 0.4 * chance(i, 2)); ball(m, [x, 0.75, z], [0.45, 0.4, 0.38], rich ? 7 : 3, rich ? 5 : 2, 0.9 + 0.3 * chance(i, 6)); if (rich) m.beam([x + 0.3 * c, 0.9, z + 0.3 * s], [x + 0.55 * c, 1.45, z + 0.55 * s], 0.22, 0.2).beam([x - 0.3 * c, 0.85, z - 0.3 * s], [x - 0.75 * c, 1.3, z - 0.75 * s], 0.3, 0.1); if (rich) m.at(0.5).beam([x, 0.5, z], [x, 0, z], 0.07, 0.2); } };

/** A wheel of sails on a stand of four legs, to lift water. */
const mill = (m: Model, rich: boolean) => { for (const x of [-1, 1]) for (const z of [-1, 1]) m.at(0.9).beam([x * 5, -0.5, z * 5], [x * 1.2, 30, z * 1.2], 0.6, 0.6, rich); for (const y of rich ? [8, 16, 24] : [16]) { const r = 5 - (3.8 * y) / 30; for (const s of [-1, 1]) m.at(1).beam([-r, y, s * r], [r, y, s * r], 0.4, 0.3, rich).beam([s * r, y, -r], [s * r, y, r], 0.4, 0.3, rich); } m.at(0.95).box(-1.8, 30, -1.8, 1.8, 31, 1.8).beam([0, 32, -1], [0, 32, 4.2], 0.6, 0.6, rich); };
const sails = (m: Model, rich: boolean) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = a + 0.42, q = (r: number, t: number, z: number): V => [r * Math.cos(t), 9 + r * Math.sin(t), z], p = [q(1.5, a, 0), q(8.6, a, 0), q(8.6, b, 0.7), q(1.5, b, 0.5)]; m.at(i % 2 ? 1 : 0.9).quad(p[0], p[1], p[2], p[3]).quad(p[3], p[2], p[1], p[0]); if (rich) m.at(0.5).beam(q(0, a, 0), q(9, a, 0), 0.2, 0.2); } };
/** The sign of the Great Gathering: eight people in a ring, hand in hand, seen from above. */
const ring = (m: Model, rich: boolean) => { const n = 8, cy = 1.1, at = (r: number, a: number, z: number): V => [r * Math.cos(a), cy + r * Math.sin(a), z]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, mid = (a + b) / 2; const x = 0.82 * Math.cos(a), y = cy + 0.82 * Math.sin(a); m.at(1); if (rich) m.plate(Array.from({ length: 8 }, (_, k): P => { const t = (k / 8) * TAU; return [x + 0.19 * Math.cos(t), y + 0.19 * Math.sin(t)]; }), 0, 0.1); else m.quad([x - 0.17, y - 0.17, 0.1], [x + 0.17, y - 0.17, 0.1], [x + 0.17, y + 0.17, 0.1], [x - 0.17, y + 0.17, 0.1]); m.at(0.8); for (const [u, v] of [[a, mid], [mid, b]]) m.quad(at(0.76, u, 0.06), at(0.88, u, 0.06), at(0.88, v, 0.06), at(0.76, v, 0.06)); } };

/** Earth thrown up beside a digging: steep towards the hole at -z, easy on the outside. */
const bank = (m: Model, rich: boolean) => { const n = rich ? 12 : 3, k = rich ? 6 : 3, line: P[] = rich ? [[-5, -0.5], [-3.6, 3.6], [-2.2, 5.8], [0, 6.2], [3, 4.4], [6, 1.8], [9, -0.5]] : [[-5, -0.5], [-2.2, 5.8], [1, 5.9], [9, -0.5]]; const p = (i: number, j: number): V => { const x = -15 + (30 * i) / n, e = i === 0 || i === n || j === 0 || j === k ? 0 : 1; return [x, line[j][1] + (rich ? e * 1.1 * (chance(i, j) - 0.5) : 0), line[j][0]]; }; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) m.at(0.9 + (rich ? 0.2 * chance(i + 20, j) : 0.1)).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); };
/** A wall begun: courses laid to a ragged edge, 2 thick, its middle at z = 0. */
const begun = (m: Model, rich: boolean) => { const n = rich ? 6 : 2, k = rich ? 5 : 1; if (!rich) { m.at(0.95).box(-6.5, -1, -1, 6.5, 6, 1, 'b'); return; } for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? 1.08 : 0, x0 = Math.max(-6.5, -6.5 + i * 2.17 - o), x1 = Math.min(6.5, -6.5 + (i + 1) * 2.17 - o); if (j === k - 1 && chance(i, 3) < 0.45) continue; m.at(0.88 + 0.22 * chance(i, j)).box(x0 + 0.04, j * 1.4 - (j ? 0 : 1), -1 - 0.06 * chance(i, j + 9), x1 - 0.04, j * 1.4 + 1.34, 1 + 0.06 * chance(j, i + 9), 'b'); } m.at(0.55).box(-6.5, -1, -0.9, 6.5, 5.5, 0.9, 'b'); };

export const villageParts: Forms = {
  'leaning-walls': { size: [BW + 20, TOP, BD], stretch: 1.2, ...two(leaningWalls) }, 'leaning-thatch': { size: [BW + 8, TOP, BD + 5], stretch: 1.2, ...two(leaningThatch) },
  rafters: { size: [10, 28, 46], stretch: 1.4, ...two(rafters) }, 'frame-bay': { size: [12, 22.4, 0.9], stretch: 1.4, ...two(frame) }, coop: { size: [8.8, 5.6, 5.2], stretch: 1.2, ...two(coop) },
  'beast-cow': { size: [8.2, 5.5, 2.4], stretch: 1.2, ...two(cow) }, 'beast-goat': { size: [4.4, 4, 1.2], stretch: 1.2, ...two(goat) }, 'beast-hens': { size: [9, 1.5, 6], stretch: 1.3, ...two(hens) },
  windmill: { size: [10.6, 32.4, 10.6], stretch: 1.3, ...two(mill) }, 'windmill-sails': { size: [18, 18, 1], stretch: 1.3, ...two(sails) }, 'emblem-hands': { size: [2.1, 2.1, 0.12], stretch: 1.3, ...two(ring) },
  'terrace-bank': { size: [30, 6.4, 14], stretch: 1.5, ...two(bank) }, 'begun-wall': { size: [13, 7, 2], stretch: [1.5, 1.5, 1.4], ...two(begun) },
};
