// How much of winter lies on the land. The season layer sets it once a frame from the date in the story. Shaders ask
// for it by place, and plants, which only show near the eye, take what holds at the camera.
import { Vector3, Vector4 } from 'three/webgpu';
import { renderGroup, smoothstep, uniform, vec2 } from 'three/tsl';
import type { XY } from '../contracts';
import type { F, V2 } from './shader';

/** Where the novels show that winter: the Westlands, from Toman Head to the Spine of the World. It is given from the Two
 *  Rivers and Caemlyn to Shienar. That it is milder towards the southern sea is our inference, and for lands that the
 *  story hasn't shown by then nobody knows, so they stay as they are. */
const SOUTH = [-1650, -950] as const, WEST = [-2900, -2500] as const, EAST = [760, 980] as const;

/** The scene's origin in miles, and how deep the winter is, 0 to 1. */
const uWinter = uniform(new Vector3()).setGroup(renderGroup), uEdges = uniform(new Vector4(...WEST, ...EAST));
/** Winter at the camera, 0 to 1. */
export const uHere = uniform(0).setGroup(renderGroup);

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The share of the winter that a place gets. */
export const wintry = ([x, y]: XY) => step(...SOUTH, y) * step(...WEST, x) * (1 - step(...EAST, x));
/** The same in a shader times how deep the winter is. `part` is Surface.part. */
export const winterAt = (part: V2): F => {
  const at = vec2(uWinter.x, uWinter.y).add(part).toVar();
  return smoothstep(...SOUTH, at.y).mul(smoothstep(uEdges.x, uEdges.y, at.x)).mul(smoothstep(uEdges.z, uEdges.w, at.x).oneMinus()).mul(uWinter.z) as unknown as F;
};
/** Once a frame. */
export function setWinter(deep: number, origin: XY, eye: XY) { uWinter.value.set(origin[0], origin[1], deep); uHere.value = deep * wintry(eye); }
