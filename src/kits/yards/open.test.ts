import { describe, expect, it } from 'vitest';
import { common } from '../common';
import type { Form, Placed } from '../format';
import { allKits, kitOf } from '../found';
import { plotFor, raiseHouse } from '../plots';
import { opened, SHOPS } from './open';
import { parts as yards } from './parts';
import { atTheDoor, type Trade } from './work';

const form = (shape: string): Form | undefined => { const [kit, name] = shape.split(':'); return (kit === 'common' ? common : kitOf(kit)?.parts)?.[name]; }, trades = Object.keys(SHOPS) as Trade[];
const span = (p: Placed) => { const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)); return [(p.w * c + p.d * s) / 2, (p.w * s + p.d * c) / 2] as const; };
/** Is this point within a part's box? */
const holds = (p: Placed, x: number, y: number, z: number) => { const [w, d] = span(p); return Math.abs(p.x - x) < w && Math.abs(p.z - z) < d && y > p.up && y < p.up + p.h; };
let asked = 0, got = 0;
describe.each(allKits.filter((k) => k.houses.length).map((k) => [k.id, k] as const))('%s', (_, kit) => {
  it.each(kit.houses.map((h) => [h.id, h] as const))('opens a shop in %s, and leaves the rest of it whole', (_, house) => {
    for (const [i, trade] of trades.entries()) for (const place of ['alone', 'middle'] as const) {
      const seed = 3 + i * 10, plot = plotFor(house, seed, place), was = raiseHouse(kit, house, plot, seed), shop = opened(was, plot, trade, yards, form, seed);
      asked++;
      if (!shop) continue;
      got++;
      const { parts, x, wide, high } = shop, front = plot.deep / 2, at = `${trade} in ${house.id}`;
      expect(parts.length, at).toBeLessThan(111); expect(wide, at).toBeGreaterThan(SHOPS[trade]!.wide[0]);
      expect(Math.abs(x) + wide / 2, at).toBeLessThan(plot.w / 2); expect(high, at).toBeLessThan(plot.h / plot.storeys + 1);
      // One sees in: nothing but what belongs to the shop is in the way between the street and its middle.
      for (const u of [-0.3, 0, 0.3]) for (const y of [4, 5.2, 6]) for (let z = front + 0.9; z > front - 2; z -= 0.2) expect(parts.find((p) => p.as === 'walls' && holds(p, x + u * wide, y, z))?.shape ?? parts.find((p) => was.includes(p) && !/awning/.test(p.shape) && holds(p, x + u * wide, y, z))?.shape, `${at} at ${u}, ${y}, ${z}`).toBeUndefined();
      // Every door is still there, and the walls are as large as before, but for the room.
      for (const p of was) if (/:[a-z-]*door(-|$)/.test(p.shape) && !/barn-door/.test(p.shape)) expect(parts, `${at}: ${p.shape}`).toContain(p);
      const walls = (list: readonly Placed[]) => list.filter((p) => p.as === 'walls'), size = (list: readonly Placed[]) => walls(list).reduce((n, p) => n + p.w * p.h * p.d, 0), hole = size(was) - size(parts);
      expect(hole / (Math.min(8, plot.deep * 0.42) * (wide - 1.8)), at).toBeGreaterThan(6.6); expect(hole / (Math.min(8, plot.deep * 0.42) * (wide - 1.8)), at).toBeLessThan(8.3);
      for (const p of walls(parts)) { const [w, d] = span(p); expect(Math.abs(p.x) + w, at).toBeLessThan(plot.w / 2 + 0.3); expect(Math.abs(p.z) + d, at).toBeLessThan(plot.deep / 2 + 0.3); }
      // No facing is stretched out of shape.
      for (const p of parts) if (!was.includes(p) && !p.as && !/^(common|yards):/.test(p.shape)) { const { size: [w, h], stretch: t = 1.35 } = form(p.shape)!, far = (n: 0 | 1) => Math.max(1.51, typeof t === 'number' ? t : t[n]); expect(p.w / w, `${at}: ${p.shape}`).toBeLessThan(far(0)); expect(p.h / h, `${at}: ${p.shape}`).toBeLessThan(far(1)); }
      // Nor does it lie in one plane twice, and no half of a window is left without its frame.
      const laid = parts.filter((p) => !p.as && !was.includes(p) && !/^(common|yards):/.test(p.shape)), flat = (p: Placed, q: Placed) => p !== q && Math.abs(p.z - q.z) < 0.02 && Math.abs(p.d - q.d) < 0.02 && (Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 0.02) && p.up < q.up + q.h - 0.02 && q.up < p.up + p.h - 0.02;
      const twice = laid.find((p) => parts.some((q) => flat(p, q) && !(was.some((o) => o.shape === q.shape && o.up === q.up) && was.some((o) => o.up === p.up && o.shape.replace('-high', '') === p.shape.replace('-high', '') && was.some((m) => flat(m, o)))))); expect(twice?.shape, `${at} at ${twice?.x}, ${twice?.up}`).toBeUndefined();
      if (!was.some((p) => /:casement$/.test(p.shape) && !was.some((q) => /:surround$/.test(q.shape) && Math.abs(q.x - p.x) < 0.1))) for (const p of parts) if (p.up < 5 && /:casement$/.test(p.shape)) expect(parts.some((q) => /:surround$/.test(q.shape) && Math.abs(q.x - p.x) < 0.1), at).toBe(true);
      // All the work is in the room, under its ceiling, and no piece of it stands in another. Only a chimney goes up, and what is for sale lies on the counter.
      const work = parts.filter((p) => !was.includes(p) && !p.as && p.z < front - 0.8 && /^(common|yards):/.test(p.shape) && !/:box$/.test(p.shape));
      for (const p of work) { const [w, d] = span(p); expect(Math.abs(p.x - x) + w, `${at}: ${p.shape}`).toBeLessThan(wide / 2 - 0.5); expect(p.z - d, `${at}: ${p.shape}`).toBeGreaterThan(front - Math.min(8, plot.deep * 0.42) - 0.3); if (!/forge/.test(p.shape)) expect(p.up + p.h, `${at}: ${p.shape}`).toBeLessThan(high - 0.9); }
      const forge = work.find((p) => /forge/.test(p.shape)), anvil = work.find((p) => /anvil/.test(p.shape));
      if (forge && anvil) expect(Math.abs(forge.x - anvil.x) > span(forge)[0] + span(anvil)[0] - 0.3 || anvil.z - forge.z > span(forge)[1] + span(anvil)[1] - 0.3, at).toBe(true);
      for (const p of work) { const { size, stretch: t = 1.35 } = form(p.shape)!; if (!/barrel/.test(p.shape)) for (const [n, v] of [p.w, p.h, p.d].entries()) expect(Math.max(v / size[n], size[n] / v), `${at}: ${p.shape}`).toBeLessThan((typeof t === 'number' ? t : t[n]) + 0.001); }
      // What stands by the door isn't set before the shop.
      for (const p of atTheDoor(yards, was, plot, trade, seed, shop)) if (p.up < 3) expect(Math.abs(p.x - x), `${at}: ${p.shape}`).toBeGreaterThan(wide / 2);
    }
  });
});
it('finds room for a shop in most houses', () => { expect(got / asked).toBeGreaterThan(0.5); });
it('leaves a house alone that has no work to show', () => {
  const kit = kitOf('andor')!, house = kit.houses[0], plot = plotFor(house, 1);
  for (const trade of ['tanner', 'guild', 'stable'] as const) expect(opened(raiseHouse(kit, house, plot, 1), plot, trade, yards, form, 1)).toBeUndefined();
});
