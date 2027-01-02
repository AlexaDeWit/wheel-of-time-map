// The gates in the great wall round Caemlyn, with a stretch of the wall to either side.
import { Biome } from '../../contracts';
import { LANE, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { D, H as WALL, W } from './gate-parts';
import { book, SIZES } from './inns';
import { DARK, RED } from './mats';

const THICK = 16, PALE = 1.28, SILVER: Mat = `stone|${Biome.Ice}`;
/** A round tower to `high`, streaked, with the banner of Andor over it. */
function tower(at: Raise, high: number, wind: number) {
  at.put('drum', 'stone', 0, 0, 0, { size: [36, high, 36], seen: 0, shade: PALE }).put('drum-top', 'stone', 0, high - 4, 0, { seen: 0, shade: PALE });
  at.put('streaks-round', 'whitestone', 0, 0, 0, { size: [undefined, high, undefined], seen: 0 }).put('streaks-round', SILVER, 0, 0, 0, { size: [undefined, high, undefined], turn: 2, seen: 0 });
  for (const [a, y] of [[1.2, 0.3], [1.9, 0.52], [1.3, 0.74], [-1.5, 0.42], [-1.1, 0.7]] as const) at.from(16.1 * Math.cos(a), 0, 16.1 * Math.sin(a), a - Math.PI / 2).put('arrowslit', 'stone', 0, high * y, 0.15, { shade: PALE });
  const fly = at.from(0, high + 1, 0, wind); fly.put('flagpole', 'wood', 0, 0, 0, { seen: 2 }).put('banner', RED, 0.2, 23, 0, { seen: 0, shade: 2.3 });
  for (const s of [-1, 1]) fly.from(4.8, 23.5, s * 0.08, s > 0 ? 0 : Math.PI).put('lion-great', 'whitestone', 0, 0, 0, { seen: 2, shade: 1.1 });
}

export const gate: Building = {
  id: 'caemlyn-gate', name: 'A gate of Caemlyn', place: 'caemlyn', ground: [324, 110], sign: null,
  says: [
    { what: 'A sheer wall of pale gray stone, fifty feet high and streaked with silver and white.', basis: 'book', src: book('EotW', 35, ['LoC', 10]) },
    { what: 'Round towers rise well above the wall, each with a banner: the White Lion on red.', basis: 'book', src: book('EotW', 35, ['TDR', 45]) },
    { what: 'The way in is one vaulting arch between two towers. A giant could walk through it, or ten side by side.', basis: 'book', src: book('EotW', 35) },
    { what: 'The arch is twenty feet high.', basis: 'book', src: book('TDR', 45, ['CoT', 'prologue']) },
    { what: 'Towers of eighty-four feet, seventy-five feet apart.', basis: 'guess', why: 'The books say only that they stand high above the wall. So close to each other, archers on two of them can reach all of the ground between.' },
    { what: 'The arch is sixty feet wide, much wider than high, so that both halves of the boulevard go out by it.', basis: 'guess', why: 'The books give its height, and have ten giants pass it side by side. Six feet of road for each is the least they would need.' },
    { what: 'Battlements along the wall.', basis: 'book', src: book('KoD', 13) },
    { what: 'The iron on the gates and the White Lion over the arch.', basis: 'guess', why: 'Neither is described.' },
    SIZES,
  ],
  build(b) {
    const gateAt = 52, next = gateAt + 75, end = 160, wind = 0.5;
    for (const s of [-1, 1]) {
      const x0 = W / 2, long = end - x0, mid = s * (x0 + long / 2), at = b.from(mid, 0, 0);
      at.put('block', 'stone', 0, 0, 0, { size: [long, WALL, THICK], seen: 0, shade: PALE });
      for (const wall of [at.walls(long, THICK).front, at.walls(long, THICK).back]) {
        wall.bays('ashlar-great', 'stone', long, 0, { size: [undefined, WALL, undefined], seen: 0, shade: PALE }); wall.bays('streaks', 'whitestone', long, 0, { seen: 0 });
        wall.from(9, 0, 0).bays('streaks', SILVER, long - 20, 0, { seen: 0 });
      }
      at.from(0, 0, THICK / 2 - 1.2).bays('battlement', 'stone', long, WALL, { seen: 0, shade: PALE }); at.put('box', 'stone', 0, WALL, -THICK / 2 + 0.6, { size: [long, 3.2, 1.2], seen: 0, shade: PALE });
      tower(b.from(s * gateAt, 0, 2), 84, wind); tower(b.from(s * next, 0, 2), 84, wind);
      // The leaves are swung right back against the inside of the wall.
      b.from(s * 46, 0, -D / 2 - 2.2, s > 0 ? 0 : Math.PI).put('great-leaf', 'wood', 0, 0, 0, { seen: 0, shade: 0.95 });
    }
    b.put('archway', 'stone', 0, 0, 0, { seen: 0, shade: PALE });
    for (const s of [-1, 1]) { const face = b.from(0, 0, (s * D) / 2, s > 0 ? 0 : Math.PI); face.from(0, WALL, -1.2).bays('battlement', 'stone', 78, 0, { seen: 0, shade: PALE }); }
    b.put('lion-great', 'whitestone', 0, 28.5, D / 2, { size: [12.5, 12.5, 0.7], seen: 0, shade: 1.08 });
    for (const s of [-1, 1]) b.from(s * 33.5, 0, D / 2 + 0.8).put('lantern', DARK, 0, 9.5, 0.2).put('lamplight', 'glow', 0, 9.64, 1.2, { seen: 1 });
    b.put('strip', LANE, 0, 0, 0, { size: [58, 0.1, 108], seen: 0 });
  },
};
