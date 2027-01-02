// Far Madding, laid out round what Winter's Heart tells of it. Feet from the middle of the island, x east and z south.
//
// Told: a wide straight street runs in from the Caemlyn Gate to a large square with a huge statue, and beyond the square a row
// of trees splits the street (WH 23). The Amhara Market lies about three quarters of a mile from the Tear Gate. From there
// two broad straight streets with trees between them, the Street of Joy, lead to the Counsels' Plaza in the middle of the
// island (WH 22). The third market for strangers, the Nethvin, is where the Counsel's Head stands (WH 26).
// Everything behind the great streets is cramped and crooked, and inside each block runs a warren of bare alleys (WH 22).
// Ours: that there is one market to each gate, so that the Nethvin lies on the way in from the Illian Gate, and how large they are.
import { bridgesOfIsle } from '../../core/isles';
import { Way } from '../../core/ways';
import { Use, walk, type P2 } from './basics';
import { within } from './dress';
import type { Great } from './grown';
import type { Kit, Look } from './kits';
import { house, type Builder, type Street } from './plan';
import { seeded } from './random';

/** How wide the great streets are, the ground between their two halves where the trees grow, and the way through a gate. */
export const WIDE = 92, MIDDLE = 12, ARCH = 40;
/** What sets how far its lanes lie apart, in feet, with blocks longer than in other towns. And how deep a house goes with its half of the alley
 *  behind it: an island has no room for yards. */
export const DEEP = 54, LONG = 4.6, PLOT = 38;
/** Rows of houses at the most. */
export const ROWS = 32_000;
/** A mile on this map is 6,000 feet. Savion Amhara points at a gate three quarters of a mile away. */
const TO_GATE = 4500;
interface Square { /** Its statue, if the book gives it one. */ id?: string; out: number; long: number; wide: number }

/** The market on the way in from each gate, in the order of the gates: how far out its middle lies, how long it is along the street, and how wide. */
const squares = (gateFt: readonly number[]): Square[] => [
  { id: 'einion-avharin-statue', out: gateFt[0] * 0.6, long: 470, wide: 400 },
  { id: 'savion-amhara-statue', out: gateFt[1] - TO_GATE, long: 430, wide: 430 },
  { out: gateFt[2] * 0.52, long: 360, wide: 330 },
];

export interface GreatStreets extends Great { /** The lengths with trees down the middle. */ planted: P2[][]; inMarket(x: number, z: number): boolean }
/** The three streets from the gates to the plaza, which reaches `plaza` feet from the middle. */
export function greatStreets(R: number, edge: (a: number) => number, gates: readonly number[], plaza: number): GreatStreets {
  const lots = squares(gates.map((g) => R * edge(g))).map((s, i) => ({ ...s, c: Math.cos(gates[i]), s: Math.sin(gates[i]), to: R * edge(gates[i]) * 1.02 }));
  const streets: Street[] = [], planted: P2[][] = [], on = ({ c, s }: { c: number; s: number }, r: number): P2 => [c * r, s * r];
  for (const q of lots) {
    const near = q.out - q.long / 2, far = q.out + q.long / 2, trees: P2[] = [on(q, plaza + 30), on(q, near)];
    planted.push(trees);
    const paved = { width: WIDE, canal: false, way: Way.Paved };
    streets.push({ ...paved, pts: trees, open: MIDDLE }, { ...paved, pts: [on(q, far), on(q, q.to - 330)] }, { ...paved, width: ARCH, pts: [on(q, q.to - 330), on(q, q.to)] });
  }
  return {
    streets, planted,
    squares: lots.map((q): Great['squares'][number] => ({ ends: [on(q, q.out - q.long / 2), on(q, q.out + q.long / 2)], wide: q.wide })),
    inMarket: (x, z) => lots.some((q) => Math.abs(x * q.c + z * q.s - q.out) < q.long / 2 + 15 && Math.abs(z * q.c - x * q.s) < q.wide / 2),
  };
}
/** Headings in radians between which the Heights end in their bluff, clockwise from east, and feet from the middle where it begins and is over. */
const BLUFF = { from: -0.3, to: 0.3, near: 8600, far: 8690 };
/** Nobody builds on the bluff. The palaces along its edge are in addresses.ts, and the land is in world/hills.json. */
export function keepBluff(b: Builder): void {
  for (let a = BLUFF.from; a <= BLUFF.to; a += 0.007) b.ground.take(((BLUFF.near + BLUFF.far) / 2) * Math.cos(a), ((BLUFF.near + BLUFF.far) / 2) * Math.sin(a), BLUFF.far - BLUFF.near, 64, a);
}
/** The row of trees. It breaks off every few hundred feet, where carts cross over. */
export function plantRow(b: Builder, { planted }: GreatStreets): void {
  for (const pts of planted) for (const [i, [x, z]] of [...walk(pts, () => 34)].entries()) if (i && i % 15 > 1 && !b.set.blocked(x, z)) b.tree(Use.Field, x, z, 30, 'ash');
}

/** Feet from the road to its first houses, and its lanes: how far beyond the end of the bridge each one is, where it leaves the road, which bends away, and where it ends before the water. */
const NEAR = 62, LANES: readonly [out: number, from: number, far: number][] = [[190, 0, 1080], [430, -35, 930], [680, -165, 560]];
/** The village at the end of the Caemlyn bridge, across the road from the fort: gray stone houses between the road and the water (WH 23).
 *  Its three lanes and how many houses it has are ours. */
export function spitVillage(b: Builder, kit: Kit, look: Look): void {
  const [{ x, z, out, longFt }] = bridgesOfIsle('far-madding'), dice = b.aside(seeded(4441)), c = Math.cos(out), s = Math.sin(out), people: Kit = { ...kit, dress: kit.dress && within(kit.dress, 'village') };
  /** u out along the road from the end of the bridge, v from the road towards the water. */
  const at = (u: number, v: number): P2 => { const r = longFt / 2 + u; return [x + r * c - v * s, z + r * s + v * c]; };
  const bend = (v: number, k: number) => 26 * Math.sin(v / 170 + k * 2.1), lane = (pts: P2[], wide: number) => { const dry = pts.filter((p) => !b.set.blocked(...p)); if (dry.length > 1) { b.lane(dry, wide, Way.Dirt); for (const [px, pz, turn] of walk(dry, () => 24)) b.ground.take(px, pz, 24, wide, turn); } };
  // The bridge lays its own stretch of road, which ends a little short of where the country's road begins.
  lane([at(205, 0), at(270, 0), at(340, 0)], 30);
  const ways = LANES.map(([u, from, long], k) => ({ u, k, from, long }));
  for (const { u, k, from, long } of ways) lane(Array.from({ length: 13 }, (_, i) => { const v = from + (i / 12) * (long - from); return at(u + bend(v, k), v); }), 15);
  lane(Array.from({ length: 9 }, (_, i) => at(190 + (i / 8) * 490 + bend(330, 0), 430 + 22 * Math.sin(i))), 12);
  for (const { u, k, long } of ways) for (const side of [-1, 1]) for (let v = NEAR + dice.between(0, 20); v < long;) {
    const w = dice.between(28, 38) * (dice.rng() < 0.3 ? 2 : 1), d = dice.between(36, 50), mid = v + w / 2, lean = Math.atan2(bend(mid + 20, k) - bend(mid - 20, k), 40), off = 15 / 2 + dice.between(3, 12) + d / 2, [hx, hz] = at(u + bend(mid, k) + side * off, mid);
    // Along the lane is a quarter turn from the way out, and a front looks back at its lane.
    const turn = out + Math.PI / 2 - lean + (side > 0 ? 0 : Math.PI), corners = [-1, 1].flatMap((i) => [-1, 1].map((j): P2 => at(u + bend(mid, k) + side * off + (i * d) / 2, mid + (j * w) / 2)));
    v += w + dice.between(6, 34);
    if (dice.rng() < 0.12 || corners.some((p) => b.set.blocked(...p)) || !b.ground.free(hx, hz, w, d, turn)) continue;
    b.ground.take(hx, hz, w, d, turn);
    house(dice, people, look, hx, hz, turn, w, d, dice.rng() < 0.45 ? 2 : 1);
  }
}
