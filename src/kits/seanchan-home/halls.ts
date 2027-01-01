// Great halls, moon gates and courts, for a house of the Blood and for the palace.
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { SIDES, along, bays, fronts, lay, lowRoof, pierced, plated, plumes, skirt, type Side, type Walls } from './build';
import { ARCH } from './parts';
import { BLACK, GOLD, GRAY, PAPER, PAVING, RED, SILVER, STONE, WHITE, type Paint } from './stuffs';

export interface Hall { w: number; deep: number; floors: number; high: number; rise: number; roof: Mat; paint?: Paint; lights?: Paint; /** How high it stands on its step. */ step?: number; /** Plumes at each end of its ridge. */ many?: number; /** Eaves between the floors. */ eaves?: boolean; sides?: readonly Side[]; crown?: Paint; beams?: Paint }
/** A hall under a hip roof, with rooms we do not show. Its step is part of it. Returns its walls, from the floor up. */
export function hall(b: Raise, { w, deep, floors, high, rise, roof, paint = RED, lights = PAPER, step = 3, many = 1, eaves = true, sides = SIDES, crown = GOLD, beams = paint }: Hall): Walls {
  if (step) { lay(b, 'block', GRAY, 0, 0, 0, { size: [w + 14, step, deep + 14], seen: 0 }); lay(b.from(0, 0, deep / 2 + 7), 'steps', STONE, 0, -0.1, 0, { size: [6.5, 1.5, 3], seen: 3 }); }
  const at = b.from(0, step, 0), h = floors * high, s = at.walls(w, deep), great = w > 62;
  lay(at, 'block', WHITE, 0, 0, 0, { size: [w, h, deep], seen: 0 });
  for (const k of sides) for (let f = 0; f < floors; f++) fronts(s[k], along(k, w, deep), f * high, high, paint, lights);
  if (eaves) for (let f = 1; f < floors; f++) skirt(at, w, deep, f * high - 2.5, 11, 6.4, roof, { great: true });
  for (const k of sides) bays(s[k], 'brackets', beams, along(k, w, deep), h - 4, { size: [undefined, 4, undefined], seen: 4 });
  plated(at, { w, deep, rise, up: h }, roof); if (great) { if (many > 1) plumes(at, { w, deep, rise, up: h }, many, Math.min(3, 1 + w / 130), crown); }
  return s;
}
/** A long low range round a court, with lacquer and paper on the sides one can see. */
export function range(b: Raise, w: number, deep: number, floors: number, roof: Mat, sides: readonly Side[], { high = 15, paint = RED as Paint, lattice = true } = {}): Walls {
  const s = b.walls(w, deep), h = floors * high;
  lay(b, 'block', WHITE, 0, 0, 0, { size: [w, h, deep], seen: 0 });
  for (const k of sides) for (let f = 0; f < floors; f++) fronts(s[k], along(k, w, deep), f * high, high, paint, PAPER, lattice);
  lowRoof(b, { w: w + 6, deep: deep + 4, rise: deep * 0.36, up: h }, roof, 'plates-wing'); return s;
}
/** A gate with a round way through, k times the size of the plain one, and over it a moon as far on as `phase` of nine. */
export function moonGate(b: Raise, k: number, phase: number | null, roof: Mat, { wings = 26, paint = RED as Paint, many = 1, double = true } = {}) {
  const w = ARCH.w * k, h = ARCH.h * k, d = ARCH.d * Math.max(1, k) + 1, W = w + 2 * wings, side = h * 0.78, thick = d + 6 > 22 && d + 6 < 24 ? 24 : d + 6; // a ruin breaks it into pieces, and this is a length it can divide
  lay(b, 'moon-arch', WHITE, 0, 0, 0, { size: [w, h, d], seen: 0 });
  for (const s of [-1, 1]) {
    const at = b.from(s * (w / 2 + wings / 2), 0, 0); lay(at, 'block', WHITE, 0, 0, 0, { size: [wings, h, thick], seen: 0 }); const f = at.walls(wings, thick);
    for (const q of ['front', 'back'] as const) { const n = Math.round(side / 20); for (let i = 0; i < n; i++) fronts(f[q], wings, (i * side) / n, side / n, paint, PAPER); }
    bays(f[s > 0 ? 'right' : 'left'], 'plinth', GRAY, thick, 0, { size: [undefined, 2.4, undefined], seen: 4 });
  }
  if (phase !== null) for (const turn of [0, Math.PI]) {
    const at = b.from(0, h * 0.665, 0, turn), r = 19 * k, z = d / 2 - 0.4; lay(at, 'moon-dark', BLACK, 0, 0, z, { size: [r, r, 1.1], seen: 0 }); lay(at, `moon-${phase}`, SILVER, 0, 0, z, { size: [r, r, 1.4], seen: 0 });
  }
  if (double) skirt(b, W, thick, h - 1, 11 * Math.min(1.5, k * 1.05), 6.4 * Math.min(1.5, k * 1.05), roof, { great: true });
  const up = double ? h + 9 * k : h, t = { w: W - (double ? 10 : 0), deep: d + (double ? 2 : 6), rise: Math.max(13.5, 15 * k), up };
  if (double) { lay(b, 'block', WHITE, 0, h, 0, { size: [t.w, 9 * k, t.deep], seen: 0 }); const s = b.from(0, h, 0).walls(t.w, t.deep); for (const q of ['front', 'back'] as const) bays(s[q], 'brackets', paint, t.w, 9 * k - 4, { size: [undefined, 4, undefined], seen: 4 }); }
  plated(b, { ...t, deep: t.deep + 10 }, roof); if (many > 1) plumes(b, t, many, 1 + t.w / 130);
  return { W, h };
}
/** A hall one can go into: walls with real openings all along the front, a ceiling, and nothing on its floor. */
export function openHall(b: Raise, { w, deep, high, rise, roof, doors, paint = RED, thick = 3, back = [] as { x: number; w: number; y: number; h: number }[] }: { w: number; deep: number; high: number; rise: number; roof: Mat; doors: number; paint?: Paint; thick?: number; back?: { x: number; w: number; y: number; h: number }[] }): Walls {
  const s = b.walls(w, deep), one = w / doors, top = high * 0.74;
  pierced(s.front, w, high, thick, Array.from({ length: doors }, (_, i) => ({ x: (i + 0.5) * one - w / 2, w: one * 0.74, y: 0, h: top })), WHITE);
  pierced(s.back, w, high, thick, back, WHITE); for (const k of ['left', 'right'] as const) pierced(s[k], deep - 2 * thick, high, thick, [], WHITE);
  for (let i = 0; i <= doors; i++) lay(s.front, 'lacquer-column', paint, i * one - w / 2 + (i ? (i === doors ? -one * 0.06 : 0) : one * 0.06), 0, 0.9, { size: [Math.max(2.6, one * 0.13), high - 1, Math.max(2.6, one * 0.13)], seen: 0 });
  for (const k of SIDES) bays(s[k], 'brackets', paint, along(k, w, deep), high - 4.4, { seen: 4 });
  const rows = Math.max(1, Math.round(high / 22)); for (const k of ['left', 'right', 'back'] as const) for (let i = 0; i < rows; i++) fronts(s[k], along(k, w, deep), (i * (high - 4)) / rows, (high - 4) / rows, paint, PAPER);
  lay(b, 'box', WHITE, 0, high - 0.8, 0, { size: [w - thick, 0.8, deep - thick], seen: 0, shade: 0.95 }); lay(b, 'box', STONE, 0, 0, 0, { size: [w, 0.3, deep], seen: 0, shade: 1.1 });
  plated(b, { w, deep, rise, up: high }, roof);
  return s;
}
/** A terrace with a rail round it and a stair in front, its top at `high`. */
export function terrace(b: Raise, w: number, deep: number, high: number, stair: number, rail = true) {
  lay(b, 'terrace', STONE, 0, 0, 0, { size: [w, high, deep], seen: 0 }); const s = b.walls(w, deep);
  lay(s.front, 'flight', STONE, 0, 0, 0, { size: [stair, high, Math.max(14, Math.min(28, high * 1.9))], seen: 0, shade: 1.05 });
  for (const k of SIDES) { const long = along(k, w, deep); bays(s[k], 'plinth', GRAY, long, high - 2, { size: [undefined, 2, undefined], seen: 3 });
    if (rail) for (const [a, c] of k === 'front' ? [[-long / 2, -stair / 2], [stair / 2, long / 2]] : [[-long / 2, long / 2]]) bays(s[k].from((a + c) / 2, 0, 0), 'rail', RED, c - a, high, { z: -1, seen: 3 }); }
}
export const ground = (b: Raise, [mat, tone]: Paint, x: number, z: number, w: number, d: number, y = 0.2, shade = 1) => b.put('strip', mat, x, 0, z, { size: [w, y, d], seen: 0, shade: tone * shade });
/** A straight-sided pool with a stone rim. */
export function pool(b: Raise, x: number, z: number, w: number, d: number, lilies = true) {
  const at = b.from(x, 0, z), s = at.walls(w, d); at.put('strip', WATER, 0, 0, 0, { size: [w, 0.9, d], seen: 0 });
  for (const k of SIDES) lay(s[k], 'box', STONE, 0, 0, 1, { size: [along(k, w, d) + 4, 1.6, 2], seen: 0 });
  if (lilies) for (const [u, v] of [[-0.3, 0.2], [0.28, -0.2], [0.05, 0.28]] as const) at.put('lilies', 'leaf', u * w, 0.9, v * d, { seen: 3, turn: u * 9 }).put('lily-flowers', 'whitestone', u * w, 0.9, v * d, { seen: 2, turn: u * 9 });
  lay(at, 'fish', GOLD, 0, 0.85, 0, { seen: 1 });
}
export function tree(b: Raise, x: number, z: number, high: number, bloom?: Paint) {
  const w = high * 0.8, h = high * 0.66, size = [w, h, w] as const; b.put('trunk', 'trunk', x, 0, z, { size: [high * 0.07, high * 0.6, high * 0.07], seen: 0 }).put('leafy-crown', 'leaf', x, high - h, z, { size, turn: x * 1.7 + z, seen: 0 }); if (bloom) lay(b, 'crown-bloom', bloom, x, high - h, z, { size, turn: x * 1.7 + z, seen: 5 });
}
export { PAVING };
