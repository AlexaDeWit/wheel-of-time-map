// What only Taren Ferry needs. From the books: a landing like a bridge that goes nowhere but to the ferryboat, massive posts
// at its end, ropes as thick as a wrist, a barge with high sides and a ramp at both ends, and houses on high redstone.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const both = (size: Form['size'], stretch: Form['stretch'], make: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => make(m, true), plain: (m) => make(m, false) });

/** The edge of a river: turf above, then mud and stones down to the water. Its top is 6 up at the back. */
function bank(m: Model, rich: boolean) {
  const line: [number, number, number][] = rich ? [[-8, 6, 1.05], [-4.5, 5.8, 1], [-1.6, 4.6, 0.86], [1.5, 2.7, 0.72], [4.6, 1, 0.66], [8, -0.8, 0.6]] : [[-8, 6, 1.02], [-3, 5.3, 0.8], [8, -0.8, 0.66]], n = rich ? 10 : 2;
  const p = (i: number, k: number): V => { const [z, y] = line[k], soft = !rich || i === 0 || i === n || k === 0 ? 0 : chance(i, k + 40) - 0.5; return [-15 + (30 * i) / n, y + soft * 0.5, z + soft * 1.6]; };
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) m.at(line[k][2] * (rich ? 0.94 + 0.12 * chance(i, k) : 1)).quad(p(i, k), p(i + 1, k), p(i + 1, k - 1), p(i, k - 1));
  const last = line.length - 1, foot = (i: number, k: number): V => [p(i, k)[0], -0.8, p(i, k)[2]];
  for (let k = 1; k <= last; k++) m.at(0.7).quad(foot(0, k - 1), foot(0, k), p(0, k), p(0, k - 1)).quad(foot(n, k), foot(n, k - 1), p(n, k - 1), p(n, k));
  m.at(0.7).quad(foot(n, 0), foot(0, 0), p(0, 0), p(n, 0)); // its two ends and its back
  if (!rich) return;
  for (let i = 0; i < 16; i++) { const x = -14 + 28 * chance(i, 50), t = chance(i, 51), z = -0.5 + 7 * t, y = 3.9 - 4.2 * t, r = 0.4 + 0.8 * chance(i, 52); m.at(0.55 + 0.2 * chance(i, 53)).lathe([[r, y - 0.5], [r * 0.9, y + r * 0.4], [0, y + r * 0.75]], 6, undefined, x, z); }
  for (let i = 0; i < 40; i++) { const x = -14.4 + 28.8 * chance(i, 54), z = 3.5 + 3.4 * chance(i, 55), y = 1.4 - (z - 3.5) * 0.5, h = 1.6 + 2 * chance(i, 56); m.at(0.95 + 0.3 * chance(i, 57)).beam([x, y - 0.3, z], [x + 0.5 * (chance(i, 58) - 0.5), y + h, z + 0.3], 0.1, 0.16, false); }
}
/** Ten feet of the landing, along x: planks on beams on piles. y = 0 is the water. */
function stage(m: Model, rich: boolean) {
  const e = 5, w = 11;
  if (!rich) { m.at(0.97).box(-e, 4.5, -w, e, 5.2, w, 'lr').at(0.7).box(-e, 3.6, -w + 0.6, e, 4.5, w - 0.6, 'lrt'); for (const z of [-9.4, -3.2, 3.2, 9.4]) m.at(0.72).box(-0.6, -2, z - 0.6, 0.6, 4.4, z + 0.6, 'tb'); return; }
  for (let i = 0; i < 10; i++) { const a = -e + i, s = 0.5 * (chance(i, 60) - 0.5); m.at(0.9 + 0.2 * chance(i, 61)).box(a + 0.04, 4.72, -w + s, a + 0.96, 5.12 + 0.1 * chance(i, 62), w + s * 0.7); }
  for (const z of [-9.4, -3.2, 3.2, 9.4]) { m.at(0.68).box(-e, 3.7, z - 0.45, e, 4.7, z + 0.45, 'lrt'); m.at(0.78).lathe([[0.72, -2], [0.66, 3.9]], 9, undefined, 0, z).at(0.5).lathe([[0.74, -0.2], [0.75, 0.9]], 9, undefined, 0, z); }
  m.at(0.72).box(-0.5, 3, -w + 0.4, 0.5, 3.8, w - 0.4); for (const s of [-1, 1]) m.at(0.66).beam([0.6, 0.6, s * 9.2], [0.6, 3.4, s * 3.4], 0.5, 0.35);
  for (const s of [-1, 1]) m.at(1.02).box(-e, 5.1, s > 0 ? w - 0.9 : -w + 0.3, e, 5.7, s > 0 ? w - 0.3 : -w + 0.9, 'lrb');
}
const SIDE = 7.3, DECK = 1.3, RAIL = 5.7, END = 22;
/** The barge. It lies along z: the ramp at -z is down on the landing, and the one at +z is up and shuts that end. */
function barge(m: Model, rich: boolean) {
  for (const s of [-1, 1]) {
    const x = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number], [o0, o1] = x(SIDE - 0.35, SIDE);
    if (rich) for (let j = 0; j < 7; j++) { const y = -1 + j * 0.93, lap = 0.07 * (j % 2); m.at(0.82 + 0.16 * chance(j, 70 + s) + 0.03 * j).box(s > 0 ? o0 : o0 - lap, y, -END, s > 0 ? o1 + lap : o1, y + 0.89, END); }
    else m.at(0.94).box(o0, -1, -END, o1, RAIL - 0.2, END, 'bt');
    const [r0, r1] = x(SIDE - 0.7, SIDE + 0.3); m.at(1.08).box(r0, RAIL - 0.25, -END - 0.3, r1, RAIL + 0.1, END + 0.3, rich ? '' : 'b');
    if (rich) for (let i = 0; i < 10; i++) { const z = -END + 0.8 + (i * (2 * END - 1.6)) / 9, [a, b] = x(SIDE - 0.9, SIDE - 0.35), [c, d] = x(SIDE, SIDE + 0.25); m.at(0.72).box(a, DECK, z - 0.28, b, RAIL - 0.25, z + 0.28).at(0.76).box(c, -1, z - 0.22, d, RAIL - 0.25, z + 0.22); }
  }
  if (rich) for (let i = 0; i < 44; i++) m.at(0.86 + 0.22 * chance(i, 72)).box(-SIDE + 0.35, DECK - 0.25, -END + i + 0.03, SIDE - 0.35, DECK + 0.05 * chance(i, 73), -END + i + 0.97, 'lrb');
  else m.at(0.97).quad([-SIDE, DECK, END], [SIDE, DECK, END], [SIDE, DECK, -END], [-SIDE, DECK, -END]);
  m.at(0.7).box(-SIDE, -1, -END - 0.2, SIDE, DECK, -END, 'b').box(-SIDE, -1, END, SIDE, DECK, END + 0.2, 'b');
  const ramp = (a: V, b: V) => { // planks side by side, from its hinge a to its lip b
    const n = rich ? 7 : 1, one = (2 * SIDE - 1.4) / n;
    for (let i = 0; i < n; i++) { const x = -SIDE + 0.7 + (i + 0.5) * one; m.at(rich ? 0.9 + 0.2 * chance(i, 74) : 1).beam([x, a[1], a[2]], [x, b[1], b[2]], 0.4, one - (rich ? 0.07 : 0)); }
    if (rich) for (const t of [0.2, 0.55, 0.9]) { const y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; m.at(0.7).beam([-SIDE + 0.8, y + 0.26, z], [SIDE - 0.8, y + 0.26, z], 0.3, 0.45); }
  };
  ramp([0, DECK, -END], [0, 5.35, -END - 8.4]); ramp([0, DECK, END - 0.4], [0, RAIL + 1.9, END + 0.9]);
}
/** One guide rope, from the post at -z out over the river, until it sinks. */
function rope(m: Model, rich: boolean) {
  const L = 100, n = rich ? 90 : 9, p = (i: number): V => { const t = i / n, far = Math.max(0, t - 0.5) / 0.5; return [0, 6.1 - 1.1 * Math.sin(Math.min(1, t * 2) * Math.PI) * 0.4 - 6.3 * far * far, -L / 2 + t * L]; };
  for (let i = 0; i < n; i++) m.at(rich ? (i % 2 ? 0.84 : 1.1) : 0.97).beam(p(i), p(i + 1), i % 2 ? 0.42 : 0.5, i % 2 ? 0.5 : 0.42, false);
}
/** A flight of steps up to a door 7 over the street, between low walls. Its top is at z = 0. */
function stoop(m: Model, rich: boolean) {
  const n = rich ? 11 : 4, H = 7, out = 9, flat = 3;
  for (let i = 0; i < n; i++) { const y = H - (i * H) / n, z = flat + (i * (out - flat)) / n; m.at(1.05).box(-2.7, -1, i ? z - 0.1 : 0, 2.7, y, z + (out - flat) / n - (i === n - 1 ? 0 : 0.02), 'bklr'); if (rich) m.at(0.72).slab(-2.7, y - 0.22, z + (out - flat) / n - 0.02, 2.7, y - 0.12, z + (out - flat) / n + 0.02); }
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [2.7, 3.6] : [-3.6, -2.7], steps = rich ? 4 : 2; for (let k = 0; k < steps; k++) { const z0 = k ? flat + ((k - 1) * (out - flat)) / (steps - 1) : 0, z1 = flat + (k * (out - flat)) / (steps - 1), y = H + 0.9 - (k ? ((k - 0.35) * H) / (steps - 1) : 0); m.at(0.95).box(a, -1, z0, b, y, z1, 'bk').at(1.1).box(a - 0.12, y, z0, b + 0.12, y + 0.25, z1 + 0.1, 'bk'); } }
}

export const ferryParts: Forms = {
  /** A river. Unlike a town's strip of water, it still runs when the people have gone. */
  'wild-river': { size: [1, 1, 1], stretch: Infinity, ...(() => { const make = (m: Model) => m.at(1).quad([-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5]); return { fine: make, plain: make }; })() },
  'terrace-bank': both([30, 6.8, 16], [1.4, 1.2, 1.4], bank),
  'landing-stage': both([10, 5.7, 22], 1.25, stage),
  /** A post of the landing, and the turns of rope round it. */
  'ferry-post': both([2.6, 12, 2.6], 1.3, (m, rich) => { m.at(0.92).lathe([[1.2, -2], [1.1, 10.6], [0.7, 11.4], [0, 12]], rich ? 12 : 6, [0.9, 1.1, 1.2]); if (!rich) return; m.lathe([[1.16, 3.4], [1.22, 3.5], [1.22, 4], [1.14, 4.1]], 12, [0.4]); }),
  'post-lashing': { size: [3, 2.8, 3], stretch: 1.3, plain: (m) => m.at(0.96).lathe([[1.28, 0.1], [1.28, 2.7]], 7), fine: (m) => { for (let i = 0; i < 6; i++) m.lathe([[1.1, i * 0.45], [1.42, 0.22 + i * 0.45], [1.1, 0.45 + i * 0.45]], 12, [i % 2 ? 1.1 : 0.9, i % 2 ? 1 : 0.8]); } },
  'ferry-rope': both([0.6, 6.6, 100], [2, 1.2, 1.2], rope),
  'ferry-barge': both([15.2, 8.6, 54], 1.15, barge),
  /** Brackets for three torches down each side, and the torches. */
  'ferry-irons': { size: [15.8, 4, 34], stretch: 1.15, keep: 0.8, plain: (m) => { for (const s of [-1, 1]) for (const z of [-16, 0, 16]) { const x = s * (SIDE + 0.45); m.at(0.7).box(x - 0.16, 4.2, z - 0.16, x + 0.16, 8.2, z + 0.16, 'b'); } }, fine: (m) => { for (const s of [-1, 1]) for (const z of [-16, 0, 16]) { const x = s * (SIDE + 0.45); m.at(1).box(x - 0.1, 4.2, z - 0.1, x + 0.1, 5.9, z + 0.1).lathe([[0.14, 5.7], [0.3, 6.1], [0.3, 6.25]], 7, undefined, x, z).at(0.7).lathe([[0.1, 5.4], [0.15, 7.4], [0.24, 7.6], [0.2, 8.1], [0, 8.2]], 6, [0.9, 0.8, 0.5, 0.5], x, z); } } },
  'steps-stoop': both([7.2, 8, 9], 1.3, stoop),
  /** For the inn's sign: a flat boat with its ramp up, and two men who pull on a rope. */
  'emblem-barge': { size: [2.6, 1.9, 0.2], stretch: 1.2, fine: (m) => { m.at(1).plate([[-1, 0.38], [0.95, 0.38], [1.2, 0.95], [-1.2, 0.95]], 0, 0.14).at(0.75).plate([[-1.12, 0.72], [1.12, 0.72], [1.15, 0.8], [-1.15, 0.8]], 0.14, 0.17); for (const x of [-0.45, 0.3]) m.at(1.15).plate([[x - 0.15, 0.95], [x + 0.13, 0.95], [x + 0.24, 1.48], [x - 0.02, 1.5]], 0, 0.11).plate([[x + 0.03, 1.5], [x + 0.25, 1.5], [x + 0.25, 1.74], [x + 0.03, 1.74]], 0, 0.13); m.at(0.6).plate([[-1.25, 1.24], [1.25, 1.36], [1.25, 1.42], [-1.25, 1.3]], 0.1, 0.16); }, plain: (m) => m.at(1).quad([-1, 0.38, 0.14], [0.95, 0.38, 0.14], [1.2, 0.95, 0.14], [-1.2, 0.95, 0.14]).quad([-0.5, 0.95, 0.12], [0.4, 0.95, 0.12], [0.5, 1.6, 0.12], [-0.45, 1.6, 0.12]) },
  'emblem-river': { size: [2.6, 0.6, 0.2], stretch: 1.2, fine: (m) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5, y = 0.12 + k * 0.2; m.at(1.1 - 0.15 * ((i + k) % 2)).plate([[x - 0.27, y - 0.1], [x + 0.27, y - 0.1], [x + 0.2, y + 0.05], [x, y + 0.13], [x - 0.2, y + 0.05]], 0, 0.16 - 0.04 * k); } }, plain: (m) => m.at(1).quad([-1.25, 0.02, 0.15], [1.25, 0.02, 0.15], [1.25, 0.42, 0.15], [-1.25, 0.42, 0.15]) },
};
