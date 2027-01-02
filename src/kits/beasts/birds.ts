// Birds, from a hen to a vulture.
import { Biome } from '../../contracts';
import type { Beast } from './beast';
import type { Leg, Ring } from './four';
import { real } from './horses';
import type { Flesh, V } from './rig';
import { BLACKS, BRINDLE, BROWN, CREAM, GRAY, TAN, type Paint } from './paints';
import { bodyOfTwo, bonesOfTwo, flying, pairs, still, striding, talons, type Two } from './two';

interface Bird {
  id: string; name: string; group: Beast['group'];
  /** Feet from breast to tail root, how stout, and how far the body is raised at the front, in radians. */
  long: number; stout?: number; rise?: number;
  /** The neck's length, and how far from level it points. Its thickness at the breast and at the head. */
  neck: number; up: number; thick?: readonly [number, number];
  head: number; beak: readonly [long: number, high: number, hook: number];
  /** From the hip to the ground. */
  leg: number; shin?: number; toes?: number; webbed?: boolean;
  /** Length, half width at its end, and how far it points up. */
  tail: readonly [number, number, number];
  /** From tip to tip, and from front to back. `fingers` are the single feathers at the tip. */
  span: number; chord: number; fingers?: number;
  coats: readonly Paint[]; coat?: Beast['coat']; beakTone?: number; legTone?: number;
  more?: (f: Flesh, at: { crown: V; size: number; breast: V }) => void; also?: (at: { crown: V; size: number; breast: V }) => NonNullable<Beast['also']>;
  says: Beast['says']; beat?: number; flies?: boolean; poses?: Beast['poses'];
}
/** A flat quill or fan feather from `a` to `b`. */
const quill = (f: Flesh, bone: string, a: V, b: V, wide: V, tone: number) => f.leaf([[bone, ...a], [bone, (a[0] + b[0]) / 2 + wide[0], (a[1] + b[1]) / 2 + wide[1], (a[2] + b[2]) / 2 + wide[2]], [bone, ...b], [bone, (a[0] + b[0]) / 2 - wide[0], (a[1] + b[1]) / 2 - wide[1], (a[2] + b[2]) / 2 - wide[2]]], tone);

function bird(b: Bird): Beast {
  const { long: l, stout = 1, rise = 0.25, neck: n, up, thick = [0.17, 0.085], head: h, beak: [beak, deep, hook], leg, shin = 0.5, toes = 3, tail: [tl, tw, tu], span, chord, fingers = 0, beakTone = 0.5, legTone = 0.6 } = b;
  const cr = Math.cos(rise), sr = Math.sin(rise), mid = leg + 0.12 * l * stout, on = (u: number, v = 0): [number, number] => [u * l * cr - v * l * sr, mid + u * l * sr + v * l * cr]; // along the body, and up from it
  const T = (u: number, v: number, w: number, e: number, t?: number): Ring => [...on(u, v), w * l * stout, e * l * stout, t] as unknown as Ring;
  const trunk = [T(-0.56, 0.05, 0.04, 0.04), T(-0.42, 0.03, 0.12, 0.12), T(-0.18, 0, 0.21, 0.22), T(0.08, -0.01, 0.245, 0.26), T(0.28, 0.01, 0.215, 0.23), T(0.42, 0.05, 0.13, 0.15), T(0.48, 0.07, 0.05, 0.06)], [bz, by] = on(0.3, 0.08), cu = Math.cos(up), su = Math.sin(up);
  const N = (u: number, w: number): Ring => { const bow = 0.12 * n * Math.sin(u * Math.PI * 2) * (n > l * 0.5 ? 1 : 0); return [bz + u * n * cu - bow * su, by + u * n * su + bow * cu, w * l * stout, w * l * stout]; };
  const neck = [N(0, thick[0]), N(0.3, thick[0] * 0.72 + thick[1] * 0.28), N(0.6, thick[0] * 0.3 + thick[1] * 0.7), N(1, thick[1])], [hz, hy] = [neck[3][0], neck[3][1] + h * 0.15];
  const head: Ring[] = [[hz - h * 0.42, hy, h * 0.2, h * 0.24], [hz - h * 0.1, hy + h * 0.06, h * 0.36, h * 0.4], [hz + h * 0.22, hy + h * 0.02, h * 0.32, h * 0.34], [hz + h * 0.46, hy - h * 0.05, Math.min(h * 0.22, deep * 0.6), deep * 0.6]], hipZ = on(-0.05)[0], drop = leg;
  const k = drop, r = Math.max(0.012, 0.028 * l * Math.min(1, leg / l + 0.5)), L: Leg = { x: 0.13 * l * stout, at: [[hipZ, mid - 0.06 * l], [hipZ + 0.2 * k, Math.max(shin * k * 1.22, mid - 0.34 * l * stout)], [hipZ - 0.14 * k, shin * k], [hipZ + 0.02 * k, r * 1.6]], girth: [[0.07 * l, 0.11 * l], [0.065 * l, 0.1 * l], [0.055 * l, 0.07 * l], [0.035 * l, 0.045 * l], [r * 1.25, r * 1.35], [r, r], [r * 1.2, r * 1.2], [r, r]], foot: 'pad', toe: 0.16 * l + 0.1 * k, dark: 0.35 };
  const [sz, sy] = on(0.22, 0.14), sx = 0.19 * l * stout, half = span / 2 - sx, wz = sz + 0.12 * half;
  const q: Two = { trunk, low: 3, neck, head, leg: L, sides: b.webbed ? 18 : 13, few: 4, extra: [...pairs([['wing-in', 'chest', [sx, sy, sz]], ['wing-out', 'wing-in', [sx + half * 0.42, sy, wz], true], ['fold', 'chest', [sx, sy, sz]]]), { name: 'fan', on: 'root', at: [0, trunk[0][1], trunk[0][0]] }] };
  const bones = bonesOfTwo(q), size = h, at = { crown: [0, hy + h * 0.42, hz - h * 0.05] as V, size, breast: [0, by, bz] as V }, OPEN = ['foldL', 'foldR'], SHUT = ['wing-inL', 'wing-inR'];
  const skin = (f: Flesh) => {
    bodyOfTwo(f, q, false);
    f.both((s, side) => { // legs: the thigh in feathers, the shin bare
      const X = (i: number, name: string, [w, d]: readonly [number, number], t = 1) => [`hind-${name}${side}`, s * L.x, L.at[i][1], L.at[i][0], w, d, t] as const;
      if (!f.rich) f.loft([X(0, 'up', L.girth[0]), X(1, 'mid', L.girth[2]), X(2, 'low', [r * 1.1, r * 1.1], legTone), X(3, 'toe', [r, r], legTone)], { few: 3 });
      else { f.loft([X(0, 'up', L.girth[0]), X(1, 'mid', L.girth[2])], { sides: 7, few: 3 }); f.loft([X(1, 'mid', L.girth[3]), X(2, 'low', [r * 1.1, r * 1.1], legTone)], { sides: 6, few: 3 }); f.loft([X(2, 'low', [r * 1.15, r * 1.15], legTone), X(3, 'toe', [r, r], legTone)], { sides: 5, few: 3 }, false); }
      if (b.webbed && f.rich) { const z = L.at[3][0], g = L.toe; f.leaf([[`hind-toe${side}`, s * L.x, r * 1.4, z - 0.15 * g], [`hind-toe${side}`, s * L.x + 0.6 * g, 0.01, z + g], [`hind-toe${side}`, s * L.x, 0.01, z + 1.2 * g], [`hind-toe${side}`, s * L.x - 0.6 * g, 0.01, z + g]], legTone, false); }
      // the folded wing lies along the side, its tip over the tail
      const F = (u: number, v: number, o: number, w: number, e: number, t: number) => { const [z, y] = on(u, v * stout); return [`fold${side}`, s * o * l * stout, y, z, w * l, e * l * stout, t] as const; };
      f.loft([F(0.34, 0.06, 0.15, 0.03, 0.06, 0.9), F(0.18, 0.05, 0.215, 0.045, 0.155, 0.9), F(-0.12, 0.05, 0.215, 0.045, 0.17, 0.82), F(-0.42, 0.06, 0.13, 0.035, 0.1, 0.72), F(-0.42 - Math.min(0.5, tl * 0.55 / l + 0.12), 0.05, 0.05, 0.015, 0.03, 0.62)], { sides: 6, few: 3 });
      // the open wing: coverts over a row of quills, whose ends make one edge from the body to the tip
      const W = (u: number, z: number): V => [s * (sx + half * u), sy, z], inner = `wing-in${side}`, outer = `wing-out${side}`, m = f.rich ? 5 : 2, p = f.rich ? 8 : 3, E = 0.44;
      f.leaf([[inner, ...W(-0.05, sz)], [outer, ...W(0.42, wz)], [outer, ...W(E, wz - chord * 0.55)], [inner, ...W(-0.05, sz - chord * 0.6)]], 0.95);
      for (let i = 0; i < m; i++) { // from the body to the elbow: one short of the whole depth at the body
        const [a, c] = [i / m, (i + 1) / m], top = (u: number) => W(u * E - 0.02 * (1 - u), sz + (wz - sz) * u - chord * 0.4), end = (u: number) => W(u * E - 0.02 * (1 - u), sz - chord * (0.8 + 0.2 * u));
        f.leaf([[inner, ...top(a)], [inner, ...top(c)], [inner, ...end(c)], [inner, ...end(a)]], 0.78 + 0.08 * (i % 2));
      }
      f.leaf([[outer, ...W(0.42, wz)], [outer, ...W(0.72, wz + 0.01 * half)], [outer, ...W(0.9, wz - chord * 0.25)], [outer, ...W(E, wz - chord * 0.55)]], 0.92);
      const root = (v: number) => W(E + 0.44 * v, wz - chord * (0.5 - 0.26 * v)), open = fingers ? 0.5 : 1, zE = sz - chord, zT = wz - chord * 0.32;
      const edge = (v: number) => W(E + (1 - E) * v, zE + (zT - zE) * v ** (fingers ? 1.25 : 1.5));
      for (let i = 0; i < p; i++) {
        const [a, c] = [i / p, (i + 1) / p], t = 0.68 + 0.1 * (i % 2);
        if (c <= open + 0.01 || !f.rich) f.leaf([[outer, ...root(a)], [outer, ...root(c)], [outer, ...edge(c)], [outer, ...edge(a)]], t);
        else { const u = (a - open) / (1 - open), [x, y, z] = W(0.84 + 0.2 * Math.sqrt(u + 0.1), zE + (zT + chord * 0.16 - zE) * (0.42 + 0.72 * u)); quill(f, outer, root(a), [x, y + 0.04 * half * (0.4 + u), z], [s * chord * 0.07 * (1 - 0.6 * u), 0, chord * 0.07 * (0.4 + u)], t); }
      }
    });
    if (!b.webbed) talons(f, L, toes, 1, r * 0.8, legTone);
    const [tz, ty] = [trunk[0][0], trunk[0][1]], m = f.rich ? 5 : 2;
    for (let i = 0; i < m; i++) { const a = (i / (m - 1) - 0.5) * 2, fall = Math.abs(a) * 0.05 * tl; quill(f, 'fan', [0, ty, tz + 0.1 * l], [a * tw, ty + Math.sin(tu) * tl - fall, tz - Math.cos(tu) * tl * (1 - 0.08 * a * a)], [tw / m + 0.02 * l, 0, 0], 0.74 + 0.1 * (i % 2)); }
    f.loft([['head', 0, hy - h * 0.03, hz + h * 0.4, deep * 0.5, deep * 0.55], ['head', 0, hy - h * 0.06, hz + h * 0.4 + beak * 0.6, deep * 0.34, deep * 0.45], ['head', 0, hy - h * 0.08 - hook, hz + h * 0.4 + beak, deep * 0.06, deep * 0.08]], { sides: 5, few: 3, tone: beakTone }, false);
    f.both((s) => f.bead('head', [s * h * 0.33, hy + h * 0.1, hz + h * 0.1], h * 0.085, 0.1, 5)); b.more?.(f, at);
  };
  const peck = Math.min(2.3, Math.atan2(hy, n + h) + up * 0.9), flies = b.flies ?? true, pace = Math.sqrt(leg / 0.8);
  const lean = Math.min(0.9, rise + 0.1);
  return {
    id: b.id, name: b.name, group: b.group, bones, high: hy + h * 0.45, coats: b.coats, coat: b.coat, says: b.says, skin, also: b.also?.(at),
    poses: b.poses ?? [['', 'stand', 0.1], ['peck', 'peck', 0.1], ...(flies ? [['fly', 'fly', 0.18]] as const : [])],
    gaits: [
      still(q, bones, { id: 'stand', gone: SHUT, sway: { neck: [0.05, 0.1, 0], head: [0, 0.35, 0], fan: [0.06, 0, 0] } }),
      still(q, bones, { id: 'peck', seconds: 1.6, gone: SHUT, turns: { root: [0.3, 0, 0], neck: [peck * 0.5, 0, 0], neck2: [peck * 0.42, 0, 0], head: [-0.25, 0, 0] }, sway: { neck: [0.16, 0, 0], head: [0.1, 0, 0] } }),
      striding(q, bones, { id: 'walk', seconds: 0.62 * pace, stride: 1.15 * leg + 0.12 * l, down: 0.6, lift: 0.22 * leg, bob: 0.03 * leg, gone: SHUT, bobble: 0.16 }),
      ...(flies ? [
        flying({ id: 'fly', seconds: b.beat ?? 0.3 * Math.sqrt(span), stride: 2.8 * span ** 0.5 * 4, gone: OPEN, rise: 0.06 * l, turns: { root: [lean, 0, 0], neck: [-lean * 0.5 + (up - 0.35) * 0.6, 0, 0], neck2: [-(up - 0.35) * 0.3, 0, 0], head: [(up - 0.35) * 0.55, 0, 0], fan: [-0.1, 0, 0] }, wings: [['wing-in', 0.6, 0.12], ['wing-out', 0.42, -0.1, 0.13]] }),
        flying({ id: 'glide', seconds: 4, stride: 30 * span ** 0.5, gone: OPEN, turns: { root: [lean, 0, 0], neck: [-lean * 0.5 + (up - 0.35) * 0.6, 0, 0], neck2: [-(up - 0.35) * 0.3, 0, 0], head: [(up - 0.35) * 0.55, 0, 0] }, wings: [['wing-in', 0.03, 0.16], ['wing-out', 0.04, 0.04]] })] : []),
    ],
  };
}
const RED: Paint = ['roof', 1.1], comb = (k: number) => ({ crown: [, y, z], size: h }: { crown: V; size: number }) => ({ comb: { paint: RED, skin: (f: Flesh) => { for (let i = 0; i < (f.rich ? 4 : 1); i++) { const a = z + h * (0.34 - i * 0.26), w = f.rich ? 0.15 : 0.5; f.leaf([['head', 0, y - h * 0.12, a + h * w - (f.rich ? 0 : h * 0.4)], ['head', 0, y - h * 0.12, a - h * w - (f.rich ? 0 : h * 0.4)], ['head', 0, y + h * k * (0.45 + 0.12 * Math.sin(i * 2)), a - h * 0.1 - (f.rich ? 0 : h * 0.3)]], 1, false); } f.both((s) => f.leaf([['head', s * h * 0.1, y - h * 0.55, z + h * 0.42], ['head', s * h * 0.14, y - h * (0.72 + 0.35 * k), z + h * 0.34], ['head', s * h * 0.08, y - h * 0.62, z + h * 0.2]], 0.9, false)); } } });
const WEB: Pick<Bird, 'webbed' | 'legTone' | 'beakTone'> = { webbed: true, legTone: 0.55, beakTone: 0.5 }, flight: Beast['poses'] = [['', 'stand', 0.1], ['fly', 'fly', 0.18], ['glide', 'glide', 0.1]];
export const birds: Beast[] = [
  bird({ id: 'hen', name: 'Hen', group: 'farm', long: 0.95, stout: 1.12, rise: 0.2, neck: 0.38, up: 1.05, thick: [0.2, 0.1], head: 0.21, beak: [0.09, 0.08, 0.02], leg: 0.5, tail: [0.38, 0.14, 0.9], span: 2, chord: 0.55, flies: false, coats: [[`wood|${Biome.Desert}`, 0.85], CREAM, BROWN], also: comb(0.55), says: [
    { what: 'Hens scratch in the yards of farms, and Rand goes out to look for their eggs.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] }] }),
  bird({ id: 'rooster', name: 'Rooster', group: 'farm', long: 1.05, stout: 1.02, rise: 0.45, neck: 0.55, up: 1.3, thick: [0.24, 0.1], head: 0.23, beak: [0.1, 0.085, 0.03], leg: 0.72, tail: [0.5, 0.1, 1.1], span: 2.3, chord: 0.6, flies: false, coats: [[`wood|${Biome.Desert}`, 1], CREAM], coat: ([, y, z]) => (z < -0.1 || y < 0.8 ? 0.45 : 1.1), also: comb(1.1), poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1]], more: (f) => { for (let i = 0; i < (f.rich ? 5 : 2); i++) { const a = (i - 2) * 0.05; quill(f, 'fan', [a * 0.4, 0.95, -0.45], [a * 2.2, 1.35 - 0.12 * i, -1.15 - 0.06 * i], [0.05, 0.05, 0.02], 0.4); quill(f, 'fan', [a * 2.2, 1.35 - 0.12 * i, -1.15 - 0.06 * i], [a * 2.6, 0.85 - 0.1 * i, -1.5], [0.045, 0.03, 0.03], 0.36); } }, says: [real('A dark sickle tail and a tall red comb.', 'The look of a farmyard cock, which the books mention and don’t describe.')] }),
  bird({ id: 'goose', name: 'Goose', group: 'farm', long: 1.75, stout: 0.98, rise: 0.12, neck: 1.15, up: 1.15, thick: [0.17, 0.065], head: 0.3, beak: [0.22, 0.14, 0.01], leg: 0.62, tail: [0.34, 0.18, 0.35], span: 5, chord: 0.95, ...WEB, poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['fly', 'fly', 0.18]], coats: [CREAM, [GRAY[0], 0.6]], says: [
    { what: 'On the Green in Emond’s Field flocks of gray and white geese crop the grass.', basis: 'book', src: [{ book: 'EotW', ch: 1 }, { book: 'TSR', ch: 42 }] }] }),
  bird({ id: 'duck', name: 'Duck', group: 'farm', long: 1.15, stout: 0.98, rise: 0.08, neck: 0.42, up: 1, thick: [0.18, 0.1], head: 0.25, beak: [0.2, 0.09, 0], leg: 0.36, tail: [0.24, 0.13, 0.25], span: 2.9, chord: 0.5, ...WEB, coats: [BRINDLE, CREAM], coat: ([, y, z]) => (y > 0.75 && z > 0.3 ? 0.45 : 1), says: [{ what: 'Ducks come to Fal Dara in crates, with the farmers’ other birds.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] }] }),
  bird({ id: 'pigeon', name: 'Messenger pigeon', group: 'road', long: 0.72, stout: 1, rise: 0.4, neck: 0.2, up: 1.1, thick: [0.22, 0.13], head: 0.17, beak: [0.07, 0.035, 0.01], leg: 0.26, tail: [0.36, 0.1, -0.1], span: 2.2, chord: 0.45, coats: [GRAY, CREAM], coat: ([, y, z]) => (z > 0.2 && y > 0.45 ? 0.7 : 1), says: [{ what: 'Pigeons carry the letters of the Aes Sedai and of everyone who has eyes and ears abroad.', basis: 'book', src: [{ book: 'NS', ch: 18 }] }] }),
  bird({ id: 'raven', name: 'Raven', group: 'wild', long: 1.15, stout: 0.86, rise: 0.5, neck: 0.3, up: 0.85, thick: [0.19, 0.13], head: 0.28, beak: [0.24, 0.13, 0.03], leg: 0.42, tail: [0.75, 0.13, -0.35], span: 4.1, chord: 0.85, fingers: 5, coats: [[BLACKS[0], 0.42]], beakTone: 0.8, legTone: 0.7, poses: [...flight, ['peck', 'peck', 0.1]], says: [
    { what: 'Ravens are the Dark One’s eyes. They fly in flocks of a hundred and more, and in the Borderlands of a thousand, where there is a bounty on them.', basis: 'book', src: [{ book: 'EotW', ch: 29 }] }] }),
  bird({ id: 'eagle', name: 'Red-crested eagle', group: 'wild', long: 1.75, stout: 0.95, rise: 0.48, neck: 0.38, up: 1, thick: [0.19, 0.13], head: 0.36, beak: [0.25, 0.18, 0.12], leg: 0.66, tail: [0.95, 0.24, -0.3], span: 7, chord: 1.5, fingers: 6, coats: [[BROWN[0], 0.8]], beakTone: 1.5, legTone: 1.4, poses: flight, also: ({ crown: [, y, z], size: h }) => ({ crest: { paint: RED, skin: (f) => { for (let i = 0; i < (f.rich ? 5 : 2); i++) quill(f, 'head', [0, y - h * 0.1, z + h * (0.15 - 0.13 * i)], [(i % 2 ? 0.05 : -0.05) * h, y + h * (0.32 - 0.1 * i), z - h * (0.35 + 0.16 * i)], [0.07 * h, 0, 0], 1); } } }), says: [
    { what: 'A red-crested eagle soars over the road in Kandor’s forest.', basis: 'book', src: [{ book: 'NS', ch: 19 }] }, real('Seven feet from tip to tip, and brown.', 'The size of a large eagle. The book gives only the crest.')] }),
  bird({ id: 'hawk', name: 'Hawk', group: 'wild', long: 1, stout: 0.9, rise: 0.5, neck: 0.2, up: 1, thick: [0.2, 0.15], head: 0.23, beak: [0.12, 0.09, 0.07], leg: 0.42, tail: [0.62, 0.15, -0.35], span: 3.9, chord: 0.85, fingers: 4, coats: [BRINDLE, BROWN], coat: ([, , z]) => (z > 0.12 ? 1.35 : 1), beakTone: 0.5, legTone: 1.4, poses: flight, says: [{ what: 'A hawk quarters the snow along a thicket near Tar Valon, hunting, until the Aiel come out of the trees.', basis: 'book', src: [{ book: 'NS', ch: 1 }] }] }),
  bird({ id: 'vulture', name: 'Vulture', group: 'wild', long: 1.9, stout: 1, rise: 0.55, neck: 0.75, up: 0.75, thick: [0.13, 0.055], head: 0.3, beak: [0.28, 0.14, 0.11], leg: 0.7, tail: [0.65, 0.22, -0.4], span: 8, chord: 1.7, fingers: 7, coats: [CREAM], coat: ([x, , z]) => (z > 0.7 && Math.abs(x) < 0.3 ? 0.55 : Math.abs(x) > 2.9 ? 0.3 : 1), beakTone: 0.3, legTone: 0.5, poses: [...flight, ['peck', 'peck', 0.1]], says: [
    { what: 'The wings are white, and the head has no feathers.', basis: 'book', src: [{ book: 'TGH', ch: 14 }] }, real('Dark tips to the wings.', 'White vultures of today have them.')] }),
  bird({ id: 'heron', name: 'Heron', group: 'wild', long: 1.55, stout: 0.78, rise: 0.5, neck: 1.75, up: 1.2, thick: [0.13, 0.05], head: 0.28, beak: [0.55, 0.1, 0], leg: 1.95, shin: 0.52, tail: [0.4, 0.13, -0.4], span: 6, chord: 1.15, coats: [[GRAY[0], 0.55], CREAM], coat: ([, y, z]) => (y > 2.9 && z > 0.5 ? 1.5 : 1), beakTone: 0.9, legTone: 0.5, poses: flight, says: [
    { what: 'The heron marks a blademaster’s sword.', basis: 'book', src: [{ book: 'EotW', ch: 8 }] }, real('Gray, as tall as a boy, at the edge of slow water.', 'The common heron of rivers and marshes.'), { what: 'The marsh round Illian’s harbour has small white cranes and much larger blue ones. We draw both after the heron.', basis: 'inferred', src: [{ book: 'TDR', ch: 41 }], why: 'Cranes and herons stand and wade alike.' }] }),
  bird({ id: 'owl', name: 'Owl', group: 'wild', long: 1, stout: 1.08, rise: 0.95, neck: 0.12, up: 1.3, thick: [0.24, 0.22], head: 0.52, beak: [0.07, 0.08, 0.07], leg: 0.42, tail: [0.35, 0.14, -0.45], span: 3.6, chord: 0.85, coats: [BRINDLE, [TAN[0], 1]], poses: [['', 'stand', 0.1], ['fly', 'fly', 0.18]], more: (f, { crown: [, y, z], size: h }) => f.both((s) => { f.loft([['head', s * h * 0.17, y - h * 0.36, z + h * 0.27, h * 0.15, h * 0.15, 1.35], ['head', s * h * 0.17, y - h * 0.36, z + h * 0.37, h * 0.13, h * 0.13, 1.35]], { sides: 8, few: 0 }, false); f.bead('head', [s * h * 0.17, y - h * 0.36, z + h * 0.41], h * 0.075, 0.08); }), says: [
    { what: 'Owls hoot by night over the Two Rivers and the Caemlyn Road.', basis: 'book', src: [{ book: 'EotW', ch: 10 }, { book: 'EotW', ch: 34 }] }] }),
  bird({ id: 'gull', name: 'Gull', group: 'wild', long: 1, stout: 0.85, rise: 0.15, neck: 0.22, up: 0.9, thick: [0.19, 0.13], head: 0.25, beak: [0.17, 0.075, 0.03], leg: 0.36, tail: [0.4, 0.11, 0], span: 4.2, chord: 0.55, ...WEB, coats: [CREAM], coat: ([x]) => (Math.abs(x) > 1.75 ? 0.25 : Math.abs(x) > 0.24 ? 0.68 : 1), beakTone: 1, legTone: 0.8, poses: flight, says: [real('White with gray wings.', 'Every harbour has gulls. The books don’t describe them.')] }),
];
