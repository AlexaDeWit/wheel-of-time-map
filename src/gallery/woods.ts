// A material to show each part in, when it stands by itself: the one that a building uses it in.
import { allKits } from '../kits/all';
import { plotFor, raiseBuilding, raiseHouse } from '../kits/plots';
import type { Mat } from '../layers/settlements/kits';

const seen = new Map<string, Mat>();
for (const k of allKits) for (const p of [...k.buildings.flatMap((b) => raiseBuilding(k, b)), ...k.houses.flatMap((h) => raiseHouse(k, h, plotFor(h, 5), 5))]) if (!seen.has(p.shape)) seen.set(p.shape, p.mat);
export const WOODS = (kit: string, part: string): Mat => seen.get(`${kit}:${part}`) ?? 'wood';
