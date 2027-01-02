// The beasts that graze in the fields round the camera now, for whoever brings them to life. The farmland layer keeps it.
import type { Beast } from './crops';
/** In map miles, and feet above the sea. `turn` is from east towards north, of the way it looks. `seed` is its own number, 0 to 1. */
export interface Grazer { kind: Beast; x: number; y: number; ft: number; turn: number; size: number; seed: number }
/** By field. A field's list is replaced, never changed, and the same field always has the same beasts at the same places. */
export const herds = new Map<string, readonly Grazer[]>();
