// That Ebou Dar is a city one could walk and be rowed through: its canals reach the harbour, and its streets cross them by bridges.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { at, type When } from '../../story/when';
import { lookingOn } from '../townsfolk/rounds';
import { charts } from './charts';
import { crowdsOf } from './crowds';
import { posted } from './falme';
import type { Pit } from './moat';
import { planTown, type Town } from './plan';
import { Guard } from './spot';

const TURN = charts['ebou-dar'].turn!, c = Math.cos(TURN), s = Math.sin(TURN);
/** Feet along the plan as it is written down: u towards the harbour, v down along it. */
const u = (x: number, z: number) => x * c + z * s, v = (x: number, z: number) => z * c - x * s;
const off = (x: number, z: number, { a, b }: Pit) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
/** The harbour, as far off as on the map. */
const SHORE = 12_300, wet = (x: number, z: number) => u(x, z) > SHORE + 300 * Math.sin(v(x, z) / 3000) && u(x, z) < SHORE + 8000;

const SITE = { roads: [-1.05], shore: { angle: TURN, distance: SHORE }, blocked: wet };

describe('Ebou Dar', () => {
  let t: Town, near: (x: number, z: number) => Pit[];
  beforeAll(() => {
    t = planTown({ id: 'ebou-dar', name: 'Ebou Dar', type: 'city', culture: 'altaran', region: 'altara', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, SITE);
    const cells = new Map<string, Pit[]>(), key = (x: number, z: number) => `${Math.floor(x / 200)}/${Math.floor(z / 200)}`;
    for (const p of t.pits!) { const n = Math.ceil(Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) / 50) + 1, seen = new Set<string>(); for (let i = 0; i <= n; i++) for (const dx of [-120, 0, 120]) for (const dz of [-120, 0, 120]) seen.add(key(p.a[0] + ((p.b[0] - p.a[0]) * i) / n + dx, p.a[1] + ((p.b[1] - p.a[1]) * i) / n + dz)); for (const k of seen) cells.set(k, [...cells.get(k) ?? [], p]); }
    near = (x, z) => cells.get(key(x, z)) ?? [];
  });
  const inWater = (x: number, z: number, room = 0) => near(x, z).some((p) => off(x, z, p) < p.half + room);

  it('has room for its people, and no house in a canal or in the harbour', () => {
    expect(t.homes.reduce((n, h) => n + h.count, 0)).toBeGreaterThan(35_000);
    for (const h of t.homes) {
      if (u(h.x, h.z) > SHORE + 7000) continue; // the Rahad, over the water, has canals of its own
      const ch = Math.cos(h.turn), sh = Math.sin(h.turn);
      for (const p of [-0.5, 0, 0.5]) for (const q of [-0.5, 0.5]) { const x = h.x + p * h.w * ch - q * h.d * sh, z = h.z + p * h.w * sh + q * h.d * ch; expect(inWater(x, z) || wet(x, z), `${h.x | 0} ${h.z | 0}`).toBe(false); }
    }
  });
  it('carries every street over the water by a bridge', () => {
    const spans = t.parts.filter((p) => p.shape.startsWith('altaran:canal-bridge')), shops = t.named!.find((p) => p.id === 'ebou-dar-shop-bridge');
    expect(spans.length).toBeGreaterThan(150);
    let crossed = 0;
    for (const st of t.streets) for (let i = 1; i < st.pts.length; i++) {
      const [a, b] = [st.pts[i - 1], st.pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12);
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n;
        if (u(x, z) > SHORE || !near(x, z).some((p) => off(x, z, p) < p.half - 6)) continue;
        crossed++;
        const over = spans.some((p) => { const dx = x - p.x, dz = z - p.z, e = Math.cos(p.turn), f = Math.sin(p.turn); return Math.abs(dx * e + dz * f) < p.w / 2 + 8 && Math.abs(dz * e - dx * f) < p.d / 2 + 14; }) || Math.hypot(u(x, z) + 4100, v(x, z) - 5500) < 130 || (!!shops && Math.hypot(x - shops.x, z - shops.z) < 130);
        expect(over, `a street in the water at ${u(x, z) | 0} ${v(x, z) | 0}`).toBe(true);
      }
    }
    expect(crossed).toBeGreaterThan(300);
  });
  it('lets a barge come in from the harbour to any canal', () => {
    const pits = t.pits!.filter((p) => !p.bare), seen = new Set<Pit>(pits.filter((p) => [p.a, p.b].some(([x, z]) => wet(x, z)) || u(...p.a) > 11_950 || u(...p.b) > 11_950)), todo = [...seen];
    expect(seen.size).toBeGreaterThanOrEqual(4);
    while (todo.length) { const p = todo.pop()!; for (const at of [p.a, p.b]) for (const q of near(...at)) if (!seen.has(q) && !q.bare && off(...at, q) < q.half + 3) { seen.add(q); todo.push(q); } for (const q of pits) if (!seen.has(q) && !q.bare && [q.a, q.b].some((e) => off(...e, p) < p.half + 3)) { seen.add(q); todo.push(q); } }
    expect(pits.filter((p) => !seen.has(p)).map((p) => p.a.map(Math.round)).slice(0, 5)).toEqual([]);
  });
  it('sets the palace along the whole east side of the Mol Hara, the inn across from it and the queen in the middle', () => {
    const at = (id: string) => t.named!.find((p) => p.id === id)!, palace = at('tarasin-palace'), inn = at('wandering-woman');
    expect(u(palace.x, palace.z)).toBeGreaterThan(300);
    expect(u(inn.x, inn.z)).toBeLessThan(-200);
    expect(Math.abs(v(inn.x, inn.z))).toBeLessThan(200);
    expect(Math.max(palace.w, palace.d)).toBeGreaterThan(540);
    const queen = t.parts.concat(t.details).filter((p) => Math.hypot(p.x, p.z) < 20 && p.up + p.h > 25);
    expect(queen.length).toBeGreaterThan(0);
    for (const h of t.homes) expect(Math.abs(u(h.x, h.z)) < 200 && Math.abs(v(h.x, h.z)) < 270, 'a house on the square').toBe(false);
  });
  it('sets nobles’ palaces among the houses all over the city', () => {
    const palaces = t.named!.filter((p) => ['ebou-dar-great-house', 'ebou-dar-columned-palace', 'ebou-dar-spired-palace'].includes(p.id));
    expect(palaces.length).toBeGreaterThanOrEqual(32);
    for (const p of palaces) {
      expect(inWater(p.x, p.z, 40) || wet(p.x, p.z), p.id).toBe(false);
      expect(t.homes.filter((h) => Math.hypot(h.x - p.x, h.z - p.z) < 400).length, `houses by ${p.id}`).toBeGreaterThan(3);
    }
  });
  it('gives the islands their squares, and goods to a few of them', () => {
    expect(t.parts.filter((p) => p.shape === 'strip' && p.w > 60).length).toBeGreaterThan(60);
    expect(t.markets!.length).toBeGreaterThan(5);
    expect(t.markets!.filter((m) => m.sells === 'fish')).toHaveLength(1);
  });
  it('draws the same city every time', () => {
    const again = planTown({ id: 'ebou-dar', name: 'Ebou Dar', type: 'city', culture: 'altaran', region: 'altara', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, SITE);
    expect([again.homes.length, again.parts.length, again.homes[999]]).toEqual([t.homes.length, t.parts.length, t.homes[999]]);
  });
  it('follows the story without moving a house', () => {
    const on = (now: When) => planTown({ id: 'ebou-dar', name: 'Ebou Dar', type: 'city', culture: 'altaran', region: 'altara', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, { ...SITE, now });
    const night = on(at('ACoS', 21)), held = on(at('CoT', 1)), guards = posted('ebou-dar', held.named!, at('CoT', 1), () => false)!, kinds = Array.from({ length: guards.length / 4 }, (_, i) => guards[i * 4]);
    expect(t.dances).toBeUndefined(); expect(night.dances!.length).toBeGreaterThan(10);
    for (const [x, z] of night.dances!) expect(wet(x, z) || inWater(x, z, 20), `a dance at ${x}, ${z}`).toBe(false);
    for (const o of [night, held]) expect([o.homes.length, o.homes[999]]).toEqual([t.homes.length, t.homes[999]]);
    expect(kinds.filter((k) => k === Guard.Suldam).length).toBe(4); expect(kinds.filter((k) => k === Guard.Soldier).length).toBe(12);
    expect(posted('ebou-dar', t.named!, at('ACoS', 38), () => false)).toBeUndefined();
    expect([crowdsOf(t.named, at('ACoS', 38)).length > 0, crowdsOf(t.named, at('CoT', 1)).length]).toEqual([true, 0]);
  });
  it('seats people at the races, and looking at the course', () => {
    const rows = crowdsOf(t.named), course = t.named!.find((p) => p.id === 'circuit-of-heaven')!;
    expect(rows.length / 5).toBeGreaterThan(150);
    for (let i = 0; i < rows.length; i += 5) {
      const [x, z, turn, up, long] = rows.subarray(i, i + 5);
      expect(up).toBeGreaterThan(0);
      if (Math.hypot(x - course.x, z - course.z) > 800) continue;
      const aside = (a: number, b: number) => Math.abs((b - course.z) * Math.cos(course.turn) - (a - course.x) * Math.sin(course.turn));
      expect(aside(x - 20 * Math.sin(turn), z + 20 * Math.cos(turn))).toBeLessThan(aside(x, z));
      for (const w of lookingOn(x, z, turn, long, 7)) expect(Math.hypot(w.loop.at[0] - x, w.loop.at[1] - z)).toBeLessThan(long / 2 + 2);
    }
  });
});
it('keeps every row of onlookers on its building’s ground', () => {
  for (const b of allKits.flatMap((k) => k.buildings)) for (const [x, z, , , long] of b.crowd ?? []) { expect(Math.abs(x) + long / 2, b.id).toBeLessThanOrEqual(b.ground[0] / 2); expect(Math.abs(z), b.id).toBeLessThan(b.ground[1] / 2); }
});
