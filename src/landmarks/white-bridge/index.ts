// The White Bridge at Whitebridge: a milk-white arch from the Age of Legends, all of one piece, like a spider's
// web over the Arinelle. From the books: spidery piers that look too frail to hold it, and a deck more than twice
// as high as a riverboat's mast. It comes down in the big paved square in the middle of the town (EotW 26), which the
// town lays. Ours: the length, the exact height, the pattern of the webbing and the way it meets the ground. From afar it is drawn thicker than it is, or it would be thinner than a thread.
import { Vector3 } from 'three/webgpu';
import { bar, Kit, mix, type PlacedLandmark } from '../kit';
import { HALF, RAMP, whiteBridge as plan } from './plan';

const RISE = 270;
/** Height of the deck, t from -1 (west bank) to 1 (east bank). */
const deckFt = (t: number) => 26 + RISE * (1 - t * t);
const line = (n: number, f: (t: number) => Vector3) => Array.from({ length: n + 1 }, (_, i) => f(mix(-1, 1, i / n)));

const whiteBridge: PlacedLandmark = {
  ...plan, levelOverFt: HALF,
  *build(level, style, rich = false) {
    const kit = new Kit(), n = [rich ? 96 : 48, 24, 10][level];
    const DECK = [70, 200, 420][level], stout = [1, 3, 5][level];
    kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF, deckFt(t), 0)), DECK, 9 * stout));
    if (level < 2) {
      for (const s of [-1, 1]) {
        yield;
        const lowFt = (t: number) => 8 + (RISE - 45) * (1 - t * t) ** 0.8, z = (t: number) => s * (DECK / 2 + 46 * t * t);
        kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF * 0.97, lowFt(t), z(t))), 9 * stout, 12 * stout));   // the arch below
        kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF, deckFt(t) + 13, s * DECK / 2)), 3 * stout, 5 * stout)); // the rail
        // Webbing: two crossing sets of threads between arch and deck.
        const threads = [rich ? 72 : 36, 14][level];
        for (let i = 0; i < threads; i++, yield) for (const lean of [-1, 1]) {
          const t = mix(-0.97, 0.97, (i + 0.5) / threads), u = Math.max(-0.99, Math.min(0.99, t + lean * 2.4 / threads));
          kit.add('whitestone', bar([new Vector3(t * HALF * 0.97, lowFt(t), z(t)), new Vector3(u * HALF, deckFt(u) - 4, s * DECK * 0.45)], 3.5 * stout, 3.5 * stout));
        }
      }
      for (let i = 1; i < 8; i++) for (const s of [-1, 1]) for (const lean of [-1, 1]) { // piers, thin as spiders' legs
        const t = mix(-1, 1, i / 8), foot = new Vector3(t * HALF * 0.97, -120, s * (DECK / 2 + 27));
        kit.add('whitestone', bar([foot, new Vector3((t + lean * 0.07) * HALF * 0.97, 8 + (RISE - 45) * (1 - (t + lean * 0.07) ** 2) ** 0.8, s * DECK / 2)], 7 * stout, 7 * stout));
      }
      // It runs down to the ground at either end, all of one piece, and on under it, for the model stands up to ten feet above the ground there.
      for (const s of [-1, 1]) {
        kit.add('whitestone', bar([new Vector3(s * (HALF - 8), deckFt(1) - 20, 0), new Vector3(s * (HALF + RAMP + 100), -41, 0)], DECK + 10, 49));
        for (const z of [-1, 1]) kit.add('whitestone', bar([new Vector3(s * (HALF - 8), deckFt(1) + 13, z * DECK / 2), new Vector3(s * (HALF + RAMP * 0.86), 4, z * DECK / 2)], 3 * stout, 5 * stout));
      }
    }
    return yield* kit.build(style);
  },
};
export default whiteBridge;
