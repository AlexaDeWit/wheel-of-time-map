// What Malkier's builders share: the crane, pale walls under slate, and the ground of the Blight.
import type { Raise, Say } from '../format';
import { book } from '../kandori/build';
import { ILL, ROT, STAINED, STONE } from './stuffs';
import { fly, hang } from '../heraldry/banner';

export { book };
export const WHITE_CRANE: Say = { what: 'The Golden Crane flies on white, as on the flag that Lan is shown. The Companion gives it a blue field.', basis: 'book', src: book('ToM', 23, ['Companion', 'Golden Crane']) };
/** The crane on its white cloth, hung down a wall. `y` is the foot of the cloth. */
export function craneBanner(wall: Raise, x: number, y: number, z = 0.3, k = 1) { hang(wall, 'malkier', x, y, z, 16 * k, 0); }
/** The same in the wind. */
export function craneFlag(b: Raise, x: number, y: number, z: number, { tall = 24, turn = 0.4, k = 1 } = {}) { fly(b, 'malkier', x, y, z, 9 * k, { turn, staff: tall }); }
/** What grows where the Blight has been for forty years. `n` plants in a ring between r0 and r1 from here. */
export function sickly(b: Raise, n: number, r0: number, r1: number, clear: (x: number, z: number) => boolean = () => true) {
  for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
    const a = b.rng() * Math.PI * 2, r = b.between(r0, r1), x = r * Math.cos(a), z = r * Math.sin(a), t = b.between(16, 36), kind = b.rng(), turn = b.rng() * 6; if (!clear(x, z)) continue; i++;
    if (kind < 0.45) b.tree(x, z, t, { kind: 'blighted', shade: b.between(0.85, 1.2) });
    else if (kind < 0.75) b.put('scrub', ILL, x, 0, z, { size: [t * 0.36, t * 0.22, t * 0.36], turn, shade: b.between(0.9, 1.3) });
    else b.put('crown', ROT, x, -t * 0.09, z, { size: [t * 0.4, t * 0.26, t * 0.34], turn, shade: b.between(0.9, 1.3) });
  }
}
/** Stones in a heap against what they fell from. */
export const heap = (b: Raise, x: number, z: number, w: number, h: number, d: number, turn = 0) => b.put('rubble', STONE, x, 0, z, { size: [w, h, d], turn, seen: 0, shade: STAINED * 0.95 });
