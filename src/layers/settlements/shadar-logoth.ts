// Shadar Logoth, once Aridhol, as the story opens: a whole city left as it was when its people killed each other, with nobody
// in it for two thousand years. Feet from its middle, x east and z south.
//
// The novels tell of walls with vines and breaches, a gate without its leaves, broad streets, a fountain, a spire or a statue
// at every crossing, palaces with a dome on nearly every one, and of a dozen places where something happens (EotW 19 and 20,
// LoC 21, ACoS 41, WH 35). Those stand here as the kit has them (src/kits/aridhol). How they lie to each other, the plan of
// the streets and all that stands between is made up. So is the city's size, but for one clue: the hole that takes its
// place in Winter's Heart is about three miles across (CoT 19). We have the walls well inside that.
// It is shown by day, so Mashadar is not abroad. What becomes of the place later is in `changes` in research/structures/ruins.json.
import kit from '../../kits/aridhol';
import { crossing, GROUND as ROOM, nameless, paving, rampart, wallTower, type Nameless } from '../../kits/aridhol/nameless';
import { Way } from '../../core/ways';
import type { Placed } from '../../kits/format';
import { standing } from './dress';
import { GROUND } from './kits';
import { settled } from './lone';
import { districtFt, THICK, Use, walk, type Builder, type P2, type Street } from './plan';

const Q = Math.PI / 2, R = 5200;
/** The line of the wall, by direction. */
const edge = (a: number) => 1 + 0.05 * Math.sin(2 * a + 0.7) + 0.035 * Math.sin(3 * a + 2.1) + 0.012 * Math.sin(7 * a);
/** Gates, as directions. The company rides in by the west one and the boys leave by the east one, as we have it. */
const GATES = [Math.PI, 0.35, 1.75, -1.3];
/** Its named places: where, in blocks of the plan, and how far they are turned. */
const NAMED: [id: string, u: number, v: number, turn: number][] = [
  ['shadar-logoth-waygate', 0.5, -0.5, 0], ['shadar-logoth-balconies', 2, -1, Q], ['shadar-logoth-street', -3.5, 1.5, 0], ['shadar-logoth-shelter', -6, -1, 0], ['shadar-logoth-column-hall', -5, 1, Math.PI],
  ['shadar-logoth-round-dome', -2, 4, 0], ['shadar-logoth-benches', 3.5, 4.5, 0], ['shadar-logoth-half-dome', 5, -3, -Q], ['shadar-logoth-palace', -1, -4, 0], ['shadar-logoth-palace', 6, 1, Math.PI],
];
const WIDE = 440, DEEP = 370, STREET = 54, BROAD = 46; // a block, its street, and what every fourth street has more

/** From the plan's own straight grid to the ground. Nothing in the city runs quite true. */
const lay = (u: number, v: number): P2 => { const x = u * WIDE + BROAD * Math.round(u / 4), z = v * DEEP + BROAD * Math.round(v / 4); return [x + 150 * Math.sin(z / 1500 + 0.6), z + 130 * Math.sin(x / 1700 + 1.9)]; };
const turned = (u: number, v: number) => { const [ax, az] = lay(u - 0.3, v), [bx, bz] = lay(u + 0.3, v); return Math.atan2(bz - az, bx - ax); };

export function* shadarLogoth(b: Builder): Generator<void, { streets: Street[]; stand: P2 }> {
  const { parts } = kit, dry = (x: number, z: number) => !b.set.blocked(x, z), rel = (x: number, z: number) => Math.hypot(x, z) / (R * edge(Math.atan2(z, x))), seed = () => Math.floor(b.rng() * 1e9);
  const put = (list: readonly Placed[], x: number, z: number, turn: number) => b.build(list, x, z, turn);
  // Named places first, each on its own ground.
  const held: { x: number; z: number; w: number; d: number; c: number; s: number }[] = [], hold = (x: number, z: number, [w, d]: readonly [number, number], turn: number) => { b.ground.take(x, z, w, d, turn); held.push({ x, z, w, d, c: Math.cos(turn), s: Math.sin(turn) }); };
  const inside = (x: number, z: number, more = 0) => held.some((p) => Math.abs((x - p.x) * p.c + (z - p.z) * p.s) < p.w / 2 + more && Math.abs((z - p.z) * p.c - (x - p.x) * p.s) < p.d / 2 + more);
  const ground = (id: string) => kit.buildings.find((k) => k.id === id)!.ground;
  for (const [id, u, v, turn] of NAMED) {
    const [x, z] = lay(u, v), to = turned(u, v) + turn;
    hold(x, z, ground(id), to);
    put(settled(standing(id)), x, z, to);
    yield;
  }

  // The wall, with a gate in it on four sides. The gate's own piece of wall lies 118 ft out from its middle.
  const gate = ground('shadar-logoth-gate'), half = 172;
  for (const a of GATES) {
    const r = R * edge(a), out = r - 118, x = out * Math.cos(a), z = out * Math.sin(a);
    hold(x, z, [gate[0], 250], a + Q);
    if (dry(x, z)) put(settled(standing('shadar-logoth-gate')), x, z, a + Q);
    yield;
  }
  const line: P2[] = Array.from({ length: 721 }, (_, i) => { const a = (i / 720) * Math.PI * 2; return [R * edge(a) * Math.cos(a), R * edge(a) * Math.sin(a)]; });
  let n = 0;
  for (const [x, z, turn] of walk(line, () => 40)) {
    n++;
    if (n % 60 === 0) yield;
    const a = Math.atan2(z, x);
    if (!dry(x, z) || GATES.some((g) => Math.cos(a - g) > 0 && Math.abs(R * Math.sin(a - g)) < half)) continue;
    const worn = Math.sin(a * 9 + 1) + Math.sin(a * 23) + 0.7 * Math.sin(a * 51 + 2);
    if (worn < 1.75) put(rampart(parts, worn > 0.9 || b.rng() < 0.06, seed()), x, z, turn);
    else b.build([{ ...rampart(parts, true, seed())[1], seen: 20 }], x, z, turn); // a breach: only what came down
    if (n % 13 === 0) put(wallTower(parts, seed()), x, z, turn);
  }

  // The ground, and the streets between the blocks.
  const tile = districtFt(R) / 2, N = Math.ceil((R * 1.15) / tile), far = (x: number, z: number, size: number) => [-1, 1].flatMap((c) => [-1, 1].map((d) => rel(x + (c * size) / 2, z + (d * size) / 2)));
  /** Cut smaller and smaller along the wall, so that it ends there. */
  const laid = (x: number, z: number, size: number): void => {
    const r = far(x, z, size), q = size / 4;
    if (Math.min(...r) > 0.99) return;
    if (Math.max(...r) < 0.99 && dry(x, z)) b.add('floor', GROUND, Use.Ground, x, z, 0, size * 1.02, THICK, size * 1.02, 0, Math.sin(x / 700 + 2) * Math.cos(z / 610) > 0 ? 0.9 : 1.04);
    else if (size > 50) for (const c of [-q, q]) for (const d of [-q, q]) laid(x + c, z + d, size / 2);
  };
  for (let i = -N; i <= N; i++) { yield; for (let j = -N; j <= N; j++) laid((i + 0.5) * tile, (j + 0.5) * tile, tile); }
  const streets: Street[] = [], U = Math.ceil(R / WIDE) + 1, V = Math.ceil(R / DEEP) + 1;
  const open = (p: P2) => rel(...p) < 0.965 && !inside(...p) && dry(...p);
  const trace = (at: (t: number) => P2, from: number, to: number, width: number) => {
    let run: P2[] = [];
    const end = () => { if (run.length > 1) streets.push({ pts: run, width, canal: false, way: Way.Paved }); run = []; };
    for (let t = from; t <= to; t += 0.25) { const p = at(t); if (open(p)) run.push(p); else end(); }
    end();
  };
  for (let i = -U; i < U; i++) trace((v) => lay(i + 0.5, v), -V, V, i % 4 === 1 || i % 4 === -3 ? STREET + BROAD : STREET);
  for (let j = -V; j < V; j++) trace((u) => lay(u, j + 0.5), -U, U, j % 4 === 1 || j % 4 === -3 ? STREET + BROAD : STREET);
  for (const st of streets) {
    yield;
    for (const [x, z, turn] of walk(st.pts, () => 30)) { b.ground.take(x, z, 30, st.width * 0.8, turn); if (b.rng() < 0.42) put(paving(parts, seed()), x + b.between(-0.3, 0.3) * st.width, z, turn); }
  }
  for (let i = -U; i < U; i++) for (let j = -V; j < V; j++) { const [x, z] = lay(i + 0.5, j + 0.5); if (open([x, z]) && !inside(x, z, 30)) put(crossing(parts, seed()), x, z, turned(i + 0.5, j + 0.5)); }

  // And the palaces nobody has a name for.
  const KINDS: readonly (readonly [Nameless, number])[] = [['long', 24], ['small', 22], ['low', 14], ['tall', 10], ['tower', 9], ['hill', 11]], all = KINDS.reduce((s, [, k]) => s + k, 0);
  const any = (): Nameless => { let t = b.rng() * all; return KINDS.find(([, k]) => (t -= k) < 0)![0]; };
  for (let i = -U; i <= U; i++) for (let j = -V; j <= V; j++) {
    yield;
    const turn = turned(i, j), c = Math.cos(turn), s = Math.sin(turn), [x0, z0] = lay(i, j);
    if (rel(x0, z0) > 1.1) continue;
    const stand = (what: Nameless, u: number, v: number, way: number) => {
      const x = x0 + u * c - v * s, z = z0 + u * s + v * c, [w, d] = ROOM[what], to = turn + way;
      if (rel(x, z) > 0.945 || inside(x, z, Math.max(w, d) * 0.45) || !dry(x, z) || !b.ground.free(x, z, w * 0.9, d * 0.9, to)) return;
      b.ground.take(x, z, w, d, to);
      put(nameless(parts, what, seed()), x, z, to);
    };
    // A great one along one side of a block or over the whole of it, or four that share it. All look at the streets.
    const v = b.rng();
    if (v < 0.2) { stand('domed', 0, 0, b.rng() < 0.5 ? 0 : Math.PI); continue; }
    for (const side of [-1, 1]) {
      const way = side < 0 ? Math.PI : 0;
      if (b.rng() < 0.4) { stand('palace', b.between(-85, 85), side * 88, way); continue; }
      for (const e of [-1, 1]) if (b.rng() < 0.9) stand(any(), e * (96 + b.between(-4, 8)), side * 84, way);
    }
  }
  const [sx, sz] = lay(-2.5, 0.5);
  return { streets, stand: [sx, sz] };
}
