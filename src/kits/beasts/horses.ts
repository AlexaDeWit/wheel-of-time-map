// Horses, from Bela to the great Dhurrans, with the mule, the donkey, and what they wear.
import { Biome } from '../../contracts';
import { chance } from '../model';
import { ASH, BAY, BLACK, BROWN, DUN, GRAY, LEATHER, OAK, STRAW, TAN, WHITE, type Paint } from '../travelers/stuffs';
import type { Beast } from './beast';
import { body, bonesOf, bow, falls, lying, resting, stepping, type Four, type Ring } from './four';
import type { Flesh, V } from './rig';

interface Build {
  /** Feet at the shoulder. A hand is a third of a foot. */
  high: number;
  /** Against a good riding horse of the same height: trunk, legs, neck and head. */
  stout?: number; bone?: number; crest?: number; head?: number; long?: number;
  /** How far the neck rises, in radians on top of the usual. */
  arch?: number;
  feather?: number; mane?: number; ears?: number; brush?: boolean; shaggy?: number;
}
/** A riding horse of five feet, in feet. Every build starts from it. */
const TRUNK: Ring[] = [[-2.5, 4.25, 0.3, 0.45], [-2.3, 4.25, 0.62, 0.72], [-1.75, 4.22, 0.86, 0.88], [-1.05, 4.02, 0.86, 0.95], [-0.3, 3.82, 0.9, 0.99], [0.45, 3.8, 0.87, 1.06], [1.1, 3.9, 0.76, 1.12], [1.7, 3.95, 0.66, 0.96], [2.15, 3.9, 0.46, 0.66], [2.3, 3.9, 0.26, 0.4]];
const NECK: Ring[] = [[1.25, 4.3, 0.46, 0.86], [1.9, 4.8, 0.36, 0.72], [2.45, 5.4, 0.28, 0.55], [2.85, 5.95, 0.24, 0.44], [3.1, 6.3, 0.2, 0.34]];
const HEAD: Ring[] = [[3, 6.42, 0.15, 0.2], [3.24, 6.32, 0.25, 0.34], [3.53, 6.05, 0.27, 0.42], [3.84, 5.74, 0.205, 0.32], [4.12, 5.44, 0.17, 0.24], [4.36, 5.18, 0.185, 0.23, 0.86], [4.48, 5.04, 0.14, 0.16, 0.7]];
const scale = (rows: Ring[], k: number, wide: number, high = wide): Ring[] => rows.map(([z, y, w, h, t]) => [z * k, y * k, w * k * wide, h * k * high, t]);
const swing = (rows: Ring[], [z0, y0]: [number, number], a: number, by = 1): Ring[] => rows.map(([z, y, w, h, t]) => { const u = (z - z0) * by, v = (y - y0) * by; return [z0 + u * Math.cos(a) - v * Math.sin(a), y0 + v * Math.cos(a) + u * Math.sin(a), w, h, t]; });

function frame({ high, stout = 1, bone = 1, crest = 1, head = 1, long = 1, arch = 0, feather = 0, brush, shaggy = 0 }: Build): Four {
  const k = high / 5, t = bone * k, foot = (v: number): number => v * k;
  const neck = swing(scale(NECK, k, stout * 0.5 + 0.5, crest), [1.3 * k, 4.3 * k], arch), end = neck[neck.length - 1], was = NECK[4], skull = swing(scale(HEAD, k, head), [was[0] * k, was[1] * k], arch * 0.35, head).map(([z, y, w, h, o]): Ring => [z + end[0] - was[0] * k, y + end[1] - was[1] * k, w, h, o]);
  const g = (rows: [number, number][]) => rows.map(([w, d], i) => [w * t * (i < 2 ? stout / bone : 1), d * t * (i < 2 ? stout / bone : 1)] as const);
  return {
    trunk: scale(TRUNK, k, stout, stout * 0.6 + 0.4).map(([z, ...r]): Ring => [z * long, ...r]), waist: 0.2 * k, neck, head: skull, rough: shaggy, sides: 12,
    fore: { x: 0.42 * k * stout, at: [[1.6 * k, foot(3.9)], [1.28 * k, foot(2.95)], [1.42 * k, foot(1.7)], [1.4 * k, foot(0.48)]], girth: g([[0.36, 0.72], [0.3, 0.52], [0.25, 0.36], [0.215, 0.28], [0.175, 0.195], [0.11, 0.125], [0.135, 0.145], [0.2, 0.23]]), foot: 'hoof', toe: 0.24 * k, feather },
    hind: { x: 0.44 * k * stout, at: [[-1.7 * k * long, foot(4.3)], [-1.2 * k * long, foot(3.1)], [-2.12 * k * long, foot(1.92)], [-1.95 * k * long, foot(0.48)]], girth: g([[0.44, 0.9], [0.4, 0.76], [0.32, 0.56], [0.25, 0.4], [0.165, 0.24], [0.115, 0.135], [0.14, 0.15], [0.2, 0.22]]), foot: 'hoof', toe: 0.24 * k, feather },
    tail: (brush ? [[-2.45, 4.7, 0.1, 0.1], [-2.7, 4.3, 0.08, 0.08], [-2.82, 3.4, 0.06, 0.06], [-2.84, 3, 0.1, 0.12, 0.45], [-2.84, 2.3, 0.05, 0.05, 0.45]] as Ring[] : [[-2.42, 4.75, 0.11, 0.11, 0.6], [-2.72, 4.45, 0.17, 0.17, 0.5], [-2.95, 3.7, 0.22, 0.24, 0.45], [-2.95, 2.7, 0.21, 0.24, 0.42], [-2.88, 1.75, 0.07, 0.09, 0.4]] as Ring[]).map(([z, y, w, h, o]): Ring => [z * k * long, y * k, w * k, h * k, o]),
  };
}
/** Ears, eyes and a mane that falls to one side. */
function dress(f: Flesh, q: Four, { high, mane = 1, ears = 1 }: Build, hair: number) {
  const k = high / 5, [pz, py] = q.head[1], [ez, ey, ew, eh] = q.head[2];
  f.both((s) => {
    f.loft([['head', s * 0.13 * k, py + 0.2 * k, pz - 0.06 * k, 0.075 * k, 0.06 * k], ['head', s * 0.17 * k, py + (0.2 + 0.24 * ears) * k, pz - 0.06 * k, 0.085 * k, 0.05 * k], ['head', s * 0.15 * k, py + (0.2 + 0.5 * ears) * k, pz + 0.02 * k, 0.015 * k, 0.015 * k]], { sides: 5, few: 3, tone: 0.92 });
    f.bead('head', [s * ew * 0.93, ey + eh * 0.42, ez - 0.04 * k], 0.06 * k, 0.12);
    f.bead('head', [s * q.head[5][2] * 0.75, q.head[5][1] + 0.03 * k, q.head[5][0] + 0.03 * k], 0.035 * k, 0.2, 4);
  });
  if (!mane) return;
  const n = q.neck, line = [0, 1, 2, 3, 4].map((i) => { const r = n[i], a = n[Math.max(0, i - 1)], b = n[Math.min(4, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { z: r[0] - ((b[1] - a[1]) / l) * r[3], y: r[1] + ((b[0] - a[0]) / l) * r[3], w: r[2], on: i < 1 ? 'chest' : i < 3 ? 'neck' : 'neck2' }; }), long = 0.62 * mane * k;
  f.loft(line.map((p, i): [string, number, number, number, number, number] => [p.on, 0.02 * k, p.y, p.z, 0.07 * k, (i ? 0.13 : 0.05) * k]), { sides: 5, few: 3, tone: hair }, false);
  const m = f.rich ? 4 : 2; // locks, from the crest down one side
  for (let i = 0; i < 4; i++) for (let j = 0; j < m; j++) {
    const a = line[i], b = line[i + 1], u = j / m, v = (j + 1) / m, mid = (o: 'z' | 'y' | 'w', x: number) => a[o] + (b[o] - a[o]) * x, fall = long * (f.rich ? 0.8 + 0.4 * chance(i * 7 + j, 3) : 1) * (i ? 1 : 0.6);
    f.leaf([[a.on, 0.04 * k, mid('y', u) + 0.07 * k, mid('z', u)], [b.on, 0.04 * k, mid('y', v) + 0.07 * k, mid('z', v)], [b.on, mid('w', v) * 1.02 + 0.05 * k, mid('y', v) - fall * 0.55, mid('z', v) + 0.14 * k], [a.on, mid('w', (u + v) / 2) * 1.08 + 0.06 * k, mid('y', (u + v) / 2) - fall, mid('z', (u + v) / 2) + 0.2 * k], [a.on, mid('w', u) * 1.02 + 0.05 * k, mid('y', u) - fall * 0.55, mid('z', u) + 0.14 * k]], hair * (0.9 + 0.2 * (j % 2)), false);
  }
  f.leaf([['head', -0.08 * k, py + 0.3 * k, pz - 0.02 * k], ['head', 0.08 * k, py + 0.3 * k, pz - 0.02 * k], ['head', 0.05 * k, ey + eh * 0.9, ez + 0.02 * k], ['head', -0.02 * k, ey + eh * 0.75, ez + 0.1 * k]], hair, false);
}
/** A saddle with its girth and stirrups, a blanket and a bridle. */
function saddle(f: Flesh, q: Four, k: number) {
  const over = (z: number, out: number, n: number) => { const r = q.trunk, i = Math.max(1, r.findIndex((v) => v[0] >= z)), a = r[i - 1], b = r[i], u = (z - a[0]) / (b[0] - a[0]), m = [1, 2, 3].map((j) => (a[j] as number) + ((b[j] as number) - (a[j] as number)) * u); return Array.from({ length: n + 1 }, (_, j): V => { const t = -1.25 + (2.5 * j) / n; return [Math.sin(t) * (m[1] * (1 - 0.1 * Math.cos(t)) + out), m[0] + Math.cos(t) * (m[2] + out), z]; }); };
  const sheet = (z0: number, z1: number, out: number, tone: number, cut: number, steps = 2) => { const n = f.rich ? 8 : 4, rows = Array.from({ length: (f.rich ? steps : 1) + 1 }, (_, i) => over(z0 + ((z1 - z0) * i) / (f.rich ? steps : 1), out, n)); const on = [f.index('chest'), 0, 0] as [number, number, number]; for (let i = 1; i < rows.length; i++) for (let j = cut; j < n - cut; j++) { const [a, b, c, d] = [rows[i - 1][j], rows[i][j], rows[i][j + 1], rows[i - 1][j + 1]]; f.tri([a, b, c], [on, on, on], tone, false).tri([a, c, d], [on, on, on], tone, false); } };
  sheet(-0.95 * k, 0.95 * k, 0.05 * k, 1.35, 0, 3);
  const top = over(0, 0, 2)[1][1], s = (z: number, y: number, w: number, h: number, t = 1): [string, number, number, number, number, number, number] => ['chest', 0, top + y * k, z * k, w * k, h * k, t];
  f.loft([s(-0.78, 0.34, 0.34, 0.05), s(-0.62, 0.22, 0.44, 0.12), s(-0.2, 0.12, 0.34, 0.12), s(0.3, 0.16, 0.24, 0.12), s(0.56, 0.3, 0.16, 0.14), s(0.68, 0.46, 0.08, 0.08)], { sides: 8, few: 4 }, false);
  f.both((v) => { f.loft([['chest', v * 0.5 * k, top - 0.05 * k, 0.05 * k, 0.36 * k, 0.05 * k, 0.85], ['chest', v * 0.95 * k, top - 0.8 * k, 0.12 * k, 0.36 * k, 0.035 * k, 0.85], ['chest', v * 1 * k, top - 1.3 * k, 0.16 * k, 0.2 * k, 0.03 * k, 0.85]], { sides: 6, few: 3 }, false); f.loft([['chest', v * 1.02 * k, top - 1.25 * k, 0.18 * k, 0.035 * k, 0.03 * k, 0.7], ['chest', v * 1.02 * k, top - 2.05 * k, 0.18 * k, 0.035 * k, 0.03 * k, 0.7]], { sides: 4, few: 0 }, false); f.loft([['chest', v * 1.02 * k, top - 2.1 * k, 0.02 * k, 0.14 * k, 0.03 * k, 1.8], ['chest', v * 1.02 * k, top - 2.1 * k, 0.36 * k, 0.14 * k, 0.03 * k, 1.8]], { sides: 4, few: 0 }, false); });
  if (!f.rich) return;
  const g = q.trunk.find((r) => r[0] >= 0.45 * k)!; // the girth, and the straps of the bridle
  const hoop = (bone: string, [z, y, w, h]: Ring, lean: number, wide: number) => { const on = [f.index(bone), 0, 0] as [number, number, number], at = (j: number, e: number): V => { const a = (j / 12) * Math.PI * 2, c = Math.cos(a) * (w + 0.03 * k), u = Math.sin(a) * (h + 0.03 * k); return [c, y + u * Math.cos(lean) - e * Math.sin(lean), z + u * Math.sin(lean) + e * Math.cos(lean)]; }; for (let j = 0; j < 12; j++) { const [a, b, c, d] = [at(j, -wide), at(j + 1, -wide), at(j + 1, wide), at(j, wide)]; f.tri([a, b, c], [on, on, on], 0.7, false).tri([a, c, d], [on, on, on], 0.7, false); } };
  hoop('chest', [g[0], g[1], g[2] * 1.02, g[3]], 0, 0.07 * k); hoop('head', q.head[4], 0.8, 0.035 * k); hoop('head', q.head[2], -0.35, 0.03 * k);
}
/** A padded collar, for a horse that draws. */
function collar(f: Flesh, q: Four, k: number) {
  const on = [f.index('chest'), 0, 0] as [number, number, number], r = q.neck[1], n = f.rich ? 14 : 6, m = f.rich ? 5 : 3, at = (i: number, j: number): V => { const a = (i / n) * Math.PI * 2, b = (j / m) * Math.PI * 2, d = 0.13 * k, w = r[2] * 1.25 + Math.cos(b) * d, h = r[3] * 1.3 + Math.cos(b) * d, e = Math.sin(b) * d * 1.3, u = Math.sin(a) * h, l = -0.5; return [Math.cos(a) * w * (1 - 0.2 * Math.sin(a)), r[1] - 0.3 * k + u * Math.cos(l) - e * Math.sin(l), r[0] - 0.12 * k + u * Math.sin(l) + e * Math.cos(l)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; f.tri([a, b, c], [on, on, on], j < m / 2 ? 1 : 0.8, false).tri([a, c, d], [on, on, on], j < m / 2 ? 1 : 0.8, false); }
}

interface Kind extends Build { id: string; name: string; group?: Beast['group']; coats: readonly Paint[]; coat?: Beast['coat']; hair?: number; wears?: 'saddle' | 'collar'; says: Beast['says']; poses?: Beast['poses']; pace?: number }
const STANCES: Beast['poses'] = [['', 'stand', 0.1], ['graze', 'graze', 0.2], ['walk', 'walk', 0.1]], MOUNT: Beast['poses'] = [...STANCES, ['run', 'gallop', 0.62]], DRAWS: Beast['poses'] = [['', 'stand', 0.1], ['walk', 'walk', 0.1]];
function horse(b: Kind): Beast {
  const q = frame(b), bones = bonesOf(q), k = b.high / 5, v = b.pace ?? 1, seat = q.trunk.find((r) => r[0] >= 0)!;
  return {
    id: b.id, name: b.name, group: b.group ?? 'road', bones, high: b.high, coats: b.coats, coat: b.coat, says: b.says, poses: b.poses ?? (b.wears === 'collar' ? DRAWS : STANCES),
    skin: (f) => { body(f, q); dress(f, q, b, b.hair ?? 0.42); },
    also: b.wears === 'saddle' ? { saddle: { skin: (f) => saddle(f, q, k), paint: LEATHER_BROWN } } : b.wears ? { collar: { skin: (f) => collar(f, q, k), paint: LEATHER_BROWN } } : undefined,
    seat: { at: [0, seat[1] + seat[3] + 0.2 * k, -0.15 * k], wide: seat[2] * 2, foot: [1.02 * k, seat[1] + seat[3] - 2.05 * k, 0.2 * k], bone: 'chest' },
    gaits: [
      resting(q, bones, 'stand', { spread: 0.12 * k }), resting(q, bones, 'graze', { down: bow(q, bones, 0.08), dip: 0.1, chew: 0.03, seconds: 5, spread: 0.45 * k }),
      stepping(q, bones, { id: 'walk', seconds: 1.15 * Math.sqrt(k), stride: 5.6 * k * v, falls: falls.walk, down: 0.63, lift: 0.35 * k, bob: 0.05 * k, nod: 0.07, carry: [0.12, 0, 0.05] }),
      stepping(q, bones, { id: 'trot', seconds: 0.72 * Math.sqrt(k), stride: 8.4 * k * v, falls: falls.trot, down: 0.42, lift: 0.62 * k, bob: 0.13 * k, nod: 0.01, carry: [0, 0, 0.06, -0.5] }),
      stepping(q, bones, { id: 'gallop', seconds: 0.46 * Math.sqrt(k), stride: 17 * k * v, falls: falls.gallop, down: 0.24, lift: 1.05 * k, bob: 0.22 * k, nod: 0.1, arch: 0.13, carry: [0.42, 0, -0.2, -0.9, 0.3] }),
      lying(q, { neck: [0.1, 0, 0.1] }),
    ],
  };
}
const LEATHER_BROWN: Paint = [`wood|${Biome.Blight}`, 0.75], CREAM: Paint = [`sail|${Biome.Snow}`, 0.92], BLACKS: Paint = [`metal|${Biome.BlastedLands}`, 0.75];
const real = (what: string, why: string): Beast['says'][number] => ({ what, basis: 'guess', why });
const NOISE = (p: V, s: number) => { const n = (x: number) => { const i = Math.floor(x), u = x - i, e = u * u * (3 - 2 * u); return [i, e] as const; }, [a, u] = n(p[0] * s + 9), [b, v] = n(p[1] * s + 5), [c, w] = n(p[2] * s + 31); let o = 0; for (const [i, x] of [[0, 1 - u], [1, u]]) for (const [j, y] of [[0, 1 - v], [1, v]]) for (const [l, z] of [[0, 1 - w], [1, w]]) o += x * y * z * chance((a + i) * 13 + (b + j) * 131, c + l); return o; };
/** White with patches, over a dye that is pale by itself. Patches are `dark`. */
export const patched = (dark: number, share: number, size: number, seed = 0) => (p: V) => (NOISE([p[0] + seed * 7.7, p[1], p[2]], 1 / size) < share ? dark : 1);

export const horses: Beast[] = [
  horse({ id: 'horse', name: 'Riding horse', high: 5, wears: 'saddle', coats: [BAY, BROWN, DUN, GRAY, [BLACKS[0], 0.8]], poses: MOUNT, says: [
    { what: 'Most who can afford it ride. Coats named in the books are bay, black, dun, gray, white, chestnut and roan.', basis: 'inferred', src: [{ book: 'EotW', ch: 10 }, { book: 'KoD', ch: 6 }], why: 'They are the coats of horses with names, and of those for sale in stables.' }, real('Fifteen hands high.', 'The size of a good riding horse today.')] }),
  horse({ id: 'bela', name: 'Shaggy mare', high: 4.55, stout: 1.14, bone: 1.1, crest: 1.1, mane: 1.35, feather: 0.8, shaggy: 0.05, arch: -0.12, wears: 'saddle', coats: [BROWN, [`wood|${Biome.Hills}`, 0.8]], says: [
    { what: 'Bela is shaggy and brown. She draws the al’Thors’ cart, and she is not large for a horse.', basis: 'book', src: [{ book: 'EotW', ch: 1 }, { book: 'EotW', ch: 23 }] }, real('Stout, with a long mane and hair over her hooves.', 'So are hill ponies that live out in the winter.')] }),
  horse({ id: 'warhorse', name: 'Warhorse', high: 5.35, stout: 1.1, bone: 1.12, crest: 1.16, arch: 0.16, mane: 1.1, wears: 'saddle', coats: [[BLACKS[0], 0.62], BAY, GRAY], poses: MOUNT, hair: 0.5, says: [
    { what: 'Lan rides a tall black stallion with a deep chest.', basis: 'book', src: [{ book: 'EotW', ch: 4 }] }, real('Sixteen hands, with a heavy arched neck.', 'As in statues of horses bred for war.')] }),
  horse({ id: 'tairen', name: 'Tairen horse', high: 5.1, stout: 0.93, bone: 0.9, crest: 0.9, arch: 0.2, mane: 0.9, head: 0.92, wears: 'saddle', coats: [CREAM, [BLACKS[0], 0.7], BAY], poses: MOUNT, pace: 1.06, says: [
    { what: 'Tear’s horses are fine, with arched necks. Others want them above all.', basis: 'book', src: [{ book: 'TFoH', ch: 41 }] }, real('Light bones and a small head.', 'So have the fastest riding horses of hot countries.')] }),
  horse({ id: 'razor', name: 'Domani razor', high: 5, stout: 0.97, bone: 0.95, wears: 'saddle', coats: [CREAM], poses: MOUNT, pace: 1.08, hair: 0.2,
    coat: ([x, y, z]) => (z > 2.6 || (z + y * 0.2 > 1.35 && z + y * 0.2 < 2.15) || (z - y * 0.35 > -1.75 && z - y * 0.35 < -0.85) || z - y * 0.35 < -3.6 || (y < 1.5 && x * z > 0) ? 0.2 : 1), says: [
    { what: 'Razors come from Arad Doman. Black meets white in lines as straight as if a razor had cut them.', basis: 'book', src: [{ book: 'KoD', ch: 6 }] }, { what: 'The one that Mat sees is some fifteen hands tall, with a deep girth, sloped shoulders and a level croup.', basis: 'book', src: [{ book: 'KoD', ch: 6 }] }, real('Where the lines run.', 'The book doesn’t say.')] }),
  horse({ id: 'dhurran', name: 'Dhurran stallion', high: 5.8, stout: 1.24, bone: 1.4, crest: 1.22, head: 1.04, mane: 1.15, feather: 1.35, wears: 'collar', coats: [BROWN, BAY, [BLACKS[0], 0.7]], poses: STANCES, pace: 0.9, says: [
    { what: 'Massive draft horses, strong and slow. Master al’Vere hires out a team when a load is beyond the farmers’ own.', basis: 'book', src: [{ book: 'EotW', ch: 4 }, { book: 'EotW', ch: 10 }] },
    { what: 'Loial rides a horse as tall and heavy as one of them, with hairy fetlocks.', basis: 'book', src: [{ book: 'TDR', ch: 7 }] }, real('More than seventeen hands, with a white foot under the hair.', 'The size of the largest working breeds of today.')] }),
  horse({ id: 'cart-horse', name: 'Cart horse', high: 4.95, stout: 1.15, bone: 1.18, crest: 1.1, feather: 0.9, mane: 1.15, arch: -0.1, wears: 'collar', coats: [BROWN, DUN, BAY, GRAY], poses: STANCES, pace: 0.92, says: [
    { what: 'Carts and wagons go behind shaggy horses that nobody would take for a fine mount.', basis: 'book', src: [{ book: 'ACoS', ch: 11 }, { book: 'ACoS', ch: 12 }] }, real('Its size and build.', 'A sound farm horse that does every kind of work.')] }),
  horse({ id: 'mule', name: 'Mule', high: 4.7, stout: 0.94, bone: 0.95, crest: 0.85, mane: 0.25, ears: 1.9, head: 1.1, brush: true, arch: -0.14, coats: [BROWN, [`wood|${Biome.BlastedLands}`, 0.7]], coat: (p) => (p[1] < 3 && Math.abs(p[2]) < 1.6 ? 1.35 : p[2] > 4 ? 1.5 : 1), poses: DRAWS, says: [
    { what: 'People of the Two Rivers are said to teach stubbornness to mules.', basis: 'book', src: [{ book: 'EotW', ch: 1 }] }, real('Long ears, a short mane and a pale belly and muzzle.', 'So are mules of today.')] }),
  horse({ id: 'donkey', name: 'Donkey', high: 3.7, stout: 0.98, bone: 1.05, crest: 0.9, mane: 0.2, ears: 2.4, head: 1.2, brush: true, arch: -0.2, coats: [GRAY, [`wood|${Biome.BlastedLands}`, 1]], coat: ([x, y, z]) => (z > 3.05 || y < 2.1 && Math.abs(z) < 1.2 ? 1.45 : Math.abs(x) < 0.07 || (Math.abs(z - 0.95) < 0.11 && y > 2.6) ? 0.55 : 1), poses: STANCES, says: [
    { what: 'Donkeys draw small carts in Whitebridge and in Ebou Dar.', basis: 'book', src: [{ book: 'EotW', ch: 26 }, { book: 'ACoS', ch: 22 }] }, real('Gray, with a dark cross over the shoulders.', 'Most donkeys have it.')] }),
];
export { BLACKS, CREAM, LEATHER_BROWN, NOISE, real, ASH, BLACK, LEATHER, OAK, STRAW, TAN, WHITE };
