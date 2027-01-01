// Emond's Field, laid out by hand. Feet from the Wagon Bridge, x east and z south.
//
// From The Eye of the World 1 to 10 and The Shadow Rising 29 and 40 to 56: the Winespring gushes from a stone
// outcrop at the west end of a broad Green and runs swiftly east, widening, with willows along it to Master
// Thane's mill. Two low railed footbridges cross it at the Green, and at the east end the Wagon Bridge, where
// the North Road becomes the Old Road. The Quarry Road comes out of the Westwood, whose last trees stand
// among the western houses. Beside the bridge stands the inn: river rock below, a white upper floor jutting
// over it, a red tile roof, a dozen chimneys. South of it lies an older, larger foundation with a huge oak
// growing in it. The houses are frame, on stone footings, under thatch, in short rows. Before Bel Tine there
// are three stacks of logs near the North Road, on the Westwood side, and a Spring Pole on the Green.
//
// After real English villages: a cottage at the front of its own hedged or walled plot, with sheds and a
// garden behind; common grazing on the green; a weir, pond and race at the mill; willows lopped above the
// reach of cattle. Sources: Historic England, "Introductions to Heritage Assets", on medieval settlements
// and on mills; Wikipedia, "Pollarding". Which house stands where, the smithy's place and all distances are guesses.
import { CONIFER, EARTH, GRASS, PAVING, REEDS, THATCH, TILE, WATER, WOODLAND, WORN, type Kit, type Mat } from './kits';
import { fields, floor, Use, walk, type Builder, type P2 } from './plan';

const TAU = Math.PI * 2;
const SPRING: P2 = [-770, 6];
/** The stream, and its width at each bend. It ends where the map's own river line takes over. */
const STREAM: [x: number, z: number, wide: number][] = [
  [...SPRING, 9], [-690, -10, 12], [-590, -34, 14], [-480, -22, 16], [-370, -46, 17], [-250, -30, 19], [-120, -4, 21], [0, 0, 22], [130, -22, 24], [270, 4, 25],
  [420, 34, 27], [560, 14, 28], [700, -18, 34], [800, -14, 74], [890, 0, 92], [960, 8, 60], [1080, 40, 30], [1240, 22, 31], [1420, 70, 32], [1600, 96, 34], [1780, 104, 36], [1930, 120, 36],
];
const MILL: P2 = [1000, 62];
/** Ground kept open for the Green. */
const inGreen = (x: number, z: number) => Math.abs((x + 420) / 395) ** 3 + Math.abs((z - 4) / 178) ** 3 < 1;

/** A smooth line through points, a step every few feet. */
function curve<T extends number[]>(pts: T[], step: number): T[] {
  const out: T[] = [];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 2)], a = pts[i - 1], b = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(a.map((v, j) => 0.5 * (2 * v + (b[j] - p[j]) * t + (2 * p[j] - 5 * v + 4 * b[j] - q[j]) * t2 + (3 * v - p[j] - 3 * b[j] + q[j]) * t3)) as T);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const stream = curve(STREAM, 26);
/** The middle of the stream, and its width, at a distance east. */
export function streamAt(x: number): { z: number; wide: number } {
  let i = stream.findIndex((p) => p[0] >= x);
  if (i <= 0) i = i < 0 ? stream.length - 1 : 1;
  const [ax, az, aw] = stream[i - 1], [bx, bz, bw] = stream[i], t = Math.min(1, Math.max(0, (x - ax) / (bx - ax || 1)));
  return { z: az + (bz - az) * t, wide: aw + (bw - aw) * t };
}

export function* emondsField(b: Builder, kit: Kit): Generator<void, P2> {
  const { ground } = b, use = Use.Field;
  /** Details come in order: crops first, then trees, then the things in the yards. */
  const detail = (order: number, from: number) => { for (let i = from, last = 0; i < b.parts.length; i++) {
    const p = b.parts[i], q = b.parts[i - 1];
    if (p.use !== use || p.order) continue;
    p.order = last = last && q && q.x === p.x && q.z === p.z ? last : order + 0.1 * b.rng(); // a trunk and its leaves together
  } };
  const tree = (x: number, z: number, size: number, conifer = false, u: Use = use) => {
    const h = size * b.between(0.9, 1.2), turn = b.rng() * TAU;
    b.add('trunk', 'trunk', u, x, z, turn, size * 0.09, h * 0.4, size * 0.09);
    if (conifer) { b.add('cone', CONIFER, u, x, z, turn, size * 0.62, h * 1.25, size * 0.62, h * 0.16); return; }
    b.add('crown', 'leaf', u, x, z, turn, size * b.between(0.8, 1), h * 0.8, size * b.between(0.8, 1), h * 0.26);
  };

  // The three roads, along whatever headings the map gives them. South is the Old Road, west the Quarry Road.
  const heading = (want: number) => b.set.roads.filter((a) => Math.cos(a - want) > 0.6).sort((p, q) => Math.cos(q - want) - Math.cos(p - want))[0] ?? want;
  const north = heading(-Math.PI / 2), south = heading(Math.PI / 2), west = heading(Math.PI - 0.15);
  const along = (a: number, r: number, off = 0): P2 => [r * Math.cos(a) - off * Math.sin(a), r * Math.sin(a) + off * Math.cos(a)];
  const lane = (pts: P2[], width: number, draw = true) => {
    for (const [x, z, turn] of walk(curve(pts, 60), () => 24)) {
      if (draw) b.add('strip', PAVING, Use.Ground, x, z, turn, 27, 3, width, 0, 1);
      ground.take(x, z, 30, width + 8, turn);
    }
  };
  const NORTH_BACK: P2[] = [[-900, -372], [-640, -398], [-380, -384], [-160, -400], along(north, 392)], SOUTH_BACK: P2[] = [[-860, 392], [-620, 408], [-380, 398], [-180, 410], along(south, 420)];
  const MILL_LANE: P2[] = [along(north, 74), [210, -92], [420, -58], [640, -112], [860, -84], [MILL[0], -44]];
  lane([along(north, 20), along(north, 300), along(north, 900), along(north, 1500)], 24);
  lane([along(south, 20), along(south, 300), along(south, 900), along(south, 1500)], 24);
  lane([along(west, 40), along(west, 500), along(west, 1000), along(west, 1700)], 20);
  lane(NORTH_BACK, 16); lane(SOUTH_BACK, 16); lane(MILL_LANE, 16);
  lane([[-640, -186], [-640, -398], [-690, -640]], 14); lane([[-300, -186], [-290, -390]], 12); lane([[-470, 190], [-480, 404], [-440, 680]], 14);
  yield;

  // Village grass under it all. The farmland around is the ground's own.
  yield* floor(b, 960, (a) => 1 / Math.hypot(Math.cos(a - 0.05) / 1.2, Math.sin(a - 0.05) / 0.86), 1, GRASS, 0.9);

  // The stream and its banks.
  for (let i = 1; i < stream.length; i++) {
    const [ax, az, aw] = stream[i - 1], [bx, bz, bw] = stream[i], x = (ax + bx) / 2, z = (az + bz) / 2, wide = (aw + bw) / 2, len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax);
    b.add('strip', x < -60 ? GRASS : REEDS, Use.Ground, x, z, turn, len * 1.2, 2.2, wide + 12, 0, 0.8);
    b.add('strip', WATER, Use.Ground, x, z, turn, len + 1 + wide * 0.14, 3.6, wide, 0, b.between(0.94, 1.1));
    ground.take(x, z, len * 1.2, wide + 16, turn);
  }
  // The Winespring, from its low outcrop.
  for (const [u, v, w, h] of [[-16, 0, 26, 9], [-10, -15, 18, 7], [-9, 15, 20, 6], [-28, -12, 16, 5], [-30, 11, 18, 4]]) b.add('crag', 'stone', Use.Wall, SPRING[0] + u, SPRING[1] + v, b.rng() * TAU, w, h, w * 0.9);
  b.add('mound', WATER, Use.Wall, SPRING[0] + 2, SPRING[1], 0, 9, 6.5, 8, 0, 1.25);
  ground.take(SPRING[0] - 14, SPRING[1], 62, 60, 0);

  // Grass, in squares that follow the ground, and worn where feet and hooves gather.
  for (let x = -815; x < -20; x += 46) for (let z = -176; z < 184; z += 46) {
    if (!inGreen(x, z)) continue;
    b.add('strip', GRASS, Use.Ground, x, z, 0, 47, 1.2, 47, 0, b.between(0.86, 1.08));
  }
  for (const [x, z] of [[-728, 34], [-560, 30], [-566, -76], [-262, 24], [-270, -68], [-64, 52], [-60, -46], [-690, 62], [-120, 64]]) for (let i = 0; i < 3; i++) b.add('strip', WORN, Use.Ground, x + b.between(-12, 12), z + b.between(-9, 9), b.rng() * TAU, b.between(16, 30), 1.6 + i * 0.3, b.between(12, 22), 0, 0.9);
  for (let x = -830; x < 0; x += 14) for (let z = -190; z < 200; z += 14) if (inGreen(x, z)) ground.take(x, z, 14, 14, 0);

  // Bridges: two for people on foot, one for wagons.
  for (const x of [-560, -262]) {
    const s = streamAt(x);
    b.add('bridge', 'wood', Use.Mark, x, s.z, Math.PI / 2 + b.between(-0.1, 0.1), s.wide + 17, 9, 7, 0, 1.05);
    lane([[x, s.z + s.wide / 2 + 10], [x + 14, 176]], 5); lane([[x, s.z - s.wide / 2 - 10], [x - 10, -178]], 5);
  }
  b.add('bridge', 'wood', Use.Mark, 0, 0, (north + Math.PI + south) / 2, streamAt(0).wide + 32, 13, 22, 0, 0.95);
  yield;

  // The Winespring Inn, its stable and yard, and the old foundation with the oak.
  const east = Math.max(0, 250 / Math.tan(south)), ix = 66 + east, iz = 78, q = Math.PI / 2;
  b.add('block', 'stone', Use.Mark, ix, iz, q, 86, 2, 46, 0, 0.8);
  b.add('body', 'stone', Use.Mark, ix, iz, q, 78, 13, 38, 0, 1); b.add('block', 'whitestone', Use.Mark, ix, iz, q, 86, 11, 46, 12, 1);
  b.add('gable', TILE, Use.Mark, ix, iz, q, 86, 24, 46, 23, 1.7);
  for (let i = 0; i < 12; i++) b.add('block', 'stone', Use.Mark, ix + (i % 2 ? 7 : -7), iz - 38 + i * 6.9, 0, 3.6, 13, 3.6, 37 + b.between(0, 3), 0.95);
  door(b, ix - 19.5, iz, q, 5, Use.Mark); for (const v of [-28, -14, 14, 28]) for (const [side, up] of [[-19.5, 5], [-23.5, 16]]) pane(b, ix + side, iz + v, q, up, Use.Mark);
  b.add('block', 'wood', use, ix - 30, iz - 26, 0, 1, 16, 1); b.add('block', TILE, use, ix - 30, iz - 26, 0, 1, 5, 7, 11); // the sign
  ground.take(ix, iz, 62, 104, 0);
  const sx = ix + 92, sz = iz + 22; // the stableyard opens towards the stream
  b.add('body', 'wood', Use.Mark, sx, sz, q, 96, 12, 28, 0, 0.9); b.add('gable', THATCH, Use.Mark, sx, sz, q, 98, 24, 29, 12, 1);
  b.add('strip', EARTH, Use.Ground, ix + 50, iz + 6, 0, 54, 1.5, 96, 0, 0.9);
  wall(b, ix + 24, iz - 48, sx + 14, iz - 48, 'stone'); b.add('block', 'wood', use, ix + 52, iz + 28, 0.3, 11, 4, 6); // a cart
  ground.take(sx, sz, 40, 104, 0); ground.take(ix + 50, iz + 6, 60, 104, 0);
  const fx = ix + 4, fz = iz + 158;
  for (const [u, v, w, d] of [[-74, 0, 7, 150], [74, 14, 7, 118], [-30, -74, 88, 7], [48, -74, 40, 7], [0, 74, 150, 7], [-20, 6, 5, 60]]) b.add('block', 'stone', Use.Mark, fx + u, fz + v, 0, w, b.between(2.5, 5), d, 0, 0.72);
  // A bole thirty paces around is about 27 feet through.
  b.add('tower', 'trunk', Use.Mark, fx, fz, 0.4, 27, 42, 27, 0, 1);
  for (const [u, v, w, up] of [[0, 0, 112, 34], [-44, 18, 74, 26], [40, 30, 78, 24], [22, -40, 70, 28], [-30, -34, 66, 30]]) b.add('crown', 'leaf', Use.Mark, fx + u, fz + v, u, w, w * 0.62, w, up, b.between(0.88, 1.05));
  ground.take(fx, fz, 176, 176, 0);

  // Willows from the Green to the mill and beyond: hanging ones, and lopped ones where cattle graze.
  let from = b.parts.length;
  for (const [x, z, turn] of walk(stream.map((p): P2 => [p[0], p[1]]), () => b.between(24, 52))) for (const side of [-1, 1]) {
    if (x < -735 || b.rng() < (x < 0 ? 0.42 : 0.24) || Math.abs(x) < 34 || [-560, -262].some((v) => Math.abs(x - v) < 20) || (x > 930 && x < 1060)) continue;
    const off = side * (streamAt(x).wide / 2 + b.between(9, 17)), px = x - off * Math.sin(turn), pz = z + off * Math.cos(turn), big = b.between(20, 34);
    if ([north, south, west].some((a) => px * Math.cos(a) + pz * Math.sin(a) > 0 && Math.abs(pz * Math.cos(a) - px * Math.sin(a)) < 20)) continue; // not in the road
    if (x > 200 && b.rng() < 0.55) { b.add('trunk', 'trunk', use, px, pz, 0, 4.5, 11, 4.5); b.add('crown', 'leaf', use, px, pz, b.rng() * TAU, 14, 13, 14, 9, b.between(1, 1.2)); }
    else { b.add('trunk', 'trunk', use, px, pz, 0, 3.4, big * 0.5, 3.4); b.add('willow', 'leaf', use, px, pz, b.rng() * TAU, big, big * 0.95, big, 3, b.between(1, 1.25)); }
    ground.take(px, pz, 14, 14, 0);
  }
  detail(0.2, from);
  yield;

  // Thane's mill: a weir holds back a pond, and a race turns the wheel.
  const [mx, mz] = MILL;
  b.add('block', 'stone', Use.Wall, 944, 4, 1.45, 104, 7, 9, 0, 0.85);
  b.add('strip', WATER, Use.Ground, 992, 32, 0.12, 124, 4.4, 9, 0, 1.15); b.add('strip', WATER, Use.Ground, 1062, 42, 0.25, 40, 3.8, 9, 0, 1.15);
  b.add('block', 'stone', Use.Mark, mx, mz, 0, 58, 11, 36, 0, 0.95); b.add('body', 'whitestone', Use.Mark, mx, mz, 0, 58, 15, 36, 11, 1); b.add('gable', THATCH, Use.Mark, mx, mz, 0, 60, 24, 37, 26, 1);
  b.add('wheel', 'wood', Use.Mark, mx - 4, mz - 23, 0, 18, 18, 6, -1, 0.85); b.add('block', 'wood', use, mx + 31, mz, 0, 7, 8, 8, 18); // hoist
  ground.take(mx, mz, 84, 76, 0); lane([[mx, -44], [mx + 78, -20], [mx + 86, 90], [mx + 20, 104]], 12);
  b.add('bridge', 'wood', Use.Mark, mx + 80, streamAt(mx + 80).z, Math.PI / 2, 62, 11, 13);

  // The smithy at the northern edge, with Master Luhhan's house beside it.
  const [hx, hz] = along(north, 560, -64), yard = north + Math.PI / 2;
  b.add('block', 'stone', Use.Mark, hx, hz, yard, 34, 11, 28, 0, 0.8); b.add('gable', THATCH, Use.Mark, hx, hz, yard, 36, 17, 30, 11, 0.9);
  b.add('block', 'stone', Use.Mark, hx - 10, hz + 8, 0, 8, 34, 8, 0, 0.8); b.add('block', 'wood', use, hx + 24, hz + 4, 0.2, 9, 4, 6); b.add('block', 'metal', use, hx + 20, hz - 9, 0.4, 4, 3, 2);
  ground.take(hx, hz, 58, 56, yard);
  yield;

  // Houses along the lanes, fronts to the lane, each with its own plot behind.
  let count = 0;
  const cottage = (x: number, z: number, turn: number, w: number, d: number, away: P2, tall: boolean) => {
    const h = tall ? 18 : 10, body: Mat = b.rng() < 0.78 ? 'whitestone' : 'wood', shade = b.between(0.86, 1.05), rise = d * b.between(0.72, 0.88), c = Math.cos(turn), s = Math.sin(turn);
    const at = (u: number, v: number): P2 => [x + u * c + v * away[0], z + u * s + v * away[1]];
    b.add('block', 'stone', Use.House, x, z, turn, w + 1.5, 2.4, d + 1.5, 0, 0.8); b.add('body', body, Use.House, x, z, turn, w, h, d, 2, shade); b.add('gable', THATCH, Use.House, x, z, turn, w + 1, rise, d + 1, h + 2, b.between(0.85, 1.12));
    const [kx, kz] = at((b.rng() < 0.5 ? -1 : 1) * w * 0.34, 1);
    b.add('block', 'stone', use, kx, kz, turn, 4, 8, 3.6, h + rise - 4, 0.85);
    const [dx, dz] = at(b.between(-3, 3), -d / 2 - 0.1); door(b, dx, dz, turn, 3.6);
    for (const u of [-0.32, 0.32]) { const [ux, uz] = at(u * w, -d / 2 - 0.1); pane(b, ux, uz, turn, 5); if (tall) pane(b, ux, uz, turn, 14); }
    if (b.rng() < 0.35) { const v = d / 2 + b.between(5, 8), [ex, ez] = at(-w * 0.3, v); b.add('body', 'wood', Use.House, ex, ez, turn, w * 0.36, 7, 12, 0, 0.85); b.add('hip', THATCH, Use.House, ex, ez, turn, w * 0.38, 7, 13, 7); } // a lean-to
    count++;
  };
  const row = (pts: P2[], sides: number[], gap: [number, number], skip: number, width = 16) => {
    from = b.parts.length;
    for (const side of sides) {
      let w = 0;
      for (const [x0, z0, turn] of walk(curve(pts, 80), () => { w = b.between(30, 46); return w + b.between(...gap); })) {
        const d = b.between(20, 25), away: P2 = [-side * Math.sin(turn), side * Math.cos(turn)], off = width / 2 + d / 2 + b.between(9, 22), tilt = turn + b.between(-0.06, 0.06);
        const x = x0 + away[0] * off, z = z0 + away[1] * off;
        if (b.rng() < skip || !ground.free(x, z, w + 8, d + 8, turn)) continue;
        ground.take(x, z, w + 8, d + 8, turn);
        cottage(x, z, tilt, w, d, away, b.rng() < 0.4);
        // The plot: a garden, a shed, a tree or two, and a hedge or low wall round it. As deep as there is room for.
        const deep = [104, 78, 52].find((v) => ground.free(x + away[0] * (d / 2 + 6 + v / 2), z + away[1] * (d / 2 + 6 + v / 2), w + 10, v, turn));
        if (!deep) continue;
        const m = d / 2 + 6 + deep / 2, px = x + away[0] * m, pz = z + away[1] * m, half = (w + 14) / 2, c = Math.cos(turn), s = Math.sin(turn);
        const at = (u: number, v: number): P2 => [px + u * c + v * away[0], pz + u * s + v * away[1]];
        ground.take(px, pz, w + 16, deep + 4, turn);
        const [bx, bz] = at(b.between(-4, 4), deep * 0.06);
        b.add('field', b.pick(kitchen), use, bx, bz, b.rng() < 0.5 ? turn : turn + q, w * 0.72, 1.6, w * 0.72, 0.4, b.between(0.85, 1.1));
        const fence: Mat = b.rng() < 0.5 ? 'leaf' : b.rng() < 0.6 ? 'stone' : 'wood';
        wall(b, ...at(-half, -deep / 2 - 6), ...at(-half, deep / 2), fence); wall(b, ...at(half, -deep / 2 - 6), ...at(half, deep / 2), fence); wall(b, ...at(-half, deep / 2), ...at(half, deep / 2), fence);
        const shed = b.rng() < 0.5;
        if (shed) { const [ex, ez] = at(half * 0.4, deep / 2 - 9); b.add('body', 'wood', Use.House, ex, ez, turn, 18, 8, 12, 0, 0.85); b.add('gable', THATCH, Use.House, ex, ez, turn, 19, 8, 13, 8); }
        for (let k = b.rng() < 0.4 ? 2 : 1; k > 0; k--) { const [ex, ez] = at(b.between(-half + 6, shed ? -3 : half - 6), deep / 2 - b.between(8, 26)); tree(ex, ez, b.between(14, 22)); }
        if (b.rng() < 0.3) { const [ex, ez] = at(-half * 0.55, -deep / 2 + 7); b.add('mound', THATCH, use, ex, ez, 0, 9, 10, 9, 0, 1.1); } // a haycock
        if (b.rng() < 0.4) { const [ex, ez] = at(half * 0.7, -deep / 2 + 3); b.add('block', 'wood', use, ex, ez, turn, 8, 4, 3, 0, 0.75); } // firewood
      }
    }
    detail(0.55, from);
  };
  const kitchen: readonly Mat[] = [GRASS, EARTH, REEDS];
  row([[-800, -192], [-420, -200], along(north, 200, -46)], [-1], [26, 60], 0.06, 4);  // the north side of the Green
  row([[-800, 200], [-420, 208], along(south, 214, 78)], [1], [26, 60], 0.06, 4);      // the south side
  row([[-838, 176], [-846, 0], [-838, -170]], [-1], [30, 70], 0.12, 4);                // the west end
  yield;
  row(NORTH_BACK, [-1, 1], [34, 90], 0.16); row(SOUTH_BACK, [-1, 1], [34, 90], 0.18);
  row([along(north, 80), along(north, 900)], [-1, 1], [30, 86], 0.16, 24); row([along(south, 300), along(south, 860)], [-1, 1], [34, 100], 0.2, 24);
  yield;
  row([along(west, 860), along(west, 1420)], [-1, 1], [50, 150], 0.28, 20); row(MILL_LANE, [-1], [40, 110], 0.2);
  row([[-650, -430], [-690, -640]], [-1, 1], [50, 90], 0.2, 14); row([[-475, 440], [-440, 680]], [-1, 1], [50, 90], 0.2, 14);
  // Beyond the mill, apart from everyone, the house for people whose sickness can spread.
  from = b.parts.length;
  cottage(1500, -60, 0.1, 52, 24, [0, -1], false);
  detail(0.55, from);
  yield;

  // Bel Tine: three stacks of logs almost as big as houses on cleared ground, and the Spring Pole.
  const [px, pz] = along(north, 1080, -170);
  for (const [i, off] of [-62, 0, 62].entries()) {
    const x = px + off * Math.cos(north), z = pz + off * Math.sin(north);
    b.add('strip', EARTH, Use.Ground, x, z, north, 64, 2, 110, 0, 0.9); b.add('logs', 'wood', Use.Mark, x, z, north + i * 0.2, 30, 26, 30, 0, 1);
  }
  ground.take(px, pz, 220, 130, north);
  b.add('tower', 'wood', Use.Mark, -690, 62, 0, 0.9, 10, 0.9, 0, 1.2);

  // The Westwood, whose last trees stand among the houses on that side.
  const woods = (x: number, z: number) => Math.min(1, Math.max(0, (-x - 860 + 120 * Math.sin(z / 210)) / 620));
  for (let x = -2400; x < -1000; x += 120) for (let z = -1950; z <= 1950; z += 120) { // its dark floor
    if (woods(x, z) > 0.3 && Math.hypot(x, z) < 2400 && Math.abs(z) < -x * 1.35) b.add('floor', WOODLAND, Use.Ground, x, z, 0, 122, 1.2, 122, 0, b.between(0.92, 1.06));
  }
  from = b.parts.length;
  for (let i = 0; i < 1250; i++) {
    const a = Math.PI + b.between(-0.95, 0.95) , r = 880 + 1500 * Math.sqrt(b.rng()), x = r * Math.cos(a), z = r * Math.sin(a);
    const thick = woods(x, z);
    if (b.rng() > thick * 0.85 + 0.05 || (Math.abs(x) < 2400 && Math.abs(z) < 2400 && !ground.free(x, z, 22, 22, 0))) continue;
    ground.take(x, z, 26, 26, 0);
    tree(x, z, b.between(34, 62), b.rng() < 0.4);
  }
  for (let i = 0; i < 90; i++) { // and a few round the houses
    const x = b.between(-900, 700), z = b.between(-760, 760);
    if (inGreen(x, z) || !ground.free(x, z, 26, 26, 0)) continue;
    ground.take(x, z, 26, 26, 0);
    tree(x, z, b.between(26, 44), b.rng() < 0.15);
  }
  detail(0.3, from);
  yield;

  // Beasts on the common grass, and a flock in the meadow below the mill lane.
  from = b.parts.length;
  const herd = (n: number, x: number, z: number, spread: number, w: number, mat: () => Mat) => {
    for (let i = 0; i < n; i++) {
      const a = b.rng() * TAU, r = spread * Math.sqrt(b.rng()), hx_ = x + r * Math.cos(a) * 1.5, hz_ = z + r * Math.sin(a), s = w * b.between(0.85, 1.1);
      if (Math.abs(hz_ - streamAt(hx_).z) < streamAt(hx_).wide / 2 + 8) continue;
      b.add('beast', mat(), use, hx_, hz_, b.rng() * TAU, s, s * 0.72, s * 0.42);
    }
  };
  herd(22, -430, 96, 58, 5, () => 'whitestone'); herd(9, -640, -100, 40, 8.5, () => b.pick(['wood', 'trunk'])); herd(14, -180, -96, 22, 2.6, () => 'whitestone');
  herd(46, 420, 250, 110, 5, () => 'whitestone');
  detail(0.8, from);

  // Hedged fields to the north, south and east. The forest keeps the west.
  const { set } = b, blocked = (x: number, z: number) => set.blocked(x, z)
    || (x < -780 && Math.abs(z) < -x * 1.35) || ((x + 380) / 900) ** 2 + (z / 780) ** 2 < 1 || (x > -100 && Math.abs(z - streamAt(x).z) < 120)
    || Math.hypot(x - px, z - pz) < 260 || Math.hypot(x - 420, z - 250) < 260;
  from = b.parts.length;
  yield* fields(b.on({ ...set, blocked }), { ...kit, fields: { ...kit.fields, reach: 16, hedge: 'leaf' } }, 270, () => 1, [north, south, west], false);
  for (const p of b.parts.slice(from)) p.order *= 0.2; // first of all, since they are the largest
  return [-300, 74]; // on the Green, looking along it
}

const DARK: Mat = 'trunk';
/** A door and a window: dark, standing a little proud of the wall. */
function door(b: Builder, x: number, z: number, turn: number, w: number, use = Use.Field) { b.add('block', DARK, use, x, z, turn, w, 7, 0.7, 2, 0.7); }
function pane(b: Builder, x: number, z: number, turn: number, up: number, use = Use.Field) { b.add('block', DARK, use, x, z, turn, 3.2, 3.2, 0.7, up, 0.55); }
/** A hedge, a low stone wall or a paling between two points. */
function wall(b: Builder, ax: number, az: number, bx: number, bz: number, mat: Mat) {
  b.add('block', mat, Use.Field, (ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), Math.hypot(bx - ax, bz - az), mat === 'leaf' ? 5.5 : 3.6, mat === 'leaf' ? 4 : 1.4, 0, 0.9);
}
