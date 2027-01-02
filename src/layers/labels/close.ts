// Names within a village, shown only to someone who stands near by. Feet from the place's own point, x east
// and z south, as its plan has them; `up` clears the roof. Each should be a name the books use.
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';

export interface Close { name: string; x: number; z: number; up: number; /** How many feet away it is still named. */ reach: number; /** The states of a subject in `changes.ts` that it is there in. Without this it always is. */ when?: readonly [subject: string, ...states: string[]] }

/** Is it there at this date? */
export const isHere = (c: Close, now?: When) => !c.when || c.when.slice(1).includes(stateOf(c.when[0], now));

export const CLOSE: Readonly<Record<string, readonly Close[]>> = {
  'emonds-field': [
    { name: 'The Green', x: -420, z: 96, up: 12, reach: 1400 },
    { name: 'The Winespring', x: -786, z: 6, up: 14, reach: 1100 },
    { name: 'The Winespring Inn', x: 66, z: 78, up: 52, reach: 1400 },
    { name: 'The Spring Pole', x: -690, z: 62, up: 12, reach: 350, when: ['bel-tine', 'as-drawn'] },
    { name: 'The Wagon Bridge', x: 0, z: 0, up: 12, reach: 500, when: ['emonds-field-town', 'as-drawn', 'staked', 'growing'] },
    { name: 'Master Thane’s mill', x: 1000, z: 62, up: 50, reach: 900 },
    { name: 'Master Luhhan’s forge', x: -66, z: -560, up: 30, reach: 600 },
    { name: 'The Archers', x: 94, z: 426, up: 70, reach: 1400, when: ['emonds-field-town', 'town', 'walled'] },
  ],
  'watch-hill': [{ name: 'The White Boar', x: -680, z: -6, up: 52, reach: 1500 }],
  salidar: [{ name: 'The Little Tower', x: -60, z: -63, up: 72, reach: 1500, when: ['salidar', 'mending', 'lived', 'emptied'] }],
  'deven-ride': [{ name: 'The Goose and Pipe', x: -6, z: 130, up: 48, reach: 1000 }],
};
