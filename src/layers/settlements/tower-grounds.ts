// The White Tower and its grounds, the Ogier Grove, and what stands in Tar Valon's squares, out of the city's own kit
// (src/kits/tar-valon). The landmark draws them simply from far off.
//
// What the books say of each piece is with its model in the kit. Of where things lie they say this: a tall white wall runs round
// the grounds and a vast bare square round that (TDR 11, TSR 1). The Great Square is east of the Tower, between its wings
// (TGS 46). One gate is in the north, with its guardhouse shaped like a star (TDR 11), Tarlomen's Gate is in the south
// (TGH 39), the Sunset Gate looks west, and smaller ones in the west lie by a wood near the Library (TSR 47). The student
// quarters are halfway from the north gate to the Tower (TSR 47). The rest of the plan is ours.
import { FENCE, barracks, gateway, grovePales, palaceWorks, pier, practiceYard, precinct, southStable, springGarden, starHouse, streamBridge, waterGarden, westStable } from '../../kits/tar-valon/grounds';
import { bed, bench, SCARLET, SNOW, VIOLET } from '../../kits/andor/palace-build';
import { burnt } from '../../kits/burnt';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import ogier from '../../kits/ogier';
import { greatTree } from '../../kits/ogier/build';
import { GRAY, STONE } from '../../kits/ogier/stuffs';
import kit from '../../kits/tar-valon';
import { theLibrary } from '../../kits/tar-valon/library';
import { WHITE } from '../../kits/tar-valon/mats';
import { theTower, type Hall, type Hurt } from '../../kits/tar-valon/tower';
import { MONUMENTS, ONE_OFFS, queen } from '../../kits/tar-valon/wonders';
import { BRIDGES, GROVE, GROUNDS, inland, SHELLS, SQUARES, SQUARE_FT, TOWER_TURN } from '../../landmarks/white-tower/plan';
import type { Species } from '../../trees/species';
import { paving, Rim, Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import { GRASS, PAVING } from './kits';
import { Use, type Builder, type P2 } from './plan';
import { seeded } from './random';

const MILE = 6000, Q = Math.PI / 2, TAU = Math.PI * 2, HALF = GROUNDS.half * MILE, TOP = GROUNDS.z * MILE - HALF, FOOT = GROUNDS.z * MILE + HALF;
/** Where the Tower's wings end, and so where the Great Square begins. */
const WING = 332;
/** Feet of bare paving round the grounds, which are "ringed by a great square" with few people in it. */
export const BAND = 480;
/** Turns z, the way a thing looks, to a direction. */
const facing = (x: number, z: number) => Math.atan2(-x, z);

/** The wall round the grounds, from one wing of the Tower round to the other. */
const CORNERS: readonly P2[] = [[WING, -WING], [HALF, -WING], [HALF, TOP], [-HALF, TOP], [-HALF, FOOT], [-WING, FOOT], [-WING, WING]];
/** Its gates: where, which way is out, how large, and how far open. */
const GATES: readonly { at: P2; out: P2; k: number; ajar: number }[] = [
  { at: [0, TOP], out: [0, -1], k: 0.8, ajar: 0.1 }, { at: [-1200, FOOT], out: [0, 1], k: 1, ajar: 0.46 }, { at: [-HALF, 0], out: [-1, 0], k: 1, ajar: 0.46 }, { at: [-HALF, -1180], out: [-1, 0], k: 0.62, ajar: 0.08 },
];
const LIBRARY: P2 = [-770, -770], POOLS: P2 = [-1330, -250], BRIDGE: P2 = [-1392, -1290], YARD: P2 = [1020, -1080], NEW_YARD: P2 = [1330, -2240], QUARTERS: P2 = [320, -1480];
const STREAM: P2[] = [[-760, -2620], [-880, -2380], [-1120, -2160], [-1180, -1900], [-1330, -1680], [-1390, -1480], [-1392, -1290], [-1390, -1100], [-1480, -900], [-1440, -700], [-1470, -470]];
/** Gravel, but for the way in from the north, which is bare earth, and the one to the Library, which is stone. */
const PATHS: readonly { pts: P2[]; width: number; way: Way }[] = [
  { pts: [[0, TOP], [-20, -2640], [34, -2320], [-30, -1960], [40, -1600], [70, -1200], [20, -820], [60, -470], [150, -330]], width: 13, way: Way.Dirt },
  { pts: [[-262, -262], [-430, -430], [-640, -640]], width: 34, way: Way.Paved },
  { pts: [[-1200, FOOT], [-1190, 1120], [-1000, 860], [-700, 720], [-620, 470], [-470, 300], [-300, 130]], width: 24, way: Way.Trodden },
  { pts: [[-HALF, 0], [-1800, 30], [-1240, 110], [-760, 90], [-460, 30], [-240, -60]], width: 24, way: Way.Trodden },
  { pts: [[-HALF, -1180], [-1960, -1170], [-1800, -1260], [-1600, -1290], [-1392, -1290], [-1200, -1240], [-1090, -1010], [-980, -900]], width: 8, way: Way.Dirt },
  { pts: [[-700, 720], [-840, 560], [-1000, 500]], width: 20, way: Way.Trodden },
  { pts: [[70, -1200], [420, -1180], [880, -1080]], width: 16, way: Way.Trodden }, { pts: [[34, -2320], [560, -2200], [1220, -2240]], width: 14, way: Way.Trodden },
  { pts: [[60, -470], [520, -640], [1020, -760], [1600, -760], [1680, -1500]], width: 18, way: Way.Trodden }, { pts: [[-1090, -1010], [-1100, -620], [-1180, -440]], width: 10, way: Way.Trodden },
];
/** Where no tree stands: rings round the middle of things, in feet. */
const OPEN: readonly (readonly [number, number, number])[] = [
  [0, 0, 560], [...LIBRARY, 340], [...POOLS, 260], [...YARD, 215], [...NEW_YARD, 190], [...QUARTERS, 130], [-930, 490, 200], [-500, 950, 140], [690, -450, 150], [1740, -1000, 150], [1740, -1330, 150], [1740, -1660, 150], [-250, -2620, 120], [90, -2800, 70], [-1800, -1170, 95], [...BRIDGE, 30],
];
const WOOD: readonly Species[] = ['oak', 'oak', 'ash', 'fir', 'pine', 'leatherleaf', 'oak', 'paperbark'], LAWN: readonly Species[] = ['oak', 'leatherleaf', 'paperbark', 'ash', 'oak'];

const near = ([ax, az]: P2, [bx, bz]: P2, x: number, z: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const from = (pts: readonly P2[], x: number, z: number) => { let far = Infinity; for (let i = 1; i < pts.length; i++) far = Math.min(far, near(pts[i - 1], pts[i], x, z)); return far; };

/** The ring of arches round the Grove: an ellipse, but where the city's wall is in its way it follows that. In feet. */
export const RING: readonly P2[] = (() => {
  const on = (a: number): P2 => { let k = 1; const at = (): P2 => [(GROVE.x + GROVE.rx * k * Math.cos(a)) * MILE, (GROVE.z + GROVE.rz * k * Math.sin(a)) * MILE]; while (k > 0.4 && inland(at()[0] / MILE, at()[1] / MILE) < 0.085) k -= 0.004; return at(); };
  return Array.from({ length: 144 }, (_, i) => on((i / 144) * TAU));
})();
const inRing = (x: number, z: number) => { let odd = false; for (let i = 0; i < RING.length; i++) { const [ax, az] = RING[i], [bx, bz] = RING[(i + 1) % RING.length]; if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) odd = !odd; } return odd; };
/** Ways and lawns lie here, where no house does. */
export const green = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z - GROUNDS.z * MILE)) < HALF + BAND || Math.hypot((x / MILE - GROVE.x) / GROVE.rx, (z / MILE - GROVE.z) / GROVE.rz) < 1.1;

/** The darker stone in the Great Square. */
const RAYS = paving({ light: 0.34, kind: 'block', rim: Rim.Field });
/** What a thing is seen from: its outline from so many feet of it, and never for more than `most`. */
const far = (parts: Placed[], most: number, by = 4): Placed[] => parts.map((p) => (p.seen ? p : { ...p, seen: Math.max(41, Math.min(most, by * Math.sqrt(p.w * p.h), by * Math.sqrt(p.d * p.h))) }));
/** What lies flat is as wide as it is deep. */
const wide = (parts: Placed[], most: number, by = 4): Placed[] => parts.map((p) => (p.seen ? p : { ...p, seen: Math.max(41, Math.min(most, by * Math.max(Math.sqrt(p.w * p.h), Math.sqrt(p.d * p.h), Math.sqrt(p.w * p.d) * 0.5))) }));

export function* towerGrounds(b: Builder): Generator<void, void> {
  const now = b.set.now, all = Raise.from(kit.id, kit.parts, common, 712), rng = seeded(4712), between = (lo: number, hi: number) => lo + (hi - lo) * rng();
  /** All of it stands at the height of the streets, which are level. */
  const stand = (most = 250, fire = false) => { const parts = all.parts.splice(0); b.build(wide(fire ? burnt(parts) : parts, most), 0, 0, 0); };

  // The square that goes round it all, and the Great Square between the wings.
  const pave = (x0: number, z0: number, x1: number, z1: number, bare = 0) => { b.add('strip', PAVING, Use.Ground, (x0 + x1) / 2, (z0 + z1) / 2, 0, x1 - x0, 0.5, z1 - z0); b.parts[b.parts.length - 1].bare = bare; };
  const E = HALF + BAND; pave(-E, TOP - BAND, E, TOP); pave(-E, FOOT, E, FOOT + BAND); pave(-E, TOP, -HALF, FOOT); pave(HALF, TOP, E, FOOT); pave(-WING, -WING, HALF, FOOT, Q / 2);
  // Darker stone runs out from the stairs in seven rays, and in rings across them. All of that is a guess.
  const inSquare = (x: number, z: number) => x < HALF - 60 && z < FOOT - 60 && x > -WING + 60 && z > -WING + 60, dark = (pts: P2[], width: number) => { let run: P2[] = []; for (const p of [...pts, null]) if (p && inSquare(...p)) run.push(p); else { if (run.length > 1) b.lanes.push({ pts: run, width, way: Way.Paved, over: true, stone: RAYS }); run = []; } };
  for (let i = 0; i < 7; i++) { const a = Q / 2 + (i - 3) * 0.26; dark(Array.from({ length: 24 }, (_, k): P2 => [(330 + k * 100) * Math.cos(a), (330 + k * 100) * Math.sin(a)]), 12); }
  for (const r of [420, 800, 1180, 1560, 1940]) dark(Array.from({ length: 49 }, (_, k): P2 => { const a = Q / 2 + (k / 48 - 0.5) * 2.2; return [r * Math.cos(a), r * Math.sin(a)]; }), r === 420 ? 34 : 16);
  for (const { pts, width, way } of PATHS) b.lane(pts, width, way, true);
  b.lane(STREAM, 11, Way.Water, true);

  const hall = stateOf('tower-hall', now);
  theTower(all.from(0, 0, 0, TOWER_TURN), stateOf('white-tower', now) === 'as-drawn' ? 'whole' : 'holed' satisfies Hurt, hall === 'as-drawn' ? 'whole' : hall as Hall);
  b.build(far(all.parts.splice(0), 900, 18), 0, 0, 0);
  b.insides.push({ id: 'white-tower', x: 0, z: 0, turn: TOWER_TURN, up: 0, ground: [900, 670] });
  yield;
  theLibrary(all.from(...across(LIBRARY), TOWER_TURN)); b.build(far(all.parts.splice(0), 700, 9), 0, 0, 0);
  yield;

  for (let i = 1; i < CORNERS.length; i++) { // the wall, with room for its gates
    const a = CORNERS[i - 1], c = CORNERS[i], long = Math.hypot(c[0] - a[0], c[1] - a[1]), d: P2 = [(c[0] - a[0]) / long, (c[1] - a[1]) / long];
    const stops = GATES.filter((g) => near(a, c, ...g.at) < 1).map((g) => ({ u: (g.at[0] - a[0]) * d[0] + (g.at[1] - a[1]) * d[1], half: 21 * g.k })).sort((p, q) => p.u - q.u);
    let u = i === 1 || i === 6 ? 0 : -5;
    for (const s of [...stops, { u: long + (i === 1 || i === 6 ? 0 : 5), half: 0 }]) { precinct(all, [a[0] + d[0] * u, a[1] + d[1] * u], [a[0] + d[0] * (s.u - s.half), a[1] + d[1] * (s.u - s.half)]); u = s.u + s.half; }
  }
  for (const [x, z] of CORNERS) pier(all, x, z);
  for (const { at, out, k, ajar } of GATES) gateway(all.from(...across(at), facing(...out)), k, ajar);
  stand(220);
  yield;

  starHouse(all.from(74, 0, TOP + 88, Q));
  southStable(all.from(-250, 0, -2620, facing(1, 0))); southStable(all.from(-500, 0, 950, facing(0, -1))); westStable(all.from(-960, 0, 490, facing(1, 0)));
  for (const z of [-1000, -1330, -1660]) barracks(all.from(1760, 0, z, facing(-1, 0)));
  waterGarden(all.from(...across(POOLS)), { trees: false }); springGarden(all.from(690, 0, -450));
  streamBridge(all.from(...across(BRIDGE)));
  const dug = stateOf('warders-yard', now) !== 'as-drawn'; (dug ? palaceWorks : practiceYard)(all.from(...across(YARD)));
  if (dug) practiceYard(all.from(...across(NEW_YARD)));
  stand();
  yield;
  barracks(all.from(...across(QUARTERS), facing(-1, 0)));
  stand(250, stateOf('student-quarters', now) === 'burnt');

  // Beds and benches along the gravel near the Tower, and trees over all that is left. In the north and west they are a wood.
  for (const { pts, width, way } of PATHS) if (way !== Way.Dirt) for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [cx, cz] = pts[i], l = Math.hypot(cx - ax, cz - az), dx = (cx - ax) / l, dz = (cz - az) / l;
    for (let u = 40; u < l - 30; u += 74) for (const s of [-1, 1]) {
      const x = ax + dx * u - dz * s * (width / 2 + 16), z = az + dz * u + dx * s * (width / 2 + 16); if (from(CORNERS, x, z) < 30 || Math.hypot(x, z) < 330 || PATHS.some((p) => p.pts !== pts && from(p.pts, x, z) < p.width / 2 + 12) || OPEN.slice(1).some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r * 0.8)) continue;
      if (way === Way.Paved) { b.tree(Use.Field, x + dx * 8, z + dz * 8, 56, 'oak'); continue; }
      const k = Math.floor(rng() * 5); if (k === 0) bench(all, x, z, Math.atan2(dz, dx) + (s > 0 ? Math.PI : 0)); else if (k < 4) bed(all, x, z, 15, [SCARLET, SNOW, VIOLET][k - 1]); else all.put('bush', 'leaf', x, 0, z, { size: [9, 8, 9], turn: u, seen: 4, shade: 0.8 });
    }
  }
  stand();
  yield;
  const trees: P2[] = [];
  for (let i = 0; i < 9000; i++) {
    if (i % 1000 === 999) yield;
    const x = between(-HALF + 40, HALF - 40), z = between(TOP + 40, FOOT - 40), deep = Math.max(z < -1750 ? 1 : 0, x < -1560 && z < -520 ? 1 : 0), room = deep ? between(58, 84) : between(96, 170);
    if ((x > -WING - 50 && z > -WING - 50) || OPEN.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + 22) || PATHS.some((p) => from(p.pts, x, z) < p.width / 2 + 24) || from(STREAM, x, z) < 26 || trees.some(([u, v]) => Math.abs(u - x) < room && Math.hypot(u - x, v - z) < room)) continue;
    trees.push([x, z]); const list = deep ? WOOD : LAWN; b.tree(Use.Field, x, z, deep ? between(40, 62) : between(46, 74), x < -1560 && Math.hypot(x + 1800, z + 1170) < 190 ? (rng() < 0.5 ? 'leatherleaf' : 'paperbark') : list[Math.floor(rng() * list.length)]);
  }

  yield* grove(b, all, rng);

  // Something for every square and crossing. Eleyan al'Landerin and her Warders are in the south-west, near the bridge to Alindaer.
  const gate = BRIDGES.find((g) => g.town === 'alindaer')!.gate, hers = SQUARES.reduce((a, c) => (Math.hypot(c.x - gate[0], c.z - gate[1]) < Math.hypot(a.x - gate[0], a.z - gate[1]) ? c : a));
  for (const [i, s] of SQUARES.entries()) {
    const x = s.x * MILE, z = s.z * MILE; b.add('strip', PAVING, Use.Ground, x, z, 0, SQUARE_FT * 2, 0.5, SQUARE_FT * 2);
    (s === hers ? queen : MONUMENTS[i % 5])(all.from(x, 0, z, between(0, TAU))); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const k of [0.62, 0.9]) b.tree(Use.Field, x + u * SQUARE_FT * k, z + v * SQUARE_FT * (1.52 - k), 42, 'leatherleaf');
  }
  stand();
  yield;
  for (const [i, { x, z, turn }] of SHELLS.entries()) { const [make, mats] = ONE_OFFS[i % ONE_OFFS.length]; make(all.from(x * MILE, 0, z * MILE, turn), mats[(i >> 2) % mats.length]); }
  b.build(far(all.parts.splice(0), 600, 5), 0, 0, 0);
}
const across = ([x, z]: P2): [number, number, number] => [x, 0, z];

/** Great Trees with lesser ones under them, inside a ring of white arches with a street along its outer side (TGH 39). */
function* grove(b: Builder, all: Raise, rng: () => number): Generator<void, void> {
  const between = (lo: number, hi: number) => lo + (hi - lo) * rng(), n = RING.length, middle: P2 = [GROVE.x * MILE, GROVE.z * MILE], GATE: P2 = [1.5 * MILE, 1.6 * MILE];
  const moved = (out: number): P2[] => RING.map(([x, z], i) => { const [ax, az] = RING[(i + n - 1) % n], [bx, bz] = RING[(i + 1) % n], l = Math.hypot(bx - ax, bz - az); return [x + ((bz - az) / l) * out, z - ((bx - ax) / l) * out]; });
  // Its ground: grass from side to side, in strips, and round the edge.
  for (let z = (GROVE.z - GROVE.rz) * MILE + 60; z < (GROVE.z + GROVE.rz) * MILE; z += 120) { const xs: number[] = []; for (let i = 0; i < n; i++) { const [ax, az] = RING[i], [bx, bz] = RING[(i + 1) % n]; if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax)); } if (xs.length > 1) { const x0 = Math.min(...xs) + 60, x1 = Math.max(...xs) - 60; if (x1 > x0) b.add('strip', GRASS, Use.Ground, (x0 + x1) / 2, z, 0, x1 - x0, 0.5, 121); } }
  const edge = moved(-62); b.lane([...edge, edge[0]], 130, Way.Grass); const street = moved(38); b.lane([...street, street[0]], 44, Way.Paved);
  yield;
  // The arches, foot to foot.
  const long = [0]; for (let i = 0; i < n; i++) { const [ax, az] = RING[i], [bx, bz] = RING[(i + 1) % n]; long.push(long[i] + Math.hypot(bx - ax, bz - az)); }
  const count = Math.round(long[n] / 60), one = long[n] / count; let i = 0; const on = (d: number): P2 => { while (i < n - 1 && long[i + 1] < d) i++; const t = (d - long[i]) / (long[i + 1] - long[i] || 1), a = RING[i], c = RING[(i + 1) % n]; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; };
  for (let k = 0, a = on(0); k < count; k++) { const c = on((k + 1) * one), w = Math.hypot(c[0] - a[0], c[1] - a[1]); all.from((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, Math.atan2(c[1] - a[1], c[0] - a[0])).put('grove-arch', WHITE, 0, 0, 0, { size: [Math.max(46, w + 1.5), undefined, undefined], seen: 0, shade: 1.04 }); a = c; }
  b.build(far(all.parts.splice(0), 250), 0, 0, 0);
  yield;
  // The Waygate inside its fence. The gate of that looks to where the path comes in.
  const look = facing(middle[0] - GATE[0], middle[1] - GATE[1]); grovePales(all.from(...across(GATE), look)); b.build(wide(all.parts.splice(0), 120), 0, 0, 0);
  const slab = Raise.from(ogier.id, ogier.parts, common, 39); slab.put('waygate', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.1 }); b.build(slab.parts, ...GATE, look);
  const gateAt: P2 = [GATE[0] - Math.sin(look) * FENCE, GATE[1] + Math.cos(look) * FENCE], path: P2[] = [RING[78], [7200, 7300], [7900, 7900], [8300, 8700], [8680, 9180], gateAt, [GATE[0] - Math.sin(look) * 18, GATE[1] + Math.cos(look) * 18]]; b.lane(path, 9, Way.Dirt, true);

  const great: [number, number, number][] = [];
  for (let k = 0; k < 4000; k++) {
    const x = middle[0] + between(-1, 1) * GROVE.rx * MILE, z = middle[1] + between(-1, 1) * GROVE.rz * MILE, big = between(0.88, 1.12); if (!inRing(x, z) || Math.hypot(x - GATE[0], z - GATE[1]) < FENCE + 90 || from(path, x, z) < 95 || great.some(([u, v]) => Math.hypot(u - x, v - z) < 760)) continue;
    if (RING.some(([u, v]) => Math.hypot(u - x, v - z) < 260)) continue; great.push([x, z, big]);
  }
  const kinds = Array.from({ length: 5 }, (_, k) => { const r = Raise.from(ogier.id, ogier.parts, common, 610 + k); greatTree(r, 0, 0, 0.9 + 0.05 * k); return r.parts; });
  for (const [k, [x, z, big]] of great.entries()) { if (k % 12 === 11) yield; b.build(far(kinds[Math.min(4, Math.max(0, Math.round((big - 0.9) / 0.05)))], 1100, 8), x, z, between(0, TAU)); }
  for (let k = 0, trees: P2[] = []; k < 7000; k++) {
    if (k % 500 === 499) yield;
    const x = middle[0] + between(-1, 1) * GROVE.rx * MILE, z = middle[1] + between(-1, 1) * GROVE.rz * MILE, room = between(74, 120);
    if (!inRing(x, z) || Math.abs(Math.hypot(x - GATE[0], z - GATE[1]) - FENCE) < 34 || Math.hypot(x - GATE[0], z - GATE[1]) < 60 || from(path, x, z) < 26 || RING.some(([u, v]) => Math.abs(u - x) < 70 && Math.abs(v - z) < 70) || great.some(([u, v]) => Math.hypot(u - x, v - z) < 120) || trees.some(([u, v]) => Math.abs(u - x) < room && Math.abs(v - z) < room)) continue;
    trees.push([x, z]); b.tree(Use.Field, x, z, between(46, 80), (['oak', 'oak', 'ash', 'leatherleaf', 'fir'] as const)[Math.floor(rng() * 5)]);
  }
}
