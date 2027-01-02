// The grounds of the White Tower, piece by piece: gates and the wall, gardens, the yards where Warders train, stables and
// barracks, and the fence round the Waygate in the Grove. settlements/tower-grounds.ts stands them on the map.
import { Biome } from '../../contracts';
import { EARTH, GROUND, LANE, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { bed, bench, fishes, fountain, rose, SCARLET, SNOW, VIOLET, DEEP } from '../andor/palace-build';
import { book, house, lamp, rows, type Main } from './build';
import { WAY } from './grounds-parts';
import { DARK, GRAY, GRAYED, PAVING, SLATE, WHITE } from './mats';

type P = readonly [number, number];
const Q = Math.PI / 2, LEAF: Mat = 'leaf', IRON = DARK, ROSE: Mat = `sail|${Biome.Blight}`;
const near = (b: Raise, lo: number, hi: number) => b.between(lo, hi);

/** The wall from a to b, in bays. */
export function precinct(b: Raise, [ax, az]: P, [bx, bz]: P) { const long = Math.hypot(bx - ax, bz - az); b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays('precinct-wall', WHITE, long, 0, { seen: 0 }); }
/** A square pier where it ends or turns a corner. */
export const pier = (b: Raise, x: number, z: number) => b.put('box', WHITE, x, -3, z, { size: [15, 50, 15], seen: 0, shade: 0.99 }).put('box', WHITE, x, 47, z, { size: [17, 2, 17], seen: 0, shade: 1.04 });
/** A gate in it. The way through runs along z, and +z is outside. `k` is its size, and the leaves stand open `ajar` of a half turn. */
export function gateway(b: Raise, k = 1, ajar = 0.46) {
  const size = [WAY.w * k, WAY.h * k, WAY.thick * Math.max(0.62, k)] as const, z = -WAY.thick * Math.max(0.62, k) * 0.5 + 1.2; b.put('precinct-way', WHITE, 0, 0, 0, { size, seen: 0 });
  for (const s of [1, -1]) { const leaf = b.from(-s * (WAY.half * k - 0.2), 0, z, s > 0 ? -ajar * Math.PI : Math.PI + ajar * Math.PI), w = WAY.half * k - 0.3; leaf.put('gate-leaf', 'wood', 0, 0.2, 0, { size: [w, 27 * k - 0.4, undefined], seen: 0, shade: 0.9 }).put('gate-straps', IRON, 0, 0.2, 0, { size: [w, 18 * k, undefined], seen: 4, shade: 1.3 }); }
  for (const s of [-1, 1]) { lamp(b.from(0, 0, size[2] / 2), s * (WAY.half * k + 4), 11 * k); if (size[1] < 50) pier(b, s * (size[0] / 2 + 5), 0); } // a low gate in a high wall
}
/** The guardhouse inside the North Gate. Its door is in the notch that looks to +z. */
export function starHouse(b: Raise) {
  b.put('star-walls', GRAY, 0, 0, 0, { seen: 0, shade: GRAYED }).put('star-roof', SLATE, 0, 15, 0, { seen: 0, shade: 0.62 });
  for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + Math.PI / 6 + (i * Math.PI) / 3; for (const s of [-1, 1]) { const turn = a - Math.PI / 2 + s * (Math.PI / 3), nx = -Math.sin(turn), nz = Math.cos(turn), c = [34 / Math.sqrt(3) * Math.cos(a), 34 / Math.sqrt(3) * Math.sin(a)], t = [Math.cos(turn), Math.sin(turn)], o = s * (i === 5 ? 7.4 : 9.2), w = b.from(c[0] + t[0] * o + nx * 0.1, 0, c[1] + t[1] * o + nz * 0.1, turn); if (i === 5 && s > 0) w.put('portal', GRAY, 0, 0.3, 0, { size: [7.6, 11.4, 1.2], shade: GRAYED * 1.2 }).put('door-arched', 'wood', 0, 0.3, 0.1, { shade: 0.95 }); else w.put('window-small', 'wood', 0, 5.4, 0.1); } }
  lamp(b.from(0, 0, 19.6), 0, 9);
}

/** Bare beaten earth, a hundred and fifty feet by three hundred, and the stands of arms under the trees round it. Long along z. */
export const YARD = { w: 150, d: 300 } as const;
export function practiceYard(b: Raise, { trees = true } = {}) {
  const X = YARD.w / 2, Z = YARD.d / 2; b.put('strip', EARTH, 0, 0, 0, { size: [YARD.w, 0.2, YARD.d], seen: 0, shade: 1.05 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -Z + 20 + i * 32.5, at = b.from(s * (X + 7), 0, z + near(b, -3, 3), s > 0 ? Q : -Q); if (i % 4 === 3) { at.put('stone-bench', WHITE, 0, 0, 0, { seen: 2 }); continue; } if (i % 2) at.put('lath-stand', 'wood', 0, 0, 0, { shade: near(b, 0.95, 1.15) }); else at.put('staff-stand', 'wood', 0, 0, 0, { shade: near(b, 0.95, 1.15) }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.from((i - 1.5) * 34, 0, s * (Z + 8), s > 0 ? Math.PI : 0).put(i % 2 ? 'lath-stand' : 'staff-stand', 'wood', 0, 0, 0);
  for (const [x, z] of [[-48, -118], [-20, -124], [14, -120], [44, -116], [-52, 120], [50, 118]] as const) b.put('strike-post', 'wood', x, 0, z, { turn: x, seen: 3, shade: 0.9 });
  for (const s of [-1, 1]) b.put('barrel', 'wood', s * (X + 6), 0, 2, { shade: 0.95 });
  if (trees) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.tree(s * (X + 24 + near(b, -4, 8)), -Z + 12 + i * 55, near(b, 48, 64), { kind: i % 3 === 1 ? 'leatherleaf' : 'oak' });
}
/** The palace that the Amyrlin of that day wanted, as far as it got: diggings, walls begun, cranes, and a wooden model of it all. */
export function palaceWorks(b: Raise) {
  b.put('strip', GROUND, 0, 0, 0, { size: [300, 0.2, 400], seen: 0, shade: 0.9 });
  const pit = b.from(10, 0, -40);
  for (const [x, z, w, d] of [[0, -96, 190, 9], [0, 96, 190, 9], [-92, 0, 9, 190], [92, 0, 9, 190], [0, 0, 180, 7], [-30, 48, 7, 92], [34, -48, 7, 92]] as const) pit.put('strip', DARK, x, 0, z, { size: [w, 0.3, d], seen: 0, shade: 0.35 });
  for (const [x, z, w, d, h] of [[-58, -96, 64, 5, 5], [30, -96, 84, 5, 7], [-92, 40, 5, 96, 4], [92, -44, 5, 86, 6], [50, 96, 72, 5, 3.4], [-30, 62, 4, 40, 3], [34, -60, 4, 50, 5]] as const) for (let i = 0, n = Math.max(1, Math.round(Math.max(w, d) / 20)); i < n; i++) { const t = (i + 0.5) / n - 0.5, H = h * (0.72 + 0.28 * b.rng()); pit.put('block', WHITE, x + (w > d ? t * w : 0), 0, z + (d > w ? t * d : 0), { size: [w > d ? w / n : w, H, d > w ? d / n : d], seen: 0, shade: 0.95 }); }
  for (const [x, z, t, k] of [[-20, -30, 0.5, 1.5], [60, 62, 2.4, 1.6], [-70, 84, 4, 1.35]] as const) pit.put('crane', 'wood', x, 0, z, { turn: t, size: [9 * k, 34 * k, 28 * k], seen: 0 });
  pit.put('scaffold', 'wood', 34, 0, -90, { seen: 0 }).put('scaffold', 'wood', -86, 0, 40, { turn: Q, seen: 0 });
  for (let i = 0; i < 14; i++) b.put('block-heap', i % 3 ? WHITE : GRAY, -128 + (i % 7) * 42 + near(b, -5, 5), 0, 100 + Math.floor(i / 7) * 22 + near(b, -3, 3), { turn: near(b, -0.3, 0.3), seen: 0, shade: i % 3 ? 0.95 : 0.8 });
  for (const [x, z, t] of [[-124, 146, 0.3], [-60, 152, 1.9], [30, 150, 2.8]] as const) b.put('grain-cart', 'wood', x, 0, z, { turn: t, seen: 0 });
  // The model. People go in and out of it at a crouch.
  const m = b.from(92, 0, 166, 0.2), part = (shape: 'block' | 'cone' | 'tower', x: number, z: number, w: number, h: number, d: number, up = 0, shade = 1) => m.put(shape, 'wood', x, up, z, { size: [w, h, d], seen: 0, shade }); part('block', 0, 0, 74, 7, 26); part('block', 0, -4, 40, 11, 14, 0, 1.06);
  for (const s of [-1, 1]) { part('block', s * 30, 0, 14, 9, 32, 0, 1.06); for (const t of [-1, 1]) { part('tower', s * 34, t * 14, 5, 13, 5); part('cone', s * 34, t * 14, 6, 5.7, 6, 12.3, 0.8); } for (let i = 0; i < 3; i++) m.put('window-small', 'wood', s * (8 + i * 5), 2, 13.1, { size: [2.6, undefined, undefined], shade: 0.5 }); } part('tower', 0, -4, 12, 20, 12); part('cone', 0, -4, 14, 7.8, 14, 19.2, 0.8);
}

/** The largest of the Tower's gardens: ponds full of lilies and fish, beds, a great fountain, and three bridges like hoops. */
export function waterGarden(b: Raise, { trees = true } = {}) {
  for (const [x, z, w, d, t] of [[-92, -46, 180, 118, 0.25], [88, 44, 190, 112, -0.2], [96, -92, 112, 74, 0.4]] as const) {
    const at = b.from(x, 0, z, t); at.put('pond-rim', WHITE, 0, 0, 0, { size: [w, undefined, d], seen: 0, shade: 0.95 }).put('pond-water', WATER, 0, 0, 0, { size: [w, undefined, d], seen: 0 });
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.34 * Math.sqrt((i + 0.6) / 7), s = near(b, 13, 22); at.put('lilies', LEAF, r * Math.cos(a) * w, 0.4, r * Math.sin(a) * d, { size: [s, undefined, s], turn: a, seen: 4 }).put('lily-flowers', i % 3 ? SNOW : ROSE, r * Math.cos(a) * w, 0.4, r * Math.sin(a) * d, { size: [s, undefined, s], turn: a, seen: 2 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, x1 = 0.455 * w * Math.cos(a), z1 = 0.455 * d * Math.sin(a); at.put('iris-leaves', LEAF, x1, 0.2, z1, { size: [10, undefined, 10], turn: a, seen: 4, shade: 1.1 }).put('iris-heads', i % 2 ? DEEP : VIOLET, x1, 0.2, z1, { size: [10, undefined, 10], turn: a, seen: 2, shade: 1.2 }); }
    fishes(at, 0.1 * w, 0.4, 0, 26); fishes(at, -0.22 * w, 0.4, 0.1 * d, 22);
  }
  for (const [x, z, t] of [[-92, -46, 1.5], [88, 44, 1.3], [96, -92, 0.9]] as const) { const k = x < 0 ? 1.6 : x === 88 ? 1.55 : 1.15; b.put('lace-bridge', WHITE, x, 0, z, { size: [38 * k * 1.06, 11 * Math.min(1.5, k), 9], turn: t, seen: 0 }); }
  fountain(b, -46, 92, 46); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, x = -46 + 40 * Math.cos(a), z = 92 + 40 * Math.sin(a); if (i % 2) bench(b, x, z, a + Q); else bed(b, x, z, 15, [SCARLET, SNOW, VIOLET, ROSE][i / 2]); }
  for (const [x, z, k] of [[-176, 60, 0], [-150, 96, 1], [-170, 128, 2], [10, -10, 3], [18, -44, 0], [-8, -104, 1], [176, 120, 2], [140, 132, 3], [30, 134, 1], [182, -36, 0], [0, 26, 2]] as const) { bed(b, x, z, 18, [SCARLET, SNOW, VIOLET, ROSE][k]); if (k % 2) rose(b, x + 15, z + 3, 7, [SCARLET, SNOW, VIOLET, ROSE][(k + 1) % 4]); }
  for (const pts of [[[-200, 20], [-120, 30], [-46, 50], [-10, 20], [10, -60], [30, -160]], [[-46, 134], [20, 110], [0, 60], [-10, 20]]] as P[][]) for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); b.put('strip', PAVING, (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, { size: [l + 6, 0.16, 8], turn: Math.atan2(c[1] - a[1], c[0] - a[0]), seen: 0, shade: 1.1 }); }
  if (trees) for (const [x, z, h] of [[-196, -110, 60], [-188, 92, 54], [-60, -130, 64], [30, -140, 50], [196, 90, 58], [190, -140, 56], [150, -30, 46], [-6, 160, 52], [110, 150, 60], [-120, 160, 56]] as const) b.tree(x, z, h, { kind: 'leatherleaf' });
}
/** A narrow garden between two walls that meet, where everything flowers at once. The point is at -x. */
export function springGarden(b: Raise) {
  const L = 190, D = 130, at = (t: number, s: number): P => [-L / 2 + t * L, s * (t * D) / 2];
  for (const s of [-1, 1]) { const [ax, az] = at(0, s), [bx, bz] = at(1, s), long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax); const wall = b.from((ax + bx) / 2, 0, (az + bz) / 2, turn); wall.put('block', WHITE, 0, 0, s * 1.5, { size: [long, 14, 3], seen: 0 }).put('box', WHITE, 0, 14, s * 1.5, { size: [long, 1, 4], seen: 6, shade: 1.05 }); const inn = wall.from(0, 0, 0, s > 0 ? Math.PI : 0);
    for (let i = 0; i < 9; i++) { const u = -long / 2 + 34 + i * ((long - 44) / 8.4); inn.put('bush', LEAF, u, 1.2, 1.5, { size: [11, 8, 4.2], seen: 4, shade: 0.85 }).put('bush-bloom', i % 3 === 0 ? SNOW : i % 3 === 1 ? DEEP : VIOLET, u, 1.2, 1.5, { size: [11.4, 8.4, 4.8], seen: 3, shade: 1.3 }); if (i > 2 && i % 2 && i < 8) inn.tree(u + 8, 15, near(b, 16, 20), { bloom: [i % 4 === 1 ? SNOW : ROSE, 1.1], kind: 'fruit' }); } }
  b.put('strip', PAVING, 10, 0, 0, { size: [L - 30, 0.18, 7], seen: 0, shade: 1.05 }); for (const x of [-20, 8, 36, 64]) for (const s of [-1, 1]) { const z = s * (9 + (x + 30) * 0.06); b.put('planter', WHITE, x, 0, z, { seen: 3 }).put('bush', LEAF, x, 2.4, z, { size: [6.4, 4.4, 6.4], seen: 3, shade: 0.95 }).put('bush-bloom', x % 3 ? DEEP : SNOW, x, 2.4, z, { size: [6.9, 4.9, 6.9], seen: 3, shade: 1.3 }); }
  for (const x of [22, 50, 76]) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) b.put('bed-leaves', LEAF, x, 0, s * (20 + k * 9 + (x - 22) * 0.1), { size: [20, undefined, 7], seen: 4 }).put('bed-flowers', ROSE, x, 0, s * (20 + k * 9 + (x - 22) * 0.1), { size: [20, undefined, 7], seen: 3, shade: 1.25 });
  bench(b, -52, 9, 0); bench(b, 84, 0, Q);
}
/** The narrow stream in the trees, and the low bridge over it that one can sit on. It flows along z. */
export function streamBridge(b: Raise) { b.put('low-bridge', GRAY, 0, 0, 0, { seen: 0, shade: GRAYED * 1.15 }); for (const [x, z] of [[-9, 14], [8, -16], [-8, -24], [9, 26]] as const) b.put('iris-leaves', LEAF, x, 0, z, { seen: 3, shade: 1.05 }).put('iris-heads', DEEP, x, 0, z, { seen: 2, shade: 1.3 }); }

/** Long buildings of gray stone for horses and for men. The yard is before them at +z. */
function long(b: Raise, { w, deep, storeys, doors, white = false }: { w: number; deep: number; storeys: number; doors: number; white?: boolean }) {
  const main: Main = { w, deep, h: storeys * 12 + 2, storeys, rise: deep * 0.34, body: white ? WHITE : GRAY, roof: SLATE, cover: 'slates', skin: 'ashlar', tone: white ? undefined : 0.6 }, walls = house(b, main), n = Math.round(w / 16), gate = (i: number) => doors > 0 && Math.abs(((i + 0.5) * doors) / n - Math.floor(((i + 0.5) * doors) / n) - 0.5) < (doors * 0.5) / n + 1e-6;
  rows(walls, main, 'front', n, (k, i) => k === 0 && gate(i), 'plain'); rows(walls, main, 'back', n, undefined, 'plain'); for (const s of ['left', 'right'] as const) rows(walls, main, s, Math.max(2, Math.round(deep / 16)), undefined, 'plain');
  return walls;
}
export function westStable(b: Raise) {
  b.put('strip', PAVING, 0, 0, 62, { size: [330, 0.2, 150], seen: 0 });
  const main = long(b.from(0, 0, -34), { w: 210, deep: 50, storeys: 3, doors: 5 }); for (let i = 0; i < 5; i++) main.front.put('coach-arch', GRAY, (i - 2) * 42, 0, 0.1, { seen: 6, shade: GRAYED * 1.15 }).put('coach-doors', 'wood', (i - 2) * 42, 0, 0.2, { seen: 6 });
  for (const s of [-1, 1]) { const side = long(b.from(s * 130, 0, 22, s > 0 ? Q : -Q), { w: 100, deep: 44, storeys: 3, doors: 2 }); for (const x of [-25, 25]) side.front.put('coach-arch', GRAY, x, 0, 0.1, { seen: 6, shade: GRAYED * 1.15 }).put('coach-doors', 'wood', x, 0, 0.2, { seen: 6 }); }
  b.put('trough', GRAY, -40, 0, 50, { size: [9.6, undefined, undefined], shade: GRAYED }).put('trough', GRAY, 40, 0, 50, { size: [9.6, undefined, undefined], shade: GRAYED }); for (const x of [-100, -62, 62, 100]) b.put('hitchrail', 'wood', x, 0, 12); b.put('haystack', LANE, 104, 0, 106, { seen: 0 }); b.put('grain-cart', 'wood', -92, 0, 104, { turn: 1.2, seen: 0 });
}
export function southStable(b: Raise) {
  b.put('strip', GROUND, 0, 0, 46, { size: [170, 0.2, 80], seen: 0 }); const s = long(b.from(0, 0, -20), { w: 160, deep: 44, storeys: 2, doors: 3 }); for (let i = 0; i < 3; i++) s.front.put('coach-arch', GRAY, (i - 1) * 53, 0, 0.1, { seen: 6, shade: GRAYED * 1.15 }).put('coach-doors', 'wood', (i - 1) * 53, 0, 0.2, { seen: 6 });
  b.put('trough', GRAY, 30, 0, 26, { shade: GRAYED }); for (const x of [-50, -10, 64]) b.put('hitchrail', 'wood', x, 0, 20); b.put('haystack', LANE, -62, 0, 62, { seen: 0 });
}
/** Quarters for the Tower Guard, or for the young men who train with the Warders. */
export function barracks(b: Raise) {
  const s = long(b, { w: 170, deep: 40, storeys: 3, doors: 2, white: true }); for (const x of [-42.5, 42.5]) s.front.put('portal', WHITE, x, 0.4, 0, { size: [8, 11.4, undefined] }).put('door-arched', 'wood', x, 0.4, 0.12).put('steps', WHITE, x, -0.6, 0.3); b.put('staff-stand', 'wood', 0, 0, 25).put('bench', 'wood', -66, 0, 22.4).put('bench', 'wood', 66, 0, 22.4).put('barrel', 'wood', 80, 0, 23);
}

/** The iron fence round the Waygate of Tar Valon. Its gate looks to +z. The Waygate itself is the Ogier kit's. */
export const FENCE = 150;
export function grovePales(b: Raise) {
  const n = Math.round((2 * Math.PI * FENCE) / 12); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, at = b.from(FENCE * Math.sin(a), 0, FENCE * Math.cos(a), -a); at.put('iron-pales', IRON, 0, 0, 0, { size: [(2 * Math.PI * FENCE) / n + 0.3, undefined, undefined], seen: 0, shade: 1.1 }); if (!i) at.put('pale-lock', IRON, 0, 0, 0, { shade: 1.4 }); }
}

const guess = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const place = 'white-tower', sign = null;
export const grounds: readonly Building[] = [
  { id: 'tower-north-gate', name: 'The North Gate of the Tower grounds', place, ground: [300, 170], sign,
    says: [
      { what: 'A heavy little gate strapped with iron, and just inside it a guardhouse of gray stone built as a six-pointed star.', basis: 'book', src: book('TDR', 11, ['TSR', 47]) },
      { what: 'The wall is tall and white, higher than those of some cities.', basis: 'book', src: book('TGH', 39) },
      guess('The wall is forty-six feet high, with a walk along its top.', 'The books give no measure.'),
    ],
    build(b) { const g = b.from(0, 0, -62, Math.PI); gateway(g, 0.6, 0.1); precinct(b, [-145, -62], [-13, -62]); precinct(b, [13, -62], [145, -62]); for (const s of [-1, 1]) pier(b, s * 143, -62); b.put('strip', GROUND, 0, 0, 10, { size: [12, 0.16, 140], seen: 0 }); starHouse(b.from(54, 0, 2, Q)); } },
  { id: 'tower-practice-yard', name: 'The Warders’ practice yard', place, ground: [250, 350], sign,
    says: [
      { what: 'Hard bare earth, fifty paces across and close to a hundred long. Staffs and practice swords of lath stand ready under the trees.', basis: 'book', src: book('TDR', 24) },
      { what: 'It lies there until Elaida has it dug up for a palace of her own.', basis: 'book', src: book('ACoS', 'prologue') },
      guess('The posts to strike at, the benches and the water barrels.', 'Such yards had them. None is told of.'),
    ],
    build(b) { practiceYard(b); } },
  { id: 'tower-palace-works', name: 'Elaida’s palace, begun', place, ground: [310, 410], sign,
    says: [
      { what: 'Foundations have been dug where the Warders trained. Tall wooden cranes stand over them, and cut marble and granite lie in stacks.', basis: 'book', src: book('ACoS', 'prologue') },
      { what: 'There is a model of the whole in wood, as big as some manor houses. One can go inside by ducking.', basis: 'book', src: book('ACoS', 'prologue') },
      { what: 'Nobody knows yet what will become of it.', basis: 'book', src: book('ToM', 5) },
      guess('Its plan, and how far the walls have come.', 'Only the diggings and the heaps of stone are told of.'),
    ],
    build(b) { palaceWorks(b); } },
  { id: 'tower-water-garden', name: 'The Water Garden', place, ground: [450, 370], sign,
    says: [
      { what: 'Lilies cover the ponds and irises stand in the shallows. The fish are red, gold and white. Bridges with lace for railings cross over.', basis: 'book', src: book('KoD', 24) },
      { what: 'Three bridges, and among the fountains the largest that the Tower has.', basis: 'book', src: book('ACoS', 23, ['NS', 3]) },
      guess('The plan of it, and which flowers grow in the beds.', 'The books only stroll through.'),
    ],
    build(b) { waterGarden(b); } },
  { id: 'tower-spring-garden', name: 'The Spring Garden', place, ground: [210, 160], sign,
    says: [
      { what: 'Two walls meet in a point, with the garden in the corner. Hydrangeas climb them and stand in round tubs, and bleeding hearts grow in rows.', basis: 'book', src: book('TGS', 39) },
      { what: 'Small trees flower along its inner side.', basis: 'book', src: book('TGS', 39) },
      guess('Its size, and the path down the middle.', 'Only its shape and its flowers are told of.'),
    ],
    build(b) { springGarden(b); } },
  { id: 'tower-west-stable', name: 'The West Stable of the White Tower', place, ground: [360, 280], sign,
    says: [
      { what: 'Three rambling storeys of gray stone round a wide paved yard.', basis: 'book', src: book('NS', 4) },
      guess('A main building with two arms, each with great doors.', 'So that the yard is shut in on three sides.'),
    ],
    build(b) { westStable(b); } },
  { id: 'tower-barracks', name: 'Barracks in the Tower grounds', place, ground: [190, 80], sign,
    says: [
      { what: 'The Tower Guard has barracks, and the young men who study with the Warders have quarters of their own.', basis: 'book', src: book('ToM', 22, ['TSR', 47]) },
      guess('White stone, three storeys and a slate roof.', 'No book says what they look like.'),
    ],
    build(b) { barracks(b); } },
  { id: 'grove-waygate', name: 'The fence round the Waygate in the Ogier Grove', place: 'tar-valon', ground: [320, 320], sign,
    says: [
      { what: 'Stout iron bars as tall as two people, with tips like razors, curve away round a wide piece of the wood. The gate has a heavy lock.', basis: 'book', src: book('TGH', 39) },
      guess('It is three hundred feet across.', 'One can’t see the far side of it through the trees.'),
      guess('The Waygate itself is missing here.', 'The Ogier made it, so it is among their own things.'),
    ],
    build(b) { grovePales(b); } },
];
