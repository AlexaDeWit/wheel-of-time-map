// Who works where. The books name smiths, bakers and tanners in every other town and seldom say where their shops stood, so
// this goes by what real craftsmen had to reckon with. Smiths and stables wait where travellers come in. Potters keep their
// fires, and tanners their stink, out at the edge, beside water if there is any, and dyers settle near them for the same
// water. Bakers are everywhere, because everybody eats. Grain and goods are stored where carts and boats unload, and the town's
// scales stand by its market. Those who serve the whole town come last: the guilds near the market, for in Tear they have their halls among shops and bankers (KoD 21), the Watch
// where the roads come in, as in Baerlon (EotW 17) and Cairhien (TGH 25), baths near water and schools among the houses. Pure, like
// plan.ts.
import { Way } from '../../core/ways';
import type { Trade } from '../../kits/yards/work';
import { TRADES } from '../../kits/yards/work';
import type { P2 } from './basics';
import type { Home, Town } from './plan';
import { seeded } from './random';

interface Habit {
  /** Houses in town for each of them. */
  every: number;
  /** In a place with fewer houses there is none. */
  from: number;
  /** Yard it can't do without, in feet. */
  deep: number; wide: number;
  /** What they like: to be at the rim, by a broad street, by the water, by the market, and beside their own. */
  rim?: number; road?: number; water?: number; market?: number; together?: number;
  /** A taller house than its neighbours have, up to three storeys. */
  tall?: number;
}
const HABITS: Record<Trade, Habit> = {
  smith: { every: 130, from: 15, deep: 22, wide: 20, rim: 0.5, road: 1 }, baker: { every: 80, from: 40, deep: 18, wide: 18, road: 0.5, market: 0.5 }, cooper: { every: 260, from: 60, deep: 24, wide: 20, road: 0.4, market: 0.3 },
  wheelwright: { every: 300, from: 40, deep: 26, wide: 21, rim: 0.7, road: 1 }, carpenter: { every: 220, from: 30, deep: 24, wide: 20, rim: 0.4 }, potter: { every: 420, from: 80, deep: 28, wide: 20, rim: 1, together: 0.4 },
  tanner: { every: 520, from: 150, deep: 28, wide: 20, rim: 1, water: 1.6, together: 1 }, dyer: { every: 480, from: 150, deep: 24, wide: 22, rim: 0.4, water: 1, together: 0.8 }, stable: { every: 190, from: 60, deep: 30, wide: 21, rim: 0.7, road: 1.4 },
  storer: { every: 260, from: 60, deep: 28, wide: 20, road: 0.9, water: 0.9, market: 0.4, together: 0.4 }, weaver: { every: 210, from: 40, deep: 24, wide: 19 }, chandler: { every: 340, from: 110, deep: 24, wide: 18, market: 0.4, road: 0.4 }, weigher: { every: 2600, from: 150, deep: 20, wide: 20, market: 2.5, road: 0.5 },
  guild: { every: 1100, from: 250, deep: 16, wide: 24, market: 2.2, road: 0.6, tall: 1.5 }, watch: { every: 900, from: 150, deep: 16, wide: 18, rim: 1, road: 1.8 }, bath: { every: 650, from: 120, deep: 24, wide: 20, water: 1, market: 0.3 }, school: { every: 800, from: 200, deep: 22, wide: 20, market: 0.4 },
};
/** All that a garrison needs. */
export const IN_A_FORT: readonly Trade[] = ['smith', 'baker', 'stable'];
/** Twice the looms, for a city with weavers' shops between its palaces (ACoS 14, 23). */
export const WITH_WEAVERS: readonly Trade[] = [...TRADES, 'weaver'];
/** Gives some of a town's houses a trade, in place. */
export function* employ(town: Pick<Town, 'homes' | 'radius' | 'streets' | 'markets' | 'lanes' | 'blocked'>, seed: number, trades: readonly Trade[] = TRADES): Generator<void, void> {
  // Not in the best streets, unless the whole town is that.
  const rng = seeded(seed), R = town.radius, all = town.homes.filter((h) => !h.was && !h.hall && h.house !== 'samara-hut'), plain = all.filter((h) => h.dress?.quarter !== 'inner'), open = plain.length ? plain : all, houses = open.reduce((n, h) => n + h.count, 0);
  if (!open.length) return;
  /** Is a broad street before the door, and is there water near? Looked up once for each row. */
  const broad = cells(town.streets.filter((s) => s.width >= 26).map((s) => s.pts), 90), wet = cells(town.lanes.filter((l) => l.way === Way.Water).map((l) => l.pts), 180), [mx, mz] = middle(town.markets?.find((m) => m.chief)?.ring);
  yield;
  const look = [] as { h: Home; wide: number; deep: number; rim: number; road: number; water: number; market: number }[];
  for (const [n, h] of open.entries()) {
    if (n % 200 === 0) yield;
    const water = wet(h.x, h.z) || [[260, 0], [-260, 0], [0, 260], [0, -260]].some(([x, z]) => town.blocked(h.x + x, h.z + z));
    look.push({ h, wide: h.w / h.count, deep: h.d - h.deep, rim: Math.min(1, Math.hypot(h.x, h.z) / R), road: broad(h.x + (h.d / 2) * -Math.sin(h.turn), h.z + (h.d / 2) * Math.cos(h.turn)) ? 1 : 0, water: water ? 1 : 0, market: 1 - Math.min(1, Math.hypot(h.x - mx, h.z - mz) / (R * 0.5)) });
  }
  for (const trade of trades) {
    const { every, from, deep, wide, rim = 0, road = 0, water = 0, market = 0, together = 0, tall = 0 } = HABITS[trade];
    if (houses < from) continue;
    yield;
    let left = Math.max(1, Math.round(houses / every));
    // In a great city there are more good houses than it needs to weigh.
    const able = look.filter((l) => !l.h.trade && l.deep >= deep && l.wide >= wide), nth = Math.ceil(able.length / Math.max(2000, left * 4));
    yield;
    const fit = able.filter((_, i) => i % nth === 0).map((l) => ({ l, score: rim * l.rim + road * l.road + water * l.water + market * l.market + tall * Math.min(2, l.h.storeys - 1) + rng() * 1.1 })).sort((a, b) => b.score - a.score);
    yield;
    // Those who keep together settle round the first. The others stay out of each other's way, for the custom.
    const apart = together ? 0 : Math.min(R * 0.3, 420), first = fit[0]?.l.h;
    if (together && first) for (const f of fit) f.score -= together * Math.min(3, Math.hypot(f.l.h.x - first.x, f.l.h.z - first.z) / 500);
    if (together) fit.sort((a, b) => b.score - a.score);
    const near = new Map<number, Home[]>(), cell = (x: number, z: number) => Math.round(x / (apart || 1)) * 65536 + Math.round(z / (apart || 1));
    for (const [n, { l: { h } }] of fit.entries()) {
      if (!left) break;
      if (n % 200 === 199) yield;
      if (apart && AROUND.some(([i, j]) => near.get(cell(h.x + i * apart, h.z + j * apart))?.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < apart))) continue;
      const own = cell(h.x, h.z);
      h.trade = trade; (near.get(own) ?? near.set(own, []).get(own)!).push(h); left--;
    }
  }
}
const AROUND = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j] as const));
const middle = (ring?: readonly P2[]): P2 => (ring ? [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length] : [0, 0]);
/** Says if a point lies within about `reach` feet of any of these lines. */
function cells(lines: readonly (readonly P2[])[], reach: number): (x: number, z: number) => boolean {
  const on = new Set<number>(), key = (x: number, z: number) => Math.round(x / reach) * 65536 + Math.round(z / reach);
  for (const pts of lines) for (let i = 1; i < pts.length; i++) { const [[a, b], [c, d]] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(c - a, d - b) / (reach / 2)) || 1; for (let k = 0; k <= n; k++) on.add(key(a + ((c - a) * k) / n, b + ((d - b) * k) / n)); }
  return (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (on.has(key(x + i * reach, z + j * reach))) return true; return false; };
}
