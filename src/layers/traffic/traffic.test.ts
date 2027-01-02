import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import trade from '../../../world/trade.json';
import type { Line, World } from '../../contracts';
import { SHIPS } from '../../kits/ships/vessels';
import { hollow, ROUND } from '../../kits/hollow';
import { crossings } from '../roads/crossings';
import { Course } from '../water/course';
import { cutsOf } from './hulls';
import { Fishing, berths, groundAt, outNow } from './fishing';
import { fleets } from './index';
import { KINDS, SIZE, type Kind } from './kinds';
import { teamsOf } from './teams';
import { Track, atOnce, legsOf } from './track';
import { atSea, putsOut, Trips, type Pose } from './trips';

const LAP = 21900, flat = { elevFt: () => 0 }, pose = {} as Pose;
const river = (id: string, points: Line['points']): Line => ({ id, name: id, type: 'river', importance: 1, confidence: 'high', points });
const course = (id: string, points: Line['points']) => new Course(river(id, points), LAP, flat);
const stem = course('stem', [[0, 0, 300, 0.2], [0, -40, 200, 0.3], [20, -80, 100, 0.5], [20, -200, 0, 0.9]]), arm = course('arm', [[60, 0, 300, 0.15], [50, -50, 200, 0.2], [20, -80, 100, 0.25]]);
const track = new Track(atOnce(legsOf([stem, arm], [18, -190], [58, -5], LAP)), LAP);
const trips = (more = {}) => new Trips({ kind: 'spray', track, count: 12, out: 3, back: 5.5, slot: 1, seed: 0.3, ...more });
const turnOf = (a: number, b: number) => Math.abs(b - a - Math.round((b - a) / (2 * Math.PI)) * 2 * Math.PI);

describe('a track', () => {
  it('goes up one river and into the other, without a jump or a sharp corner', () => {
    expect(track.legs.map((l) => Math.sign(l.to - l.from))).toEqual([-1, -1]);
    let last = { ...track.at(0) };
    for (let d = 0.02; d <= track.length; d += 0.02) {
      const p = { ...track.at(d) };
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.03);
      expect(p.nx * last.nx + p.ny * last.ny).toBeGreaterThan(0.95);
      last = p;
    }
  });
});

describe('a vessel', () => {
  it('moves smoothly for ever: no jump, no sudden turn, never faster than its kind', () => {
    const t = trips(), at = { ...t.pose(3, 0, pose) };
    for (let s = 20; s < t.period + 100; s += 20) {
      const p = t.pose(3, s, pose), miles = Math.hypot(p.x - at.x, p.y - at.y);
      if (miles > (5.5 * 20) / 3600 * 1.35) throw new Error(`${miles * 180} mph after ${s} s`);
      if (turnOf(at.heading, p.heading) > 0.25) throw new Error(`turned ${turnOf(at.heading, p.heading)} after ${s} s`);
      Object.assign(at, p);
    }
  });
  it('is roughly where the quick look says, or it would be cut off in plain sight', () => {
    const t = trips({ taken: 60 }), close = new Track(track.legs, LAP);
    atOnce(close.ready());
    for (let time = 0; time < t.period; time += 1111) for (let i = 0; i < 12; i++) {
      const j = Math.round(t.roughly(i, time)) * 2, p = t.pose(i, time, pose);
      expect(Math.hypot(close.rough[j] - p.x, close.rough[j + 1] - p.y)).toBeLessThan(1.5);
    }
  });
  it('goes bow first and keeps to the right', () => {
    const t = trips();
    for (let i = 0; i < 12; i++) {
      const a = { ...t.pose(i, 5000, pose) }, b = t.pose(i, 5010, pose);
      if (a.way < 0.99) continue;
      expect(turnOf(a.heading, Math.atan2(b.y - a.y, b.x - a.x))).toBeLessThan(0.1);
      const p = a.course.place(a.s), left = (a.x - p.x) * -Math.sin(a.heading) + (a.y - p.y) * Math.cos(a.heading);
      if (Math.abs(a.x - 20) > 2 || a.y > -75) expect(left).toBeLessThan(0);
    }
  });
});

describe('a fleet', () => {
  it('never runs into itself, nor leaves the water', () => {
    const t = trips({ count: 40 }), at: [number, number][] = [];
    for (let time = 0; time < 2e6; time += 54321) {
      for (let i = 0; i < 40; i++) {
        const p = t.pose(i, time, pose), mid = p.course.place(p.s);
        at[i] = [p.x, p.y];
        if (!track.legs.some((l, k) => Math.abs((k ? l.from : l.to) - p.s) < 1)) expect(Math.hypot(p.x - mid.x, p.y - mid.y)).toBeLessThan(mid.halfWidth * 0.85);
        for (let j = 0; j < i; j++) expect(Math.hypot(at[j][0] - p.x, at[j][1] - p.y) * 6000).toBeGreaterThan(SIZE.spray.long);
      }
    }
  });
});

describe('boats at their nets', () => {
  const wavy = new Course({ id: 'wavy', name: '', type: 'river', importance: 5, confidence: 'high', points: [[0, 0, 300, 0.2], [6, 1.5, 290, 0.2], [12, -1.5, 280, 0.2], [18, 1.5, 270, 0.2], [30, 1.5, 260, 0.2], [60, 1.5, 200, 0.2]] }, LAP, flat), water = new Track([{ course: wavy, from: 0, to: wavy.length }], LAP);
  const moor = [{ s: 9, low: 1, high: 17, many: 40 }, { s: 40, low: 30, high: 55, many: 24 }], at = atOnce(berths(moor, () => true, (s) => groundAt(wavy, s, [{ s: 45, side: 1 }]), false, 0.4, (s, side) => { const p = wavy.place(s); return [p.x + p.nx * side * p.halfWidth, p.y + p.ny * side * p.halfWidth]; })), boats = new Fishing({ kind: 'fisher', track: water, count: at.length, out: 0, back: 0, slot: 0, seed: 0.4 }, at);
  it('lie in small groups, with long empty water between them', () => {
    const sizes = new Map<number, number>();
    for (const b of at) sizes.set(b.group, (sizes.get(b.group) ?? 0) + 1);
    expect(at.length).toBeGreaterThan(45); expect(Math.max(...sizes.values())).toBeLessThanOrEqual(6); expect(new Set(sizes.values()).size).toBeGreaterThan(2);
    const gaps = at.slice(1).map((b, i) => b.s - at[i].s);
    expect(gaps.filter((g) => g < 0.05).length).toBeGreaterThan(at.length / 3); expect(Math.max(...gaps)).toBeGreaterThan(1.2);
    // By the mouth of a stream they lie on its side, and in a bend on the outside.
    for (const b of at) if (Math.abs(b.s - 45) < 0.2) expect(b.off).toBeGreaterThan(0);
    const bend = [5, 6, 7].map((s) => groundAt(wavy, s, [])), best = bend.reduce((p, q) => (q.worth > p.worth ? q : p));
    expect(best.worth).toBeGreaterThan(groundAt(wavy, 50, []).worth + 0.15); expect(best.side).toBe(1);
  });
  it('stay out of every lane, never run into each other, and hardly move', () => {
    const one = {} as Pose, two = {} as Pose;
    for (const share of [1, 0.5, 0]) {
      boats.work.share = share;
      for (let time = 0; time < 5000; time += 50) at.forEach((_, i) => {
        const a = boats.pose(i, time, one), mid = water.at(a.s), off = Math.hypot(a.x - mid.x, a.y - mid.y) / mid.half;
        expect(off).toBeGreaterThan(0.79); expect(off).toBeLessThan(1);
        if (i) { const b = boats.pose(i - 1, time, two); expect(Math.hypot(b.x - a.x, b.y - a.y) * 6000).toBeGreaterThan(24); }
        const c = boats.pose(i, time + 1, two); expect(Math.hypot(c.x - a.x, c.y - a.y) * 6000).toBeLessThan(1);
      });
    }
  });
  it('row between the bank and the nets, however fast the hour changes', () => {
    const was = {} as Pose, is = {} as Pose, mine = new Fishing(boats.fleet, at), dt = 0.1;
    mine.work.share = 0;
    at.forEach((_, i) => { mine.row(i, 0); expect(mine.pose(i, 0, is).work).toBe(0); });
    mine.work.share = 1;
    for (const i of [0, 7, 20]) {
      mine.pose(i, 0, was);
      for (let time = dt; time < 300; time += dt) {
        mine.row(i, time); mine.pose(i, time, is);
        expect(Math.hypot(is.x - was.x, is.y - was.y) * 6000).toBeLessThan(4.5 * dt);
        expect(Math.abs(Math.atan2(Math.sin(is.heading - was.heading), Math.cos(is.heading - was.heading)))).toBeLessThan(0.6 * dt);
        Object.assign(was, is);
      }
      expect(is.work).toBe(1);
    }
  });
  it('go out most at first and last light, by night only with lanterns, and less in a hard winter', () => {
    const noon = outNow(0.8, false, 0), dawn = outNow(0.05, false, 0);
    expect(dawn).toBeGreaterThan(noon + 0.3); expect(outNow(-0.5, false, 0)).toBeLessThan(0.1); expect(outNow(-0.5, true, 0)).toBeGreaterThan(0.8);
    expect(outNow(0.8, false, 1)).toBeLessThan(noon / 2); expect(outNow(0.8, false, 1)).toBeGreaterThan(0.1);
    const out = (share: number) => { boats.work.share = share; return at.reduce((n, _, i) => n + boats.pose(i, 0, {} as Pose).work!, 0) / at.length; };
    expect(out(0.9)).toBeGreaterThan(0.75); expect(out(0.3)).toBeLessThan(0.45); expect(out(0)).toBeLessThan(0.12);
  });
});

describe('a sharp bend by a town', () => {
  it('leaves every berth room, on its inside too', () => {
    const bent = new Track(atOnce(legsOf([course('bent', [[0, 0, 300, 1.4], [0, -1.2, 290, 1.4], [1.1, -1.5, 280, 1.4], [40, -3, 0, 1.4]])], [0, 0], [40, -3], LAP)), LAP);
    for (const taken of [0, 8, 16]) {
      const t = new Trips({ kind: 'tub', track: bent, count: 40, out: 4, back: 4, slot: 1, seed: 0.3, taken }), lie: Pose[] = [];
      for (let i = 0; i < 40; i++) { const p = { ...t.pose(i, 1.8e9, {} as Pose) }; if (p.way === 0) lie.push(p); }
      expect(lie.length).toBeGreaterThan(8);
      lie.forEach((p, i) => { for (const q of lie.slice(0, i)) expect(Math.hypot(p.x - q.x, p.y - q.y) * 6000).toBeGreaterThan(200); });
    }
  });
});

describe('nothing that moves shows its inside', () => {
  // A hull is looked into from above and from close by, so a hole as large as a hand counts, unlike on a house.
  const views = [...ROUND, ...[0.3, 1, 1.9, 2.6, 3.4, 4.1, 4.9, 5.6].map((turn) => [turn, 0.25] as const)];
  const shows = (at: Float32Array) => hollow({ pos: at }, { views, ground: 0, thin: 0.02 }).area;
  it.each([...KINDS])('a %s', (kind) => { expect(shows(cutsOf(kind).hull[0].at)).toBeLessThan(0.15); });
  it.each(['wagon', 'cart', 'rider', 'peddler', 'sheep', 'geese'] as const)('a %s', (team) => { expect(shows(teamsOf(team)[0].at)).toBeLessThan(0.05); });
}, 60_000);

describe('the trade', () => {
  it('keeps routes that share water in lanes of their own', () => {
    for (const a of trade.routes) for (const b of trade.routes) {
      // Two routes that only meet end to end, or part before they meet, may use the same lanes.
      const apart = [['tar-valon-tear', 'medo-tar-valon'], ['maradon-whitebridge', 'whitebridge-illian'], ['aringill-cairhien', 'tar-valon-tear'], ['aringill-cairhien', 'medo-tar-valon'], ['tear-cairhien', 'medo-tar-valon']].some((p) => p.includes(a.id) && p.includes(b.id));
      if (a.id >= b.id || apart || !a.rivers.some((r) => b.rivers.includes(r))) continue;
      const lanes = (r: typeof a) => Object.keys(r.ships).map((_, i) => r.slot + i);
      expect(lanes(a).filter((l) => lanes(b).includes(l)), `${a.id} and ${b.id}`).toEqual([]);
    }
  });
  it('has a source or a reason for every route', () => {
    for (const r of [...trade.routes, ...trade.ferries]) { expect(r.src.length, r.id).toBeGreaterThan(0); expect(r.basis).toBe('told'); }
    for (const r of [...trade.fishing, ...trade.sea]) expect(r.basis === 'told' ? r.src.length : r.why?.length, r.id).toBeGreaterThan(0);
  });
});

describe('the shapes', () => {
  it.each([...KINDS])('a %s has both forms, ends just under the water, and is as large as its table says', (kind: Kind) => {
    const { hull, sails } = cutsOf(kind);
    for (const c of [...hull, ...(sails ?? [])]) { expect(c.at.length).toBeGreaterThan(0); expect(Math.min(...c.at.filter((_, i) => i % 3 === 1))).toBeGreaterThanOrEqual(-1.3); }
    for (const c of sails ?? []) { expect(c.yard!.every((y, i) => y >= c.at[i * 3 + 1] - 1e-3)).toBe(true); expect(c.yard!.some((y, i) => y > c.at[i * 3 + 1] + 8)).toBe(true); }
    const xs = [...hull[0].at].filter((_, i) => i % 3 === 0), zs = [...hull[1].at].filter((_, i) => i % 3 === 2 && !hull[1].sweep[(i - 2) / 3]);
    const longer = Math.max(...xs) - Math.min(...xs) - SIZE[kind].long, { rig } = SHIPS[kind] as { rig?: { sprit?: { long: number } } };
    expect(longer).toBeGreaterThan(-12); expect(longer).toBeLessThan(12 + (rig?.sprit?.long ?? 0)); // without what sticks out over the bow
    expect(Math.max(...zs) * 2).toBeGreaterThan(SHIPS[kind].hull.beam * 0.9);
    expect(hull[1].at.length).toBeLessThan(hull[0].at.length / 3);
  });
});

// On the real world, once it is baked: BAKE=public/world npx vitest run src/layers/traffic
const root = process.env.BAKE;
describe.runIf(root && existsSync(`${root}/world.json`))('on the real rivers', () => {
  it('every route and ferry finds its way, in water wide enough', () => {
    const world = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World, all = [...fleets(world, flat)].filter((t): t is Trips => t instanceof Trips), boats = [...fleets(world, flat)].filter((t) => t instanceof Fishing);
    expect(boats.length).toBeGreaterThanOrEqual(trade.fishing.length);
    const ferries = all.filter((t) => t.fleet.ferry !== undefined);
    expect(all.length - ferries.length).toBe([...trade.routes, ...trade.sea].reduce((n, r) => n + Object.keys(r.ships).length, 0));
    expect(ferries.reduce((n, t) => n + t.fleet.count, 0)).toBeGreaterThanOrEqual(trade.ferries.reduce((n, f) => n + f.boats, 0));
    for (let time = 0; time < 20000; time += 300) { // no ferry sails through another
      const at = ferries.flatMap((t) => Array.from({ length: t.fleet.count }, (_, i) => ({ ...t.pose(i, time, {} as Pose) })));
      at.forEach((p, i) => { for (const q of at.slice(0, i)) expect(Math.hypot(p.x - q.x, p.y - q.y) * 6000).toBeGreaterThan(95); });
    }
    for (const { fleet: { track, ferry }, period } of all) {
      console.log(track.legs.map((l) => `${l.from.toFixed(0)}>${l.to.toFixed(0)}`).join(' '), track.length.toFixed(1), 'miles', (period / 86400).toFixed(1), 'days there and back');
      if (ferry === undefined) for (let d = 0; d < track.length; d += 0.5) expect(track.at(d).half * 2 * 6000).toBeGreaterThan(600);
    }
    // No mast can pass a plain bridge, so no road may have one over a ship's way.
    const on = (type: string) => world.lines.filter((l) => l.type === type && l.points.length > 1).map((l) => new Course(l, LAP, flat)), legs = all.filter((t) => t.fleet.ferry === undefined).flatMap((t) => t.fleet.track.legs);
    const met = crossings(on('road'), on('river').filter((r) => legs.some((l) => l.course.line.id === r.line.id)), LAP).filter((c) => c.span * 6000 < 900 && legs.some((l) => l.course.line.id === c.river.line.id && (c.downstream - l.from) * (c.downstream - l.to) < 0));
    expect(met.filter((c) => !trade.unbridged.some((u) => u.river === c.river.line.id && u.road === c.road.line.id)).map((c) => `${c.road.line.id} over ${c.river.line.id} at ${c.x.toFixed(0)}, ${c.y.toFixed(0)}`)).toEqual([]);
  });
  it('no vessel runs into another on a river, nor at anchor off a port', () => {
    const world = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World, all = [...fleets(world, flat)].filter((t) => t instanceof Trips && t.fleet.ferry === undefined) as Trips[], met: string[] = [];
    for (let n = 0; n < 40; n++) {
      const cells = new Map<string, { x: number; y: number; who: string; long: number; sea: boolean }[]>();
      for (const t of all) for (let i = 0; i < t.fleet.count; i++) {
        const { x, y, way, course } = t.pose(i, 1.8e9 + n * 98765, pose), one = { x, y, who: `${t.fleet.kind} ${i}/${t.fleet.slot} at ${x.toFixed(1)}, ${y.toFixed(1)}`, long: SIZE[t.fleet.kind].beam, sea: way > 0 && course.line.name === '' };
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of cells.get(`${Math.floor(x * 10) + a},${Math.floor(y * 10) + b}`) ?? []) if (!(one.sea && o.sea) && Math.hypot(o.x - x, o.y - y) * 6000 < (o.long + one.long) / 2 + 6) met.push(`${one.who} and ${o.who}`);
        const key = `${Math.floor(x * 10)},${Math.floor(y * 10)}`; cells.set(key, [...(cells.get(key) ?? []), one]);
      }
    }
    expect(met).toEqual([]);
  });
});
it('keeps most ships in harbour in the winter storms, and none in fair weather', () => {
  const seeds = Array.from({ length: 200 }, (_, i) => i / 200), out = (gale: number) => seeds.reduce((n, s) => n + putsOut(s, gale), 0) / seeds.length;
  for (const s of seeds) expect(putsOut(s, 0)).toBe(1);
  expect(out(1)).toBeGreaterThan(0.2); expect(out(1)).toBeLessThan(0.35);
  expect(out(0.5)).toBeGreaterThan(out(1));
});
it('leaves ships on rivers and in their berths alone', () => {
  expect(atSea({ sea: stem }, { way: 1, course: arm, s: 5 })).toBe(0);
  expect(atSea({ sea: stem }, { way: 0, course: stem, s: 5 })).toBe(0);
  expect(atSea({ sea: stem }, { way: 1, course: stem, s: 5 })).toBe(1);
  expect(atSea({}, { way: 1, course: stem, s: 5 })).toBe(0);
  expect(atSea({ sea: true }, { way: 0, course: arm, s: 0 })).toBe(1);
});
