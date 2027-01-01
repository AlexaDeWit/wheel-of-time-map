// The Fortress of the Light in Amador. Front is east here, so +x is north and -x is south.
// The books never draw its plan, but people walk through it, and the plan has to let them. Morgase's window looks over a wide
// court to the North Barracks, and by day she makes out Seanchan on a near tower (ACoS 26). Saren leads her from her rooms by
// a small paved court with posts, a passage in a barracks, the stableyard, a second barracks, the kitchens and the court with the
// scaffold, then up steep stairs to Niall (LoC 31). Niall's window is high over the main court (LoC 31). All of it is at true size.
import { Biome } from '../../contracts';
import { DARK, GROUND, type Mat } from '../../layers/settlements/kits';
import type { Building, Placed, Raise } from '../format';
import { stones } from '../borderland/build';
import { curtain, gateway, parapet, roundTower, steps } from '../shienar/forts';
import { CEILING, COLUMN, COLUMNS, EAVES, GOLD_R, HOOPS, RISE, ROWS, side, SIDES, SPRING, THICK, WALL } from './fortress-parts';
import { GRAY, SLATE, SLATED } from './mats';
import { book, lamp, stable } from './shell';

const WHITE: Mat = 'whitestone', CLOTH: Mat = `sail|${Biome.Snow}`, GOLD: Mat = 'metal', GOLDEN: Mat = `sail|${Biome.Beach}`, RED: Mat = `roof|${Biome.Rock}`, OAK: Mat = `wood|${Biome.Rock}`, /** Worn flagstones. */ FLAGS: Mat = `stone|${Biome.Snow}`, /** Trodden earth. */ DIRT: Mat = `road|${Biome.Hills}`;
/** How bright the gray stone is laid: the outer walls, the ranges, the yard walls, and the dark stone of the barracks. */
const WALLS = 0.62, RANGES = 0.72, BARRACKS = 0.36;
/** The outer wall's two sides and its middle, how thick it is, and its walk. */
const X = 440, FRONT = 500, BACK = -520, MID = (FRONT + BACK) / 2, T = 16, WALK = 56;
/** The Dome's middle. */
const DOME = -190;
const SIDES4 = ['front', 'back', 'left', 'right'] as const;
type Side = (typeof SIDES4)[number];

/** What `build` makes of plain stone comes out in gray stone of this brightness. */
function gray(b: Raise, shade: number, build: () => void) {
  const from = b.parts.length; build();
  for (const p of b.parts.slice(from) as Placed[]) if (p.mat === 'stone') { p.mat = GRAY; p.shade *= shade; }
}
/** The Children's flag on a mast. The wind is the same for all of them. */
function flag(b: Raise, x: number, y: number, z: number, big = 1) {
  const tall = 34 * big, c = b.from(x, y + tall - 11.6 * big, z, 0.5), size = [18 * big, 10.8 * big, 2.6 * big] as const;
  b.put('flag-mast', 'wood', x, y, z, { size: [big, tall, big], seen: 6 }); c.put('sun-flag', CLOTH, 0, 0, 0, { size, seen: 5 }).put('sun-flag-gold', GOLDEN, 0, 0, 0, { size, seen: 5 });
}
const hanging = (wall: Raise, x: number, y: number, z: number, big = 1) => { const size = [12 * big, 30 * big, undefined] as const; wall.put('sun-cloth', CLOTH, x, y, z, { size, seen: 10 }).put('sun-gold', GOLDEN, x, y, z, { size, seen: 8 }); };
/** An arched doorway of a great building, its two leaves shut. */
function portal(wall: Raise, x: number, k = 1, shut = true) {
  wall.put('archway', 'stone', x, 0, 0.2, { size: [15 * k, Math.max(18.6, 20 * k), undefined], seen: 8, shade: 1.08 });
  if (shut) { wall.put('box', 'stone', x, 0, 0.1, { size: [10.5 * k, 14.5 * k, 0.6], shade: 0.3, seen: 8 }); for (const s of [-1, 1]) wall.put('gate-leaf', OAK, x + s * 2.25 * k, 0, 1, { size: [4.4 * k, Math.max(10.8, 11.2 * k), 0.65], turn: s > 0 ? Math.PI : 0, seen: 6, shade: 1.1 }); }
}
type Bay = 'range-bay' | 'corridor-bay' | 'hulk-bay';
/** A long building of stone, `w` along x. Each side that can be seen has its own bays. Returns its walls. */
function range(b: Raise, w: number, d: number, high: number, sides: Partial<Record<Side, Bay>>, { rise = 0, seen = 0 } = {}) {
  const walls = b.walls(w, d); b.put('block', 'stone', 0, 0, 0, { size: [w, high, d], seen });
  for (const k of SIDES4) { const bay = sides[k]; if (bay) walls[k].bays(bay, 'stone', k === 'front' || k === 'back' ? w : d, 0, { size: [undefined, high, undefined], seen: 0 }); }
  if (rise) b.roof(d > 50 ? 'slates-hall' : 'slates-broad', SLATE, { w: w + 1, deep: d, rise, up: high, shade: SLATED }).gables('stone', { w, deep: d, rise, up: high });
  return walls;
}
/** A flat roof with a low wall round it. */
function flat(b: Raise, w: number, d: number, high: number) {
  const walls = b.walls(w, d); b.put('box', 'stone', 0, high - 0.1, 0, { size: [w, 0.5, d], seen: 0, shade: 1.25 });
  for (const k of SIDES4) walls[k].put('box', 'stone', 0, high, -0.3, { size: [(k === 'front' || k === 'back' ? w : d) + 3.4, 3.4, 2.4], seen: 0, shade: 1.1 });
}
/** A wall between two courts, 2 x `half` long, with an archway through its middle and battlements over both faces. */
function between(b: Raise, half: number, way = true, high = 26, thick = 8) {
  const w = way ? 10 : 0;
  for (const s of way ? [-1, 1] : [0]) { const long = way ? half - w : half * 2, x = (s * (half + w)) / 2; b.put('block', 'stone', x, 0, 0, { size: [long, high, thick], seen: 0 }); for (const t of [0, Math.PI]) stones(b.from(x, 0, 0, t).from(0, 0, thick / 2), 'stone', long, high, 0, high > 20 ? 'ashlar-great' : 'ashlar'); }
  if (way) { for (const t of [0, Math.PI]) b.from(0, 0, 0, t).put('archway', 'stone', 0, 0, thick / 2 - 2, { size: [20, high, undefined], seen: 0 }); for (const s of [-1, 1]) b.put('box', 'stone', s * 8, 0, 0, { size: [4, high, thick - 4], seen: 0, shade: 0.9 }); b.put('box', 'stone', 0, 17.3, 0, { size: [12, high - 17.3, thick - 4], seen: 0, shade: 0.7 }); }
  const n = Math.max(1, Math.round(half / 15)); for (let i = 0; i < n; i++) b.put('battlement', 'stone', ((i + 0.5) / n - 0.5) * half * 2, high + 0.5, 0, { size: [(half * 2) / n, undefined, undefined], seen: 7 });
}
const paved = (b: Raise, x0: number, x1: number, z0: number, z1: number, mat: Mat = FLAGS, shade = 0.66) => {
  const nx = Math.max(1, Math.round((x1 - x0) / 48)), nz = Math.max(1, Math.round((z1 - z0) / 48)), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.put('flagging', mat, x0 + (i + 0.5) * w, 0, z0 + (j + 0.5) * d, { size: [w, undefined, d], turn: 0, seen: 20, shade });
};

// ---------- The outer wall ----------
function defences(b: Raise) {
  const wall = b.from(0, 0, MID).walls(X * 2, FRONT - BACK), K = 1.55, half = 10 * K;
  /** A side of the wall `long`, with a gate at `way` if it has one, and towers at each of `at`. */
  const line = (w: Raise, long: number, way: number | null, at: readonly number[]) => {
    const cuts = way === null ? [[-long / 2, long / 2]] : [[-long / 2, way - half], [way + half, long / 2]];
    for (const [a, c] of cuts) { curtain(w, (a + c) / 2, c - a, WALK, { thick: T }); w.from((a + c) / 2, 0, 0).bays('batter', 'stone', c - a, 0, { size: [undefined, 11, 5], seen: 0 }); }
    for (const x of at) { roundTower(w, x, -T / 2 + 3, 44, 82, { slits: 2 }); flag(w, x, 82, -T / 2 + 3); }
  };
  line(wall.front, X * 2, 0, [-235, 235]); line(wall.back, X * 2, null, [-215, 0, 215]);
  line(wall.right, FRONT - BACK, -295, [-165, 15, 175, 330]); line(wall.left, FRONT - BACK, 250, [-330, -165, 15, 395]);
  for (const x of [-1, 1]) for (const z of [FRONT - 8, BACK + 8]) { roundTower(b, x * (X - 8), z, 60, 100, { slits: 2, face: Math.atan2(x, z) }); flag(b, x * (X - 8), 100, z, 1.25); }
  // The main gates, between two great towers, and two lesser ones.
  const great = wall.front, g = gateway(great, 0, 38, 72, { k: K }); parapet(great, g.w, 72);
  for (const s of [-1, 1]) {
    roundTower(great, s * 43, -6, 56, 104, { slits: 2 }); great.put('block', 'stone', s * 33, 0, -23, { size: [34, 72, 30], seen: 0 }); flag(great, s * 43, 104, -6, 1.25);
    hanging(great, s * 43, 38, 19.2, 1.3); lamp(great, s * 11.5, 10);
  }
  great.put('sun-disc', GOLD, 0, 43, 0.4, { size: [15, 15, undefined], seen: 4 }); // over the arch
  for (const [w, x] of [[wall.right, -295], [wall.left, 250]] as const) {
    const q = gateway(w, x, 30, 66, { k: K }); parapet(w.from(x, 0, 0), q.w, 66);
    for (const s of [-1, 1]) { roundTower(w, x + s * 34, -5, 40, 86, { slits: 1 }); w.put('block', 'stone', x + s * 27, 0, -18, { size: [24, 66, 22], seen: 0 }); lamp(w, x + s * 11.5, 10); }
    hanging(w.from(x, 0, 0), 0, 34, 0.5, 0.95);
  }
  const inner = (k: Side, x: number) => steps(wall[k].from(0, 0, -T, Math.PI), x, 0, WALK);
  inner('front', 110); inner('front', -178); inner('back', 60); inner('left', 120); inner('right', -120);
}

// ---------- The Dome of Truth ----------
const facing = (b: Raise, i: number, out: number, inward = false): Raise => { const a = Math.PI / 2 + (i / SIDES) * 2 * Math.PI; return b.from(out * Math.cos(a), 0, out * Math.sin(a), a - Math.PI / 2 + (inward ? Math.PI : 0)); };
/** Its doors: one towards the great range, and one to the yards on either side. */
const DOORS = [0, 8, 24];
/** What the pictures show, by turns. */
const SCENES: readonly (readonly (readonly [part: string, mat: Mat, shade?: number])[])[] = [
  [['fresco-sky', `sail|${Biome.Shallows}`], ['fresco-hills', `sail|${Biome.Hills}`], ['fresco-foe', `sail|${Biome.BlastedLands}`], ['fresco-host', CLOTH], ['fresco-lances', GOLDEN]],
  [['fresco-sky', `sail|${Biome.City}`], ['fresco-hills', `sail|${Biome.Forest}`], ['fresco-tower', `sail|${Biome.Rock}`], ['fresco-host', CLOTH], ['fresco-lances', GOLDEN]],
  [['fresco-sky', `sail|${Biome.Ocean}`], ['fresco-hills', `sail|${Biome.Rock}`], ['fresco-sun', GOLDEN], ['fresco-host', CLOTH], ['fresco-lances', GOLDEN]],
];
const HANGED: typeof SCENES[number] = [['fresco-sky', `sail|${Biome.Ice}`], ['fresco-hills', `sail|${Biome.Hills}`], ['fresco-scaffold', `sail|${Biome.BlastedLands}`], ['fresco-host', CLOTH]];
function domeOfTruth(b: Raise) {
  const turn = Math.PI / SIDES, at = (i: number, r: number) => facing(b, i, r), face = WALL - THICK;
  b.put('truth-floor', WHITE, 0, 0, 0, { seen: 0, shade: 0.97 }).put('truth-dais', WHITE, 0, 0.3, 0, { seen: 4 });
  for (let i = 0; i < SIDES; i++) {
    const out = at(i, WALL), within = facing(b, i, face, true), wide = side(WALL);
    if (DOORS.includes(i)) { // a real way in
      for (const s of [-1, 1]) out.put('block', WHITE, s * 15.1, 0, -THICK / 2, { size: [10.2, EAVES, THICK], seen: 0 }); out.put('box', WHITE, 0, 27.5, -THICK / 2, { size: [20.2, EAVES - 27.5, THICK], seen: 0 });
      out.put('archway', WHITE, 0, 0, -0.6, { size: [26, 33, undefined], seen: 0 }); within.put('archway', WHITE, 0, 0, 0, { size: [26, 33, undefined], seen: 0 });
      for (const s of [-1, 1]) { out.put('box', WHITE, s * 9.4, 0, -THICK / 2, { size: [2.8, 27.6, THICK - 0.4], seen: 0, shade: 0.9 }); out.from(s * 8.6, 0.3, 1.6, s > 0 ? 0.35 : Math.PI - 0.35).from(3.9, 0, 0).put('gate-leaf', WHITE, 0, 0, 0, { size: [7.6, 20, undefined], seen: 5, shade: 0.93 }); out.from(s * 14.6, 0, 0).put('sun-cloth', CLOTH, 0, 13, 1.7, { size: [7.4, 18.5, undefined], seen: 7 }).put('sun-gold', GOLDEN, 0, 13, 1.7, { size: [7.4, 18.5, undefined], seen: 5 }); }
      out.put('sun-disc', GOLD, 0, 33.3, 1.4, { size: [6.4, 6.4, undefined], seen: 3 }); out.put('box', WHITE, 0, 40, 0, { size: [wide, 2, 3.4], seen: 3, shade: 1.06 });
    } else {
      out.put('block', WHITE, 0, 0, -THICK / 2, { size: [wide, EAVES, THICK], seen: 0 }).put('truth-bay', WHITE, 0, 0, 0, { seen: 0 });
      within.put('alcove-bay', WHITE, 0, 0, 0, { seen: 9, shade: 0.78 });
      for (const [part, mat, shade] of i === 5 ? HANGED : SCENES[i % SCENES.length]) within.put(part, mat, 0, 0, 0.1, { seen: 10, shade });
    }
    at(i, COLUMNS).put('truth-column', WHITE, 0, 0.3, 0, { seen: 8 });
    if (!DOORS.includes(i)) for (const r of ROWS) at(i, r).put('truth-column', WHITE, 0, 0.3, 0, { size: [5, CEILING - 0.3, 5], seen: 5 });
    if (i % 2) at(i, 173).put('truth-stay', WHITE, 0, EAVES + 1, 0, { seen: 0 });
  }
  b.put('truth-ring', WHITE, 0, COLUMN + 0.2, 0, { turn, seen: 0 }).put('truth-ceiling', WHITE, 0, CEILING, 0, { turn, seen: 20, shade: 0.8 }).put('truth-roof', WHITE, 0, EAVES, 0, { turn, seen: 0 });
  b.put('dome-white', WHITE, 0, SPRING, 0, { seen: 0 }).put('dome-leaf', GOLD, 0, SPRING, 0, { seen: 0 });
  // A thousand lamps: forty hoops of twenty-five.
  const LOW = 30, rings = [[20, 122], [12, 78], [8, 36]] as const; let hung = 0;
  for (const [n, r] of rings) for (let i = 0; i < n; i++, hung++) {
    const a = ((i + 0.5) / n) * 2 * Math.PI, x = r * Math.cos(a), z = r * Math.sin(a), y = LOW + (122 - r) * 0.16, top = SPRING + RISE * Math.sqrt(1 - (r / GOLD_R) ** 2);
    b.put('lamp-hoop', DARK, x, y, z, { seen: 5 }).put('lamp-flames', 'glow', x, y + 1.1, z, { seen: 7 }).put('lamp-chain', DARK, x, y + 2.5, z, { size: [0.15, top - y - 2.8, 0.15], seen: 3 });
  }
  if (hung !== HOOPS) throw new Error('The Dome of Truth has a thousand lamps');
}

// ---------- The Lord Captain Commander's tower ----------
/** A wall `long` with real slits in it, from y0 up. Its outer face is at z = 0. */
function pierced(wall: Raise, long: number, high: number, thick: number, slits: readonly number[], sill = 4, tall = 9, gap = 1.4) {
  const edges = [-long / 2, ...slits.flatMap((x) => [x - gap / 2, x + gap / 2]), long / 2], box = (x0: number, x1: number, y0: number, y1: number) => wall.put('box', 'stone', (x0 + x1) / 2, y0, -thick / 2, { size: [x1 - x0, y1 - y0, thick], seen: 0 });
  for (let i = 0; i < edges.length; i += 2) box(edges[i], edges[i + 1], 0, high);
  for (const x of slits) { box(x - gap / 2, x + gap / 2, 0, sill); box(x - gap / 2, x + gap / 2, sill + tall, high); wall.put('slit-frame', 'stone', x, sill - 0.6, 0, { size: [undefined, tall + 1.3, undefined], seen: 4 }); }
}
function commandersTower(b: Raise) {
  const W = 76, D = 64, FLOOR = 84, HIGH = 21, THICKNESS = 6, top = FLOOR + HIGH, w = b.walls(W, D), up = b.from(0, FLOOR, 0), u = up.walls(W, D), SLITS = [-20, 0, 20];
  b.put('block', 'stone', 0, 0, 0, { size: [W, FLOOR, D], seen: 0 });
  for (const k of SIDES4) { stones(w[k], 'stone', k === 'front' || k === 'back' ? W : D, FLOOR - 2, 0, 'ashlar-vast'); for (const y of [26, 44, 62]) for (const x of k === 'front' || k === 'back' ? [-22, 0, 22] : [-16, 16]) if (k !== 'back' || y > 58) w[k].put('arrowslit', 'stone', x, y, 0.4, { seen: 4 }); w[k].bays('coping', 'stone', (k === 'front' || k === 'back' ? W : D) + 2, FLOOR - 3, { seen: 4 }); }
  pierced(u.front, W, HIGH, THICKNESS, SLITS); pierced(u.back, W, HIGH, THICKNESS, [-10, 10]); for (const k of ['left', 'right'] as const) pierced(u[k].from(0, 0, 0), D - 2 * THICKNESS, HIGH, THICKNESS, []);
  // Battlements on corbels.
  for (const k of SIDES4) w[k].bays('corbels', 'stone', k === 'front' || k === 'back' ? W : D, top - 5, { seen: 6 });
  b.put('box', 'stone', 0, top - 3, 0, { size: [W - 1, 3, D - 1], seen: 0, shade: 0.9 }).put('box', 'stone', 0, top, 0, { size: [W + 8.4, 1.2, D + 8.4], seen: 0 });
  const o = b.walls(W + 8.4, D + 8.4); for (const k of SIDES4) parapet(o[k], k === 'front' || k === 'back' ? W + 8.4 : D + 4, top + 1.2);
  for (const s of [-1, 1]) b.put('chimney-stack', 'stone', s * 33, top + 1, 8, { size: [undefined, 17, undefined], turn: Math.PI / 2, seen: 6 });
  flag(b, 0, top + 1.2, 0, 1.6); hanging(w.front, 0, 40, 1, 1.25);

  // The audience chamber takes the front of the top floor, 64 by 38, and the anteroom the back.
  const IN = W / 2 - THICKNESS, front = D / 2 - THICKNESS, PART = -12, mid = (front + PART) / 2, deep = front - PART, room = up.from(0, 0, mid);
  up.put('box', 'stone', -4, 0, PART - 0.75, { size: [IN * 2 - 8, HIGH - 3, 1.5], seen: 6 }).put('box', 'stone', IN - 4, 8.4, PART - 0.75, { size: [8, HIGH - 11.4, 1.5], seen: 6 });
  for (const x of [-24, -8, 8, 24]) for (const z of [-1, 1]) room.put('planks', 'wood', x, 0, (z * deep) / 4, { size: [16, undefined, deep / 2], seen: 6 });
  room.put('floor-sun', GOLD, 0, 0.3, 2, { seen: 6 });
  const r = room.walls(IN * 2, deep), into = { front: r.front.from(0, 0, 0, Math.PI), back: r.back.from(0, 0, 0, Math.PI), left: r.left.from(0, 0, 0, Math.PI), right: r.right.from(0, 0, 0, Math.PI) };
  // Dark panelling, left open where the slits are. Frames here look into the room.
  const panel = (wall: Raise, x0: number, x1: number) => { const n = Math.max(1, Math.round((x1 - x0) / 8)), one = (x1 - x0) / n; for (let i = 0; i < n; i++) wall.put('panel-bay', OAK, x0 + (i + 0.5) * one, 0.3, 0, { size: [one, 17.4, undefined], seen: 4, shade: 0.9 }); };
  for (const [a, c] of [[-IN, -21], [-19, -1], [1, 19], [21, IN]] as const) panel(into.front, a, c);
  for (const k of ['left', 'right'] as const) { into[k].put('long-hearth', 'stone', 0, 0.3, 0, { seen: 5, shade: 1.2 }); panel(into[k], -deep / 2, -11); if (k === 'left') panel(into[k], 11, deep / 2); }
  // The wall behind his chair, with the door at one end. The panel that is a hidden way in stands ajar by the north hearth, where the wall is thick.
  panel(into.back, -IN, 24); panel(into.back, 24, IN); into.right.from(15, 0.3, 0.7, 0.16).put('panel-bay', OAK, 0, 0, 0, { size: [undefined, 17.4, undefined], seen: 4, shade: 0.9 }); into.right.put('box', DARK, 15, 0.3, 0.02, { size: [7.6, 17, 0.1], seen: 4, shade: 0.4 });
  into.back.put('high-seat', OAK, 0, 0.3, 4, { shade: 1.25 });
  room.put('box', OAK, 0, HIGH - 3.3, 0, { size: [IN * 2, 0.3, deep], seen: 5, shade: 0.75 }); for (let i = -2; i <= 2; i++) room.put('box', OAK, i * 12.8, HIGH - 4.5, 0, { size: [1.3, 1.3, deep], seen: 4 }); // a ceiling of beams
  const dyes = [Biome.Rock, Biome.Ocean, Biome.Forest, Biome.Desert, Biome.Shallows, Biome.BlastedLands, Biome.Hills, Biome.Conifer]; let n = 0;
  const trophy = (wall: Raise, x: number, y = 6.4) => { wall.put('trophy', `sail|${dyes[n++ % dyes.length]}`, x, y, 0.5, { size: [n % 3 ? undefined : 7, n % 2 ? undefined : 11, undefined], seen: 4, shade: 1.15 }); };
  for (const x of [-27, -18, -9, 9, 20]) trophy(into.back, x); for (const x of [-26, -14, -6, 6, 14, 26]) trophy(into.front, x); for (const k of ['left', 'right'] as const) for (const s of [-1, 1]) { const n0 = into[k].from(0, 0, k === 'right' && s > 0 ? 1 : 0); trophy(n0, s * 15); }
  for (const [x, z, t] of [[-21, 8, 0.2], [19, 11, 1.5], [22, -3, 0]] as const) room.from(x, 0.3, z, t).put('table', OAK, 0, 0, 0, { shade: 1.2 });
  for (const s of [-1, 1]) lamp(into.back, s * 5, 5.4);
  up.from(0, 0, -19).put('planks', 'wood', -14, 0, 0, { size: [20, undefined, 14], seen: 6 }).put('planks', 'wood', 6, 0, 0, { size: [20, undefined, 14], seen: 6 }).put('planks', 'wood', 24, 0, 0, { size: [16, undefined, 14], seen: 6 }).put('table', OAK, 6, 0.3, 1, { seen: 3 }).put('bench', OAK, -14, 0.3, -5, { seen: 3 }); // Balwer's table, and seats for those who wait
  up.from(IN - 4, 0.3, PART + 0.2, Math.PI / 2 - 0.3).from(3.6, 0, 0).put('gate-leaf', OAK, 0, 0, 0, { size: [7.2, 11.5, 0.65], seen: 4 });
}

// ---------- What stands in the courts ----------
function courts(b: Raise) {
  // The great range between the main court and the Dome, with a wing at each end.
  gray(b, RANGES, () => {
    const main = range(b.from(0, 0, 89), 320, 58, 56, { front: 'range-bay', back: 'range-bay' }, { rise: 25 });
    portal(main.front, 0, 1.5); portal(main.front, 104, 0.9); portal(main.back, 0, 1.3); for (const s of [-1, 1]) { lamp(main.front, s * 15, 9); hanging(main.front, s * 27, 22, 1.4); }
    main.front.put('steps', 'stone', 0, 0, 1.6, { size: [6.7, 1.3, 3], seen: 4 });
    // The guests' rooms look north, over the wide court. The Long Corridor looks south.
    const north = range(b.from(136, 0, 24, -Math.PI / 2), 72, 48, 56, { front: 'range-bay', back: 'range-bay', right: 'range-bay', left: 'range-bay' }, { rise: 21 }), south = range(b.from(-136, 0, 24, Math.PI / 2), 72, 48, 56, { front: 'corridor-bay', back: 'range-bay', left: 'range-bay', right: 'range-bay' }, { rise: 21 });
    portal(north.front, 16, 0.9); portal(south.front, -9, 0.9); lamp(south.front, 0, 8); lamp(north.front, 25, 8);
    b.from(160, 0, 89, -Math.PI / 2).bays('range-bay', 'stone', 58, 0, { seen: 0 });
    for (const x of [-60, 50, 125]) b.put('chimney-stack', 'stone', x, 56 + 17, 89, { size: [undefined, 18, undefined], turn: Math.PI / 2, seen: 6 });
    commandersTower(b.from(-144, 0, 136));
    // The chancery and the armoury, on either side of the way from the gates.
    for (const s of [-1, 1]) {
      const at = b.from(s * 208, 0, 312, -s * (Math.PI / 2)), w = range(at, 170, 46, 30, {}, { rise: 22 });
      for (const k of ['front', 'back'] as const) { stones(w[k], 'stone', 170, 29, 0, 'ashlar-great'); for (let i = 0; i < 9; i++) { const x = (i - 4) * 18; for (const y of [4, 17]) if (y > 4 || i % 4) w[k].put('surround', 'stone', x, y, 0.4, { size: [5, 8.2, undefined], seen: 4, shade: 1.15 }).put('box', DARK, x, y + 1.9, 0.3, { size: [3, 5.6, 0.35], seen: 4, shade: 0.5 }); } for (const x of [-72, 0, 72]) w[k].put('archway', 'stone', x, 0, 0, { size: [12.6, 18.6, undefined], seen: 6, shade: 1.08 }).put('box', 'stone', x, 0, 0.1, { size: [8, 12.5, 0.5], seen: 6, shade: 0.3 }).put('gate-leaf', OAK, x, 0, 0.9, { size: [7, 11.4, 0.65], seen: 5, shade: 1.1 }); }
      for (const k of ['left', 'right'] as const) stones(w[k], 'stone', 46, 29, 0, 'ashlar-great'); hanging(w[s < 0 ? 'right' : 'left'], 0, 9, 0.6, 0.66);
      for (const x of [-40, 40]) at.put('chimney-stack', 'stone', x, 30 + 12, 0, { size: [undefined, 18, undefined], turn: Math.PI / 2, seen: 6 });
    }
  });
  // The barracks: four floors of dark stone under flat roofs.
  gray(b, BARRACKS, () => {
    for (const s of [-1, 1]) {
      const at = b.from(s * 359, 0, 30, -s * (Math.PI / 2)), w = range(at, 430, 58, 62, { front: 'hulk-bay', back: 'hulk-bay', left: 'hulk-bay', right: 'hulk-bay' }); flat(at, 430, 58, 62);
      for (const x of [-150, 0, 150]) { portal(w.back, x, 0.95); lamp(w.back, x + 9, 8); }
    }
    const at = b.from(5, 0, -445), w = range(at, 410, 50, 48, { front: 'hulk-bay', back: 'hulk-bay', left: 'hulk-bay', right: 'hulk-bay' }); flat(at, 410, 50, 48); portal(w.right, 0, 0.9); portal(w.left, 0, 0.9); portal(w.front, 0, 0.9);
    // The house of the Hand of the Light, in the corner by the north wall, with few windows and its own yard.
    const hand = b.from(377, 0, -262, -Math.PI / 2), h = range(hand, 110, 76, 50, {}), rows = [14, 30] as const; flat(hand, 110, 76, 50);
    for (const k of SIDES4) { const long = k === 'front' || k === 'back' ? 110 : 76; stones(h[k], 'stone', long, 48, 0, 'ashlar-vast'); for (const y of rows) for (const x of long > 80 ? [-0.25, 0.25] : [0]) h[k].put('arrowslit-row', 'stone', x * long, y, 0.3, { size: [long > 80 ? long / 2 : long, undefined, undefined], seen: 7 }); }
    portal(h.back, 0, 1); lamp(h.back, 9, 8); h.back.put('crook-disc', WHITE, 0, 21.5, 0.6, { seen: 4 }).put('crook', RED, 0.2, 22.2, 1, { seen: 2, shade: 1.5 });
  });
  gray(b, RANGES * 0.9, () => {
    // Walls between the courts.
    between(b.from(245, 0, 140), 85); between(b.from(-256, 0, 150), 74);
    roundTower(b, 302, 146, 34, 82, { slits: 2, face: Math.PI }); flag(b, 302, 82, 146); // the tower near Morgase's window
    between(b.from(270, 0, -322), 60); between(b.from(-272, 0, -310), 58);
    between(b.from(-330, 0, -247.5, Math.PI / 2), 62.5, false, 16, 3);
    // The kitchens, from the stableyard side through to the court with the scaffold, and the refectory across from them.
    const kitchens = range(b.from(-272, 0, -173), 116, 46, 34, {}, { rise: 22 }), hall = range(b.from(272, 0, -173), 116, 46, 34, {}, { rise: 22 });
    for (const [w, s] of [[kitchens, 1], [hall, -1]] as const) for (const k of ['front', 'back'] as const) { stones(w[k], 'stone', 116, 33, 0, 'ashlar-great'); for (const x of [-42, -21, 21, 42]) w[k].put('surround', 'stone', x, 8, 0.4, { size: [6, 11, undefined], seen: 4, shade: 1.15 }).put('box', DARK, x, 11, 0.3, { size: [3.6, 7.6, 0.35], seen: 4, shade: 0.5 }); portal(w[k], 0, 0.9); lamp(w[k], 8 * s, 8); }
    for (const x of [-46, -16, 16, 46]) b.put('chimney-stack', 'stone', -272 + x, 34 + 12, -173, { size: [undefined, 20, undefined], turn: Math.PI / 2, seen: 6 });
  });
  // Stables along the back wall and the front.
  const roof = { roof: SLATE, cover: 'slates-broad' } as const;
  gray(b, RANGES, () => {
    stable(b.from(-318, 0, -484), 190, 32, roof, [-0.36, -0.12, 0.12, 0.36]); stable(b.from(-404, 0, -372, -Math.PI / 2), 100, 30, roof, [-0.3, 0.3]);
    for (const s of [-1, 1]) stable(b.from(s * 250, 0, 462, Math.PI), 150, 32, roof, [-0.34, 0, 0.34]);
    // The farrier's corner, and the armourers under the north wall.
    for (const [x, z, t] of [[-424, -285, -Math.PI / 2], [424, -380, Math.PI / 2], [424, -410, Math.PI / 2], [424, -440, Math.PI / 2]] as const) { const f = b.from(x, 0, z, t); f.put('forge', 'stone', 0, 0, 0.2).put('lamplight', 'glow', 0, 2.5, 2.6, { size: [0.63, 1, 0.63], seen: 2 }); }
  });
}
function yards(b: Raise) {
  b.put('strip', DIRT, 0, 0, MID, { size: [X * 2 - T * 2, 0.06, FRONT - BACK - T * 2], seen: 0, shade: 0.9 });
  paved(b, -326, 326, 154, 444); paved(b, 162, 328, -148, 134); paved(b, -328, -162, -148, 144); paved(b, -110, 110, 16, 58); paved(b, 214, 328, -316, -198);
  // The small paved court with its posts.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.put('pell', OAK, 240 + i * 21, 0, -290 + j * 27, { shade: 1.25, turn: i + j }); b.from(234, 0, -212).put('lance-rack', 'wood', 0, 0, 0).put('bench', 'wood', 14, 0, 0);
  // The scaffold.
  b.from(-245, 0, -5, Math.PI / 2).put('gallows', OAK, 0, 0, 0, { seen: 0, shade: 1.1 });
  // The laundry yard, and the cart that takes the kitchens' refuse away.
  for (let i = 0; i < 5; i++) { const at = b.from(-292, 0, -298 + i * 15, 0.05 * (i % 2)); at.put('drying-line', 'wood', 0, 0, 0).put('drying-linen', CLOTH, 0, 0, 0); } b.put('well', 'stone', -240, 0, -270); b.from(-243, 0, -214, 2.2).put('refuse-cart', 'wood', 0, 0, 0);
  for (const [x, z] of [[-300, -203], [-297, -203], [-312, -204], [-232, -204]]) b.put('barrel', 'wood', x, 0, z);
  // Where riders leave their horses, and the rest of what a garrison needs.
  for (const [x, z] of [[-96, 420], [96, 420], [-230, 420], [230, 420], [-270, -440], [-300, -395]]) b.from(x, 0, z).put('hitchrail', 'wood', 0, 0, 0).put('trough', 'stone', 0, 0, 7);
  b.put('well', 'stone', 110, 0, 300).put('well', 'stone', 270, 0, 10).put('well', 'stone', 300, 0, -400);
  for (const z of [180, 200, 220]) for (const s of [-1, 1]) b.from(s * 318, 0, z, -s * Math.PI / 2).put('lance-rack', 'wood', 0, 0, 0);
  for (const [x, z] of [[406, -360], [404, -424], [400, -458]]) b.put('barrel', 'wood', x, 0, z).put('firewood', 'wood', x - 12, 0, z + 8);
  flag(b, 0, 0, 330, 1.9);
}

const MALBORK = { work: 'Malbork – Teutonic Castle', url: 'https://medievalheritage.eu/en/main-page/heritage/poland/malbork-teutonic-castle/', note: 'The seat of an order of soldiers: a ward of stables, forges, kitchens and bakeries; a wing with rooms for guests; the Grand Master’s rooms on an upper floor of the palace, over his scribes and offices.' };
const fortressOfTheLight: Building = {
  id: 'fortress-of-the-light', name: 'The Fortress of the Light', place: 'amador', ground: [960, 1100], sign: null,
  says: [
    { what: 'Great stone walls with towers and banners, in the city of Amador. It is the seat of the Children of the Light.', basis: 'book', src: book('LoC', 31) },
    { what: 'The main gates, a main courtyard where riders hand over their horses, and, as Morgase believes, two more gates in the outer wall.', basis: 'book', src: [...book('LoC', 31), ...book('ACoS', 26)] },
    { what: 'The Dome of Truth is pure white outside. Inside, gold leaf throws down the light of a thousand hanging lamps.', basis: 'book', src: book('LoC', 31) },
    { what: 'The dome is a hundred paces across, with nothing to hold it up in between, and its peak is fifty paces over the dais. Thick plain white columns ring the chamber. In the middle of its white marble floor is a plain white dais.', basis: 'book', src: book('LoC', 31) },
    { what: 'Behind the great columns stand rows of smaller ones, and tall alcoves painted with a thousand years of the Children’s triumphs. One shows Serenia Latar, an Amyrlin they hanged. None but the Children ever see inside.', basis: 'book', src: book('LoC', 31) },
    { what: 'The North Barracks is long, four floors of dark stone under a flat roof, across a wide courtyard from Morgase’s window.', basis: 'book', src: book('ACoS', 26) },
    { what: 'Windows of the Long Corridor look out on the South Barracks.', basis: 'book', src: book('ACoS', 26) },
    { what: 'The Lord Captain Commander’s audience chamber has dark panels over stone walls, a great golden sunburst set in a floor of wide planks, a long hearth at either end and windows like arrow slits.', basis: 'book', src: [{ book: 'TDR', ch: 'prologue' }, { book: 'LoC', ch: 'prologue' }, { book: 'ACoS', ch: 26 }] },
    { what: 'Tattered banners of beaten enemies hang on its walls, and behind one a panel opens on a hidden passage. At first his high-backed chair is the only one in the room.', basis: 'book', src: [{ book: 'TDR', ch: 'prologue' }, ...book('LoC', 9)] },
    { what: 'His secretary Balwer has a table in the anteroom, where chairs stand along the wall for those who wait.', basis: 'book', src: [{ book: 'LoC', ch: 'prologue' }, ...book('LoC', 31)] },
    { what: 'The corridors are stark, with a few tapestries of the Children in battle. Carridin of the Questioners has rich rooms. Asunawa’s window looks down on the scaffold, and a red crook on a white disc hangs over his chair.', basis: 'book', src: [...book('ACoS', 26), { book: 'TDR', ch: 'prologue' }, ...book('LoC', 31)] },
    { what: 'One can walk from a small paved court with posts for sword practice through a barracks, a stableyard, a second barracks and the kitchens to a court with a long scaffold, and then up steep stairs to that chamber.', basis: 'book', src: book('LoC', 31) },
    { what: 'A yard for the laundry, and a farrier at work in a corner of the stableyard.', basis: 'book', src: book('LoC', 31) },
    { what: 'The banner is a flaring golden sun on white, edged with gold.', basis: 'book', src: [...book('TGH', 46), { book: 'World' }] },
    { what: 'It is shown while the Children still hold it. After the Seanchan take it, a golden hawk flies there.', basis: 'book', src: [...book('ACoS', 26), ...book('WH', 1)] },
    { what: 'The dome is flatter than half a ball.', basis: 'inferred', src: book('LoC', 31), why: 'It starts on top of the columns, and its peak is only fifty paces over the floor they stand on.' },
    { what: 'Main gates on the north, the east or the west side. Here they look east.', basis: 'inferred', src: book('ACoS', 26), why: 'Morgase sees the flash in their direction from a window that looks north.' },
    { what: 'The chamber is at the top of a tower over the main court.', basis: 'inferred', src: book('LoC', 31), why: 'Steep stairs lead up to his door. Elsewhere the chamber is said to be in the heart of the Fortress, and from a tower he can watch his men.' },
    { what: 'Workshops, stables and kitchens have yards of their own, guests have a wing, and the commander lives over his offices.', basis: 'history', read: [MALBORK], why: 'Another order of soldiers that ruled the land round its seat built so.' },
    { what: 'How large it is, how high its walls and towers are, and where each building stands. The plan lets a reader take every walk in the books.', basis: 'guess', why: 'The books measure only the dome. Two things fit badly: Saren’s quicker way to Niall is the longer one here, and the main gates lie round the corner from Morgase’s window.' },
    { what: 'The heights of the columns, the stays and steps round the dome’s foot, its three doors, and what the other pictures show.', basis: 'guess', why: 'None of it is told.' },
    { what: 'The house of the Questioners with the red crook over its door, the chancery and the armoury, the armourers’ forges, the refectory and the slate roofs.', basis: 'guess', why: 'Hundreds of Questioners live here, and a garrison needs the rest. Slate is as common as thatch in Amadicia’s towns.' },
  ],
  build(b) {
    b.put('strip', GROUND, 0, 0, MID, { size: [958, 0.04, 1078], seen: 0 });
    gray(b, WALLS, () => defences(b));
    domeOfTruth(b.from(0, 0, DOME)); courts(b); yards(b);
  },
};
export const fortress = [fortressOfTheLight];
