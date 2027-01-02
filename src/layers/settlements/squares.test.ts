// That a city whose plan is written down has markets in its side streets, each with its own goods, its own ground and houses round it.
import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { Way } from '../../core/ways';
import type { P2 } from './basics';
import { areaOf, inRing, over, toRing } from './grown';
import { covers, runs } from './paint';
import { planTown } from './plan';
import { goRound, groundFor, ruled, ruledWidth } from './squares';
import { seeded } from './random';

const set = { roads: [-3.05, -2.52, -1.29, 0.06], blocked: () => false }, town = planTown({ id: 'caemlyn', name: 'Caemlyn', type: 'city', culture: 'andoran', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, set), markets = town.markets!;
const from = ([ax, az]: P2, [bx, bz]: P2, x: number, z: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };

it('ends the streets at a market, and leads one round it', () => {
  const ring = groundFor(seeded(4), [0, 0], 0.3, 320, 200), across = { pts: [[-900, 10], [0, 0], [900, -20]] as P2[], width: 20, canal: false }, past = { pts: [[-900, 400], [900, 400]] as P2[], width: 20, canal: false }, out = goRound([across, past], [{ ring }]);
  expect(areaOf(ring)).toBeGreaterThan(40_000);
  expect(out).toHaveLength(4);
  expect(out).toContain(past);
  for (const st of out) for (let i = 1; i < st.pts.length; i++) for (let t = 0; t <= 1; t += 0.02) expect(inRing(ring, st.pts[i - 1][0] + (st.pts[i][0] - st.pts[i - 1][0]) * t, st.pts[i - 1][1] + (st.pts[i][1] - st.pts[i - 1][1]) * t)).toBe(false);
});
it('gives Caemlyn markets for hay, horses, cloth and greens, and some for everything', () => {
  for (const goods of ['hay', 'horses', 'cloth', 'greens', undefined]) expect(markets.some((m) => m.sells === goods), goods).toBe(true);
  // Those for hay and horses have bare ground.
  for (const m of markets) expect(m.way, m.sells).toBe(m.sells === 'hay' || m.sells === 'horses' ? Way.Trodden : Way.Paved);
  expect(town.homes.some((h) => h.hall)).toBe(true);
});
it('keeps houses off them, and has some look at each', () => {
  const near = markets.map(() => 0);
  for (const h of town.homes) for (const [i, { ring }] of markets.entries()) {
    if (Math.hypot(h.x - ring[0][0], h.z - ring[0][1]) > 900 || h.hall) continue;
    const c = Math.cos(h.turn), s = Math.sin(h.turn), door: P2 = [h.x - (h.d / 2 + 44) * s, h.z + (h.d / 2 + 44) * c];
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) expect(inRing(ring, h.x + u * h.w * c - v * h.d * s, h.z + u * h.w * s + v * h.d * c), `${h.x | 0} ${h.z | 0}`).toBe(false);
    if (inRing(ring, ...door)) near[i] += h.count;
  }
  // One may lie half by a park or an older street. They are never bare all round.
  expect(Math.min(...near), near.join(' ')).toBeGreaterThan(3);
});
it('paints the ground of each from edge to edge', () => {
  for (const { ring } of markets) {
    const lines = covers(ring).flatMap(([pts, width]) => runs({ blocked: () => false }, pts).map((run) => ({ run, half: width / 2 })));
    for (const [x, z] of over(ring, 7)) if (toRing(ring, x, z) > 6) expect(lines.some(({ run, half }) => run.some((p, i) => i > 0 && from(run[i - 1] as P2, p as P2, x, z) <= half)), `${x | 0} ${z | 0}`).toBe(true);
  }
});
it('gives a town drawn with a ruler whole blocks, clear of its streets and as far to one side as to the other', () => {
  const all = [...ruled(338, 31, () => true)], spot = ({ ring }: { ring: P2[] }) => [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2];
  expect(all).toHaveLength(8);
  for (const axis of [0, 1]) expect(Math.abs(all.reduce((n, m) => n + spot(m)[axis], 0)) / all.length).toBeLessThan(60);
  for (const { ring } of all) for (let k = -31; k <= 31; k++) for (const axis of [0, 1]) { const lo = ring[0][axis], hi = ring[2][axis], at = k * 338, half = ruledWidth(k) / 2; expect(hi <= at - half || lo >= at + half, `${k}`).toBe(true); }
  const taken = [...ruled(338, 31, (x) => x < 0 || x > 4200)];
  expect(taken.length).toBeGreaterThan(4);
  for (const m of taken) expect(spot(m)[0] < 0 || spot(m)[0] > 4200).toBe(true);
  const city = planTown({ id: 'cairhien-city', name: 'Cairhien', type: 'city', culture: 'cairhienin', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, set);
  expect(city.markets!.length).toBeGreaterThan(5);
  for (const h of city.homes) if (!h.hall) for (const { ring } of city.markets!) expect(inRing(ring, h.x, h.z)).toBe(false);
});

it.each([['ebou-dar', 'altaran'], ['tanchico', 'taraboner']])('gives %s its markets, with fish by the water, and no canal ends at one', (id, culture) => {
  const shore = { angle: 0.96, distance: 9000 }, place = { id, name: id, type: 'city', culture, region: null, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place;
  const t = planTown(place, { roads: [0.3, 2, 4], shore, blocked: () => false }), sold = t.markets!, fish = sold.filter((m) => m.sells === 'fish');
  expect(sold.length).toBeGreaterThan(5);
  expect(fish).toHaveLength(1);
  const toWater = ({ ring: [[x, z]] }: { ring: readonly P2[] }) => x * Math.cos(shore.angle) + z * Math.sin(shore.angle);
  expect(toWater(fish[0])).toBeGreaterThan(Math.max(...sold.map(toWater)) * 0.5);
  for (const st of t.streets) if (st.canal) for (const [x, z] of st.pts) for (const m of sold) expect(inRing(m.ring, x, z)).toBe(false);
});

it('lays out Tar Valon by its own ground plan, with markets far apart and no house on them', () => {
  // On the map its island counts as blocked. All the side streets were missing there once, and only there.
  const set = { roads: [], blocked: () => true };
  const t = planTown({ id: 'tar-valon', name: 'Tar Valon', type: 'city', culture: 'tar-valon', region: null, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, set), sold = t.markets!;
  expect(sold.length).toBeGreaterThan(7);
  expect(t.homes.length).toBeGreaterThan(20_000);
  expect(new Set(sold.map((m) => m.sells))).toEqual(new Set(['hay', 'horses', 'cloth', 'greens', undefined]));
  for (const a of sold) for (const b of sold) if (a !== b) expect(Math.hypot(a.ring[0][0] - b.ring[0][0], a.ring[0][1] - b.ring[0][1])).toBeGreaterThan(2500);
  for (const { ring } of sold) {
    for (const h of t.homes) if (!h.hall && Math.hypot(h.x - ring[0][0], h.z - ring[0][1]) < 900) { const c = Math.cos(h.turn), s = Math.sin(h.turn); for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) expect(inRing(ring, h.x + u * h.w * c - v * h.d * s, h.z + u * h.w * s + v * h.d * c)).toBe(false); }
    for (const st of t.streets) for (const [x, z] of st.pts) expect(inRing(ring, x, z)).toBe(false);
  }
});
