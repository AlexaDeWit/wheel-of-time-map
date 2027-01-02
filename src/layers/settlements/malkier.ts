// The city of Malkier as the Blight has left it: seven broken towers among the small lakes. Feet from its middle, x east and z south.
//
// The novels give very little. At dusk the stumps of the seven look like jagged hills, with lakes round them like beads on many
// strings (EotW 48 and 49). When the towers stood, lakes ran through the city, and it had a thousand gardens (TGH 23). So all
// of the plan is ours: where each tower stands, how much is left of it, and the lines of walls where there were houses. The Crowning
// Stone is told of (EotW 47), but not where it lay. We have it on an island, in the largest lake.
// The lakes are the map's own: CITY_LAKES in tools/solve/design.py. Move a tower and a lake together.
import kit from '../../kits/malkieri';
import { heap, sickly } from '../../kits/malkieri/build';
import { ILL, STAINED, STONE } from '../../kits/malkieri/stuffs';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import { paving, Way } from '../../core/ways';
import { wrecked } from './lone';
import type { Builder, P2 } from './plan';

/** Where a tower stands, how wide its hill of rubble is, how high its last walls reach above it, with how many whole storeys, and which way the rest of it fell. */
interface Wreck { at: P2; hill: number; top: number; storeys: number; fell: number }
/** Streets that nobody has mended for fifty years. Of what stones they are is a guess. */
const OLD = paving({ light: 0.3, kind: 'fist', wear: 1 });
export const TOWERS: readonly Wreck[] = [
  { at: [-3400, -700], hill: 620, top: 196, storeys: 1, fell: 2.5 }, { at: [-2250, -2550], hill: 640, top: 170, storeys: 2, fell: 4.1 }, { at: [300, -3700], hill: 560, top: 150, storeys: 1, fell: 1.2 },
  { at: [2700, -2650], hill: 680, top: 188, storeys: 3, fell: 5.6 }, { at: [4050, -250], hill: 600, top: 205, storeys: 0, fell: 0.4 }, { at: [1650, 2450], hill: 600, top: 160, storeys: 2, fell: 1.9 }, { at: [-1500, 1750], hill: 610, top: 180, storeys: 0, fell: 3.3 },
];
/** The island of the Crowning Stone. */
export const ISLAND: P2 = [430, -890];
const R = 5200, Q = Math.PI / 2, HIGH = 92, WIDEST = 156;

function wreck({ hill, top, storeys, fell }: Wreck, seed: number): Placed[] {
  const r = Raise.from(kit.id, kit.parts, common, seed), dark = () => STAINED * r.between(0.9, 1.1);
  // Five hundred feet of tower came down here, so what is left of it stands in a hill of its own stone.
  r.put('terrace-scree', STONE, 0, -3, 0, { size: [hill, HIGH * 0.95 + 3, hill * 0.94], turn: fell, seen: 0, shade: STAINED * 0.92 });
  let y = 26;
  for (let i = 0; i < storeys; i++) { const w = WIDEST - 8 * i; r.put('tower-tier', STONE, 0, y, 0, { size: [w, 74 - 4 * i, w], seen: 0, shade: STAINED }); y += 74 - 4 * i; }
  r.put('terrace-stump', STONE, 0, y - (storeys ? 1 : 0), 0, { size: [WIDEST + 2 - 8 * storeys, top, WIDEST + 2 - 8 * storeys], turn: fell + 1, seen: 0, shade: STAINED });
  // The way it fell: blocks as big as houses in a long line, and one of its walks, which came down whole and lies half sunk.
  const line = r.from(0, 0, 0, fell);
  for (let i = 0; i < 17; i++) {
    const out = hill * 0.22 + i * 28, k = r.between(1, 2.4) * (1 - i * 0.025), z = r.between(-46, 46);
    line.from(out, Math.max(-3, HIGH * (1 - out / (hill * 0.46)) - 4), z, r.rng() * 6).put('terrace-fallen', STONE, 0, 0, 0, { size: [40 * k, 24 * k, 14 * k], seen: 0, shade: dark() });
  }
  line.put('tower-crown', STONE, hill * 0.5 + 80, -14, r.between(-30, 30), { size: [136, 25, 136], turn: 0.4, seen: 0, shade: STAINED });
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283 + r.rng() * 0.3, out = hill * r.between(0.26, 0.54), k = r.between(0.7, 1.5); r.from(out * Math.cos(a), Math.max(-2, HIGH * (1 - out / (hill * 0.46)) - 3), out * Math.sin(a), r.rng() * 6).put('terrace-fallen', STONE, 0, 0, 0, { size: [40 * k, 24 * k, 14 * k], seen: 0, shade: dark() }); }
  sickly(r, 44, hill * 0.44, hill * 0.62);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + fell; r.from(79 * Math.sin(a), 70, 79 * Math.cos(a), -a).put('creeper', ILL, 0, 0, 0, { size: [12.6, 17, undefined], seen: 0 }); }
  return r.parts;
}

/** From the straight lines of a plan to the ground. Nothing in an old city runs quite true. */
const WIDE = 330, DEEP = 236;
const lay = (u: number, v: number): P2 => { const x = u * WIDE, z = v * DEEP; return [x + 190 * Math.sin(z / 1250 + 1.2), z + 160 * Math.sin(x / 1400 + 0.4)]; };

export function* sevenTowers(b: Builder): Generator<void, { stand: P2; clear: { x: number; z: number; r: number }[] }> {
  const wet = (x: number, z: number) => b.set.blocked(x, z), seed = () => Math.floor(b.rng() * 1e9), clear: { x: number; z: number; r: number }[] = [];
  for (const t of TOWERS) { const [x, z] = t.at; b.build(wreck(t, seed()), x, z, 0); clear.push({ x, z, r: t.hill * 0.52 }); yield; }

  // The island: a round platform of stone that stands in the lake, with what is left of the ring of arches on it. Of the two
  // causeways only the piers stand, and here and there a length of the way between them.
  const [ix, iz] = ISLAND, UP = 5, base = Raise.from(kit.id, kit.parts, common, seed());
  base.put('terrace-round', STONE, 0, -6, 0, { size: [148, UP + 6, 148], seen: 0, shade: STAINED * 1.15 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; heap(base, 76 * Math.cos(a), 76 * Math.sin(a), 22, 7, 17, a); }
  b.build(base.parts, ix, iz, 0);
  // What its model has of water and of the way over it, the map has already.
  b.build(wrecked('crowning-stone', 'fallen', seed()).filter((p) => !/lake/.test(p.shape) && Math.hypot(p.x, p.z) < 66).map((p) => ({ ...p, up: p.up + UP })), ix, iz, 0);
  for (const way of [-1, 1]) {
    const r = Raise.from(kit.id, kit.parts, common, seed());
    const piers: { z: number; high: number }[] = [];
    for (let z = 92; z < 1500 && wet(ix, iz + way * z); z += 34) piers.push({ z, high: r.rng() < 0.22 ? r.between(1, 3) : 7 });
    piers.forEach(({ z, high }, i) => {
      r.put('block', STONE, 0, 0, way * z, { size: [13, high, 9], seen: 0, shade: STAINED * r.between(1, 1.2) });
      // A length of the way lasts only where both of its piers have.
      if (high === 7 && piers[i + 1]?.high === 7 && r.rng() < 0.6) r.put('block', STONE, 0, high, way * (z + 17), { size: [17, 2, 42], seen: 0, shade: STAINED * 1.15 });
    });
    b.build(r.parts, ix, iz, 0);
  }
  yield;

  // Old streets, where the paving still shows through the sick ground, and along them the walls of houses, most of them no
  // higher than a man. They thin out towards the edge, where nobody can say any more where the city ended.
  const far = (x: number, z: number) => Math.hypot(x, z) / (R * (1 + 0.07 * Math.sin(2 * Math.atan2(z, x) + 1) + 0.05 * Math.sin(5 * Math.atan2(z, x))));
  const open = (x: number, z: number, room: number) => far(x, z) < 1 && TOWERS.every((t) => Math.hypot(x - t.at[0], z - t.at[1]) > t.hill * 0.5 + room) && [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]].every(([dx, dz]) => !wet(x + dx, z + dz));
  const U = Math.ceil(R / WIDE) + 1, V = Math.ceil(R / DEEP) + 1;
  const street = (at: (t: number) => P2, n: number, width: number) => {
    let run: P2[] = [];
    const end = () => { if (run.length > 2) b.lanes.push({ pts: run, width, way: Way.Paved, stone: OLD }); run = []; };
    for (let t = -n; t <= n; t += 0.25) { const p = at(t); if (open(p[0], p[1], 20) && Math.sin(t * 1.3 + at(0)[0]) + Math.sin(t * 2.9 + at(0)[1]) > 0.1 + 0.9 * far(...p)) run.push(p); else end(); }
    end();
  };
  for (let i = -U; i <= U; i++) { street((v) => lay(i + 0.5, v), V, i % 3 ? 11 : 20); yield; }
  for (let j = -V; j <= V; j++) { street((u) => lay(u, j + 0.5), U, j % 4 ? 11 : 20); yield; }
  for (let i = -U; i <= U; i++) for (let j = -V; j <= V; j++) {
    yield;
    const [ax, az] = lay(i - 0.3, j), [bx, bz] = lay(i + 0.3, j), turn = Math.atan2(bz - az, bx - ax), c = Math.cos(turn), s = Math.sin(turn), [x0, z0] = lay(i, j);
    if (b.rng() < 0.14) continue; // one of the gardens: nothing stands there but what the Blight has sown
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
      const u = (k - 2.5) * 48 + b.between(-9, 9), v = side * (DEEP / 2 - 46 + b.between(-14, 12)), x = x0 + u * c - v * s, z = z0 + u * s + v * c, gone = far(x, z);
      if (!open(x, z, 26) || b.rng() < 0.18 + 0.62 * gone ** 2) continue;
      const r = Raise.from(kit.id, kit.parts, common, seed()), low = b.rng() < 0.5 + 0.3 * gone, w = r.between(30, 44), h = (low ? 7 : 14) * r.between(0.75, 1.5), d = r.between(24, 33);
      const about = r.rng() < 0.5;
      r.put(low ? 'terrace-husk-low' : 'terrace-husk', STONE, 0, 0, 0, { size: [w, h, d], turn: about ? Math.PI : 0, seen: 0, shade: STAINED * r.between(0.62, 0.94) });
      if (r.rng() < 0.3) r.tree(r.between(-8, 8), r.between(-5, 5), r.between(16, 34), { kind: 'blighted' });
      if (!low && !about && r.rng() < 0.6) r.from(-w * 0.22, 0, d / 2 + 0.3, 0).put('creeper', ILL, 0, 0, 0, { size: [12.6, Math.min(17, h * 0.75), undefined], seen: 0 }); // where its front is highest
      if (r.rng() < 0.4) heap(r, r.between(-14, 14), d / 2 + 4, 14, 3, 10, r.rng());
      b.build(r.parts, x, z, turn + (side > 0 ? 0 : 2 * Q) + b.between(-0.06, 0.06));
    }
  }
  return { stand: [-900, -60], clear };
}
