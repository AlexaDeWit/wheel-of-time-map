// More roofs for a hold. The Aiel farm, herd, weave, throw pots and work metal in their holds. Which roof does what, and what stands before its
// door, is ours.
import type { House, Plot, Raise, Say } from '../../format';
import { face, onTop, shell } from '../build';
import { away, hold, LADDER, PLENTY, SAID, SHARED, up } from '../houses';
import { CLAY, ROCK, tone } from '../mats';
import { AT, type Work } from './work';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });

const before = (work: Work, far: number) => (b: Raise, p: Plot) => { const { s, door } = hold(b, p); AT[work](s.front.from(away(p, door, 0.29), 0, far)); };
/** A second room on the roof, set back among the beds. */
function upper(b: Raise, p: Plot) {
  const s = shell(b, p, { body: p.body, place: p.place, plot: true }), door = face(b, s, p, p.body, { place: p.place });
  onTop(b.from(0, p.h, 0), p, p.body, door > 0 ? -1 : 1);
  s.front.bays('flags', ROCK, Math.min(p.w, 30), 0, { z: 2.6, shade: tone(ROCK) * 1.15 }); up(b, s, p, away(p, door, 0.1));
}

export const range: House[] = [
  { id: 'upper-room-roof', name: 'A roof with a room on top', weight: 2.2, ...SHARED, w: [32, 46], deep: [23, 28], bodies: [CLAY, ROCK], build: upper, says: [...SAID, LADDER, MADE('A second room stands on the roof, among the beds.', 'A family grows, and the next house is too close to build sideways.')] },
  { id: 'smiths-roof', name: 'A smith’s roof', weight: 0.8, ...SHARED, ...PLENTY, w: [34, 46], bodies: [CLAY, ROCK], build: before('smith', 6), says: [...SAID, MADE('A hearth of stones and an anvil stand before it.', 'Every spear needs a point.')] },
  { id: 'herders-roof', name: 'A herder’s roof', weight: 1, ...SHARED, ...PLENTY, w: [34, 46], bodies: [ROCK], build: before('goats', 6.6), says: [...SAID, MADE('A low wall pens in a few goats.', 'The herds graze at stands out in the Waste. We keep a few animals at home for milk.')] },
  { id: 'water-roof', name: 'A roof where water is kept', weight: 0.8, ...SHARED, ...PLENTY, w: [34, 46], bodies: [CLAY, ROCK], build: before('water', 5.8), says: [...SAID, MADE('Tall jars of water stand in rows along the wall.', 'Water is what a hold values most, and somebody has to count it.')] },
];
