import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import trade from '../../../world/trade.json';
import { FEET_PER_MILE, type World } from '../../contracts';
import { crossings } from '../roads/crossings';
import { Course } from '../water/course';
import { Round, SORTS, VERGE, caravan, gone, spread, train, type Party, type SortName, type Stand } from './rounds';
import { PACES, Timetable, type Spot } from './timetable';
import { wayfarers } from './stretches';
import { LAMP, LONG, RIDERS, TEAMS, WHEEL, cartOr, riderOf } from './rigs';
import { KINDS, hookOf } from './kinds';
import { cutsOf } from './hulls';
import { teamsOf } from './teams';

const flat = { elevFt: () => 0 }, a = {} as Stand, b = {} as Stand;
const road = new Course({ id: 'r', name: 'r', type: 'road', importance: 1, confidence: 'high', points: [[0, 0, 0, 0.008], [6, 1, 0, 0.008], [10, -2, 0, 0.008], [20, 0, 0, 0.008]] }, 21900, flat);
const round = (sort: SortName) => new Round(road, 2, 18, SORTS[sort]);

describe('a round', () => {
  it.each(['trains', 'riders', 'carts'] as const)('has no jump, and %s keep one pace all the way', (sort) => {
    const r = round(sort), step = 20 / FEET_PER_MILE;
    for (let d = 0; d < r.length + 1; d += step) {
      const p = r.at(d, 0, a), q = r.at(d + step, 0, b), went = Math.hypot(q.x - p.x, q.y - p.y) * FEET_PER_MILE;
      if (went < 17 || went > 23) throw new Error(`${went} ft instead of 20 at ${d}`);
    }
  });
  it('keeps to the right on the way out', () => {
    const p = round('trains').at(6, 0, a), m = road.place(p.s);
    expect((p.x - m.x) * m.nx + (p.y - m.y) * m.ny).toBeLessThan(0);
  });
  it('keeps everybody clear of everybody else on the road, and trains and riders on a 34 ft bridge', () => {
    // What each takes up across, in feet left of its middle as it goes: a cart's driver walks on its right.
    const wide = { wagon: [-3.75, 3.75], rider: [-1.45, 1.45], cart: [-5.2, 3.4], home: [-4.5, 5.85] }, sides: { name: string; lo: number; hi: number }[] = [];
    for (const sort of ['trains', 'homes', 'riders', 'carts'] as const) for (const k of [0, 1] as const) {
      const members = sort === 'carts' ? [{ team: 'cart' as const, aside: 0 }] : sort === 'homes' ? caravan(3, 0.4).members : train(sort === 'trains' ? 3 : 0, sort === 'trains' ? 4 : 2, 0.4).members, on = k ? -1 : 1, all = members.flatMap(({ team, aside }) => wide[team.startsWith('home') ? 'home' : team as 'cart'].map((v: number) => SORTS[sort === 'homes' ? 'trains' : sort].on[k] + on * (v + aside)));
      sides.push({ name: `${sort} ${k}`, lo: Math.min(...all), hi: Math.max(...all) });
    }
    sides.sort((p, q) => p.lo - q.lo);
    // Merchants' trains and caravans follow each other in one lane, so those two never meet.
    const lane = (name: string) => name.replace('homes', 'trains');
    for (let i = 1; i < sides.length; i++) if (lane(sides[i].name) !== lane(sides[i - 1].name)) expect(sides[i].lo, `${sides[i - 1].name} and ${sides[i].name}`).toBeGreaterThan(sides[i - 1].hi);
    for (const { name, lo, hi } of sides) { const far = Math.max(-lo, hi); expect(far, name).toBeLessThan(VERGE); if (!name.startsWith('carts')) expect(far, name).toBeLessThan(17); }
  });
  it('lets the Tuatha\'an walk between their wagons, never through one, and as fast as they roll', () => {
    for (let k = 0; k < 60; k++) {
      const { members, foot, long } = caravan(7 + (k % 16), k / 60);
      expect(members.every(({ team }, i) => (i === 0) === (team === 'home-a' || team === 'home-b'))).toBe(true);
      for (const f of foot) { expect(f.behind).toBeLessThan(long); expect(Math.abs(f.aside)).toBeLessThan(4); for (const m of members) expect(Math.abs(f.behind - m.behind)).toBeGreaterThan(LONG[m.team] / 2 + 2); }
      for (let i = 0; i < foot.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(foot[i].behind - foot[j].behind, foot[i].aside - foot[j].aside)).toBeGreaterThan(1.9);
    }
  });
  it('keeps two abreast at the same distance, round the turns too', () => {
    const r = round('trains');
    for (let d = 0; d < r.length; d += 0.001) { const p = r.at(d, 1.8, a), q = r.at(d, -1.8, b); expect(Math.abs(Math.hypot(p.x - q.x, p.y - q.y) * FEET_PER_MILE - 3.6)).toBeLessThan(0.4); }
  });
  it('never drives one party into the next', () => {
    const r = round('trains'), all = spread(r, 'trains', 5, 0.3, (v) => train(12, 6, v)).sort((p, q) => p.phase - q.phase);
    all.forEach((p, i) => { const next = all[(i + 1) % 5], gap = ((next.phase - p.phase + 1) % 1) * r.length * FEET_PER_MILE; expect(gap).toBeGreaterThan(next.long); });
  });
});

describe('the shapes', () => {
  it.each(TEAMS)('a %s stands on the road, is as long as it says, and grows lighter', (team) => {
    const [rich, plain] = teamsOf(team);
    for (const { at, move, dye } of [rich, plain]) {
      const axis = (k: number) => Array.from(at).filter((_, i) => i % 3 === k), xs = axis(0), ys = axis(1);
      const span = (v: number[]) => [v.reduce((p, q) => Math.min(p, q)), v.reduce((p, q) => Math.max(p, q))];
      expect(Math.abs(span(ys)[0])).toBeLessThan(0.3);
      expect(span(xs)[1] - span(xs)[0]).toBeGreaterThan(LONG[team] * 0.75);
      expect(span(xs)[1] - span(xs)[0]).toBeLessThan(LONG[team] * 1.25);
      expect(move.length).toBe(at.length); expect(dye.length).toBe(at.length / 3);
      for (let i = 0; i < move.length; i += 3) if (move[i] === 2) expect(move[i + 2]).toBeGreaterThanOrEqual(WHEEL - 1e-5);
    }
    expect(plain.at.length).toBeLessThan(rich.at.length / 2.5);
  });
});

/** Feet from a point to the nearest corner of a shape. */
const near = (at: Float32Array, [x, y, z]: readonly number[], which = (_: number) => true) => { let n = Infinity; for (let i = 0; i < at.length; i += 3) if (which(i)) n = Math.min(n, Math.hypot(at[i] - x, at[i + 1] - y, at[i + 2] - z)); return n; };
describe('lanterns and riders', () => {
  it('hang every lantern from something', () => {
    for (const team of TEAMS) if (LAMP[team]) expect(near(teamsOf(team)[0].at, LAMP[team]), team).toBeLessThan(0.15);
    for (const kind of KINDS) { const { x, y } = hookOf(kind); expect(near(cutsOf(kind).hull[0].at, [x, y, 0]), kind).toBeLessThan(0.25); }
  });
  it('give with the gait, but keep the feet in the stirrups and the hands still', () => {
    for (const team of RIDERS) {
      const { at, move } = teamsOf(team)[0], body = (i: number) => move[i] === 3, far = (i: number) => Math.hypot(move[i + 1], move[i + 2]);
      let head = 0, foot = 0;
      for (let i = 0; i < at.length; i += 3) if (body(i)) { if (at[i + 1] > 8.2) head = Math.max(head, far(i)); if (at[i + 1] < 4) foot = Math.max(foot, far(i)); }
      expect(head, team).toBeGreaterThan(0.05); expect(head, team).toBeLessThan(0.4); expect(foot, team).toBeLessThan(0.02);
      expect(near(at, [1.25, 6.85, 0], body), team).toBeLessThan(0.45);
    }
  });
  it('dress riders alike for the same seed, and in every dress', () => { expect(new Set(Array.from({ length: 50 }, (_, i) => riderOf(i / 50))).size).toBe(RIDERS.length); expect(TEAMS).toContain(riderOf(1)); });
});

const dir = process.env.BAKE;
describe.runIf(dir && existsSync(`${dir}/world.json`))('on the roads of the world', () => {
  const world = (dir && existsSync(`${dir}/world.json`) ? JSON.parse(readFileSync(`${dir}/world.json`, 'utf8')) : { lines: [] }) as World, all: Party[] = [], tables: Timetable[] = [];
  it('works itself out in small steps', () => {
    let steps = 0;
    const work = wayfarers(world, flat);
    for (;;) { const { value, done } = work.next(); steps++; if (done) break; if (value instanceof Timetable) tables.push(value); else if (value) all.push(...value); }
    expect(steps).toBeGreaterThan(1500);
    const seen = new Set([...all.map((p) => p.round.road.line.id), ...tables.map((t) => t.office.road.line.id)]);
    for (const r of trade.roads) expect(seen.has(r.id), r.id).toBe(true);
  });
  it('keeps out of wide water', () => {
    const wide = world.lines.filter((l) => l.type === 'river').flatMap((l) => l.points.filter((p) => p[3] > 0.15));
    for (const r of new Set(all.map((p) => p.round))) if (!r.gone) for (let s = r.from; s < r.to; s += 0.2) { const p = r.road.place(s); for (const w of wide) if (Math.abs(w[0] - p.x) < 1 && Math.hypot(w[0] - p.x, w[1] - p.y) < w[3] / 2) throw new Error(`${r.road.line.id} in water at ${s.toFixed(1)}`); }
  });
  it('goes over every bridge between its sides', () => {
    const rivers = world.lines.filter((l) => l.type === 'river').map((l) => new Course(l, 21900, flat)), rounds = [...new Set(all.map((p) => p.round))].filter((r) => !r.gone);
    let n = 0;
    for (const road of new Set(rounds.map((r) => r.road))) for (const c of crossings([road], rivers, 21900)) if (rounds.some((r) => r.road === road && c.along > r.from && c.along < r.to)) {
      n++;
      for (const e of [-1, 0, 1]) { const p = road.place(c.along + (e * c.span) / 2), off = Math.abs((p.x - c.x) * c.dy - (p.y - c.y) * c.dx) * FEET_PER_MILE; expect(off, `${road.line.id} over ${c.river.line.id}`).toBeLessThan(9); console.log(off); }
    }
    expect(n).toBeGreaterThan(2);
  });
  it('has room to turn: no tree or house stands where anyone rides', () => {
    const cells = new Map<string, number[][]>(), key = (x: number, y: number) => `${Math.round(x)},${Math.round(y)}`;
    for (const f of world.clearings!) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const k = key(f[0] + i, f[1] + j); cells.set(k, [...(cells.get(k) ?? []), f]); }
    for (const r of new Set(all.map((p) => p.round))) for (let d = 0; d < r.length; d += 0.004) {
      const q = r.at(d, 0, a), m = r.middle(d, b);
      if (Math.hypot(q.x - m.x, q.y - m.y) * FEET_PER_MILE < 38) continue;
      if (!cells.get(key(q.x, q.y))?.some(([x, y, far]) => Math.hypot(q.x - x, q.y - y) < far)) throw new Error(`${r.road.line.id} at ${q.s}, ${Math.hypot(q.x - m.x, q.y - m.y) * FEET_PER_MILE} ft off`);
    }
  }, 20_000);
  it('has nobody on foot in the way of a wagon, a horse or a cart', () => {
    const near = { at: {} as Spot }, size = (team: string) => (team === 'rider' ? 2.2 : 5.5);
    let n = 0;
    for (const time of [1.8e9, 1.8e9 + 4321, 1.8e9 + 98765]) {
      const cells = new Map<string, { x: number; y: number; r: number; what: string }[]>(), key = (x: number, y: number) => `${Math.floor(x * 60)},${Math.floor(y * 60)}`;
      const put = (x: number, y: number, r: number, what: string) => { const k = key(x, y), c = cells.get(k), one = { x, y, r, what }; if (c) c.push(one); else cells.set(k, [one]); };
      for (const p of all) for (const m of p.members) { const q = p.round.at(gone(p, time) - m.behind / FEET_PER_MILE, m.aside, a); put(q.x, q.y, size(m.team) / 2, `${p.sort} ${p.round.road.line.id} ${q.s}`); }
      const foot: { x: number; y: number; what: string }[] = [];
      for (const t of tables) t.visit(time, -1, 1e4, 0, (trip) => { const q = t.at(trip, 0, 0, near.at), cart = t.office.pace === PACES.carts; if (cart) put(q.x, q.y, size('cart') / 2, `cart ${t.office.road.line.id} ${q.s}`); else foot.push({ x: q.x, y: q.y, what: `walker ${t.office.road.line.id} ${q.s} ${t.office.pace.out}` }); });
      n += foot.length;
      const hits: string[] = [];
      for (const f of foot) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of cells.get(key(f.x + i / 60, f.y + j / 60)) ?? []) if (Math.hypot(o.x - f.x, o.y - f.y) * FEET_PER_MILE < o.r + 0.6) hits.push(`${f.what} in ${o.what}`);
      expect(hits).toEqual([]);
    }
    expect(n).toBeGreaterThan(30_000);
  }, 30_000);
  it('sends out flocks and peddlers among the carts, in the lane of a cart', () => {
    const seen: Record<string, number> = {};
    for (const t of tables) if (t.office.pace === PACES.carts) t.visit(1.8e9, -1, 1e4, 0, (trip) => { const k = cartOr(trip, t.office); seen[k] = (seen[k] ?? 0) + 1; });
    const all = Object.values(seen).reduce((p, q) => p + q, 0), { sheep, geese, peddlers } = trade.busy.among;
    for (const [k, share] of [['sheep', sheep], ['geese', geese], ['peddler', peddlers]] as const) expect(Math.abs(seen[k] / all - share), k).toBeLessThan(0.02);
    for (const k of ['sheep', 'geese', 'peddler'] as const) { const z = Array.from(teamsOf(k)[0].at).filter((_, i) => i % 3 === 2); expect(z.reduce((p, q) => Math.max(p, Math.abs(q)), 0)).toBeLessThan(3.6); }
  });
  it('never has two in one place', () => {
    for (const time of Array.from({ length: 40 }, (_, i) => 1.8e9 + i * 5432.1)) {
      const cells = new Map<string, { x: number; y: number; id: string; team: string }[]>();
      let met = 0, n = 0;
      for (const p of all) for (const m of p.members) {
        const q = p.round.at(gone(p, time) - m.behind / FEET_PER_MILE, m.aside, a), k = (i = 0, j = 0) => `${Math.floor(q.x * 100) + i},${Math.floor(q.y * 100) + j}`; n++;
        for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of cells.get(k(i, j)) ?? []) if (Math.hypot(o.x - q.x, o.y - q.y) * FEET_PER_MILE < 3.3) { met++; console.log(o.id, o.team, p.round.road.line.id, m.team); }
        const c = cells.get(k()), one = { x: q.x, y: q.y, id: p.round.road.line.id, team: m.team }; if (c) c.push(one); else cells.set(k(), [one]);
      }
      expect(n).toBeGreaterThan(1000); expect(met).toBe(0);
    }
  });
});
