// The level ground under Tar Valon. The quays stand 22 ft above the river as it is recorded.
import type { XY } from '../../contracts';
import { riverFt, type MakePad } from '../../core/pad';
import { farEast, farWest, LAKE_NORTH, LAKE_SOUTH, QUAY_FT, rim } from './plan';

const makePad: MakePad = (world) => {
  const place = world.places.find((p) => p.id === 'white-tower');
  if (!place) return null;
  const { pos: [x, y], elevFt } = place, mid = (z: number) => (farEast(z) + farWest(z)) / 2;
  const mouth = (z: number) => ({ at: [x + mid(z), y - z] as XY, radius: (farEast(z) - farWest(z)) / 2 + 0.05 });
  return {
    ring: Array.from({ length: 64 }, (_, i) => {
      const [rx, rz] = rim(farEast, farWest, LAKE_NORTH, LAKE_SOUTH, i / 64);
      return [x + rx, y - rz];
    }),
    floorFt: (riverFt(world, place.pos, 4) ?? elevFt) + QUAY_FT, dropFt: QUAY_FT + 12,
    bank: [0.75, 1.6], ground: [1.8, 5], mouths: [mouth(LAKE_NORTH), mouth(LAKE_SOUTH)],
  };
};
export default makePad;
