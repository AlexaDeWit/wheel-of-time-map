// A square of open country between the towns: villages, hamlets, farms, manors, inns and mills, houses strung out
// along the roads from a town's gate, and what is left of older peoples. Pure and repeatable, like plan.ts: the
// same square comes out the same on every visit.
//
// The books give the pattern: villages first, then lone farms, then ruined farms with trees in them, and last old
// stone under deep forest (research/ruins.json). Where each thing stands is made up for this map.
import { Biome, type Place } from '../../contracts';
import { kindFor } from './trees';
import { CROPS, cultureOf, GRASS, kits, MOSSY, type Kit, type Mat } from './kits';
import { Builder, house, planSteps, Use, walk, type Part, type Root, type Setting, type Street, type Town } from './plan';
import { COUNTRY } from './basics';
export { COUNTRY };
import { dressOf, lookOf } from './dress';
import { THINGS } from '../../kits/streets/things';
import { spread } from './commons';
import { boxes, thingAt, wellsOf, type Fixture } from './laying';
import { peopleOf } from './paved';
import { hashText, seeded } from './random';
import { armsOf, distance, type Stretch } from './site';
import { Walkable } from './spot';
import { ravagedAt } from '../../story/towns';
import type { Stead } from '../../farmland/tilth';
import { VERGE } from '../traffic/rounds';

/** A town near by: where it is, in feet from the square's centre, how far its walls reach, and how far its houses run on along its roads. */
export interface Neighbour { x: number; z: number; r: number; run: number; /** And its fields. */ fields: number }
/** What a square has to know besides its ground. `level` is what lived.ts says; `once`: people lived here long ago. */
export interface Country {
  /** Fields where travellers turn round, kept clear of houses. In feet, like the lines. */
  fields?: { x: number; z: number; r: number }[]; level: number; once: boolean; lines: Stretch[]; near: Neighbour[]; /** Who lives there, with fields round them: see src/farmland/tilth.ts. */ steads: Home[] }
/** A Stead in feet from the square's centre. */
export interface Home { x: number; z: number; R: number; turn: number; kind: Stead['kind'] }
/** Ground that people keep clear of trees, in feet from the centre. */
export interface Spot { x: number; z: number; r: number; /** Trees keep off it, but not grass and flowers. */ grassy?: boolean }

/** How many there are to a square, where nobody lives up to where farm touches farm: see LEVELS in lived.ts. Villages and
 *  farms stand where tilth.ts has their fields. */
const PER: Record<'manor' | 'inn' | 'mill' | 'left' | 'stones', readonly number[]> = {
  manor: [0, 0, 0.06, 0.15, 0.3],
  inn: [0, 0.08, 0.2, 0.35, 0.5], mill: [0, 0.03, 0.2, 0.5, 0.9],
  // Farms that were given up, and older stone.
  left: [1.2, 3, 4.5, 3, 1], stones: [0.5, 0.7, 0.5, 0.2, 0.06],
};
const WILD = new Set<number>([Biome.Forest, Biome.Conifer, Biome.Jungle, Biome.Swamp]), BARREN = new Set<number>([Biome.Desert, Biome.Snow, Biome.Ice, Biome.Rock, Biome.Blight, Biome.BlastedLands, Biome.Drowned, Biome.City]);

export function* countrySteps(place: Place, set: Setting & { biome(x: number, z: number): number }, { level, once, lines, near, steads, fields = [] }: Country): Generator<void, Town & { spots: Spot[] }> {
  const dress = dressOf(place), kit: Kit = { ...kits[cultureOf(place)], ...lookOf(dress), dress }, rng = seeded(hashText(place.id)), half = COUNTRY / 2;
  const parts: Part[] = [], homes: Town['homes'] = [], streets: Street[] = [], lanes: Town['lanes'] = [], spots: Spot[] = [], taken: (Spot & { free: Town['free'] })[] = [];
  const roads = lines.filter((l) => l.type === 'road'), rivers = lines.filter((l) => l.type === 'river');
  const count = (what: keyof typeof PER) => { const list = PER[what], i = Math.min(list.length - 2, Math.floor(level)), n = list[i] + (list[i + 1] - list[i]) * (level - i); return Math.floor(n + rng()); };
  const clear = (x: number, z: number, r: number) => Math.abs(x) < half - r && Math.abs(z) < half - r && taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r) && near.every((t) => Math.hypot(t.x - x, t.z - z) > (r > 480 ? t.fields : t.r) + r);
  const dry = (x: number, z: number, r: number) => { for (let k = 0; k < 8; k++) if (set.blocked(x + r * Math.cos(k * 0.785), z + r * Math.sin(k * 0.785))) return false; return !set.blocked(x, z); };
  /** A point beside one of these lines, and its heading there. */
  const beside = (list: Stretch[], from: number, to: number): [x: number, z: number, turn: number] | null => {
    if (!list.length) return null;
    const l = list[Math.floor(rng() * list.length)], t = rng(), turn = Math.atan2(l.bz - l.az, l.bx - l.ax), off = (l.half + from + (to - from) * rng()) * (rng() < 0.5 ? -1 : 1);
    return [l.ax + (l.bx - l.ax) * t - off * Math.sin(turn), l.az + (l.bz - l.az) * t + off * Math.cos(turn), turn];
  };
  /** Finds room for something, in `tries` tries: at a line if there is one, or anywhere. */
  const find = (r: number, tries: number, by: Stretch[], from: number, to: number, wild: boolean | null = null, must = false): [number, number, number] | null => {
    for (let i = 0; i < tries; i++) {
      const line = beside(by, from, to);
      if (!line && must) return null;
      const [x, z, turn] = line ?? [(rng() - 0.5) * 2 * (half - r), (rng() - 0.5) * 2 * (half - r), rng() * Math.PI];
      const ground = set.biome(x, z);
      if (BARREN.has(ground) || ground === Biome.Swamp && !wild || wild !== null && i < tries * 0.6 && WILD.has(ground) !== wild) continue;
      if (clear(x, z, r) && dry(x, z, r * 0.8)) return [x, z, turn];
    }
    return null;
  };
  /** Where somebody's own ground is, or as near to there as there is room. */
  const homeFor = (s: Home, r: number): [number, number] | null => {
    const most = half - r - 1, hold = (v: number) => Math.min(most, Math.max(-most, v));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, far = i * 60, x = hold(s.x + far * Math.cos(a)), z = hold(s.z + far * Math.sin(a)), on = set.biome(x, z);
      if (!BARREN.has(on) && on !== Biome.Swamp && clear(x, z, r) && dry(x, z, r * 0.8)) return [x, z];
    }
    return null;
  };
  const keep = (x: number, z: number, r: number, free: Town['free'], open = true) => { taken.push({ x, z, r, free }); if (open) spots.push({ x, z, r }); };
  /** Feet from a point to the edge of the nearest road, its verge included, or of a field where travellers turn. */
  const offRoad = (x: number, z: number) => roads.reduce((n, l) => Math.min(n, distance(l, x, z) - Math.max(l.half, VERGE)), fields.reduce((n, f) => Math.min(n, Math.hypot(f.x - x, f.z - z) - f.r), Infinity));
  /** Takes in something that was laid out round its own middle, but for what would stand on a road. */
  const details: Part[] = [], things: Fixture[] = [], people = peopleOf(place), insides: NonNullable<Town['insides']> = [];
  const bring = (x: number, z: number, from: { parts: Part[]; details: Part[]; insides?: Town['insides']; homes: Town['homes']; lanes: Town['lanes'] }, ways: Street[] = []) => {
    const gone = new Set<number | undefined>(), roots = new Map<Root, Root>(), moved = (r: Root | undefined) => { if (!r) return r; let to = roots.get(r); if (!to) roots.set(r, (to = { x: r.x + x, z: r.z + z })); return to; };
    for (const h of from.homes) { h.x += x; h.z += z; if (offRoad(h.x, h.z) < Math.hypot(h.w, h.d) / 2 - 8) gone.add(h.seed); else homes.push(h); }
    for (const p of from.insides ?? []) insides.push({ ...p, x: p.x + x, z: p.z + z });
    for (const p of from.details) details.push({ ...p, x: p.x + x, z: p.z + z, root: moved(p.root) });
    for (const p of from.parts) {
      p.x += x; p.z += z; p.root = moved(p.root);
      if (p.home ? !gone.has(p.seed) : p.shape === 'floor' || offRoad(p.x, p.z) > Math.min(p.w, p.d) / 2 + 3) parts.push(p);
    }
    for (const l of from.lanes) lanes.push({ ...l, pts: l.pts.map(([u, v]) => [u + x, v + z]) });
    for (const s of ways) streets.push({ ...s, pts: s.pts.map(([u, v]) => [u + x, v + z]) });
  };
  // Each farm and village burned or was spared as a whole. The dice are its own, so that nothing else in the square moves.
  const ravaged = ravagedAt(place.pos, set.now), flames = seeded(hashText(`${place.id} fire`)), burns = () => flames() < (ravaged?.burnt ?? 0);
  /** The ground seen from the middle of something in the square. */
  const ground = (x: number, z: number): Setting => ({ roads: [], blocked: (u, v) => set.blocked(x + u, z + v) });

  /** The same with the road that comes by. */
  const hereOn = (x: number, z: number, turn: number, R: number): Setting => {
    const near = roads.map((l) => ({ ...l, ax: l.ax - x, bx: l.bx - x, az: l.az - z, bz: l.bz - z })), arms = armsOf(near, R, R * 1.3);
    return { ...ground(x, z), roads: arms.length ? arms.map((a) => a.heading) : [turn, turn + Math.PI], arms };
  };

  // Villages and hamlets, laid out like any other, on the road if one comes by.
  for (const [k, s] of steads.entries()) if (s.kind !== 'farm') {
    yield;
    const { kind, R } = s, at = homeFor(s, R * 1.5);
    if (!at) continue;
    const [x, z] = at, road = roads.find((l) => distance(l, x, z) < R), turn = road ? Math.atan2(road.bz - road.az, road.bx - road.ax) : s.turn, id = `${place.id}/${kind}${k}`;
    const sub = yield* planSteps({ ...place, id, type: 'village', importance: kind === 'village' ? 4 : 5 }, { ...hereOn(x, z, turn, R), ...(burns() && { fate: { ...ravaged, burnt: 0.9 } }) }, R);
    keep(x, z, R * 1.5, (u, v, w, d, t) => sub.free(u - x, v - z, w, d, t));
    // Its wells, washing places and graves, inside the ground that is kept clear for it, off the road that comes by and out of its
    // gate towers, which take no ground that commons.ts knows of. Asked before the village is moved to where it belongs.
    const shared = (people && sub.commons) || [], there = shared.length ? new Walkable(sub) : null;
    const room = shared.filter((c) => Math.hypot(c.x, c.z) + THINGS[c.name].long / 2 < R * 1.5 && offRoad(x + c.x, z + c.z) > THINGS[c.name].long / 2 + 2 && spread(c).every(([u, v]) => !there!.solid(u, v, 1.5)));
    bring(x, z, sub, sub.streets);
    for (const c of room) {
      const at: Fixture = { name: sub.empty && c.name === 'washing' ? 'dry-tank' : c.name, x: x + c.x, z: z + c.z, turn: c.turn, up: 0.04 };
      details.push(...thingAt(at, people!));
      things.push(at);
    }
  }

  const strip = new Builder(rng, ground(0, 0), near.some((t) => t.run > 0) ? half : 100).ground;
  const lone = (reach: number, x: number, z: number) => {
    const b = new Builder(rng, ground(x, z), reach);
    if (burns()) { b.burning = 1; b.shells = !!ravaged?.walls; }
    return b;
  };
  const settle = (b: Builder, x: number, z: number, r: number, open = true) => { keep(x, z, r, (u, v, w, d, t) => b.ground.free(u - x, v - z, w, d, t), open); bring(x, z, b); };
  for (let k = count('manor'); k > 0; k--) { const at = find(620, 10, roads, 700, 2600); if (at) { const b = lone(620, at[0], at[1]); manor(b, kit, at[2]); settle(b, at[0], at[1], 620); } }
  for (let k = count('inn'); k > 0; k--) { const at = find(230, 12, roads, 50, 80, null, true); if (at) { const b = lone(260, at[0], at[1]); inn(b, kit, at[2]); settle(b, at[0], at[1], 230); } }
  for (let k = count('mill'); k > 0; k--) { const at = find(150, 14, rivers, 190, 230, null, true); if (at) { const b = lone(200, at[0], at[1]); mill(b, kit, at[2]); settle(b, at[0], at[1], 170); } }
  yield;
  for (const s of steads) if (s.kind === 'farm') {
    const at = homeFor(s, 300);
    if (!at) continue;
    const b = lone(560, at[0], at[1]);
    farm(b, kit, s.turn + Math.floor(rng() * 4) * (Math.PI / 2));
    settle(b, at[0], at[1], 320);
    yield;
  }
  // Houses that ran on along the road from a town's gate, the thinner the farther, with lanes running back from the
  // road where they are thickest. Gardens lie between them.
  if (level > 0) for (const t of near) if (t.run > 0) for (const l of roads) {
    yield;
    for (const [x, z, turn] of walk([[l.ax, l.az], [l.bx, l.bz]], () => 46 + 70 * rng())) {
      const far = Math.hypot(x - t.x, z - t.z) - t.r, thick = Math.exp(-far / t.run);
      if (far < 0 || far > t.run * 3) continue;
      for (const side of [-1, 1]) {
        if (rng() > 0.92 * thick) continue;
        for (let row = 0, rows = rng() < thick * 0.35 ? 2 + Math.floor(rng() * 6 * thick) : 1; row < rows; row++) {
          const off = side * (l.half + 48 + 16 * rng() + row * 74), skew = (rng() - 0.5) * 34 * Math.min(1, row), u = x - off * Math.sin(turn) + skew * Math.cos(turn), v = z + off * Math.cos(turn) + skew * Math.sin(turn);
          // Along a lane they face it, and not the road.
          const w = 30 + 32 * rng(), way = (side < 0 ? turn : turn + Math.PI) + (row ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.24;
          if (Math.abs(u) > half || Math.abs(v) > half || !taken.every((o) => Math.hypot(o.x - u, o.z - v) > o.r + 40) || !dry(u, v, 50) || BARREN.has(set.biome(u, v)) && set.biome(u, v) !== Biome.City || set.biome(u, v) === Biome.Swamp || !strip.free(u, v, w, 66, way)) continue;
          strip.take(u, v, w, 66, way);
          const b = lone(90, u, v);
          house(b, kit, kit, 0, 0, way, w, 62, rng() < 0.2 + 0.5 * thick ? 2 : 1);
          bring(u, v, b);
          if (row % 3 === 0) spots.push({ x: u, z: v, r: 130 });
        }
      }
    }
  }
  yield;
  if (once) {
    const near = (list: Stretch[]) => (rng() < 0.3 ? list : []);
    for (let k = count('left'); k > 0; k--) { const at = find(330, 12, near(roads), 200, 2500, level < 1.5 ? true : null); if (at) { const b = lone(400, at[0], at[1]); left(b, kit, at[2]); settle(b, at[0], at[1], 330, false); spots.push({ x: at[0], z: at[1], r: 90 }); } }
    for (let k = count('stones'); k > 0; k--) { const at = find(420, 16, near(rivers), 300, 2500, true); if (at) { const b = lone(480, at[0], at[1]); stones(b, at[2], WILD.has(set.biome(at[0], at[1]))); settle(b, at[0], at[1], 420, false); spots.push({ x: at[0], z: at[1], r: 150 }); } }
  }
  for (const p of parts) if (p.use !== Use.Field || !p.order) p.order = rng();
  const free: Town['free'] = (x, z, w, d, turn) => taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r || t.free(x, z, w, d, turn));
  return { radius: half, parts, details, solid: boxes({ things }), wells: wellsOf(things), insides, homes, streets, lanes, blocked: set.blocked, trees: set.trees, free, urban: false, beds: false, spots };
}

/** A point in a thing's own axes: u along it, v across. */
const axes = (turn: number) => { const c = Math.cos(turn), s = Math.sin(turn); return (u: number, v: number): [number, number] => [u * c - v * s, u * s + v * c]; };
/** A wall, fence or hedge round a rectangle. `gaps`: the share of it that is missing. */
function fence(b: Builder, mat: Mat, at: (u: number, v: number) => [number, number], turn: number, w: number, d: number, tall: number, gaps: number) {
  for (const [u, v, along, side] of [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1]]) {
    const n = Math.max(1, Math.round(along / 90)), step = along / n;
    for (let i = 0; i < n; i++) {
      if (b.rng() < gaps) continue;
      const k = (i + 0.5) * step - along / 2, [x, z] = side ? at(u, k) : at(k, v), broken = gaps > 0 ? b.between(0.4, 1) : 1;
      if (!b.set.blocked(x, z)) b.add('block', mat, Use.Field, x, z, turn + (side ? Math.PI / 2 : 0), step * (gaps > 0 ? broken : 1), tall * broken, tall > 8 ? 9 : 3);
    }
  }
}

/** A farmhouse with its barns round a yard, a kitchen garden, an orchard. Its fields are the land's own. */
function farm(b: Builder, kit: Kit, turn: number) {
  const at = axes(turn), flip = b.rng() < 0.5 ? -1 : 1, hedge = kit.fields.hedge ?? 'wood', put = (u: number, v: number, t: number, w: number, d: number, storeys: number) => { const [x, z] = at(u * flip, v); house(b, kit, kit, x, z, turn + t, w, d, storeys); b.ground.take(x, z, w, d, turn + t); };
  put(0, 0, 0, b.between(42, 51), 36, b.rng() < 0.6 ? 2 : 1);
  put(74, 42, Math.PI / 2, b.between(40, 51), 32, 1);
  if (b.rng() < 0.6) put(-4, 96, Math.PI, b.between(34, 50), 28, 1);
  if (b.rng() < 0.35) put(-64, 60, -Math.PI / 2, 26, 20, 1);
  fence(b, hedge, at, turn, 260, 240, hedge === 'leaf' ? 7 : 4, 0);
  const [gx, gz] = at(-88 * flip, -60);
  b.add('field', CROPS[0], Use.Field, gx, gz, turn, 70, 5, 90, 1, 1);
  const fruit = kindFor('fruit', b.set.trees, b.rng());
  if (b.rng() < 0.3 + kit.fields.orchards) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [x, z] = at((i * 30 + 165) * flip, j * 30 - 60); if (!b.set.blocked(x, z)) b.tree(Use.Field, x, z, 24, fruit); }
  for (let i = 0; i < 4; i++) { const [x, z] = at(b.between(-130, 130), b.between(-118, 118)); if (b.ground.free(x, z, 26, 26, 0) && !b.set.blocked(x, z)) b.tree(Use.Field, x, z, 42); }
}
/** A lord's house with two wings round a court, its stables, and an avenue to the road. */
function manor(b: Builder, kit: Kit, turn: number) {
  const at = axes(turn), put = (u: number, v: number, t: number, w: number, d: number, storeys: number) => { const [x, z] = at(u, v); house(b, kit, { body: [kit.markMat], roof: kit.markRoof }, x, z, turn + t, w, d, storeys); b.ground.take(x, z, w, d, turn + t); };
  put(0, 0, 0, 120, 39, 3); put(-72, 52, Math.PI / 2, 76, 34, 2); put(72, 52, -Math.PI / 2, 76, 34, 2); put(190, 30, Math.PI / 2, 100, 32, 1);
  fence(b, 'stone', at, turn, 560, 470, 8, 0);
  const avenue = kindFor('wild', b.set.trees, b.rng());
  for (let i = 0; i < 9; i++) for (const s of [-24, 24]) { const [x, z] = at(s, 110 + i * 42); if (!b.set.blocked(x, z)) b.tree(Use.Field, x, z, 34, avenue); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const [x, z] = at(-205 + i * 32, -150 + j * 32); if (!b.set.blocked(x, z)) b.tree(Use.Field, x, z, 26, 'fruit'); }
}
/** An inn on the road, with its stable and a paddock. */
function inn(b: Builder, kit: Kit, turn: number) {
  const at = axes(turn), put = (u: number, v: number, t: number, w: number, d: number, storeys: number) => { const [x, z] = at(u, v); house(b, kit, kit, x, z, turn + t, w, d, storeys); b.ground.take(x, z, w, d, turn + t); };
  put(0, 0, 0, 72, 40, 3); put(66, 34, Math.PI / 2, 62, 30, 1); put(-58, 40, Math.PI / 2, 36, 24, 1);
  const [x, z] = at(0, 120), around = (u: number, v: number): [number, number] => { const [p, q] = at(u, v); return [x + p, z + q]; };
  fence(b, 'wood', around, turn, 190, 110, 4, 0);
}
/** A mill at the water, with the miller's house. Its wheel is small from any way off. */
function mill(b: Builder, kit: Kit, turn: number) {
  const at = axes(turn);
  house(b, kit, kit, 0, 0, turn, 46, 38, 3); b.ground.take(0, 0, 46, 38, turn);
  const [x, z] = at(70, 16);
  house(b, kit, kit, x, z, turn, 38, 30, 1); b.ground.take(x, z, 38, 30, turn);
  b.add('wheel', 'wood', Use.Wall, ...at(0, -25), turn, 20, 20, 6, -3);
}

/** A farm that was given up: roofless walls with trees growing in them, and its field walls running on through the wood. */
function left(b: Builder, kit: Kit, turn: number) {
  const at = axes(turn), wall = kit.body.find((m) => m.startsWith('stone') || m.startsWith('wall')) ?? MOSSY;
  for (const [u, v, w, d] of [[0, 0, 52, 30], [70, 40, 30, 48], [-10, 92, 44, 26]]) {
    if (b.rng() < 0.2) continue;
    shell(b, wall, at, turn, u, v, w, d, b.between(5, 13));
    const [x, z] = at(u, v);
    b.tree(Use.Field, x, z, b.between(30, 50));
  }
  for (const [u, v] of [[-150, -60], [60, -190], [170, 150]]) { const [x, z] = at(u, v), round = (p: number, q: number): [number, number] => { const [s, t] = at(p, q); return [x + s, z + t]; }; fence(b, 'stone', round, turn, 230, 180, 3.5, 0.45); }
}
/** The four walls of a house without its roof, each broken off at its own height. */
function shell(b: Builder, mat: Mat, at: (u: number, v: number) => [number, number], turn: number, u: number, v: number, w: number, d: number, tall: number) {
  for (const [p, q, along, side] of [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1]]) {
    if (b.rng() < 0.15) continue;
    const [x, z] = at(u + p, v + q);
    b.add('block', mat, Use.Wall, x, z, turn + (side ? Math.PI / 2 : 0), along * b.between(0.55, 1), tall * b.between(0.35, 1.2), 2.6);
  }
}
/** Stone of a people long gone, half under the trees: a hall's columns on their platform, a broken tower, a paved
 *  court, or the mounds of a whole village. */
function stones(b: Builder, turn: number, wild: boolean) {
  const at = axes(turn), what = b.rng(), old = b.pick<Mat>(['whitestone', 'stone', MOSSY, MOSSY]), tree = (u: number, v: number, big: number) => { const [x, z] = at(u, v); b.tree(Use.Field, x, z, big * 1.3); };
  if (what < 0.4) { // a hall
    const n = 4 + Math.floor(b.rng() * 4), w = n * 26, d = 84;
    b.add('block', old, Use.Wall, 0, 0, turn, w + 34, 5, d + 30); b.add('block', old, Use.Wall, 0, 0, turn, w + 20, 8, d + 16);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const [x, z] = at(i * 26 - w / 2, (s * d) / 2); if (b.rng() < 0.75) b.add('tower', old, Use.Wall, x, z, turn, 7, b.rng() < 0.4 ? b.between(30, 36) : b.between(3, 24), 7, 8); }
    for (let i = 0; i < 3; i++) { const [x, z] = at(b.between(-w, w) * 0.6, b.between(-1, 1) * (d / 2 + 30)); b.add('block', old, Use.Wall, x, z, b.rng() * 3, 26, 6, 7); } // fallen ones
  } else if (what < 0.65) { // a tower
    const tall = b.between(26, 74);
    b.add('tower', old, Use.Wall, 0, 0, turn, 42, tall, 42);
    for (let i = 0; i < 4; i++) { const a = turn + 0.5 + i * 0.95; b.add('block', old, Use.Wall, 18 * Math.cos(a), 18 * Math.sin(a), a + Math.PI / 2, 17, b.between(5, 24), 5, tall); } // one side stands higher
    b.add('block', old, Use.Wall, ...at(30, 10), turn + 0.5, 30, tall * 0.25, 16);
    fence(b, old, at, turn, 210, 190, 9, 0.5);
  } else if (what < 0.85) { // a court with the stumps of its buildings
    b.add('strip', 'road', Use.Field, 0, 0, turn, 150, 2, 130, 0, 0.9);
    for (const [u, v] of [[-110, 0], [110, 0], [0, -100], [0, 100]]) shell(b, old, at, turn, u, v, 62, 48, b.between(8, 24));
    b.add('tower', old, Use.Wall, 0, 0, 0, 16, 12, 16);
  } else for (let i = 0; i < 9; i++) { const [x, z] = at(((i % 3) - 1) * 130 + b.between(-30, 30), (Math.floor(i / 3) - 1) * 120 + b.between(-30, 30)); b.add('mound', GRASS, Use.Wall, x, z, b.rng() * 6, b.between(40, 70), b.between(8, 16), b.between(34, 56)); if (i % 3 === 0) shell(b, old, (u, v) => [x + u, z + v], turn, 0, 0, 44, 30, 6); }
  for (let i = 0; i < (wild ? 9 : 4); i++) tree(b.between(-150, 150), b.between(-130, 130), b.between(28, 46));
}
