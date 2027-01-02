// The Silver Circuit, the great race course south of Ebou Dar: two banks of earth and half a mile of red clay there and back.
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building } from '../format';
import { BLUE, GREEN, PLASTER, TEAL } from './stuffs';

const dyed = (b: Biome): Mat => `roof|${b}`;
const BRIGHT: readonly Mat[] = ['roof', dyed(Biome.Farmland), BLUE, GREEN, 'sail', TEAL, dyed(Biome.BlastedLands)];
const MID = -140, RUN = 750, FLAT = 77, OUT = FLAT + 46; // the course's middle, half the distance between the rows of poles, half its width, and where the banks stand
/** How high a bank is, so far up its slope from the foot. */
const up = (z: number) => 1.5 + (Math.max(0, z - 3) * 13.5) / 61;

export const circuit: Building = {
  id: 'silver-circuit', name: 'The Silver Circuit', place: 'ebou-dar', ground: [2060, 400], sign: null,
  says: [
    { what: 'Horses race to the far end and back on a course of hard-beaten red clay, between two long banks of earth.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'At each end, five hundred paces apart, is a row of tall poles. Streamers of every colour fly from their tops, some of them striped.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Each row has ten poles, in the same ten colours.', basis: 'inferred', src: [{ book: 'ACoS', ch: 14 }], why: 'Ten horses run, and each has to round the far pole that matches the one it starts from.' },
    { what: 'From one crowd to the other it is about fifty paces across.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Thick ropes on posts keep the common folk above from those with money below, and nobles keep under bright parasols.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Bookers wait with their slates, and guards mind their chests of coin.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'In the open beyond wait lacquered coaches, sedan chairs, and scores of horses minded by the stablemen’s guild.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'The banks are fifteen feet high and round off at their ends. There are benches, and lines to tie the horses to. The coaches stand at the end towards the city.', basis: 'guess', why: 'The book gives neither their height nor the plan.' },
  ],
  // Most stand above the ropes, and those with money sit or stand below them.
  crowd: [-1, 1].flatMap((s) => Array.from({ length: 84 }, (_, i) => {
    const z = i % 4 === 3 ? 12 + ((i * 7) % 9) : 29 + ((i * 11) % 30), x = 740 - 1480 * (((i * 37) % 84) / 84) ** 1.25;
    return [MID + x, s * (FLAT + z), up(z), s > 0 ? Math.PI : 0, 16] as const;
  })),
  build(b) {
    b.put('strip', `road|${Biome.Rock}`, MID, 0, 0, { size: [1680, 0.2, FLAT * 2], seen: 0, shade: 1.15 }).put('yard', YARD, 870, 0, 0, { size: [310, 0.1, 380], seen: 0 });
    for (const s of [-1, 1]) {
      const side = b.from(MID, 0, s * OUT, s > 0 ? Math.PI : 0);
      for (let i = 0; i < 28; i++) side.put(i === 0 ? 'terrace-bank-tail' : i === 27 ? 'terrace-bank-tip' : 'terrace-bank', YARD, -810 + i * 60, 0, 0, { seen: 0, shade: 1 });
      for (let i = 0, n = 124; i < n; i++) side.put('crowd-rope', 'wood', ((i + 0.5) / n - 0.5) * 1560, up(25) - 0.2, 46 - 25, { size: [1560 / n, undefined, undefined], shade: 1.1 });
      // Below the ropes: parasols over benches with cushions, thickest near the finish.
      for (let i = 0; i < 84; i++) {
        const t = b.rng(), x = -s * (740 - 1480 * t ** 1.5 + b.between(-9, 9)), z = b.between(7, 18);
        side.put('parasol', b.pick(BRIGHT), x, up(z), 46 - z, { size: [b.between(6, 8), b.between(8, 9.6), b.between(6, 8)], turn: b.between(0, 6), shade: b.between(0.95, 1.25) });
        if (i % 2) side.put('bench', 'wood', x, up(z) - 0.1, 46 - z - 1, { size: [6, undefined, undefined], shade: 1.1 });
      }
      for (const x of [700, 655, 610, 400, 60]) side.put('booker-chest', 'wood', -s * x, 0.1, 50, { turn: b.between(-0.3, 0.3), shade: b.between(0.9, 1.2) });
      // The poles, a row at each end.
      for (let i = 0; i < 5; i++) for (const e of [-1, 1]) {
        const x = MID + e * RUN, z = s * (7.6 + i * 15.2);
        b.put('mast', PLASTER, x, 0, z, { size: [0.9, 42, 0.9], seen: 0 });
        const rank = s > 0 ? i : 5 + i;
        for (const [k, y] of [37.6, 35.2].entries()) { const m = BRIGHT[rank % BRIGHT.length], how = { size: [b.between(16, 24), 4, 2.4] as const, turn: 0.2 + k * 0.3 + b.between(-0.1, 0.1), seen: 2.4 }; b.put('streamer', m, x, y, z, { ...how, shade: 1.15 }); if (rank >= BRIGHT.length) b.put('streamer-bars', m === 'sail' ? 'roof' : 'sail', x, y, z, how); }
      }
    }
    for (let i = 0; i < 10; i++) b.from(MID + RUN + 7 + b.between(-2, 2), 0.2, -67 + i * 15, Math.PI + b.between(-0.12, 0.12)).put('beast-horse', 'wood', 0, 0, 0, { shade: b.between(0.6, 1.5) });
    // Where the carriages wait.
    for (let i = 0; i < 12; i++) { const c = b.from(775 + (i % 4) * 62, 0, [-150, -108, 140][Math.floor(i / 4)], b.between(-0.15, 0.15) + (i % 3 ? 0 : Math.PI)); c.put('coach', BRIGHT[(i * 2 + 1) % BRIGHT.length], 0, 0, 0, { shade: 1.05, seen: 5 }).put('coach-gear', 'wood', 0, 0, 0, { shade: 0.8, seen: 5 }); }
    for (let i = 0; i < 9; i++) b.from(742 + i * 9.5, 0, 96 + b.between(-2, 2), Math.PI / 2 + b.between(-0.2, 0.2)).put('sedan', 'wood', 0, 0, 0, { shade: 0.9 }).put('sedan-curtain', BRIGHT[i % BRIGHT.length], 0, 2.9, 0);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = 790 + i * 38, z = -50 + j * 44; b.put('horse-line', 'wood', x, 0, z, { size: [30, undefined, undefined] }); for (let k = 0; k < 4; k++) if (b.rng() < 0.85) b.from(x - 11 + k * 7.4, 0, z + 5, -Math.PI / 2 + b.between(-0.2, 0.2)).put(k % 3 ? 'beast-horse' : 'beast-horse-grazing', 'wood', 0, 0, 0, { shade: b.between(0.55, 1.6) }); }
  },
};
