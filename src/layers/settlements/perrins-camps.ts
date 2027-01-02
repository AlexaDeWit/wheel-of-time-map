// Where Perrin Aybara and those who came to follow him slept. Feet from the middle of each, x east and z south.
//
// The hollow in the Mountains of Mist (The Dragon Reborn 1 to 6): log huts scattered up the sides of a bowl, the largest of them highest at the
// far end, cook fires at the bottom, and the Dragon banner over all of it.
// Near Bethal (The Path of Daggers 8 to 10): three camps by one hill, with the Aiel on the crest.
// Near Abila (Winter's Heart 2, 5 and 6): four camps in the snow round a hill with a flat top.
// At Brytan (Crossroads of Twilight 5, 25 and 27): a ring. Carts and horses in the middle, then the men, each people in its own slice, and
// round them a belt of sharpened stakes.
// Near the Jehannah Road (The Gathering Storm 17 and 21), and under the stone arm (Towers of Midnight 2 to 40): a separate camp for each
// people, round the food.
// Where the books leave out a number or a distance, it is ours.
import { LONG, SPRING, streamZ, WIDE } from '../../core/reshape/mist-hollow';
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import kit from '../../kits/camp-perrin';
import { BRIGHT, cart, dragon, friends, lancers, logHut, lowTent, mayenersTents, redStriped, stakes, twoBanners } from '../../kits/camp-perrin/scenes';
import { campfire, facing, SAILS, smithy, tent, wagon } from '../../kits/camp-sisters/scenes';
import { Raise } from '../../kits/format';
import { fly } from '../../kits/heraldry/banner';
import { fire, horseLine, lay, washing } from '../../kits/travelers/build';
import { ASH, CANVAS, OAK, ORANGE, PALE, TAN, WHITE, settle } from '../../kits/travelers/stuffs';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { off, type Builder, type Street } from './plan';

const TAU = Math.PI * 2;
const raise = (seed: number) => Raise.from(kit.id, kit.parts, common, seed);
const put = (b: Builder, r: Raise) => { settle(r.parts); b.build(r.parts, 0, 0, 0); };
const at = (a: number, r: number, [x, z]: P2 = [0, 0]): P2 => [x + r * Math.cos(a), z + r * Math.sin(a)];
const round = (r: number, mid: P2 = [0, 0], n = 36): P2[] => Array.from({ length: n + 1 }, (_, i) => at((i / n) * TAU, r, mid));
const path = (pts: P2[], width = 8): Street => ({ pts, width, canal: false, way: Way.Trodden });
const trodden = (b: Builder, [x, z]: P2, r: number, way = Way.Trodden) => b.lane([[x - 4, z], [x + 4, z]], r * 2, way);
/** The same, as many feet wear it: with a ragged edge. */
const worn = (b: Builder, mid: P2, r: number) => { trodden(b, mid, r * 0.8); for (let i = 0; i < 9; i++) trodden(b, at((i / 9) * TAU + 0.3 * Math.sin(i * 4.1 + mid[0]), r * (0.58 + 0.06 * Math.sin(i * 2.7 + mid[1])), mid), r * (0.36 + 0.06 * Math.sin(i * 5.3 + mid[0]))); };
const disc = ([x, z]: P2, r: number) => ({ x, z, r });
/** A banner on a pole. */
const banner = (r: Raise, who: Parameters<typeof fly>[1], high = 30) => { lay(r, 'mast', ASH, 0, 0, 0, { size: [0.8, high, 0.8], seen: 0 }); fly(r, who, 0.3, high - 9, 0, 8, { turn: 0.35 }); };
/** Keeps what is scattered from standing in each other, or where it may not. */
class Free {
  constructor(private readonly taken: [number, number, number][] = []) {}
  take([x, z]: P2, r: number): boolean { if (this.taken.some(([u, v, q]) => Math.hypot(u - x, v - z) < q + r)) return false; this.taken.push([x, z, r]); return true; }
}
/** A stream: a broad bed of stones if the year is dry, and the water in it. */
const stream = (b: Builder, pts: P2[], wide: number, bed = 0) => { if (bed) b.lane(pts, bed, Way.Dirt); b.lane(pts, wide, Way.Water, true); };

export const PERRINS = ['mist-camp', 'bethal-camp', 'abila-camp', 'brytan-camp', 'jehannah-road-camp', 'sword-arm-camp'] as const;
export function* perrinsCamp(b: Builder, place: string): Generator<void, Found> {
  const is = stateOf(place, b.set.now);
  if (place === 'mist-camp') return yield* hollow(b, is);
  if (place === 'bethal-camp') return yield* bethal(b);
  if (place === 'abila-camp') return yield* abila(b);
  if (place === 'brytan-camp') return yield* brytan(b, is === 'settled');
  return yield* many(b, place === 'sword-arm-camp');
}

// ---------- In the Mountains of Mist
/** Where the huts are, and how large: Moiraine's first, then Rand's. About a dozen can be seen from the floor, and there are a few more. */
export const HUTS: readonly (readonly [x: number, z: number, k: number])[] = [[1010, 30, 1.45], [590, -440, 0.85], [560, 330, 1], [330, 470, 1.05], [90, 520, 1], [-190, 490, 0.95], [-420, 420, 1], [380, -420, 1], [110, -500, 1.05], [-160, -470, 1], [-400, -430, 0.95], [620, 180, 1.1], [-560, 300, 1], [230, 300, 1], [-60, -300, 1.1], [-320, 250, 1], [-540, -260, 1]];
function* hollow(b: Builder, is: string): Generator<void, Found> {
  const r = raise(5), lived = is !== 'left', bed: P2[] = []; for (let x = SPRING[0]; x > -4200; x -= 90) bed.push([x, streamZ(x)]);
  stream(b, bed, 7); const streets: Street[] = [];
  const middle: P2 = [-40, 110], poles: P2 = [40, 150];
  // One path all the way round and three down to the fires. Every hut has its own short way to the round one.
  const loop = Array.from({ length: 31 }, (_, i): P2 => { const a = (i / 30) * TAU, k = 0.56 + 0.05 * Math.sin(i * 1.9); return [LONG * k * Math.cos(a), WIDE * k * Math.sin(a) + 10]; }), nearest = ([x, z]: P2) => loop.reduce((n, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(n[0] - x, n[1] - z) ? q : n));
  const ways: P2[][] = [loop, ...[2, 12, 19].map((i): P2[] => [loop[i], [(loop[i][0] + middle[0]) / 2 + 20, (loop[i][1] + middle[1]) / 2 - 12], middle])];
  for (const [x, z, k] of HUTS) { const turn = Math.atan2(middle[1] - z, middle[0] - x), door: P2 = [x + 14 * k * Math.cos(turn), z + 14 * k * Math.sin(turn)], to = nearest(door); logHut(r.apart(x, z, facing(turn)), k); ways.push([door, [(door[0] + to[0]) / 2 + 9 * Math.sin(x), (door[1] + to[1]) / 2 + 9 * Math.cos(x)], to]); }
  for (const pts of ways) { b.lane(pts, 4, Way.Trodden); streets.push(path(pts, 5)); }
  const near = (x: number, z: number) => ways.some((w) => w.some((q, i) => i > 0 && off(x, z, w[i - 1], q) < 11)) || HUTS.some(([u, v]) => Math.hypot(u - x, v - z) < 26) || Math.hypot(x - middle[0], z - middle[1]) < 118 || Math.hypot(x + 620, z - 130) < 75 || Math.abs(z - streamZ(x)) < 14;
  for (let i = 0, n = 0; i < 900 && n < 190; i++) { const a = r.between(0, TAU), q = 1.25 * Math.sqrt(r.rng()), x = LONG * q * Math.cos(a), z = WIDE * q * Math.sin(a); if (near(x, z)) continue; n++; r.apart(x, z).tree(0, 0, r.between(26, 62), { kind: r.rng() < 0.75 ? 'pine' : 'fir' }); }
  logHut(r.apart(-640, 130, 0.5), 1.5); logHut(r.apart(-610, 158, 0.5), 1.5); // the stable, as rough as the rest
  put(b, r); trodden(b, middle, 105); yield;
  if (lived) {
    const f = raise(7); for (const p of [[-90, 90], [-30, 140], [20, 84], [-60, 180]] as P2[]) fire(f.apart(...p), { logs: 3 }); dragon(f.apart(...poles));
    horseLine(f.apart(-560, 110, 0.5), 96, 6.5, [1, -1], 0.85); washing(f.apart(-150, 130, 0.4), WHITE, TAN); for (const [i, [x, z]] of ([[-6, 180], [-120, 150], [-590, 70]] as P2[]).entries()) lay(f.apart(x, z, i), i % 2 ? 'sacks' : 'hay', i % 2 ? TAN : OAK, 0, 0, 0, { seen: 2 });
    put(b, f);
  }
  return { stand: [-30, 112], streets, clear: [disc(middle, 110), ...HUTS.map(([x, z]) => disc([x, z], 17)), disc([-620, 130], 62), ...bed.slice(0, 24).map((p) => disc(p, 9))] };
}

// ---------- Near Bethal
export const MEADOW: P2 = [170, 1000], BEND: P2 = [-960, 330];
function* bethal(b: Builder): Generator<void, Found> {
  const water: P2[] = [[-2600, 1250], [-1700, 1020], [-1050, 960], [-500, 1310], [200, 1400], [900, 1330], [1700, 1560], [2700, 1480]];
  stream(b, water, 15, 32);
  const m = raise(21); b.lane([[MEADOW[0] - 90, MEADOW[1]], [MEADOW[0] + 90, MEADOW[1]]], 680, Way.Trodden); lancers(m.apart(...MEADOW), 7, 540, { hole: [92, 60] }); mayenersTents(m.apart(...MEADOW)); banner(m.apart(MEADOW[0] + 24, MEADOW[1] + 46), 'mayene'); put(b, m); yield;
  const w = raise(23), free = new Free(); for (let i = 0; i < 200; i++) { const p = at(w.between(0, TAU), 150 * Math.sqrt(w.rng())); if (free.take(p, 15)) lowTent(w.apart(...p, w.between(-0.5, 0.5))); } horseLine(w.apart(60, -190, 0.3), 110, 5, [1], 0.9); put(b, w); yield;
  const streets = yield* ours(b, BEND, 31, { brush: 0 }); streets.push(path([[MEADOW[0] - 250, MEADOW[1] - 48], [MEADOW[0] + 250, MEADOW[1] - 48]], 12), path([[MEADOW[0] - 250, MEADOW[1] + 128], [MEADOW[0] + 250, MEADOW[1] + 128]], 12), path([[-120, 30], [130, 20]], 6));
  const foot: P2[] = [BEND, [-560, 640], [-140, 840]]; b.lane(foot, 8, Way.Trodden); streets.push(path(foot));
  return { stand: [BEND[0] + 46, BEND[1] + 64], streets, clear: [disc(MEADOW, 390), disc([0, 0], 165), disc(BEND, 110), disc([BEND[0] - 200, BEND[1] + 130], 105), disc([BEND[0] - 300, BEND[1] - 190], 110)] };
}
/** The farmers' part of a camp: the striped tent and the two banners, fires wherever there was room, the carts in their rows and the horses a good way off. */
function* ours(b: Builder, mid: P2, seed: number, how: { brush: number }): Generator<void, Street[]> {
  const r = raise(seed), [x, z] = mid, free = new Free([[x, z, 62], [x - 200, z + 130, 92], [x - 300, z - 190, 100]]); let n = 0;
  redStriped(r.apart(x - 12, z - 16, 0.15)); twoBanners(r.apart(x + 36, z - 20)); campfire(r.apart(x - 8, z + 24));
  for (let i = 0; i < 4000 && n < 54; i++) { const a = r.between(0, TAU), p = at(a, 330 * Math.sqrt(r.rng()), mid); if (!free.take(p, 19)) continue; n++; friends(r.apart(...p, r.between(0, TAU)), { brush: how.brush }); }
  put(b, r); yield;
  const c = raise(seed + 1); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) cart(c.apart(x - 200 + (k - 4) * 19, z + 130 + (i - 1.5) * 33, Math.PI / 2 + c.between(-0.05, 0.05)));
  for (let i = 0; i < 5; i++) horseLine(c.apart(x - 300, z - 190 + (i - 2) * 32, 0.1), 170, 6.7, [1], 0.9); put(b, c);
  trodden(b, mid, 72); trodden(b, [x - 200, z + 130], 92); trodden(b, [x - 300, z - 190], 96); yield;
  const ways: P2[][] = [[[x + 250, z + 90], [x + 60, z + 52], [x - 110, z + 70]], [[x - 40, z + 50], [x - 90, z - 90], [x - 210, z - 150]], [[x + 60, z - 180], [x + 66, z - 30], [x + 60, z + 52], [x + 30, z + 260]]]; for (const p of ways) b.lane(p, 7, Way.Trodden);
  return ways.map((p) => path(p));
}

// ---------- Near Abila
export const WINGS: P2 = [-1560, 420], GHEALDANIN: P2 = [240, -1330], FARMERS: P2 = [1900, 1560];
function* abila(b: Builder): Generator<void, Found> {
  stream(b, [[-2900, -700], [-1500, -560], [-700, -760], [-100, -720], [600, -820], [1500, -520], [2900, -760]], 16);
  const g = raise(41); for (const [mid, mayene] of [[WINGS, true], [GHEALDANIN, false]] as const) { b.lane([[mid[0] - 90, mid[1]], [mid[0] + 90, mid[1]]], 680, Way.Trodden); const c = g.apart(...mid, mayene ? 0.2 : 0); lancers(c, 7, 540, { hole: [92, 60] }); if (mayene) { mayenersTents(c); banner(c.apart(24, 46), 'mayene'); } else { tent(c, 'command', WHITE, { mend: false, k: 0.72 }); banner(c.apart(26, 32), 'ghealdan'); } for (let i = 0; i < 12; i++) cart(c.apart(-250 + i * 22, 330, Math.PI / 2)); }
  put(b, g); yield;
  const w = raise(43), free = new Free([[0, 40, 46], [-60, -60, 20]]); let n = 0; for (let i = 0; i < 600 && n < 12; i++) { const p = at(w.between(0, TAU), 150 * Math.sqrt(w.rng())); if (!free.take(p, 15)) continue; n++; lowTent(w.apart(...p, w.between(-0.4, 0.4))); } washing(w.apart(-60, -60, 0.6), ORANGE, WHITE); campfire(w.apart(0, 40)); put(b, w); trodden(b, [0, 0], 190); yield;
  const streets = yield* ours(b, FARMERS, 47, { brush: 0.35 });
  const ways: P2[][] = [[FARMERS, [1000, 700], [340, 260], [90, 70]], [WINGS, [-700, 160], [-120, 40]], [GHEALDANIN, [160, -620], [40, -100]]]; for (const p of ways) b.lane(p, 7, Way.Trodden);
  streets.push(...ways.map((p) => path(p)), path([[WINGS[0] - 240, WINGS[1] - 96], [WINGS[0] + 240, WINGS[1]]], 12), path([[GHEALDANIN[0] - 250, GHEALDANIN[1] - 48], [GHEALDANIN[0] + 250, GHEALDANIN[1] - 48]], 12), path([[-130, 30], [130, 60]], 12));
  return { stand: [30, 66], streets, clear: [disc([0, 0], 260), disc(WINGS, 330), disc(GHEALDANIN, 330), disc(FARMERS, 100), disc([FARMERS[0] - 200, FARMERS[1] + 130], 100), disc([FARMERS[0] - 300, FARMERS[1] - 190], 105)] };
}

// ---------- At Brytan
/** Feet out to the last of the horses and carts, to the last of the men, and to the middle of the stakes. */
export const STORES = 318, MEN = 575, STAKES = 618;
/** Slices of the ring, by heading: 0 is east, a quarter turn south. The Two Rivers men next to the Aiel face north-east, with Ghealdanin to their north and Mayeners to their south. */
type Who = 'ghealdan' | 'ours' | 'aiel' | 'mayene';
export const SLICES: readonly (readonly [Who, number, number])[] = (() => { const out: [Who, number, number][] = []; let a = -2.02; for (const who of ['ghealdan', 'ours', 'aiel', 'mayene', 'ours', 'ghealdan', 'ours', 'mayene', 'ours'] as const) { const w = who === 'aiel' ? 0.24 : (TAU - 0.24) / 8; out.push([who, a, a + w]); a += w; } return out; })();
function* brytan(b: Builder, settled: boolean): Generator<void, Found> {
  trodden(b, [0, 0], MEN + 20); const c = raise(61);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 9; k++) { const p: P2 = [(k - 4) * 21, (i - 3) * 30]; if (Math.hypot(...p) < 112 && Math.abs(p[0]) > 12) { if (settled && (i + k) % 3 === 0) lay(c.apart(...p), c.pick(['sacks', 'casks', 'crates', 'hay'] as const), c.pick([TAN, OAK, OAK]), 0, 0, 0, { seen: 2 }); else cart(c.apart(...p, Math.PI / 2)); } }
  for (const r of [152, 186, 220, 254, 288]) { const n = Math.round((TAU * r) / 46); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; if (Math.abs(Math.sin(2 * a)) * r < 17) continue; horseLine(c.apart(...at(a, r), a + Math.PI / 2), 40, 6.7, [1], 0.9); } } // two ways through, crosswise
  put(b, c); yield;
  const s = raise(67), n = Math.round((TAU * STAKES) / 26), gates: number[] = [];
  for (const [who, a0, a1] of SLICES) if (who === 'ghealdan' || who === 'mayene') gates.push(a0 + (a1 - a0) * 0.3, a0 + (a1 - a0) * 0.75);
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, near = gates.some((g) => Math.abs(((a - g + 5 * Math.PI) % TAU) - Math.PI) * STAKES < 20); if (!near) stakes(s.apart(...at(a, STAKES), facing(a)), 26); }
  for (const g of gates) b.lane([at(g - 0.02, MEN - 10), at(g + 0.045, STAKES + 50)], 9, Way.Dirt); put(b, s); yield;
  const streets: Street[] = [path(round(MEN + 4), 9), path([[-300, 0], [300, 0]], 10), path([[0, -300], [0, 300]], 10), path(round(STORES + 14), 9)]; let first = true;
  for (const [i, [who, a0, a1]] of SLICES.entries()) {
    const r = raise(70 + i), mid = (a0 + a1) / 2, c0 = at(mid, 452);
    if (who === 'aiel') for (let k = 0; k < 8; k++) lowTent(r.apart(...at(mid + (k % 2 ? 0.065 : -0.065) * (1 + (350 - Math.floor(k / 2) * 30) / 900), 372 + Math.floor(k / 2) * 52), facing(mid) + 0.2 * Math.sin(k)), 0.95);
    else if (who === 'ours') {
      const free = new Free(), lord = first; if (lord) { free.take(at(mid, 420), 46); const q = r.apart(...at(mid, 420), facing(mid)); if (settled) redStriped(q); else campfire(q); twoBanners(r.apart(...at(mid, 455), facing(mid))); } first = false;
      for (let k = 0, m = 0; k < 1200 && m < 26; k++) { const q = at(r.between(a0 + 0.045, a1 - 0.045), r.between(STORES + 42, MEN - 32)); if (!free.take(q, settled ? 25 : 21)) continue; m++; friends(r.apart(...q, r.between(0, TAU)), settled ? { huts: 0.55, tents: 0.35 } : { brush: 1 }); }
    } else {
      const lady = who === 'mayene' && i > 4, k = r.apart(...c0, facing(mid)); lancers(k, 2, 300, { tents: settled && who === 'ghealdan', hole: lady ? [92, 60] : [0, 0] }); banner(r.apart(...at(mid, 352)), who); if (lady) mayenersTents(r.apart(...at(mid, 440), facing(mid)));
    }
    put(b, r); yield;
  }
  return { stand: [7, 120], streets, clear: [disc([0, 0], STAKES + 290)] };
}

// ---------- After Malden
interface Camp { at: P2; r: number; who: Who | 'cairhien' | 'refugees' | 'men' }
/** Each people by itself, round the wagons with the food. `arm`: under the stone sword, where the camp stays for weeks and men drill. */
export const AROUND = (arm: boolean): Camp[] => (arm
  ? [{ at: [-880, -330], r: 330, who: 'ours' }, { at: [-240, -900], r: 240, who: 'aiel' }, { at: [470, -880], r: 330, who: 'mayene' }, { at: [1010, -270], r: 330, who: 'ghealdan' }, { at: [-760, 520], r: 330, who: 'cairhien' }, { at: [1060, 520], r: 400, who: 'men' }, { at: [230, 1000], r: 420, who: 'men' }, { at: [-470, 1260], r: 300, who: 'refugees' }, { at: [1060, 1290], r: 290, who: 'refugees' }]
  : [{ at: [-790, 130], r: 300, who: 'ours' }, { at: [-470, -640], r: 210, who: 'aiel' }, { at: [170, -800], r: 300, who: 'mayene' }, { at: [800, -420], r: 300, who: 'ghealdan' }, { at: [-360, 790], r: 300, who: 'cairhien' }, { at: [380, 820], r: 310, who: 'refugees' }, { at: [920, 330], r: 300, who: 'refugees' }]);
/** Where the stone arm comes out of the ground, from the middle of the camp beside it. */
export const ARM: P2 = [-1478, 317];
function* many(b: Builder, arm: boolean): Generator<void, Found> {
  stream(b, arm ? [[-2900, -1700], [-1700, -1430], [-700, -1420], [300, -1480], [1300, -1380], [2900, -1800]] : [[1900, -2300], [1450, -1100], [1480, -200], [1350, 700], [1500, 2300]], 20);
  const hub = raise(arm ? 101 : 103), camps = AROUND(arm), R = 250, streets: Street[] = [path(round(R + 24), 14)]; worn(b, [0, 0], R + 14);
  for (const r of [70, 112, 154]) { const n = Math.round((TAU * r) / 27); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.abs(Math.sin(2 * a)) * r < 20) continue; wagon(hub.apart(...at(a, r), a), { covered: hub.rng() < 0.7 }); } }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, p = hub.apart(...at(a, 208)); fire(p, { logs: i % 3 }); if (i % 3 === 0) lay(hub.apart(...at(a + 0.1, 226)), hub.pick(['sacks', 'casks', 'crates'] as const), OAK, 0, 0, 0, { seen: 2 }); }
  { const q = hub.apart(0, 0); lay(q, 'pavilion', CANVAS, 0, 0, 0, { size: [34, 17, 26], seen: 0 }); lay(q, 'pavilion-stripes', PALE, 0, 0, 0, { size: [34, 17, 26], seen: 0 }); lay(q, 'pavilion-poles', ASH, 0, 0, 0, { size: [34, 17, 26], seen: 3 }); } // the quartermaster's
  if (arm) { const q = hub.apart(-420, -60, 1.3), size = [50, 22, 37] as const; lay(q, 'pavilion', TAN, 0, 0, 0, { size, seen: 0 }); lay(q, 'pavilion-stripes', CANVAS, 0, 0, 0, { size, seen: 0 }); lay(q, 'pavilion-poles', ASH, 0, 0, 0, { size, seen: 3 }); for (let i = 0; i < 3; i++) smithy(hub.apart(380 + i * 44, 90 - i * 20, 0.4)); } // where Perrin meets with the rest of them
  put(b, hub); yield;
  for (const [i, { at: mid, r, who }] of camps.entries()) {
    const c = raise(110 + i), [x, z] = mid; worn(b, mid, r + 8);
    if (who === 'mayene' || who === 'ghealdan') { lancers(c.apart(x, z), Math.floor((r * 1.5) / 88), r * 1.5, { tents: true, hole: [92, 62], full: 0.9 }); if (who === 'mayene') mayenersTents(c.apart(x, z)); else tent(c.apart(x, z), 'command', WHITE, { mend: false, k: 0.72 }); banner(c.apart(x + 30, z + 44), who); streets.push(path([[x - r * 0.7, z - 48], [x + r * 0.7, z - 48]], 10)); }
    else if (who === 'men') { // those who have taken up arms, in rows
      for (let u = -r; u <= r; u += 54) for (let v = -r; v <= r; v += 38) if (Math.hypot(u, v) < r - 22 && Math.abs(u) > 20) { lay(c.apart(x + u, z + v, v % 76 ? Math.PI : 0), 'tent-four', c.pick([SAILS[0], SAILS[1], SAILS[2], SAILS[6]]), 0, 0, 0, { shade: c.between(0.9, 1.05), seen: 0 }); if (c.rng() < 0.12) campfire(c.apart(x + u + 27, z + v + 19)); }
      streets.push(path([[x, z - r], [x, z + r]], 16));
    } else {
      const free = new Free([[x, z, who === 'ours' ? 58 : 26]]); if (who === 'ours') { redStriped(c.apart(x - 14, z - 10, 0.2)); twoBanners(c.apart(x + 34, z - 14)); } else fire(c.apart(x, z), { logs: 3 });
      const room = who === 'aiel' ? 14.5 : who === 'cairhien' ? 17 : 13.5;
      for (let k = 0, m = 0; k < 2600 && m < 190; k++) {
        const p = at(c.between(0, TAU), (r - 12) * Math.sqrt(c.rng()), mid); if (Math.abs(p[0] - x) < 15 + room * 0.6 && Math.abs(p[1] - z) > 20 || !free.take(p, room)) continue; m++; const q = c.apart(...p, c.between(-0.5, 0.5) + (m % 2 ? Math.PI : 0));
        if (who === 'aiel') lowTent(q, 1); else if (who === 'cairhien') tent(q, c.pick(['walled', 'round', 'walled'] as const), c.rng() < 0.6 ? c.pick(BRIGHT) : undefined, { k: 1.2, mend: false }); else if (who === 'ours' && c.rng() < 0.3) campfire(q); else tent(q, c.pick(['small', 'small', 'walled', 'round'] as const), c.rng() < 0.12 ? c.pick(BRIGHT) : undefined, { k: 1 });
        if (c.rng() < 0.05) washing(c.apart(p[0] + room, p[1], 0.4), WHITE, TAN);
      }
      streets.push(path([[x, z - r + 10], [x, z + r - 10]], 12));
    }
    const d = Math.hypot(x, z), way: P2[] = [[(x / d) * (R + 24), (z / d) * (R + 24)], [(x / d) * (d - r), (z / d) * (d - r)]]; b.lane(way, 16, Way.Dirt); if (d - r > R + 50) streets.push(path(way, 14));
    put(b, c); yield;
  }
  const lines = raise(131); for (let i = 0; i < 9; i++) horseLine(lines.apart(...(arm ? [640 + (i % 3) * 190, -1240 - Math.floor(i / 3) * 34] as const : [-1180 + Math.floor(i / 3) * 34, 560 + (i % 3) * 190] as const), arm ? 0 : Math.PI / 2), 170, 6.7, [1], 0.85);
  put(b, lines); if (arm) b.lane([[-250, 60], ARM], 9, Way.Trodden);
  return { stand: [20, R + 24], streets, clear: [disc([0, 0], R + 60), ...camps.map((c) => disc(c.at, c.r + 30)), ...(arm ? [disc([830, -1275], 300), disc([-1650, -700], 110), disc(ARM, 330), disc([-1260, 640], 260)] : [disc([-1146, 750], 300)])] };
}
