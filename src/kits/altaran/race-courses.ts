// The two other race courses outside Ebou Dar: that of Heaven by the Great North Road, and that of the Sun before the western wall.
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building, Say } from '../format';
import { TIER, TIERS } from './outdoors';
import { BLUE, GREEN, PLASTER, TEAL } from './stuffs';

const dyed = (b: Biome): Mat => `roof|${b}`;
const CANVAS: readonly Mat[] = ['roof', BLUE, 'sail', TEAL, dyed(Biome.Farmland), GREEN, 'sail', dyed(Biome.BlastedLands)];
/** How high the bank of grass is. */
const BANK = 11.5;
const STONE = 'whitestone';
/** Half the course's width, half the distance between its rows of poles, and half of how long and deep a stand is. */
const FLAT = 62, FRONT = (TIERS * TIER.deep + 3) / 2, OUT = FLAT + 6 + FRONT;

interface Course { id: string; name: string; /** Stands of stone on both sides, or on one with a bank of grass over from it. */ both: boolean; /** How many bays of forty feet. */ bays: number; says: readonly Say[] }
const course = ({ id, name, both, bays, says }: Course): Building => {
  const half = bays * 20, run = half - 70;
  /** A side of it: its middle line, and the way it looks. */
  const sides = both ? [-1, 1] : [-1];
  return {
    id, name, place: 'ebou-dar', ground: [half * 2 + 130, (OUT + FRONT) * 2 + 60], sign: null, says,
    // One row in three stays empty.
    crowd: [...sides.flatMap((s) => Array.from({ length: bays * 2 }, (_, i) => {
      const row = (i * 5 + (s > 0 ? 2 : 0)) % TIERS;
      return [(i - bays + 0.5) * 20, s * (FLAT + 6 + (row + 0.55) * TIER.deep), (row + 1) * TIER.rise, s > 0 ? Math.PI : 0, 15] as const;
    }).filter((_, i) => i % 3 !== 1)),
    ...(both ? [] : Array.from({ length: bays }, (_, i) => { const d = 14 + ((i * 17) % 42); return [(i - bays / 2 + 0.5) * 38, FLAT + 4 + d, ((1.5 + ((d - 3) * 13.5) / 61) * BANK) / 15, Math.PI, 22] as const; }))],
    build(b) {
      b.put('strip', `road|${Biome.Rock}`, 0, 0, 0, { size: [half * 2 + 90, 0.2, FLAT * 2], seen: 0, shade: 1.1 });
      for (const s of [-1, 1]) {
        const side = b.from(0, 0, s * OUT, s > 0 ? Math.PI : 0);
        if (s > 0 && !both) for (let i = 0, n = Math.ceil((half * 2) / 60); i < n; i++) b.from(0, 0, FLAT + 50, Math.PI).put(i === 0 ? 'terrace-bank-tail' : i === n - 1 ? 'terrace-bank-tip' : 'terrace-bank', YARD, ((i + 0.5) / n - 0.5) * half * 2, 0, 0, { size: [(half * 2) / n, BANK, undefined], seen: 0, shade: 1 });
        else {
          for (let i = 0; i < bays; i++) side.put('stone-tiers', STONE, -half + 20 + i * 40, 0, 0, { seen: 0 });
          for (const e of [-1, 1]) side.put('stone-tiers-end', STONE, e * (half + 0.4), 0, 0, { seen: 0 });
          // Awnings over the middle, where those with money sit, on poles at the back and the front of them.
          for (let i = 0, n = Math.floor(bays * 1.1); i < n; i++) {
            const x = (i - (n - 1) / 2) * 21, back = FRONT - TIERS * TIER.deep + 1, dye = CANVAS[(i * 3 + (s > 0 ? 1 : 0)) % CANVAS.length], top = TIERS * TIER.rise + 7;
            side.put('seat-awning', dye, x, top, back + 7.2, { shade: 1.1, when: 'ebou-dar-races' });
            for (const e of [-1, 1]) side.put('awning-pole', 'wood', x + e * 10, TIERS * TIER.rise - 0.2, back, { size: [0.5, 10, 0.5] }).put('awning-pole', 'wood', x + e * 10, TIER.rise * 4 - 0.1, back + 14.2, { size: [0.5, 16.3, 0.5] });
          }
        }
        // A row of poles at each end, which the horses round.
        for (let i = 0; i < 4; i++) for (const e of [-1, 1]) {
          const x = e * run, z = s * (7 + i * 14.5);
          b.put('mast', PLASTER, x, 0, z, { size: [0.8, 34, 0.8], seen: 0 }).put('streamer', CANVAS[(s > 0 ? i : 4 + i) % CANVAS.length], x, 30, z, { size: [b.between(13, 18), 3.6, 2.2], turn: 0.25 + b.between(-0.1, 0.1), seen: 2.4, shade: 1.15 });
        }
      }
      for (let i = 0; i < 8; i++) b.from(run + 7 + b.between(-2, 2), 0.2, -51 + i * 14.5, Math.PI + b.between(-0.12, 0.12)).put('beast-horse', 'wood', 0, 0, 0, { shade: b.between(0.6, 1.5) });
    },
  };
};

const MADE: Say = { what: 'How many rows of seats there are, how long the stands run and the dyes of the canvas.', basis: 'guess', why: 'The book says only that the stands are long and the awnings colourful.' };

export const heaven = course({ id: 'circuit-of-heaven', name: 'The Circuit of Heaven', both: true, bays: 30, says: [
  { what: 'Long tiers of polished stone seats, open at their ends, look down on the course.', basis: 'book', src: [{ book: 'CoT', ch: 1 }] },
  { what: 'In warm weather wealthy patrons sit here on cushions, under colourful canvas awnings, to watch their horses race.', basis: 'book', src: [{ book: 'CoT', ch: 1 }] },
  { what: 'The course is of red clay with a row of poles at each end.', basis: 'inferred', src: [{ book: 'ACoS', ch: 14 }], why: 'So it is at the Silver Circuit, and the same horses run.' },
  { what: 'It lies north of the city, by the Great North Road.', basis: 'inferred', src: [{ book: 'CoT', ch: 1 }], why: 'Mat passes it as he comes round to the north gate from his camp.' },
  MADE,
] });

export const sun = course({ id: 'circuit-of-the-sun', name: 'The Circuit of the Sun', both: false, bays: 24, says: [
  { what: 'It is the third of the city’s race courses, west of the walls.', basis: 'guess', why: 'The novels never name it. The plan of the city in the 1997 guide has it there.' },
  { what: 'Stone seats on one side, as at the Circuit of Heaven, and on the other a bank of grass for those who pay nothing.', basis: 'guess', why: 'Nothing is told of how it looks. This keeps the three courses apart: one of earth, one of stone, and one of both.' },
  MADE,
] });
