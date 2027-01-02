// What only Heeth Tower needs: a ramp that can be dropped, and the works that flash its messages. The mirror, the kettle and
// the wooden gallery are those of the other Borderlands.
import { borderland } from '../borderland/parts';
import { mine as shienar } from '../shienar/parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** One bay of a narrow timber ramp along a wall, rising 3 towards +x. y = 0 is the foot of its props, and the walk starts 5 up. */
const RISE = 3, FOOT = 5;
const ramp = (m: Model, rich: boolean) => {
  const at = (x: number) => FOOT + ((x + 5) / 10) * RISE;
  for (let i = 0, n = rich ? 10 : 1; i < n; i++) { // planks, each a step up
    const a = -5 + (i * 10) / n, b = a + 10 / n, g = rich ? 0.05 : 0, y0 = at(a), y1 = at(b);
    m.at(rich ? 0.92 + 0.18 * chance(i, 4) : 1).quad([a + g, y0, 4.4], [b - g, y1, 4.4], [b - g, y1, 0], [a + g, y0, 0]).at(0.7).quad([a + g, y0 - 0.4, 4.4], [b - g, y1 - 0.4, 4.4], [b - g, y1, 4.4], [a + g, y0, 4.4]).at(0.45).quad([a + g, y0 - 0.4, 0], [b - g, y1 - 0.4, 0], [b - g, y1 - 0.4, 4.4], [a + g, y0 - 0.4, 4.4]);
  }
  for (const x of [-3.6, 3.6]) m.at(0.85).beam([x, 0.3, 0.2], [x, at(x) - 0.5, 4], 0.5, 0.5, rich).beam([x, at(x) - 0.65, 0], [x, at(x) - 0.65, 4.5], 0.45, 0.5, rich);
  if (rich) { for (const x of [-3.6, 3.6]) m.at(1.3).box(x - 0.45, 0, 0, x + 0.45, 0.8, 0.5, 'k').box(x - 0.45, at(x) - 1.1, 0, x + 0.45, at(x) - 0.3, 0.4, 'k'); m.at(1).beam([-5, at(-5) + 0.15, 4.25], [5, at(5) + 0.15, 4.25], 0.35, 0.3); }
};
const dropRamp: Form = { size: [10, FOOT + RISE, 4.6], stretch: 1.35, keep: 0.5, fine: (m) => ramp(m, true), plain: (m) => ramp(m, false) };

/** The same, out of flat strips. */
const frame = (m: Model) => {
  const strip = (a: V, b: V, w: V) => { const [p, q, r, t] = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([v, s]) => (v as V).map((n, i) => n + (s as number) * w[i]) as unknown as V); m.at(1).quad(p, q, r, t).quad(r, q, p, t); };
  const on = (a: number, r: number, y: number): V => [r * Math.sin(a), y, r * Math.cos(a)];
  for (let i = 0; i < 6; i++) strip(on((i / 6) * 6.2832, 11, 0.5), on(((i + 1) / 6) * 6.2832, 11, 0.5), [0, 0.45, 0]);
  m.at(0.95).lathe([[1.2, 0], [0.9, 18.4]], 3);
  for (let k = 0; k < 3; k++) { const a = (k - 1) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a), q = (x: number, y: number, z: number): V => [x * c + z * s, y, -x * s + z * c], across: V = [0.28 * c, 0, -0.28 * s]; for (const u of [-1, 1]) { strip(q(u * 6.6, 0.8, 8.4), q(u * 6.6, 13, 8.4), across); strip(q(0, 15.6, 0), q(u * 6.6, 12.6, 8.4), [0, 0.22, 0]); } strip(q(-6.6, 13, 8.4), q(6.6, 13, 8.4), [0, 0.25, 0]); }
};
/** The frame that carries the mirrors: a ring to push it round on, a mast, and arms. Its hub is at the origin. */
const works = (m: Model, rich: boolean) => {
  if (!rich) { frame(m); return; }
  const n = rich ? 24 : 8, R = 11, p = (a: number, r: number, y: number): [number, number, number] => [r * Math.sin(a), y, r * Math.cos(a)];
  for (let i = 0; i < n; i++) m.at(0.85).beam(p((i / n) * 6.2832, R, 0.5), p(((i + 1) / n) * 6.2832, R, 0.5), 0.9, 0.9, false);
  m.at(1).lathe(rich ? [[1.9, 0], [1.9, 1.2], [1, 1.8], [0.8, 17], [1.3, 17.4], [1.3, 18.2], [0, 18.6]] : [[1.5, 0], [0.9, 2], [0.9, 18], [0, 18.6]], rich ? 10 : 5);
  for (let k = 0; k < 3; k++) { // one arm for each way that a message can go
    const a = (k - 1) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a), q = (x: number, y: number, z: number): [number, number, number] => [x * c + z * s, y, -x * s + z * c];
    m.at(1); for (const u of [-1, 1]) { m.beam(q(u * 6.6, 0.8, 8.4), q(u * 6.6, 13, 8.4), 0.55, 0.55, rich).beam(q(0, 15.6, 0), q(u * 6.6, 12.6, 8.4), 0.45, 0.45, false); if (rich) m.beam(q(u * 1.4, 1, 0.6), q(u * 6.6, 1, 8.4), 0.5, 0.5, false).beam(q(u * 6.6, 1, 2.4), q(u * 6.6, 8, 8.4), 0.35, 0.35, false); }
    m.at(1.15).beam(q(-6.6, 13, 8.4), q(6.6, 13, 8.4), 0.5, 0.5, rich);
    if (rich) m.at(0.9).beam(q(-6.6, 7.1, 8.4), q(-5.2, 7.1, 8.4), 0.4).beam(q(5.2, 7.1, 8.4), q(6.6, 7.1, 8.4), 0.4);
  }
};
const signalWorks: Form = { size: [24, 18.6, 24], stretch: 1.45, keep: 0.5, fine: (m) => works(m, true), plain: (m) => works(m, false) };
/** The lamps that take the place of the sun: a shelf of them in front of each mirror. */
const lampShelf: Form = { size: [6, 3, 1.6], stretch: 1.3, fine: (m) => { m.at(0.8).box(-3, 0, -0.8, 3, 0.25, 0.8); for (let i = 0; i < 4; i++) { const x = -2.25 + i * 1.5; m.at(1).lathe([[0.5, 0.25], [0.3, 0.5], [0.3, 0.8], [0.55, 0.9]], 7, undefined, x, 0).at(1.1).lathe([[0.55, 2.2], [0.2, 2.8], [0, 3]], 7, undefined, x, 0); for (const s of [-1, 1]) m.at(0.9).beam([x + s * 0.48, 0.9, 0], [x + s * 0.48, 2.2, 0], 0.08); } }, plain: (m) => { m.at(0.85).box(-3, 0, -0.8, 3, 0.9, 0.8); for (let i = 0; i < 4; i++) { const x = -2.25 + i * 1.5; m.at(1.1).lathe([[0.3, 0.8], [0.5, 2.2], [0, 3]], 4, undefined, x, 0); } } };

export const watch: Forms = { 'drop-ramp': dropRamp, 'signal-works': signalWorks, 'lamp-shelf': lampShelf, hoarding: borderland.hoarding, mirror: shienar.mirror, kettle: shienar.kettle };
