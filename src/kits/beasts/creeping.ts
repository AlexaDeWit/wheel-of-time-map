// What crawls or swims: a chain of bones from the head to the tail for snakes, dolphins and the Worms, and four low legs for lizards.
import { Biome } from '../../contracts';
import { chance } from '../model';
import { BRINDLE, GRAY, PURPLE, type Paint } from './paints';
import type { Beast } from './beast';
import { eyes } from './farm';
import { bonesOf, body, falls, resting, stepping, type Four, type Ring } from './four';
import { real } from './horses';
import type { Bone, Flesh, Gait, Pose, Row, V } from './rig';

const TAU = Math.PI * 2;
/** Bones in a row from the middle to both ends, so that a bend in the middle doesn't swing the whole animal. The head is `c0`. */
function chain(points: readonly V[]): Bone[] {
  const mid = points.length >> 1, out: Bone[] = [{ name: `c${mid}`, parent: -1, at: points[mid] }], by = (n: string) => out.findIndex((b) => b.name === n);
  for (let i = mid - 1; i >= 0; i--) out.push({ name: `c${i}`, parent: by(`c${i + 1}`), at: points[i + 1] }); // it turns where it joins the one behind
  for (let i = mid + 1; i < points.length; i++) out.push({ name: `c${i}`, parent: by(`c${i - 1}`), at: points[i - 1] });
  return out;
}
/** A body along z, from the nose to the tail: distance from the nose as a share, height, half width, half height. */
type Slice = readonly [u: number, y: number, wide: number, high: number, tone?: number];
const along = (long: number, n: number, slices: readonly Slice[]): Row[] => slices.map(([u, y, w, h, t = 1]) => [`c${Math.min(n - 1, Math.floor(u * n))}`, 0, y, long * (0.5 - u), w, h, t]);
/** A wave that runs from the head to the tail. `side` bends it left and right, `up` up and down, and the tail bends most. */
const waving = (n: number, t: number, { side = 0, up = 0, waves = 1.4, grow = 0 }: { side?: number; up?: number; waves?: number; grow?: number }): Record<string, V> => {
  const mid = n >> 1, out: Record<string, V> = {};
  for (let i = 0; i < n; i++) { if (i === mid) continue; const u = (i + 0.5) / n, a = Math.cos(TAU * (waves * u - t)) * (TAU * waves / n) * (1 - grow + 2 * grow * u), s = i < mid ? -1 : 1; out[`c${i}`] = [up * a * s, side * a * s, 0]; }
  return out;
};
const glide = (id: string, seconds: number, stride: number, n: number, wave: Parameters<typeof waving>[2], more: (t: number) => Partial<Pose> = () => ({})): Gait => ({ id, seconds, stride, at(t) { const m = more(t); return { turns: { ...waving(n, t, wave), ...m.turns }, lift: m.lift }; } });

// ---------- The Worms of the Blight ----------
/** Forty feet of it. Its rings swell and shrink, and its mouth opens like a flower. */
const WORM = 12, LONG = 42, wormSlices: Slice[] = Array.from({ length: 30 }, (_, i) => { const u = i / 29, fat = 2.5 * Math.min(1, 0.72 + u * 1.6) * Math.sqrt(Math.max(0.02, 1 - ((u - 0.12) / 0.9) ** 4 * (u > 0.12 ? 1 : 0))), ring = i % 2 ? 1 : 0.9; return [u, fat * 0.86 * 0.96, fat * ring, fat * 0.86 * ring, i % 2 ? 1.08 : 0.72]; });
const wormRows = along(LONG, WORM, wormSlices), wormBones = [...chain(Array.from({ length: WORM }, (_, i): V => [0, 2, LONG * (0.5 - (i + 1) / WORM)])), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + Math.PI / 2; return { name: `petal${i}`, parent: -2, at: [Math.cos(a) * 1.45, 1.55 + Math.sin(a) * 1.3, LONG / 2 - 0.1] as V }; })].map((b, _, all) => (b.parent === -2 ? { ...b, parent: all.findIndex((c) => c.name === 'c0') } : b));
const gape = (open: number): Record<string, V> => Object.fromEntries(Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + Math.PI / 2; return [`petal${i}`, [-Math.sin(a) * open, Math.cos(a) * open, 0] as V]; }));
const worm: Beast = {
  id: 'worm', name: 'Worm of the Blight', group: 'shadow', bones: wormBones, high: 4.6, coats: [[PURPLE[0], 1.5]], coat: ([x, y, z]) => (y < 1.2 ? 1.3 : 1) * (0.85 + 0.3 * chance(Math.floor(z * 1.5) * 13 + Math.floor(Math.atan2(y - 2, x) * 3), 5)),
  poses: [['', 'crawl', 0.1], ['rear', 'rear', 0.1]],
  skin: (f) => {
    f.loft(wormRows, { sides: 12, few: 6, rough: 0.05, ends: 0.1 });
    f.loft([['c0', 0, 1.55, LONG / 2 - 0.15, 1.3, 1.15, 0.12], ['c0', 0, 1.55, LONG / 2 + 0.1, 1.15, 1, 0.08]], { sides: 10, few: 5, ends: -0.6 }, false);
    for (let i = 0; i < 5; i++) { // the lips, each with a row of teeth inside
      const a = (i / 5) * TAU + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (o: number, r: number, z: number) => [`petal${i}`, c * r - s * o, 1.55 + (s * r + c * o) * 0.9, LONG / 2 + z] as const;
      f.leaf([at(-0.95, 1.55, -0.3), at(0.95, 1.55, -0.3), at(0.75, 1.2, 1.1), at(0, 0.55, 2.1), at(-0.75, 1.2, 1.1)], 0.8);
      if (f.rich) { f.loft([[...at(0, 1.6, -0.3), 0.55, 0.4, 0.95], [...at(0, 1.25, 0.9), 0.4, 0.28, 0.9], [...at(0, 0.6, 2.05), 0.05, 0.05, 0.8]], { sides: 5 }); for (const [o, r, z] of [[-0.55, 1.12, 0.9], [0.55, 1.12, 0.9], [-0.3, 0.85, 1.45], [0.3, 0.85, 1.45], [-0.6, 1.35, 0.3], [0.6, 1.35, 0.3]] as const) f.leaf([at(o - 0.09, r, z), at(o + 0.09, r, z), at(o, r - 0.5, z + 0.1)], 4, false); }
    }
    if (f.rich) f.both((s) => { for (let i = 2; i < 27; i++) { const r = wormRows[i]; f.leaf([[r[0], s * r[4] * 0.93, r[2] - r[5] * 0.35, r[3] + 0.35], [r[0], s * r[4] * 0.93, r[2] - r[5] * 0.35, r[3] - 0.35], [r[0], s * (r[4] + 0.35), Math.max(0.02, r[2] - r[5] * 1.0), r[3] - 0.5]], 0.45); } });
  },
  gaits: [
    glide('crawl', 3, 9, WORM, { side: 0.32, waves: 1.2 }, (t) => ({ turns: { ...waving(WORM, t, { side: 0.32, waves: 1.2 }), ...gape(0.12 + 0.1 * Math.sin(TAU * t)) } })),
    glide('rear', 4, 0, WORM, {}, (t) => { const s = Math.sin(TAU * t), w = waving(WORM, t, { side: 0.16, waves: 1 }); for (const [i, a] of [[0, 0.62], [1, 0.42], [2, 0.1], [3, -0.42], [4, -0.5]] as const) w[`c${i}`] = [a, w[`c${i}`][1], 0]; return { turns: { ...w, ...gape(0.75 + 0.2 * s) } }; }),
  ],
  says: [
    { what: 'The worms are huge and purplish. They hunt the Blight in packs, piping as they come, and even a Myrddraal does not stand against one. Nothing less than cutting it to pieces kills it.', basis: 'book', src: [{ book: 'EotW', ch: 49 }, { book: 'ToM', ch: 'prologue' }] },
    { what: 'The worm is forty-two feet long and ringed. Its five lips are full of teeth, and it crawls on a fringe of hooks.', basis: 'guess', why: 'Nobody in the books looks long enough to tell. It is ours, drawn from the bristle worms of the sea.' }],
};

// ---------- Snakes ----------
const SNAKE = 22, snakeLong = 23, coil = along(snakeLong, SNAKE, [[0, 0.2, 0.1, 0.08], [0.008, 0.22, 0.2, 0.14], [0.022, 0.24, 0.3, 0.19], [0.04, 0.24, 0.28, 0.2], [0.06, 0.24, 0.2, 0.2], [0.1, 0.27, 0.26, 0.27], [0.18, 0.33, 0.33, 0.33], ...[0.25, 0.32, 0.4, 0.48, 0.56, 0.64].map((u): Slice => [u, 0.38, 0.38, 0.38]), [0.72, 0.33, 0.34, 0.33], [0.8, 0.27, 0.27, 0.27], [0.88, 0.19, 0.19, 0.19], [0.95, 0.1, 0.1, 0.1], [1, 0.03, 0.02, 0.02]]);
const snake: Beast = {
  id: 'marsh-snake', name: 'Great snake of the marshes', group: 'wild', bones: chain(Array.from({ length: SNAKE }, (_, i): V => [0, 0.33, snakeLong * (0.5 - (i + 1) / SNAKE)])), high: 0.76, coats: [BRINDLE], poses: [['', 'rest', 0.1], ['crawl', 'crawl', 0.1]],
  coat: ([x, y, z]) => (y < 0.2 ? 1.5 : Math.abs(x) < 0.2 + 0.14 * Math.sin(z * 3.2) ? 0.5 : 1), skin: (f) => { f.loft(coil, { sides: 8, few: 4 }); f.both((s) => f.bead('c0', [s * 0.19, 0.32, snakeLong * 0.478], 0.035, 0.1, 5)); },
  gaits: [glide('rest', 8, 0, SNAKE, { side: 0.8, waves: 2.1 }, (t) => { const w = waving(SNAKE, 0.1, { side: 0.8, waves: 2.1 }); w.c0 = [w.c0[0], w.c0[1] + 0.15 * Math.sin(TAU * t), 0]; return { turns: w }; }), glide('crawl', 2.4, 9, SNAKE, { side: 0.6, waves: 2 })],
  says: [{ what: 'Luca shows a huge snake that came from the marshes of Illian. It is as long as four men.', basis: 'book', src: [{ book: 'TFoH', ch: 37 }] }, real('Mottled, and as thick as a man’s thigh.', 'The build of the great constrictors of warm marshes.')],
};

// ---------- Dolphins ----------
const SWIM = 7, dolphinLong = 8.5, sleek = along(dolphinLong, SWIM, [[0, 0, 0.05, 0.05], [0.03, 0.01, 0.1, 0.08], [0.085, 0.02, 0.15, 0.12], [0.11, 0.1, 0.27, 0.27], [0.18, 0.13, 0.42, 0.45], [0.3, 0.1, 0.56, 0.62], [0.42, 0.08, 0.58, 0.66], [0.55, 0.08, 0.5, 0.58], [0.68, 0.08, 0.34, 0.42], [0.8, 0.07, 0.19, 0.28], [0.9, 0.05, 0.08, 0.17], [0.95, 0.04, 0.05, 0.1]]);
const dolphin: Beast = {
  id: 'dolphin', name: 'Dolphin', group: 'wild', bones: chain(Array.from({ length: SWIM }, (_, i): V => [0, 0.05, dolphinLong * (0.5 - (i + 1) / SWIM)])), high: 1.6, coats: [[GRAY[0], 0.5]], coat: ([, y, z]) => (y < -0.15 ? 2 : y > 0.35 || z < -2.5 ? 0.75 : 1.1), poses: [['', 'swim', 0.1], ['leap', 'leap', 0.5]],
  skin: (f) => {
    f.loft(sleek, { sides: 10, few: 5 }); const Z = (u: number) => dolphinLong * (0.5 - u);
    f.loft([['c3', 0, 0.6, Z(0.5), 0.08, 0.42], ['c3', 0, 0.98, Z(0.55), 0.05, 0.28], ['c3', 0, 1.28, Z(0.61), 0.012, 0.05]], { sides: 6, few: 3, ends: 0 });
    f.both((s) => { f.loft([['c1', s * 0.4, -0.2, Z(0.27), 0.26, 0.07], ['c1', s * 0.85, -0.5, Z(0.32), 0.17, 0.05], ['c1', s * 1.2, -0.72, Z(0.39), 0.03, 0.015]], { sides: 5, few: 3 }); f.leaf([['c6', 0, 0.04, Z(0.92)], ['c6', s * 0.55, 0.04, Z(0.965)], ['c6', s * 1, 0.04, Z(1.03)], ['c6', s * 0.5, 0.04, Z(1.015)], ['c6', 0, 0.04, Z(0.99)]], 0.9); f.bead('c0', [s * 0.27, 0.06, Z(0.115)], 0.035, 0.1, 5); });
  },
  gaits: [
    glide('swim', 0.9, 11, SWIM, { up: 0.34, waves: 0.7, grow: 0.6 }, () => ({ lift: [0, -0.9, 0] })),
    glide('leap', 1.6, 18, SWIM, {}, (t) => { const k = t * 2 - 1, turns: Record<string, V> = { c3: [k * 0.95 * Math.min(1, (1 - Math.abs(k)) * 5), 0, 0] }; for (let i = 0; i < SWIM; i++) if (i !== 3) turns[`c${i}`] = [i < 3 ? 0.13 : -0.15, 0, 0]; return { turns, lift: [0, 5.2 * (1 - k * k) - 1.6, 0] }; }),
  ],
  says: [{ what: 'Scores of them keep pace with Wavedancer on the way to Tanchico, rolling and leaping beside the ship.', basis: 'book', src: [{ book: 'TSR', ch: 20 }] }, real('Its foot point is the surface of the water.', 'So that it can be set on any sea.')],
};

// ---------- Lizards ----------
/** A low lizard two feet long, with its legs out to the sides. */
const LOW: Four = {
  trunk: [[-0.34, 0.14, 0.07, 0.06], [-0.26, 0.15, 0.12, 0.09], [-0.1, 0.155, 0.165, 0.115], [0.1, 0.155, 0.165, 0.115], [0.24, 0.155, 0.12, 0.1], [0.32, 0.16, 0.07, 0.07]], waist: 0, sides: 9, neck: [[0.25, 0.16, 0.1, 0.085], [0.33, 0.17, 0.095, 0.08], [0.39, 0.175, 0.09, 0.075]], head: [[0.37, 0.18, 0.09, 0.07], [0.44, 0.185, 0.125, 0.08], [0.53, 0.17, 0.11, 0.065], [0.61, 0.15, 0.06, 0.04]],
  fore: { x: 0.2, at: [[0.22, 0.16], [0.14, 0.14], [0.24, 0.07], [0.245, 0.03]], girth: [[0.05, 0.06], [0.045, 0.05], [0.04, 0.042], [0.034, 0.036], [0.03, 0.03], [0.028, 0.028], [0.03, 0.03], [0.045, 0.022]], foot: 'paw', toe: 0.07, toes: 5 }, hind: { x: 0.2, at: [[-0.26, 0.16], [-0.16, 0.14], [-0.28, 0.07], [-0.27, 0.03]], girth: [[0.06, 0.08], [0.055, 0.07], [0.045, 0.048], [0.036, 0.04], [0.032, 0.032], [0.028, 0.028], [0.03, 0.03], [0.045, 0.022]], foot: 'paw', toe: 0.08, toes: 5 },
  tail: [[-0.31, 0.145, 0.085, 0.07], [-0.48, 0.12, 0.085, 0.07], [-0.66, 0.085, 0.065, 0.055], [-0.84, 0.05, 0.03, 0.03], [-0.92, 0.035, 0.01, 0.01]],
};
const scaled = (q: Four, k: number): Four => { const r = ([z, y, w, h, t]: Ring): Ring => [z * k, y * k, w * k, h * k, t], l = (v: Four['fore']) => ({ ...v, x: v.x * k, toe: v.toe * k, at: v.at.map(([a, b]) => [a * k, b * k]) as unknown as Four['fore']['at'], girth: v.girth.map(([a, b]) => [a * k, b * k] as const) }); return { ...q, trunk: q.trunk.map(r), waist: q.waist * k, neck: q.neck.map(r), head: q.head.map(r), tail: q.tail.map(r), fore: l(q.fore), hind: l(q.hind) }; };
function lizard(id: string, name: string, q: Four, high: number, coats: readonly Paint[], coat: Beast['coat'], more: (f: Flesh) => void, says: Beast['says']): Beast {
  const bones = bonesOf(q), k = high / 0.27, pace = Math.sqrt(k);
  const swing = (g: Gait, a: number): Gait => ({ id: g.id, seconds: g.seconds, get stride() { return g.stride; }, at(t) { const p = g.at(t), s = Math.sin(TAU * t); return { ...p, turns: { ...p.turns, neck: [p.turns.neck[0], a * s, 0], tail: [0, a * 1.6 * s, 0], tail2: [0, a * 2 * Math.sin(TAU * (t - 0.2)), 0] } }; } });
  return { id, name, group: 'wild', bones, high, coats, coat, says, poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1]], skin: (f) => { body(f, q); more(f); }, gaits: [swing(resting(q, bones, 'stand', { seconds: 6 }), 0.08), swing(stepping(q, bones, { id: 'walk', seconds: 0.9 * pace, stride: 0.34 * k, falls: falls.trot, down: 0.6, lift: 0.03 * k, peel: 0.15, bob: 0.004 * k }), 0.2)] };
}
const WATER: Four = { ...scaled(LOW, 9), head: ([[0.37, 0.18, 0.09, 0.07], [0.44, 0.18, 0.115, 0.075], [0.56, 0.16, 0.085, 0.05], [0.74, 0.14, 0.06, 0.035], [0.84, 0.14, 0.055, 0.035]] as Ring[]).map(([z, y, w, h]): Ring => [z * 9, y * 9, w * 9, h * 9]), tail: ([[-0.31, 0.145, 0.1, 0.085], [-0.5, 0.13, 0.08, 0.085], [-0.75, 0.1, 0.045, 0.075], [-1, 0.07, 0.025, 0.055], [-1.16, 0.05, 0.008, 0.02]] as Ring[]).map(([z, y, w, h]): Ring => [z * 9, y * 9, w * 9, h * 9]) };
const ridge = (f: Flesh) => { const n = f.rich ? 16 : 5; for (let i = 0; i < n; i++) { const z = 2.4 - (i / (n - 1)) * 10, q = [...WATER.tail.slice(1)].reverse().concat(WATER.trunk), j = Math.max(1, q.findIndex((v) => v[0] >= z)), a = q[j - 1], b = q[j], u = (z - a[0]) / (b[0] - a[0]), top = a[1] + a[3] + (b[1] + b[3] - a[1] - a[3]) * u, bone = z > 0 ? 'chest' : z > -2.8 ? 'root' : z > -5.94 ? 'tail' : 'tail2', l = f.rich ? 0.34 : 0.9; for (const x of f.rich && z > -5.9 ? [-0.3, 0.3] : [0]) f.leaf([[bone, x, top - 0.1, z + l], [bone, x, top - 0.1, z - l], [bone, x, top + 0.24, z - l * 0.6]], 0.7); } };
const lizards: Beast[] = [
  lizard('gara', 'Gara, a lizard of the Waste', LOW, 0.27, [['metal', 0.42]], ([x, , z]) => (Math.abs(x) < 0.13 && Math.sin(z * 34) > 0.35 ? 2.3 : 0.9), (f) => eyes(f, [0.1, 0.225, 0.5], 0.014), [
    { what: 'It is thick and grows to two feet, with yellow stripes on bronze scales. It is slow, yet its bite can kill a bull.', basis: 'book', src: [{ book: 'TSR', ch: 48 }] }]),
  lizard('water-lizard', 'Toothed water lizard', WATER, 2.5, [[`wood|${Biome.Blight}`, 0.6]], ([, y, z]) => (y < 1 ? 1.5 : Math.sin(z * 3) > 0.5 ? 0.75 : 1), (f) => { ridge(f); f.both((s) => { f.bead('head', [s * 0.5, 2.2, 4.3], 0.17, 0.9, 6); f.bead('head', [s * 0.58, 2.24, 4.38], 0.1, 0.1, 5); if (f.rich) for (let i = 0; i < 9; i++) { const z = 5 + i * 0.3, x = 0.8 - i * 0.036; f.leaf([['head', s * x, 1.3, z - 0.08], ['head', s * x, 1.3, z + 0.08], ['head', s * (x + 0.02), 1.02, z]], 3.4, false); } }); }, [
    { what: 'Among the dangers that Moiraine meets in her testing are water lizards, three spans from end to end and full of teeth.', basis: 'book', src: [{ book: 'NS', ch: 10 }] }, real('The build of a crocodile.', 'It is the only beast of today that fits the words.')]),
];
export const creeping: Beast[] = [worm, snake, dolphin, ...lizards];
