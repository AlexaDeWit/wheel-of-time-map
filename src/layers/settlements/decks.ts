// Hills that a building brings along, and that people walk on though the land doesn't know of them: the one under Caemlyn's palace.
// Pure, and small, as the page reads it too. Feet from the middle of town, x east and z south.
import { hillFt, inCaemlyn } from '../../kits/andor/palace-hill';

interface Deck { /** The part that is drawn as the hill. */ shape: string; /** Feet from the middle to its foot, or a little more. */ reach: number; /** How high one stands on it. 0 beyond. */ ft(x: number, z: number): number }
const DECKS: Readonly<Record<string, Deck>> = {
  caemlyn: { shape: 'andor:terrace-hill', reach: 700, ft: (x, z) => { const [u, v] = inCaemlyn({ x, z }); return hillFt(u, v); } }, // turned half round, so the way back is the same
};
export const deckOf = (place: string): Deck | undefined => DECKS[place];
/** That of a town's parts, if there is one. */
export const deckIn = (parts: readonly { shape: string }[]): Deck | undefined => Object.values(DECKS).find((d) => parts.some((p) => p.shape === d.shape));
