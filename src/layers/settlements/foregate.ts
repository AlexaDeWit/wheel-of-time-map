// The Foregate of Cairhien, outside three walls of the city from one bank of the river round to the other: everything that the
// city isn't. Feet from the middle of the city, x east and z south.
//
// Told: it grew out of the market villages at the gates. Its streets are dirt, lie at every angle and are full of people, and some
// of the houses, all of them wood and much of it new, have seven storeys and more. Puppets half again as tall as a man go
// through it on poles (TGH 25). It burned (TFoH 30), and was a wide belt of ashes with black timbers and a few chimneys (TFoH 41, 46).
// Later, people lived on the ashes in huts of brush and torn tents, close up against the walls (ACoS 4).
// Ours: how deep it is, every street, and where its tall houses, halls and processions are.
import { Way } from '../../core/ways';
import cairhien from '../../kits/cairhien';
import { GRANARY, granary } from '../../kits/cairhien/granary';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import type { State } from '../../story/when';
import { Use, walk, type P2 } from './basics';
import type { Kit, Look, Mat } from './kits';
import { house, type Builder, type Street } from './plan';
import { clear, type Plot } from './plots';
import { quilt } from './quilt';
import { hashText, seeded } from './random';

const TAU = Math.PI * 2;
/** Feet of bare ground along the wall, and the share of its houses where huts stand later on. */
const CLEAR = 46, HUTS = 0.62;
/** Sailcloth gone gray, and brushwood. */
const RAGS: readonly Mat[] = ['sail', 'sail', 'wood'];

/** `half` is how far from the middle the outer faces of the walls are. */
export function* foregate(b: Builder, kit: Kit, look: Look, half: number, is: State, plots: readonly Plot[]): Generator<void, Street[]> {
  const rng = seeded(hashText('foregate')), between = (p: number, q: number) => p + (q - p) * rng(), { blocked } = b.set, p = Array.from({ length: 5 }, () => rng() * TAU), whole = is === 'as-drawn';
  const gates: P2[] = [[1, 0], [0, -1], [0, 1]]; // the river is on the fourth side
  /** How far it reaches from the wall. Farther along the roads, where people came in first. */
  const deep = (x: number, z: number) => {
    const a = Math.atan2(z, x), road = Math.min(...gates.map(([u, v]) => (x * u + z * v > 0 ? Math.abs(x * v - z * u) : Infinity)));
    return 1420 + 300 * Math.sin(3 * a + p[0]) + 210 * Math.sin(8 * a + p[1]) + 130 * Math.sin(19 * a + p[2]) + 70 * Math.sin(43 * a + p[3]) + 900 * Math.exp(-((road / 620) ** 2));
  };
  const out = (x: number, z: number) => Math.hypot(Math.max(0, x - half), Math.max(0, Math.abs(z) - half));
  const bank = (z: number) => { let x = -half * 0.8; while (x > -half * 1.5 && !blocked(x - 60, z)) x -= 60; return x; }, banks = new Map<number, number>();
  const within = (x: number, z: number) => {
    const d = out(x, z);
    if (d < CLEAR || d > deep(x, z) || blocked(x, z)) return false;
    if (x > -half * 0.8) return true;
    const key = Math.round(z / 200);
    if (!banks.has(key)) banks.set(key, bank(key * 200));
    return x > banks.get(key)!; // not on the far side
  };

  // First the ways out from each gate, like the spokes of a wheel, and two that find their way round behind the houses.
  const spokes: Street[] = [], street = (pts: P2[], width: number): Street => ({ pts, width, canal: false, way: Way.Dirt, quarter: 'outer' });
  const ramble = (x: number, z: number, heading: number, width: number) => {
    const pts: P2[] = [[x, z]], bend = [rng() * TAU, rng() * TAU], from = heading;
    for (let n = 0; n < 90; n++) { heading = from + 0.34 * Math.sin(n / 5 + bend[0]) + 0.16 * Math.sin(n / 2.1 + bend[1]); x += 62 * Math.cos(heading); z += 62 * Math.sin(heading); if (!within(x, z)) break; pts.push([x, z]); }
    if (pts.length > 2) spokes.push(street(pts, width));
  };
  for (const [u, v] of gates) for (const [k, off] of [-1.22, -0.82, -0.4, 0, 0.37, 0.79, 1.2].entries()) ramble(u * (half + 210) + v * (k - 3) * 42, v * (half + 210) + u * (k - 3) * 42, Math.atan2(v, u) + off + between(-0.06, 0.06), k === 3 ? 38 : between(22, 30));
  yield;
  const side = half * 2, long = side * 3, bend = (s: number, o: number) => o + 120 * Math.sin(s / 900 + p[4]) + 55 * Math.sin(s / 310 + p[0]);
  /** A point so far along the walls from the river in the north round to the river in the south, and so far out. */
  const round = (s: number, o: number): P2 => s < side ? [-half + s, -half - o] : s < side * 2 ? [half + o, -half + s - side] : [half - (s - side * 2), half + o];
  for (const share of [0.3, 0.68]) for (let s = between(0, 300); s < long;) {
    const pts: P2[] = [], to = s + between(1700, 4200);
    for (; s < to && s < long; s += 90) { const [x, z] = round(s, 0), q = round(s, bend(s, share * deep(x, z))); if (within(...q)) pts.push(q); else break; }
    if (pts.length > 3) spokes.push(street(pts, 24));
    s += 90;
  }
  // Then lanes in between, each few blocks by whoever built there.
  const { streets: lanes } = yield* quilt(b, half * 1.34, within, () => 0, { quarter: 640, space: [190, 236], deep: 90, widths: [15, 11, 10], way: Way.Dirt, rng, sway: 0.3, squares: false });
  const all = yield* clear([...spokes, ...lanes.map((s) => ({ ...s, quarter: 'outer' as const }))], plots);
  for (const s of all) for (const [x, z, turn] of walk(s.pts, () => 20)) b.ground.take(x, z, 20, s.width * 0.9, turn);
  for (const s of all) b.lane(s.pts, s.width + 120, Way.Trodden, false, whole ? 'worn' : 'ash');
  // Between the fire and the huts few have any reason to leave the roads from the gates.
  if (!whole) for (const s of all) { b.lane(s.pts, s.width, Way.Dirt); if (is === 'burnt' && s.width < 38) b.lanes.at(-1)!.lonely = true; }

  // Houses shoulder to shoulder, none of them quite in line.
  const people: Kit = { ...kit, dress: kit.dress && { ...kit.dress, quarter: 'outer', houses: undefined, bodies: undefined, roofs: undefined } }, chance = seeded(hashText('huts')), camp = (q: number, r: number) => q + (r - q) * chance();
  for (const [i, s] of all.entries()) {
    if (i % 12 === 0) yield;
    const main = s.width > 20;
    for (const side of [-1, 1]) {
      let w = 0;
      for (const [x0, z0, turn] of walk(s.pts, () => { w = (rng() < 0.3 ? between(24, 34) : between(56, 104)); return w + (rng() < 0.6 ? between(0, 3) : between(5, 16)); })) {
        const d = main ? between(46, 62) : between(50, 84), off = side * (s.width / 2 + d / 2 + between(0, 7)), x = x0 - off * Math.sin(turn), z = z0 + off * Math.cos(turn), face = (side < 0 ? turn : turn + Math.PI) + between(-0.07, 0.07);
        if (rng() < 0.03 || !within(x, z) || !b.ground.free(x, z, w * 0.95, d * 0.9, face) || [-0.5, 0.5].some((u) => blocked(x + u * w * Math.cos(face), z + u * w * Math.sin(face)))) continue;
        b.ground.take(x, z, w * 0.95, d * 0.9, face);
        const near = 1 - out(x, z) / deep(x, z), tall = Math.round(between(1.1, 2.6) + (main ? 0.7 : 0) + near), hut = is === 'huts' && chance() < HUTS, [parts, homes] = [b.parts.length, b.homes.length];
        house(b, people, look, x, z, face, w, d, tall);
        if (!hut) continue;
        b.parts.length = parts; b.homes.length = homes; // cleared away, and the boards with it
        for (let k = Math.round(w / camp(30, 60)) + 1; k > 0; k--) {
          const u = camp(-0.45, 0.45) * w, v = camp(-0.35, 0.35) * d, tent = chance() < 0.45, size = camp(0.85, 1.2), at: P2 = [x + u * Math.cos(face) - v * Math.sin(face), z + u * Math.sin(face) + v * Math.cos(face)];
          if (!blocked(...at)) b.add((tent ? 'cairhien:rag-tent' : 'cairhien:brush-hut') as never, tent ? RAGS[Math.floor(chance() * 3)] : 'wood', Use.House, ...at, camp(0, TAU), (tent ? 8 : 11) * size, (tent ? 6.4 : 7) * size, (tent ? 11 : 12) * size, 0, camp(0.62, 1));
        }
      }
    }
  }
  if (whole) processions(b, spokes.filter((s) => s.width > 20 && s.pts.length > 9), rng);
  return whole ? all : [];
}

/** What is carried through the streets, each on its poles: kings and queens in crowns, beasts, and a Trolloc. */
const SHOWN = [['puppet-crowned', 'roof|2', 13], ['puppet-lion', 'roof|10', 11], ['puppet', 'wood', 12], ['puppet-crowned', 'wall', 14], ['puppet-goat', 'roof|7', 10]] as const;
function processions(b: Builder, streets: readonly Street[], rng: () => number) {
  for (let i = 0; i < streets.length; i += 3) {
    const { pts } = streets[i], from = 2 + Math.floor(rng() * 3);
    for (const [k, [name, mat, high]] of SHOWN.entries()) {
      const a = pts[from + k], c = pts[from + k + 1];
      if (!c) break;
      const t = 0.3 + 0.4 * rng(), x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, size: [number, number, number] = name === 'puppet-lion' || name === 'puppet-goat' ? [5, high, 9] : [high * 0.47, high, high * 0.27];
      b.build([{ shape: `cairhien:${name}` as never, mat: mat as Mat, use: Use.Mark, x: 0, z: 0, up: 0, turn: 0, w: size[0], h: size[1], d: size[2], shade: 1, order: 0, seen: 9 }], x, z, Math.atan2(a[0] - c[0], c[1] - a[1]));
    }
  }
}

/** The granaries on the far bank, all along it, with a road behind them. */
export function* granaries(b: Builder, half: number, is: State): Generator<void, void> {
  const { blocked } = b.set, bank = (z: number) => { let x = -half * 0.85; while (x > -half * 1.5 && !blocked(x, z)) x -= 20; if (!blocked(x, z)) return null; while (x > -half * 1.6 && blocked(x, z)) x -= 10; return blocked(x, z) ? null : x; };
  const road: P2[] = [];
  for (let n = 0, z = -half * 0.82; z < half * 0.82; z += GRANARY.w + 64, n++) {
    yield;
    if (n % 8 === 7) continue; // a landing
    const ends = [z - 90, z, z + 90].map(bank);
    if (ends.some((x) => x === null)) continue;
    const shore = Math.min(...ends as number[]), x = shore - 44 - GRANARY.d / 2, turn = -Math.PI / 2 + Math.atan2(ends[2]! - ends[0]!, 180) * -1;
    if (!b.ground.free(x, z, GRANARY.d + 30, GRANARY.w + 20, 0)) continue;
    b.ground.take(x, z, GRANARY.d + 30, GRANARY.w + 20, 0);
    const r = Raise.from(cairhien.id, cairhien.parts, common, hashText(`granary ${n}`));
    granary(r, is === 'burnt' ? 'burnt' : is === 'mending' ? 'mending' : 'as-drawn', n);
    b.build(r.parts, x, z, turn);
    road.push([x - GRANARY.d / 2 - 34, z]);
  }
  if (road.length > 2) b.lane(road, 26, Way.Dirt);
}
