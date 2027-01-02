// How the sky stands round the globe, and how it turns. The Wheel is this map's sun. It, the stars and the moon are one
// sky that goes round the world from east to west by the clock alone: nothing in it follows a place or the camera, so
// flying, climbing and turning never move it. Half the world has day, and dawn and dusk sweep over it.
//
// The books tell of ordinary days, months and seasons, and that the Wheel has seven spokes. That the Wheel is the sun, how
// fast a day goes by here, and that the moon wears the ancient sign of the Aes Sedai are this map's own picture.
import type { XY } from '../../contracts';
import type { Dir, Globe } from '../../core/globe';

const MIDDLE: XY = [-500, -750];           // of the Westlands. Hours are told by the sun there
const TAU = Math.PI * 2;
const DAY = 24 * 60;                       // seconds from noon to noon
const SWIFT = 0.6;                         // how much faster the sky goes at the Westlands' midnight, and slower at their noon
const SUN_NORTH = -0.21, MOON_NORTH = 0.18; // radians from the equator: a day in winter, when the full moon rides high. So far apart, the new moon passes clear of the Wheel
const MONTH = 29.530588853;                // days from new moon to new moon
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 86_400_000;
/** The hour over the Westlands when the map opens: the end of the night, with the Wheel behind the world. */
export const OPENING = 0.3;

/** Days since a noon, for turns of an even clock. Nights are short over the Westlands, as there is less to see. So they are long on the
 *  far side of the world. */
const daysOf = (turns: number) => turns - (SWIFT / TAU) * Math.sin(turns * TAU);
function turnsOf(days: number) {
  let u = days;
  for (let i = 0; i < 40; i++) u -= (daysOf(u) - days) / (1 + SWIFT); // never overshoots
  return u;
}
/** The time of day over the Westlands. It passes by itself, or stays at the hour that someone chose. */
export class SkyClock {
  /** Since the noon before the map opened. */
  days = 0.5 + OPENING / 24;
  private goal: number | null = null;
  /** 0..24. */
  get hour() { return (((this.days * 24 + 12) % 24) + 24) % 24; }
  get held() { return this.goal !== null; }
  /** Goes to this hour and stays. The sky turns there quickly, and `at once` only for pictures. */
  hold(hour: number, atOnce = false) {
    this.goal = this.days + (hour - this.hour) / 24;
    if (atOnce) this.days = this.goal;
  }
  /** Turns the sky by so many days, whether it is held or not. */
  turn(days: number) { this.days += days; if (this.goal !== null) this.goal += days; }
  /** Time passes again, from the hour it is. */
  release() { this.goal = null; }
  step(dt: number) {
    if (this.goal === null) this.days = daysOf(turnsOf(this.days) + dt / DAY);
    else this.days += (this.goal - this.days) * (1 - Math.exp(-dt * 5));
  }
}
export const clock = new SkyClock();
/** Days since the last new moon, for a real date: the map opens under the moon that its visitor has. */
export const moonAge = (ms: number) => (((ms / 86_400_000 - NEW_MOON) % MONTH) + MONTH) % MONTH;

const cross = (a: Dir, b: Dir): Dir => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Directions from the middle of the globe: to a thing in the sky, and to the right and up (north) from there. */
export interface Hung { to: Dir; right: Dir; up: Dir }
const hung = (lon: number, lat: number): Hung => {
  const c = Math.cos(lat), s = Math.sin(lat), to: Dir = [c * Math.sin(lon), s, c * Math.cos(lon)], up: Dir = [-s * Math.sin(lon), c, -s * Math.cos(lon)];
  return { to, up, right: cross(to, up) };
};
export interface Heavens {
  wheel: Hung; moon: Hung;
  /** The moon's face: 1 at new moon, 0 at half, -1 at full. And the side that is light, 1 right or -1 left. */
  face: [dark: number, side: number];
}
/** `days` since a noon over the Westlands, `age` days since a new moon. */
export function heavens(globe: Globe, days: number, age: number): Heavens {
  const n = globe.at(MIDDLE[0], MIDDLE[1]), lon = Math.atan2(n[0], n[2]) - (days % 1) * TAU, ahead = ((age / MONTH) % 1) * TAU, dark = Math.cos(ahead);
  return { wheel: hung(lon, SUN_NORTH), moon: hung(lon + ahead, MOON_NORTH), face: [dark, Math.sin(ahead) < 0 ? -1 : 1] };
}
