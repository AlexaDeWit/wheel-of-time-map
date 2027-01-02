// What the Shadow made: Trollocs, Myrddraal, Draghkar and Darkhounds. The Worms are in creeping.ts.
import { Biome } from '../../contracts';
import { BLACKS, BROWN, CREAM, GRAY, IRON, LEATHER, PALLID, TAN, type Paint } from './paints';
import type { Beast } from './beast';
import { curl, DOG, ears, eyes, horns, hunter, sized } from './farm';
import type { Leg, Ring } from './four';
import { NOISE, real } from './horses';
import type { Flesh, Gait, Row, V } from './rig';
import { bodyOfTwo, bonesOfTwo, flying, pairs, still, striding, webbed, type Two } from './two';

const STEEL: Paint = [`metal|${Biome.BlastedLands}`, 1.5], MAIL: Paint = [IRON[0], 0.55], PITCH: Paint = [BLACKS[0], 0.3], DARK: Paint = [BLACKS[0], 0.42];
type Foot = 'boot' | 'hoof' | 'paw';
/** Someone who stands upright, `k` times six feet tall. `heavy` is how broad. */
function upright(k: number, heavy: number, foot: Foot, neck: readonly Ring[], head: readonly Ring[]): Two {
  const w = heavy, R = ([z, y, a, b, t]: Ring): Ring => [z * k, y * k, a * k, b * k, t], leg: Leg = foot === 'boot'
    ? { x: 0.34 * k * (0.7 + 0.3 * w), at: [[0, 3.05 * k], [0.1 * k, 1.72 * k], [-0.08 * k, 0.36 * k], [-0.02 * k, 0.2 * k]], girth: girths(k, w, [0.13, 0.11]), foot: 'pad', toe: 0.5 * k }
    : { x: 0.34 * k * (0.7 + 0.3 * w), at: [[0, 3.05 * k], [0.34 * k, 1.95 * k], [-0.3 * k, 0.95 * k], [-0.05 * k, 0.24 * k]], girth: girths(k, w, foot === 'paw' ? [0.2, 0.1] : [0.14, 0.17]), foot: foot === 'paw' ? 'paw' : 'cloven', toe: foot === 'paw' ? 0.34 * k : 0.2 * k };
  return {
    trunk: ([[0, 2.85, 0.36 * w, 0.3 * w], [0, 3.15, 0.5 * w, 0.37 * w], [0.02, 3.65, 0.44 * w, 0.34 * w], [0.03, 4.3, 0.56 * w, 0.42 * w], [-0.02, 4.75, 0.66 * w, 0.38 * w], [-0.03, 4.92, 0.46 * w, 0.28 * w], [-0.03, 5.08, 0.22 * w, 0.2 * w]] as Ring[]).map(R), low: 2, sides: 10,
    neck: neck.map(R), head: head.map(R), leg,
    extra: pairs([['arm-up', 'chest', [0.66 * w * k, 4.72 * k, -0.02 * k]], ['arm-low', 'arm-up', [0.78 * w * k, 3.66 * k, -0.04 * k], true], ['hand', 'arm-low', [0.8 * w * k, 2.72 * k, 0.06 * k], true]]),
  };
}
const girths = (k: number, w: number, foot: readonly [number, number]) => ([[0.3, 0.36], [0.27, 0.3], [0.19, 0.21], [0.18, 0.2], [0.12, 0.13], [0.11, 0.12], [0.12, 0.13]] as const).map(([a, b]) => [a * k * w, b * k * w] as const).concat([[foot[0] * k, foot[1] * k]]);
/** Arms and five-fingered hands, half closed. `k` and `w` as above. */
function arms(f: Flesh, k: number, w: number, { hand = 1, claws = 0, nails = 0.6 } = {}) {
  f.both((s, side) => {
    const r = (bone: string, x: number, y: number, z: number, a: number, b: number, t = 1): Row => [bone + side, s * x * k, y * k, z * k, a * k, b * k, t], X = 0.66 * w, E = 0.78 * w, H = 0.8 * w;
    f.loft([r('arm-up', X - 0.12 * w, 4.84, -0.02, 0.15 * w, 0.17 * w), r('arm-up', X + 0.02, 4.55, -0.03, 0.18 * w, 0.2 * w), r('arm-up', X + 0.07 * w, 4.1, -0.05, 0.15 * w, 0.17 * w), r('arm-low', E, 3.66, -0.04, 0.12 * w, 0.13 * w), r('arm-low', E + 0.01, 3.4, -0.02, 0.13 * w, 0.14 * w), r('hand', H, 2.78, 0.05, 0.075 * w, 0.08 * w)], { sides: 7, few: 3 });
    f.loft([r('hand', H, 2.78, 0.05, 0.06 * w, 0.09 * w, hand), r('hand', H, 2.6, 0.08, 0.055 * w, 0.12 * w, hand), r('hand', H - 0.03, 2.46, 0.1, 0.05 * w, 0.12 * w, hand)], { sides: 6, few: 3 });
    if (f.rich) for (let i = 0; i < 4; i++) { const z = 0.1 + (i - 1.5) * 0.06 * w, l = 0.16 * w + claws; f.loft([r('hand', H - 0.03, 2.48, z, 0.026 * w, 0.026 * w, hand), r('hand', H - 0.06, 2.48 - l * 0.6, z, 0.024 * w, 0.024 * w, hand), r('hand', H - 0.13 * w, 2.48 - l, z + claws * 0.15, 0.01, 0.01, nails)], { sides: 4, ends: 0 }); }
    f.loft([r('hand', H, 2.66, 0.16, 0.03 * w, 0.03 * w, hand), r('hand', H - 0.06, 2.48, 0.22 + 0.04 * w, 0.02 * w, 0.02 * w, hand)], { sides: 4, few: 0 });
  });
}
/** Turns of the arms for holding a shaft upright before one, or for letting them hang. */
const HOLD: Record<string, V> = { 'arm-upL': [0.05, 0, 0.06], 'arm-lowL': [-0.3, 0, 0], 'arm-upR': [0.1, 0, -0.1], 'arm-lowR': [-1.5, 0, 0], handR: [-0.1, 0, 0] }, HANG: Record<string, V> = { 'arm-upL': [0.05, 0, 0.05], 'arm-lowL': [-0.25, 0, 0], 'arm-upR': [0.05, 0, -0.05], 'arm-lowR': [-0.25, 0, 0] };

// ---------- Trollocs ----------
interface Trolloc { id: string; name: string; tall: number; heavy: number; foot: Foot; neck?: readonly Ring[]; head: readonly Ring[]; face: (f: Flesh, k: number) => void; coats: readonly Paint[]; arm: (f: Flesh, grip: V, k: number) => void; hair?: boolean; says: Beast['says'] }
const BULL: readonly Ring[] = [[-0.02, 4.9, 0.42, 0.34], [0.08, 5.15, 0.33, 0.32], [0.17, 5.4, 0.29, 0.3]];
function trolloc({ id, name, tall, heavy: w, foot, neck = BULL, head, face, coats, arm, says }: Trolloc): Beast {
  const k = tall / 6.05, q = upright(k, w, foot, neck, head), bones = bonesOfTwo(q), pace = Math.sqrt(k), grip: V = [-0.8 * w * k, 2.56 * k, 0.1 * k], R = (bone: string, z: number, y: number, a: number, b: number, t = 1): Row => [bone, 0, y * k, z * k, a * k, b * k, t];
  return {
    id, name, group: 'shadow', bones, high: 5 * k, coats, says, coat: (p) => 0.86 + 0.28 * NOISE(p, 2),
    poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['run', 'run', 0.1]],
    skin: (f) => { bodyOfTwo(f, q); arms(f, k, w, { hand: 0.95 }); face(f, k); },
    also: {
      leather: { paint: [LEATHER[0], 0.3], skin: (f) => {
        const l = q.leg, g = l.girth, at = (i: number, u: number) => [l.at[i][0] + (l.at[i + 1][0] - l.at[i][0]) * u, l.at[i][1] + (l.at[i + 1][1] - l.at[i][1]) * u] as const, o = 1.14;
        f.both((s, side) => {
          const r = (bone: string, [z, y]: readonly [number, number], [a, b]: readonly [number, number], t = 1): Row => [`hind-${bone}${side}`, s * l.x, y, z, a * o, b * o, t];
          f.loft([r('up', at(0, 0.02), [g[0][0] * 0.75, g[0][1] * 0.9]), r('up', at(0, 0.3), g[0]), r('up', at(0, 0.6), g[1]), r('mid', l.at[1], g[2]), r('mid', at(1, 0.35), g[3]), r('mid', at(1, foot === 'boot' ? 0.5 : 0.75), g[3], 0.95)], { sides: 8, few: 3 }, false);
          if (foot === 'boot') { f.loft([r('mid', at(1, 0.28), [g[3][0] * 1.16, g[3][1] * 1.16], 0.7), r('mid', at(1, 0.9), [g[4][0] * 1.15, g[4][1] * 1.15], 0.65), r('toe', [l.at[3][0], l.at[3][1]], [g[6][0] * 1.1, g[6][1] * 1.15], 0.6)], { sides: 8, few: 3 }, false); f.loft([[`hind-toe${side}`, s * l.x, 0.14 * k, l.at[3][0] - 0.16 * k, 0.13 * k, 0.14 * k, 0.6], [`hind-toe${side}`, s * l.x, 0.13 * k, l.at[3][0] + 0.25 * k, 0.16 * k, 0.13 * k, 0.6], [`hind-toe${side}`, s * l.x, 0.09 * k, l.at[3][0] + 0.56 * k, 0.12 * k, 0.09 * k, 0.55]], { sides: 7, few: 4 }, false); }
        });
        f.loft([R('root', 0.02, 3.58, 0.5 * w + 0.1, 0.38 * w + 0.1, 0.65), R('root', 0.02, 3.74, 0.49 * w + 0.1, 0.38 * w + 0.1, 0.65)], { sides: 10, few: 5, ends: 0 }, false);
      } },
      mail: { paint: MAIL, skin: (f) => {
        const e = (a: number) => a * w + 0.05;
        f.loft([R('root', 0, 2.3, e(0.76), e(0.66), 0.85), R('root', 0, 3.1, e(0.64), e(0.52), 1), R('root', 0.02, 3.65, e(0.46), e(0.36), 1.1), R('chest', 0.03, 4.3, e(0.58), e(0.45), 1.05), R('chest', -0.02, 4.76, e(0.66), e(0.4), 1.1), R('chest', -0.02, 4.98, e(0.42), e(0.3), 0.95)], { sides: 12, few: 6, ends: 0 }, false);
        f.both((s, side) => {
          const a = (x: number, y: number, r: number, t = 1): Row => [`arm-up${side}`, s * x * w * k, y * k, -0.03 * k, r * w * k, r * 1.1 * w * k, t], spike = (bone: string, p: V, d: V, r: number) => f.loft([[bone, s * p[0] * k, p[1] * k, p[2] * k, r * k, r * k, 1.5], [bone, s * (p[0] + d[0]) * k, (p[1] + d[1]) * k, (p[2] + d[2]) * k, r * 0.1 * k, r * 0.1 * k, 1.9]], { sides: 5, few: 3, ends: 0 }, false);
          f.loft([a(0.56, 4.88, 0.19), a(0.68, 4.55, 0.22), a(0.74, 4.02, 0.19, 0.9)], { sides: 8, few: 4, ends: 0 }, false);
          f.loft([[`arm-up${side}`, s * 0.66 * w * k, 4.9 * k, -0.02 * k, 0.21 * w * k, 0.26 * w * k, 1.35], [`arm-up${side}`, s * 0.8 * w * k, 4.62 * k, -0.03 * k, 0.1 * w * k, 0.24 * w * k, 1.2]], { sides: 7, few: 4 }, false);
          spike(`arm-up${side}`, [0.68 * w, 4.95, -0.02], [0.1, 0.38, 0], 0.07); spike(`arm-up${side}`, [0.84 * w, 4.78, -0.02], [0.3, 0.16, 0], 0.06);
          f.loft([[`arm-low${side}`, s * 0.78 * w * k, 3.78 * k, -0.08 * k, 0.14 * w * k, 0.14 * w * k, 1.25], [`arm-low${side}`, s * 0.78 * w * k, 3.52 * k, -0.06 * k, 0.15 * w * k, 0.15 * w * k, 1.15]], { sides: 7, few: 3 }, false); spike(`arm-low${side}`, [0.79 * w, 3.68, -0.16], [0.03, 0.04, -0.34], 0.065);
        });
      } },
      arms: { paint: STEEL, skin: (f) => arm(f, grip, k) },
    },
    gaits: [
      still(q, bones, { id: 'stand', apart: 0.18 * k, turns: { ...HOLD, root: [0.06, 0, 0], neck: [0.05, 0, 0], head: [-0.1, 0, 0] }, sway: { chest: [0.02, 0, 0], head: [0.03, 0.3, 0] } }),
      striding(q, bones, { id: 'walk', heel: foot === 'boot' ? 0.5 * k : 0, seconds: 1.15 * pace, stride: 4.7 * k, down: 0.62, lift: 0.35 * k, bob: 0.06 * k, lean: 0.1, turns: { ...HOLD, head: [-0.1, 0, 0] }, swing: { 'arm-upL': [-0.4, 0, 0], 'arm-upR': [-0.15, 0, 0], chest: [0, 0.08, 0] } }),
      striding(q, bones, { id: 'run', heel: foot === 'boot' ? 0.5 * k : 0, seconds: 0.72 * pace, stride: 8.6 * k, down: 0.36, lift: 0.8 * k, bob: 0.16 * k, lean: 0.28, turns: { ...HOLD, 'arm-lowL': [-1.1, 0, 0], 'arm-lowR': [-0.9, 0, 0], neck: [-0.1, 0, 0], head: [-0.2, 0, 0] }, swing: { 'arm-upL': [-0.7, 0, 0], 'arm-upR': [-0.4, 0, 0], chest: [0, 0.12, 0] } }),
    ],
  };
}
/** What a Trolloc carries, in the right hand. The shaft lies along z until the arm lifts it upright. */
const shaft = (f: Flesh, [x, y, z]: V, from: number, to: number, r: number, t = 0.35) => f.loft([['handR', x, y, z + from, r, r, t], ['handR', x, y, z + to, r, r, t]], { sides: 5, few: 3 }, false);
const axe = (f: Flesh, [x, y, z]: V, k: number) => { shaft(f, [x, y, z], -1.5 * k, 2.3 * k, 0.045 * k); const b = (dy: number, dz: number) => ['handR', x, y + dy * k, z + dz * k] as const; f.leaf([b(0.04, 1.72), b(0.34, 1.5), b(0.62, 1.34), b(0.72, 1.85), b(0.62, 2.36), b(0.34, 2.2), b(0.04, 2)].reverse(), 1.1, false); f.loft([['handR', x, y, z + 1.86 * k, 0.07 * k, 0.07 * k], ['handR', x, y - 0.5 * k, z + 1.92 * k, 0.008 * k, 0.008 * k]], { sides: 4, few: 3, tone: 1.1 }, false); f.loft([['handR', x, y, z + 2.25 * k, 0.05 * k, 0.05 * k], ['handR', x, y, z + 2.65 * k, 0.006 * k, 0.006 * k]], { sides: 4, few: 0, tone: 1.2 }, false); };
const spear = (f: Flesh, [x, y, z]: V, k: number) => { shaft(f, [x, y, z], -2.4 * k, 4 * k, 0.04 * k); const b = (dy: number, dz: number) => ['handR', x, y + dy * k, z + dz * k] as const; f.leaf([b(-0.05, 3.95), b(-0.14, 4.2), b(0, 4.85), b(0.14, 4.2), b(0.05, 3.95)], 1.2, false); f.leaf([b(-0.04, 3.95), b(-0.38, 3.9), b(-0.48, 3.6), b(-0.32, 3.72), b(-0.04, 3.75)], 1.05, false); };
const scythe = (f: Flesh, [x, y, z]: V, k: number) => { shaft(f, [x, y, z], -0.35 * k, 0.25 * k, 0.05 * k); const n = f.rich ? 8 : 4, at = (i: number, e: number) => { const u = i / n, a = u * 1.25, r = 2.9 - e * (0.24 * (1 - u) + 0.01); return ['handR', x, y + (2.9 - r * Math.cos(a)) * k * 0.9 - 0.05 * k, z + (0.25 + r * Math.sin(a) * 1.05) * k] as const; }; for (let i = 0; i < n; i++) f.leaf([at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)], 1.15, false); f.loft([['handR', x, y - 0.2 * k, z + 0.25 * k, 0.05 * k, 0.05 * k], ['handR', x, y + 0.22 * k, z + 0.25 * k, 0.05 * k, 0.05 * k]], { sides: 4, few: 0, tone: 0.9 }, false); };
const grown = (k: number, v: V): V => [v[0] * k, v[1] * k, v[2] * k], grownAll = (k: number, v: readonly V[]) => v.map((p) => grown(k, p));
const WILD_SAYS: Beast['says'] = [
  { what: 'A Trolloc is taller than any man by far, with a man’s eyes in a beast’s face, and a man’s hands. It wears black mail with spikes at the shoulders and elbows.', basis: 'book', src: [{ book: 'EotW', ch: 5 }, { book: 'TFoH', ch: 22 }] }];

const trollocs: Beast[] = [
  trolloc({ id: 'trolloc-wolf', name: 'Trolloc with a wolf’s muzzle', tall: 8.8, heavy: 1.25, foot: 'paw', head: [[-0.02, 5.62, 0.24, 0.26], [0.18, 5.72, 0.31, 0.3], [0.42, 5.62, 0.27, 0.27], [0.58, 5.5, 0.17, 0.18], [0.86, 5.4, 0.13, 0.14], [0.95, 5.38, 0.08, 0.09, 0.3]], coats: [DARK, [GRAY[0], 0.36]], arm: scythe,
    face: (f, k) => { ears(f, grown(k, [0.2, 5.9, 0.1]), grown(k, [0.08, 0.34, -0.02]), 0.12 * k, 0.85, 0.35); eyes(f, grown(k, [0.2, 5.68, 0.55]), 0.04 * k, 1.7); teeth(f, k, 5.28, 0.62, 0.9, 0.11); }, says: [...WILD_SAYS, { what: 'Some have the muzzle of a wolf, and some go on paws.', basis: 'book', src: [{ book: 'EotW', ch: 5 }, { book: 'TSR', ch: 10 }] }] }),
  trolloc({ id: 'trolloc-ram', name: 'Trolloc with a ram’s horns', tall: 9.2, heavy: 1.35, foot: 'hoof', head: [[-0.02, 5.6, 0.24, 0.26], [0.18, 5.7, 0.3, 0.3], [0.42, 5.55, 0.25, 0.27], [0.66, 5.36, 0.18, 0.2], [0.82, 5.24, 0.15, 0.15], [0.88, 5.2, 0.1, 0.1, 0.5]], coats: [[TAN[0], 0.7], BROWN], arm: axe,
    face: (f, k) => { horns(f, curl(grown(k, [0.2, 5.92, 0.14]), 0.34 * k, 1, 0.3 * k, f.rich ? 10 : 5), 0.13 * k, 0.75, { tip: 0.25, ridges: 0.2 }); ears(f, grown(k, [0.26, 5.66, 0.1]), grown(k, [0.26, -0.08, -0.06]), 0.08 * k); eyes(f, grown(k, [0.235, 5.64, 0.5]), 0.04 * k, 1.7); }, says: [...WILD_SAYS, { what: 'Some have a ram’s horns, and hooves for feet.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] }] }),
  trolloc({ id: 'trolloc-goat', name: 'Trolloc with a goat’s horns', tall: 8.4, heavy: 1.12, foot: 'hoof', head: [[-0.02, 5.6, 0.22, 0.24], [0.18, 5.7, 0.27, 0.28], [0.44, 5.55, 0.22, 0.25], [0.72, 5.32, 0.15, 0.17], [0.9, 5.18, 0.13, 0.13], [0.95, 5.14, 0.09, 0.09, 0.5]], coats: [DARK, [CREAM[0], 0.62]], arm: spear,
    face: (f, k) => { horns(f, grownAll(k, [[0.13, 5.92, 0.2], [0.18, 6.3, 0.08], [0.26, 6.62, -0.14], [0.34, 6.82, -0.46]]), 0.085 * k, 0.6, { tip: 0.2, ridges: 0.15 }); ears(f, grown(k, [0.23, 5.72, 0.1]), grown(k, [0.3, -0.06, -0.06]), 0.08 * k); eyes(f, grown(k, [0.21, 5.64, 0.52]), 0.038 * k, 1.7); f.loft([['head', 0, 5.06 * k, 0.8 * k, 0.1 * k, 0.09 * k, 0.8], ['head', 0, 4.72 * k, 0.78 * k, 0.02 * k, 0.03 * k, 0.7]], { sides: 4, few: 0 }); }, says: [...WILD_SAYS, { what: 'Some have a goat’s horns and muzzle, and some a goat’s hooves.', basis: 'book', src: [{ book: 'TFoH', ch: 22 }, { book: 'EotW', ch: 5 }] }] }),
  trolloc({ id: 'trolloc-boar', name: 'Trolloc with a boar’s tusks', tall: 8.9, heavy: 1.45, foot: 'boot', head: [[-0.02, 5.58, 0.27, 0.3], [0.2, 5.66, 0.34, 0.33], [0.46, 5.54, 0.28, 0.29], [0.68, 5.38, 0.2, 0.2], [0.92, 5.28, 0.16, 0.16], [0.98, 5.27, 0.16, 0.16, 0.7]], coats: [[`wood|${Biome.BlastedLands}`, 0.6], BROWN], arm: axe,
    face: (f, k) => { ears(f, grown(k, [0.24, 5.86, 0.12]), grown(k, [0.14, 0.26, 0.02]), 0.13 * k, 0.8, 0.35); eyes(f, grown(k, [0.25, 5.66, 0.58]), 0.036 * k, 1.7); horns(f, grownAll(k, [[0.13, 5.2, 0.8], [0.23, 5.26, 0.88], [0.25, 5.48, 0.9], [0.2, 5.66, 0.86]]), 0.045 * k, 2.4, { sides: 5, tip: 0.2 }); for (let i = 0; i < (f.rich ? 6 : 2); i++) { const n = f.rich ? 6 : 2, a = i / n, b = (i + 1.3) / n, p = (u: number): readonly [number, number] => [0.4 - 0.6 * u, 5.86 - 0.5 * u * u]; const [z0, y0] = p(a), [z1, y1] = p(b); f.leaf([['head', 0, y0 * k, z0 * k], ['head', 0, y1 * k, z1 * k], ['head', 0, (Math.max(y0, y1) + 0.2) * k, (z1 - 0.05) * k]], 0.5); } }, says: [...WILD_SAYS, { what: 'Some have a boar’s snout and tusks, and boots on their feet.', basis: 'book', src: [{ book: 'TGH', ch: 19 }, { book: 'TGH', ch: 27 }] }] }),
  trolloc({ id: 'trolloc-eagle', name: 'Trolloc with an eagle’s beak', tall: 8.6, heavy: 1.18, foot: 'boot', head: [[-0.02, 5.6, 0.22, 0.25], [0.18, 5.7, 0.28, 0.29], [0.4, 5.62, 0.24, 0.25], [0.54, 5.54, 0.15, 0.18]], coats: [[BROWN[0], 0.75], DARK], arm: spear,
    face: (f, k) => { f.loft([['head', 0, 5.56 * k, 0.5 * k, 0.15 * k, 0.17 * k, 1.5], ['head', 0, 5.55 * k, 0.76 * k, 0.11 * k, 0.14 * k, 1.4], ['head', 0, 5.42 * k, 0.94 * k, 0.06 * k, 0.08 * k, 1.1], ['head', 0, 5.22 * k, 0.97 * k, 0.01 * k, 0.015 * k, 0.9]], { sides: 7, few: 4 }, false); eyes(f, grown(k, [0.205, 5.68, 0.44]), 0.04 * k, 1.7); const n = f.rich ? 9 : 3; for (let i = 0; i < n; i++) { const u = i / (n - 1), y = 5.92 - 0.55 * u * u, z = 0.3 - 0.5 * u; for (const x of f.rich ? [-1, 1] : [0]) f.leaf([['head', (x * 0.05 - 0.05) * k, y * k, (z + 0.02) * k], ['head', (x * 0.05 + 0.05) * k, y * k, (z + 0.02) * k], ['head', (x * 0.13 + 0.05) * k, (y + 0.3 - 0.16 * u) * k, (z - 0.24) * k], ['head', x * 0.14 * k, (y + 0.4 - 0.2 * u) * k, (z - 0.4) * k]], 0.7 + 0.25 * (i % 2)); } }, says: [...WILD_SAYS, { what: 'Some have a beak, and a crest of feathers in place of hair.', basis: 'book', src: [{ book: 'NS', ch: 9 }, { book: 'KoD', ch: 19 }] }] }),
  trolloc({ id: 'trolloc-bear', name: 'Trolloc with a bear’s muzzle', tall: 9.6, heavy: 1.5, foot: 'paw', head: [[-0.02, 5.56, 0.28, 0.3], [0.18, 5.64, 0.36, 0.35], [0.42, 5.54, 0.32, 0.31], [0.56, 5.42, 0.19, 0.2], [0.8, 5.34, 0.15, 0.15], [0.86, 5.33, 0.1, 0.1, 0.3]], coats: [[`wood|${Biome.BlastedLands}`, 0.5], [BROWN[0], 0.7]], arm: axe,
    face: (f, k) => { ears(f, grown(k, [0.25, 5.86, 0.12]), grown(k, [0.08, 0.18, 0]), 0.12 * k, 0.9, 0.4); eyes(f, grown(k, [0.2, 5.58, 0.6]), 0.038 * k, 1.7); teeth(f, k, 5.2, 0.62, 0.82, 0.12); }, says: [...WILD_SAYS, { what: 'Some have a bear’s muzzle, and run on paws.', basis: 'book', src: [{ book: 'TGH', ch: 6 }, { book: 'TFoH', ch: 54 }] }, real('The tallest of ours, at nine and a half feet.', 'The books give no height for each kind.')] }),
];
function teeth(f: Flesh, k: number, y: number, from: number, to: number, wide: number) { if (f.rich) f.both((s) => { for (let i = 0; i < 3; i++) { const z = from + ((to - from) * i) / 2; f.leaf([['head', s * wide * k, y * k, (z - 0.03) * k], ['head', s * wide * k, y * k, (z + 0.03) * k], ['head', s * wide * k, (y - (i === 2 ? 0.13 : 0.08)) * k, z * k]], 2.4, false); } }); }

// ---------- Myrddraal ----------
const MAN_NECK: readonly Ring[] = [[-0.02, 4.94, 0.2, 0.18], [0.02, 5.1, 0.15, 0.16], [0.05, 5.26, 0.14, 0.15]], FADE = upright(1.02, 0.84, 'boot', MAN_NECK, [[0, 5.34, 0.15, 0.13], [0.1, 5.5, 0.2, 0.22], [0.16, 5.62, 0.21, 0.24], [0.24, 5.5, 0.18, 0.22], [0.3, 5.42, 0.1, 0.16]]);
/** A head that stands upright: rings from the chin to the crown. */
const skull = (f: Flesh, k: number, t = 1, long = 1) => f.loft(([[0.2, 5.22, 0.09, 0.07], [0.15, 5.32, 0.145, 0.15], [0.1, 5.5, 0.185, 0.215], [0.07, 5.7, 0.2, 0.235], [0.05, 5.88, 0.175, 0.2], [0.04, 5.99, 0.09, 0.11]] as const).map(([z, y, a, b]) => ['head', 0, (5.14 + (y - 5.22) * long) * k, z * k, a * k, b * k, t] as const), { sides: 10, few: 5, ends: 0.3 });
const features = (f: Flesh, k: number, lips = 0.55, d = 0.08) => { f.loft([['head', 0, (5.64 - d) * k, 0.3 * k, 0.018 * k, 0.02 * k], ['head', 0, (5.5 - d) * k, 0.36 * k, 0.032 * k, 0.035 * k], ['head', 0, (5.47 - d) * k, 0.33 * k, 0.03 * k, 0.02 * k]], { sides: 5, few: 0 }); f.loft([['head', -0.075 * k, (5.38 - d) * k, 0.3 * k, 0.012 * k, 0.012 * k, lips], ['head', 0, (5.375 - d) * k, 0.325 * k, 0.014 * k, 0.014 * k, lips], ['head', 0.075 * k, (5.38 - d) * k, 0.3 * k, 0.012 * k, 0.012 * k, lips]], { sides: 4, few: 0 }, false); f.both((s) => f.leaf([['head', s * 0.18 * k, (5.58 - d) * k, 0.1 * k], ['head', s * 0.225 * k, (5.68 - d) * k, 0.04 * k], ['head', s * 0.2 * k, (5.5 - d) * k, 0.06 * k]], 0.92)); };
/** Arms, legs and trunk without a head, which is drawn apart. */
const figure = (q: Two): Two => ({ ...q, head: [[0.05, 5.3, 0.1, 0.1], [0.06, 5.5, 0.12, 0.12], [0.05, 5.7, 0.1, 0.1]] });
const fadeFrame = figure(FADE), fadeBones = bonesOfTwo(fadeFrame);
/** Folds that hang straight down from the shoulders, open in front, and never stir. */
function cloak(f: Flesh, k: number, w: number, hem: number, hood: boolean) {
  const n = f.rich ? 14 : 6, rows = f.rich ? [5, 4.55, 3.4, 2.1, hem] : [5, 4.4, hem], point = (i: number, j: number) => { const a = -Math.PI / 2 - 2.25 + (4.5 * j) / n, y = rows[i], u = (5 - y) / 5, fold = f.rich ? 1 + 0.07 * (j % 2 ? 1 : -1) * Math.min(1, u * 2) : 1, x = (i ? 0.74 * w + 0.16 * u : 0.3 * w) * fold, z = (i ? 0.4 * w + 0.2 * u : 0.24 * w) * fold; return ['chest', Math.cos(a) * x * k, y * k, (Math.sin(a) * z - 0.03) * k] as const; };
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) f.leaf([point(i - 1, j), point(i - 1, j + 1), point(i, j + 1), point(i, j)], 0.9 + 0.2 * (j % 2), false);
  if (hood) f.loft([['neck', 0, 5.02 * k, -0.06 * k, 0.33 * k, 0.24 * k, 0.9], ['neck2', 0, 5.16 * k, -0.18 * k, 0.28 * k, 0.16 * k, 1.05], ['neck2', 0, 5.06 * k, -0.34 * k, 0.16 * k, 0.1 * k, 0.9]], { sides: 8, few: 4 }, false);
}
const sword = (f: Flesh, x: number, y: number, z: number, k: number, t = 1) => { f.loft([['handR', x, y, z - 0.35 * k, 0.03 * k, 0.03 * k, t], ['handR', x, y, z + 0.2 * k, 0.03 * k, 0.03 * k, t]], { sides: 5, few: 3 }, false); f.loft([['handR', x, y - 0.25 * k, z + 0.2 * k, 0.03 * k, 0.03 * k, t], ['handR', x, y + 0.25 * k, z + 0.2 * k, 0.03 * k, 0.03 * k, t]], { sides: 4, few: 0 }, false); f.loft([['handR', x, y, z + 0.2 * k, 0.015 * k, 0.07 * k, t], ['handR', x, y, z + 2.6 * k, 0.012 * k, 0.05 * k, t], ['handR', x, y, z + 2.95 * k, 0.003 * k, 0.005 * k, t]], { sides: 4, few: 4, ends: 0 }, false); };
/** In the saddle, with the hips at the height where they stand. */
const riding = (k: number, turns: Record<string, V>): Gait => ({ id: 'ride', seconds: 3, stride: 0, at: (t) => { const a = Math.sin(Math.PI * 2 * t); return { turns: { ...turns, chest: [0.02 * a, 0, 0], 'hind-upL': [-1, 0, 0.42], 'hind-upR': [-1, 0, -0.42], 'hind-midL': [1, 0, -0.3], 'hind-midR': [1, 0, 0.3], 'hind-toeL': [-0.1, 0, 0], 'hind-toeR': [-0.1, 0, 0] }, lift: [0, 0.01 * a * k, 0] }; } });
const myrddraal: Beast = {
  id: 'myrddraal', name: 'Myrddraal', group: 'shadow', bones: fadeBones, high: 5.05, coats: [PALLID], poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1]],
  skin: (f) => { f.loft(fadeFrame.neck.map(([z, y, a, b], i): Row => [i < 1 ? 'chest' : 'neck', 0, y, z, a, b]), { sides: 8, few: 4 }); skull(f, 1.02); features(f, 1.02, 0.7); arms(f, 1.02, 0.84); },
  also: {
    armour: { paint: MAIL, skin: (f) => {
      const k = 1.02; bodyOfTwo(f, { ...fadeFrame, trunk: fadeFrame.trunk.map(([z, y, a, b, t]): Ring => [z, y, a * 1.06, b * 1.08, t]), neck: [[0, 4.9, 0.2, 0.2], [0, 5, 0.18, 0.18], [0.01, 5.1, 0.17, 0.17]], head: [[0, 5.2, 0.05, 0.05], [0, 5.25, 0.05, 0.05]], leg: { ...fadeFrame.leg, dark: 0.7 } });
      const n = f.rich ? 6 : 0; // plates that lap down the chest and the back, like the scales of a snake
      for (let i = 0; i < n; i++) { const y = 4.78 - i * 0.28, e = (v: number) => { const r = fadeFrame.trunk, j = Math.max(1, r.findIndex((q) => q[1] >= v * k)), a = r[j - 1], b = r[j], u = (v * k - a[1]) / (b[1] - a[1]); return [a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; }, [a, b] = e(y), [c, d] = e(y - 0.3), m = 10; for (let j = 0; j < m; j++) { const p = (q: number, w: number, h: number, o: number, v: number) => { const t = (q / m) * Math.PI * 2; return [y > 3.7 ? 'chest' : 'root', Math.cos(t) * (w + o), v * k, Math.sin(t) * (h + o)] as const; }; f.leaf([p(j, a, b, 0.04, y), p(j + 1, a, b, 0.04, y), p(j + 1, c, d, 0.12, y - 0.3), p(j, c, d, 0.12, y - 0.3)], 1 + 0.35 * ((i + j) % 2), false); } }
      f.both((s, side) => { for (let i = 0; i < (f.rich ? 4 : 1); i++) { const y = 4.8 - i * 0.29; f.loft([[`arm-up${side}`, s * (0.56 + i * 0.03) * k, y * k, -0.02, i ? 0.16 : 0.12, i ? 0.17 : 0.13, 1.3], [`arm-up${side}`, s * (0.59 + i * 0.03) * k, (y - (f.rich ? 0.32 : 1.2)) * k, -0.03, 0.19, 0.2, 1]], { sides: 7, few: 3 }, false); } f.loft([[`arm-low${side}`, s * 0.655 * k, 3.7 * k, -0.04, 0.125, 0.135, 1.2], [`arm-low${side}`, s * 0.67 * k, 2.85 * k, 0.04, 0.085, 0.09, 1]], { sides: 7, few: 3 }, false); });
    } },
    cloak: { paint: PITCH, skin: (f) => cloak(f, 1.02, 0.9, 0.25, true) },
    sword: { paint: [IRON[0], 0.4], skin: (f) => sword(f, -0.8 * 0.84 * 1.02, 2.56 * 1.02, 0.1, 1.02) },
  },
  gaits: [
    still(fadeFrame, fadeBones, { id: 'stand', apart: 0.08, turns: { ...HANG, 'arm-lowR': [-0.5, 0, 0], handR: [0.55, 0, 0] }, sway: { head: [0, 0.25, 0] } }),
    striding(fadeFrame, fadeBones, { id: 'walk', heel: 0.5, seconds: 0.95, stride: 4.6, down: 0.62, lift: 0.22, bob: 0.015, turns: { ...HANG, 'arm-lowR': [-0.5, 0, 0], handR: [0.55, 0, 0] }, swing: { 'arm-upL': [-0.15, 0, 0], 'arm-upR': [-0.06, 0, 0] } }),
    riding(1.02, { 'arm-upL': [-0.5, 0, 0], 'arm-upR': [-0.5, 0, 0], 'arm-lowL': [-0.8, 0, 0], 'arm-lowR': [-0.8, 0, 0], handR: [0.8, 0, 0] }),
  ],
  says: [
    { what: 'It is as tall as a tall man, and lean, with a dead white face that has no eyes. The black armour laps like the scales of a snake.', basis: 'book', src: [{ book: 'EotW', ch: 17 }, { book: 'CoT', ch: 21 }] },
    { what: 'The black cloak hangs still, whatever the wind does. The sword is black and was forged at Thakan’dar.', basis: 'book', src: [{ book: 'TSR', ch: 10 }, { book: 'TFoH', ch: 55 }] }],
};

// ---------- Draghkar ----------
const GAUNT = figure({ ...upright(1.15, 0.8, 'boot', MAN_NECK, []), low: 2 }), draghkarFrame: Two = { ...GAUNT, extra: [...GAUNT.extra!, ...pairs([['wing-in', 'chest', [0.2, 5.35, -0.3]], ['wing-out', 'wing-in', [5.2, 6.1, -0.2], true], ['fold', 'chest', [0.2, 5.35, -0.3]]])] }, draghkarBones = bonesOfTwo(draghkarFrame);
/** Dark breeches, torn off below the knee. */
function rags(f: Flesh) { const { at, girth: g, x } = draghkarFrame.leg; f.loft([['root', 0, 3.1, 0, 0.5, 0.42, 0.8], ['root', 0, 3.85, 0, 0.5, 0.4, 0.8]], { sides: 9, few: 5 }, false).both((s, side) => f.loft([[`hind-up${side}`, s * x, at[0][1] - 0.1, at[0][0], g[0][0] * 1.08, g[0][1] * 1.1], [`hind-mid${side}`, s * x, at[1][1], at[1][0], g[2][0] * 1.2, g[2][1] * 1.2], [`hind-mid${side}`, s * x, at[1][1] - 0.75, at[1][0] - 0.1, g[3][0] * 1.25, g[3][1] * 1.25]], { sides: 7, few: 3, rough: 0.05, tone: 0.8 }, false)); }
const draghkar: Beast = {
  id: 'draghkar', name: 'Draghkar', group: 'shadow', bones: draghkarBones, high: 5.7, coats: [PALLID], poses: [['', 'stand', 0.1], ['fly', 'fly', 0.2]],
  skin: (f) => { const k = 1.15; bodyOfTwo(f, draghkarFrame); skull(f, k, 1, 1.06); features(f, k, 0.3); arms(f, k, 0.8, { claws: 0.14, nails: 0.5 }); f.both((s) => { f.bead('head', [s * 0.085 * k, 5.56 * k, 0.265 * k], 0.055 * k, 0.06, 6); }); f.loft(([[-0.1, 5.1, 0.1, 0.07], [-0.03, 5.35, 0.17, 0.15], [0, 5.65, 0.2, 0.215], [0.01, 5.85, 0.185, 0.21], [0.03, 6, 0.09, 0.11]] as const).map(([z, y, a, b]): Row => ['head', 0, y * k, z * k, a * k, b * k, 0.22]), { sides: 9, few: 4, ends: 0.3 }, false); },
  also: { wings: { paint: [LEATHER[0], 0.28], skin: (f) => { rags(f); f.both((s, side) => {
    const root: V = [0.2, 5.35, -0.3];
    webbed(f, [`wing-in${side}`, root], [[`wing-in${side}`, [2.3, 6.9, -0.1]], [`wing-out${side}`, [5.2, 6.1, -0.2]]], [[`wing-out${side}`, [11.5, 5.4, -0.6]], [`wing-out${side}`, [9.6, 3.4, -0.7]], [`wing-out${side}`, [6.8, 2.3, -0.7]], [`wing-in${side}`, [3.6, 2.2, -0.6]]], [`wing-in${side}`, [0.35, 3.5, -0.35]], s, 0.09);
    webbed(f, [`fold${side}`, root], [[`fold${side}`, [1.05, 6.4, -0.55]], [`fold${side}`, [1.1, 5.3, 0.2]]], [[`fold${side}`, [0.75, 0.25, 0.3]], [`fold${side}`, [1.15, 0.4, -0.1]], [`fold${side}`, [1, 0.3, -0.65]], [`fold${side}`, [0.5, 0.35, -0.9]]], [`fold${side}`, [0.05, 2.6, -0.6]], s, 0.09);
  }); } } },
  gaits: [
    still(draghkarFrame, draghkarBones, { id: 'stand', apart: 0.1, gone: ['wing-inL', 'wing-inR'], turns: { ...HANG, 'arm-lowL': [-0.7, 0, 0], 'arm-lowR': [-0.7, 0, 0], neck: [0.12, 0, 0] }, sway: { head: [0, 0.2, 0.12], 'arm-upL': [0.06, 0, 0], 'arm-upR': [-0.06, 0, 0] } }),
    striding(draghkarFrame, draghkarBones, { id: 'walk', heel: 0.55, seconds: 1.2, stride: 4, down: 0.64, lift: 0.25, bob: 0.03, gone: ['wing-inL', 'wing-inR'], turns: { ...HANG, 'arm-lowL': [-0.7, 0, 0], 'arm-lowR': [-0.7, 0, 0] } }),
    flying({ id: 'fly', seconds: 1, stride: 34, gone: ['foldL', 'foldR'], rise: 0.5, tuck: [0.08, 0.12, 0.1, 0.9], upright: true, turns: { root: [1.15, 0, 0], neck: [-0.5, 0, 0], head: [-0.5, 0, 0], ...HANG }, wings: [['wing-in', 0.55, 0.05], ['wing-out', 0.35, 0, 0.14]] }),
  ],
  says: [
    { what: 'A large pale man to look at, until one sees the dark wings of hide folded about it like a cloak. The eyes are too large, the lips red as blood, and the white hands end in claws.', basis: 'book', src: [{ book: 'TGH', ch: 22 }, { book: 'TSR', ch: 50 }] }, real('Twenty-three feet from tip to tip.', 'The books give no measure. A smaller span would not look as if it could lift a man.')],
};

// ---------- Darkhounds ----------
const darkhound: Beast = hunter({
  id: 'darkhound', name: 'Darkhound', group: 'shadow', high: 4.1, coats: [[BLACKS[0], 0.16]], carry: [0.12, 0, -0.05],
  q: sized({ ...DOG, trunk: DOG.trunk.map(([z, y, w, h]): Ring => [z, y + (z > 0 ? 0.08 : 0), w * (z > 0 ? 1.3 : 1.05), h * (z > 0 ? 1.18 : 1.04)]), neck: DOG.neck.map(([z, y, w, h]): Ring => [z + 0.05, y - 0.08, w * 1.45, h * 1.4]), head: DOG.head.map(([z, y, w, h, t]): Ring => [1.44 + (z - 1.38) * 1.25, y - 0.06, w * 1.32, h * 1.3, t]) }, 1.75, { stout: 1.25, legs: 1.3 }),
  more: (f) => { ears(f, [0.24, 5.16, 2.75], [0.16, 0.5, -0.2], 0.16, 0.9, 0.35); eyes(f, [0.33, 5.1, 3.45], 0.075, 6); if (f.rich) f.both((s) => { for (let i = 0; i < 5; i++) { const z = 3.55 + i * 0.16, x = 0.25 - i * 0.012; f.leaf([['head', s * x, 4.5 - i * 0.015, z - 0.05], ['head', s * x, 4.5 - i * 0.015, z + 0.05], ['head', s * x, 4.34 - (i === 3 ? 0.1 : 0), z]], 6, false); } }); },
  poses: [['', 'stand', 0.1], ['walk', 'trot', 0.1], ['run', 'gallop', 0.1]],
  says: [
    { what: 'The hound is the size of a small pony and blacker than the night, with eyes that shine like silver and teeth like burnished metal.', basis: 'book', src: [{ book: 'TDR', ch: 44 }] },
    { what: 'Ten or twelve of them make a pack. They leave no mark on soft ground, and print their feet in stone.', basis: 'book', src: [{ book: 'TDR', ch: 43 }, { book: 'CoT', ch: 'glossary' }] }],
});
export const shadow: Beast[] = [...trollocs, myrddraal, draghkar, darkhound];
