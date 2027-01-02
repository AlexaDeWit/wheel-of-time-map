// What a battle leaves behind: canvas burnt off a wagon's hoops, earth torn open, arrows, spears that were thrown down, and
// graves. From Lord of Chaos 55 and A Crown of Swords 1 and 2. How each is made is ours.
import { Biome } from '../../contracts';
import type { Form, Forms } from '../format';
import { plaza } from '../aiel/plaza';
import { baerlonParts } from '../andor/baerlon-parts';
import { partsOf } from '../beasts/beast';
import { beastOf } from '../beasts/list';
import { Model, chance, type V } from '../model';
import { parts as murandian } from '../murandian/parts';
import { camp as seanchan } from '../seanchan/parts';
import { beasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { TAU, ball, cloth, limb, skin } from '../travelers/shapes';
import type { Paint } from '../travelers/stuffs';
import { tents } from '../travelers/tents';
import { wrecked } from '../travelers/wagon';
import { last } from './last-parts';

/** Turned earth, still damp, and the same when it has dried. Charred wood, and canvas that the fire has browned. */
export const LOAM: Paint = [`road|${Biome.Hills}`, 0.62], DRY: Paint = [`road|${Biome.Hills}`, 0.85], CHAR: Paint = [`stone|${Biome.Snow}`, 0.1], SCORCHED: Paint = [`sail|${Biome.City}`, 0.62];

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- A wagon's hoops and its canvas. Their foot is the top of the wagon's sides, 7 feet up on the wagon of ../murandian.
const LONG = 14.6, HIGH = 5.6, HALF = 3.15, HOOPS = 5;
/** Round over the wagon, from one side (0) to the other (1). `in_` is how far inside the canvas. */
const arch = (x: number, t: number, in_ = 0): V => { const a = t * Math.PI, c = Math.cos(a); return [x, (HIGH - in_) * Math.sin(a) ** 0.72, (HALF - in_) * Math.sign(c) * Math.abs(c) ** 0.75]; };
function hoops(m: Model, rich: boolean) {
  const n = rich ? 14 : 5, w = 0.1;
  for (let k = 0; k < HOOPS; k++) for (let i = 0; i < n; i++) {
    const x = (k / (HOOPS - 1) - 0.5) * LONG;
    if (rich) { m.at(1 + 0.1 * chance(i, k)).beam(arch(x, i / n, 0.12), arch(x, (i + 1) / n, 0.12), 0.15, 0.15, false); continue; }
    const p = [arch(x - w, i / n), arch(x + w, i / n), arch(x + w, (i + 1) / n), arch(x - w, (i + 1) / n)] as const, q = [arch(x - w, i / n, 0.15), arch(x + w, i / n, 0.15), arch(x + w, (i + 1) / n, 0.15), arch(x - w, (i + 1) / n, 0.15)] as const;
    m.at(1.05).quad(p[0], p[1], p[2], p[3]).quad(q[3], q[2], q[1], q[0]);
  }
}
/** Sags a little between the hoops. */
const sag = (u: number) => 0.24 * Math.abs(Math.sin(u * (HOOPS - 1) * Math.PI));
const tilt = (m: Model, rich: boolean) => {
  const nu = rich ? 16 : 4, nv = rich ? 12 : 5;
  cloth(m, nu, nv, (u, v) => { const t = 1 - v, p = arch((u - 0.5) * (LONG + 0.9), t, rich ? sag(u) : 0.1); return p; }, (u, v) => 0.9 + 0.1 * Math.sin(v * Math.PI) - (rich ? 0.35 * sag(u) : 0.03));
};
/** What is left of it after a fire: cells of cloth hang between some of the hoops, with holes burnt through. */
const rags = (m: Model, rich: boolean) => {
  const nu = rich ? 24 : 8, nv = rich ? 14 : 6, left = (u: number, v: number) => { const k = Math.floor(u * (HOOPS - 1)), low = Math.abs(v - 0.5) * 2; return low + 0.55 * Math.sin(u * 23 + 2) * Math.sin(v * 11 + k) + 0.35 * (chance(k, v < 0.5 ? 1 : 2) - 0.5) > 0.42; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = (i + 0.5) / nu, v = (j + 0.5) / nv;
    if (!left(u, v)) continue;
    const at = (a: number, b: number): V => arch(((i + a) / nu - 0.5) * LONG, 1 - (j + b) / nv, 0.05 + 1.6 * sag((i + a) / nu)), edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => { const p = (i + a + 0.5) / nu, q = (j + b + 0.5) / nv; return p > 0 && p < 1 && q > 0 && q < 1 && !left(p, q); });
    cloth(m, 1, 1, at, edge ? 0.45 : 0.9);
  }
};
/** Flames that stand over a burning wagon. They are light itself, so they have no shadows. */
const flames = (m: Model, rich: boolean) => {
  const n = rich ? 13 : 5;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = (t - 0.5) * 12 + 1.2 * (chance(i, 1) - 0.5), z = 3.4 * (chance(i, 2) - 0.5), h = (rich ? 3.6 : 5.6) + (rich ? 4.6 : 2.6) * chance(i, 3) * (1 - 1.1 * (t - 0.5) ** 2), w = (rich ? 0.75 : 1.2) + 0.5 * chance(i, 4), lean = 1.4 * (chance(i, 5) - 0.2), sides = rich ? 6 : 3, rings = rich ? [[0, 0.5], [0.22, 1], [0.5, 0.72], [0.76, 0.34]] : [[0, 0.7], [0.3, 1]];
    const p = (k: number, j: number): V => { if (k >= rings.length) return [x + lean, h, z]; const [y, r] = rings[k], a = (j / sides) * TAU + k * 0.5; return [x + lean * y * y + w * r * Math.cos(a) * 1.2, y * h, z + w * r * Math.sin(a)]; };
    for (let k = 0; k < rings.length; k++) for (let j = 0; j < sides; j++) { m.at(1.25 - 0.55 * (k / rings.length)); if (k === rings.length - 1) m.tri(p(k, j), p(k + 1, 0), p(k, j + 1)); else m.quad(p(k, j), p(k + 1, j), p(k + 1, j + 1), p(k, j + 1)); }
  }
};

// ---------- The ground
/** A bank of earth thrown up: lumps along x, steep on the side it was thrown from (-z). */
const bank = (m: Model, rich: boolean) => {
  const nu = rich ? 18 : 6, nv = rich ? 7 : 3;
  skin(m, nu, nv, (u, v) => { const x = (u - 0.5) * 24, end = Math.min(1, 5 * Math.min(u, 1 - u)), k = v * 2 - 1, i = Math.round(u * nu), j = Math.round(v * nv), rough = rich && v > 0 && v < 1 ? 1 : 0.15, h = Math.max(0, 1 - Math.abs(k + 0.22 * (k < 0 ? 1 : 0.4)) ** 1.5) * end * (2.3 + 0.9 * Math.sin(u * 13) + rough * 1.1 * (chance(i, j) - 0.5)); return [x + rough * (chance(i, j + 9) - 0.5), v === 0 || v === 1 || end === 0 ? -0.8 : h, k * 4.2 + 0.9 * Math.sin(u * 9) + rough * 0.8 * (chance(i, j + 20) - 0.5)]; }, (u, v) => 0.82 + 0.3 * chance(Math.round(u * 40), Math.round(v * 20)));
  if (rich) for (let i = 0; i < 16; i++) { const x = 22 * (chance(i, 31) - 0.5), z = 3.5 + 4 * chance(i, 32), r = 0.3 + 0.6 * chance(i, 33); ball(m, [x, r * 0.3, z], [r * 1.3, r * 0.8, r], 5, 3, 0.8 + 0.3 * chance(i, 34)); }
};
/** Clods and sods, flung about. */
const clods = (m: Model, rich: boolean) => { const n = rich ? 26 : 9; for (let i = 0; i < n; i++) { const a = chance(i, 41) * TAU, d = 9 * Math.sqrt(chance(i, 42)), r = 0.35 + 0.95 * chance(i, 43) ** 2; ball(m, [d * Math.cos(a), r * 0.25, d * Math.sin(a)], [r * 1.4, r * 0.75, r], rich ? 6 : 4, rich ? 4 : 2, 0.78 + 0.4 * chance(i, 44)); } };
/** A grave laid along x: fresh earth, and a stone or two on it. */
const grave = (m: Model, rich: boolean) => skin(m, rich ? 9 : 4, rich ? 7 : 3, (u, v) => { const k = v * 2 - 1, e = Math.sin(Math.min(1, 4 * Math.min(u, 1 - u)) * Math.PI / 2), rough = rich && v > 0 && v < 1 && e > 0 ? 0.28 * (chance(Math.round(u * 9), Math.round(v * 7)) - 0.5) : 0; return [(u - 0.5) * 7, v === 0 || v === 1 || e === 0 ? -0.6 : 1.15 * e * Math.sqrt(1 - k * k * 0.9) + rough, k * (1.15 + 0.35 * e)]; }, (u, v) => (rich ? 0.84 + 0.3 * chance(Math.round(u * 30), Math.round(v * 30)) : 1));
/** One whose dead stand upright: a small round of earth. */
const shaft = (m: Model, rich: boolean) => { m.at(1).lathe(rich ? [[1.75, -0.6], [1.6, 0.25], [1.1, 0.68], [0.45, 0.86], [0, 0.9]] : [[1.7, -0.6], [1.35, 0.5], [0, 0.9]], rich ? 9 : 5, rich ? [0.85, 1, 1.08, 1.12] : [0.95, 1.05]); if (rich) for (let i = 0; i < 6; i++) { const a = chance(i, 51) * TAU; ball(m, [1.7 * Math.cos(a), 0.1, 1.7 * Math.sin(a)], [0.3, 0.22, 0.24], 5, 3, 0.9); } };

// ---------- What was dropped or shot
const spears = (m: Model, rich: boolean) => { // the short spears of the Aiel, hafts first and then the long points
  for (let i = 0; i < 5; i++) { const a = chance(i, 61) * TAU, x = 5 * (chance(i, 62) - 0.5), z = 5 * (chance(i, 63) - 0.5), c = Math.cos(a), s = Math.sin(a), y = 0.12 + 0.05 * i; m.at(1).beam([x - 1.6 * c, y, z - 1.6 * s], [x + 1.3 * c, y, z + 1.3 * s], rich ? 0.1 : 0.13, rich ? 0.1 : 0.13, false).at(0.45).beam([x + 1.3 * c, y, z + 1.3 * s], [x + 2.4 * c, y, z + 2.4 * s], 0.06, rich ? 0.19 : 0.22, rich); }
};
/** A round shield of hide, a little hollow, lying on its back or its face. */
const buckler = (m: Model, rich: boolean) => { const n = rich ? 14 : 7; m.lathe([[0.95, 0.08], [1, 0.14], [0.72, 0.3], [0.2, 0.38], [0, 0.38]], n, [0.7, 1, 1.05, 1.2]); if (rich) m.lathe([[0.2, 0.36], [0.16, 0.48], [0, 0.5]], 8, [0.5, 0.6]); };
/** Arrows that missed, leaning as they fell. They came from the west. */
const arrows = (m: Model, rich: boolean) => { for (let i = 0; i < 7; i++) { const x = 11 * (chance(i, 71) - 0.5), z = 11 * (chance(i, 72) - 0.5), l = 1.5 + 0.5 * chance(i, 73), t = 0.3 * (chance(i, 74) - 0.5), p = (k: number, up = 0): V => [x - k * l * 0.6, k * l * 0.8 + up, z + k * l * t]; m.at(0.9).beam([x + 0.08, -0.1, z], p(1), rich ? 0.05 : 0.08, rich ? 0.05 : 0.08, false); m.at(1.5); for (const s of rich ? [-1, 1] : [1]) { const a = p(0.78), b = p(1), d = 0.13; m.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], b[2] + s * d], [a[0], a[1], a[2] + s * d]).quad([a[0], a[1], a[2] + s * d], [b[0], b[1], b[2] + s * d], [b[0], b[1], b[2]], [a[0], a[1], a[2]]); } } };

// ---------- The copse
/** A well with no more than a low coping: a ring of old stones, open to the dark. */
const coping = (m: Model, rich: boolean) => {
  const n = rich ? 13 : 8, R = 3.1, r = 2.1;
  for (let i = 0; i < n; i++) {
    const a = ((i + (rich ? 0.05 : 0)) / n) * TAU, b = ((i + (rich ? 0.95 : 1)) / n) * TAU, h = 1.45 + (rich ? 0.25 * (chance(i, 81) - 0.5) : 0), o = R + (rich ? 0.2 * (chance(i, 82) - 0.5) : 0), p = (q: number, e: number, y: number): V => [q * Math.cos(e), y, q * Math.sin(e)], tone = rich ? 0.86 + 0.25 * chance(i, 83) : 0.98;
    m.at(tone).quad(p(o, b, -1), p(o, a, -1), p(o, a, h), p(o, b, h)).at(tone * 1.08).quad(p(o, b, h), p(o, a, h), p(r, a, h), p(r, b, h)).at(tone * 0.55).quad(p(r, a, 0.1), p(r, b, 0.1), p(r, b, h), p(r, a, h));
    if (rich) m.at(tone * 0.6).quad(p(o, a, -1), p(r, a, -1), p(r, a, h), p(o, a, h)).quad(p(r, b, -1), p(o, b, -1), p(o, b, h), p(r, b, h));
  }
  const s = rich ? 13 : 8; for (let i = 0; i < s; i++) { const a = (i / s) * TAU, b = ((i + 1) / s) * TAU; m.at(0.04).tri([0, 0.12, 0], [2.2 * Math.cos(b), 0.12, 2.2 * Math.sin(b)], [2.2 * Math.cos(a), 0.12, 2.2 * Math.sin(a)]); }
};
/** A tree that lightning has split to the ground: two halves that lean apart, their hearts laid open and black. */
const riven = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) {
    const sides = rich ? 9 : 4, at = (t: number): readonly [number, number, number, number, number] => [s * (0.7 + 4.4 * t ** 1.5), 19 * t - 0.8, 0.5 * s * Math.sin(t * 3), 0.95 - 0.62 * t, 1.15 - 0.72 * t];
    limb(m, (rich ? [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1] : [0, 0.5, 1]).map(at), sides, (u, v) => (rich ? 0.85 + 0.25 * chance(Math.round(v * sides), 91) : 0.95));
    for (let i = 0; i < (rich ? 6 : 2); i++) { const t = 0.42 + 0.1 * i, [x, y, z] = at(t), a = s * 0.5 + 2.4 * (chance(i, 92 + s) - 0.5), l = 6 - 3.6 * t, e: V = [x + s * l * Math.cos(a), y + l * 0.75, z + l * Math.sin(a) * (i % 2 ? 1 : -1)]; m.at(0.95).beam([x, y, z], e, 0.34, 0.34, false); if (rich) for (const k of [0.45, 0.75]) m.at(1.02).beam([x + (e[0] - x) * k, y + (e[1] - y) * k, z + (e[2] - z) * k], [e[0] + (k - 0.6) * 2, y + (e[1] - y) * k + 2, e[2] + (0.6 - k) * 4], 0.16, 0.16, false); }
  }
};
/** A dead young tree, trimmed for a flagstaff. 30 feet, and it stands on nothing but its lashings. */
const sapling = (m: Model, rich: boolean) => { const at = (t: number) => [0.35 * Math.sin(t * 4), 30 * t, 0.25 * Math.sin(t * 5.3), 0.3 - 0.2 * t, 0.3 - 0.2 * t] as const; limb(m, (rich ? [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] : [0, 0.35, 0.7, 1]).map(at), rich ? 7 : 4, 1); if (rich) for (let i = 0; i < 7; i++) { const t = 0.3 + 0.09 * i, [x, y, z] = at(t), a = i * 2.4; m.at(0.9).beam([x, y, z], [x + 0.9 * Math.cos(a), y + 0.55, z + 0.9 * Math.sin(a)], 0.11, 0.11); } };

const pick = (from: Forms, test: (name: string) => boolean): Forms => Object.fromEntries(Object.entries(from).filter(([n]) => test(n)));
export const parts: Forms = {
  ...pick(tents, (n) => n.startsWith('tent-')), ...pick(plaza, (n) => n === 'tent-low'), ...pick(baerlonParts, (n) => n === 'palisade' || n === 'wall-walk'), ...pick(seanchan, (n) => n === 'turf-wall' || n === 'stakes'), ...last,
  ...pick(murandian, (n) => n === 'wagon'), ...wrecked, ...pick(beasts, (n) => n.startsWith('beast-horse')), ...partsOf(beastOf('raven')), ...partsOf(beastOf('vulture')), ...pick(camp, (n) => ['fire-ring', 'fire-ring-broken', 'faggots', 'embers', 'tripod', 'log-seat', 'horse-line', 'mast', 'crates', 'casks', 'sacks', 'hay', 'lances'].includes(n)),
  'wagon-hoops': both([LONG, HIGH, 2 * HALF], hoops, { keep: 0.3 }), 'wagon-tilt': both([LONG + 0.9, HIGH, 2 * HALF], tilt), 'wagon-rags': both([LONG, HIGH, 2 * HALF], rags),
  flames: both([12, 8, 4.6], flames, { stretch: 2 }),
  'earth-bank': both([24, 3.2, 9], bank, { stretch: [1.6, 2.6, 1.5] }), 'earth-clods': { ...both([18, 1, 18], clods, { stretch: 2.2 }), plain: 'bare' },
  'earth-grave': both([7, 1.2, 3], grave, { stretch: [1.35, 2.4, 1.35] }), 'earth-shaft': both([3.5, 0.9, 3.5], shaft, { stretch: [1.35, 2.4, 1.35] }),
  'spears-dropped': both([7, 0.4, 7], spears, { keep: 0.2 }), buckler: both([2, 0.5, 2], buckler), 'arrows-shot': both([12, 1.7, 12], arrows, { keep: 0.1 }),
  'well-coping': both([6.3, 1.6, 6.3], coping), 'tree-riven': both([15, 21, 7], riven), sapling: both([1.4, 30, 1.4], sapling, { keep: 0.4 }),
};
