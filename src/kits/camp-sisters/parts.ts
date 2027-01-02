// What the rebel sisters' camps are made of, beyond the travelers' tents and fires: planks to walk on, the Hall's pavilion, wagons
// on runners, shelters of brush and a palisade. From The Path of Daggers 15 to 19 and 30, Crossroads of Twilight 16 to 20, Knife of
// Dreams 1, 2 and 23 and The Gathering Storm 8 and 24. How each is made is ours.
import type { Form, Forms } from '../format';
import { beasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { Model, chance, type V } from '../model';
import { parts as altaran } from '../altaran-inland/parts';
import shienar from '../shienar';
import { bridgeParts } from '../tar-valon/bridge-parts';
import seanchan from '../seanchan';
import { marsh } from '../ships/marsh';
import { COMMAND, SMALL, STORE, WALLED, mended, tent, tents } from '../travelers/tents';
import { TAU, cloth } from '../travelers/shapes';
import { parts as war } from '../war/parts';
import { banners } from '../heraldry/banner';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- Underfoot
/** A length of walkway along x: rough planks, pegged on two sawn logs. */
const planks = (m: Model, rich: boolean) => {
  if (!rich) { m.at(0.88).box(-6, -0.5, -2.4, 6, 1, 2.4, 'b'); return; }
  for (const z of [-1.5, 1.5]) m.at(0.62).beam([-6, 0.3, z], [6, 0.3, z], 0.8, 0.8);
  for (let i = 0; i < 13; i++) { const x = -6 + (i * 12) / 13, e = 0.3 * (chance(i, 1) - 0.5), l = 0.25 * (chance(i, 2) - 0.5); m.at(0.84 + 0.3 * chance(i, 3)).box(x + 0.03, 0.72, -2.4 + e, x + 0.89, 0.96 + 0.05 * chance(i, 4), 2.4 + l, 'b').at(0.5).box(x + 0.03, 0.7, -2.4 + e, x + 0.89, 0.72, 2.4 + l, 'lrtkf'); }
};

// ---------- The Hall's pavilion
export const HALL = { half: 32, eave: 9.5, top: 25 };
const droop = (r: number) => HALL.eave + (HALL.top - HALL.eave) * (1 - r) ** 1.3;
/** One of its four slopes, `u` along the edge and `v` from the peak down. */
const slope = (k: number, lift = 0) => (u: number, v: number): V => { const a = (k * TAU) / 4, x = (2 * u - 1) * HALL.half * v, z = HALL.half * v, ripple = v > 0.9 ? 0.25 * Math.sin(u * 24) : 0; return [x * Math.cos(a) + z * Math.sin(a), droop(v) + lift - ripple, z * Math.cos(a) - x * Math.sin(a)]; };
const hall = (m: Model, rich: boolean) => {
  for (let k = 0; k < 4; k++) {
    cloth(m, rich ? 9 : 2, rich ? 8 : 3, (u, v) => slope(k)(1 - u, v), (u, v) => 0.94 + 0.09 * (1 - v) + (rich ? 0.05 * Math.sin(Math.floor(u * 9) * 2.3 + k) : 0));
    const e = (u: number, y: number): V => { const [x, , z] = slope(k)(u, 1); return [x * 1.004, y, z * 1.004]; }, n = rich ? 16 : 2; // the edge that hangs from the eaves
    for (let i = 0; i < n; i++) m.at(0.9 + 0.08 * (i % 2)).lined((q) => { q.quad(e(i / n, HALL.eave - 1.5), e((i + 1) / n, HALL.eave - 1.5), e((i + 1) / n, HALL.eave + 0.15), e(i / n, HALL.eave + 0.15)); });
  }
};
const hallPatches = (m: Model, rich: boolean) => { for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) { const w = 0.07 + 0.09 * chance(i, k + 11), h = 0.07 + 0.11 * chance(i, k + 21), u0 = 0.06 + (0.86 - w) * chance(i, k + 31), v0 = 0.3 + (0.58 - h) * chance(i, k + 41); cloth(m, rich ? 2 : 1, rich ? 2 : 1, (u, v) => slope(k, 0.2)(u0 + w * (1 - u), v0 + h * v), 0.9 + 0.2 * chance(i, k + 51), false); } };
const hallPoles = (m: Model, rich: boolean) => {
  const pole = (x: number, z: number, high: number) => m.at(0.95).lathe([[0.34, 0], [0.26, high]], rich ? 14 : 3, undefined, x, z);
  pole(0, 0, HALL.top - 0.3); for (const [x, z] of [[-15, -15], [15, -15], [15, 15], [-15, 15]]) pole(x, z, droop(15 / HALL.half) - 0.2);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
    const [x, , z] = slope(k)(i / 4, 0.985); pole(x, z, HALL.eave); if (!rich) continue;
    const r = 1 + 6 / Math.hypot(x, z); m.at(0.8).beam([x, HALL.eave, z], [x * r, 0.2, z * r], 0.1, 0.1, false).at(0.6).beam([x * r, 0.7, z * r], [x * r * 1.004, -0.2, z * r * 1.004], 0.22, 0.22);
  }
};
/** Cloth that hangs from the eaves to the ground, in folds. Its foot is at z = 0. */
const curtain = (m: Model, rich: boolean) => cloth(m, rich ? 16 : 3, rich ? 3 : 1, (u, v) => [-8 + 16 * u, 9.3 * v, 0.28 * Math.sin(u * (rich ? 27 : 9)) * (1.2 - 0.5 * v)], (u) => 0.96 + (rich ? 0.08 * Math.sin(u * 27 + 1) : 0));

// ---------- In and round it
const coveredBox = (m: Model, rich: boolean) => { m.at(1).box(-3.4, 0, -1.9, 3.4, 1.6, 1.9, 'b'); if (rich) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.at(0.82).beam([-3 + i * 0.75, 0.05, s * 1.93], [-3.05 + i * 0.75, 1.45, s * 1.93], 0.1, 0.14, false); };
const lampStand = (m: Model, rich: boolean) => { const n = rich ? 9 : 4; m.at(1).lathe([[0.75, 0], [0.7, 0.14], [0.14, 0.3], [0.1, 4.9], [0.34, 5.1], [0.4, 5.4], [0, 5.4]], n, [0.8, 1, 0.85, 1, 1.1, 1.2]); if (rich) m.at(1.2).lathe([[0.42, 5.5], [0.5, 6.6], [0.44, 6.6], [0.36, 5.5]], 9); };
/** A chair with arms, which looks along +z. */
const chair = (m: Model, rich: boolean) => {
  m.at(1).box(-1, 1.45, -0.9, 1, 1.65, 0.9).box(-1, 1.65, -0.9, 1, 4.1, -0.7);
  for (const x of [-0.9, 0.9]) { for (const z of [-0.8, 0.8]) m.at(0.8).box(x - 0.1, 0, z - 0.1, x + 0.1, z > 0 ? 2.6 : 1.5, z + 0.1, 'b'); m.at(1.1).box(x - 0.13, 2.6, -0.8, x + 0.13, 2.76, 0.95); }
  if (rich) for (let i = 0; i < 4; i++) m.at(0.7).box(-0.75 + i * 0.4, 1.9, -0.7, -0.5 + i * 0.4, 3.8, -0.66, 'k');
};
const gongFrame = (m: Model, rich: boolean) => { for (const x of [-2.6, 2.6]) { m.at(0.95).box(x - 0.2, -0.4, -0.2, x + 0.2, 7, 0.2, 'b'); for (const z of [-1.5, 1.5]) m.at(0.85).beam([x, 2.2, 0], [x, 0, z], 0.24, 0.24, rich); } m.at(1.05).box(-3, 6.6, -0.22, 3, 7, 0.22); for (const x of [-0.9, 0.9]) m.at(0.5).beam([x, 6.6, 0], [x * 0.9, 5.3, 0], 0.08, 0.08, false); };
const gongDisc = (m: Model, rich: boolean) => { const n = rich ? 22 : 9, c = (r: number) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), 3.9 + r * Math.sin((i / n) * TAU)] as const); m.at(0.9).plate(c(1.75), -0.1, 0.1, true); if (rich) m.at(1.15).plate(c(0.6), -0.22, 0.22, true); };
/** A cart with high wheels, which brings water round. It points to +x. */
const waterCart = (m: Model, rich: boolean) => {
  m.at(1).box(-4.5, 3.1, -2.2, 3.6, 3.5, 2.2); for (const z of [-2, 2]) m.at(0.9).beam([-4.5, 3.3, z], [9, 2.5, z * 0.8], 0.3, 0.3);
  m.at(0.7).beam([0, 2.9, -3], [0, 2.9, 3], 0.36, 0.36);
  const n = rich ? 18 : 8, R = 2.9, r = 2.45;
  for (const s of [-1, 1]) {
    const z = s * 2.75; if (!rich) { m.at(0.8).plate(Array.from({ length: n }, (_, i) => [R * Math.cos((i / n) * TAU), R + R * Math.sin((i / n) * TAU)] as const), z - 0.16, z + 0.16, true); continue; }
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = (q: number, t: number, d: number): V => [q * Math.cos(t), R + q * Math.sin(t), z + d]; m.at(0.8 + 0.1 * (i % 2)).quad(p(r, a, 0.16), p(R, a, 0.16), p(R, b, 0.16), p(r, b, 0.16)).quad(p(r, b, -0.16), p(R, b, -0.16), p(R, a, -0.16), p(r, a, -0.16)).at(0.6).quad(p(R, a, -0.16), p(R, b, -0.16), p(R, b, 0.16), p(R, a, 0.16)).quad(p(r, b, -0.16), p(r, a, -0.16), p(r, a, 0.16), p(r, b, 0.16)); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; m.at(0.95).beam([0, R, z], [r * 1.03 * Math.cos(a), R + r * 1.03 * Math.sin(a), z], 0.16, 0.16, false); }
  }
};

// ---------- In the snow
/** Two long runners in the place of wheels, along x, curled up in front. */
const runners = (m: Model, rich: boolean) => {
  for (const z of [-2.3, 2.3]) { m.at(0.95).beam([-9, 0.2, z], [7, 0.2, z], 0.42, 0.4); const k = rich ? 5 : 1; for (let i = 0; i < k; i++) { const p = (t: number): V => [7 + 2.4 * t, 0.2 + 2 * t * t, z]; m.beam(p(i / k), p((i + 1) / k), 0.42, 0.4); } for (const x of rich ? [-7, -2.5, 2, 6] : [-7, 6]) m.at(0.8).beam([x, 0.3, z], [x, 2.3, z], 0.35, 0.35, false); }
  for (const x of [-7, -2.5, 2, 6]) m.at(0.85).beam([x, 2.1, -2.5], [x, 2.1, 2.5], 0.34, 0.34, rich);
};
/** The body of a wagon: its foot is the top of the runners, and its canvas starts 3.9 feet above that. */
const wagonBody = (m: Model, rich: boolean) => {
  m.at(0.98).box(-7.6, 0, -2.6, 7.6, 3.9, 2.6); if (!rich) return;
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) m.at(0.88 + 0.2 * chance(i, 61)).box(-7.7, 0.1 + i * 0.95, s > 0 ? 2.6 : -2.72, 7.7, 0.95 + i * 0.95, s > 0 ? 2.72 : -2.6); for (let i = 0; i < 6; i++) m.at(0.7).box(-7.4 + i * 2.9, -0.3, s > 0 ? 2.7 : -2.9, -7.1 + i * 2.9, 4, s > 0 ? 2.9 : -2.7); }
};
/** A low roof of boughs over a pole, open at one end (+z), for a few men to sleep under. */
const brush = (m: Model, rich: boolean) => {
  const H = 4.3, W = 4.6, D = 4.2;
  for (const s of [-1, 1]) { const q: V[] = [[s * W, -0.2, -D], [s * W, -0.2, D], [0, H, D], [0, H, -D]]; m.at(0.8); if (s > 0) m.quad(q[1], q[0], q[3], q[2]); else m.quad(q[0], q[1], q[2], q[3]); }
  m.at(0.72).tri([W, -0.2, -D], [-W, -0.2, -D], [0, H, -D]).at(0.2).tri([-W, -0.2, D], [W, -0.2, D], [0, H, D]);
  const n = rich ? 46 : 12; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = -D - 0.3 + 2 * (D + 0.3) * ((i + chance(i, 71)) / n), w = (rich ? 0.34 : 1) * (1 + chance(i, 72)), lean = 1.4 * (chance(i, 73) - 0.5); m.at(0.75 + 0.5 * chance(i, 74)).beam([s * (W + 0.25), -0.2, z], [-s * 0.5, H + 0.4 + 0.5 * chance(i, 75), z + lean], 0.3, w, rich); }
};
/** Men asleep on the ground: four blankets and what each has under his head, with their feet to a fire in the middle. */
const bedrolls = (m: Model, rich: boolean) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5 * (chance(i, 81) - 0.5), c = Math.cos(a), s = Math.sin(a), p = (r: number, e: number, y: number): V => [r * c - e * s, y, r * s + e * c], w = 1.15, q = (r0: number, r1: number, h: number, tone: number) => { m.at(tone).quad(p(r0, w, h), p(r1, w, h), p(r1, -w, h), p(r0, -w, h)).at(tone * 0.8).quad(p(r0, -w, h), p(r1, -w, h), p(r1, -w, -0.2), p(r0, -w, -0.2)).quad(p(r1, w, h), p(r0, w, h), p(r0, w, -0.2), p(r1, w, -0.2)).quad(p(r1, -w, h), p(r1, w, h), p(r1, w, -0.2), p(r1, -w, -0.2)).quad(p(r0, w, h), p(r0, -w, h), p(r0, -w, -0.2), p(r0, w, -0.2)); }; q(8, rich ? 13 : 14.6, 0.45, 0.9 + 0.25 * chance(i, 82)); if (rich) q(13.2, 14.6, 0.85, 1.25); } };

// ---------- Soldiers and those who follow them
/** Four soldiers' tents in a line along x, their doors to +z. */
const fourTents = (m: Model, rich: boolean) => {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 12.5, from = m.pos.length;
    if (rich) tent(m, SMALL, true); else { const w = SMALL.w / 2, h = SMALL.h, d = SMALL.d / 2; m.at(0.98).quad([w, -0.2, d], [w, -0.2, -d], [0, h, -d], [0, h, d]).quad([-w, -0.2, -d], [-w, -0.2, d], [0, h, d], [0, h, -d]).at(0.9).tri([-w, -0.2, d], [w, -0.2, d], [0, h, d]).tri([w, -0.2, -d], [-w, -0.2, -d], [0, h, -d]).at(0.13).tri([-1.5, 0, d + 0.06], [1.5, 0, d + 0.06], [0, 5.4, d + 0.06]); }
    for (let k = from; k < m.pos.length; k += 3) m.pos[k] += x;
  }
};
/** A bay of a wall of stakes, eight feet high. */
const stakes = (m: Model, rich: boolean) => {
  if (!rich) { m.at(0.92).box(-6, -0.8, -0.4, 6, 7.3, 0.4, 'b'); return; }
  for (let i = 0; i < 14; i++) { const x = -6 + ((i + 0.5) * 12) / 14, h = 7.1 + 0.5 * (chance(i, 91) - 0.5); m.at(0.82 + 0.3 * chance(i, 92)).lathe([[0.44, -0.8], [0.42, h], [0, h + 0.95]], 6, [0.95, 1.35], x, 0.12 * (chance(i, 93) - 0.5)); }
  m.at(0.6).beam([-6, 5, -0.5], [6, 5, -0.5], 0.3, 0.3);
};
/** A hovel of odd boards under a sloping roof. Its door looks to +z. */
const shanty = (m: Model, rich: boolean) => {
  const W = 6, D = 4.6, hi = 8, lo = 5.6, roof = (x: number, z: number, y = 0): V => [x, lo + ((hi - lo) * (z + D)) / (2 * D) + y, z];
  m.at(0.85).quad([-W, -0.6, D], [W, -0.6, D], roof(W, D), roof(-W, D)).quad([W, -0.6, -D], [-W, -0.6, -D], roof(-W, -D), roof(W, -D)).quad([W, -0.6, D], [W, -0.6, -D], roof(W, -D), roof(W, D)).quad([-W, -0.6, -D], [-W, -0.6, D], roof(-W, D), roof(-W, -D));
  const X = W + 0.7, Z = D + 0.9, r = [roof(-X, Z), roof(X, Z), roof(X, -Z), roof(-X, -Z)], up = r.map(([x, y, z]): V => [x, y + 0.3, z]);
  m.at(1.02).quad(up[0], up[1], up[2], up[3]).at(0.6).quad(r[3], r[2], r[1], r[0]).at(0.8); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(r[i], r[j], up[j], up[i]); }
  m.at(0.14).quad([-1.2, 0, D + 0.05], [1.4, 0, D + 0.05], [1.4, 5.8, D + 0.05], [-1.2, 5.8, D + 0.05]); if (!rich) return;
  for (let i = 0; i < 16; i++) { const x = -W + (i * 2 * W) / 16; if (x > -1.9 && x < 1.3) continue; m.at(0.68 + 0.45 * chance(i, 94)).box(x + 0.04, -0.3, D, x + 0.7, 6.4 + 1.3 * chance(i, 95), D + 0.1, 'kb'); }
  for (let i = 0; i < 11; i++) { const x = -X + (i * 2 * X) / 11, t = 0.72 + 0.5 * chance(i, 96), e = (z: number): V => roof(x + 0.55, z, 0.38); m.at(t).beam(e(Z + 0.3 * chance(i, 97)), e(-Z), 0.16, 1.05); }
};
/** Cloth for a clearing's floor: a carpet, its pattern in two tones. */
const carpet = (m: Model, rich: boolean) => { m.at(1).box(-7, 0, -4.5, 7, 0.14, 4.5, 'b'); if (rich) { for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = -5.4 + i * 1.8, z = -2.9 + j * 1.9, r = 0.55 + 0.2 * ((i + j) % 2); m.at((i + j) % 2 ? 1.35 : 0.65).quad([x - r, 0.19, z], [x, 0.19, z + r], [x + r, 0.19, z], [x, 0.19, z - r]); } for (const s of [-1, 1]) m.at(0.7).quad([-6.7, 0.19, s * 4.1 + 0.15], [6.7, 0.19, s * 4.1 + 0.15], [6.7, 0.19, s * 4.1 - 0.15], [-6.7, 0.19, s * 4.1 - 0.15]); } };
/** A small round tent, on one pole. Its door looks to +z. */
const roundTent = (m: Model, rich: boolean) => {
  const n = rich ? 18 : 12; m.at(1).lathe([[6, -0.2], [5.8, 5], [3, 7.7], [0, 11]], n, [0.9, 1, 1.04]); const z = 5.9; m.at(0.13).tri([-1.5, 0, z + 0.05], [1.5, 0, z + 0.05], [0, 4.9, z]);
  if (rich) { m.at(0.8).lathe([[0.1, 10.7], [0.1, 11.8], [0, 11.8]], 5); for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * TAU, c = Math.cos(a), s = Math.sin(a); m.at(0.7).beam([5.8 * c, 5, 5.8 * s], [7.5 * c, 0.1, 7.5 * s], 0.08, 0.08, false); } }
};

const pick = (from: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => [n, from[n]]));
export const parts: Forms = {
  ...pick(tents, 'tent-small tent-walled tent-store tent-command pavilion pavilion-stripes pavilion-poles canvas-side canvas-stays'),
  ...pick(camp, 'fire-ring fire-ring-broken faggots embers tripod log-seat wash-line washing washing-b horse-line mast crates casks sacks hay lances'),
  ...pick(beasts, 'beast-horse beast-horse-grazing'), ...pick(war, 'wagon wagon-hoops wagon-tilt'), ...pick(altaran, 'stump'), ...pick(shienar.parts, 'brazier'), ...pick(seanchan.parts, 'field-forge'), ...pick(marsh, 'wild-reeds'),
  ...Object.fromEntries(Object.entries(bridgeParts).filter(([n]) => /^banner-(swirl|flame|pole)/.test(n))), ...Object.fromEntries(Object.entries(banners).filter(([n]) => /^banner-(staff|bryne|andor|murandy)/.test(n))),
  'tent-small-mended': mended(SMALL, 3), 'tent-walled-mended': mended(WALLED, 6), 'tent-store-mended': mended(STORE, 9), 'tent-command-mended': mended(COMMAND, 9), 'tent-round': both([12, 11.8, 12], roundTent), 'tent-four': both([45.7, SMALL.h, SMALL.d], fourTents, { stretch: 1.2 }),
  'walk-planks': both([12, 1, 4.9], planks, { stretch: [1.7, 1.3, 3.2] }),
  'hall-canvas': both([64, 25, 64], hall), 'hall-patches': both([64, 25, 64], hallPatches, { keep: 1 }), 'hall-poles': both([66, 25, 66], hallPoles, { keep: 0.5 }), 'hall-curtain': both([16, 9.3, 0.8], curtain, { stretch: [2.6, 1.35, 1.5] }),
  'covered-box': both([6.8, 1.6, 3.8], coveredBox, { stretch: [8, 1.5, 1.5] }), 'lamp-stand': both([1.5, 6.6, 1.5], lampStand), 'chair-arms': both([2.2, 4.1, 2], chair), carpet: both([14, 0.2, 9], carpet, { stretch: 1.6 }),
  'gong-frame': both([6, 7.4, 3.2], gongFrame), 'gong-disc': both([3.5, 5.7, 0.5], gongDisc), 'water-cart': both([13.5, 5.8, 6], waterCart),
  runners: both([18.5, 2.5, 5], runners), 'wagon-body': both([15.4, 4, 5.8], wagonBody), 'shelter-brush': both([10, 5, 9], brush, { stretch: 1.5 }), bedrolls: both([30, 1, 30], bedrolls),
  'stake-wall': both([12, 8, 1], stakes, { stretch: [1.4, 1.2, 1.3] }), shanty: both([13.5, 8.6, 11.5], shanty, { stretch: 1.4 }),
};
