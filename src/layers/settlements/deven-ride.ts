// Deven Ride, laid out by hand, where the Old Road ends: at the head of its green. Feet from there, x east and z south.
//
// From The Shadow Rising 53: rows of thatched houses round a green, with a pond on it. A spring with a round stone wall feeds the pond,
// and the overflow has worn its cuts deep. At the head of the green is the inn, the Goose and Pipe, thatched as well. The village is no larger than
// Emond's Field, and sees fewer strangers. For a time wagons and carts shut its streets. The inn and the spring are
// the kit's (src/kits/two-rivers/inns.ts). Everything else about the plan is a guess, after the villages of England that have their green in the middle.
import { barricade } from './barricade';
import { cottages, pond, road, scattered, seat, way, workshops } from './cottages';
import { GRASS, REEDS } from './kits';
import { Use, type Builder, type P2 } from './plan';

const TAU = Math.PI * 2, DRESS = { kit: 'two-rivers', quarter: 'village' } as const;
/** Half the width and half the length of the green. */
const WIDE = 150, LONG = 250, MID = LONG + 10;
/** A point round the green, `out` feet beyond its edge. It is a little broader at the inn's end. */
const round = (a: number, out = 0): P2 => { const s = Math.sin(a), c = Math.cos(a), k = 1 / (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (1 / 2.6); return [c * k * (WIDE + out) * (1 - 0.16 * s * k), MID + s * k * (LONG + out)]; };
const loop = (out: number, n = 48): P2[] => Array.from({ length: n + 1 }, (_, i) => round((i / n) * TAU, out));

export function* devenRide(b: Builder): Generator<void, P2> {
  const old = road(b, -1.33, 0, 1500).filter(([x, z]) => Math.abs(x) > WIDE + 12 || z < -12);
  const AROUND = loop(10);
  way(b, AROUND, 13);
  way(b, [round(-TAU / 4, 10), ...(old.length ? old : [[30, -20] as P2])], 22);
  const BACK_WEST: P2[] = [round(-2.3, 10), [-330, 30], [-384, 200], [-372, 390], [-280, 560], round(2.2, 10)], BACK_EAST: P2[] = [round(-0.75, 10), [340, 70], [398, 250], [366, 450], [250, 590], round(1.0, 10)];
  way(b, BACK_WEST, 12); way(b, BACK_EAST, 12);
  way(b, [round(1.65, 10), [-20, 640], [14, 780], [-30, 950]], 14); way(b, [[-384, 200], [-520, 170], [-690, 200]], 11); way(b, [[398, 250], [540, 280], [700, 250]], 11);
  yield;
  for (let x = -460; x <= 460; x += 46) for (let z = MID - 470; z <= MID + 470; z += 46) if (Math.hypot(x / 470, (z - MID) / 480) < 1 + 0.06 * Math.sin(x / 70) * Math.sin(z / 60)) b.add('strip', GRASS, Use.Ground, x, z, 0, 47, 1.2, 47, 0, Math.abs(x) < WIDE && Math.abs(z - MID) < LONG ? b.between(1.12, 1.24) : b.between(0.9, 1.04));
  for (let i = 0; i < 40; i++) { const a = b.between(0, TAU), [x, z] = round(a, -6); b.add('strip', REEDS, Use.Ground, x, z, b.between(0, 3), 16, 2, 5, 0, b.between(0.82, 0.96)); }

  // The inn at the head of the green, which is its northern end, where the road comes in. Spring and pond lie before it.
  pond(b, [[-66, 202], [-40, 208], [-12, 204]], 56, 4);
  seat(b, 'goose-and-pipe', -6, 130, 0, 170, 210);
  for (let x = -WIDE; x <= WIDE; x += 14) for (let z = MID - LONG; z <= MID + LONG; z += 14) if (Math.hypot(x / WIDE, (z - MID) / LONG) < 1.1) b.ground.take(x, z, 14, 14, 0);
  yield;
  workshops(b, DRESS, old.filter(([x, z]) => Math.hypot(x, z) > 130), 1, 1); workshops(b, DRESS, BACK_WEST, 1, 1); workshops(b, DRESS, BACK_EAST, -1, 1);
  cottages(b, DRESS, AROUND, [-1], { gap: [9, 30], skip: 0.03, width: 12 });
  cottages(b, DRESS, AROUND, [1], { gap: [9, 30], skip: 0.03, width: 12, not: (x, z) => Math.hypot(x / WIDE, (z - MID) / LONG) < 1.12 });
  yield;
  cottages(b, DRESS, BACK_WEST, [-1, 1], { gap: [22, 62], skip: 0.1 }); cottages(b, DRESS, BACK_EAST, [-1, 1], { gap: [22, 62], skip: 0.1 });
  yield;
  cottages(b, DRESS, old.filter(([x, z]) => Math.hypot(x, z) < 540), [-1, 1], { gap: [26, 78], skip: 0.14, width: 22 });
  for (const lane of [[[-20, 640], [14, 780], [-30, 950]], [[-400, 198], [-520, 170], [-690, 200]], [[412, 252], [540, 280], [700, 250]]] as P2[][]) cottages(b, DRESS, lane, [-1, 1], { gap: [34, 90], skip: 0.18 });
  yield;
  barricade(b, [0, MID + 20], 620, 'deven-ride-ringed');
  scattered(b, 110, () => { const a = b.between(0, TAU), r = 220 + 560 * Math.sqrt(b.rng()); return [r * Math.cos(a), MID + r * Math.sin(a)]; }, [24, 42]);
  for (const [x, z] of [[-64, 350], [70, 410], [30, 456]] as const) b.tree(Use.Mark, x, z, b.between(38, 48), 'oak'); // shade on the green
  return [40, MID + 120]; // on the green, with the pond and the inn ahead
}
