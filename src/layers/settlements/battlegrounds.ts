// Tarwin's Gap, Blood Springs and the ford into Arafel, by date. Feet from each place, x east and z south, as in
// core/reshape/battlegrounds.ts, which shapes the land and says what the books tell of it.
//
// At the Gap the lances of Shienar hold the southern end in the first book, and a wall of fire runs north from the one who stands
// between the armies (EotW 51). In the last one the Malkieri hold it with a camp at their backs (AMoL 6), then all the
// Borderlanders, before heaps of dead pushed up like hills (AMoL 7). Bonfires burn at the edges of their camp, and the
// Saldaeans keep the neatest rows (AMoL 7 and 9). We draw the heaps as burnt earth, and never what is in them. At Blood Springs
// the commanders have only an awning left (AMoL 29). In Kandor the first camp lies in a valley on the Kandori side (AMoL 9) and
// is burned by an army that comes out of a gateway nearly as wide as itself (AMoL 20). The next is across the ford, some hundreds of
// paces from the water (AMoL 31), and the Seanchan camp on that side too, a few miles north (AMoL 27 and 29). The size of every camp is ours, and its place
// wherever no side is named here.
import { Biome } from '../../contracts';
import { HEAPS, LOOKOUT, SPRINGS_FIELD, STOOD, VALLEY, churned, halfway, midway, springsTorn } from '../../core/reshape/battlegrounds';
import { Way } from '../../core/ways';
import { place } from '../../kits/beasts/herd';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { fly } from '../../kits/heraldry/banner';
import { fire, lay } from '../../kits/travelers/build';
import { ASH, BROWN, CANVAS, HEMP, HORSES, OAK, STONE, TAN, type Paint } from '../../kits/travelers/stuffs';
import war from '../../kits/war';
import { gash } from '../../kits/war/merrilor';
import { CHAR, LOAM } from '../../kits/war/parts';
import { dropped } from '../../kits/war/scenes';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { LONE } from './lone-places';
import { seanchanAt } from './merrilor';
import type { Builder } from './plan';
import { pitch, roomFor, type Camps } from './war-camps';

const TAU = Math.PI * 2, raise = (seed: number) => Raise.from(war.id, war.parts, common, seed);
/** What a scene is built with: everything is given from the place, and put down from the middle of the plan. */
function hands(b: Builder, id: string) {
  const from = LONE[id].from ?? [0, 0], [east, south] = from;
  return {
    from, put: (r: Raise) => b.build(r.parts, -east, -south, 0),
    lane: (pts: readonly P2[], wide: number, way = Way.Trodden) => b.lane(pts.map(([x, z]): P2 => [x - east, z - south]), wide, way),
  };
}
type Lane = ReturnType<typeof hands>['lane'];

/** Torn ground with what was lost on it, round points that `spot` gives. */
function litter(r: Raise, lane: Lane, many: number, spot: () => P2) {
  for (let i = 0; i < many; i++) {
    const [x, z] = spot(), a = r.between(0, TAU), half = r.between(6, 52);
    lane([[x - half * Math.cos(a), z - half * Math.sin(a)], [x + half * Math.cos(a), z + half * Math.sin(a)]], r.between(14, 76));
    if (i % 4 === 0) gash(r.from(x, 0, z, a), r.between(40, 110)); else if (i % 4 === 1) lay(r.apart(x, z, a), 'earth-clods', LOAM, 0, 0, 0, { seen: 2 });
    if (i % 2) lay(r.apart(x + r.between(-70, 70), z + r.between(-70, 70), a), 'arrows-shot', ASH, 0, 0, 0, { seen: 1 }); else dropped(r.apart(x + r.between(-70, 70), z + r.between(-70, 70)), 0, 0);
  }
}
function birds(r: Raise, many: number, flying: number, spot: () => P2) {
  for (let i = 0; i < many; i++) { const flies = r.rng() < flying; place(r.apart(...spot()), 'raven', 0, 0, { pose: flies ? r.pick(['fly', 'glide']) : r.rng() < 0.6 ? 'peck' : '', y: flies ? r.between(20, 150) : 0, turn: r.between(0, TAU) }); }
}
const flame = (r: Raise, x: number, z: number, k: number) => r.apart(x, z, r.between(0, TAU)).put('flames', 'glow', 0, -0.6, 0, { size: [14 * k, 8 * k, 6 * k], seen: 0 });
/** Squares of ground kept free for gateways, with ropes round them (AMoL 27). `many` of them along x. */
function roped(r: Raise, lane: Lane, [x, z]: P2, many: number) {
  for (let k = 0; k < many; k++) for (const [u, v, turn] of [[0, -20, 0], [0, 20, 0], [-20, 0, Math.PI / 2], [20, 0, Math.PI / 2]] as const) for (const s of [-10, 10]) lay(r.from(x + k * 62 + u, 0, z + v, turn), 'horse-line', HEMP, s, 0, 0, { size: [20, undefined, undefined], seen: 1 });
  lane([[x, z], [x + (many - 1) * 62, z]], 50, Way.Trodden);
}
/** What fire leaves of a camp with its rows along x: one tent in so many still up, others fallen in, and black ground. */
function* burnt(r: Raise, long: number, rows: number, alight: boolean): Generator<void> {
  for (let k = 0; k < rows; k++) {
    for (let i = 0; i < long; i++) {
      const at = r.apart((i - (long - 1) / 2) * 15 + r.between(-2, 2), (k - (rows - 1) / 2) * 52 + r.between(-5, 5), r.between(-0.2, 0.2)), luck = r.rng();
      if (luck < 0.3) lay(at, 'tent-small', r.rng() < 0.5 ? CANVAS : TAN, 0, 0, 0, { seen: 0, shade: r.between(0.45, 0.9) });
      else if (luck < 0.48) lay(at, 'wagon-rags', CHAR, 0, -4.6, 0, { seen: 0, shade: r.between(1, 2.4) });
      else if (luck < 0.66) lay(at, 'earth-clods', CHAR, 0, 0, 0, { seen: 0, shade: r.between(1, 2) });
      if (alight && luck > 0.88) flame(r, at.parts.length % 7 + (i - (long - 1) / 2) * 15, (k - (rows - 1) / 2) * 52, r.between(0.8, 1.7));
    }
    yield;
  }
}

// ---------- Tarwin's Gap
export const GAP_CAMPS: Camps = {
  malkier: { at: [-100, 6400], long: 30, rows: 6, manner: 'loose', flies: ['malkier'], chiefs: 2, on: ['riders', 'held'] },
  'malkier-host': { at: [-100, 6400], long: 36, rows: 8, flies: ['malkier'], chiefs: 2, on: ['host'] },
  kandor: { at: [-1300, 6900], turn: 0.08, long: 32, rows: 7, flies: ['kandor'], chiefs: 2, on: ['host'] }, shienar: { at: [-2500, 6500], turn: 0.16, long: 40, rows: 8, flies: ['shienar'], chiefs: 3, on: ['host'] },
  arafel: { at: [1100, 6900], turn: -0.08, long: 32, rows: 7, flies: ['arafel'], chiefs: 2, on: ['host'] }, saldaea: { at: [2400, 6500], turn: -0.16, long: 44, rows: 9, flies: ['saldaea'], chiefs: 4, on: ['host'] },
  foot: { at: [-400, 8100], long: 46, rows: 8, chiefs: 1, horses: false, on: ['host'] },
};
export function* gapBattles(b: Builder): Generator<void, Found> {
  const is = stateOf('tarwins-gap', b.set.now), h = hands(b, 'tarwins-gap'), { put, lane } = h, old = is === 'as-drawn', pyres = is === 'pyres', host = is === 'host' || pyres;
  /** Somewhere on the floor of the pass. */
  const floor = (r: Raise, from: number, to: number): P2 => { const z = r.between(from, to); return [midway(z) + halfway(z) * 0.86 * r.between(-1, 1), z]; };
  // Scree at the foot of both walls, and once the mountains have come down, blocks of it all over the north of the pass
  const stones = raise(3), block = (z: number, in_: number, k: number) => stones.apart(midway(z) + (stones.rng() < 0.5 ? -1 : 1) * halfway(z) * in_, z, stones.between(0, TAU)).put('rubble', STONE[0], 0, -0.6, 0, { size: [16 * k, 5 * k, 14 * k], seen: 0, shade: STONE[1] * stones.between(0.5, 0.9) });
  for (let i = 0; i < 150; i++) block(stones.between(-22_600, 200), stones.between(0.84, 1.06), stones.between(0.6, 2));
  if (!old) for (let i = 0; i < 260; i++) block(stones.between(-22_600, -9500), stones.between(0.1, 1), stones.between(0.8, 3.4));
  put(stones);
  if (old) return { stand: [-h.from[0], 1500 - h.from[1]], clear: [] };
  yield;
  if (is === 'battle' || is === 'won') {
    const r = raise(5), near = () => floor(r, -5600, 400);
    litter(r, lane, 190, near);
    for (const [x, z] of [[-620, 900], [-330, 760], [0, 860], [340, 720], [650, 930]] as const) fly(r.apart(x, z), 'shienar', 0, 0, 0, 12, { staff: 34, turn: 0.4 + r.between(-0.12, 0.12) });
    if (is === 'battle') {
      for (let i = 0; i < 84; i++) { const t = i / 83 - 0.5, z = STOOD - 2500 - 420 * Math.cos(t * 9) + r.between(-130, 130); flame(r, midway(z) + t * 1.8 * halfway(z), z, r.between(1.2, 3)); }
      for (let i = 0; i < 46; i++) { const [x, z] = floor(r, -3600, 700); lay(r.apart(x, z, r.between(0, TAU)), i % 3 ? 'beast-horse' : 'beast-horse-grazing', r.pick(HORSES), 0, 0, 0, { seen: 0 }); }
    }
    birds(r, 130, is === 'battle' ? 0.6 : 0.2, near);
    put(r);
    yield;
  }
  yield* pitch(b, GAP_CAMPS, pyres ? 'host' : is, h.from);
  if (is === 'held' || host || is === 'left') {
    const r = raise(7), front = () => floor(r, -4200, 900);
    litter(r, lane, 200, front);
    birds(r, 200, 0.35, front);
    if (is !== 'held') for (const [x, z, long] of HEAPS) { for (let i = 0; i < 7; i++) { const u = x + midway(z) + long * r.between(-0.8, 0.8), v = z + r.between(-60, 60); lay(r.apart(u, v, r.between(0, TAU)), 'earth-clods', CHAR, 0, 0.3, 0, { seen: 0, shade: r.between(1, 2.2) }); if (pyres && i % 2) flame(r, u, v, r.between(0.9, 1.8)); } }
    put(r);
    yield;
  }
  if (host) { // bonfires at the edge of the camp and behind the line, and wood for them, brought through gateways from the south
    const r = raise(9);
    for (let i = 0; i < 26; i++) { const t = i / 25 - 0.5, line = i % 2, x = t * (line ? 5200 : 7200), z = line ? 1700 + 240 * Math.cos(t * 7) : 5500 - 900 * Math.cos(t * 3) + r.between(-60, 60); lay(r.apart(x, z), 'faggots', OAK, 0, 0, 0, { size: [9, 3, 9], seen: 0 }); flame(r, x, z, 0.9); lane([[x - 6, z], [x + 6, z]], 46, Way.Dirt); }
    for (let i = 0; i < 20; i++) for (let k = 0; k < 9; k++) lay(r.apart(1500 + (i % 10) * 26, 8050 + Math.floor(i / 10) * 40), 'log-seat', OAK, 0, 1.7 * Math.floor(k / 3), (k % 3 - 1) * 2.1, { size: [20, 2, 2.1], seen: 0, shade: r.between(0.85, 1.15) });
    roped(r, lane, [1500, 8300], 5);
    put(r);
  }
  return { stand: [-300 - h.from[0], 3600 - h.from[1]], clear: [] };
}

// ---------- Blood Springs
export const SPRINGS_CAMPS: Camps = {
  malkier: { at: [2500, 5600], turn: 0.3, long: 30, rows: 6, manner: 'loose', flies: ['malkier'], chiefs: 1, on: ['host', 'battle', 'roofless'] }, shienar: { at: [3600, 6500], turn: 0.3, long: 34, rows: 6, flies: ['shienar'], chiefs: 1, on: ['host', 'battle', 'roofless'] },
  arafel: { at: [4900, 6900], turn: 0.2, long: 28, rows: 5, flies: ['arafel', 'kandor'], chiefs: 1, on: ['host', 'battle', 'roofless'] }, saldaea: { at: [6200, 6700], turn: 0.1, long: 32, rows: 6, flies: ['saldaea'], chiefs: 2, on: ['host', 'battle', 'roofless'] },
};
/** Where the commanders stand over their maps. */
const AWNING: P2 = [LOOKOUT.x + 400, LOOKOUT.z + 3200];
const RUST: Paint = [`stone|${Biome.Desert}`, 0.62];
export function* bloodSprings(b: Builder): Generator<void, Found> {
  const is = stateOf('blood-springs', b.set.now), h = hands(b, 'blood-springs'), { put, lane } = h, [east, south] = h.from, wet = (x: number, z: number) => b.set.blocked(x - east, z - south);
  const red = raise(3); // the stones that give it its name show above the water along both banks
  for (let i = 0; i < 150; i++) {
    const z = red.between(-3800, 3800);
    for (let x = -3000, was = wet(x, z); x < 3000; x += 14) {
      const is = wet(x + 14, z), k = red.between(0.5, 1.7);
      if (is !== was) for (let n = 0; n < 2; n++) red.apart(x + (is ? -1 : 1) * red.between(-4, 20) + 7, z + red.between(-24, 24), red.between(0, TAU)).put('rubble', RUST[0], 0, -0.7, 0, { size: [15 * k, 6 * k, 12 * k], seen: 0, shade: RUST[1] * red.between(0.8, 1.15) });
      was = is;
    }
  }
  put(red);
  yield;
  yield* pitch(b, SPRINGS_CAMPS, is, h.from);
  if (is !== 'as-drawn') {
    const r = raise(5), fight = is === 'battle' || is === 'roofless', spot = (): P2 => { for (let i = 0; i < 400; i++) { const p: P2 = [SPRINGS_FIELD.x + r.between(-3900, 3900), SPRINGS_FIELD.z + r.between(-2800, 2800)]; if (r.rng() < springsTorn(...p)) return p; } return [SPRINGS_FIELD.x, SPRINGS_FIELD.z]; };
    litter(r, lane, is === 'host' ? 60 : 190, spot);
    birds(r, 120, 0.4, spot);
    if (fight) for (let i = 0; i < 44; i++) flame(r, ...(i < 5 ? [SPRINGS_FIELD.x + r.between(-50, 50), SPRINGS_FIELD.z + r.between(-30, 30)] as P2 : spot()), r.between(0.8, 2)); // the first few are where the smoke comes from
    if (is !== 'left') {
      const at = r.apart(...AWNING, 0.3), size = [48, 15, 30] as const;
      lay(at, 'hall-roof', TAN, 0, 0, 0, { size, seen: 0, shade: 0.9 }); lay(at, 'hall-poles', ASH, 0, 0, 0, { size, seen: 0 });
      if (is !== 'roofless') for (const [x, z, long] of [[0, -14.6, 47], [-23.6, 0, 29], [23.6, 0, 29]] as const) lay(at, 'box', TAN, x, 0, z, { size: z ? [long, 8, 0.3] : [0.3, 8, long], seen: 0, shade: 0.84 }); // its sides are still up
      for (const s of [-1, 1]) { lay(at, 'box', ASH, s * 10, 2.5, 0, { size: [12, 0.25, 5], seen: 2 }); for (const e of [-1, 1]) lay(at, 'box', OAK, s * 10 + e * 4.6, 0, 0, { size: [0.3, 2.5, 4], seen: 2 }); }
      fly(at, 'malkier', 32, 0, 0, 9, { staff: 30 }); lane([[AWNING[0] - 50, AWNING[1]], [AWNING[0] + 50, AWNING[1]]], 90);
      for (let i = 0; i < 9; i++) fire(r.apart(LOOKOUT.x - 260 + i * 62, LOOKOUT.z + 120 * Math.sin(i * 1.7)), { logs: 1, kettle: false, lit: i % 2 === 0 });
    }
    put(r);
    yield;
  }
  return { stand: [LOOKOUT.x - east, LOOKOUT.z - south], clear: [{ x: -east + 800, z: -south, r: 900 }, { x: LOOKOUT.x - east, z: LOOKOUT.z - south, r: 900 }, { x: AWNING[0] - east, z: AWNING[1] - south, r: 260 }, { x: SPRINGS_FIELD.x - east, z: SPRINGS_FIELD.z - south, r: 3600 }, ...roomFor(SPRINGS_CAMPS, h.from)] };
}

// ---------- The ford into Arafel, and the hills of Kandor
const FIRST = ['camped', 'fought'], FORD = ['ford', 'burning'];
export const KANDOR_CAMPS: Camps = {
  tower: { at: [VALLEY.x - 380, VALLEY.z], long: 42, rows: 9, on: FIRST }, sisters: { at: [VALLEY.x + 380, VALLEY.z - 60], long: 26, rows: 4, chiefs: 9, horses: false, on: FIRST }, stores: { at: [VALLEY.x + 1050, VALLEY.z + 120], long: 15, rows: 6, manner: 'loose', chiefs: 0, on: FIRST },
  'tower-ford': { at: [2100, -500], turn: 0.05, long: 40, rows: 8, on: FORD }, 'stores-ford': { at: [2150, 620], long: 17, rows: 7, manner: 'loose', chiefs: 0, on: FORD },
  sharans: { at: [-10_200, -5600], turn: 0.1, long: 34, rows: 13, manner: 'loose', chiefs: 0, on: FORD },
};
/** The middle of the Seanchan camp by the river, and the gateway behind the first camp: its middle, and how wide and high. */
export const BY_THE_RIVER: P2 = [500, -15_400], GATEWAY = { x: VALLEY.x, z: VALLEY.z + 760, wide: 1700, high: 120 } as const;
/** Where smoke rises from the first camp: layers/sky/fires.ts. */
const SMOKES: readonly P2[] = [[VALLEY.x - 200, VALLEY.z - 100], [VALLEY.x + 250, VALLEY.z + 100]];
export function* fordOfKandor(b: Builder): Generator<void, Found> {
  const is = stateOf('kandor-ford', b.set.now), h = hands(b, 'kandor-ford'), { put, lane, from } = h, [east, south] = from, late = is === 'ford' || is === 'burning' || is === 'left';
  const wet = (x: number) => b.set.blocked(x - east, -south);
  let west = -655, far = -655; // the river's middle, and from there either edge of the water
  while (wet(west) && west > -1600) west -= 10;
  while (wet(far) && far < 600) far += 10;
  lane([[west - 1100, -60], [west - 420, 40], [west + 12, 0]], 110); lane([[1750, -80], [1050, 40], [far - 12, 0]], 110); // both ways down to the water, as wide as twenty riders side by side
  yield* pitch(b, KANDOR_CAMPS, is, from);
  if (is === 'fought' || is === 'gateway' || is === 'taken' || late) {
    const r = raise(5), spot = (): P2 => { for (let i = 0; i < 400; i++) { const last = late && r.rng() < 0.6, p: P2 = last ? [r.between(-5200, 900), r.between(-2700, 3200)] : [r.between(-19_000, -8000), r.between(-3800, 1100)]; if (!b.set.blocked(p[0] - east, p[1] - south) && r.rng() < churned(...p, late)) return p; } return [-13_500, -1400]; };
    litter(r, lane, late ? 300 : 170, spot);
    birds(r, 180, 0.35, spot);
    if (is === 'burning') for (let i = 0; i < 46; i++) { const [x, z] = spot(); if (x > -6000) flame(r, x, z, r.between(0.8, 1.9)); }
    put(r);
    yield;
  }
  if (is === 'gateway' || is === 'taken' || late) { // the first camp, on fire, and then black
    const r = raise(7), at = r.from(VALLEY.x, 0, VALLEY.z);
    yield* burnt(at, 108, 9, is === 'gateway');
    if (is === 'gateway') {
      for (const [x, z] of SMOKES) for (let i = 0; i < 3; i++) flame(r, x + r.between(-20, 20), z + r.between(-12, 12), r.between(0.9, 1.7));
      const { x, z, wide, high } = GATEWAY, n = 30, w = wide / n; // a line of light that has turned on itself: you see its edges, and dull brown country beyond
      for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * w; r.from(u, 0, z).put('box', CANVAS[0], 0, 0, 0, { size: [w, high, 0.6], seen: 0, shade: 0.62 }).put('box', `leaf|${Biome.Steppe}`, 0, 0, 0, { size: [w, 9 + 7 * r.rng(), 2], seen: 0, shade: 0.55 }).put('box', 'glow', 0, high, 0, { size: [w, 5, 3], seen: 0 }); }
      for (let i = 0; i < 26; i++) r.from(x + (r.rng() - 0.5) * (wide - 40), 0, z - 6).tree(0, 0, r.between(48, high - 16), { kind: 'willow', shade: 1.5 });
      for (const p of r.parts) if (p.mat === 'tree') p.mat = BROWN[0]; // drooping trees, and as brown as everything else (AMoL 20)
      for (const s of [-1, 1]) r.from(x + (s * wide) / 2, 0, z).put('box', 'glow', 0, -30, 0, { size: [5, high + 35, 3], seen: 0 });
    }
    put(r);
    yield;
  }
  if (FORD.includes(is)) {
    const r = raise(9);
    roped(r, lane, [2700, 300], 6);
    if (is === 'burning') for (const [x, z] of [[1950, -300], [2260, -640], [2040, 560], [1880, -760]] as const) for (let i = 0; i < 4; i++) flame(r, x + r.between(-24, 24), z + r.between(-18, 18), r.between(0.9, 1.8));
    put(r);
    yield;
    if (is === 'burning') yield* seanchanAt(b, BY_THE_RIVER, from, false);
  }
  return { stand: [far + 150 - east, 70 - south], clear: [{ x: -east, z: -south, r: 700 }, { x: -2000 - east, z: -300 - south, r: 2600 }, { x: -13_500 - east, z: -1400 - south, r: 4200 }, { x: VALLEY.x - east, z: VALLEY.z - south, r: 1100 }, { x: BY_THE_RIVER[0] - east, z: BY_THE_RIVER[1] - south, r: 700 }, ...roomFor(KANDOR_CAMPS, from)] };
}

