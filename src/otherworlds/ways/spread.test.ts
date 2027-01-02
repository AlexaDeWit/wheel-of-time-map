import { expect, it } from 'vitest';
import { EYE } from '../../kits/rooms';
import { parts } from '../../kits/ogier/parts';
import { BRIDGES, GATES, ground, island, RAMPS } from './net';
import { rampR, rampY } from '../../kits/ogier/ways';
import { spread } from './spread';

const pieces = spread(), rails = pieces.filter((p) => p.part.startsWith('ways-rail'));
it('is laid out of parts that the kit has', () => { for (const p of pieces) expect(p.part.startsWith('trolloc-') || p.part in parts, p.part).toBe(true); expect(pieces.length).toBeLessThan(1100); });
it('puts no rail across a bridge, a ramp or the way to a gate', () => {
  const clear = (x: number, y: number, z: number, room: number, what: string) => { for (const r of rails) if (Math.abs(r.y - y) < 4) expect(Math.hypot(r.x - x, r.z - z), what).toBeGreaterThan(room); };
  for (const b of BRIDGES) { const p = island(b.from), q = island(b.to); for (const t of [0.19, 0.22, 0.78, 0.81]) clear(p.x + (q.x - p.x) * t, p.y, p.z + (q.z - p.z) * t, 6, `${b.from} ${b.to}`); }
  for (const r of RAMPS) { const i = island(r.from); for (let t = 0; t <= 1; t += 0.01) clear(i.x + rampR(t) * Math.cos(r.a + t * 6.2832), i.y + rampY(t), i.z + rampR(t) * Math.sin(r.a + t * 6.2832), 5, `${r.from} ramp ${t}`); }
  for (const g of GATES) for (let u = 50; u < 146; u += 4) clear(g.x + u * Math.cos(g.gate.a), g.y, g.z + u * Math.sin(g.gate.a), 9, g.id);
});
it('sets every loose thing on a floor', () => { for (const p of pieces) if (/flakes|line|sign|guiding$|swollen/.test(p.part)) expect(ground(p.x, p.z, p.y + EYE, p.y)?.floor, `${p.part} ${p.x} ${p.z}`).toBeCloseTo(p.y); });
