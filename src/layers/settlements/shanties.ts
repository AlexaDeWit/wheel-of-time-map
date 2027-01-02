// The villages of huts round Samara while the Prophet is there: in every direction, whatever wood could be had, and full of his
// followers (TFoH 33 and 37). How many villages there are, how large, and how the huts stand in them is a guess: in rough rings
// round a place to cook and to listen, as camps of people who have lost their homes tend to grow.
import { houseOf, type Dress } from './dress';
import { homeOf, type Builder } from './plan';
import { hashText, seeded } from './random';

const HUTS: Dress = { kit: 'ghealdanin', quarter: 'outer' }, TAU = Math.PI * 2;
/** `edge` and `gates` are the town wall's. */
export function* shanties(town: Builder, R: number, edge: (a: number) => number, gates: readonly number[], wet: (x: number, z: number, w: number, turn: number) => boolean): Generator<void, void> {
  // Dice of its own, so that the town inside the wall stays as it was.
  const rng = seeded(hashText('samara shanties')), b = Object.assign(town.on(town.set), { rng, burning: 0 }), hut = houseOf(HUTS, 'samara-hut'), made: [x: number, z: number, r: number][] = [];
  const onRoad = (x: number, z: number) => gates.some((g) => Math.cos(Math.atan2(z, x) - g) > 0 && Math.abs(z * Math.cos(g) - x * Math.sin(g)) < 42);
  for (let tries = 0; tries < 260 && made.length < 19; tries++) {
    const a = ((made.length + 0.8 * rng()) / 19) * TAU, wide = b.between(130, 215), far = R * edge(a) + 80 + wide + rng() * 190, x = far * Math.cos(a), z = far * Math.sin(a);
    if (wet(x, z, wide, a) || made.some(([u, v, r]) => Math.hypot(u - x, v - z) < (r + wide) * 0.86)) continue;
    made.push([x, z, wide]);
    yield;
    for (let ring = 0; 48 + ring * 40 < wide; ring++) {
      const r = 48 + ring * 40, n = Math.floor((TAU * r) / 34), start = rng() * TAU;
      for (let i = 0; i < n; i++) {
        const at = start + ((i + 0.5 * rng()) / n) * TAU, out = r + b.between(-9, 9), hx = x + out * Math.cos(at), hz = z + out * Math.sin(at), turn = at + Math.PI / 2 + b.between(-0.5, 0.5), w = b.between(14, 20);
        if (rng() < 0.16 + 0.1 * ring || onRoad(hx, hz) || wet(hx, hz, 24, turn) || !b.ground.free(hx, hz, w + 5, 23, turn)) continue;
        b.ground.take(hx, hz, w + 3, 20, turn);
        homeOf(b, HUTS, hut, hx, hz, turn, w, b.between(14, 17), 1, 1);
      }
    }
  }
}
