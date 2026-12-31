// The White Bridge at Whitebridge: one milk-white, seamless arch left from the Age of Legends, high over the
// Arinelle and as fine as spun webbing. The books give no length or height, so the numbers are ours. So is the
// pattern of the webbing. The paved square at the eastern foot is from the books.
import { Vector3 } from 'three';
import { at, bar, block, Kit, mix, type PlacedLandmark } from '../kit';

const HALF = 2_100, RISE = 330, DECK = 70;
/** Height of the deck, t from -1 (west bank) to 1 (east bank). */
const deckFt = (t: number) => 26 + RISE * (1 - t * t);
const line = (n: number, f: (t: number) => Vector3) => Array.from({ length: n + 1 }, (_, i) => f(mix(-1, 1, i / n)));

const whiteBridge: PlacedLandmark = {
  id: 'white-bridge', placeId: 'whitebridge', sizeFt: 2 * HALF + 900, levelOverFt: HALF, river: 'span', spanFt: 3_400,
  build(level, style, rich = false) {
    const kit = new Kit(), n = [rich ? 96 : 48, 24, 10][level];
    kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF, deckFt(t), 0)), DECK, 9));
    if (level < 2) {
      for (const s of [-1, 1]) {
        const lowFt = (t: number) => 8 + (RISE - 45) * (1 - t * t) ** 0.8, z = (t: number) => s * (DECK / 2 + 46 * t * t);
        kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF * 0.97, lowFt(t), z(t))), 9, 12));   // the arch below
        kit.add('whitestone', bar(line(n, (t) => new Vector3(t * HALF, deckFt(t) + 13, s * DECK / 2)), 3, 5)); // the rail
        // Webbing: two crossing sets of threads between arch and deck.
        const threads = [rich ? 72 : 36, 14][level];
        for (let i = 0; i < threads; i++) for (const lean of [-1, 1]) {
          const t = mix(-0.97, 0.97, (i + 0.5) / threads), u = Math.max(-0.99, Math.min(0.99, t + lean * 2.4 / threads));
          kit.add('whitestone', bar([new Vector3(t * HALF * 0.97, lowFt(t), z(t)), new Vector3(u * HALF, deckFt(u) - 4, s * DECK * 0.45)], 3.5, 3.5));
        }
      }
      for (const s of [-1, 1]) kit.add('whitestone', block(260, 330, 190, 0.8), at(s * (HALF + 90), -300, 0)); // springs from the banks
    }
    kit.add('stone', block(560, 316, 620, 0.98), at(HALF + 470, -300, 0)); // the square, on the town's side
    return kit.build(style);
  },
};
export default whiteBridge;
