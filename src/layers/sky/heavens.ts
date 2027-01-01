// How the sky stands round the globe. The Wheel is this map's sun, and it and the stars are one sky at rest: nothing in it
// follows a place or the camera, so as one flies round the world all of it sweeps past together. From the Westlands the
// Wheel stands over the horizon on the side the light on the land comes from. Farther round the world it sets, as a sun does,
// though the land stays lit: there is no night yet.
//
// Only climbing tips the whole sky, as the edge of the world sinks under the camera. Else the Wheel would be left high
// overhead. So over the Westlands it is always near the edge, and from orbit it rises from behind the globe. All of this
// is this map's own picture and not one from the books.
import type { XY } from '../../contracts';
import type { Dir, Globe } from '../../core/globe';

const MIDDLE: XY = [-500, -750];           // of the Westlands
const OVER = 0.47, RISING = 0.07;          // radians from the edge of the world up to the hub, from the ground there and from orbit
const FROM = 300, TO = 7500;               // miles up between which it goes from one to the other

const mix = (a: Dir, k: number, b: Dir, m: number): Dir => [a[0] * k + b[0] * m, a[1] * k + b[1] * m, a[2] * k + b[2] * m];

/** The sky's own axes, as directions from the middle of the globe: to the Wheel's hub, and to the right and up from there. */
export interface Heavens { to: Dir; right: Dir; up: Dir }
/** For a camera this many miles up. `bearing` is where the light comes from, in radians east of north. */
export function heavens(globe: Globe, miles: number, bearing: number): Heavens {
  const { n, north, east } = globe.footing(MIDDLE), high = Math.max(0, miles), t = Math.min(1, Math.max(0, Math.log(Math.max(high, 1) / FROM) / Math.log(TO / FROM)));
  const el = OVER + (RISING - OVER) * t * t * (3 - 2 * t) - Math.acos(globe.radius / (globe.radius + high)), c = Math.cos(el), s = Math.sin(el);
  const ahead = mix(north, Math.cos(bearing), east, Math.sin(bearing)), right = mix(east, Math.cos(bearing), north, -Math.sin(bearing));
  return { to: mix(n, s, ahead, c), up: mix(n, c, ahead, -s), right };
}
