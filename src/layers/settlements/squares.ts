// Market places in a city whose plan is written down. Its streets are laid first, and then the market takes its ground: whatever ran
// across it ends at the street that goes round it. In a town that grew, grown.ts does all this from the start. Pure, like plan.ts.
//
// No book tells how many markets a city has or what each sells, except where its chart says so. That goods kept to their own squares, and that
// beasts, hay and straw were sold near the gates while cloth lay in the middle, we take from London and Paris, which both had a street or
// square named for each.
import type { P2 } from './basics';
import { inRing, type Market } from './grown';
import type { Street } from './plan';

/** What a whole market is given over to. */
export type Goods = 'cloth' | 'greens' | 'hay' | 'horses' | 'fish';
/** Feet across the street round a market. */
const AROUND = 24;

/** Ground with worn corners and no two sides alike, `long` by `wide` feet. */
export function groundFor(rng: () => number, [x, z]: P2, turn: number, long: number, wide: number): P2[] {
  const c = Math.cos(turn), s = Math.sin(turn), lean = (rng() - 0.5) * 0.3, taper = (rng() - 0.5) * 0.36, cut = () => 0.72 + 0.16 * rng();
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).flatMap(([u, v], i): P2[] => {
    const k = cut(), m = cut(), ends: [number, number][] = i % 2 ? [[u * m, v], [u, v * k]] : [[u, v * k], [u * m, v]];
    return ends.map(([p, q]): P2 => { const a = (p + q * lean) * long / 2, b = q * (1 + p * taper) * wide / 2; return [x + a * c - b * s, z + a * s + b * c]; });
  });
}
/** The line `more` feet outside some ground that lies round a point. */
const wider = (ring: readonly P2[], more: number): P2[] => {
  const x = ring.reduce((n, p) => n + p[0], 0) / ring.length, z = ring.reduce((n, p) => n + p[1], 0) / ring.length;
  return ring.map(([u, v]): P2 => { const far = Math.hypot(u - x, v - z) || 1; return [u + ((u - x) / far) * more, v + ((v - z) / far) * more]; });
};
/** Where a line round some ground may begin and end unseen: halfway along a side. */
const half = (ring: readonly P2[]): P2 => { const a = ring[ring.length - 1], b = ring[0]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
/** What is left of some streets once the markets have their ground, and a street round each. */
export function goRound(streets: readonly Street[], markets: readonly Pick<Market, 'ring'>[]): Street[] {
  const rounds = markets.map(({ ring }) => wider(ring, AROUND * 0.62)), out: Street[] = [];
  const boxes = rounds.map((ring) => [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))]);
  for (const st of streets) {
    let runs: P2[][] = [st.pts];
    rounds.forEach((ring, i) => {
      const [x0, z0, x1, z1] = boxes[i];
      if (st.pts.every(([x]) => x < x0) || st.pts.every(([x]) => x > x1) || st.pts.every(([, z]) => z < z0) || st.pts.every(([, z]) => z > z1)) return;
      runs = runs.flatMap((run) => beyond(run, ring));
    });
    for (const pts of runs) if (runs.length === 1 && pts === st.pts) out.push(st); else if (pts.length > 1) out.push({ ...st, pts });
  }
  // These come first, so that the houses round a market look at it.
  return [...rounds.map((ring): Street => ({ pts: [half(ring), ...ring, half(ring)], width: AROUND, canal: false, way: streets[0]?.way, deep: 96, gap: 0.3, short: true })), ...out];
}
/** The stretches of a line that lie outside some ground. */
function beyond(run: readonly P2[], ring: readonly P2[]): P2[][] {
  const out: P2[][] = [];
  let now: P2[] = [];
  const end = () => { if (now.length > 1) out.push(now); now = []; };
  for (let i = 1; i < run.length; i++) {
    const [ax, az] = run[i - 1], dx = run[i][0] - ax, dz = run[i][1] - az, at = (t: number): P2 => [ax + dx * t, az + dz * t];
    const cuts = ring.flatMap(([px, pz], k) => {
      const [qx, qz] = ring[(k + 1) % ring.length], ex = qx - px, ez = qz - pz, det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) return [];
      const t = ((px - ax) * ez - (pz - az) * ex) / det, u = ((px - ax) * dz - (pz - az) * dx) / det;
      return t > 0 && t < 1 && u >= 0 && u <= 1 ? [t] : [];
    }).sort((a, b) => a - b);
    for (const [a, b] of [0, ...cuts].map((a, k): [number, number] => [a, cuts[k] ?? 1])) {
      if (inRing(ring, ...at((a + b) / 2))) end();
      else { if (!now.length) now.push(at(a)); now.push(at(b)); }
    }
  }
  end();
  return out;
}
/** Feet across the streets of such a town, counted from the middle: a great one through it, and every third one wider than the rest. */
export const ruledWidth = (k: number): number => (k === 0 ? 70 : k % 3 === 0 ? 44 : 26);
/** Markets for a town that was drawn with a ruler: whole blocks of it, as far to the left of the middle as to the right. `free` says if a block is. */
export function* ruled(spacing: number, lines: number, free: (x: number, z: number, wide: number) => boolean): Generator<Market> {
  const a = Math.max(1, Math.round(lines * 0.34)), b = Math.max(a + 1, Math.round(lines * 0.68)), wide = spacing - 48;
  const blocks: P2[] = lines < 14 ? [[a, 0], [-a - 1, -1]] : [[a, a], [-a - 1, a], [a, -a - 1], [-a - 1, -a - 1], [b, 0], [-b - 1, 0], [0, b], [0, -b - 1]];
  for (const [i, j] of blocks) {
    // The next block out, if something else stands on this one.
    const out = (v: number, k: number) => v + Math.sign(v + 0.5) * k, k = [0, 1, 2].find((k) => free((out(i, k) + 0.5) * spacing, (out(j, k) + 0.5) * spacing, wide));
    if (k === undefined) continue;
    const from = (n: number) => n * spacing + ruledWidth(n) / 2 + 4, to = (n: number) => (n + 1) * spacing - ruledWidth(n + 1) / 2 - 4, [u, v] = [out(i, k), out(j, k)];
    yield { ring: [[from(u), from(v)], [to(u), from(v)], [to(u), to(v)], [from(u), to(v)]], turn: 0, chief: false, exact: true };
  }
}
/** Markets for a city that is neither ruled nor quilted: as many as `n`, each as far from the others as it can well be. `free` says if ground can be had. */
export function* scattered(rng: () => number, R: number, n: number, free: (x: number, z: number, wide: number) => boolean): Generator<void, Market[]> {
  const out: { at: P2; ring: P2[]; turn: number }[] = [];
  for (let i = 0, far = R * 0.5; i < 900 && out.length < n; i++, far *= 0.995) {
    if (i % 30 === 0) yield;
    const a = rng() * Math.PI * 2, r = R * Math.sqrt(0.02 + 0.8 * rng()), at: P2 = [r * Math.cos(a), r * Math.sin(a)], turn = a + (rng() - 0.5) * 0.9, long = 250 + 110 * rng(), wide = 170 + 60 * rng();
    if (out.every((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) > far) && free(...at, long + 70)) out.push({ at, turn, ring: groundFor(rng, at, turn, long, wide) });
  }
  return out.map(({ ring, turn }) => ({ ring, turn, chief: false }));
}
/** Who sells where: fish by the water, cloth near the middle, hay and horses by some of the gates, and greens in every third of the others. */
export function shareOut(markets: readonly Market[], gates: readonly P2[], [x, z]: P2, water?: P2): Market[] {
  const sells = new Map<Market, Goods>(), middle = ({ ring }: Market): P2 => [ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length];
  const nearest = (u: number, v: number) => markets.filter((m) => !sells.has(m)).sort((a, b) => Math.hypot(middle(a)[0] - u, middle(a)[1] - v) - Math.hypot(middle(b)[0] - u, middle(b)[1] - v))[0];
  const wet = water && nearest(...water);
  if (wet) sells.set(wet, 'fish');
  // One for cloth, and in a great city another across the middle from it.
  const cloth = markets.length > 4 ? nearest(x, z) : undefined;
  if (cloth) { sells.set(cloth, 'cloth'); const [u, v] = middle(cloth), other = markets.length > 12 ? nearest(2 * x - u, 2 * z - v) : undefined; if (other) sells.set(other, 'cloth'); }
  // A city with many gates and few markets has more to buy than hay.
  const outer = Math.min(gates.length, Math.ceil(markets.length / 3));
  for (let i = 0; i < outer; i++) { const one = nearest(...gates[Math.floor((i * gates.length) / outer)]); if (one) sells.set(one, i % 2 ? 'horses' : 'hay'); }
  markets.filter((m) => !sells.has(m)).forEach((m, i) => { if (i % 3 === 0) sells.set(m, 'greens'); });
  return markets.map((m) => ({ ...m, sells: sells.get(m) }));
}
