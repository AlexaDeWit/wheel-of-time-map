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
// garden behind; common grazing on the green; a track round it past the doors; a weir, pond and race at the mill; willows lopped above the
// reach of cattle. Sources: Historic England, "Introductions to Heritage Assets", on medieval settlements
// and on mills; Wikipedia, "Pollarding". Which house stands where, the smithy's place and all distances are guesses.
import { Way } from '../../core/ways';
import { EARTH, GRASS, REEDS, THATCH, WATER, WOODLAND, WORN, type Kit, type Mat } from './kits';
import { choose, houseOf, standing } from './dress';
import { SOOT } from '../../kits/burnt';
import { stateOf } from '../../story/changes';
import { curve, SPRING, stream, streamAt } from './stream';
import { armOf, floor, homeOf, Use, walk, type Builder, type P2 } from './plan';
import { grownWall, outTo, RINGS, stageOf, standingStakes, within } from './emonds-field-grown';
import { hash } from '../../core/noise';
import { hashText, seeded } from './random';

const TAU = Math.PI * 2;
/** How its houses are built. */
const KEPT = { kit: 'two-rivers', quarter: 'village' } as const;
/** And those that it builds once it is a town. */
const TOWN = { kit: 'two-rivers', quarter: 'city' } as const;
const MILL: P2 = [1000, 62];

export function* emondsField(b: Builder, kit: Kit): Generator<void, P2> {
  const { ground } = b, use = Use.Field, { now } = b.set, DRESS = { ...KEPT, scrawled: stateOf('fang-two-rivers', now) === 'as-drawn' ? 1 / 10 : undefined };
  if (stateOf('emonds-field-houses', now) === 'burnt') b.burning = 0.5;
  // What the fight and the years after it make of the village: emonds-field-grown.ts.
  const stage = stageOf(now), cleared = stage !== 'village', bigger = stage === 'growing' || stage === 'town' || stage === 'walled', built = stage === 'town' || stage === 'walled', STREET = built ? Way.Paved : Way.Dirt;
  /** Details come in order: crops first, then trees, then the things in the yards. */
  const detail = (order: number, from: number) => { for (let i = from, last = 0; i < b.parts.length; i++) {
    const p = b.parts[i], q = b.parts[i - 1];
    if (p.use !== use || p.order) continue;
    p.order = last = last && q && q.x === p.x && q.z === p.z ? last : order + 0.1 * b.rng(); // a trunk and its leaves together
  } };
  const tree = (x: number, z: number, size: number, conifer = false, u: Use = use) => {
    b.tree(u, x, z, size * (conifer ? 0.8 : 1.1), conifer ? b.pick(['pine', 'pine', 'fir']) : size < 24 ? 'fruit' : 'wild');
  };

  // The three roads, along whatever headings the map gives them. South is the Old Road, west the Quarry Road.
  const heading = (want: number) => b.set.roads.filter((a) => Math.cos(a - want) > 0.6).sort((p, q) => Math.cos(q - want) - Math.cos(p - want))[0] ?? want;
  const north = heading(-Math.PI / 2), south = heading(Math.PI / 2), west = heading(Math.PI - 0.15);
  /** A point `r` feet from the bridge on the road that leaves in this direction, as the map draws it, and `off` feet to its side. */
  const along = (a: number, r: number, off = 0): P2 => {
    const arm = armOf(b.set, a), i = arm?.findIndex(([x, z]) => Math.hypot(x, z) >= r) ?? -1;
    if (!arm || i < 1) return [r * Math.cos(a) - off * Math.sin(a), r * Math.sin(a) + off * Math.cos(a)];
    const [px, pz] = arm[i - 1], [qx, qz] = arm[i], p = Math.hypot(px, pz), t = (r - p) / (Math.hypot(qx, qz) - p || 1), len = Math.hypot(qx - px, qz - pz) || 1;
    return [px + (qx - px) * t - (off * (qz - pz)) / len, pz + (qz - pz) * t + (off * (qx - px)) / len];
  };
  /** The same road from `from` to `to` feet out. */
  const road = (a: number, from: number, to: number, off = 0) => { const n = Math.ceil((to - from) / 60); return Array.from({ length: n + 1 }, (_, i) => along(a, from + ((to - from) * i) / n, off)); };
  const roads = [...road(north, 0, 1500), ...road(south, 0, 1500), ...road(west, 0, 1700)];
  /** Is this within so many feet of the middle of one of them? */
  const inRoad = (x: number, z: number, room: number) => roads.some(([u, v], i) => { if (!i) return false; const [pu, pv] = roads[i - 1], dx = u - pu, dz = v - pv, t = Math.min(1, Math.max(0, ((x - pu) * dx + (z - pv) * dz) / (dx * dx + dz * dz || 1))); return dx * dx + dz * dz < 1e4 && Math.hypot(x - pu - t * dx, z - pv - t * dz) < room; });
  /** Ground kept open for the Green, from the road to the western houses. */
  const inGreen = (x: number, z: number) => { const a = z < 0 ? north : south; return x < along(a, Math.abs(z / Math.sin(a)))[0] - 8 && Math.abs((x + 420) / 420) ** 7 + Math.abs((z - 3) / 192) ** 7 < 1; };
  const lane = (pts: P2[], width: number, way = Way.Dirt, room = width) => { // `room` stays the same whatever the town does, and so do the houses beside it
    b.lane(pts, width, way);
    for (const [x, z, turn] of walk(curve(pts, 60), () => 24)) ground.take(x, z, 30, room + 8, turn);
  };
  const NORTH_BACK: P2[] = [[-900, -372], [-640, -398], [-380, -384], [-160, -400], along(north, 392)], SOUTH_BACK: P2[] = [[-860, 392], [-620, 408], [-380, 398], [-180, 410], along(south, 420)];
  const MILL_LANE: P2[] = [along(north, 74), [210, -92], [420, -58], [640, -112], [860, -84], [MILL[0], -44]];
  for (const [a, from, to, width] of [[north, 20, 1500, 26], [south, 20, 1500, 26], [west, 40, 1700, 22]] as const) {
    const gate = built ? Math.min(to - 60, outTo((r) => along(a, r), RINGS.wall)) : from;
    if (built) lane(road(a, from, gate), width + 4, Way.Paved, width);
    lane(road(a, gate, to), width);
  }
  // A cart track goes all round the Green, past every door.
  const ROUND: P2[] = [along(north, 196, -6), [-420, -189], [-770, -184], [-818, -168], [-832, -120], [-834, 130], [-818, 176], [-770, 192], [-420, 197], along(south, 204, 6)];
  lane(ROUND, built ? 16 : 11, STREET, 11);
  lane(NORTH_BACK, 16, STREET); lane(SOUTH_BACK, 16, STREET); lane(MILL_LANE, 16, STREET);
  lane([[-640, -186], [-640, -398], [-690, -640]], 14); lane([[-300, -186], [-290, -390]], 12); lane([[-470, 190], [-480, 404], [-440, 680]], 14);
  // Ground that stays empty until the story builds on it, so that every older house keeps its place.
  const MANOR = along(north, 1390, -270);
  for (const [a, r] of [[north, 690], [south, 700]] as const) { const [x, z] = along(a, r); ground.take(x, z, 460, 34, 0); }
  ground.take(...MANOR, 200, 150, 0);
  yield;

  // Village grass under it all. The farmland around is the ground's own.
  yield* floor(b, 960, (a) => 1 / Math.hypot(Math.cos(a - 0.05) / 1.2, Math.sin(a - 0.05) / 0.86), 1, GRASS, 0.9);

  // The stream and its banks.
  for (let i = 1; i < stream.length; i++) {
    const [ax, az, aw] = stream[i - 1], [bx, bz, bw] = stream[i], x = (ax + bx) / 2, z = (az + bz) / 2, wide = (aw + bw) / 2, len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax);
    for (const [way, width] of [[Way.Trodden, wide + 5], [Way.Water, wide]] as const) b.lanes.push({ pts: [[ax, az], [bx, bz]], width, way }); // mud along the water's edge
    ground.take(x, z, len * 1.2, wide + 16, turn);
  }
  // The Winespring, from its low outcrop.
  for (const [u, v, w, h] of [[-16, 0, 26, 9], [-10, -15, 18, 7], [-9, 15, 20, 6], [-28, -12, 16, 5], [-30, 11, 18, 4]]) b.add('crag', 'stone', Use.Wall, SPRING[0] + u, SPRING[1] + v, b.rng() * TAU, w, h, w * 0.9);
  b.add('mound', WATER, Use.Wall, SPRING[0] + 2, SPRING[1], 0, 9, 6.5, 8, 0, 1.25);
  ground.take(SPRING[0] - 14, SPRING[1], 62, 60, 0);

  // Grass, in squares that follow the ground, and worn where feet and hooves gather.
  // Cropped short, it is brighter than the grass between the houses, and a fringe of long grass and a few
  // river stones show where carts should stop.
  for (let x = -813; x < 100; x += 42) for (let z = -165; z < 190; z += 42) {
    if (!inGreen(x, z)) continue;
    b.add('strip', GRASS, Use.Ground, x, z, 0, 43, 1.2, 43, 0, b.between(1.16, 1.3));
  }
  for (const [x, z, turn] of walk(curve(ROUND, 60), () => 18)) {
    const at = (off: number): P2 => [x + off * Math.sin(turn), z - off * Math.cos(turn)], [ex, ez] = at(10), [kx, kz] = at(b.between(8.5, 11)), big = b.between(1.8, 3.2);
    if (!inGreen(...at(24)) || Math.abs(z - along(west, -x)[1]) < 18) continue;
    b.add('strip', REEDS, Use.Ground, ex, ez, turn, 20, 2.2, 5, 0, b.between(0.8, 0.95));
    if (b.rng() < 0.75) b.add('crag', 'stone', Use.Mark, kx, kz, b.rng() * TAU, big, big * 0.75, big * 0.8, 0, 1.15);
  }
  for (const [x, z] of [[-728, 34], [-560, 30], [-566, -76], [-262, 24], [-270, -68], [-64, 52], [-60, -46], [-690, 62], [-120, 64]]) for (let i = 0; i < 3; i++) b.add('strip', WORN, Use.Ground, x + b.between(-12, 12), z + b.between(-9, 9), b.rng() * TAU, b.between(16, 30), 1.6 + i * 0.3, b.between(12, 22), 0, 0.9);
  for (let x = -838; x < 100; x += 14) for (let z = -190; z < 200; z += 14) if (inGreen(x, z)) ground.take(x, z, 14, 14, 0);

  // Bridges: two for people on foot, one for wagons.
  for (const x of [-560, -262]) {
    const s = streamAt(x);
    b.build(standing('green-footbridges', b.set.now), x, s.z, b.between(-0.1, 0.1));
    lane([[x, s.z + s.wide / 2 + 10], [x + 14, 190]], 5); lane([[x, s.z - s.wide / 2 - 10], [x - 10, -184]], 5);
  }
  b.build(standing(built ? 'wagon-bridge-stone' : 'wagon-bridge', now), 0, 0, (north + south) / 2);
  yield;

  // The Winespring Inn, its stable and yard, and the old foundation with the oak.
  const east = Math.max(0, 250 / Math.tan(south)), ix = 66 + east, iz = 78, q = Math.PI / 2;
  // The gallery's model, its stable across the yard to the east. The ground between them is laid here, to lie with the slope.
  b.build(standing('winespring-inn', b.set.now), ix, iz, q);
  ground.take(ix, iz, 62, 104, 0);
  const sx = ix + 92, sz = iz + 22; // the stableyard opens towards the stream
  b.add('strip', EARTH, Use.Ground, ix + 50, iz + 6, 0, 54, 1.5, 96, 0, 0.9);
  wall(b, ix + 24, iz - 48, sx + 14, iz - 48, 'stone'); b.add('block', 'wood', use, ix + 52, iz + 28, 0.3, 11, 4, 6); // a cart
  ground.take(sx, sz, 40, 104, 0); ground.take(ix + 50, iz + 6, 60, 104, 0);
  const fx = ix + 4, fz = iz + 158;
  b.build(standing('winespring-foundation', b.set.now), fx, fz, 0);
  ground.take(fx, fz, 176, 176, 0);
  const ax = fx + 24, az = fz + 190; // the new inn, across the foundation from the old one
  ground.take(ax, az, 224, 190, 0);
  if (built) b.build(standing('archers-inn', now), ax, az, Math.PI);
  if (stage === 'staked') b.build(standing('emonds-field-banner', now), -420, -74, 0);
  if (bigger) b.build(standing('emonds-field-name-stone', now), -420, -80, 0);

  // Willows from the Green to the mill and beyond: hanging ones, and lopped ones where cattle graze.
  let from = b.parts.length;
  for (const [x, z, turn] of walk(stream.map((p): P2 => [p[0], p[1]]), () => b.between(24, 52))) for (const side of [-1, 1]) {
    if (x < -735 || b.rng() < (x < 0 ? 0.42 : 0.24) || Math.abs(x) < 34 || [-560, -262].some((v) => Math.abs(x - v) < 20) || (x > 930 && x < 1060)) continue;
    const off = side * (streamAt(x).wide / 2 + b.between(9, 17)), px = x - off * Math.sin(turn), pz = z + off * Math.cos(turn), big = b.between(20, 34);
    if (inRoad(px, pz, 22)) continue; // not in the road
    if (x > 200 && b.rng() < 0.55) b.add('tree-willow', 'tree', use, px, pz, b.rng() * TAU, 15, 21, 15); // lopped
    else b.tree(use, px, pz, big, 'willow');
    ground.take(px, pz, 14, 14, 0);
  }
  detail(0.2, from);
  yield;

  // Thane's mill: a weir holds back a pond, and a race turns the wheel. The race comes with the gallery's model.
  const [mx, mz] = MILL;
  b.add('block', 'stone', Use.Wall, 944, 4, 1.45, 104, 7, 9, 0, 0.85);
  b.build(standing('thanes-mill', b.set.now), mx, mz, 0);
  b.add('strip', EARTH, Use.Ground, mx + 16, mz + 32, 0, 84, 1.5, 28, 0, 0.9);
  ground.take(mx, mz, 84, 76, 0); lane([[mx, -44], [mx + 78, -20], [mx + 86, 90], [mx + 20, 104]], 12);
  b.add('bridge', 'wood', Use.Mark, mx + 80, streamAt(mx + 80).z, Math.PI / 2, 62, 11, 13);

  // The smithy at the northern edge, with Master Luhhan's house beside it.
  const [hx, hz] = along(north, 560, -66), yard = along(north, 560, -44);
  b.build(standing('luhhans-forge', b.set.now), hx, hz, north);
  b.add('strip', EARTH, Use.Ground, yard[0], yard[1], north, 100, 1.5, 42, 0, 0.9);
  ground.take(hx, hz, 116, 92, north);
  yield;

  // Houses along the lanes, fronts to the lane, each with its own plot behind.
  let fresh = false; // on a street that came after the battle
  const cottage = (x: number, z: number, turn: number, w: number, d: number, away: P2, tall: boolean) => {
    const storeys = tall ? 2 : 1, front = away[1] * Math.cos(turn) - away[0] * Math.sin(turn) > 0 ? turn + Math.PI : turn, old = choose(b.rng, DRESS, { storeys, w, deep: d });
    const lot = hash(Math.round(x), Math.round(z), 11), stony = built && lot < 0.32, tiled = built && !stony && lot < (fresh ? 0.75 : 0.5), before = b.parts.length;
    homeOf(b, DRESS, old, x, z, front, w, d, storeys, 1);
    if (stony || tiled) { // rebuilt on the same plot, with dice of its own, so that the next house along stays where it was
      b.homes.pop(); b.parts.length = before;
      homeOf(Object.assign(b.on(b.set), { rng: seeded(hashText(`emonds-field ${lot}`)) }), TOWN, houseOf(TOWN, stony ? 'dressed-stone-house' : 'tiled-house'), x, z, front, w, d, stony && lot < 0.12 ? 3 : stony ? 2 : storeys, 1);
    }
    if (fresh && stage === 'growing' && lot > 0.7) { b.homes.pop(); b.parts.length = before; b.build(standing('emonds-field-new-house', now), x, z, front + Math.PI); }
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
  row([[-800, -192], [-420, -200], along(north, 200, -46)], [-1], [14, 40], 0.04, 4);  // the north side of the Green
  row([[-800, 200], [-420, 208], along(south, 214, 78)], [1], [14, 40], 0.04, 4);      // the south side
  row([[-838, 176], [-846, 0], [-838, -170]], [-1], [16, 44], 0.06, 4);                // the west end
  yield;
  row(NORTH_BACK, [-1, 1], [34, 90], 0.16); row(SOUTH_BACK, [-1, 1], [34, 90], 0.18);
  row(road(north, 80, 900), [-1, 1], [30, 86], 0.16, 24); row(road(south, 300, 860), [-1, 1], [34, 100], 0.2, 24);
  yield;
  row(road(west, 860, 1420), [-1, 1], [50, 150], 0.28, 20); row(MILL_LANE, [-1], [40, 110], 0.2);
  row([[-650, -430], [-690, -640]], [-1, 1], [50, 90], 0.2, 14); row([[-475, 440], [-440, 680]], [-1, 1], [50, 90], 0.2, 14);
  // The streets that come after the battle, and then those of the town.
  if (built) grownWall(b, [north, south, west], along, stage === 'walled'); // first, so that no garden runs through it
  if (bigger) {
    fresh = true;
    const N2: P2[] = [[-1090, -640], [-700, -670], [-380, -700], along(north, 690), [420, -640], [650, -420], [720, -190], [690, -106]], S2: P2[] = [[-1060, 600], [-760, 690], [-440, 690], along(south, 700), [440, 600], [680, 430], [740, 220]];
    const W2: P2[] = [[-1090, -640], [-1180, -330], along(west, 1190), [-1180, 300], [-1060, 600]];
    for (const pts of [N2, S2, W2]) lane(pts, 16, STREET);
    yield;
    for (const pts of [N2, S2, W2]) row(pts, [-1, 1], [18, 60], 0.14);
    if (built) {
      const N3: P2[] = [[-1180, -860], [-800, -960], [-400, -980], along(north, 985), [420, -900], [700, -680]], S3: P2[] = [[-1160, 850], [-800, 950], [-400, 970], along(south, 980), [420, 880], [690, 690]], W3: P2[] = [[-1180, -860], [-1480, -560], [-1560, -260], along(west, 1560), [-1560, 260], [-1470, 560], [-1160, 850]];
      for (const pts of [N3, S3, W3]) lane(pts, 16);
      yield;
      for (const pts of [N3, S3, W3]) row(pts.filter(([x, z]) => within(RINGS.wall, x, z, 60)), [-1, 1], [14, 46], 0.12);
    }
    fresh = false;
    b.build(standing('perrins-manor', now), ...MANOR, 0);
    lane([[MANOR[0] + 20, MANOR[1] + 50], along(north, 1290)], 14);
  }
  yield;
  if (stage === 'staked') standingStakes(b, [north, south, west], along);
  if (built) {
    b.build(standing('emonds-field-foundry', now), 1210, 330, -0.3); ground.take(1210, 330, 130, 110, -0.3);
    lane([[mx + 20, 104], [1100, 220], [1200, 300]], 14);
    fresh = true; row(road(north, 1560, 1950), [1], [30, 70], 0.1, 24); row(road(south, 1330, 1800), [-1, 1], [30, 70], 0.1, 24); fresh = false; // the weavers' workshops
  }

  // Beyond the mill, apart from everyone, the house for people whose sickness can spread.
  from = b.parts.length;
  cottage(1500, -60, 0.1, 52, 24, [0, -1], false);
  detail(0.55, from);
  yield;

  // Bel Tine: three stacks of logs almost as big as houses on cleared ground, and the Spring Pole.
  // The pole is a black stump after Winternight (EotW 8).
  const fair = stateOf('bel-tine', now), [px, pz] = along(north, 1080, -170);
  for (const [i, off] of [-62, 0, 62].entries()) {
    const x = px + off * Math.cos(north), z = pz + off * Math.sin(north);
    if (!cleared) b.add('strip', EARTH, Use.Ground, x, z, north, 64, 2, 110, 0, 0.9); if (fair !== 'gone' && !cleared) b.add('logs', 'wood', Use.Mark, x, z, north + i * 0.2, 30, 26, 30, 0, 1);
  }
  ground.take(px, pz, 220, 130, north);
  if (fair === 'as-drawn') b.add('tower', 'wood', Use.Mark, -690, 62, 0, 0.9, 10, 0.9, 0, 1.2);
  else if (fair === 'burnt') b.add('tower', SOOT, Use.Mark, -690, 62, 0, 0.9, 2.6, 0.9, 0, 0.1);

  // The Westwood, whose last trees stand among the houses on that side.
  const woods = (x: number, z: number) => Math.min(1, Math.max(0, (-x - 860 + 120 * Math.sin(z / 210)) / 620));
  // The fight cuts it back to 500 paces from the houses, and leaves the trees between them (TSR 42).
  const kept = (x: number, z: number) => !cleared || within(RINGS.stakes, x, z);
  for (let x = -2400; x < -1000; x += 120) for (let z = -1950; z <= 1950; z += 120) { // its dark floor
    if (woods(x, z) > 0.3 && kept(x, z) && Math.hypot(x, z) < 2400 && Math.abs(z) < -x * 1.35) b.add('floor', WOODLAND, Use.Ground, x, z, 0, 122, 1.2, 122, 0, b.between(0.92, 1.06));
  }
  from = b.parts.length;
  for (let i = 0; i < 1250; i++) {
    const a = Math.PI + b.between(-0.95, 0.95) , r = 880 + 1500 * Math.sqrt(b.rng()), x = r * Math.cos(a), z = r * Math.sin(a);
    const thick = woods(x, z);
    if (b.rng() > thick * 0.85 + 0.05 || (Math.abs(x) < 2400 && Math.abs(z) < 2400 && !ground.free(x, z, 22, 22, 0))) continue;
    if (!kept(x, z)) { if (stage === 'staked' || stage === 'growing') b.add('tower', 'wood', use, x, z, 0, b.between(1.8, 3), 0.9, 2.4, 0, 1.3); continue; }
    ground.take(x, z, 26, 26, 0);
    tree(x, z, b.between(34, 62), b.rng() < 0.4);
  }
  ground.take(420, 250, 340, 230, 0); // the sheep's meadow: src/layers/animals/homes.ts
  for (let i = 0; i < 90; i++) { // and a few round the houses
    const x = b.between(-900, 700), z = b.between(-760, 760);
    if (inGreen(x, z) || !ground.free(x, z, 26, 26, 0)) continue;
    ground.take(x, z, 26, 26, 0);
    tree(x, z, b.between(26, 44), b.rng() < 0.15);
  }
  detail(0.3, from);
  yield;

  // The beasts on the common grass, and the flock in the meadow below the mill lane, move about: src/layers/animals/homes.ts.

  // Fields lie to the north, south and east, in the land itself: `keepClear` in world/farming.json says where not.
  return [-300, 74]; // on the Green, looking along it
}

/** A hedge, a low stone wall or a paling between two points. */
function wall(b: Builder, ax: number, az: number, bx: number, bz: number, mat: Mat) {
  b.add('block', mat, Use.Field, (ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), Math.hypot(bx - ax, bz - az), mat === 'leaf' ? 5.5 : 3.6, mat === 'leaf' ? 4 : 1.4, 0, 0.9);
}
