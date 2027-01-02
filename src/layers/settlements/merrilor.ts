// The Field of Merrilor. Feet from the middle of the field, where the pavilion is, x east and z south, as in
// core/reshape/merrilor.ts, which shapes the Heights, the Knob and the bogs.
//
// From Towers of Midnight 53, 56 and the epilogue, and A Memory of Light, the prologue, 5 to 9, 36, 37 and 48. The White Tower's army is in the east behind a palisade,
// with the Dragonsworn below the ruins; the Illianers are in the west, and far from them the Tairens, until both stand close together in the south-west. The Aiel are near the middle.
// Rand camps in the west with the Borderlanders, and later in the north, Elayne in the south, and the Murandians come from the north-west. For the last battle the Seanchan
// have their camp and the house of command under the Knob. Afterwards they camp in the south (epilogue). Where a book is silent
// the place is ours, and so is the size of every camp.
import { Way } from '../../core/ways';
import { BOGS, KNOB, fought } from '../../core/reshape/merrilor';
import { place } from '../../kits/beasts/herd';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import ogier from '../../kits/ogier';
import { greatTree } from '../../kits/ogier/build';
import seanchan from '../../kits/seanchan';
import { camp as seanchanCamp } from '../../kits/seanchan/camps';
import { lay } from '../../kits/travelers/build';
import { ASH, CANVAS, OAK, TAN, BLUE, GREEN, RED, SKY, WHITE, YELLOW, settle } from '../../kits/travelers/stuffs';
import war from '../../kits/war';
import { battery, commandPost, gash, palisade, pavilion, sizeOf, stakes, tents, type Camp } from '../../kits/war/merrilor';
import { LOAM } from '../../kits/war/parts';
import { dropped } from '../../kits/war/scenes';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import { standing } from './dress';
import type { Found } from './lone';
import { LONE } from './lone-places';
import type { Builder } from './plan';

const TAU = Math.PI * 2, WEST = Math.PI / 2; // turned so that what looks to +z looks west
const raise = (seed: number) => Raise.from(war.id, war.parts, common, seed);

/** Who camped where, and in which states of 'merrilor-camps'. `turn` is the way their rows run. */
interface Ground extends Camp { at: P2; turn?: number; on: readonly string[] }
const APART = ['gathering', 'arrived', 'crowded'], FIRST = [...APART, 'meeting'], WAR = ['host', 'battle', 'won', 'after'], ALL = [...FIRST, ...WAR];
export const CAMPS_AT: Readonly<Record<string, Ground>> = {
  // Behind the palisade: the army that Bryne leads, and Egwene's tents on a rise in the middle of it.
  'tower-nw': { at: [6350, -10_450], long: 48, rows: 12, on: ALL }, 'tower-ne': { at: [7350, -10_450], long: 48, rows: 12, on: ALL }, 'tower-sw': { at: [6350, -8000], long: 48, rows: 12, on: ALL }, 'tower-se': { at: [7350, -8000], long: 48, rows: 12, on: ALL },
  sisters: { at: [6850, -9250], long: 18, rows: 2, manner: 'rows', dye: WHITE, chiefs: 9, horses: false, on: ALL },
  dragonsworn: { at: [3000, -13_200], long: 17, rows: 9, manner: 'loose', chiefs: 0, on: FIRST }, stakers: { at: [3900, -6500], long: 15, rows: 7, manner: 'loose', chiefs: 0, on: WAR },
  illian: { at: [-9300, 700], turn: 0.3, long: 32, rows: 8, flies: ['illian'], dye: GREEN, stripes: YELLOW, chiefs: 4, on: APART }, 'illian-near': { at: [-3700, 2900], turn: 0.3, long: 32, rows: 8, flies: ['illian'], dye: GREEN, stripes: YELLOW, chiefs: 4, on: ['meeting'] },
  tear: { at: [5200, 800], turn: -0.25, long: 34, rows: 8, flies: ['tear'], dye: RED, stripes: YELLOW, chiefs: 5, on: APART }, 'tear-near': { at: [-2200, 3500], turn: 0.25, long: 34, rows: 8, flies: ['tear'], dye: RED, stripes: YELLOW, chiefs: 5, on: ['meeting', ...WAR] },
  cairhien: { at: [-400, 6500], turn: 0.1, long: 34, rows: 8, flies: ['cairhien'], dye: BLUE, stripes: YELLOW, chiefs: 5, on: ALL },
  andor: { at: [2500, 5300], turn: -0.15, long: 44, rows: 10, flies: ['andor'], dye: RED, stripes: WHITE, chiefs: 4, on: ALL },
  band: { at: [5300, 4700], turn: -0.3, long: 32, rows: 8, chiefs: 2, on: ALL },
  'two-rivers': { at: [-3900, 5300], turn: 0.2, long: 34, rows: 8, flies: ['wolfhead', 'ghealdan', 'mayene'], chiefs: 4, on: ALL }, children: { at: [-6000, 4100], turn: 0.35, long: 28, rows: 7, flies: ['children'], dye: WHITE, chiefs: 2, on: ALL },
  rand: { at: [-6500, -1000], turn: 0.5, long: 24, rows: 5, flies: ['dragon', 'light'], chiefs: 3, on: ['arrived', 'crowded', 'meeting'] }, 'rand-north': { at: [-1900, -4700], turn: 0.5, long: 24, rows: 5, flies: ['dragon', 'light'], chiefs: 3, on: ['few'] },
  borderlands: { at: [-4700, -2500], turn: 0.45, long: 44, rows: 8, flies: ['saldaea', 'shienar', 'arafel', 'kandor'], chiefs: 5, on: ['arrived', 'crowded', 'meeting', ...WAR] },
  murandy: { at: [-2500, -5200], turn: 0.6, long: 26, rows: 5, flies: ['murandy'], dye: SKY, stripes: WHITE, chiefs: 3, on: ['meeting'] },
  aiel: { at: [2200, -1900], long: 26, rows: 16, manner: 'aiel', chiefs: 0, on: ['crowded', 'meeting', ...WAR, 'few'] }, 'aiel-west': { at: [-2000, 1200], long: 24, rows: 16, manner: 'aiel', chiefs: 0, on: ['crowded', 'meeting', ...WAR, 'few'] },
};
/** The middle of the Seanchan's camp, before the battle and after it. */
export const SEANCHAN: readonly [war: P2, after: P2] = [[1150, -7400], [300, 3000]];
/** North and south ends of the palisade, and how far east it is. It has two gaps. */
export const PALISADE = { x: 5380, from: -11_100, to: -7300 } as const, GAPS = [-10_000, -8300] as const;
export const RUINS: P2 = [3930, -15_000], CRYSTAL: P2 = [-15_750, -13_900];
/** The worn way from the field over the ford, and up between the Heights and the bogs. */
const WAY: readonly P2[][] = [[[-1200, -5900], [-4300, -5200], [-7300, -4000], [-9700, -3700]], [[-10_500, -4300], [-12_200, -6300], [-14_600, -8500], [-17_200, -10_900], [-20_300, -12_600]]];
/** Lines that the defenders dug on their side of the Mora: two ends, seen from the field. */
const LINES: readonly (readonly [P2, P2])[] = [[[-9600, -2700], [-7300, -4500]], [[-6700, -5000], [-4500, -6600]], [[-3900, -7200], [-1900, -9000]]];

export function* merrilor(b: Builder): Generator<void, Found> {
  const now = b.set.now, is = stateOf('merrilor-camps', now), [east, south] = LONE['field-of-merrilor'].from!, fight = is === 'battle', over = is === 'won' || is === 'after', battled = fight || over;
  const put = (r: Raise) => b.build(r.parts, -east, -south, 0), lane = (pts: readonly P2[], wide: number, way = Way.Trodden) => b.lane(pts.map(([x, z]): P2 => [x - east, z - south]), wide, way);
  const set = (id: string, [x, z]: P2, turn: number) => b.build(standing(id, now), x - east, z - south, turn);
  for (const pts of WAY) lane(pts, 34);
  bogs(b, east, south);
  set('merrilor-fortress', RUINS, 0); set('egwene-crystal', CRYSTAL, 0.4);
  yield;
  // The middle of the field
  const meets = stateOf('merrilor-pavilion', now), grown = stateOf('merrilor-grove', now) !== 'gone';
  if (meets !== 'gone') { const r = raise(7); pavilion(r, meets === 'open'); settle(r.parts); put(r); lane([[-60, 0], [60, 0]], 84); yield; }
  if (grown) { const r = Raise.from(ogier.id, ogier.parts, common, 13); for (const [x, z, big] of GROVE) { greatTree(r.apart(x, z), 0, 0, big); yield; } put(r); }
  // The camps
  for (const [k, c] of Object.values(CAMPS_AT).entries()) {
    if (!c.on.includes(is)) continue;
    const r = raise(100 + k), at = r.apart(...c.at, c.turn ?? 0), [w, d] = sizeOf(c), s = Math.sin(c.turn ?? 0), q = Math.cos(c.turn ?? 0);
    yield* tents(at, c);
    settle(r.parts);
    for (const p of r.parts) if (p.shape.includes(':beast-horse')) p.seen = 5;
    put(r);
    const on = (u: number, v: number): P2 => [c.at[0] + u * q - v * s, c.at[1] + u * s + v * q];
    // Bare earth under the rows, in bands, so that it ends where the tents do.
    if (c.manner && c.manner !== 'rows') lane([on(0, -d * 0.32), on(0, d * 0.36)], w * 0.5, Way.Trodden);
    else { const bands = Math.ceil(c.rows / 2), deep = (d - 130) / bands, half = w / 2 - deep * 0.5 - 14; for (let i = 0; i < bands; i++) { const v = -d / 2 + 105 + (i + 0.5) * deep, u = half + (i % 2 ? 12 : -12); lane([on(-u, v), on(u, v)], deep + 14, Way.Trodden); } lane([on(-60, -d / 2 + 60), on(60, -d / 2 + 60)], 110, Way.Trodden); }
    lane([on(0, -d / 2), on(0, d / 2 + 60)], 26, Way.Dirt);
    yield;
  }
  if (is !== 'gone') {
    const r = raise(21), at = r.from(PALISADE.x, 0, 0, WEST), ends = [PALISADE.from, ...GAPS.flatMap((z) => [z - 22, z + 22]), PALISADE.to];
    // In Towers of Midnight a wall is there already; before the battle the farmers are still working on it.
    for (let i = 0; i < ends.length; i += 2) { palisade(at, ends[i], ends[i + 1], battled ? 0.34 : 0); yield; }
    if (WAR.includes(is)) { const front = r.from(PALISADE.x - 46, 0, 0, WEST); for (let i = 0; i < ends.length; i += 2) stakes(front, ends[i] + 20, ends[i + 1] - 20, battled ? 0.6 : 1); }
    put(r);
    yield;
  }
  if (is === 'few' || is === 'stores') {
    const r = raise(27), at = r.apart(4700, -9200, WEST);
    for (let i = 0; i < 6; i++) lay(at.apart((i - 2.5) * 58, 0), 'tent-store', i % 2 ? CANVAS : TAN, 0, 0, 0, { seen: 0 });
    for (let i = 0; i < 24; i++) { const k = at.apart((i % 12 - 5.5) * 27 + r.between(-4, 4), i < 12 ? 62 : 96, r.between(-0.1, 0.1)); lay(k, i % 5 ? 'crates' : 'hay', i % 5 ? ASH : TAN, 0, 0, 0, { seen: 0 }); if (i % 3 === 0) { const w = k.from(0, 0, 66); lay(w, 'wagon', OAK, 0, 0, 0, { seen: 0 }); lay(w, 'wagon-tilt', CANVAS, 0, 7, 0, { seen: 0 }); } }
    put(r); lane([[4640, -9380], [4640, -9020]], 170);
    yield;
  }
  if (is === 'host' || battled) yield* seanchanAt(b, is === 'after' ? SEANCHAN[1] : SEANCHAN[0], [east, south], fight || is === 'won');
  if (is === 'host' || battled) {
    const r = raise(33);
    if (is === 'host') { const at = r.apart(KNOB.x - 30, KNOB.z + KNOB.deep - 210); commandPost(at, false); } else if (fight) commandPost(r.apart(KNOB.x - 30, KNOB.z + KNOB.deep - 210), true);
    settle(r.parts);
    for (const [[ax, az], [bx, bz]] of LINES) { const long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax) + Math.PI; stakes(r.from((ax + bx) / 2, 0, (az + bz) / 2, turn), -long / 2, long / 2, battled ? 0.62 : 1); }
    put(r);
    yield;
  }
  if (battled) yield* torn(put, lane, fight);
  if (is === 'after') { graves(put, lane); yield; }
  // Where wild trees keep away, on every day alike
  const clear = [{ x: 0, z: 0, r: 950 }, { x: RUINS[0], z: RUINS[1], r: 190 }, { x: CRYSTAL[0], z: CRYSTAL[1], r: 190 }, { x: KNOB.x, z: KNOB.z, r: 1250 }, ...SEANCHAN.map(([x, z]) => ({ x, z, r: 620 })), ...Object.values(CAMPS_AT).map((c) => ({ x: c.at[0], z: c.at[1], r: Math.hypot(...sizeOf(c)) / 2 + 60 })), ...Array.from({ length: 14 }, (_, i) => ({ x: PALISADE.x - 20, z: PALISADE.from + 100 + i * 280, r: 210 }))].map(({ x, z, r }) => ({ x: x - east, z: z - south, r }));
  return { stand: [-900 - east, -6500 - south], clear };
}

/** A dozen or so, hundreds of feet tall. Where each stands, and how large it is beside a Great Tree. */
export const GROVE: readonly (readonly [x: number, z: number, big: number])[] = [
  [-190, -150, 0.56], [10, -215, 0.62], [205, -140, 0.55], [235, 75, 0.6], [110, 215, 0.53], [-120, 210, 0.58], [-255, 60, 0.6],
  [-390, -250, 0.5], [150, -400, 0.52], [420, -60, 0.57], [330, 300, 0.5], [-30, 420, 0.55], [-400, 290, 0.52],
];

/** Dark water between the hummocks. */
function bogs(b: Builder, east: number, south: number) {
  const r = raise(3);
  for (let i = 0; i < 90; i++) {
    const a = r.between(0, TAU), q = Math.sqrt(r.rng()) * 0.9, x = BOGS.x + BOGS.long * q * Math.cos(a) - east, z = BOGS.z + BOGS.deep * q * Math.sin(a) - south, lie = r.between(-0.5, 0.5), half = r.between(0, 46);
    if (b.set.blocked(x, z)) continue;
    b.lane([[x - half * Math.cos(lie), z - half * Math.sin(lie)], [x + half * Math.cos(lie), z + half * Math.sin(lie)]], r.between(12, 58), Way.Water);
  }
}

function* seanchanAt(b: Builder, [x, z]: P2, [east, south]: P2, left: boolean): Generator<void> {
  const r = Raise.from(seanchan.id, seanchan.parts, common, 5);
  seanchanCamp.build(r);
  yield;
  // Its rows keep to the ground each by itself: the field is not as level as a parade ground.
  b.build(r.parts.map((p) => ({ ...p, foot: { x: Math.round(p.x / 90) * 90, z: Math.round(p.z / 90) * 90 }, ...(p.shape.includes(':beast-horse') && { seen: 5 }) })).filter((p) => !(left ? /:yard|:beast/ : /:yard/).test(p.shape)), x - east, z - south, 0);
  b.lane([[x - 115 - east, z - 250 - south], [x - 115 - east, z + 250 - south]], 440, Way.Trodden);
  b.lane([[x + 272 - east, z - 260 - south], [x + 272 - east, z + 280 - south]], 170, Way.Trodden);
  yield;
}

type Put = (r: Raise) => void; type Lane = (pts: readonly P2[], wide: number, way?: Way) => void;
/** What the battle does to the ground, and what it leaves there. */
function* torn(put: Put, lane: Lane, burning: boolean): Generator<void> {
  const r = raise(51);
  for (let i = 0, n = 0; n < 420 && i < 4000; i++) { // bare earth, most of it where the fighting went on longest
    const x = r.between(-18_500, -7600), z = r.between(-18_000, -2600), a = r.between(0, TAU), half = r.between(6, 60);
    if (r.rng() > fought(x, z) * 1.3) continue;
    n++;
    lane([[x - half * Math.cos(a), z - half * Math.sin(a)], [x + half * Math.cos(a), z + half * Math.sin(a)]], r.between(16, 90));
    if (n % 3 === 0) gash(r.from(x, 0, z, a), r.between(40, 130)); else if (n % 3 === 1) lay(r.apart(x, z, a), 'earth-clods', LOAM, 0, 0, 0, { seen: 2 });
    if (n % 2) lay(r.apart(x + r.between(-80, 80), z + r.between(-80, 80), a), 'arrows-shot', ASH, 0, 0, 0, { seen: 1 }); else dropped(r.apart(x + r.between(-80, 80), z + r.between(-80, 80)), 0, 0);
  }
  yield;
  for (let i = 0; i < 90; i++) lay(r.apart(PALISADE.x - r.between(70, 900), r.between(PALISADE.from, PALISADE.to), r.between(0, TAU)), 'arrows-shot', ASH, 0, 0, 0, { seen: 1 });
  // The dragons: on the Heights, looking down the western slope, and by the ford.
  for (const [x, z, turn, many] of [[-13_500, -13_300, Math.PI - 0.1, 9], [-12_500, -11_100, Math.PI - 0.7, 7], [-8300, -2600, Math.PI + 0.6, 10]] as const) { battery(r.from(x, 0, z, turn), many, burning ? 0.35 : 0.8); lane([[x - 12, z - many * 10], [x + 12, z + many * 10]], 70); }
  if (burning) for (let i = 0; i < 46; i++) { // the grass burns on the slope and along the bogs
    const t = i / 46, low = i % 2, x = low ? -17_000 + 1500 * t + r.between(-120, 120) : -15_900 + 2700 * t + r.between(-160, 160), z = low ? -9000 + 4300 * t : -12_800 + 3300 * t, k = r.between(0.8, 1.8);
    r.apart(x, z, r.between(0, TAU)).put('flames', 'glow', 0, -0.6, 0, { size: [15 * k, 8 * k, 6 * k], seen: 0 }); lane([[x - 30, z], [x + 30, z]], 80);
  }
  for (let i = 0; i < 260; i++) { const a = r.between(0, TAU), q = Math.sqrt(r.rng()), flies = i % (burning ? 2 : 7) === 0, at = r.apart(-14_000 + 3800 * q * Math.cos(a), -9500 + 5500 * q * Math.sin(a)); place(at, 'raven', 0, 0, { pose: flies ? r.pick(['fly', 'glide']) : r.rng() < 0.6 ? 'peck' : '', y: flies ? r.between(18, 140) : 0, turn: r.between(0, TAU) }); }
  put(r);
  yield;
}
/** Rows of them, by the camps. Many of the dead are still unburied in the epilogue, so these are few. */
function graves(put: Put, lane: Lane) {
  const r = raise(61);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) for (let j = 0; j < 15; j++) { const x = -3300 + k * 230 + i * 12, z = -3000 - (k % 2) * 60 + j * 8; if (r.rng() < 0.97) lay(r.apart(x, z, r.between(-0.06, 0.06)), 'earth-grave', LOAM, 0, 0, 0, { shade: r.between(0.88, 1.14), seen: 0 }); }
  for (let k = 0; k < 2; k++) lane([[-3234 + k * 230, -3000 - (k % 2) * 60], [-3234 + k * 230, -2885 - (k % 2) * 60]], 160, Way.Dirt);
  put(r);
}
