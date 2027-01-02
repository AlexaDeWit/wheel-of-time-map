// What a neighbourhood shares: its wells, and the places where it washes. The books show people with buckets at wells in
// hamlets (CoT 16), on a village green (TGH 29), down the street from an inn in Cairhien (TGH 30) and all over Eianrod (TFoH
// 30), and never say how many there were. One parish well in Essex served nineteen houses, by the account that
// kits/streets/people.ts names. A city's houses have yards, and some of those a well of their own, so there it is fewer.
// The dead are buried at the edge, in graveyards like those of Ebou Dar (CoT 1). Carved boards mark old graves in the Two
// Rivers (TSR 40). In the Borderlands the earth takes them unclothed and without a coffin (TGH 10), so nothing is set up there.
// Pure, like plan.ts.
import { Way } from '../../core/ways';
import { WAYS, type People, type Ways } from '../../kits/streets/people';
import { THINGS, type Thing, type ThingName } from '../../kits/streets/things';
import { walk, type P2 } from './basics';
import { inRing, over, toLine, toRing } from './grown';
import type { Home, Town } from './plan';
import { seeded } from './random';

export interface Common { name: ThingName; x: number; z: number; turn: number }
/** Houses to a well in a village, and in a town. */
const SHARE = [30, 70] as const, WASH = 420;
/** Feet of room round each. */
export const ROOM = 9;
/** So near to water a washing place is fed by it. */
const NEAR = 110;
/** Towns that the books give other water: fountains at every corner in Tar Valon (TDR 11), and in Malden an aqueduct that fills a
 *  great cistern with pumps, where washing is done too (CoT 9). */
export const WATERED: ReadonlySet<string> = new Set(['tar-valon', 'malden']);
/** Points all over the ground that a thing takes, so close together that no house falls between them. */
export function spread({ name, x, z, turn }: Common): P2[] {
  const { long, deep } = THINGS[name] as Thing, c = Math.cos(turn), s = Math.sin(turn);
  return [-0.5, -0.25, 0, 0.25, 0.5].flatMap((u) => [-0.5, 0, 0.5].map((v): P2 => [x + u * long * c - v * deep * s, z + u * long * s + v * deep * c]));
}
/** The houses themselves, which reach a little beyond the ground that the plan marks for them. */
class Houses {
  private static readonly CELL = 90;
  private readonly cells = new Map<number, Home[]>();
  *fill(homes: readonly Home[]): Generator<void, this> {
    const { CELL } = Houses;
    for (const [i, h] of homes.entries()) {
      if (i % 2000 === 1999) yield;
      const r = Math.hypot(h.w, h.d) / 2 + 2;
      for (let a = Math.floor((h.x - r) / CELL); a <= Math.floor((h.x + r) / CELL); a++) for (let b = Math.floor((h.z - r) / CELL); b <= Math.floor((h.z + r) / CELL); b++) { const k = a * 65536 + b, c = this.cells.get(k); if (c) c.push(h); else this.cells.set(k, [h]); }
    }
    return this;
  }
  /** Is this in a house, or within `room` feet of one? They stand along the front of their plots, as in spot.ts. */
  at(x: number, z: number, room: number): boolean {
    return !!this.cells.get(Math.floor(x / Houses.CELL) * 65536 + Math.floor(z / Houses.CELL))?.some((h) => { const c = Math.cos(h.turn), s = Math.sin(h.turn), v = (h.d - h.deep) / 2, a = x - h.x + v * s, b = z - h.z - v * c; return Math.hypot(Math.max(0, Math.abs(a * c + b * s) - h.w / 2), Math.max(0, Math.abs(b * c - a * s) - h.deep / 2)) < room; });
  }
}

/** Lines on the ground, such as streets, to ask which of them lies near a point. */
class Lines {
  private static readonly CELL = 80;
  private readonly cells = new Map<number, number[]>();
  private readonly of: [P2, P2, number][] = [];
  /** `reach`: feet beyond their sides that will be asked about, at the most. */
  constructor(private readonly reach: number) {}
  *fill(lines: readonly { pts: P2[]; width: number }[]): Generator<void, this> {
    const { CELL } = Lines;
    let n = 0;
    for (const { pts, width } of lines) for (let i = 1; i < pts.length; i++) {
      if (++n % 600 === 0) yield;
      const a = pts[i - 1], b = pts[i], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / CELL) || 1, r = Math.ceil((width / 2 + this.reach) / CELL), id = this.of.push([a, b, width / 2]) - 1;
      for (let k = 0; k <= steps; k++) {
        const x = Math.floor((a[0] + ((b[0] - a[0]) * k) / steps) / CELL), z = Math.floor((a[1] + ((b[1] - a[1]) * k) / steps) / CELL);
        for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) { const key = (x + u) * 65536 + z + v, c = this.cells.get(key); if (!c) this.cells.set(key, [id]); else if (c[c.length - 1] !== id) c.push(id); }
      }
    }
    return this;
  }
  near(x: number, z: number, more: number): boolean {
    return !!this.cells.get(Math.floor(x / Lines.CELL) * 65536 + Math.floor(z / Lines.CELL))?.some((id) => { const [a, b, half] = this.of[id]; return toLine(a, b, x, z) < half + more; });
  }
}

/** Directions that the edge of a town is measured in. */
const WAYS_OUT = 120;
/** Finds room for them beside the streets, and on the green of a village. `take` marks the ground, so that nothing else is put there. */
export function* commons(town: Pick<Town, 'streets' | 'lanes' | 'homes' | 'markets' | 'parts' | 'free' | 'blocked'>, radius: number, roads: readonly number[], people: People, village: boolean, seed: number, take: (c: Common, long: number, deep: number) => void): Generator<void, Common[]> {
  const out: Common[] = [], rng = seeded(seed), houses = town.homes.reduce((n, h) => n + h.count, 0), of: Ways = WAYS[people];
  if (houses < 8) return out;
  const built = yield* new Houses().fill(town.homes), ways = yield* new Lines(3).fill([...town.streets, ...town.lanes.filter((l) => l.width < 400 && l.way !== Way.Plots)]), water = yield* new Lines(NEAR).fill(town.lanes.filter((l) => l.way === Way.Water));
  yield;
  const kinds = of.wells ?? ['well'];
  /** All of it on dry ground, off the streets and a little way from whatever is built. `green`: on ground that the market has taken. */
  const fits = (at: Common, green = false) => {
    const { long, deep } = THINGS[at.name] as Thing;
    return (green || town.free(at.x, at.z, long + ROOM, deep + ROOM, at.turn)) && spread(at).every(([px, pz]) => !town.blocked(px, pz) && !built.at(px, pz, 2) && !ways.near(px, pz, 0.8) && (green || !town.markets?.some((m) => inRing(m.ring, px, pz))));
  };
  const wells = Math.max(1, Math.round(houses / SHARE[+!village])), tanks = houses < 40 ? 0 : Math.max(1, Math.round(houses / WASH)), apart = Math.max(170, 0.7 * Math.sqrt((Math.PI * radius ** 2) / wells));
  const kind = (): ThingName => (village && rng() < 0.45 ? 'sweep-well' : kinds[Math.floor(rng() * kinds.length)]);
  const cell = (x: number, z: number) => Math.floor(x / apart) * 65536 + Math.floor(z / apart), by = new Map<number, Common[]>();
  /** Two wells stand well apart, and so do two tanks. A tank may be nearer to a well. */
  const lonely = ({ name, x, z }: Common) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (by.get(cell(x + i * apart, z + j * apart))?.some((o) => Math.hypot(o.x - x, o.z - z) < ((o.name === 'washing') === (name === 'washing') ? apart : 101))) return false; return true; };
  const keep = (c: Common) => { const { long, deep } = THINGS[c.name] as Thing, k = cell(c.x, c.z); out.push(c); (by.get(k) ?? by.set(k, []).get(k)!).push(c); take(c, long + ROOM, deep + ROOM); };
  // The first of a village is on its green, clear of whatever stands there already.
  const green = village ? town.markets?.[0] : undefined;
  if (green) {
    const name = kind(), { long } = THINGS[name] as Thing, there = town.parts.filter((p) => p.shape !== 'floor' && p.up < 12 && Math.hypot(p.x - green.ring[0][0], p.z - green.ring[0][1]) < 600);
    const spots = [...over(green.ring, 9)].filter(([x, z]) => toRing(green.ring, x, z) > long / 2 + 6 && there.every((p) => Math.hypot(p.x - x, p.z - z) > Math.hypot(p.w, p.d) / 2 + long / 2 + 2)).map(([x, z]): Common => ({ name, x, z, turn: green.turn })).filter((c) => fits(c, true));
    if (spots.length) keep(spots[Math.floor(rng() * spots.length)]);
  }
  yield;
  // The others where a street has room beside it. They are looked for in no order, so that they come to stand all over town.
  const streets = town.streets.filter((s) => !s.canal && s.pts.length > 1).map((s) => ({ s, by: rng() })).sort((a, b) => a.by - b.by).map(({ s }) => s);
  let n = 0;
  /** One place after another beside a street, on either side and `back` feet from its edge. */
  function* beside(step: number, back = 2): Generator<(name: ThingName) => Common> {
    for (const st of streets) for (const [x0, z0, along] of walk(st.pts, () => step * (0.5 + rng()))) {
      const side = rng() < 0.5 ? -1 : 1;
      yield (name) => { const off = side * (st.width / 2 + (THINGS[name] as Thing).deep / 2 + back); return { name, x: x0 - off * Math.sin(along), z: z0 + off * Math.cos(along), turn: side < 0 ? along : along + Math.PI }; };
    }
  }
  // A washing place goes by the water. Where there is none, a spring feeds it.
  const damp = ({ x, z }: Common) => water.near(x, z, NEAR) || [[NEAR, 0], [-NEAR, 0], [0, NEAR], [0, -NEAR]].some(([u, v]) => town.blocked(x + u, z + v)), dry: Common[] = [];
  let wash = tanks, shore = false;
  // Close by the street if there's room, and if not, a little way behind it.
  for (const back of [2, 12, 30, 55]) for (const at of wash > dry.length || (wash && shore) ? beside(back > 2 ? 60 : 150, back) : []) {
    if (!wash) break;
    if (++n % 80 === 0) yield;
    const c = at('washing'), by = damp(c);
    shore ||= by;
    if ((!by && dry.length >= tanks * 4) || !lonely(c) || !fits(c)) continue;
    if (by) { keep(c); wash--; } else dry.push(c);
  }
  for (const c of dry) if (wash > 0 && lonely(c)) { keep(c); wash--; }
  let left = wells - out.filter((c) => c.name !== 'washing').length;
  for (const at of beside(100)) {
    if (left <= 0) break;
    if (++n % 80 === 0) yield;
    const c = at(kind());
    if (lonely(c) && fits(c)) { keep(c); left--; }
  }
  // The dead lie just outside the last houses and any wall, near a road out of town if there is room there, and otherwise wherever there is.
  const yards = houses < 20 ? 0 : Math.min(5, 1 + Math.floor(houses / 3000));
  if (!yards) return out;
  const name: ThingName = of.bare ? 'bare-graves' : village ? 'graves' : 'stone-graves', first = Math.floor(rng() * roads.length), side = rng() < 0.5 ? -1 : 1;
  // How far the town reaches each way, and the gate towers and other great pieces near its rim, which take no ground of their own.
  const rim = new Array<number>(WAYS_OUT).fill(radius * 0.8), stands: Town['parts'] = [], way = (a: number) => (((Math.round((a / Math.PI / 2) * WAYS_OUT) % WAYS_OUT) + WAYS_OUT) % WAYS_OUT);
  const reach = (x: number, z: number, half: number) => { const far = Math.hypot(x, z) + half, a = Math.atan2(z, x), wide = Math.ceil((Math.atan2(half + 60, far) / Math.PI / 2) * WAYS_OUT); for (let i = -wide; i <= wide; i++) { const k = (way(a) + i + WAYS_OUT) % WAYS_OUT; rim[k] = Math.max(rim[k], far); } };
  for (const h of town.homes) { if (++n % 2000 === 0) yield; if (Math.hypot(h.x, h.z) > radius * 0.7) reach(h.x, h.z, Math.hypot(h.w, h.d) / 2); }
  for (const p of town.parts) {
    if (++n % 2000 === 0) yield;
    const far = Math.hypot(p.x, p.z), half = Math.hypot(p.w, p.d) / 2;
    if (p.h > 3 && far + half > radius * 0.75) { stands.push(p); if (far < radius * 1.15) reach(p.x, p.z, half); }
  }
  for (let k = 0; k < yards; k++) search: for (const [least, most] of [[0.1, 0.5], [0.5, Math.PI]] as const) for (let more = 50; more < 400; more += 50) for (let off = least; off < most; off += 0.1) for (const s of [side, -side]) {
    if (++n % 80 === 0) yield;
    const a = (roads[(first + k) % roads.length] ?? k) + s * off, far = rim[way(a)] + more, x = far * Math.cos(a), z = far * Math.sin(a), c: Common = { name, x, z, turn: Math.atan2(x, -z) };
    if (!town.free(x, z, 100, 78, c.turn) || !fits(c) || stands.some((p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(p.w, p.d) / 2 + 48)) continue;
    keep(c); break search;
  }
  return out;
}
