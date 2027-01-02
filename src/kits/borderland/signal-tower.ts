// The towers that hand a warning on, from the Blight to the fortresses inland. Each land builds them in its own stone. What they
// share is here: a shaft with its only door high up, a walk on top with the mirror and the iron cup, and a walled yard with a house
// for the watch and a stable for the rider. Their places are in src/layers/settlements/signal-towers.json.
import { DARK, GROUND, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Raise, Say } from '../format';
import { lamp } from './build';

const STEEL: Mat = `metal|${Biome.Ice}`;
/** Feet from the ground to the door, to the walk on top, and to the cup and the middle of the mirror above that. */
export const DOOR = 14, HIGH = 56, CUP = 23, MIRROR = 12;
const TOLD = [{ book: 'EotW', ch: 48 }], HEETH = [{ book: 'ToM', ch: 'prologue' }];
/** What is said of a tower, for a land whose own towers the books describe (Shienar), and for one that is only known to have them. */
export const saysOf = (told: boolean): readonly Say[] => [
  { what: 'A tower on a hilltop, with a large steel mirror on its roof that flashes warnings to the next.', src: TOLD, ...(told ? { basis: 'book' } : { basis: 'inferred', why: 'The book shows such towers on the border of Shienar. Heeth Tower in Kandor has mirrors too.' }) },
  { what: 'Above the mirror is a high iron cup. A fire in it does the same work when there is no sun.', src: TOLD, ...(told ? { basis: 'book' } : { basis: 'inferred', why: 'Only Shienar’s towers are said to have one.' }) },
  { what: 'The news goes from tower to tower, along the Blight and inland to the fortresses and the capital.', src: [...TOLD, ...HEETH], basis: 'inferred', why: 'Shienar flashes its warnings on to fortresses in the heartland, and Kandor to the palace in Chachin. We let all four lands do both.' },
  { what: 'The next tower is some nine miles off. So far apart they have to stand on high ground, and we looked for hills that can see each other. Nearly all of them do.', basis: 'guess', why: 'The books give one distance, half a mile, for towers right on the edge of the Blight. A mirror can be seen much farther than that.' },
  { what: 'Its only door is fourteen feet up, at the head of a wooden stair that can be burned.', basis: 'guess', why: 'We think of three or four people to a tower as small as this. They could not hold a door on the ground.' },
  { what: 'A yard with a wall, a house for the watch, and a stable.', basis: 'inferred', src: HEETH, why: 'At Heeth Tower riders on fast horses carry the news when the mirrors can’t. How the yard looks is ours.' },
  { what: 'How high it is, and where its slits are.', basis: 'guess', why: 'No book describes a tower of the inland lines.' },
];

export interface Stone { mat: Mat; shade: number; /** A brighter one, for the stones round the door. */ trim: number }
/** A round shaft `r` feet from its middle to its face, and its walk on top. Returns what goes on the wall at an angle from the front. */
export function roundShaft(b: Raise, r: number, { mat, shade, trim }: Stone) {
  const foot = (r * 2 * 18) / 16, top = (r * 42) / 16;
  b.put('drum', mat, 0, 0, 0, { size: [foot, HIGH, foot], seen: 0, shade }).put('drum-top', mat, 0, HIGH - 3.4, 0, { size: [top, 9, top], seen: 0, shade });
  const wall = (a: number) => b.from(r * Math.sin(a), 0, r * Math.cos(a), -a);
  for (const [y, n, from] of [[19, 3, 1.6], [31, 5, 0.3], [43, 5, 0.9]] as const) for (let i = 0; i < n; i++) wall(from + (i / (n === 3 ? 4.6 : n)) * Math.PI * 2).put('arrowslit', mat, 0, y, 0.15, { size: [undefined, 6, undefined], shade: trim });
  entry(wall(0), { mat, shade, trim });
  return wall;
}
/** A square one, `w` feet across, with a walk that stands out over the shaft. */
export function squareShaft(b: Raise, w: number, { mat, shade, trim }: Stone, body: Mat = mat, tone = shade) {
  const LOW = 22, s = b.walls(w, w), wide = w + 5, t = b.walls(wide - 2.4, wide - 2.4), skirt = b.walls(w + 3, w + 3);
  b.put('block', mat, 0, 0, 0, { size: [w + 3, 9, w + 3], seen: 0, shade: shade * 0.95 }).put('block', mat, 0, 0, 0, { size: [w, LOW, w], seen: 0, shade }).put('box', body, 0, LOW, 0, { size: [w, HIGH - LOW, w], seen: 0, shade: tone });
  b.put('box', mat, 0, HIGH - 3.4, 0, { size: [w + 2.4, 1.8, w + 2.4], seen: 0, shade: trim }).put('box', mat, 0, HIGH - 1.7, 0, { size: [wide, 2, wide], seen: 0, shade: trim });
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    t[k].bays('battlement', mat, wide, HIGH + 0.3, { seen: 0, shade, z: -0.1 });
    for (const [y, xs] of [[26, [-6, 6]], [40, [0]]] as const) for (const x of xs) s[k].put('arrowslit', mat, x, y, 0.3, { size: [undefined, 6, undefined], shade: trim });
    if (k !== 'front') skirt[k].put('box', mat, 0, 9, -0.75, { size: [w + 3.4, 0.7, 2], shade: trim, seen: 4 });
  }
  skirt.front.put('box', mat, 0, 9, -0.75, { size: [w + 3.4, 0.7, 2], shade: trim, seen: 4 });
  entry(s.front, { mat, shade, trim }, 1.5);
  return s;
}
/** The door, on a wall that it looks out of, and the stair that goes up to it. */
function entry(wall: Raise, { mat, trim }: Stone, out = 0) {
  wall.put('box', mat, 0, DOOR - 0.6, -0.6, { size: [7.4, 10.4, 1.8], seen: 4, shade: trim }).put('door-strapped', 'wood', 0, DOOR, 0.3, { size: [4.6, 8, undefined], shade: 1.05 });
  wall.put('tower-stair', 'wood', 0, 0, out, { seen: 0, shade: 0.95 }); lamp(wall, 5, DOOR + 6, 0);
}
/** The mirror, and the cup over it. It turns towards whoever is being spoken to: here along the line. */
export function mirrorWorks(b: Raise, plinth: Stone, { turn = Math.PI / 2, lamps = false } = {}) {
  const at = b.from(0, HIGH + 3.8, 0, turn);
  b.put('box', plinth.mat, 0, HIGH, 0, { size: [13, 3.8, 13], seen: 0, shade: plinth.trim });
  at.put('mirror-frame', DARK, 0, 0, 0, { seen: 0, shade: 1.25 }).put('mirror', STEEL, 0, 2.6, -2.2, { seen: 0, shade: 1.35 });
  if (lamps) { at.put('lamp-shelf', DARK, 0, 0, 4.6, { seen: 3, shade: 1.3 }); for (const x of [-2.25, -0.75, 0.75, 2.25]) at.put('lamplight', 'glow', x, 0.9, 4.6, { seen: 1 }); }
}
/** What lies about up there: wood for the cup, and the trap door. */
export function stores(b: Raise, r: number) {
  const f = HIGH + 0.3;
  b.put('firewood', 'wood', -r * 0.3, f, -r * 0.72, { size: [7, 3.4, undefined], seen: 3 }).put('barrel', 'wood', r * 0.66, f, -r * 0.42).put('box', 'wood', r * 0.5, f, r * 0.62, { size: [4.6, 0.6, 4.6], shade: 1.1, seen: 4 });
}

export interface Skin { mat: Mat; shade: number; roof: Mat; roofing: string; tone: number; /** Facing in bays, if the kit has one. */ face?: string; paint?: Mat; chimney: 'chimney-stack' | 'chimney-cornerwise'; stack: Mat; stackTone: number }
/** A low house with its door in front. Returns its walls. */
export function hut(b: Raise, { w, deep, h, rise }: { w: number; deep: number; h: number; rise: number }, { mat, shade, roof, roofing, tone, face, paint = 'wood', chimney, stack, stackTone }: Skin, stable = false) {
  const s = b.walls(w, deep);
  b.put('block', mat, 0, 0, 0, { size: [w, h, deep], seen: 0, shade }).roof(roofing, roof, { w, deep, rise, up: h, shade: tone }).gables(mat, { w, deep, rise, up: h, shade });
  if (face) for (const k of ['front', 'back', 'left', 'right'] as const) s[k].bays(face, mat, k === 'front' || k === 'back' ? w : deep, 0, { size: [undefined, h], seen: 0, shade });
  if (stable) {
    for (const x of [-w * 0.24, w * 0.24]) s.front.put('barn-door', paint, x, 0, 0.3, { size: [8, h - 1.4, undefined], shade: 1.05 });
    for (const k of ['left', 'right'] as const) s[k].put('barn-door', 'wood', 0, h - 0.6, 0.1, { size: [8, 7.7, undefined] });
    return s;
  }
  s.front.put('door-strapped', paint, 0, 0.3, 0.3, { size: [4.4, 7.4, undefined], shade: 1.05 });
  for (const x of [-w * 0.33, w * 0.33]) { s.front.put('window-shuttered', paint, x, 3.4, 0.3, { size: [5.4, 4.6, undefined] }); s.back.put('window-shuttered', paint, x, 3.4, 0.3, { size: [5.4, 4.6, undefined] }); }
  lamp(s.front, 3.6, 6, 0.1);
  b.put(chimney, stack, w * 0.26, h + rise * 0.6, 0, { size: [chimney === 'chimney-stack' ? 6 : 5, rise * 0.4 + 7, chimney === 'chimney-stack' ? undefined : 5], turn: chimney === 'chimney-stack' ? Math.PI / 2 : 0, seen: 0, shade: stackTone });
  return s;
}
/** The yard, on the top of the hill: where its wall runs, with a gap in front. */
export const YARD = { x: 40, back: -26, front: 60, gate: 8 } as const;
export function yard(b: Raise, wall: (a: readonly [number, number], b: readonly [number, number]) => void, post: Mat, shade: number) {
  const { x, back, front, gate } = YARD;
  b.put('yard', GROUND, 0, 0, (front + back) / 2, { size: [x * 2, 0.1, front - back], seen: 0 });
  for (const [p, q] of [[[-x, front], [-gate, front]], [[gate, front], [x, front]], [[x, front], [x, back]], [[x, back], [-x, back]], [[-x, back], [-x, front]]] as const) wall(p, q);
  for (const s of [-1, 1]) { b.put('block', post, s * (gate + 1.4), 0, front, { size: [4, 12, 4], seen: 0, shade }); b.from(s * (gate - 0.4), 0, front - 4.6, (s * Math.PI) / 2).put('barn-door', 'wood', 0, 0.1, 0, { size: [8, 8.6, undefined], shade: 0.95 }); }
}
/** Where the house and the stable stand in it, each with its front to the yard and on the ground under itself. */
export const home = (b: Raise) => b.apart(-27, 39, -Math.PI / 2), stalls = (b: Raise) => b.apart(27, 39, Math.PI / 2);
/** A piece of the yard's wall that follows the hill, laid by `lay` from one end to the other. */
export const along = (b: Raise, lay: (at: Raise, long: number) => void) => ([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]) => {
  const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 20)), turn = Math.atan2(bz - az, bx - ax);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; lay(b.apart(ax + (bx - ax) * t, az + (bz - az) * t, turn), long / n + 0.2); }
};
