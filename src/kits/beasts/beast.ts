// A finished animal, and how a pose of it becomes a part that a kit can place.
import type { Say, Form, Forms } from '../format';
import type { Paint } from '../travelers/stuffs';
import { bend, Flesh, posed, type Bone, type Gait, type V } from './rig';

export interface Beast {
  id: string; name: string;
  /** Where it is at home. */
  group: 'farm' | 'road' | 'wild' | 'seanchan' | 'shadow';
  bones: readonly Bone[];
  /** Lays its skin. What is in another material is in `also`, by the name its part ends with. */
  skin(f: Flesh): void;
  coat?: (p: V) => number;
  /** Dyes that suit it, commonest first. */
  coats: readonly Paint[];
  also?: Readonly<Record<string, { skin(f: Flesh): void; paint: Paint; coat?: (p: V) => number }>>;
  /** The first is how it stands. */
  gaits: readonly Gait[];
  /** The poses that are parts for the kits: the name, the gait, and when in its round. The first has no name. */
  poses: readonly (readonly [name: string, gait: string, t: number])[];
  /** For a rider, in feet: where one sits, how wide the animal is there, where the left foot rests, and the bone that carries them. */
  seat?: { at: V; wide: number; foot: V; bone: string };
  /** Feet from the ground to the top of the shoulder, or of the whole animal if it has none. */
  high: number;
  /** Feet by which the plain form may miss a ring, at the least. */
  slack?: number;
  says: readonly Say[];
}
const fits = new WeakMap<object, Map<string, number>>();
/** Its skin for a shader, or for one of its poses. The plain one is as true as fits into an eighth of the rich one's triangles. Without `gone` it has both
 *  the open wings and the folded ones, for a shader to choose from. */
export function flesh(beast: Beast, rich: boolean, piece = '', gone?: readonly string[]): Flesh {
  const from = piece ? beast.also![piece] : beast, lay = (full: boolean, slack: number) => { const f = new Flesh(beast.bones, full, piece ? from.coat : beast.coat, slack, gone ?? []); from.skin(f); return f; };
  if (rich) return lay(true, 0);
  const key = [piece, ...(gone ?? ['all'])].join(), known = fits.get(beast) ?? new Map<string, number>(); fits.set(beast, known);
  const before = known.get(key); if (before !== undefined) return lay(false, before);
  const most = Math.max(gone ? 90 : 150, lay(true, 0).triangles / 8);
  let slack = beast.slack ?? beast.high * 0.006, f = lay(false, slack);
  for (let i = 0; i < 24 && f.triangles > most; i++) f = lay(false, (slack *= 1.2));
  known.set(key, slack);
  return f;
}
export const gaitOf = (beast: Beast, id: string): Gait => { const g = beast.gaits.find((q) => q.id === id); if (!g) throw new Error(`${beast.id} can't ${id}`); return g; };
/** One pose of one piece, as a part. Its plain form takes the same pose. */
export function formOf(beast: Beast, gait: string, t: number, piece = ''): Form {
  // Posed when first drawn: the map loads every kit as it starts, and may never draw one of these.
  const shape = (rich: boolean) => { const pose = gaitOf(beast, gait).at(t), f = flesh(beast, rich, piece, pose.gone ?? []); return { pos: posed(f, bend(beast.bones, pose)), shade: f.shade }; };
  let size: Form['size'] | undefined;
  const lay = (rich: boolean) => (into: { pos: number[]; shade: number[] }) => { const { pos, shade } = shape(rich); for (const v of pos) into.pos.push(v); for (const v of shade) into.shade.push(v); };
  return {
    get size() { return (size ??= spread(shape(false).pos)); }, stretch: 1.3, fine: lay(true), plain: lay(false),
  };
}
/** What it covers. A part has its foot point in the middle, so both sides count as the wider one. */
function spread(pos: readonly number[]): [number, number, number] {
  const far = [0, 0, 0]; pos.forEach((v, i) => { far[i % 3] = Math.max(far[i % 3], i % 3 === 1 ? v : Math.abs(v)); });
  return [2 * far[0], far[1], 2 * far[2]].map((v) => Math.round(v * 100) / 100) as [number, number, number];
}
/** The name of a part: `beast-`, the animal, its pose and its piece. */
export const named = (beast: Beast, pose = '', piece = '') => ['beast', beast.id, pose, piece].filter(Boolean).join('-');
export const partsOf = (beast: Beast): Forms => Object.fromEntries(beast.poses.flatMap(([pose, gait, t]) => ['', ...Object.keys(beast.also ?? {})].map((piece) => [named(beast, pose, piece), formOf(beast, gait, t, piece)])));
