import { describe, expect, it } from 'vitest';
import { EYE } from '../../kits/rooms';
import { LEVEL, R } from '../../kits/ogier/ways';
import { BRIDGES, GATES, GATE_AT, ground, ISLANDS, island, RAMPS, regions, SIGNS, SPAN, spotBy, whereIs } from './net';

const key = (x: number, z: number, y: number) => `${Math.round(x / 2)},${Math.round(z / 2)},${Math.round(y / 8)}`;
/** Everywhere that somebody can walk to from a point, in steps of 2 feet, and the floor there. */
function walk(x: number, z: number, y: number) {
  const seen = new Map([[key(x, z, y), y]]), line: [number, number, number][] = [[x, z, y]], on = new Set<string>();
  for (const [ax, az, ay] of line) {
    const w = whereIs(ax, az, ay); if (w && 'on' in w) on.add(w.on);
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const f = ground(ax + dx, az + dz, ay + EYE, ay); if (!f?.free) continue; const k = key(ax + dx, az + dz, f.floor); if (!seen.has(k)) { seen.set(k, f.floor); line.push([ax + dx, az + dz, f.floor]); } }
  }
  return { on, line };
}
describe('the Ways', () => {
  const [x, z, , y] = spotBy('tear-waygate'), all = walk(x, z, y!);
  it('lead from any gate to every island', () => { expect([...all.on].sort()).toEqual(ISLANDS.map((i) => i.id).sort()); });
  it('bring one before each gate, and through it only when it is open', () => {
    for (const g of GATES) {
      const [sx, sz, turn, sy] = spotBy(g.gate.place), at = (k: number) => [sx - Math.sin(turn) * k, sz + Math.cos(turn) * k] as const;
      for (let k = 0; k < 40; k++) expect(ground(...at(k), sy! + EYE, sy)?.free, `${g.id} ${k}`).toBe(true);
      expect(ground(...at(43), sy! + EYE, sy)?.free).toBe(false);
      for (let k = 0; k < 45; k++) expect(ground(...at(k), sy! + EYE, sy, { place: g.gate.place, w: 12 })?.free).toBe(true);
      expect(ground(...at(43), sy! + EYE, sy, { place: g.gate.place, w: 12 })?.out).toBe(true);
    }
  });
  it('let nobody step off an edge', () => {
    for (const [ax, az, ay] of all.line) for (const [dx, dz] of [[2, 0], [0, 2]]) { const f = ground(ax + dx, az + dz, ay + EYE, ay); if (f?.free) expect(Math.abs(f.floor - ay)).toBeLessThan(2.6); }
    expect(ground(0, R + 1, EYE, 0)?.free ?? false).toBe(false);
  });
  it('leave room overhead wherever one walks', () => { for (const [ax, az, ay] of all.line) expect(ground(ax, az, ay + EYE, ay)!.top - ay).toBeGreaterThan(6); });
  it('can’t be crossed where a bridge has fallen', () => {
    for (const b of BRIDGES.filter((q) => q.broken)) { const p = island(b.from), q = island(b.to), s = SPAN[0] + 0.5 * (b.broken![0] + b.broken![1]) * (SPAN[1] - SPAN[0]), t = s / Math.hypot(q.x - p.x, q.z - p.z); expect(ground(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, EYE, 0)).toBeNull(); }
  });
  it('bring a ramp out right over where it began', () => { for (const r of RAMPS) { const p = island(r.from), q = island(r.to); expect([q.x, q.z, q.y - p.y]).toEqual([p.x, p.z, LEVEL]); } });
  it('say at each bridge and ramp where it goes, and name every gate at every island', () => {
    const name = regions((p) => p.replace('-waygate', ''));
    for (const i of ISLANDS) { const told = SIGNS.filter((s) => s.y === i.y && Math.hypot(s.x - i.x, s.z - i.z) < R).map((s) => name.way(i.id, s.to)).join("; ") + name.island(i.id); for (const g of GATES) expect(told.includes(g.gate.place.replace('-waygate', '')), `${g.gate.place} from ${i.id}: ${told}`).toBe(true); }
    for (const s of SIGNS) { const i = ISLANDS.find((o) => o.y === s.y && Math.hypot(s.x - o.x, s.z - o.z) < R)!, fallen = BRIDGES.some((b) => b.broken && [b.from, b.to].includes(i.id) && [b.from, b.to].includes(s.to)); expect(name.way(i.id, s.to).includes('broken'), `${i.id} to ${s.to}`).toBe(fallen); }
    expect(name.way('hub', 'hub-high')).toBe('The ramp up to an island straight overhead');
    expect(GATE_AT).toBeGreaterThan(R);
  });
});
