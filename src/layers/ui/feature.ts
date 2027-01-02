// Shared by names, search and cards: one shape for anything on the map that has a name.
import type { Line, Place, Region, World, XY } from '../../contracts';

export type Feature =
  | { kind: 'place'; data: Place }
  | { kind: 'region'; data: Region }
  | { kind: 'line'; data: Line };

const WATER = new Set(['ocean', 'sea', 'bay', 'lake', 'river']);
export const isWater = (type: string) => WATER.has(type);

/** Shortest way round the world from x = a to x = b. */
export function lapDelta(a: number, b: number, lap: number): number {
  const d = b - a;
  return d - Math.round(d / lap) * lap;
}

/** Miles from a region's label to its edge, roughly. */
export function reachOf(r: Region, lap: number): number {
  const all = r.rings.flat().map((p) => Math.hypot(lapDelta(r.labelAt[0], p[0], lap), p[1] - r.labelAt[1]));
  if (!all.length) return [0, 600, 250, 100, 40, 15][r.importance];
  return all.reduce((a, b) => a + b, 0) / all.length;
}

/** The position is close enough to trust at a glance. The same line divides the wording on the card. */
export const sureOfPosition = (p: Place) => p.posErr <= 60;

/** Works for rings that cross the seam: the ring is unrolled first, then tried a lap either way. */
export function inRing(x: number, y: number, ring: XY[], lap: number): boolean {
  let at = 0;
  const xs = ring.map((p, i) => (at = i ? at + lapDelta(ring[i - 1][0], p[0], lap) : p[0]));
  return [-lap, 0, lap].some((shift) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const ay = ring[i][1], by = ring[j][1];
      if (ay > y !== by > y && ((xs[j] - xs[i]) * (y - ay)) / (by - ay) + xs[i] > x + shift) inside = !inside;
    }
    return inside;
  });
}

const WORDS: Record<string, string> = {
  'former-nation': 'fallen nation', 'island-group': 'islands', 'portal-stone': 'Portal Stone', waygate: 'Waygate', blight: 'Blight', other: '',
  battlefield: 'open country', // the word would give a battle away before its book
};
export const typeName = (type: string) => WORDS[type] ?? type.replace(/-/g, ' ');
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const titled = (id: string) => id.split('-').map(capital).join(' ');

/** "City in Andor", as far as it is known. */
export function subtitle(f: Feature, world: World): string {
  const type = capital(typeName(f.data.type)), id = f.kind === 'place' ? f.data.region : null;
  const where = id ? world.regions.find((r) => r.id === id)?.name ?? titled(id) : '';
  return type && where ? `${type} in ${where.replace(/^The /, 'the ')}` : type || where;
}

export const featuresOf = (w: World): Feature[] => [
  ...w.places.map((data) => ({ kind: 'place' as const, data })),
  ...w.regions.map((data) => ({ kind: 'region' as const, data })),
  ...w.lines.filter((l) => l.name && l.type !== 'coast' && l.type !== 'border').map((data) => ({ kind: 'line' as const, data })),
];
