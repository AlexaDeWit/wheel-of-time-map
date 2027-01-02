// A house whose upper floors are of lighter stuff than those that carry them: plaster over brick, or brick over stone. So was
// many a storey that an owner added later, when the walls below had been built for less. It changes what the recipe has made, from
// one floor up. Pure, like the recipes.
import type { Form, Placed, Plot } from '../format';
import type { Mat } from '../../layers/settlements/kits';

/** How heavy a wall of it is. */
const weigh = (m: Mat) => (m.startsWith('stone') ? 3 : m.startsWith('wall') ? 2 : m === 'whitestone' || m.startsWith('wood') ? 1 : 0);
/** What a people would set on top of walls like these, out of what it builds with. */
export const lighter = (body: Mat, bodies: readonly Mat[]): Mat[] => bodies.filter((m) => weigh(m) > 0 && weigh(m) < weigh(body));

/** The thin faces of brick or dressed stone that a recipe lays over its walls, one tier above another. */
const COURSE = /:(brick|ashlar|fieldstone)(-high)?$/;
/** As many parts as a house may have: see docs/KITS.md. */
const MOST = 110;
/** A band or a sill may lie across the line by so many feet. */
const SLACK = 0.5;
/** What may run on past the floor: a chimney breast and its like keep the stuff of the walls below. */
const RUNS_ON = /chimney|stack|flue|drain|vine|ivy/;
/** The faces that a wall of this stuff has, by their names in the kits. Plaster is smooth. */
const faces = (m: Mat): readonly string[] => (m.startsWith('wood') ? ['boards', 'planks', 'log-wall'] : m.startsWith('wall') ? ['brick'] : []);

/** The house again with `floor` and all above it in `mat`, at this brightness. `form` finds a part by its name. Nothing changes where
 *  something other than the walls themselves reaches across that floor, or where the people has no face for the new stuff. */
export function topped(parts: readonly Placed[], { body, h, storeys }: Plot, { mat, floor }: { mat: Mat; floor: number }, shade: number, form: (shape: string) => Form | undefined): readonly Placed[] {
  const walls = parts.find((p) => p.as === 'walls'), line = (h * floor) / storeys, isCourse = (p: Placed) => !p.as && p.mat === body && COURSE.test(p.shape) && p.d < 0.6;
  if (!walls || walls.up || walls.h < line + 6 || parts.some((p) => !p.as && !isCourse(p) && !RUNS_ON.test(p.shape) && p.up < line - SLACK && p.up + p.h > line + SLACK)) return parts;
  const names = faces(mat), kits = [...new Set(parts.map((p) => p.shape.split(':')[0]))], face = kits.flatMap((k) => names.map((n) => `${k}:${n}`)).find((n) => form(n));
  if (names.length && !face) return parts;
  // Each bay of a face, from its foot to its top.
  const bays = new Map<string, Placed[]>(), out: Placed[] = [];
  for (const p of parts) {
    if (p === walls) out.push({ ...p, h: line }, { ...p, mat, shade, up: line, h: p.h - line });
    else if (isCourse(p)) { const key = `${p.x.toFixed(1)} ${p.z.toFixed(1)} ${p.turn.toFixed(1)}`, b = bays.get(key); if (b) b.push(p); else bays.set(key, [p]); }
    else out.push(p.mat === body && p.shape.endsWith(':gable-wall') ? { ...p, mat, shade } : p);
  }
  for (const tiers of bays.values()) {
    const from = Math.min(...tiers.map((p) => p.up)), to = Math.max(...tiers.map((p) => p.up + p.h));
    /** Tiers and bays of one shape between two heights, none of them stretched far. */
    const lay = (like: Placed, shape: string, low: number, high: number) => {
      const { size: [w, h, d] } = form(shape)!, n = Math.max(1, Math.round((high - low) / h)), m = Math.max(1, Math.round(like.w / w)), one = like.w / m;
      if (high - low > 1) for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const u = (k + 0.5 - m / 2) * one; out.push({ ...like, shape: shape as Placed['shape'], x: like.x + u * Math.cos(like.turn), z: like.z + u * Math.sin(like.turn), w: one, up: low + ((high - low) * i) / n, h: (high - low) / n, d }); }
    };
    if (to <= line + 0.05) { out.push(...tiers); continue; }
    const low = tiers[0].shape.replace('-high', '');
    lay(tiers[0], form(low) ? low : tiers[0].shape, from, line);
    if (face) lay({ ...tiers[0], mat, shade }, face, Math.max(from, line), to);
  }
  return out.length > MOST ? parts : out;
}
