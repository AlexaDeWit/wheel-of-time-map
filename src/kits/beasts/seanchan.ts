// The beasts of Seanchan: exotics that work, scout and fight for the Empire, and the boar-horses.
import { Biome } from '../../contracts';
import { GRAY, HIDE, IRON, LEATHER_BROWN, type Paint } from './paints';
import type { Beast } from './beast';
import { cat, ears, eyes, fringe, hunter, sized } from './farm';
import { bonesOf, body, falls, joined, lying, rearing, resting, stepping, type Four, type Ring } from './four';
import { NOISE, real, saddle } from './horses';
import type { Flesh, V } from './rig';
import { bodyOfTwo, bonesOfTwo, flying, pairs, still, striding, talons, webbed, type Two } from './two';

const BRONZE: Paint = ['metal', 0.5], MOSS: Paint = [`sail|${Biome.Grassland}`, 0.62], RUSSET: Paint = [`wood|${Biome.Rock}`, 0.5], EARTHEN: Paint = [`wood|${Biome.BlastedLands}`, 0.75];
/** An eye in a ring of horn. */
function ringed(f: Flesh, [x, y, z]: V, [dx, dy, dz]: V, r: number, tone = 0.1) {
  f.loft([['head', x - dx * r, y - dy * r, z - dz * r, r * 1.9, r * 1.9, 0.9], ['head', x + dx * r * 0.5, y + dy * r * 0.5, z + dz * r * 0.5, r * 1.45, r * 1.45, 1.15]], { sides: 7, few: 0, ends: -0.2 });
  f.loft([['head', x, y, z, r * 1.05, r * 1.05], ['head', x + dx * r * 0.7, y + dy * r * 0.7, z + dz * r * 0.7, r * 0.8, r * 0.8]], { sides: 6, few: 0, ends: 0.5, tone }, false);
}
const three = (f: Flesh, [x, y, z]: V, r: number, up: number, tone?: number) => { f.both((s) => ringed(f, [s * x, y, z], [s * 0.75, 0.3, 0.55], r, tone)); ringed(f, [0, y + up, z], [0, 0.6, 0.8], r, tone); };

// ---------- Boar-horses ----------
const SREDIT: Four = {
  trunk: [[-4.3, 6.8, 0.6, 1], [-3.9, 7.1, 1.5, 2.1], [-2.6, 7.4, 2.2, 2.65], [-0.8, 7.45, 2.5, 2.95], [1, 7.55, 2.4, 2.9], [2.4, 7.7, 1.95, 2.5], [3.2, 7.75, 1.1, 1.6]], waist: 0, sides: 14, sag: 0.16,
  neck: [[2.2, 8, 1.55, 2], [3.2, 8.5, 1.3, 1.65], [3.8, 8.9, 1.15, 1.45], [4.2, 9.1, 1, 1.3]], head: [[3.9, 9.3, 1, 1.25], [4.5, 9.65, 1.3, 1.6], [5.2, 9.5, 1.2, 1.6], [5.75, 8.8, 0.95, 1.25], [6.05, 8, 0.7, 0.8]],
  fore: { x: 1.25, at: [[2.3, 7], [1.75, 4.9], [2.1, 2.6], [2.05, 0.6]], girth: [[0.85, 1.35], [0.8, 1.05], [0.72, 0.82], [0.66, 0.7], [0.62, 0.66], [0.58, 0.6], [0.66, 0.68], [0.74, 0.42]], foot: 'pad', toe: 0.45 },
  hind: { x: 1.25, at: [[-3, 7.1], [-2.3, 4.5], [-3.1, 2.1], [-2.95, 0.6]], girth: [[0.95, 1.5], [0.9, 1.2], [0.74, 0.86], [0.64, 0.7], [0.6, 0.64], [0.56, 0.58], [0.62, 0.64], [0.7, 0.42]], foot: 'pad', toe: 0.45 },
  tail: [[-4.2, 8.1, 0.22, 0.22], [-4.6, 7.2, 0.15, 0.15], [-4.7, 5.8, 0.1, 0.1], [-4.72, 4.6, 0.16, 0.1, 0.5], [-4.72, 3.9, 0.04, 0.04, 0.4]],
};
const NOSE: readonly (readonly [z: number, y: number, r: number])[] = [[6, 8, 0.68], [6.45, 7.1, 0.58], [6.75, 6, 0.48], [6.85, 4.8, 0.4], [6.85, 3.6, 0.33], [6.9, 2.5, 0.27], [7.1, 1.6, 0.22]];
function sredit(id: string, name: string, k: number, tusk: number, says: Beast['says'], { head = 1, legs = 1 } = {}): Beast {
  const P = (x: number, y: number, z: number): V => [x * k, y * k, z * k], h = (z: number, y: number): [number, number] => [4 + (z - 4) * head, 9.2 + (y - 9.2) * head];
  const q: Four = { ...sized({ ...SREDIT, head: SREDIT.head.map(([z, y, a, b]): Ring => [...h(z, y), a * head, b * head]) }, k, { legs }), extra: [1, 3, 5].map((i, n) => { const [z, y] = h(NOSE[i - (n ? 0 : 1)][0], NOSE[i - (n ? 0 : 1)][1]); return { name: `nose${n}`, on: n ? `nose${n - 1}` : 'head', at: P(0, y, z) }; }) }, bones = bonesOf(q), pace = Math.sqrt(k);
  const swing = (a: number, c: number) => (t: number): Record<string, V> => { const s = Math.sin(Math.PI * 2 * t); return { nose0: [c * 0.3 + 0.05 * s, a * s, 0], nose1: [c, a * 1.2 * Math.sin(Math.PI * 2 * t - 0.6), 0], nose2: [-0.35 - 0.3 * c + 0.1 * s, a * s, 0] }; };
  return {
    id, name, group: 'seanchan', bones, high: 10.1 * k, coats: [[HIDE[0], 0.38]], coat: (p) => (p[1] > 8.9 * k && p[2] < 3 * k ? 1.12 : 1) * (0.9 + 0.2 * NOISE([p[0], p[1] * 3, p[2]], 1.1 / k)), says,
    poses: [['', 'stand', 0.1], ['walk', 'walk', 0.12], ...(k > 0.6 ? [['rear', 'rear', 0.2]] as const : [])],
    seat: k > 0.6 ? { at: P(0, 10.35, 3), wide: 2.3 * k, foot: P(1.5, 8.3, 3.3), bone: 'chest' } : undefined,
    skin: (f) => {
      body(f, q);
      f.loft(NOSE.map(([z, y, r], i) => { const [a, b] = h(z, y); return [i < 1 ? 'head' : i < 3 ? 'nose0' : i < 5 ? 'nose1' : 'nose2', 0, b * k, a * k, r * k * head, r * k * head, 0.94 + 0.08 * (i % 2)] as const; }), { sides: 8, few: 4 });
      f.both((s) => { const e = (x: number, y: number, z: number) => { const [a, b] = h(z, y); return ['head', s * x * k * head, b * k, a * k] as const; }; const rim = [e(1.15, 10.7, 4.4), e(1.75, 10.9, 4), e(2.25, 10.2, 3.3), e(2.3, 9.1, 3), e(2, 8, 3.3), e(1.5, 7.3, 4), e(1.15, 7.9, 4.5)]; f.leaf(rim, 0.86); if (f.rich) for (const r of [[0, 1, 2], [4, 5, 6]]) f.leaf(r.map((i) => rim[i]).map(([b, x, y, z]) => [b, x * 1.02, y, z + 0.08 * k]), 1); });
      eyes(f, [1.12 * k * head, h(5.2, 9.7)[1] * k, h(5.35, 9.7)[0] * k], 0.1 * k * head);
      if (tusk) f.both((s) => f.loft(([[0.62, 7.9, 5.85, 0.27], [0.95, 6.6, 6.9, 0.26], [1.3, 5.5, 8.4, 0.23], [1.4, 5, 10.2, 0.18], [1.2, 5.3, 12.1, 0.12], [0.85, 6.2, 13.6, 0.04]] as const).map(([x, y, z, r]) => ['head', s * x * k, (7.9 + (y - 7.9) * tusk) * k, (5.85 + (z - 5.85) * tusk) * k, r * k * (0.5 + tusk / 2), r * k * (0.5 + tusk / 2), 2.5] as const), { sides: 6, few: 3 }, false));
      if (f.rich) for (const [pair, l] of [['fore', q.fore], ['hind', q.hind]] as const) f.both((s, side) => { for (const a of [-0.7, 0, 0.7]) f.bead(`${pair}-toe${side}`, [s * l.x + Math.sin(a) * 0.72 * k * legs, 0.24 * k, l.at[3][0] + (0.24 + Math.cos(a) * 0.42) * k], 0.15 * k, 1.7, 5); });
    },
    gaits: [
      joined(resting(q, bones, 'stand', { seconds: 6, spread: 0.3 * k }), swing(0.12, 0.05)),
      joined(stepping(q, bones, { id: 'walk', seconds: 2.1 * pace, stride: 7.6 * k, falls: falls.walk, down: 0.7, lift: 0.5 * k, bob: 0.06 * k, nod: 0.05 }), swing(0.16, 0.1)),
      joined(stepping(q, bones, { id: 'trot', seconds: 1.15 * pace, stride: 10 * k, falls: falls.walk, down: 0.52, lift: 0.7 * k, bob: 0.12 * k, nod: 0.06 }), swing(0.1, -0.5)),
      joined(rearing(q, bones, { up: 0.95, neck: [0.15, 0.05, 0.25] }), (t) => ({ nose0: [-0.9, 0, 0], nose1: [-0.9 + 0.1 * Math.sin(Math.PI * 2 * t), 0, 0], nose2: [-0.7, 0, 0] })),
    ],
  };
}
const boarHorses: Beast[] = [
  sredit('sredit', 'Boar-horse bull', 1, 1, [
    { what: 'Huge, gray and wrinkled, it has a nose that hangs to the ground. Its tusks are three paces long and more, and as thick as a woman’s leg. Seanchan calls it s’redit. Luca calls it a boar-horse, for no one in the Westlands has seen one.', basis: 'book', src: [{ book: 'TFoH', ch: 17 }] },
    { what: 'It can rise on its hind legs, and does so in the show.', basis: 'book', src: [{ book: 'TFoH', ch: 38 }] }, real('Ten feet at the shoulder.', 'The build of an elephant, which it plainly is.')]),
  sredit('sredit-cow', 'Boar-horse cow', 0.84, 0.95, [
    { what: 'Luca has three: a bull, a cow with tusks almost as large as his, and a calf with none.', basis: 'book', src: [{ book: 'TFoH', ch: 13 }, { book: 'TFoH', ch: 17 }] }]),
  sredit('sredit-calf', 'Boar-horse calf', 0.42, 0, [
    { what: 'The calf of Luca’s show is shorter than a horse, though likely as heavy, and has no tusks yet.', basis: 'book', src: [{ book: 'TFoH', ch: 13 }] }], { head: 1.15, legs: 1.15 }),
];

// ---------- Grolm ----------
const GROLM: Four = {
  trunk: [[-1.75, 1.5, 0.3, 0.35], [-1.45, 1.65, 0.72, 0.68], [-0.7, 1.95, 1, 0.95], [0.3, 2.35, 1.12, 1.08], [1.1, 2.6, 1.02, 0.98], [1.6, 2.7, 0.6, 0.62]], waist: 0, sides: 12, sag: 0.18, rough: 0.05,
  neck: [[1, 2.75, 0.92, 0.85], [1.5, 2.95, 0.84, 0.72], [1.85, 3.05, 0.78, 0.64]], head: [[1.7, 3.15, 0.72, 0.6], [2.15, 3.25, 0.86, 0.6], [2.6, 3.1, 0.76, 0.52], [3, 2.9, 0.5, 0.36]],
  fore: { x: 1, at: [[1.1, 2.35], [0.7, 1.5], [1.05, 0.75], [1.1, 0.22]], girth: [[0.36, 0.55], [0.34, 0.46], [0.28, 0.33], [0.25, 0.28], [0.2, 0.22], [0.2, 0.21], [0.22, 0.22], [0.36, 0.13]], foot: 'paw', toe: 0.42, toes: 4 },
  hind: { x: 1.02, at: [[-1, 1.75], [0.2, 1.75], [-1.15, 0.65], [-0.45, 0.2]], girth: [[0.42, 0.62], [0.42, 0.55], [0.34, 0.36], [0.28, 0.32], [0.2, 0.22], [0.19, 0.17], [0.22, 0.18], [0.4, 0.12]], foot: 'paw', toe: 0.6, toes: 4 },
  tail: [[-1.6, 1.55, 0.2, 0.2], [-1.75, 1.5, 0.16, 0.16], [-1.85, 1.45, 0.1, 0.1]],
};
const grolmBones = bonesOf(GROLM);
const grolm: Beast = {
  id: 'grolm', name: 'Grolm', group: 'seanchan', bones: grolmBones, high: 3.6, coats: [MOSS], coat: ([x, y, z]) => (y < 1.7 && Math.abs(x) < 0.8 ? 1.25 : 1) * (0.78 + 0.44 * NOISE([x, y, z], 3.2)),
  poses: [['', 'squat', 0.1], ['walk', 'walk', 0.1], ['leap', 'leap', 0.62]],
  skin: (f) => {
    body(f, GROLM);
    const r = (z: number, y: number, w: number, h: number, t: number) => ['head', 0, y, z, w, h, t] as const;
    f.loft([r(2.5, 3.08, 0.66, 0.42, 0.75), r(2.95, 2.98, 0.62, 0.36, 0.7), r(3.4, 2.8, 0.44, 0.3, 0.62), r(3.72, 2.5, 0.22, 0.2, 0.55), r(3.8, 2.2, 0.05, 0.07, 0.45)], { sides: 9, few: 4 }, false);
    f.loft([r(2.4, 2.7, 0.56, 0.2, 0.6), r(3, 2.55, 0.46, 0.15, 0.58), r(3.45, 2.5, 0.2, 0.08, 0.5)], { sides: 7, few: 0 }, false);
    three(f, [0.5, 3.66, 2.4], 0.11, 0.12, 0.08);
  },
  gaits: [
    resting(GROLM, grolmBones, 'squat', { down: [-0.05, -0.1, 0.15] }),
    stepping(GROLM, grolmBones, { id: 'walk', seconds: 1.15, stride: 2.6, falls: falls.trot, down: 0.64, lift: 0.3, bob: 0.06 }),
    stepping(GROLM, grolmBones, { id: 'leap', seconds: 0.8, stride: 14, falls: falls.bound, down: 0.2, lift: 1.5, bob: 0.9, arch: 0.3, carry: [0.1, 0, -0.1] }),
  ],
  says: [
    { what: 'As big as a bear and made like a frog, with a hide of gray-green leather. It has three eyes ringed with horn, and a wide hooked beak.', basis: 'book', src: [{ book: 'TGH', ch: 16 }] },
    { what: 'It waddles when it walks and runs in great leaps.', basis: 'book', src: [{ book: 'TGH', ch: 16 }, { book: 'Companion', ch: 'grolm' }] }],
};

// ---------- Torm ----------
const tormFrame: Four = (() => { const q = cat(2, { stout: 1.12, head: 1.06, tail: 0.05 }), foot = { toe: 0.42, toes: 6 }; return { ...q, fore: { ...q.fore, ...foot }, hind: { ...q.hind, ...foot } }; })();
const torm: Beast = hunter({
  id: 'torm', name: 'Torm', group: 'seanchan', q: tormFrame, high: 5, coats: [BRONZE], poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['run', 'gallop', 0.1], ['lie', 'lie', 0.1]],
  coat: ([x, y, z]) => (0.82 + 0.36 * ((Math.floor(z * 3.4 + 20) + Math.floor(Math.atan2(x, y - 3.5) * 5 + 20)) & 1)) * (y < 2.9 && Math.abs(x) < 0.5 ? 1.15 : 1),
  more: (f) => { three(f, [0.42, 5.28, 3.95], 0.085, 0.16, 1.6); ears(f, [0.42, 5.4, 3.3], [0.22, 0.24, -0.14], 0.15, 0.85, 0.35); f.bead('head', [0, 4.88, 4.34], 0.1, 0.3, 4); for (let i = 0; i < (f.rich ? 9 : 0); i++) { const z = -3 + i * 0.62, t = tormFrame.trunk, j = Math.max(1, t.findIndex((v) => v[0] >= z)), y = Math.min(t[j][1] + t[j][3], t[j - 1][1] + t[j - 1][3]); f.leaf([[z < -0.2 ? 'root' : 'chest', 0, y - 0.05, z + 0.25], [z < -0.2 ? 'root' : 'chest', 0, y - 0.05, z - 0.2], [z < -0.2 ? 'root' : 'chest', 0, y + 0.22, z - 0.28]], 0.7); } },
  also: { saddle: { paint: LEATHER_BROWN, skin: (f) => saddle(f, tormFrame, 1, false) } }, seat: { at: [0, 4.95, 0], wide: 1.8, foot: [1.06, 2.75, 0.18], bone: 'chest' }, low: 0.14,
  says: [
    { what: 'It is like a cat the size of a horse, if a cat had bronze scales, no tail, three eyes, and six toes on each foot that grip the stones of the street.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 42 }, { book: 'WH', ch: 18 }, { book: 'Companion', ch: 'torm' }] }, { what: 'Soldiers ride them, and horses that are not used to them go wild with fear.', basis: 'book', src: [{ book: 'WH', ch: 18 }, { book: 'CoT', ch: 28 }] }, real('A crest of low scales along the back.', 'The books don’t speak of its back.')],
});

// ---------- Corlm ----------
const CORLM: Two = {
  trunk: [[-1.5, 3.1, 0.25, 0.28], [-1.2, 3.1, 0.6, 0.6], [-0.5, 3.05, 0.86, 0.9], [0.3, 3.15, 0.86, 0.96], [0.9, 3.4, 0.62, 0.74], [1.2, 3.6, 0.3, 0.38]], low: 3, rough: 0.09, sides: 11,
  neck: [[0.8, 3.6, 0.52, 0.6], [1.12, 4.05, 0.4, 0.44], [1.28, 4.55, 0.32, 0.34], [1.32, 5, 0.29, 0.3]], head: [[1.12, 5.18, 0.26, 0.28], [1.42, 5.28, 0.36, 0.35], [1.74, 5.22, 0.3, 0.31], [1.92, 5.14, 0.2, 0.25]],
  tail: [[-1.35, 3.25, 0.32, 0.2], [-1.8, 3.2, 0.5, 0.13], [-2.3, 3, 0.6, 0.09], [-2.75, 2.8, 0.55, 0.07], [-3, 2.68, 0.25, 0.04]],
  leg: { x: 0.48, at: [[-0.15, 3], [0.35, 2.05], [-0.3, 1.1], [0, 0.17]], girth: [[0.44, 0.66], [0.4, 0.54], [0.3, 0.38], [0.22, 0.26], [0.18, 0.2], [0.15, 0.16], [0.16, 0.16], [0.16, 0.14]], foot: 'pad', toe: 0.62 },
  extra: pairs([['arm-up', 'chest', [0.5, 3.15, 0.95]], ['arm-low', 'arm-up', [0.62, 2.75, 1.05], true], ['ear', 'head', [0.15, 5.56, 1.38]]]),
};
const corlmBones = bonesOfTwo(CORLM), corlm: Beast = {
  id: 'corlm', name: 'Corlm', group: 'seanchan', bones: corlmBones, high: 6.7, coats: [EARTHEN, [GRAY[0], 0.36]], coat: (p) => { const n = NOISE(p, 1.7); return n > 0.62 ? 0.4 : n < 0.36 ? 1.55 : 0.95; },
  poses: [['', 'stand', 0.1], ['run', 'run', 0.1], ['sniff', 'sniff', 0.1]],
  skin: (f) => {
    bodyOfTwo(f, CORLM); talons(f, CORLM.leg, 3, 1, 0.1, 0.55);
    const r = (z: number, y: number, w: number, h: number, t: number) => ['head', 0, y, z, w, h, t] as const;
    f.loft([r(1.8, 5.18, 0.24, 0.27, 0.9), r(2.15, 5.16, 0.2, 0.26, 0.85), r(2.5, 5.02, 0.13, 0.19, 0.75), r(2.7, 4.78, 0.05, 0.1, 0.6), r(2.72, 4.62, 0.02, 0.03, 0.5)], { sides: 7, few: 4 }, false); f.loft([r(1.75, 4.95, 0.18, 0.09, 0.7), r(2.3, 4.85, 0.09, 0.06, 0.65)], { sides: 5, few: 0 }, false);
    eyes(f, [0.34, 5.38, 1.55], 0.065);
    f.both((s, side) => {
      f.loft([[`ear${side}`, s * 0.15, 5.5, 1.38, 0.09, 0.06], [`ear${side}`, s * 0.2, 5.95, 1.3, 0.16, 0.06], [`ear${side}`, s * 0.24, 6.4, 1.2, 0.13, 0.05], [`ear${side}`, s * 0.27, 6.75, 1.1, 0.03, 0.03]], { sides: 5, few: 3, tone: 0.8 });
      f.loft([['chest', s * 0.48, 3.25, 0.9, 0.12, 0.14], [`arm-low${side}`, s * 0.62, 2.75, 1.05, 0.085, 0.09], [`arm-low${side}`, s * 0.6, 2.62, 1.4, 0.06, 0.065], [`arm-low${side}`, s * 0.6, 2.6, 1.5, 0.07, 0.05]], { sides: 6, few: 3 });
      for (const a of f.rich ? [-0.5, -0.17, 0.17, 0.5] : []) f.loft([[`arm-low${side}`, s * (0.6 + 0.08 * a), 2.6, 1.5, 0.022, 0.022], [`arm-low${side}`, s * (0.6 + 0.26 * a), 2.56, 1.74, 0.02, 0.02], [`arm-low${side}`, s * (0.6 + 0.3 * a), 2.44, 1.88, 0.004, 0.004]], { sides: 4, tone: 0.45, ends: 0 }, false);
    });
    fringe(f, [['root', -1.25, 2.85, 0.45, 0.35], ['root', -0.5, 2.6, 0.72, 0.5], ['chest', 0.3, 2.6, 0.74, 0.5], ['chest', 0.95, 3.1, 0.52, 0.4], ['neck', 1.3, 3.9, 0.34, 0.36]], 0.85);
  },
  gaits: [
    still(CORLM, corlmBones, { id: 'stand', apart: 0.15, turns: { 'arm-upL': [0.1, 0, 0], 'arm-upR': [0.1, 0, 0] }, sway: { neck: [0.04, 0.15, 0], head: [0, 0.3, 0], earL: [0.3, 0, 0.1], earR: [-0.3, 0, 0.1], tail: [0.05, 0.1, 0] } }),
    still(CORLM, corlmBones, { id: 'sniff', seconds: 2, apart: 0.3, turns: { root: [0.35, 0, 0], neck: [0.95, 0, 0], neck2: [0.75, 0, 0], head: [-0.75, 0, 0], tail: [-0.35, 0, 0] }, sway: { neck: [0.04, 0.16, 0], head: [0.05, 0.2, 0], earL: [0.2, 0, 0], earR: [-0.2, 0, 0] } }),
    striding(CORLM, corlmBones, { id: 'walk', seconds: 1, stride: 4.2, down: 0.6, lift: 0.4, bob: 0.06, bobble: 0.06, swing: { tail: [0, 0.12, 0] } }),
    striding(CORLM, corlmBones, { id: 'run', seconds: 0.55, stride: 9.5, down: 0.34, lift: 0.9, bob: 0.16, lean: 0.14, turns: { neck: [0.35, 0, 0], head: [-0.4, 0, 0], tail: [-0.2, 0, 0], earL: [-0.6, 0, 0], earR: [-0.6, 0, 0], 'arm-upL': [0.6, 0, 0], 'arm-upR': [0.6, 0, 0] }, swing: { tail: [0, 0.15, 0] } }),
  ],
  says: [
    { what: 'It looks like a bird with no wings and is covered in hair, mottled gray, black and brown. Counting its crest it is taller than a man, and the crest is a pair of ears that never rest.', basis: 'book', src: [{ book: 'WH', ch: 18 }, { book: 'Companion', ch: 'corlm' }] },
    { what: 'Seanchan uses them as trackers, for they follow prey by scent and by sound.', basis: 'book', src: [{ book: 'WH', ch: 18 }, { book: 'Companion', ch: 'corlm' }] }],
};

// ---------- Lopar ----------
const LOPAR: Four = {
  trunk: [[-3, 3.1, 0.5, 0.6], [-2.65, 3.2, 1.05, 1.1], [-1.7, 3.35, 1.32, 1.35], [-0.5, 3.5, 1.42, 1.5], [0.7, 3.95, 1.5, 1.72], [1.6, 4.2, 1.3, 1.6], [2.2, 4.1, 0.85, 1.1], [2.45, 4, 0.4, 0.6]], waist: 0, sides: 13, sag: 0.12,
  neck: [[1.6, 4.3, 1.05, 1.15], [2.2, 4.4, 0.92, 0.98], [2.7, 4.45, 0.82, 0.85]], head: [[2.45, 4.5, 0.66, 0.66], [2.85, 4.6, 0.9, 0.9], [3.35, 4.5, 0.92, 0.92], [3.75, 4.35, 0.72, 0.74], [3.98, 4.2, 0.45, 0.46, 1.1]],
  fore: { x: 1.05, at: [[1.6, 3.7], [1.05, 2.6], [1.35, 1.3], [1.35, 0.4]], girth: [[0.62, 0.95], [0.6, 0.78], [0.52, 0.6], [0.46, 0.5], [0.4, 0.42], [0.37, 0.38], [0.38, 0.38], [0.5, 0.28]], foot: 'paw', toe: 0.45, toes: 6 },
  hind: { x: 1.02, at: [[-2, 3.2], [-1.35, 2.2], [-2.15, 1.05], [-2, 0.36]], girth: [[0.62, 1.05], [0.58, 0.82], [0.48, 0.56], [0.4, 0.44], [0.34, 0.38], [0.33, 0.34], [0.34, 0.34], [0.46, 0.26]], foot: 'paw', toe: 0.5, toes: 6 },
  tail: [[-2.9, 3.5, 0.16, 0.16], [-3.15, 3.35, 0.14, 0.14], [-3.3, 3.1, 0.1, 0.1], [-3.35, 2.95, 0.04, 0.04]],
};
const loparBones = bonesOf(LOPAR);
/** Rows of plates that lap like tiles, over the back or round a leg. */
function plates(f: Flesh, q: Four, from: number, to: number, rows: number) {
  const at = (z: number, j: number, out: number): readonly [string, number, number, number] => { const r = q.trunk, i = Math.min(r.length - 1, Math.max(1, r.findIndex((v) => v[0] >= z))), a = r[i - 1], b = r[i], u = (z - a[0]) / (b[0] - a[0]), m = [1, 2, 3].map((e) => (a[e] as number) + ((b[e] as number) - (a[e] as number)) * u); return [z < q.waist ? 'root' : 'chest', Math.sin(j) * (m[1] + out), m[0] + Math.cos(j) * (m[2] + out), z]; };
  const n = f.rich ? 8 : 4, m = f.rich ? rows : 2;
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const z0 = from + ((to - from) * i) / m, z1 = from + ((to - from) * (i + 1.15)) / m, a = -1.5 + (3 * j) / n, b = a + 3 / n, e = 0.18, l = 0.07; f.leaf([at(z0, a, e), at(z0, b, e), at(z1, b, l), at(z1, a, l)], 0.85 + 0.22 * ((i + j) % 2), false); }
}
const lopar: Beast = {
  id: 'lopar', name: 'Lopar', group: 'seanchan', bones: loparBones, high: 5.6, coats: [RUSSET, [RUSSET[0], 0.75]], coat: ([x, y, z]) => (y < 2.6 && Math.abs(x) < 0.9 ? 1.12 : 1) * (0.9 + 0.2 * NOISE([x, y * 2, z], 1.3)),
  poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['rear', 'rear', 0.2], ['lie', 'lie', 0.1]],
  skin: (f) => {
    body(f, LOPAR); f.both((s) => ringed(f, [s * 0.5, 4.82, 4], [s * 0.45, 0.1, 0.88], 0.13, 0.06));
    f.loft([['head', 0, 3.85, 3.55, 0.56, 0.16, 0.85], ['head', 0, 3.8, 4.05, 0.42, 0.1, 0.85]], { sides: 7, few: 0 }); f.both((s) => f.bead('head', [s * 0.1, 4.42, 4.14], 0.045, 0.2, 4));
    if (f.rich) for (let i = 0; i < 6; i++) { const x = -0.3 + i * 0.12; f.leaf([['head', x - 0.05, 4.02, 4.14 - Math.abs(x) * 0.25], ['head', x + 0.05, 4.02, 4.14 - Math.abs(x) * 0.25], ['head', x, 3.82, 4.16 - Math.abs(x) * 0.25]], 2.6, false); }
  },
  also: { mail: { paint: [IRON[0], 1], skin: (f) => { plates(f, LOPAR, 1.9, -2.5, 7); f.both((s, side) => f.loft([[`fore-up${side}`, s * 1.25, 3.6, 1.5, 0.5, 0.75, 0.9], [`fore-up${side}`, s * 1.24, 3, 1.25, 0.52, 0.72, 1.05], [`fore-up${side}`, s * 1.2, 2.55, 1.08, 0.5, 0.6, 0.85]], { sides: 7, few: 3 }, false)); } } },
  gaits: [
    resting(LOPAR, loparBones, 'stand', { spread: 0.25, down: [0.1, 0.05, -0.1] }),
    stepping(LOPAR, loparBones, { id: 'walk', seconds: 1.5, stride: 5.6, falls: falls.walk, down: 0.66, lift: 0.5, bob: 0.07, carry: [0.1, 0.05, -0.1] }),
    stepping(LOPAR, loparBones, { id: 'gallop', seconds: 0.62, stride: 15, falls: falls.bound, down: 0.28, lift: 1, bob: 0.25, arch: 0.28, carry: [0.2, 0, -0.2] }),
    rearing(LOPAR, loparBones, { up: 1, neck: [0.45, 0.2, 0.2] }), lying(LOPAR, { paws: true, neck: [0.15, 0.1, 0] }),
  ],
  says: [
    { what: 'Half again as large as the largest bear, with a hairless hide of reddish brown, a round head, no ears that show, and two dark eyes ringed with horn.', basis: 'book', src: [{ book: 'ACoS', ch: 26 }, { book: 'KoD', ch: 'prologue' }, { book: 'Companion', ch: 'lopar' }] },
    { what: 'In battle it wears a coat of leather with plates of metal. On its hind legs it stands ten feet tall.', basis: 'book', src: [{ book: 'KoD', ch: 'prologue' }, { book: 'Companion', ch: 'lopar' }] }],
};

// ---------- Raken and to'raken ----------
interface Flyer { id: string; name: string; k: number; span: number; horns: number; coats: readonly Paint[]; coat: NonNullable<Beast['coat']>; leg: number; says: Beast['says'] }
function raken({ id, name, k, span, horns: horned, coats, coat, leg, says }: Flyer): Beast {
  const R = ([z, y, w, h, t]: Ring): Ring => [z * k, y * k, w * k, h * k, t], P = (x: number, y: number, z: number): V => [x * k, y * k, z * k], W = (x: number, y: number, z: number): V => [1.3 * k + (x - 1.3) * (span / 2 - 1.3 * k) / 45.7, y * k, z * k * (span / k / 94)];
  const q: Two = {
    trunk: ([[-4.9, 4.9, 0.4, 0.42], [-4.1, 4.95, 0.9, 0.95], [-2, 5.05, 1.3, 1.35], [0.5, 5.3, 1.5, 1.6], [2.8, 5.65, 1.42, 1.5], [4.2, 5.95, 0.95, 1.05], [4.8, 6.05, 0.5, 0.6]] as Ring[]).map(R), low: 3, sides: 11,
    neck: ([[3.9, 6.2, 0.9, 1], [5.6, 7.3, 0.62, 0.68], [7.2, 8.7, 0.48, 0.52], [8.4, 10.2, 0.4, 0.44], [9, 11, 0.38, 0.42]] as Ring[]).map(R), head: ([[8.7, 11.3, 0.4, 0.42], [9.5, 11.5, 0.6, 0.56], [10.5, 11.25, 0.52, 0.48], [11.5, 10.85, 0.38, 0.34], [12, 10.65, 0.2, 0.2]] as Ring[]).map(R),
    tail: ([[-4.6, 4.95, 0.5, 0.5], [-7.5, 4.7, 0.32, 0.32], [-11.5, 4, 0.2, 0.2], [-16, 3.4, 0.13, 0.13], [-20.5, 3.2, 0.08, 0.08], [-24, 3.3, 0.03, 0.03]] as Ring[]).map(R),
    leg: { x: 1.15 * k, at: [[-0.6 * k, 4.9 * k], [1.3 * k, 3.5 * k], [-1.1 * k, 1.9 * k], [-0.1 * k, 0.3 * k]], girth: ([[0.55, 0.9], [0.5, 0.7], [0.36, 0.42], [0.28, 0.32], [0.24, 0.26], [0.2, 0.22], [0.22, 0.22], [0.22, 0.2]] as const).map(([a, b]) => [a * k * leg, b * k * leg] as const), foot: 'pad', toe: 1.1 * k },
    extra: pairs([['wing-in', 'chest', P(1.3, 6.5, 2.6)], ['wing-mid', 'wing-in', W(11, 6.9, 4.4), true], ['wing-out', 'wing-mid', W(23, 7.1, 6.2), true], ['fold', 'chest', P(1.3, 6.5, 2.6)]]),
  };
  const bones = bonesOfTwo(q), SHUT = ['wing-inL', 'wing-inR'], OPEN = ['foldL', 'foldR'], low = -1.5 * k, pace = Math.sqrt(k);
  const aloft = { neck: [0.42, 0, 0], neck2: [0.3, 0, 0], head: [-0.55, 0, 0], tail: [-0.14, 0, 0], tail2: [-0.06, 0, 0] } satisfies Record<string, V>, tuck = [1.5, -1.9, 1.9, 1.1];
  const seat = (f: Flesh, z: number, y: number, bone: string) => f.loft([[bone, 0, y + 0.55, z - 0.75, 0.42, 0.08], [bone, 0, y + 0.3, z - 0.6, 0.5, 0.16], [bone, 0, y + 0.14, z - 0.1, 0.4, 0.16], [bone, 0, y + 0.2, z + 0.45, 0.32, 0.14], [bone, 0, y + 0.55, z + 0.62, 0.2, 0.08]], { sides: 8, few: 4 }, false), top = (z: number) => { const i = Math.max(1, q.trunk.findIndex((v) => v[0] >= z)), a = q.trunk[i - 1], b = q.trunk[i], u = (z - a[0]) / (b[0] - a[0]); return a[1] + a[3] + (b[1] + b[3] - a[1] - a[3]) * u; }, front = 1.7 * k, behind = front - 2.1;
  return {
    id, name, group: 'seanchan', bones, high: 7.1 * k, coats, coat, says,
    poses: [['', 'crouch', 0.1], ['stand', 'stand', 0.1], ['run', 'run', 0.1], ['fly', 'fly', 0.2], ['glide', 'glide', 0.1]],
    seat: { at: [0, top(front) + 0.3, front], wide: 3 * k, foot: [1.55 * k, top(front) - 2.1, front + 0.5], bone: 'chest' },
    skin: (f) => {
      bodyOfTwo(f, q); talons(f, q.leg, 4, 2, 0.17 * k * leg, 0.8);
      bothWings(f, k, W, P);
      const r = (z: number, y: number, w: number, h: number, t: number) => ['head', 0, y * k, z * k, w * k, h * k, t] as const;
      f.loft([r(10.2, 11.1, 0.56, 0.16, 0.62), r(11.5, 10.68, 0.42, 0.13, 0.62), r(12.15, 10.5, 0.2, 0.1, 0.6)], { sides: 7, few: 0 }, false); f.loft([r(9.9, 10.85, 0.42, 0.18, 0.85), r(11.4, 10.45, 0.3, 0.12, 0.8), r(11.95, 10.35, 0.14, 0.07, 0.75)], { sides: 6, few: 0 });
      for (let i = 0; i < horned; i++) { const z = 10.9 - i * 0.75, y = 11.5 + i * 0.28; f.loft([r(z, y, 0.15, 0.17, 1.3), r(z + 0.12, y + 0.55, 0.1, 0.11, 1.35), r(z + 0.4, y + 1, 0.02, 0.02, 1.4)], { sides: 5, few: 3 }, false); }
      eyes(f, [0.56 * k, 11.65 * k, 9.95 * k], 0.11 * k);
    },
    also: { saddle: { paint: LEATHER_BROWN, skin: (f) => { seat(f, front, top(front), 'chest'); seat(f, behind, top(behind), behind < q.trunk[3][0] ? 'root' : 'chest'); const round = f.rich ? 14 : 4; for (const z of [front, behind]) { const i = Math.max(1, q.trunk.findIndex((v) => v[0] >= z)), a = q.trunk[i - 1], b = q.trunk[i], u = (z - a[0]) / (b[0] - a[0]), m = [1, 2, 3].map((e) => (a[e] as number) + ((b[e] as number) - (a[e] as number)) * u), bone = z < q.trunk[3][0] ? 'root' : 'chest', at = (j: number, e: number) => { const t = (j / round) * Math.PI * 2; return [bone, Math.cos(t) * (m[1] + 0.1), m[0] + Math.sin(t) * (m[2] + 0.1), z + e] as const; }; for (let j = 0; j < round; j++) f.leaf([at(j, -0.1), at(j + 1, -0.1), at(j + 1, 0.1), at(j, 0.1)], 0.75, false); } } } },
    gaits: [
      still(q, bones, { id: 'crouch', lift: low, seconds: 5, gone: SHUT, turns: { neck: [0.25, 0, 0], neck2: [0.1, 0, 0], head: [-0.15, 0, 0], tail: [0.02, 0.15, 0], tail2: [-0.02, 0.25, 0] }, sway: { neck: [0.03, 0.12, 0], head: [0, 0.2, 0], tail2: [0, 0.1, 0] } }),
      still(q, bones, { id: 'stand', gone: SHUT, sway: { neck: [0.03, 0.12, 0], head: [0, 0.25, 0], tail: [0, 0.08, 0] } }),
      striding(q, bones, { id: 'run', seconds: 0.95 * pace, stride: 12 * k, down: 0.46, lift: 1.1 * k, bob: 0.3 * k, gone: OPEN, lean: -0.06, turns: { neck: [0.3, 0, 0], head: [-0.25, 0, 0], tail: [-0.1, 0, 0], 'wing-inL': [0, 0, 0.5], 'wing-inR': [0, 0, -0.5], 'wing-midL': [0, 0, 0.12], 'wing-midR': [0, 0, -0.12] }, swing: { 'wing-inL': [0, 0, 0.12], 'wing-inR': [0, 0, 0.12], tail: [0, 0.1, 0] } }),
      flying({ id: 'fly', seconds: 1.5 * pace, stride: 70 * pace, gone: OPEN, rise: 0.7 * k, tuck, turns: { ...aloft }, wings: [['wing-in', 0.42, 0.12], ['wing-mid', 0.22, 0, 0.08], ['wing-out', 0.3, -0.06, 0.16]] }),
      flying({ id: 'glide', seconds: 6, stride: 330 * pace, gone: OPEN, tuck, turns: { ...aloft }, wings: [['wing-in', 0.03, 0.14], ['wing-mid', 0.02, -0.03, 0.1], ['wing-out', 0.04, -0.06, 0.2]] }),
    ],
  };
}
/** Both pairs of wings: the open ones, and the same wings folded along the back. */
function bothWings(f: Flesh, k: number, W: (x: number, y: number, z: number) => V, P: (x: number, y: number, z: number) => V) {
  f.both((s, side) => {
    const [i, m, o, d] = ['wing-in', 'wing-mid', 'wing-out', 'fold'].map((n) => n + side), root: V = P(1.2, 6.5, 2.6);
    webbed(f, [i, root], [[m, W(11, 6.9, 4.4)], [o, W(23, 7.1, 6.2)]], [[o, W(47, 7.1, 1)], [o, W(40, 7, -6.5)], [o, W(30, 6.9, -10.5)], [m, W(18, 6.7, -11)]], [i, P(1, 5.5, -3.6)], s, 0.3 * k, 0.9);
    webbed(f, [d, root], [[d, P(3.1, 9.2, -2.2)], [d, P(2.9, 6.6, 4.4)]], [[d, P(2.5, 8.7, -11)], [d, P(3, 7.2, -9.5)], [d, P(2.9, 5.7, -7.5)], [d, P(2.4, 4.8, -5)]], [d, P(1, 5.5, -3.6)], s, 0.28 * k, 0.9);
  });
}
const wings = (k: number) => (p: V) => 0.84 + 0.32 * NOISE(p, 0.42 / k);
const flyers: Beast[] = [
  raken({ id: 'raken', name: 'Raken', k: 1, span: 94, horns: 2, leg: 1, coats: [[HIDE[0], 0.34]], coat: wings(1), says: [
    { what: 'Longer in the body than a horse, gray and leathery, with a long neck, a thin tail that goes on and on, two legs, and ribbed wings like a bat’s. It crouches on the ground and carries two.', basis: 'book', src: [{ book: 'KoD', ch: 12 }, { book: 'CoT', ch: 28 }, { book: 'TPoD', ch: 22 }, { book: 'Companion', ch: 'raken' }] },
    { what: 'To rise it must run, awkwardly, beating its wings, until it stumbles into the air.', basis: 'book', src: [{ book: 'TPoD', ch: 24 }, { book: 'KoD', ch: 12 }] }, real('Ninety-four feet from tip to tip.', 'The Companion gives ninety to a hundred.')] }),
  raken({ id: 'toraken', name: 'To’raken', k: 1.36, span: 126, horns: 1, leg: 1.18, coats: [EARTHEN], coat: (p) => { const n = NOISE(p, 0.55); return n > 0.6 ? 0.62 : n < 0.38 ? 1.3 : 1; }, says: [
    { what: 'The larger kind, which carries loads and many passengers. Its hide is mottled brown.', basis: 'book', src: [{ book: 'TPoD', ch: 6 }, { book: 'WH', ch: 18 }, { book: 'Companion', ch: 'to’raken' }] }, real('A hundred and twenty-six feet from tip to tip.', 'The Companion gives more than a hundred and twenty.')] }),
];
export const seanchan: Beast[] = [...boarHorses, grolm, torm, corlm, lopar, ...flyers];
