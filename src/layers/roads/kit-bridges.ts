// Bridges that the kits bring: the long ones onto an island, and those over a river where the books describe one. The harbours stand them
// up (src/layers/settlements/works.ts). Here they get ground for whoever goes over, and the road gives way to their own roadway.
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { spans as over, type Laid } from '../../core/ground';
import { isleOf } from '../../core/isles';
import { roadwayFt, WORKS, type Works } from '../settlements/works';
import type { Course } from '../water/course';
import type { Crossing } from './crossings';

/** Feet from the middle of the roadway: how far there is ground to stand on, and how near a road runs that leads over. */
const HALF = 15, NEAR = 60;

interface Span { at(p: XY): [out: number, aside: number]; back: number; front: number; of: Works; waterFt: number | null }
export interface KitBridges { deckFt: Laid; /** The stretches of a road on them, in miles along it. */ over(road: Course): [number, number][]; carries(c: Crossing): boolean }

export function kitBridges({ world, terrain }: Pick<Ctx, 'world'> & Partial<Pick<Ctx, 'terrain'>>, met: readonly Crossing[]): KitBridges {
  const lap = world.meta.xMax - world.meta.xMin, spans = (world.harbours ?? []).flatMap(({ place, works = [] }) => works.flatMap(([id, x, z, turn]): Span[] => {
    const { back, front, over } = WORKS[id], pos = world.places.find((p) => p.id === place)?.pos;
    if (over === undefined || !pos) return [];
    const c = Math.cos(turn + Math.PI / 2), s = Math.sin(turn + Math.PI / 2);
    const at = ([px, py]: XY): [number, number] => { const dx = px - pos[0], u = (dx - Math.round(dx / lap) * lap) * FEET_PER_MILE - x, v = (pos[1] - py) * FEET_PER_MILE - z; return [u * c + v * s, v * c - u * s]; };
    const isle = isleOf(place), river = isle ? undefined : met.find((m) => Math.hypot(...at([m.x, m.y])) < 100);
    const level = isle ? world.regions.find((r) => r.id === isle.lake)?.levelsFt?.[0] : river?.river.waterFt(river.downstream);
    return [{ at, back, front, of: WORKS[id], waterFt: level ?? null }];
  })), on = (p: XY, wide: number) => spans.find(({ at, back, front }) => { const [u, v] = at(p); return u > back && u < front && Math.abs(v) < wide; });
  return {
    deckFt: (p, eyeFt) => { const s = on(p, HALF); return s && s.waterFt !== null ? over(s.waterFt + roadwayFt(s.of, s.at(p)[0]), () => Math.max(s.waterFt!, terrain?.elevFt(p) ?? -Infinity), eyeFt) : null; },
    carries: (c) => !!on([c.x, c.y], NEAR),
    over(road) {
      const out: [number, number][] = [], box = ({ minX, minY, maxX, maxY }: ReturnType<Course['pieces']>[number]) => spans.some(({ at, front }) => Math.hypot(...at([(minX + maxX) / 2, (minY + maxY) / 2])) < front + (Math.hypot(maxX - minX, maxY - minY) / 2) * FEET_PER_MILE + NEAR);
      let from = -1;
      for (const piece of road.pieces()) {
        const near = box(piece), n = near ? Math.max(1, Math.ceil((piece.to - piece.from) / 0.005)) : 1;
        for (let i = 0; i < n; i++) {
          const s = piece.from + ((piece.to - piece.from) * i) / n, { x, y } = near ? road.place(s) : { x: 0, y: 0 }, here = near && !!on([x, y], NEAR);
          if (here && from < 0) from = s; else if (!here && from >= 0) { out.push([from, s]); from = -1; }
        }
      }
      if (from >= 0) out.push([from, road.length]);
      return out;
    },
  };
}
