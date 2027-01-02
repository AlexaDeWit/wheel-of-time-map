// The level ground under Tar Valon. The quays stand 22 ft above the river as it is recorded.
import type { XY } from '../../contracts';
import { riverFt, type MakePad } from '../../core/pad';
import { BRIDGES, farEast, farWest, LAKE_NORTH, LAKE_SOUTH, QUAY_FT, rim } from './plan';

const makePad: MakePad = (world) => {
  const place = world.places.find((p) => p.id === 'white-tower');
  if (!place) return null;
  const { pos: [x, y], elevFt } = place;
  const mouths = world.lines.filter((l) => l.type === 'river').flatMap((l) => l.points)
    .filter(([px, py]) => Math.hypot(px - x, py - y) < 12 && (y - py < LAKE_NORTH + 0.3 || y - py > LAKE_SOUTH - 0.3))
    .map(([px, py, , wide]) => ({ at: [px, py] as XY, radius: wide / 2 + 0.1 }));
  return {
    ring: Array.from({ length: 64 }, (_, i) => {
      const [rx, rz] = rim(farEast, farWest, LAKE_NORTH, LAKE_SOUTH, i / 64);
      return [x + rx, y - rz];
    }),
    floorFt: (riverFt(world, place.pos, 4) ?? elevFt) + QUAY_FT, dropFt: QUAY_FT + 12, outerDropFt: QUAY_FT - 5,
    bank: [0.75, 1.6], ground: [1.7, 3.5], mouths,
    bridges: BRIDGES.map(({ town, gate, end }) => ({ outer: [x + end[0], y - end[1]], inner: [x + gate[0], y - gate[1]], town: place.pos, village: town })),
  };
};
export default makePad;
