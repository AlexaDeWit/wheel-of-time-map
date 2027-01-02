// The Shaido round Malden, and the water that comes down to the town from the hills. Feet from the middle of the town, x east and z south,
// as in core/reshape/malden.ts, which shapes the valley.
//
// From Crossroads of Twilight 8 and 9, Knife of Dreams 5, 26 and 28 to 30, and The Gathering Storm 9: tents for well over a mile on every
// side of the walls, low ones of the Aiel's own and looted ones of all colors, with crooked lanes of mud; the captives in small peaked
// tents close to the walls, a quarter of a mile from Sevanna's tall red one; wagons full of loot, on runners while the snow lies. After
// the battle it is mud and litter, and fifty wagons are made ready under the wall. Which way the red tent lies is ours, and so is every lane.
import { CAMP, CLEARING, MILLS, pipeZ, ROOF, valleyFt, WALL } from '../../core/reshape/malden';
import { noise } from '../../core/noise';
import { Way } from '../../core/ways';
import kit from '../../kits/camp-shaido';
import { SPAN } from '../../kits/camp-shaido/parts';
import { cluster, length, loot, MILL_AT, redTent, windmill } from '../../kits/camp-shaido/scenes';
import { AIEL, BRIGHT } from '../../kits/camp-perrin/scenes';
import { campfire, SAILS, wagon } from '../../kits/camp-sisters/scenes';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { horseLine, lay, washing } from '../../kits/travelers/build';
import { DUN, TAN, WHITE, settle } from '../../kits/travelers/stuffs';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { off, type Builder, type Street } from './plan';

const TAU = Math.PI * 2, raise = (seed: number) => Raise.from(kit.id, kit.parts, common, seed);
/** Where the town's gates are: see the test. */
export const GATES: readonly P2[] = [[101, -1183], [1254, -648], [360, 1211], [-899, 883]];
/** The red tent, just off the way out of the south-western gate. */
export const RED_TENT: P2 = [-2330, 900];
/** How far out the camp goes at a heading. */
export const edgeAt = (a: number) => CAMP.to * (1 + 0.1 * noise(2.2 * Math.cos(a), 2.2 * Math.sin(a), 110) + 0.03 * noise(9 * Math.cos(a), 9 * Math.sin(a), 111));
const at = (a: number, r: number): P2 => [r * Math.cos(a), r * Math.sin(a)];

/** The ways through the tents: out of each gate, round the town, and from one to the next. */
export const WAYS: readonly { pts: P2[]; wide: number }[] = (() => {
  const out: { pts: P2[]; wide: number }[] = [];
  const ray = (a: number, from: number, to: number, seed: number, wide: number) => { const n = Math.ceil((to - from) / 210), pts: P2[] = []; for (let i = 0; i <= n; i++) { const r = from + ((to - from) * i) / n, k = Math.min(1, i / 3); pts.push(at(a + (k * (170 * noise(r / 900, seed, 112) + 60 * noise(r / 320, seed, 113))) / r, r)); } out.push({ pts, wide }); };
  GATES.forEach(([x, z], i) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); ray(a, r + 10, edgeAt(a) + 900, i, 30); });
  for (let i = 0; i < 9; i++) { const a = 0.35 + (i * TAU) / 9 + 0.14 * Math.sin(i * 2.3); if (GATES.some(([x, z]) => Math.abs(((a - Math.atan2(z, x) + 5 * Math.PI) % TAU) - Math.PI) < 0.2)) continue; ray(a, 2250 + 250 * (i % 3), edgeAt(a) - 60, i + 20, 18); }
  for (const [k, r] of [1560, 2400, 3500, 4750].entries()) { const n = Math.round((TAU * r) / 230); out.push({ pts: Array.from({ length: n + 1 }, (_, i) => { const a = ((i % n) / n) * TAU; return at(a, r + (k ? 150 : 40) * noise(3 * Math.cos(a) + k * 7, 3 * Math.sin(a), 114) + (k ? 45 : 0) * noise(11 * Math.cos(a) + k, 11 * Math.sin(a), 115)); }), wide: k ? 20 : 26 }); }
  return out;
})();
/** Feet to the edge of the nearest way, from a table, as every tent asks. */
const CELL = 400, near = (() => { const t = new Map<string, [P2, P2, number][]>(); for (const { pts, wide } of WAYS) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; for (let x = Math.floor((Math.min(a[0], b[0]) - 150) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + 150) / CELL); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - 150) / CELL); z <= Math.floor((Math.max(a[1], b[1]) + 150) / CELL); z++) { const k = `${x}/${z}`, l = t.get(k); if (l) l.push([a, b, wide / 2]); else t.set(k, [[a, b, wide / 2]]); } } return t; })();
export const fromWay = (x: number, z: number) => Math.min(150, ...(near.get(`${Math.floor(x / CELL)}/${Math.floor(z / CELL)}`) ?? []).map(([a, b, half]) => off(x, z, a, b) - half));
/** Feet to the line of the aqueduct. */
const fromPipe = (x: number, z: number) => (x < WALL[0] ? 999 : Math.abs(z - pipeZ(x)) * 0.87);

/** The fifty wagons made ready to leave, in two lines under the south-western wall (TGS 9). */
const TRAIN = { at: [-1290, 760] as P2, turn: 0.86 };

export function* maldenCamp(b: Builder): Generator<void, Found> {
  const is = stateOf('malden-camp', b.set.now), put = (r: Raise) => { settle(r.parts); b.build(r.parts, 0, 0, 0); }, lane = (pts: P2[], wide: number, way = Way.Trodden) => b.lane(pts, wide, way);
  const held = is === 'as-drawn' || is === 'mud', fought = is === 'battle';
  // Feet have worn all of it bare, in rings one against another.
  for (let r = CAMP.from + 330; r < CAMP.to - 250; r += 640) { const n = Math.round(r / 110); lane(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return at(a, (r * edgeAt(a)) / CAMP.to); }), 740); yield; }
  for (const { pts, wide } of WAYS) lane(pts, held || fought ? wide : wide * 0.7, Way.Dirt);
  yield;
  const STEP = 110, n = Math.ceil((CAMP.to * 1.15) / STEP); let r = raise(7), count = 0;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = (i + (j & 1) / 2 + r.between(-0.14, 0.14)) * STEP, z = (j + r.between(-0.14, 0.14)) * STEP * 0.93, d = Math.hypot(x, z), a = Math.atan2(z, x), chance = r.rng(), what = r.rng(), edge = edgeAt(a);
    if (d < CAMP.from + 48 || d > edge || d > edge - 500 && chance < 0.45) continue;
    if (fromWay(x, z) < 50 || fromPipe(x, z) < 62 || Math.hypot(x - RED_TENT[0], z - RED_TENT[1]) < 118) continue;
    if (noise(x / 620, z / 620, 116) > 0.5) { // open ground between one sept and the next, where the animals are
      if (held && what < 0.16) horseLine(r.apart(x, z, what * 30), 84, 6.5, [1], 0.8); else if (held && what < 0.34) loot2(r.apart(x, z, what * 20), is === 'as-drawn'); else if (!held && what < 0.3) lay(r.apart(x, z, what * 20), 'litter', DUN, 0, 0, 0, { seen: 1.5 });
    } else if (held || fought) {
      const own = d < 2150 ? 0.02 : 0.34 + 0.45 * (0.5 + 0.5 * noise(x / 1500, z / 1500, 117));
      if (fought && what < 0.24 + 0.3 * (0.5 + 0.5 * noise(x / 1100, z / 1100, 118))) lay(r.apart(x, z, what * 40), 'tents-fallen', r.pick([...SAILS, ...AIEL, ...BRIGHT]), 0, 0, 0, { seen: 0, shade: r.between(0.45, 0.95) });
      else if (d < 2150) lay(r.apart(x, z, what * 30), 'peaked-seven', r.pick(SAILS), 0, 0, 0, { seen: 0, shade: r.between(0.85, 1.05) });
      else cluster(r.apart(x, z), own);
      if (held) { if (chance < 0.3) campfire(r.apart(x + 50, z + 34)); else if (chance > 0.95) washing(r.apart(x - 48, z + 42, what * 6), WHITE, TAN); else if (chance > 0.9) loot2(r.apart(x + 52, z - 40, what * 6), is === 'as-drawn'); }
    } else { // the tents that were worth it have gone with Perrin
      const k = is === 'left' ? 1 : 0.5;
      if (what < 0.16 * k) lay(r.apart(x, z, what * 90), 'tents-fallen', r.pick([...SAILS, ...AIEL]), 0, 0, 0, { seen: 0, shade: r.between(0.5, 0.85) }); else if (what < 0.5 * k) lay(r.apart(x, z, what * 30), 'litter', r.pick([DUN, TAN, ...SAILS]), 0, 0, 0, { seen: 1.5, shade: r.between(0.5, 1) }); else if (is === 'left' && what > 0.985) lay(r.apart(x, z, chance * 6), 'low-six', r.pick(AIEL), 0, 0, 0, { seen: 0 });
    }
    if (++count % 160 === 0) { put(r); yield; r = raise(7 + count); }
  }
  put(r); yield;
  const s = raise(3), [rx, rz] = RED_TENT;
  if (held) { redTent(s.apart(rx, rz, Math.PI)); for (const [x, z] of [[-70, -40], [-84, 34], [80, -30], [70, 52]] as const) lay(s.apart(rx + x, rz + z, x), 'tent-low', s.pick(AIEL), 0, 0, 0, { seen: 0 }); campfire(s.apart(rx + 34, rz - 70)); }
  if (is === 'left') { lane([[TRAIN.at[0] - 420, TRAIN.at[1] - 490], [TRAIN.at[0] + 200, TRAIN.at[1] + 230]], 90, Way.Dirt); const line = s.from(...([TRAIN.at[0], 0, TRAIN.at[1]] as const), TRAIN.turn); for (let i = 0; i < 50; i++) wagon(line.apart((Math.floor(i / 2) - 15) * 31, (i % 2) * 24 - 12, s.between(-0.04, 0.04)), { covered: s.rng() < 0.6 }); }
  put(s);
  const streets: Street[] = WAYS.map(({ pts, wide }) => ({ pts, width: wide, canal: false, way: Way.Dirt }));
  return { stand: [rx + 12, rz - 96], streets, clear: [{ x: 0, z: 0, r: CAMP.to + 1500 }] };
}
/** Loot on a wagon or a cart. While there is snow its wheels are off and it stands on runners (CoT 9). */
function loot2(b: Raise, snow: boolean) { if (snow) wagon(b, { snow, covered: b.rng() < 0.35 }); else loot(b); }

/** Feet over the middle of the town to the roof of the aqueduct. */
export function roofAt(x: number): number { for (let i = 1; i < ROOF.length; i++) { const [[bx], high] = ROOF[i - 1], [[ax], low] = ROOF[i]; if (x >= ax && x <= bx) return low + ((high - low) * (x - ax)) / (bx - ax); } return x < WALL[0] ? ROOF[ROOF.length - 1][1] : ROOF[0][1]; }
/** The middle of the aqueduct, which the map measures its place from. */
export const WATER: P2 = [14_300, -4300];
/** The mills over the nearer ridge, either side of the water. */
const NEARER: readonly P2[] = [[-8, -72], [14, 74], [-30, -230]];
/** The aqueduct from the lake to the town's wall, and the mills over two ridges. It was there before the story, and nobody harmed it. */
export function* maldenWater(b: Builder): Generator<void, Found> {
  const [east, south] = [-WATER[0], -WATER[1]], clear: NonNullable<Found['clear']> = [], WIND = 1.15;
  let r = raise(31); const put = () => { b.build(r.parts, east, south, 0); r = raise(32); };
  for (let i = ROOF.length - 1; i > 0; i--) {
    const [[ax, az]] = ROOF[i], [[bx, bz]] = ROOF[i - 1], far = Math.hypot(bx - ax, bz - az), n = Math.round(far / SPAN), turn = Math.atan2(bz - az, bx - ax);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; length(r.apart(x, z, turn), Math.max(2.8, roofAt(x) - valleyFt(x, z)), far / n + 0.06);
      if (k % 7 === 3) clear.push({ x: x + east, z: z + south, r: 190, grassy: true });
    }
    put(); yield;
  }
  for (const [x, z] of MILL_AT) windmill(r.apart(CLEARING[0] + x, CLEARING[1] + z, WIND)); for (const [x, z] of NEARER) windmill(r.apart(MILLS[0] + x, MILLS[1] + z, WIND));
  put();
  clear.push({ x: CLEARING[0] + east, z: CLEARING[1] + south, r: 540, grassy: true }, { x: MILLS[0] + east, z: MILLS[1] + south, r: 420, grassy: true });
  const path: P2[] = [[CLEARING[0] + east - 150, CLEARING[1] + south + 20], [CLEARING[0] + east + 150, CLEARING[1] + south - 24]]; b.lane(path, 7, Way.Trodden);
  return { stand: [CLEARING[0] + east - 190, CLEARING[1] + south + 150], clear };
}
/** The last of it, from the wall to the cistern over the roofs of the town. */
export const CISTERN: P2 = [-35, -594];
export const INSIDE: readonly P2[] = (() => { const n = Math.round(Math.hypot(WALL[0] - CISTERN[0], WALL[1] - CISTERN[1]) / SPAN); return Array.from({ length: n }, (_, i): P2 => { const t = (i + 0.5) / n; return [CISTERN[0] + (WALL[0] - CISTERN[0]) * t, CISTERN[1] + (WALL[1] - CISTERN[1]) * t]; }); })();
export const INSIDE_TURN = Math.atan2(WALL[1] - CISTERN[1], WALL[0] - CISTERN[0]);
export function overRoofs(b: Builder) {
  const r = raise(33), long = Math.hypot(WALL[0] - CISTERN[0], WALL[1] - CISTERN[1]) / INSIDE.length;
  for (const [x, z] of INSIDE) { b.ground.take(x, z, long, 26, INSIDE_TURN); length(r.apart(x, z, INSIDE_TURN), 54, long + 0.06); }
  b.build(r.parts, 0, 0, 0);
}
