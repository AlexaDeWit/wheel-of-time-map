// The Tower's Library: great waves of blue-streaked stone, caught as they break. One wave is a cross-section carried along a
// bowed line, higher in the middle than at its ends. It comes in three lengths, so that each has faces enough, and its streaks
// are parts of their own. Waves break towards +z.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = readonly [z: number, y: number];
/** For a height of 1, from the foot of its back over the crest, round the lip and down the hollow of its face. */
const CURL: readonly P[] = [[-1.15, -0.01], [-1, 0.06], [-0.84, 0.16], [-0.67, 0.3], [-0.49, 0.48], [-0.3, 0.69], [-0.1, 0.88], [0.12, 1], [0.36, 1.03], [0.6, 1], [0.8, 0.9], [0.94, 0.75], [0.98, 0.63], [0.87, 0.73], [0.71, 0.81], [0.5, 0.82], [0.31, 0.73], [0.16, 0.56], [0.07, 0.36], [0.06, 0.16], [0.14, -0.01]];
/** The same where it has not begun to curl. */
const HUMP: readonly P[] = CURL.map(([z, y], i) => { const t = i / (CURL.length - 1); return t < 0.36 ? [z, y * 0.97] : [0.12 + 0.42 * ((t - 0.35) / 0.65) ** 0.8, Math.max(-0.01, 0.97 * (1 - ((t - 0.35) / 0.65) ** 1.9))]; });
const smooth = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A point between two of a list, joined by Catmull-Rom. */
const on = (list: readonly P[], v: number): P => { const u = Math.min(list.length - 1.0001, Math.max(0, v * (list.length - 1))), i = Math.floor(u), t = u - i, p = (k: number) => list[Math.min(list.length - 1, Math.max(0, k))], c = (k: 0 | 1) => { const [a, b, d, e] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); }; return [c(0), c(1)]; };

/** A wave as it was modelled: 300 ft long, 100 high and 205 from foot to lip. */
export const WAVE = { long: 300, high: 100, deep: 205, cuts: 3 } as const;
/** A point on a wave: `u` along it, `v` over it from behind. Two kinds: one breaks all along, one only at its right. */
export function wave(kind: 0 | 1, u: number, v: number): V {
  const end = Math.min(1, Math.min(u, 1 - u) / 0.44), rise = Math.max(0.015, Math.sin((end * Math.PI) / 2) ** 1.05), peak = kind ? 0.66 : 0.44, high = rise * (1 - 0.55 * Math.abs(u - peak) ** 1.3) * (1 + 0.09 * Math.sin(u * 15 + kind * 2.4) + 0.045 * Math.sin(u * 33 + kind));
  const breaks = smooth(Math.min(1, Math.max(0, kind ? (u - 0.16) / 0.42 : u / 0.3))) * smooth(Math.min(1, (1 - u) / 0.24)), a = on(CURL, v), b = on(HUMP, v), lip = Math.max(0, 1 - Math.abs(v - 0.6) / 0.13);
  const claw = lip * breaks * 0.06 * (Math.sin(u * 74 + kind) + 0.6 * Math.sin(u * 131)), z = mix(b[0], a[0], breaks) + claw, y = mix(b[1], a[1], breaks) - Math.abs(claw) * 0.9;
  const bow = (kind ? -0.34 * (1 - u) ** 2 : -0.5 * (2 * u - 1) ** 2) * WAVE.high;
  return [(u - 0.5) * WAVE.long, y < 0 ? y * WAVE.high : y * high * WAVE.high, z * WAVE.high * (0.4 + 0.6 * high) + bow];
}
/** Which way the stone looks there, lying level: for what stands on it. */
export function looks(kind: 0 | 1, u: number, v: number): { at: V; turn: number } { const at = wave(kind, u, v), a = wave(kind, u - 0.01, v), b = wave(kind, u + 0.01, v), back = v < 0.45, x = b[0] - a[0], z = b[2] - a[2]; return { at, turn: Math.atan2(z, x) + (back ? Math.PI : 0) }; }

const out = (kind: 0 | 1, u: number, v: number, d: number): V => { const p = wave(kind, u, v), e = 0.004, a = wave(kind, Math.max(0, u - e), v), b = wave(kind, Math.min(1, u + e), v), c = wave(kind, u, Math.max(0, v - e)), f = wave(kind, u, Math.min(1, v + e)), s = [0, 1, 2].map((k) => b[k] - a[k]), t = [0, 1, 2].map((k) => f[k] - c[k]), n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], l = Math.hypot(...n) || 1; return [p[0] + (n[0] * d) / l, p[1] + (n[1] * d) / l, p[2] + (n[2] * d) / l]; };
/** One of its three lengths, about its own middle. */
const length = (cut: number) => { const from = cut / WAVE.cuts, mid = (from + 0.5 / WAVE.cuts - 0.5) * WAVE.long; return { u: (t: number) => from + t / WAVE.cuts, here: (p: V): V => [p[0] - mid, p[1], p[2]] }; };
const PLAIN = { nu: 9, nv: 19 };
const water = (kind: 0 | 1, cut: number, nu: number, nv: number, rich: boolean) => (m: Model) => {
  const { u, here } = length(cut);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = here(wave(kind, u(i / nu), j / nv)), b = here(wave(kind, u((i + 1) / nu), j / nv)), c = here(wave(kind, u((i + 1) / nu), (j + 1) / nv)), d = here(wave(kind, u(i / nu), (j + 1) / nv)), v = (j + 0.5) / nv; m.at((v > 0.6 ? 0.66 : v > 0.5 ? 1.12 : 0.97) * (rich ? 0.96 + 0.07 * chance(i, j + cut * 40) : 1)).quad(b, a, d, c); }
};
/** Streaks that run with the water: up its back, over the crest and down into the hollow. */
const streaks = (kind: 0 | 1, cut: number, every: number, nv: number) => (m: Model) => {
  const { u, here } = length(cut);
  /** From afar they lie on the flat faces of the plain wave, or they would stand off it where it bends. */
  const flat = (t: number, v: number): V => { const i = Math.min(PLAIN.nu - 1, Math.floor(t * PLAIN.nu)), f = t * PLAIN.nu - i, a = wave(kind, u(i / PLAIN.nu), v), b = wave(kind, u((i + 1) / PLAIN.nu), v), n = wave(kind, u(t), v), o = out(kind, u(t), v, 0.15); return here([0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * f + o[c] - n[c]) as unknown as V); };
  for (let k = 0; k < 25; k += every) {
    const c = (k + 0.2 + 0.6 * chance(k, cut + 7)) / 25, w = (0.5 + 1.5 * chance(k, cut + 17) ** 2) * (every > 1 ? 0.026 : 0.011), from = 0.28 * chance(k, cut + 27), to = 1 - 0.3 * chance(k, cut + 37), side = (v: number, s: number) => Math.min(1, Math.max(0, c + 0.05 * Math.sin(v * 7 + k * 2.1) + 0.02 * Math.sin(v * 19 + k) + s * w * Math.sin(Math.min(1, Math.max(0, (v - from) / (to - from))) * Math.PI) ** 0.5));
    for (let j = 0; j < nv; j++) { const a = every > 1 ? Math.max(from, j / nv) : from + ((to - from) * j) / nv, b = every > 1 ? Math.min(to, (j + 1) / nv) : from + ((to - from) * (j + 1)) / nv, q = (v: number, s: number) => (every > 1 ? flat(side(v, s), v) : here(out(kind, u(side(v, s)), v, 0.55))); if (b - a < 0.002) continue; m.at((a > 0.6 ? 0.7 : 1) * (0.9 + 0.2 * chance(k, 47))).quad(q(a, 1), q(a, -1), q(b, -1), q(b, 1)); }
  }
};
/** Doors that lie flat against the ground, with steps somewhere below them. */
function cellar(m: Model, rich: boolean) {
  m.at(1).box(-4.5, -0.5, -4, 4.5, 0.9, -3.3, 'b').box(-4.5, -0.5, 3.3, 4.5, 0.6, 4, 'b').box(-4.5, -0.5, -3.3, -3.8, 0.75, 3.3, 'bfk').box(3.8, -0.5, -3.3, 4.5, 0.75, 3.3, 'bfk');
  const q = (x0: number, x1: number, z0: number, z1: number, up: number): [V, V, V, V] => { const y = (z: number) => 0.62 - z * 0.05 + up; return [[x0, y(z1), z1], [x1, y(z1), z1], [x1, y(z0), z0], [x0, y(z0), z0]]; };
  if (!rich) { m.at(0.45).quad(...q(-3.8, 3.8, -3.3, 3.3, 0)); return; }
  for (let i = 0; i < 10; i++) m.at(0.36 + 0.12 * chance(i, 3)).quad(...q(-3.8 + i * 0.76 + 0.03, -3.04 + i * 0.76 - 0.03, -3.3, 3.3, 0)); for (const z of [-2.2, 2]) for (const s of [-1, 1]) m.at(0.2).quad(...q(s > 0 ? 0.3 : -3.7, s > 0 ? 3.7 : -0.3, z - 0.2, z + 0.2, 0.06));
  for (const s of [-1, 1]) m.at(0.2).lathe([[0.3, 0.7], [0.4, 0.78], [0.3, 0.86]], 7, undefined, s * 0.6, 0.6);
}
const SIZE: Form['size'] = [WAVE.long / 3, WAVE.high, WAVE.deep];
export const libraryParts: Forms = {
  ...Object.fromEntries(([0, 1] as const).flatMap((kind) => [0, 1, 2].flatMap((cut): [string, Form][] => [
    [`terrace-breaker-${kind}${cut}`, { size: SIZE, stretch: 2.6, fine: water(kind, cut, 40, 32, true), plain: water(kind, cut, PLAIN.nu, PLAIN.nv, false) }],
    [`streaks-${kind}${cut}`, { size: SIZE, stretch: 2.6, keep: 2.5, fine: streaks(kind, cut, 1, 31), plain: streaks(kind, cut, 4, PLAIN.nv) }],
  ]))),
  'cellar-door': { size: [9, 1.4, 8], stretch: 1.9, fine: (m) => cellar(m, true), plain: (m) => cellar(m, false) },
};
