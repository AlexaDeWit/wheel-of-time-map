// Rhuidean, laid out by hand: under its fog as the story opens, and then as the fight leaves it, with a rift across it and a
// lake at its foot, and as the Aiel settle in. Feet from the glass columns, x east and z south. The valley is in
// src/core/reshape/rhuidean.ts, the fog in src/layers/fog, and what changes when is in src/story/changes.ts.
//
// From the books: a city not nearly as big as Tear, with streets a mile long and as broad as a square, bare earth down the
// middle of each for trees nobody planted, and great dry fountains. Nothing in it is small. Palaces of marble, crystal and cut
// glass rise for hundreds of feet and often stop in ragged masonry. The streets end at a plaza about a mile across, and from
// each a clear lane leads on between things of the Power to the columns and Avendesora (TSR 24 to 26). Lightning brings down a
// good part of it, and a rift fifty feet wide opens across it (TSR 58, TFoH 2). Then the Aiel plant the bare strips and trade
// on a square (TFoH 2, 3), the Wise Ones camp past the end of a street (TFoH 5), and the fountains run (TFoH 7). Much later
// the plaza is clean and the tree whole (ToM 48, 49). Which street leads where, every building that has no name, and what
// fell where are made up.
import { common } from '../../kits/common';
import kit from '../../kits/aiel';
import { avendesora, curio, MID, rings, TREE } from '../../kits/aiel/columns';
import { begun, nameless, type Fate } from '../../kits/aiel/palaces';
import { BROWN, CRYSTAL, DEEP, GOLD, GREEN, IRON, LINEN, MARBLE, RED, ROCK } from '../../kits/aiel/mats';
import { kitOf } from '../../kits/found';
import { Raise } from '../../kits/format';
import { paving, Rim, Way } from '../../core/ways';
import { hash } from '../../core/noise';
import { stateOf } from '../../story/changes';
import { standing } from './dress';
import { WATER } from './kits';
import { off, Use, walk, type Builder, type P2, type Street } from './plan';
import { hashText } from './random';

const TAU = Math.PI * 2, R = 9000, PLAZA = 3000;
/** How far its buildings go, by direction. It was never finished, so its edge is where the masons had got to. */
const edge = (a: number) => R * (0.955 + 0.03 * Math.sin(3 * a + 1) + 0.025 * Math.sin(5 * a + 2.2));
/** Streets that run from the edge to the plaza, as directions. By the one from the west Rand and Mat come in. */
const MAIN = Array.from({ length: 12 }, (_, i) => -Math.PI + (i / 12) * TAU + (i ? 0.07 * Math.sin(i * 2.6) : 0));
/** Streets between them that end at the first street round. */
const LESSER = MAIN.map((a, i) => (a + (i === 11 ? Math.PI : MAIN[i + 1])) / 2);
const AROUND = [5050, 7050], BROAD = 176, STRIP = 46;
const on = (a: number, r: number, aside = 0): P2 => [r * Math.cos(a) - aside * Math.sin(a), r * Math.sin(a) + aside * Math.cos(a)];
/** The rift, from the north-east to the south edge. It turns every few dozen paces, as broken ground does, and narrows to nothing at both ends. */
const RIFT: P2[] = (() => {
  let line: P2[] = [[4900, -9500], [4250, -7700], [4420, -6500], [3600, -5200], [3750, -4000], [2850, -2700], [3080, -1300], [2420, 100], [2600, 1500], [1900, 2700], [2050, 4100], [1250, 5400], [1420, 6900], [700, 8200], [760, 9700]];
  for (let k = 0; k < 3; k++) line = line.flatMap((p, i) => {
    const q = line[i + 1];
    if (!q) return [p];
    const t = 0.35 + 0.3 * hash(i, k, 71), by = (hash(i, k, 72) - 0.5) * 0.52;
    return [p, [p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) * by, p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) * by]];
  });
  return line;
})();
const RIFT_DEEP = 130;
/** Half its width, 25 ft in most places. */
const riftHalf = (i: number) => Math.min(25, 3 + 3.2 * i, 3 + 3.2 * (RIFT.length - 1 - i)) * (0.82 + 0.4 * hash(i, 0, 73));
const riftAway = (x: number, z: number) => Math.min(...RIFT.slice(1).map((p, i) => off(x, z, RIFT[i], p)));

/** Chance of its own for everything that has a name here, so that no change in one thing moves another. */
const raise = (what: string) => Raise.from('aiel', kit.parts, common, hashText(`rhuidean ${what}`));

/** Its paving. That the stones are so large is ours. */
const STREET = paving({ light: 0.9, kind: 'broad', rim: Rim.Kerb }), FLOOR = paving({ light: 0.8, kind: 'block', rim: Rim.Field }), PALE = paving({ light: 0.95, kind: 'broad', rim: Rim.Field });
export function* rhuidean(b: Builder): Generator<void, { streets: Street[]; stand: P2 }> {
  const { now } = b.set, lake = stateOf('rhuidean', now) !== 'fog', settled = stateOf('rhuidean-folk', now) === 'as-drawn', wet = stateOf('rhuidean-fountains', now) === 'as-drawn', healed = lake && stateOf('avendesora', now) === 'as-drawn', plaza = stateOf('rhuidean-plaza', now);
  const dry = (x: number, z: number) => !b.set.blocked(x, z), apart = (x: number, z: number, room: number) => !lake || riftAway(x, z) > room;

  // ---------- The streets, and the paving that lies under everything
  const streets: Street[] = [], street = (pts: P2[], width: number) => { streets.push({ pts, width, canal: false, way: Way.Paved, stone: STREET }); b.lanes.push({ pts, width: STRIP * (width / BROAD), way: Way.Dirt, over: true }); for (const [x, z, turn] of walk(pts, () => 60)) b.ground.take(x, z, 64, width + 16, turn); };
  b.lanes.push({ pts: [[-4, 0], [4, 0]], width: R * 1.87, way: Way.Paved, stone: FLOOR }, { pts: [[-4, 0], [4, 0]], width: PLAZA * 2, way: Way.Paved, stone: PALE });
  b.ground.take(0, 0, PLAZA * 1.5, PLAZA * 1.5, 0);
  for (let i = 0; i < 72; i++) b.ground.take(...on((i / 72) * TAU, PLAZA * 0.86), PLAZA * 0.3, PLAZA * 0.3, (i / 72) * TAU);
  const outward = (a: number, from: number) => Array.from({ length: 9 }, (_, i) => on(a, from + ((edge(a) + 60 - from) * i) / 8));
  for (const a of MAIN) street(outward(a, PLAZA - 40), BROAD);
  for (const a of LESSER) street(outward(a, AROUND[0]), BROAD * 0.8);
  for (const r of AROUND) street(Array.from({ length: 73 }, (_, i) => on((i / 72) * TAU, r)), BROAD * 0.86);
  yield;

  // ---------- Where the land was torn open
  if (lake) for (let i = 1; i < RIFT.length; i++) {
    if (i % 8 === 0) yield;
    const [ax, az] = RIFT[i - 1], [bx, bz] = RIFT[i], way = Math.atan2(bz - az, bx - ax), long = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, px = -Math.sin(way), pz = Math.cos(way), half = riftHalf(i - 0.5), deep = Math.min(RIFT_DEEP, half * 5.2);
    b.pits.push({ a: [ax, az], b: [bx, bz], half });
    const slab = (aside: number, high: number, thick: number, up: number, shade: number, more: number) => b.add('rampart', ROCK, Use.Wall, x + px * aside, z + pz * aside, way, long + more, high, thick, up, shade);
    slab(0, 2, half * 2 + 8, -deep - 2, 0.16, half);
    // Three ledges to a side, darker the deeper they are.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const top = [0.4, 0.3 + 0.14 * hash(i, s + 5, 74), 0.62 + 0.12 * hash(i, s + 5, 75)][k] * (k ? deep : 1), out = [half + 4, half - 1.5, half - 4.5 * hash(i, s + 5, 76) - 3.5][k]; slab(s * out, deep - top, 9, -deep, [0.52, 0.36, 0.24][k] * (0.9 + 0.2 * hash(i, s + 5, 77 + k)), k ? 2 : half * 0.9); }
  }

  // ---------- What has a name
  const named = (id: string, x: number, z: number, turn: number) => { const [w, d] = kit.buildings.find((k) => k.id === id)!.ground; b.ground.take(x, z, w + 30, d + 30, turn); b.build(standing(id, now), x, z, turn); };
  /** The turn that has a front look from a point at the middle of the plaza. */
  const inward = (x: number, z: number) => Math.atan2(x, -z);
  for (const [id, a, r] of [['roof-of-maidens-rhuidean', MAIN[11] + 0.16, PLAZA + 230], ['rhuidean-palace', MAIN[0] + 0.13, PLAZA + 270], ['rhuidean-palace', MAIN[4] - 0.14, PLAZA + 270]] as const) { const p = on(a, r); if (apart(...p, 260)) named(id, ...p, inward(...p)); yield; }
  // The square half a mile up a street from a fountain where the traders put up their cloths, and the building at the edge where Mat slept.
  const SQUARE = on(MAIN[1], 6050, 420), squared = MAIN[1];
  b.ground.take(...SQUARE, 620, 560, squared);
  const mats = on(MAIN[2] + 0.06, edge(MAIN[2] + 0.06) - 130);
  b.ground.take(...mats, 240, 200, inward(...mats));
  const his = raise('mat');
  if (lake) his.put('wreck-tall', MARBLE, 0, 0, 0, { size: [170, 250, 130], turn: Math.PI, seen: 0 }).put('heap-great', MARBLE, 0, 0, -120, { size: [230, 34, 170], seen: 0 });
  else his.put('mass-tall', MARBLE, 0, 0, 0, { size: [170, 250, 130], turn: Math.PI, seen: 0 }).put('mass-tall-glass', CRYSTAL, 0, 0, 0, { size: [170, 250, 130], turn: Math.PI, seen: 0, shade: 0.9 }).put('rim-ragged', MARBLE, 0, 250, 0, { size: [170, 36, 130], seen: 0 });
  b.build(his.parts, ...mats, inward(...mats));

  // ---------- The fountains: where streets cross, and along them
  const basin = (x: number, z: number, turn: number, k: number) => {
    const f = raise(`fountain ${k}`), kind = f.pick(['women', 'porpoises', 'youth', 'two', 'women', 'porpoises', 'bare', 'pedestal']), wide = f.between(58, 74), high = 6.5;
    f.put('basin', MARBLE, 0, 0, 0, { size: [wide, 4.2, wide], seen: 0 });
    if (kind !== 'bare') f.put('pedestal', MARBLE, 0, 0, 0, { size: [13, high, 13], seen: 0 });
    if (wet) f.put('basin-water', WATER, 0, 3, 0, { size: [wide * 0.86, undefined, wide * 0.86], seen: 0, shade: 0.95 });
    const [what, jets] = ({ women: ['fountain-women', 'fish-jet'], porpoises: ['porpoises', 'porpoise-jets'], youth: ['youth-horn', 'horn-fan'], two: ['women-two', 'hands-spray'], bare: [], pedestal: [] } as Record<string, string[]>)[kind];
    const big = (id: string) => ({ size: kit.parts[id].size.map((v) => v * 1.5) as [number, number, number] });
    if (what) f.put(what, MARBLE, 0, high, 0, { ...big(what), seen: 4, shade: 0.97 });
    if (wet && jets) f.put(jets, WATER, 0, high - (jets === 'fish-jet' ? 0 : 0.9), 0, { ...big(jets), seen: 4, shade: 1.35 });
    b.build(f.parts, x, z, turn);
  };
  let k = 0;
  for (const a of MAIN) for (const r of [4050, AROUND[0], 6050, AROUND[1], 8000]) { const p = on(a, r), fallen = lake && hashText(`basin ${k}`) % 5 === 0 && !settled; k++; if (apart(...p, 60) && !fallen && dry(...p)) basin(...p, a, k); }
  for (const a of LESSER) for (const r of [AROUND[0], 6050, AROUND[1]]) { const p = on(a, r); k++; if (apart(...p, 60) && dry(...p)) basin(...p, a, k); }
  yield;

  // ---------- The palaces, in rows between the streets round and the streets in
  let heaps = 0;
  const lot = (x: number, z: number, turn: number, seed: number) => {
    const v = (hashText(`${seed} fate`) % 1000) / 1000, worst = 0.5 + 0.5 * Math.sin(x / 1900 + 1) * Math.cos(z / 1600 + 0.4), near = riftAway(x, z) < 230, empty = hashText(`${seed} lot`) % 100;
    const fate: Fate = !lake ? 'whole' : v < 0.1 + 0.3 * worst || (near && v < 0.75) ? 'heap' : v < 0.28 + 0.36 * worst ? 'marred' : 'whole';
    if (empty < 7) { if (b.ground.free(x, z, 300, 200, turn) && apart(x, z, 190)) { b.ground.take(x, z, 300, 200, turn); b.build(begun(kit.parts, seed), x, z, turn); } return; }
    const { parts, ground: [w, d] } = nameless(kit.parts, seed, fate);
    if (!dry(x, z) || !b.ground.free(x, z, w, d, turn)) return;
    b.ground.take(x, z, w, d, turn);
    // What stood over the rift has gone into it.
    if (lake && riftAway(x, z) < 40 + 0.42 * Math.hypot(w, d)) return;
    // Those who live there have cleared much of it by the last books, and dug gardens where it lay.
    if (fate === 'heap' && healed && heaps++ % 2) { garden(x, z, w * 0.8, d * 0.8, turn, seed); return; }
    b.build(parts, x, z, turn);
  };
  const bands = [[PLAZA + 50, AROUND[0] - 80, MAIN], [AROUND[0] + 80, AROUND[1] - 80, [...MAIN, ...LESSER]], [AROUND[1] + 80, R * 1.01, [...MAIN, ...LESSER]]] as const;
  const garden = (x: number, z: number, w: number, d: number, turn: number, seed: number) => {
    const g = raise(`garden ${seed}`), nx = Math.max(1, Math.round(w / 14)), nz = Math.max(1, Math.round(d / 14)), c = Math.cos(turn), s = Math.sin(turn);
    b.lanes.push({ pts: [[x - (w / 2 - d / 2) * c, z - (w / 2 - d / 2) * s], [x + (w / 2 - d / 2) * c, z + (w / 2 - d / 2) * s]], width: d + 10, way: Way.Dirt, over: true });
    for (let j = 0; j < nz; j++) { const what = g.pick(['crop-beans', 'crop-squash', 'crop-zemai', 'crop-squash']); for (let i = 0; i < nx; i++) if (g.rng() < 0.9) crop(g, what, ((i + 0.5) / nx - 0.5) * w, ((j + 0.5) / nz - 0.5) * d); }
    b.build(g.parts, x, z, turn);
  };
  for (const [from, to, across] of bands) {
    const rows = Math.round((to - from) / 400), deep = (to - from) / rows, sides = [...across].sort((p, q) => p - q);
    for (const [i, a0] of sides.entries()) {
      const a1 = i + 1 < sides.length ? sides[i + 1] : sides[0] + TAU;
      for (let j = 0; j < rows; j++) {
        yield;
        const r = from + (j + 0.5) * deep, run = r * (a1 - a0) - BROAD - 50, n = Math.max(1, Math.floor(run / 345)), one = run / n;
        for (let u = 0; u < n; u++) {
          const a = (a0 + a1) / 2 + ((u + 0.5) * one - run / 2) / r, seed = hashText(`palace ${from} ${i} ${j} ${u}`), far = r + deep * 0.5;
          if (far > edge(a) || hashText(`${seed}`) % 100 < 4) continue;
          // A front looks at the nearest street: round the city from the first and last row, and across it at both ends of the others.
          const first = j === 0, last = j === rows - 1, p = on(a, r + (first ? -deep * 0.06 : last ? deep * 0.06 : 0)), to = first ? inward(...p) : last && r < AROUND[1] ? inward(...p) + Math.PI : u === 0 ? inward(...p) + Math.PI / 2 : u === n - 1 ? inward(...p) - Math.PI / 2 : inward(...p) + (seed % 2 ? Math.PI : 0);
          lot(...p, to, seed);
        }
      }
    }
  }

  // ---------- The plaza
  const heart = raise('heart');
  rings(heart); // the gallery's 'glass-columns', without its ground
  b.build(heart.parts, 0, 0, 0);
  const tree = raise('avendesora');
  avendesora(tree, lake && !healed);
  b.build(tree.parts, TREE[0] - MID[0], TREE[1] - MID[1], 0);
  /** What the kit of the Power has, once it has it, each at its one place. Without it there is the door, which is ours. */
  const power = (id: string, x: number, z: number, turn: number) => { if (kitOf('power')?.buildings.some((it) => it.id === id)) b.build(standing(id, now), x, z, turn); else if (id === 'redstone-doorway') b.build(raise('door').put('twisted-doorway', RED, 0, 0, 0, { shade: 1.4 }).parts, x, z, turn); };
  const ONES: [id: string, x: number, z: number, turn: number, from: 'always' | 'before'][] = [['redstone-doorway', -182, 96, 0.5, 'before'], ['red-crystal-chair', 130, -150, 2.2, 'before'], ['gray-rings', 168, 118, -0.6, 'always'], ['access-keys', -96, 150, 0.2, 'before']];
  const wagons = stateOf('kaderes-wagons', now) === 'as-drawn', cleared = plaza === 'clean', gone = wet;
  for (const [id, x, z, turn, from] of ONES) if (!cleared && (from === 'always' || !gone || id === 'access-keys')) power(id, x, z, turn);
  // Clear lanes run on from every street to the columns.
  const lane = (x: number, z: number) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return r < 84 || MAIN.some((m) => Math.cos(a - m) > 0 && Math.abs(r * Math.sin(a - m)) < 24); };
  const kept = (x: number, z: number) => Math.hypot(x - TREE[0] + MID[0], z - TREE[1] + MID[1]) < 30 || ONES.some(([, ox, oz]) => Math.hypot(x - ox, z - oz) < 17) || (wagons && Math.abs(x + 20) < 190 && Math.abs(z - 560) < 90);
  if (!cleared) for (let i = 0; i < 4200; i++) {
    if (i % 200 === 0) yield;
    const g = raise(`thing ${i}`), r = i < 2300 ? 90 + 760 * Math.sqrt(g.rng()) : 850 + 2050 * g.rng() ** 0.8, a = g.rng() * TAU, x = r * Math.cos(a), z = r * Math.sin(a), turn = g.rng() * TAU, tossed = g.rng();
    if (lane(x, z) || kept(x, z) || !apart(x, z, 40)) continue;
    // The fight threw most of it into heaps. The wagons took the smaller part away, and that is not seen in so many.
    if (lake && tossed < 0.62) { if (tossed < 0.07) { const h = g.between(0.8, 1.7); g.put('tangle', g.pick([CRYSTAL, MARBLE, ROCK, IRON]), 0, 0, 0, { size: [24 * h, 9 * h, 24 * h] }).put('tangle', g.pick([CRYSTAL, GOLD, MARBLE]), 1, 0.3, 1, { size: [20 * h, 7.5 * h, 20 * h], turn: 2 }); if (i < 8) g.put('black-spire', IRON, 0, 7 * h, 0); } else continue; } else curio(g);
    b.build(g.parts, x, z, turn);
  }
  // One black spear, upright before the fight and after it, when it is found on top of a heap. And a woman of crystal who lost nothing but her feet.
  if (!cleared) {
    const spear = raise('spear');
    if (lake) spear.put('tangle', ROCK, 0, 0, 0, { size: [30, 11, 30], seen: 0 }).put('tangle', CRYSTAL, 1, 0, 1, { size: [26, 9, 26], turn: 1.4 });
    b.build(spear.put('black-spire', IRON, 0, lake ? 7.5 : 0, 0).parts, 104, 206, 0);
    b.build(raise('mother').put(lake ? 'thing-mother' : 'statue', CRYSTAL, 0, 0, 0, lake ? { shade: 1.1 } : { size: [2.9, 6.3, 2.9] }).parts, -60, 236, 0.7);
  }
  if (lake && !cleared) for (const [x, z, s] of [[-900, -1500, 1.1], [1300, 1500, 1], [-1900, 700, 0.9], [600, -2200, 1.2], [-500, 2300, 1]]) b.build(raise(`spill ${x}`).put('heap-spilt', MARBLE, 0, 0, 0, { size: [150 * s, 26 * s, 110 * s], seen: 0 }).parts, x, z, x);
  // Kadere's wagons, which Moiraine has loaded with what she picks out.
  if (wagons) for (let i = 0; i < 26; i++) { const w = raise(`wagon ${i}`), [x, z] = [-190 + (i % 9) * 42 + w.between(-4, 4), 505 + Math.floor(i / 9) * 52 + w.between(-5, 5)]; w.put('wagon', 'wood', 0, 0, 0, { seen: 6 }); if (w.rng() < 0.6) w.put('wagon-canvas', LINEN, 0, 7, 0, { seen: 6, shade: 0.92 }); else for (let c = 0; c < 3; c++) w.put('box', 'wood', -5 + c * 4.6, 5, 0, { size: [3.6, w.between(2.5, 5), 4.4], turn: 0.1 * c, seen: 2.5, shade: w.between(0.8, 1.1) }); b.build(w.parts, x, z, w.between(-0.15, 0.15)); }

  // ---------- Those who have moved in
  if (settled) {
    // Low tents of the Wise Ones, less than a hundred paces past the end of a street.
    const camp = on(MAIN[1], edge(MAIN[1]) + 330);
    for (let i = 0; i < 24; i++) { const t = raise(`tent ${i}`), a = i * 2.39996, r = 24 + 46 * Math.sqrt(i); b.build(t.put('tent-low', i % 5 === 4 ? LINEN : BROWN, 0, 0, 0, { size: [t.between(15, 23), t.between(4.4, 5.6), t.between(13, 18)], seen: 0, shade: t.between(0.62, 0.95) }).parts, camp[0] + r * Math.cos(a), camp[1] + r * Math.sin(a), t.rng() * TAU); }
    for (let i = 0; i < 20; i++) { const t = raise(`trader ${i}`), u = ((i % 5) - 2) * 104 + t.between(-9, 9), v = (Math.floor(i / 5) - 1.5) * 116 + t.between(-9, 9), c = Math.cos(squared), s = Math.sin(squared); t.put('tent-trader', i % 3 ? BROWN : ROCK, 0, 0, 0, { size: [t.between(36, 54), undefined, t.between(24, 34)], seen: 0, shade: i % 3 ? t.between(0.7, 0.9) : 0.95 }); for (let j = 0; j < 5; j++) t.put(j % 2 ? 'jar' : 'box', j % 2 ? 'wood' : BROWN, -14 + j * 7, 0, t.between(-6, 6), j % 2 ? { size: [1.8, 3.6, 1.8] } : { size: [5, 1, 3.6], shade: 1.2 }); b.build(t.parts, SQUARE[0] + u * c - v * s, SQUARE[1] + u * s + v * c, squared + (i % 2 ? Math.PI : 0)); }
    // Beans, squash and zemai in the strips that were kept for trees: in a few streets at first, and in most of them by the last books.
    for (const [i, a] of MAIN.entries()) {
      yield;
      if (!healed && ![0, 1, 2, 3, 10, 11].includes(i)) continue;
      const g = raise(`strip ${i}`), to = healed ? edge(a) - 300 : 5900, many = Math.floor((to - PLAZA - 150) / 12);
      let what = 'crop-beans';
      const parts = Array.from({ length: many }, (_, n) => n).flatMap((n) => {
        const r = PLAZA + 150 + n * 12;
        if (n % 14 === 0) what = g.pick(['crop-beans', 'crop-squash', 'crop-zemai', 'crop-beans', '']);
        if (!what || [4050, AROUND[0], 6050, AROUND[1], 8000].some((f) => Math.abs(r - f) < 64) || !apart(...on(a, r), 70)) return [];
        return [-1, 0, 1].filter(() => g.rng() < 0.94).map((v) => [what, ...on(a, r, v * 12.4)] as const);
      });
      for (const [what, x, z] of parts) { const one = raise(`${x} ${z}`); crop(one, what, 0, 0); b.build(one.parts, x, z, a); }
    }
  }
  return { streets, stand: on(MAIN[0], PLAZA + 420, 60) };
}
/** A few square paces of a garden. */
function crop(g: Raise, what: string, x: number, z: number) {
  const size = [12, undefined, 11.6] as const;
  g.put(what, what === 'crop-squash' ? DEEP : GREEN, x, 0, z, { size, shade: g.between(0.98, 1.2), turn: g.rng() < 0.5 ? 0 : Math.PI, seen: 9 });
  if (what === 'crop-zemai') g.put('zemai-ears', GOLD, x, 0, z, { size, seen: 2 });
}
