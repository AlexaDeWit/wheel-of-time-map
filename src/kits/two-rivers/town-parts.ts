// Parts for Emond's Field as the story changes it: what it fights with, and what it builds afterwards. From the books: waist-high
// stakes, catapults of heavy timber and thick rope that are taller than a man (TSR 42, 44), a stone as high as a house on the
// Green, carved all over with names (TFoH 49), and tiles in every hue (WH 26). How each is made is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, pitched } from '../roofs';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

/** Twelve feet of sharpened stakes in the ground. They lean outwards, which is +z. */
const stakes = (m: Model, rich: boolean) => {
  const n = rich ? 14 : 9;
  for (let i = 0; i < n; i++) {
    const x = -5.6 + (i * 11.2) / (n - 1), q = i * (rich ? 1 : 2), high = 3 + 0.6 * (chance(q, 3) - 0.5), lean = 0.3 * (chance(q, 5) - 0.5);
    const foot: V = [x, -0.8, -1.3], neck: V = [x + lean, rich ? high - 0.7 : high, 1.2];
    m.at(0.86 + 0.24 * chance(q, 6)).beam(foot, neck, 0.34, 0.34, false);
    if (rich) m.at(1.35).beam(neck, [x + lean * 1.2, high + 0.2, 1.75], 0.2, 0.2);
  }
};
/** A beam with a cup at its end, in a skein of rope, held by a heavy frame. It throws towards +z. */
const catapult = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) {
    m.at(0.85).box(s * 3.1 - 0.5, 0.5, -6.5, s * 3.1 + 0.5, 1.7, 5.5, 'b');
    m.at(0.95).beam([s * 3.1, 1.6, 1.6], [s * 3.1, 9, 1.6], 0.9, 0.9, rich).at(0.9).beam([s * 3.1, 1.4, 5], [s * 3.1, 8, 1.9], 0.6, 0.6, rich);
    if (rich) m.at(0.85).beam([s * 3.1, 1.4, -4.8], [s * 3.1, 6.4, 1.2], 0.5, 0.5);
  }
  for (const z of rich ? [-6, -1.6, 5] : [-6]) m.at(0.82).box(-3.4, 0.6, z - 0.4, 3.4, 1.4, z + 0.4, 'b');
  m.at(1).box(-3.9, 8.3, 1.1, 3.9, 9.5, 2.3); // the beam that stops the arm
  if (rich) m.at(0.7).box(-2.6, 7.7, 0.6, 2.6, 9.2, 1.1); // and its leather pad
  const turns = rich ? 9 : 1; // the skein
  for (let i = 0; i < turns; i++) { const x = rich ? -2.5 + i * 0.62 : 0, r = rich ? 0.85 + 0.15 * chance(i, 4) : 0.9, w = rich ? 0.56 : 5.2; m.at(rich ? 1.15 + 0.2 * chance(i, 7) : 1.2).box(x - w / 2, 2.1 - r, 1.4 - r, x + w / 2, 2.1 + r, 1.4 + r); }
  m.at(1.05).beam([0, 2.1, 1.3], [0, 3.1, -7], 0.75, 0.75, rich);
  m.at(0.9).box(-1.1, 2.8, -8.4, 1.1, 3.5, -6.4).at(0.6).box(-0.8, 3.45, -8.1, 0.8, 3.7, -6.7);
  if (rich) { m.at(0.9).beam([-3.9, 2.2, -5.6], [3.9, 2.2, -5.6], 0.7, 0.7); for (const s of [-1, 1]) for (const a of [0.3, 1.9]) m.at(1).beam([s * 3.9, 2.2 - 1.6 * Math.sin(a), -5.6 - 1.6 * Math.cos(a)], [s * 3.9, 2.2 + 1.6 * Math.sin(a), -5.6 + 1.6 * Math.cos(a)], 0.22, 0.22); }
};
/** Fifteen feet of marble on two steps, with lines of names cut into every side. */
const stone = (m: Model, rich: boolean) => {
  m.at(0.9).box(-5, -0.8, -5, 5, 0.9, 5, 'b').at(0.96).box(-4, 0.9, -4, 4, 1.9, 4, 'b');
  m.at(1).box(-2.9, 1.9, -2.9, 2.9, 15, 2.9, 'b').at(1.05).box(-3.3, 15, -3.3, 3.3, 15.8, 3.3);
  if (!rich) return;
  for (let side = 0; side < 4; side++) {
    const c = Math.cos((side * Math.PI) / 2), s = Math.sin((side * Math.PI) / 2), p = (x: number, y: number): V => [x * c + 2.93 * s, y, -x * s + 2.93 * c];
    for (let row = 0; row < 22; row++) for (let col = 0; col < 2; col++) {
      const y = 2.8 + row * 0.54, x0 = -2.5 + col * 2.6, x1 = x0 + 1.3 + 1 * chance(row + side * 40, col + 2);
      m.at(0.62).quad(p(x0, y), p(x1, y), p(x1, y + 0.2), p(x0, y + 0.2));
    }
  }
};
/** The timbers of a house before it has walls: posts, rails, braces and rafters. */
const frame = (m: Model, rich: boolean) => {
  const W = 17, D = 11, H = 10, R = 20, n = rich ? 6 : 3, k = rich ? 0.5 : 0.7;
  const bar = (a: V, b: V, t = k) => m.beam(a, b, t, t, rich);
  for (let i = 0; i < n; i++) {
    const x = -W + (i * 2 * W) / (n - 1);
    m.at(0.95 + 0.15 * chance(i, 1)); for (const z of [-D, D]) bar([x, 0, z], [x, H, z], k * 1.3);
    if (rich) bar([x, H, -D], [x, H, D]); for (const z of [-D, D]) bar([x, H, z * 1.05], [x, R, 0]);
    if (rich) bar([x, H + 5, -D * 0.5], [x, H + 5, D * 0.5], 0.36);
  }
  m.at(1);
  for (const z of [-D, D]) { if (rich) bar([-W, 0.5, z], [W, 0.5, z]); bar([-W, H, z], [W, H, z]); if (rich) { bar([-W, H / 2, z], [W, H / 2, z], 0.4); for (const s of [-1, 1]) bar([s * W, 0.5, z], [s * (W - 6), H, z], 0.4); } }
  if (rich) for (const x of [-W, W]) { bar([x, 0.5, -D], [x, 0.5, D]); bar([x, H / 2, -D], [x, H / 2, D], 0.4); }
  bar([-W, R, 0], [W, R, 0]);
};
const house = pitched(PANTILE, [9, 20, 30]);

export const townParts: Forms = {
  'stake-hedge': both([12, 4.4, 3.6], stakes, { keep: 0.4 }),
  catapult: both([8, 9.6, 14.2], catapult),
  'name-stone': both([10, 16.6, 10], stone, { stretch: 1.2 }),
  'house-frame': both([35, 20.5, 24], frame, { stretch: 1.3 }),
  'tiles-house': { ...house.bay, stretch: [1.5, 1.7, 1.5] }, 'tiles-house-end': { ...house.end, stretch: [1.5, 1.7, 1.5] },
};
