// More of the houses that Arafel would have. The novels describe none at all, so these are as much our invention as the rest of the kit. They
// follow two things that are told: the bells in every braid, and timber to spare.
import type { House, Plot, Raise, Say } from '../../format';
import { BRICKS, LIT, RINGING, ROSES, SIZES, UNTOLD } from '../build';
import { home, pitch, STEEP } from '../houses';
import { FIELD, SILVER, SLATE, STONE, YELLOW } from '../stuffs';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const beam = (at: Raise, x: number, y: number, z: number, size: readonly [number, number, number], shade = 0.75) => at.put('box', 'wood', x, y, z, { size, shade, seen: 4 });

/** New bells hang on a frame before the door, for people to try. */
function founder(b: Raise, p: Plot) {
  const { walls, beside } = home(b, p, { bare: true }), at = walls.front.from(beside, 0, 6);
  for (const x of [-5, 5]) beam(at, x, 0, 0, [0.5, 8, 0.5]);
  beam(at, 0, 7.6, 0, [10.8, 0.6, 0.6]);
  [[-3.3, 2], [0, 2.7], [3.3, 1.6]].forEach(([x, big]) => at.put('hung-bell', SILVER, x, 7.5 - big * 1.42, 0, { size: [big, big * 1.42, big], seen: 2.5 }));
  walls.front.put('brazier', STONE, beside + (beside > 0 ? -8 : 8), 0, 5, { shade: FIELD, seen: 3 });
}
/** Boards over stone, and every shutter painted. */
function painted(b: Raise, p: Plot) { home(b, p, { upper: 'frame', garden: true }); }
/** Shoes for horses and blades for whoever needs one. */
function smith(b: Raise, p: Plot) {
  const { walls, beside } = home(b, p, { bare: true });
  walls.front.put('awning', 'wood', beside, 4.6, 0.5, { size: [Math.min(11.6, p.w * 0.36), undefined, undefined], shade: 0.8 }).put('anvil', 'wood', beside + 1.8, 0, 5).put('brazier', STONE, beside - 2.4, 0, 4.4, { shade: FIELD, seen: 3 }).put('trough', STONE, beside, 0, 9.5, { shade: FIELD });
}

const slated = { deep: [22, 24.5], pitch } as const, shingled = { deep: [23, 28], pitch } as const;
export const range: readonly House[] = [
  { id: 'arafel-bell-founder', name: 'Bell founder’s', weight: 1, quarter: ['city', 'outer'], ...slated, bodies: [YELLOW], roofs: [SLATE], w: [32, 44], storeys: [2, 3], build: founder, says: [UNTOLD, BRICKS, STEEP, LIT, RINGING, MADE('New bells hang on a frame by the door, to be tried.', 'A people with bells in every braid needs somebody to cast them.'), SIZES] },
  { id: 'arafel-painted-house', name: 'A painted house of stone and timber', weight: 3, quarter: ['outer', 'city', 'village'], ...shingled, bodies: [STONE], roofs: ['wood'], w: [28, 42], storeys: [2, 2], build: painted, says: [UNTOLD, STEEP, LIT, RINGING, ROSES, MADE('Timber framing over a stone floor, and shutters in bright paint.', 'Older than the brick around it, when timber cost nothing.'), SIZES] },
  { id: 'arafel-smith', name: 'A smith’s', weight: 1, quarter: ['outer', 'village'], ...shingled, bodies: [STONE], roofs: ['wood'], w: [32, 44], storeys: [2, 2], build: smith, says: [UNTOLD, STEEP, LIT, MADE('The forge stands under a roof of boards, open to the street.', 'Every village so near the Blight needs shoes for horses and points for arrows.'), SIZES] },
];
