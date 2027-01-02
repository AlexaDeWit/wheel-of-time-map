// Everything that Shadar Logoth is put together from. Its walls and domes are in shell.ts, the rest in stone-parts.ts.
import type { Form, Forms } from '../format';
import type { Model, V } from '../model';
import { parts as ogier } from '../ogier/parts';
import { BAY, DOOR, FALLS, HACKED, HALF, ONION, ROUND, SHARD, STOREY, STUB, TALL, TAU, TORN, THICK, WINDOW, domeForm, pierced, wall } from './shell';
import { rotunda } from './rotunda-parts';
import { husks } from './nameless';
import { stones } from './stone-parts';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.6, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** A square floor with a round hole in it: what a dome stands on. */
const collar = (m: Model, rich: boolean) => { const n = rich ? 40 : 8, S = 36, R = 31, p = (i: number, y: number, out: boolean): V => { const a = ((i % n) / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = out ? S / Math.max(Math.abs(c), Math.abs(s)) : R; return [k * c, y, -k * s]; }; for (let i = 0; i < n; i++) m.at(1).quad(p(i, 2, false), p(i, 2, true), p(i + 1, 2, true), p(i + 1, 2, false)).at(0.6).quad(p(i + 1, 0, false), p(i + 1, 0, true), p(i, 0, true), p(i, 0, false)).at(0.95).quad(p(i, 0, true), p(i + 1, 0, true), p(i + 1, 2, true), p(i, 2, true)).at(0.7).quad(p(i + 1, 0, false), p(i, 0, false), p(i, 2, false), p(i + 1, 2, false)); };
/** The ring of windows that a dome stands on. Hollow. */
const ring = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 12, k = rich ? 48 : 12; m.at(1).lathe(rich ? [[33, 0], [33, 1.4], [32, 1.4], [32, 11.6], [33.4, 12.6], [33.4, 14], [29, 14], [29, 0]] : [[32.4, 0], [34.5, 14], [26, 14], [29, 0]], k, rich ? [1.05, 1.1, 0.97, 0.8, 1.06, 1.06, 0.68] : [0.97, 1.05, 0.68]);
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, f = (u: number, y: number, o: number): V => { const r = 32 * Math.cos(Math.PI / k) + (rich ? 0 : 0.2) + o; return [r * Math.cos(a) - u * Math.sin(a), y, -(r * Math.sin(a) + u * Math.cos(a))]; }; if (!rich) { if (i % 2) continue; m.at(0.3).quad(f(-1.5, 3, 0.2), f(1.5, 3, 0.2), f(1.5, 9, 0.2), f(-1.5, 9, 0.2)); continue; } m.at(0.22).quad(f(-1.5, 2.8, 0.1), f(1.5, 2.8, 0.1), f(1.5, 8, 0.1), f(-1.5, 8, 0.1)).tri(f(-1.5, 8, 0.1), f(1.5, 8, 0.1), f(0, 10.2, 0.1)); for (const s of [-1, 1]) m.at(1.1).quad(f(s * 2.6 - 0.5, 1.4, 0.5), f(s * 2.6 + 0.5, 1.4, 0.5), f(s * 2.6 + 0.5, 11.6, 0.5), f(s * 2.6 - 0.5, 11.6, 0.5)); }
};
/** A post of squared stone on a corner, `to` high. */
const post = (to: number) => (m: Model, rich: boolean) => { const r = 2.7, n = rich ? 9 : 1, h = to < STOREY ? to : STOREY; for (let k = 0; k < n; k++) { const o = rich && k % 2 ? 0.15 : 0.35; m.at(rich ? 0.96 + 0.1 * (k % 2) : 1).box(-r - o, k ? (h * k) / n : -1, -r - o, r + o, (h * (k + 1)) / n, r + o, k === n - 1 ? 'b' : 'bt'); } if (to < STOREY) m.at(0.9).beam([-1, h - 0.5, -0.6], [1.4, h + 1.8, 0.7], 2.6, 3); else if (rich) m.at(1.1).box(-r - 1.2, h - 2, -r - 1.2, r + 1.2, h, r + 1.2); };
/** A floor or a roof with a ragged edge towards +x. */
const torn = (m: Model, rich: boolean) => { const n = rich ? 12 : 4, e = (i: number) => 12 - (rich ? 9 : 7) * (0.5 + 0.5 * Math.sin(i * (rich ? 1.9 : 2.4) + 0.5)); for (let i = 0; i < n; i++) { const z0 = -12 + (24 * i) / n, z1 = z0 + 24 / n, a = e(i), b = e(i + 1); m.at(0.98).quad([-12, 2, z1], [b, 2, z1], [a, 2, z0], [-12, 2, z0]).at(0.58).quad([-12, 0, z0], [a, 0, z0], [b, 0, z1], [-12, 0, z1]).at(1.05).quad([b, 0, z1], [a, 0, z0], [a, 2, z0], [b, 2, z1]); } m.at(0.9).quad([-12, 0, 12], [e(n), 0, 12], [e(n), 2, 12], [-12, 2, 12]).quad([e(0), 0, -12], [-12, 0, -12], [-12, 2, -12], [e(0), 2, -12]); };
/** Broad steps, for any length along x. They come down towards +z. */
const steps = (m: Model, rich: boolean) => { const n = rich ? 12 : 4; for (let i = 0; i < n; i++) { const y = (9 * (n - i)) / n, z = -9 + (18 * (i + 1)) / n; m.at(rich ? 0.96 + 0.1 * chanceOf(i) : 1).box(-20, -1, z - 18 / n, 20, y, z, 'bk'); } };
const chanceOf = (i: number) => (i * 7) % 5 / 5;
/** A balcony that runs along a hall: a floor on brackets with a balustrade. Its back is at z = 0. */
const balcony = (m: Model, rich: boolean) => { m.at(1).slab(-12, 0, 0, 12, 1.2, 7.5); m.at(0.7).quad([-12, 0, 0], [12, 0, 0], [12, 0, 7.5], [-12, 0, 7.5]); m.at(1.08).box(-12, 4.4, 6.6, 12, 5.2, 7.6, 'lr'); if (!rich) { m.at(0.8).quad([-12, 1.2, 7.1], [12, 1.2, 7.1], [12, 4.4, 7.1], [-12, 4.4, 7.1]).quad([12, 1.2, 7.1], [-12, 1.2, 7.1], [-12, 4.4, 7.1], [12, 4.4, 7.1]); return; } for (let i = 0; i < 16; i++) m.at(1).lathe([[0.3, 1.2], [0.42, 2], [0.2, 3.4], [0.34, 4.4]], 5, undefined, -11.25 + i * 1.5, 7.1); for (const x of [-9, -3, 3, 9]) m.at(0.9).box(x - 0.7, -2.6, 0, x + 0.7, 0, 3, 't').box(x - 0.6, -1.2, 3, x + 0.6, 0, 6, 't'); };
/** The city's wall: thick, with a parapet, or broken down to half of it. */
const rampart = (broken: boolean) => (m: Model, rich: boolean) => { pierced(m, rich, { w: 30, h: 38, t: 11, seed: broken ? 8 : 6, plainTrim: true, top: broken ? (x) => 21 + 7 * Math.sin(x * 0.2 + 1) + 4 * Math.sin(x * 0.55) : undefined }); if (!broken) for (let i = 0; i < 4; i++) m.at(1.04).box(-15 + i * 7.5 + 1, 38, 2.6, -15 + i * 7.5 + 5.6, 42, 5, 'b'); };

/** The parts a place under the old forest needs as well. */
export const shells: Forms = {
  wall: wall({ hole: WINDOW }), 'wall-torn': wall({ hole: WINDOW, top: TORN, seed: 2 }), 'wall-falls': wall({ hole: WINDOW, top: FALLS, seed: 3 }), 'wall-rises': wall({ hole: WINDOW, top: (x) => FALLS(-x), seed: 4 }), 'wall-stub': wall({ top: STUB, seed: 5 }, 9),
  'wall-door': wall({ hole: DOOR }), 'wall-blind': wall({ seed: 6 }),
  'dome-round': domeForm(ROUND, 32), 'dome-onion': domeForm(ONION, 32), 'dome-tall': domeForm(TALL, 32, { lobes: 16, fold: 0.06 }), 'dome-melon': domeForm(ROUND, 32, { lobes: 12, fold: 0.13 }),
  'dome-round-hacked': domeForm(ROUND, 32, { cut: HACKED, seed: 3 }), 'dome-onion-hacked': domeForm(ONION, 32, { cut: HACKED, seed: 5 }), 'dome-tall-hacked': domeForm(TALL, 32, { lobes: 16, fold: 0.06, cut: HACKED, seed: 6 }),
  'dome-round-half': domeForm(ROUND, 32, { cut: HALF, seed: 7 }), 'dome-onion-half': domeForm(ONION, 32, { cut: HALF, seed: 8 }), 'dome-melon-half': domeForm(ROUND, 32, { lobes: 12, fold: 0.13, cut: HALF, seed: 9 }), 'dome-round-shard': domeForm(ROUND, 32, { cut: SHARD, seed: 10 }),
  'dome-ring': both([67, 14, 67], ring, { stretch: 3.2 }), 'dome-collar': both([72, 2, 72], collar, { stretch: 3.2 }),
  post: both([6, STOREY, 6], post(STOREY)), 'post-torn': both([6, 14, 6], post(12)), 'slab-torn': both([24, 2, 24], torn, { stretch: 1.5 }),
  'steps-vast': both([40, 9, 18], steps, { stretch: [8, 2, 2] }), gallery: both([24, 7.8, 7.6], balcony, { stretch: 1.5 }),
  rampart: both([30, 42, 11], rampart(false), { stretch: 1.5 }), 'rampart-torn': both([30, 33, 11], rampart(true), { stretch: 1.5 }),
};
/** A gilded point with two balls on it. */
const spire = (m: Model, rich: boolean) => m.lathe(rich ? [[1.1, 0], [0.5, 1.4], [0.45, 3], [1.3, 4.2], [1.3, 5], [0.4, 6.2], [0.35, 7], [0.85, 7.9], [0.3, 8.8], [0, 15]] : [[0.9, 0], [1, 4.6], [0.5, 8], [0, 15]], rich ? 12 : 5);
export const parts: Forms = {
  ...shells, ...stones, ...rotunda, ...husks, waygate: ogier.waygate, spire: both([2.6, 15, 2.6], spire, { stretch: 3 }), pole: both([0.5, 7, 0.5], (m) => m.lathe([[0.25, 0], [0.18, 6.6], [0.34, 7], [0, 7]], 5), { stretch: 2 }),
  flame: both([0.8, 1.8, 0.8], (m) => m.lathe([[0.2, 0], [0.4, 0.5], [0.25, 1.1], [0, 1.8]], 6)),
  /** A block of worked stone that fell from above. */
  'stone-block': both([1.3, 1, 1], (m, rich) => { const k = rich ? 3 : 1; for (let i = 0; i < k; i++) m.at(0.94 + 0.08 * i).beam([-0.62 + (1.24 * i) / k, 0.34, -0.1], [-0.62 + (1.24 * (i + 1)) / k, 0.44 + 0.04 * i, 0.1], 0.84, 0.8); }, { stretch: 8 }),
  /** Where a floor has given way: dark, with a broken edge. */
  hole: both([13, 0.5, 11], (m, rich) => { const n = rich ? 22 : 9, p = (i: number, k: number, y: number): V => { const r = k * (0.82 + 0.18 * Math.sin(i * 2.7) * Math.cos(i * 1.3)); return [6.4 * r * Math.cos(((i % n) / n) * TAU), y, 5.4 * r * Math.sin(((i % n) / n) * TAU)]; }; for (let i = 0; i < n; i++) m.at(1).tri([0, 0.1, 0], p(i + 1, 1, 0.1), p(i, 1, 0.1)); }),
};
export { BAY, STOREY, THICK };
