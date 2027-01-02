// What the lands grow: world/farming.json, put in numbers for the ground's shader and for whatever stands in a field.
// How a crop looks belongs to the style (StylePack.crops).
import farming from '../../world/farming.json';
import type { Region, WorldMeta, XY } from '../contracts';

/** What may lie in a field. The order is that of the shares below, and of `crops` in the shader. */
export const CROPS = ['wheat', 'barley', 'oats', 'fallow', 'roots', 'hay', 'pasture', 'tabac', 'orchard', 'olives', 'vines', 'peppers', 'flax'] as const;
export type Crop = (typeof CROPS)[number];
/** What stands round a field. */
export const EDGES = ['hedge', 'wall', 'rail', 'none'] as const;
export type Edge = (typeof EDGES)[number];
export const BEASTS = ['sheep', 'cow', 'goat', 'horse'] as const;
export type Beast = (typeof BEASTS)[number];

interface Told { crops: Partial<Record<Crop, number>>; edges: Partial<Record<Edge, number>>; beasts: Partial<Record<Beast, number>> }
/** Sums of the shares up to and with each one, from 0 to 1. */
const sums = <K extends string>(kinds: readonly K[], shares: Partial<Record<K, number>>): number[] => {
  const all = kinds.reduce((n, k) => n + (shares[k] ?? 0), 0);
  let sum = 0;
  return kinds.map((k, i) => (i === kinds.length - 1 ? 1 : (sum += (shares[k] ?? 0) / all)));
};
export interface Land { id: string; crops: number[]; edges: number[]; beasts: number[] }
const landOf = (id: string, t: Told): Land => ({ id, crops: sums(CROPS, t.crops), edges: sums(EDGES, t.edges), beasts: sums(BEASTS, t.beasts) });
/** The first is for wherever nothing is told. */
export const LANDS: readonly Land[] = [landOf('default', farming.default as Told), ...Object.entries(farming.regions).map(([id, t]) => landOf(id, t as Told))];
/** Which one a number from 0 to 1 falls on. */
export const pick = (list: readonly number[], n: number): number => { for (let i = 0; i < list.length - 1; i++) if (n < list[i]) return i; return list.length - 1; };

/** Miles across a cell of the map of lands. Fields near a border take either side's crops, so it never shows as a line. */
export const LAND_CELL = 8;
export interface LandMap { cols: number; rows: number; data: Uint8Array }
const areaOf = (ring: readonly XY[]) => Math.abs(ring.reduce((sum, [x, y], i) => { const [nx, ny] = ring[(i + 1) % ring.length]; return sum + x * ny - nx * y; }, 0)) / 2;
/** The number in LANDS of each cell of the world, row by row from (xMin, yMin). The smallest region wins. */
export function landMap({ xMin, xMax, yMin, yMax }: Pick<WorldMeta, 'xMin' | 'xMax' | 'yMin' | 'yMax'>, regions: readonly Region[]): LandMap {
  const cols = Math.ceil((xMax - xMin) / LAND_CELL), rows = Math.ceil((yMax - yMin) / LAND_CELL), data = new Uint8Array(cols * rows);
  const rings = regions.flatMap((r) => { const land = LANDS.findIndex((l) => l.id === r.id); return land > 0 ? r.rings.map((ring) => ({ ring, land, area: areaOf(ring) })) : []; }).sort((a, b) => b.area - a.area);
  for (const { ring, land } of rings) {
    const ys = ring.map((p) => p[1]), j0 = Math.max(0, Math.floor((Math.min(...ys) - yMin) / LAND_CELL)), j1 = Math.min(rows - 1, Math.floor((Math.max(...ys) - yMin) / LAND_CELL));
    for (let j = j0; j <= j1; j++) {
      const y = yMin + (j + 0.5) * LAND_CELL, cuts: number[] = [];
      for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const [ax, ay] = ring[i], [bx, by] = ring[k]; if (ay > y !== by > y) cuts.push(((bx - ax) * (y - ay)) / (by - ay) + ax); }
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = Math.ceil((cuts[c] - xMin) / LAND_CELL - 0.5); i <= Math.floor((cuts[c + 1] - xMin) / LAND_CELL - 0.5); i++) data[j * cols + ((i % cols) + cols) % cols] = land;
    }
  }
  return { cols, rows, data };
}
