// The camps of the sisters who left the White Tower. Feet from the middle of each, x east and z south.
//
// Before Tar Valon (Crossroads of Twilight 16 to 20, Knife of Dreams 1, 2 and 23, The Gathering Storm 8 and 24): tents of all kinds fill a broad
// pasture halfway to Dragonmount, along streets of mud with walkways of planks. The Hall's pavilion stands alone in the middle, and two
// grounds for gateways are walled with canvas. A narrow belt of trees lies between the tents and the rings of horselines and wagons. Later the army lies
// round all of it in straight lines, with the stockade just inside its edge and the followers' shanties in the east.
// In the snow (The Path of Daggers 15 to 19): patched tents and wagons on runners, forty or fifty paces of bare snow, and then the army
// among the trees. The canopy on the ice is a morning's slow ride to the north.
// Near Salidar (Lord of Chaos prologue, 7, 8, 15, 38): several camps of soldiers in the woods, most of them north of the village.
// Where the books leave out a number or a distance, it is ours.
import { shoreAt } from '../../core/reshape/rebel-lake';
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import kit from '../../kits/camp-sisters';
import { bivouac, campfire, facing, gatewayGround, hall, own, parley, SAILS, shelter, smithy, stockade, tent, towerBanner, wagon, walkway, waterCart, type Tent } from '../../kits/camp-sisters/scenes';
import { Raise } from '../../kits/format';
import { horseLine, lay, washing } from '../../kits/travelers/build';
import { ASH, BLUE, CANVAS, GOLD, OAK, STONE, TAN, WHITE, settle } from '../../kits/travelers/stuffs';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { off, type Builder, type Street } from './plan';

const TAU = Math.PI * 2;
const raise = (seed: number) => Raise.from(kit.id, kit.parts, common, seed);
const put = (b: Builder, r: Raise) => { settle(r.parts); b.build(r.parts, 0, 0, 0); };
const at = (a: number, r: number): P2 => [r * Math.cos(a), r * Math.sin(a)];
const round = (r: number, from = 0, to = TAU, n = 40): P2[] => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r));
const street = (pts: P2[], width: number, way = Way.Dirt): Street => ({ pts, width, canal: false, way });
const between = (a: number, b: number) => Math.abs(((a - b + Math.PI * 5) % TAU) - Math.PI);
/** A path round that nobody measured. */
const strolled = (r: number, n = 48): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return at(a, r * (1 + 0.07 * Math.sin(2 * a + r) + 0.04 * Math.sin(5 * a + 2 * r))); });
/** A round of ground that is trodden bare. */
const trodden = (b: Builder, x: number, z: number, r: number, way = Way.Trodden) => b.lane([[x - 4, z], [x + 4, z]], r * 2, way);

export function* sistersCamp(b: Builder, place: string): Generator<void, Found> {
  const is = stateOf(place, b.set.now);
  if (place === 'rebel-siege-camp') return yield* siege(b, is === 'ringed');
  if (place === 'rebel-snow-camp') return yield* inSnow(b, is === 'trial');
  if (place === 'rebel-lake') return yield* lake(b, is);
  return yield* nearSalidar(b);
}

// ---------- Before Tar Valon
/** Feet to the last of the sisters' tents, to the trees round them, and to the last of the army's. */
export const TENTS = 800, RIM = [835, 915] as const, LINES = [950, 1075] as const, ARMY = [1180, 2160] as const;
/** Seven quarters: one for each of the six Ajahs that came, and one for the novices, who also have the outermost rows all round. */
const QUARTERS = 7, LEAN = 0.22, WALKS = [270, 480, 660] as const;
/** Headings of the two gateway grounds, and where the Amyrlin's study and her own tent stand. */
const GATEWAYS = [0.66, 3.55] as const, STUDY: P2 = [168, -118], SLEEPS: P2 = [-166, 128], WORKSHOP: P2 = [293, 352];
export const STOCKADE: P2 = [1870, 640], RECRUITS: P2 = [420, -2330];

function* siege(b: Builder, ringed: boolean): Generator<void, Found> {
  const spokes = Array.from({ length: QUARTERS }, (_, i) => LEAN + (i / QUARTERS) * TAU), streets: Street[] = [];
  trodden(b, 0, 0, TENTS + 20);
  for (const r of WALKS) b.lane(round(r), 24, Way.Dirt, true);
  for (const a of spokes) b.lane([at(a, 84), at(a, LINES[1] + 40)], 26, Way.Dirt, true);
  yield;
  const middle = raise(3);
  hall(middle); const H = 46; walkway(middle, [[-H, -H], [H, -H], [H, H], [-H, H], [-H, -H]], 14.7);
  for (const s of [-1, 1]) streets.push(street([[-H, s * H], [H, s * H]], 12), street([[s * H, -H], [s * H, H]], 12));
  for (const [p, work] of [[STUDY, true], [SLEEPS, false]] as const) { const t = facing(Math.atan2(-p[1], -p[0])); own(middle.apart(p[0], p[1], t), work); }
  for (const a of GATEWAYS) gatewayGround(middle.apart(...at(a, 575), facing(a + Math.PI)), 60, 60); // nearly twenty paces by twenty (KoD 2)
  { const long = middle.apart(...WORKSHOP, 0.5); tent(long, 'store', TAN, { mend: true, k: 0.8 }); } // the long tent by one of them, where they work
  // A walkway beside every street. Nobody has built one across, so each stops at the mud.
  for (const a of spokes) for (const [r0, r1] of [[90, WALKS[0] - 16], [WALKS[0] + 16, WALKS[1] - 16], [WALKS[1] + 16, WALKS[2] - 16], [WALKS[2] + 16, TENTS - 8]]) for (const s of [-1, 1]) {
    const side = (r: number): P2 => { const [x, z] = at(a, r); return [x - s * 17 * Math.sin(a), z + s * 17 * Math.cos(a)]; }, pts = [side(r0), side(r1)];
    walkway(middle, pts); streets.push(street(pts, 5));
  }
  put(b, middle); yield;
  const ringwalks = raise(5);
  for (const r of WALKS) for (const [i, a] of spokes.entries()) { const gap = 22 / r, pts = round(r + 15, a + gap, (spokes[i + 1] ?? a + TAU / QUARTERS) - gap, Math.round(r / 45)); walkway(ringwalks, pts); streets.push(street(pts, 5)); }
  put(b, ringwalks); yield;
  yield* rows(b, ringed);
  yield* rim(b, ringed, spokes);
  if (ringed) { yield* army(b); yield* followers(b); }
  return { stand: [0, 62], streets, clear: [{ x: 0, z: 0, r: ringed ? 2950 : LINES[1] + 60 }, ...(ringed ? [] : [{ x: -2640, z: 0, r: 120 }])] };
}
/** The tents, row after row round the Hall, their doors to the nearest walkway. */
function* rows(b: Builder, gong: boolean): Generator<void> {
  const taken: [number, number, number][] = [[STUDY[0], STUDY[1], 84], [SLEEPS[0], SLEEPS[1], 76], [...WORKSHOP, 46], ...GATEWAYS.map((a): [number, number, number] => [...at(a, 575), 64])];
  for (const [k, [r, out, novices]] of ([[118, 1, 0], [158, 1, 0], [204, 1, 0], [240, 1, 0], [312, -1, 0], [350, 1, 0], [396, 1, 0], [446, 1, 0], [522, -1, 0], [560, 1, 0], [622, 1, 0], [702, -1, 1], [742, 1, 1], [782, 1, 1]] as const).entries()) {
    const t = raise(40 + k), n = Math.floor((TAU * r) / 35);
    for (let i = 0; i < n; i++) {
      const a = ((i + t.between(-0.14, 0.14)) / n) * TAU, [x, z] = at(a, r + t.between(-5, 5)), share = (((a - LEAN) / TAU) * QUARTERS + QUARTERS) % 1, mud = (Math.min(share, 1 - share) * TAU * r) / QUARTERS;
      if (mud < 34 || taken.some(([u, v, q]) => Math.hypot(u - x, v - z) < q)) continue;
      const mine = Math.floor((((a - LEAN) / TAU) * QUARTERS + QUARTERS) % QUARTERS), young = novices || mine === 3, kind: Tent = young ? (t.rng() < 0.85 ? 'walled' : 'round') : t.pick(['walled', 'walled', 'small', 'round', 'walled']);
      tent(t.apart(x, z, facing(a + (out > 0 ? 0 : Math.PI)) + t.between(-0.12, 0.12)), kind, undefined, { k: t.between(0.85, kind === 'small' ? 1.25 : 1.1) });
      if (t.rng() < (young ? 0.16 : 0.05)) washing(t.apart(...at(a + 17 / r, r), a), WHITE, young ? WHITE : CANVAS);
      if (t.rng() < 0.06) campfire(t.apart(...at(a + 17.5 / r, r + 12)));
      if (t.rng() < 0.05) lay(t.apart(...at(a + 17.5 / r, r - 6), a), t.pick(['crates', 'casks', 'sacks']), OAK, 0, 0, 0, { seen: 3 });
    }
    if (gong && k === 12) for (const s of [0.9, 3, 5.1]) { const g = t.apart(...at(s, 684), facing(s)); lay(g, 'gong-frame', OAK, 0, 0, 0, { seen: 3 }); lay(g, 'gong-disc', GOLD, 0, 0, 0, { seen: 3 }); }
    if (k % 3 === 1) waterCart(t.apart(...at(LEAN + 0.05 + k, r > 480 ? WALKS[2] : WALKS[1]), LEAN + 0.05 + k + Math.PI / 2));
    put(b, t); yield;
  }
}
/** Round the tents: a thin belt of trees, and then the horses, wagons and carts in rings. Half a mile to the west are the wells. */
function* rim(b: Builder, cut: boolean, spokes: readonly number[]): Generator<void> {
  const r = raise(71), way = (a: number, room: number, far: number) => spokes.some((s) => between(s, a) * far < room);
  for (let i = 0; i < 190; i++) { const a = r.between(0, TAU), d = r.between(...RIM); if (way(a, 26, d)) continue; const p = r.apart(...at(a, d)); if (cut && i % 5) lay(p, 'stump', ASH, 0, 0, 0, { size: [4.6, 1.7, 4.6], turn: i, seen: 2 }); else p.tree(0, 0, r.between(30, 52)); }
  b.lane(round((LINES[0] + LINES[1]) / 2), LINES[1] - LINES[0] + 30, Way.Trodden);
  put(b, r); yield;
  const lines = raise(73), carts = raise(79);
  for (let i = 0; i < 56; i++) { const a = (i / 56) * TAU; if (!way(a, 60, LINES[0])) horseLine(lines.apart(...at(a, LINES[0]), a + Math.PI / 2), 72, 7.2, [1], 0.62); }
  put(b, lines); yield;
  for (const [d, n] of [[LINES[0] + 62, 150], [LINES[1], 156]] as const) for (let i = 0; i < n; i++) { const a = ((i + carts.between(-0.1, 0.1)) / n) * TAU; if (way(a, 30, d) || carts.rng() < 0.16) continue; if (carts.rng() < 0.12) waterCart(carts.apart(...at(a, d), a)); else wagon(carts.apart(...at(a, d), a), { covered: carts.rng() < 0.45 }); }
  put(b, carts); yield;
  if (!cut) { const wells = raise(83); for (const [x, z] of [[-2640, -30], [-2600, 24], [-2676, 28]]) lay(wells.apart(x, z), 'well', STONE, 0, 0, 0, { seen: 0 }); trodden(b, -2640, 0, 90); b.lane([[-1100, -40], [-1800, 30], [-2560, 0]], 14, Way.Dirt); put(b, wells); }
}
/** The army in straight lines round the sisters. Four men's tents are one part here, and a block holds ninety-six. */
function* army(b: Builder): Generator<void> {
  const SIDE = 300, taken = [[...STOCKADE, 130], [...RECRUITS, 90]] as const; let n = 0;
  b.lane(round((ARMY[0] + ARMY[1]) / 2), ARMY[1] - ARMY[0] + 120, Way.Trodden);
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = i * SIDE, z = j * SIDE, far = Math.hypot(x, z); if (far < ARMY[0] + 130 || far > ARMY[1] - 60) continue;
    const r = raise(200 + n), sort = ++n % 6, clear = (u: number, v: number) => Math.hypot(u, v) > ARMY[0] - 30 && !taken.some(([p, q, room]) => Math.hypot(u - p, v - q) < room);
    if (sort === 3) { for (let k = 0; k < 5; k++) horseLine(r.apart(x, z - 104 + k * 52), 216, 7.2, [1], 0.45); }
    else if (sort === 5 && n % 4 === 1) { smithy(r.apart(x - 70, z - 60)); smithy(r.apart(x - 70, z + 50)); for (let k = 0; k < 6; k++) wagon(r.apart(x + 20, z - 100 + k * 38, 0), { covered: k % 3 > 0 }); for (let k = 0; k < 4; k++) { const p = r.apart(x + 86, z - 90 + k * 56); lay(p, k % 2 ? 'hay' : 'casks', k % 2 ? TAN : OAK, 0, 0, 0, { seen: 3 }); } }
    else for (let k = 0; k < 6; k++) for (let m = 0; m < 4; m++) {
      const u = x + (m - 1.5) * 56, v = z + (k - 2.5) * 40; if (!clear(u, v)) continue;
      lay(r.apart(u, v, k % 2 ? Math.PI : 0), 'tent-four', r.pick([SAILS[0], SAILS[0], SAILS[1], SAILS[2], SAILS[6]]), 0, 0, 0, { shade: r.between(0.92, 1.04), seen: 0 }); if (k % 2 === 0 && m % 2) campfire(r.apart(u + 28, v + 20));
    }
    put(b, r); if (n % 4 === 0) yield;
  }
  for (let i = -7; i <= 7; i++) for (const turn of [0, 1]) { const c = (i + 0.5) * SIDE, e = Math.sqrt(Math.max(0, ARMY[1] ** 2 - c * c)), hole = Math.sqrt(Math.max(0, ARMY[0] ** 2 - c * c)); for (const s of [-1, 1]) if (e > hole + 100) { const p = ([u, v]: P2): P2 => (turn ? [v, u] : [u, v]); b.lane([p([c, s * (hole || -e)]), p([c, s * e])], 26, Way.Dirt); } }
  const head = raise(91), look = facing(Math.atan2(-STOCKADE[1], -STOCKADE[0])); stockade(head.apart(...STOCKADE, look));
  const blue = head.apart(...RECRUITS, facing(Math.atan2(RECRUITS[1], RECRUITS[0]))); lay(blue, 'tent-store', BLUE, 0, 0, 0, { seen: 0 }); for (const x of [-7, 7]) lay(blue, 'table', OAK, x, 0, 37, { seen: 3 });
  put(b, head); trodden(b, ...RECRUITS, 90); yield;
}
/** Those who live off an army, outside it on the east: shanties, tents and washing troughs. */
function* followers(b: Builder): Generator<void> {
  const r = raise(97), spots: P2[] = [];
  for (let i = 0; i < 900 && spots.length < 210; i++) { const a = 0.1 + r.between(-0.72, 0.72), p = at(a, ARMY[1] + 75 + 520 * r.rng() ** 1.5); if (spots.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 31)) continue; spots.push(p); const s = r.apart(...p, facing(r.between(0, TAU))); if (r.rng() < 0.5) lay(s, 'shanty', r.pick([ASH, OAK, TAN]), 0, 0, 0, { size: [13.5 * r.between(0.8, 1.3), 8.6 * r.between(0.85, 1.1), 11.5 * r.between(0.85, 1.3)], shade: r.between(0.8, 1.1), seen: 0 }); else tent(s, r.pick(['small', 'small', 'walled', 'round'])); if (i % 9 === 0) campfire(r.apart(p[0] + 15, p[1] + 9)); if (i % 11 === 0) wagon(r.apart(p[0] - 17, p[1] + 14, a), { covered: i % 2 === 0 }); }
  for (let i = 0; i < 12; i++) { const [x, z] = [STOCKADE[0] + 330 + (i % 3) * 20, STOCKADE[1] - 60 + Math.floor(i / 3) * 22]; lay(r.apart(x, z), 'trough', ASH, 0, 0, 0, { seen: 3 }); if (i % 3 === 2) washing(r.apart(x + 24, z, 1.4), WHITE, CANVAS); }
  b.lane(round(ARMY[1] + 300, -0.55, 0.75, 14), 520, Way.Trodden); put(b, r); yield;
}

// ---------- In the snow of Murandy
const SISTERS = 440, GAP = 135;
const OPEN: P2 = [-150, 120];
function* inSnow(b: Builder, trial: boolean): Generator<void, Found> {
  const r = raise(11), spots: [number, number, number][] = [[...OPEN, 92]], streets: Street[] = [];
  const paths: P2[][] = Array.from({ length: 6 }, (_, i) => { const a = 0.4 + (i / 6) * TAU; return [OPEN, at(a - 0.25, 230), at(a, SISTERS + GAP)]; }); paths.push(strolled(265, 30));
  for (const pts of paths) { b.lane(pts, 9, Way.Trodden); streets.push(street(pts, 7, Way.Trodden)); }
  trodden(b, ...OPEN, 82);
  if (trial) { hall(r.apart(...OPEN, 0.3), { layers: true }); put(b, r); yield; } // it was raised for trials alone (TPoD 19)
  const near = (x: number, z: number, room: number) => paths.some((p) => p.some((q, i) => i > 0 && off(x, z, p[i - 1], q) < room));
  const t = raise(13); let study = false;
  for (let i = 0; i < 2600 && spots.length < 360; i++) {
    const a = t.between(0, TAU), d = SISTERS * Math.sqrt(t.rng()), [x, z] = at(a, d), cart = spots.length % 3 === 0; if (near(x, z, 19) || spots.some(([u, v, q]) => Math.hypot(u - x, v - z) < q + 15)) continue;
    spots.push([x, z, 14]); const p = t.apart(x, z, t.between(0, TAU));
    if (cart) wagon(p, { snow: true, covered: t.rng() < 0.75 }); else if (!study && d < 150) { study = true; tent(p, 'walled', TAN, { mend: true, k: 0.9 }); } else tent(p, t.pick(['small', 'walled', 'walled', 'round']), undefined, { mend: t.rng() < 0.85 });
    if (i % 300 === 299) yield;
  }
  put(b, t); yield;
  // The army, in the trees all round: fires everywhere, and a low roof of brush for most.
  for (let k = 0; k < 10; k++) {
    const s = raise(300 + k);
    for (let i = 0; i < 24; i++) { const a = ((k + s.rng()) / 10) * TAU, d = s.between(SISTERS + GAP + 40, 1440), [x, z] = at(a, d); campfire(s.apart(x, z)); const n = Math.round(s.between(3, 7)); for (let j = 0; j < n; j++) { const e = (j / n) * TAU + s.between(-0.25, 0.25), p = s.apart(x + 22 * Math.cos(e), z + 22 * Math.sin(e), facing(e + Math.PI)); if (s.rng() < 0.14) tent(p, 'small'); else shelter(p); } }
    if (k % 2) horseLine(s.apart(...at(((k + 0.5) / 10) * TAU, 1180), k), 110, 6.2, [1], 0.7);
    if (k % 3 === 0) smithy(s.apart(...at(((k + 0.2) / 10) * TAU, 700), k));
    for (let i = 0; i < 26; i++) { const a = ((k + s.rng()) / 10) * TAU, d = s.between(SISTERS + GAP + 30, 1500); s.apart(...at(a, d)).tree(0, 0, s.between(28, 55)); }
    put(b, s); yield;
  }
  const walks = [700, 1000].map((d) => strolled(d)); for (const pts of walks) { b.lane(pts, 9, Way.Trodden); streets.push(street(pts, 7, Way.Trodden)); }
  return { stand: [OPEN[0] + 20, OPEN[1] + 74], streets, clear: [{ x: 0, z: 0, r: SISTERS + GAP }] };
}

// ---------- On the ice
/** The canopy is some way out from the south shore, where the sisters came from. */
export const CANOPY: P2 = [60, 560];
function* lake(b: Builder, is: string): Generator<void, Found> {
  const r = raise(17);
  for (let i = 0; i < 560; i++) { const a = r.between(0, TAU), q = r.between(0.93, 1.07), [x, z] = shoreAt(a, q), near = is === 'met' && Math.abs(x - CANOPY[0]) < 150 && z > 0; if (near) continue; lay(r.apart(x, z), 'wild-reeds', r.rng() < 0.7 ? REED : REED_PALE, 0, 0, 0, { size: [r.between(22, 34), r.between(6, 9), r.between(18, 26)], turn: r.between(0, TAU), shade: r.between(0.8, 1.15), seen: 12 }); }
  put(b, r); yield;
  const clear = [-1150, 0, 1150].map((x) => ({ x, z: 0, r: 2000 })), [sx, sz] = shoreAt(Math.PI / 2, 1.1), stand: P2 = [sx, sz];
  if (is !== 'met') return { stand, clear };
  const m = raise(19); parley(m.apart(...CANOPY));
  // Uno's riders wait on the near shore, the nobles' armsmen along the far one, and a hundred of the Band in the east.
  for (let i = 0; i < 12; i++) { const [x, z] = shoreAt(Math.PI / 2 + (i - 5.5) * 0.1, 1.2); if (Math.abs(x - CANOPY[0]) > 90) horseLine(m.apart(x, z), 150, 7, [1, -1], 0.9); }
  put(b, m); yield;
  const far = raise(23); for (let i = 0; i < 18; i++) horseLine(far.apart(...shoreAt(-Math.PI / 2 + (i - 8.5) * 0.12, 1.16), Math.PI), 170, 7.5, [1], 0.85); for (let i = 0; i < 2; i++) { const [x, z] = shoreAt(-0.06 + i * 0.1, 1.16); horseLine(far.apart(x, z, Math.PI / 2), 190, 6, [1, -1], 0.85); }
  towerBanner(far.apart(sx + 130, sz - 30), 30, 15); put(b, far); yield;
  const [cx, cz] = CANOPY;
  b.lane([[cx, cz + 50], [sx, sz + 60]], 14, Way.Trodden);
  return { stand: [cx + 34, cz + 40], clear, streets: [street([[cx - 20, cz], [cx + 20, cz]], 8, Way.Trodden), street([[cx - 50, cz + 46], [cx + 50, cz + 46]], 12, Way.Trodden)] };
}
const REED = [CANVAS[0], 0.55] as const, REED_PALE = [TAN[0], 0.75] as const;

// ---------- Near Salidar
/** The clearings: where, and how far they reach. */
export const CLEARINGS = [[0, 120, 470], [-980, -260, 390], [960, -330, 430], [-260, -980, 420], [900, 620, 330]] as const;
function* nearSalidar(b: Builder): Generator<void, Found> {
  const streets: Street[] = [];
  for (const [k, [x, z, far]] of CLEARINGS.entries()) {
    const r = raise(500 + k), turn = 0.3 * Math.sin(k * 2.3), c = Math.cos(turn), s = Math.sin(turn), on = (u: number, v: number): P2 => [x + u * c - v * s, z + u * s + v * c];
    trodden(b, x, z, far * 0.8); for (let i = 0; i < 7; i++) { const a = ((i + r.between(-0.2, 0.2)) / 7) * TAU, wide = far * r.between(0.3, 0.46); trodden(b, x + (far * 1.04 - wide) * Math.cos(a), z + (far * 1.04 - wide) * Math.sin(a), wide); } // no edge that somebody drew
    const free = (u: number, v: number, room: number) => Math.hypot(u, v) < far - room;
    for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) {
      const u = i * 42, v = j * 42 + (j > 0 ? 14 : -14) * (j ? 1 : 0); if (!j || !free(u, v, 30) || Math.hypot(u, v) < 70) continue;
      if (j === 6 || j === -6) { if (i % 3 === 0 && free(u, v, 70)) horseLine(r.apart(...on(u, v), turn), 110, 6, [1, -1], 0.7); continue; }
      const p = r.apart(...on(u + r.between(-3, 3), v + r.between(-3, 3)), r.between(0, TAU)); if (r.rng() < 0.06) tent(p, 'small'); else bivouac(p);
    }
    for (const [i, kind] of (['walled', 'command', 'walled'] as const).entries()) if (k === 0 || i !== 1) tent(r.apart(...on((i - 1) * 46, 30), turn), kind, undefined, { k: 0.9 });
    for (let i = 0; i < 2 + (k === 0 ? 2 : 0); i++) smithy(r.apart(...on(-60 + i * 40, -42), turn));
    for (let i = 0; i < 5; i++) wagon(r.apart(...on(-130 + i * 26, 0), turn + Math.PI / 2), { covered: i % 2 === 0 });
    const main = [on(-far + 40, 0), on(-150, 14), on(150, 14), on(far - 40, 0)]; b.lane(main, 16, Way.Dirt); streets.push(street(main, 12)); for (const v of [-150, 170]) { const e = Math.sqrt(far * far - v * v) - 50; if (e > 80) streets.push(street([on(-e, v), on(e, v)], 6, Way.Trodden)); }
    if (k) b.lane([on(0, 0), [x * 0.5 + 60, z * 0.5 + 40], [0, 120]], 10, Way.Dirt); put(b, r); yield;
  }
  b.lane([[40, 300], [-420, 1250], [-1750, 2450]], 12, Way.Dirt); // to the village
  return { stand: [30, 60], streets, clear: CLEARINGS.map(([x, z, r]) => ({ x, z, r: r + 20 })) };
}
