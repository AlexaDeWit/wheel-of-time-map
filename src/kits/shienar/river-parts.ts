// What the docks of Medo need: small stout ships with two masts and a lantern at the head of each, booms with a canvas cradle for
// horses, and rowing boats (TGH 12). How each is made is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { deckAt, keel, planks, rail, type Hull } from '../mayener/ship-parts';
import { parts as saldaea } from '../saldaean/parts';

const SHIP: Hull = { long: 60, beam: 20, deep: 15 }, BOAT: Hull = { long: 17, beam: 5.2, deep: 2.6 };
/** Where her masts stand, how high they go over the keel, and where their yards hang. */
export const MASTS = [[-10, 56], [13, 50]] as const, DECK = 0.66 * 15, WATERLINE = 4.6;
const masts = (m: Model, rich: boolean) => {
  for (const [z, top] of MASTS) {
    m.at(0.95).lathe(rich ? [[0.62, 8], [0.55, 26], [0.34, top - 1], [0.5, top - 0.8], [0.5, top - 0.3], [0, top - 0.3]] : [[0.6, 8], [0.34, top]], rich ? 8 : 4, undefined, 0, z);
    for (const [y, half] of [[top * 0.52, 11], [top * 0.8, 7.6]] as const) { m.at(0.85).beam([-half, y, z + 0.8], [half, y, z + 0.8], 0.42, 0.42, rich); }
    m.at(0.45); for (const s of [-1, 1]) for (const d of rich ? [-3, 0, 3] : [0]) m.beam([0, top * 0.86, z], [s * 9.3, 15, z + d - 1], rich ? 0.12 : 0.2, rich ? 0.12 : 0.2, false);
  }
  if (rich) m.at(0.45).beam([0, MASTS[1][1] * 0.95, 13], [0, 20, 33], 0.14, 0.14, false).beam([0, 54, -10], [0, 47, 13], 0.12, 0.12, false).beam([0, 54, -10], [0, 19, -29], 0.12, 0.12, false);
  else m.at(0.45).tri([0, 53, -10], [0, 19, -29], [0, 20, -28.4]).tri([0, 53, -10], [0, 20, -28.4], [0, 19, -29]);
  m.at(0.95).beam([0, 15.5, 25], [0, 20, 35.5], 0.7, 0.7, rich);
};
/** Sails rolled up along the yards, tied every few feet. */
const sails = (m: Model, rich: boolean) => {
  for (const [z, top] of MASTS) for (const [y, half] of [[top * 0.52, 10.4], [top * 0.8, 7]] as const) {
    const n = rich ? 14 : 2, k = rich ? 6 : 4, r = (i: number) => (0.5 + 0.65 * Math.sin((Math.PI * i) / n)) * (rich && i % 2 ? 1.1 : 0.92), p = (i: number, j: number): V => { const a = (j / k) * Math.PI * 2; return [-half + (2 * half * i) / n, y - 0.5 + r(i) * Math.cos(a), z + 0.9 + r(i) * 0.9 * Math.sin(a)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.at(0.92 + 0.1 * (i % 2)).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1));
    for (let j = 1; j < k - 1; j++) m.at(0.8).tri(p(0, 0), p(0, j + 1), p(0, j)).tri(p(n, 0), p(n, j), p(n, j + 1));
  }
};
const hull = (m: Model, rich: boolean) => {
  planks(m, SHIP, [0, 1], rich ? 20 : 7, rich ? 9 : 2, { strakes: rich, inside: true });
  deckAt(m, SHIP, 0.66, rich ? 20 : 3, 1.05);
  if (!rich) return;
  rail(m, SHIP, 1, 12, 0.6); rail(m, SHIP, 0.72, 10, 0.42); keel(m, SHIP, 6, 0.7);
  m.at(0.5).box(-3.4, DECK, -2.5, 3.4, DECK + 1, 6, 'b').at(1.1).box(-2.9, DECK + 1, -2, 2.9, DECK + 1.15, 5.5, 'b'); // the hatch
  m.at(0.95).box(-6.2, DECK, -26, 6.2, DECK + 5.2, -17, 'b').at(1.1).box(-6.6, DECK + 5.2, -26.4, 6.6, DECK + 5.7, -16.6).at(0.4).box(-1.4, DECK + 0.3, -17, 1.4, DECK + 4.6, -16.9, 'kb'); // the cabin
  m.at(0.85).beam([0, 1, -30.6], [0, DECK + 5.5, -30.8], 0.5, 2.2).beam([0, DECK + 6.6, -30], [0, DECK + 7.4, -22], 0.4);
};
/** A post with a long arm, its rope run out over the end. What it lifts hangs at the end of the arm: see REACH. */
export const REACH = 17, LIFT = 24;
const boom = (m: Model, rich: boolean) => {
  m.at(0.9).lathe([[0.9, -1], [0.7, 12], [0.55, 26], [0, 26]], rich ? 9 : 5); m.at(1).beam([0, 8, 0], [0, LIFT + 1, REACH], 0.8, 0.7);
  m.at(0.45).beam([0, 25.5, 0], [0, LIFT + 1, REACH], 0.18, 0.18, false).beam([0, LIFT + 0.6, REACH], [0, 18, REACH], 0.2, 0.2, false).beam([0.2, 25.5, 0], [0.2, 3.4, -3.6], 0.18, 0.18, false);
  if (rich) { m.at(0.7).box(-0.4, LIFT - 0.6, REACH - 0.5, 0.4, LIFT + 0.6, REACH + 0.5).box(-0.35, 17.6, REACH - 0.4, 0.35, 18.7, REACH + 0.4); for (const s of [-1, 1]) m.at(0.85).box(s * 1.9 - 0.2, 0, -5, s * 1.9 + 0.2, 3.8, -2.4, 'b').beam([s * 2.2, 1.5, -3.6], [s * 2.2, 4.9, -3.6], 0.22, 0.22); for (const a of [0, 1, 2, 3]) m.at(0.8).beam([2.6 * Math.cos(a * 1.57 + 0.78), 0, 2.6 * Math.sin(a * 1.57 + 0.78)], [0, 5, 0], 0.4, 0.4); }
  m.at(1.05).beam([-2.4, 3, -3.6], [2.4, 3, -3.6], 0.8, 0.8, rich);
};
/** A band of canvas under a horse's belly, and the ropes that draw it together 9 feet over her feet. She faces along +z. */
const cradle = (m: Model, rich: boolean) => {
  const n = rich ? 12 : 4, p = (i: number): [number, number] => { const a = Math.PI * (i / n); return [-1.35 * Math.cos(a), 4.9 - 2.25 * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const [x0, y0] = p(i), [x1, y1] = p(i + 1), q: V[] = [[x0, y0, -1.9], [x1, y1, -1.9], [x1, y1, 1.5], [x0, y0, 1.5]]; m.at(rich ? 0.95 + 0.1 * (i % 2) : 1).quad(q[0], q[1], q[2], q[3]).at(0.8).quad(q[2], q[1], q[0], q[3]); }
  for (const s of [-1, 1]) for (const z of [-1.9, 1.5]) m.at(0.5).beam([s * 1.35, 4.9, z], [0, 9.6, 0], rich ? 0.13 : 0.18, rich ? 0.13 : 0.18, false);
};
const rowboat = (m: Model, rich: boolean) => {
  planks(m, BOAT, [0, 1], rich ? 12 : 4, rich ? 5 : 1, { strakes: rich, inside: true }); deckAt(m, BOAT, 0.3, rich ? 8 : 2, 0.7);
  for (const z of rich ? [-4.6, -0.8, 3] : [-0.8]) m.at(1.1).box(-2.3, 1.5, z - 0.45, 2.3, 1.7, z + 0.45, rich ? '' : 'b');
  for (const s of [-1, 1]) for (const z of rich ? [-3, 1] : [-1]) m.at(1).beam([s * 0.9, 2.9, z], [s * 7.4, 0.5, z - 1.4], 0.16, 0.16, false);
};
/** Six pikes held up in a boat. */
const pikes = (m: Model, rich: boolean) => { for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * 0.9, z = -4.4 + i * 1.5, t = 0.3 * (chance(i, 2) - 0.5); m.at(1).beam([x, 0, z], [x + t, rich ? 14.5 : 15.9, z + t], 0.17, 0.17, false); if (rich) m.at(1.5).beam([x + t, 14.4, z + t], [x + t, 15.9, z + t], 0.3, 0.1, false); } };
/** A torch on a tall post, in an iron basket. Its flame is a light of its own, at 8.8. */
const torch = (m: Model, rich: boolean) => { m.at(0.8).beam([0, -1, 0], [0, 8.3, 0], 0.45, 0.45, false).at(0.45).lathe([[0.28, 8], [0.55, 8.9], [0.45, 8.9], [0, 8.3]], rich ? 8 : 4); if (rich) m.at(0.6).beam([-0.9, 0.1, 0], [0, 2.4, 0], 0.25).beam([0.9, 0.1, 0], [0, 2.4, 0], 0.25); };
/** Courses of great squared stones along the water, on a wall that stands without them. */
const quay = (m: Model) => { for (let j = 0; j < 3; j++) { let x = -20; for (let i = 0; x < 19.9; i++) { const w = Math.min(20 - x, 3.6 + 3 * chance(i, j + 4)); m.at(0.9 + 0.2 * chance(i, j)).slab(x + 0.07, j * 2.6 + 0.06, 0, x + w - 0.07, j * 2.6 + 2.5, 0.25 + 0.15 * chance(i, j + 9)); x += w; } } };
const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.3, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
export const river: Forms = {
  'beast-horse': saldaea['beast-horse'], 'terrace-glacis': saldaea['terrace-glacis'],
  'river-ship': both([20, 19, 64], hull, { keep: 0.6 }), 'river-masts': both([22, 56, 66], masts, { keep: 0.4 }), 'river-sails': both([21, 46, 26], sails),
  boom: both([5, 26, 23], boom, { keep: 0.5 }), 'canvas-cradle': both([2.7, 9.6, 3.6], cradle), pikes: both([2, 15.9, 8], pikes, { keep: 0.4 }), torch: both([1.8, 8.9, 1.1], torch), 'quay-stones': { size: [40, 7.8, 0.4], stretch: 1.35, fine: quay, plain: 'bare' },
  rowboat: both([15, 3, 17.5], rowboat, { keep: 0.4 }),
};
