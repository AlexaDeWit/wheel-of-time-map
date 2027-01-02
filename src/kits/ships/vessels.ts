// The measures of every ship and boat. The books tell few: the raker's hundred paces, Spray's eighty feet and her mast of
// fifty, the beam and height of the Seanchan ships against a raker's, and how many masts most of them have. The rest is ours.
import type { Form, Forms } from '../format';
import { Model } from '../model';
import { bandOf, hull, shuttersOf, oarsOf, planksOf, ribsOf, wreckOf, type Hull } from './hull';
import { furledOf, sailsOf, spars, type Mast, type Rig } from './rig';

type Draw = (m: Model, rich: boolean) => void;
/** A part whose size is measured from its simple form. */
const form = (draw: Draw, more: Partial<Form> = {}): Form => {
  const m = new Model(); draw(m, true); const size = [0, 1, 2].map((k) => { let a = Infinity, b = -Infinity; for (let i = k; i < m.pos.length; i += 3) { a = Math.min(a, m.pos[i]); b = Math.max(b, m.pos[i]); } return Math.round((b - a) * 10) / 10 || 1; }) as unknown as [number, number, number];
  return { size, stretch: 1.35, keep: 0.8, fine: (q) => draw(q, true), plain: (q) => draw(q, false), ...more };
};
export interface Ship { hull: Hull; rig?: Rig; oars?: readonly [many: number, from: number, to: number, long: number] }
const tiers = (wide: number): NonNullable<Mast['square']> => [[0.15, 0.41, wide, wide * 0.93], [0.43, 0.65, wide * 0.9, wide * 0.74], [0.67, 0.82, wide * 0.72, wide * 0.56], [0.84, 0.96, wide * 0.52, wide * 0.36]];

export const SHIPS = {
  raker: {
    hull: { long: 270, beam: 34, deep: 14, draft: 12, bluff: 1.7, stern: 0.5, sheer: [7, 4], rake: [24, 6], well: 3.5, decks: [[-1, -0.62, 8]], windows: 1, gear: [['hatch', 36, 1.2], ['hatch', -34, 1.2], ['boat', 20], ['capstan', 92], ['wheel', -96], ['cabin', -50, 0.9]] },
    rig: { masts: [{ x: 70, h: 146, r: 1.7, lean: 9, square: tiers(39) }, { x: 3, h: 158, r: 1.8, lean: 10, square: tiers(42) }, { x: -62, h: 142, r: 1.7, lean: 9, square: tiers(38) }, { x: -112, h: 96, r: 1.2, lean: 7, slant: { at: 0.66, yard: 78, steep: 0.95, fore: 0.4 } }], sprit: { long: 46, rise: 17 }, jibs: 3 },
  },
  skimmer: {
    hull: { long: 200, beam: 42, deep: 13, draft: 12, bluff: 2.4, stern: 0.62, sheer: [6, 4], rake: [17, 5], well: 3.5, decks: [[-1, -0.56, 8], [0.7, 1, 4]], windows: 1, gear: [['hatch', 30, 1.4], ['hatch', -26, 1.4], ['boat', 13], ['capstan', 48], ['wheel', -66]] },
    rig: { masts: [{ x: 54, h: 116, r: 1.5, lean: 5, square: tiers(33).slice(0, 3) }, { x: 2, h: 126, r: 1.6, lean: 6, square: tiers(36).slice(0, 3) }, { x: -54, h: 106, r: 1.4, lean: 6, square: tiers(28).slice(0, 3) }], sprit: { long: 36, rise: 14 }, jibs: 2 },
  },
  soarer: {
    hull: { long: 128, beam: 27, deep: 9, draft: 9, bluff: 1.9, stern: 0.55, sheer: [5, 3], rake: [14, 4], well: 3.2, decks: [[-1, -0.64, 7]], windows: 1, gear: [['hatch', 14], ['boat', -12, 0.85], ['capstan', 38], ['wheel', -46]] },
    rig: { masts: [{ x: 30, h: 94, r: 1.2, lean: 16, square: tiers(26).slice(0, 3) }, { x: -20, h: 100, r: 1.3, lean: 17, square: tiers(28).slice(0, 3) }], sprit: { long: 28, rise: 11 }, jibs: 2 },
  },
  darter: {
    hull: { long: 78, beam: 17, deep: 6, draft: 7, bluff: 1.8, stern: 0.5, sheer: [3.6, 2], rake: [10, 3], well: 2.8, decks: [[-1, -0.66, 4]], windows: 0, gear: [['hatch', -6, 0.75], ['wheel', -28]] },
    rig: { masts: [{ x: 7, h: 78, r: 1, lean: 4, square: [[0.17, 0.52, 21, 19], [0.54, 0.8, 18, 13]] }], sprit: { long: 22, rise: 8 }, jibs: 2 },
  },
  greatship: {
    hull: { long: 226, beam: 70, deep: 21, draft: 15, bluff: 5.5, stern: 0.82, sheer: [3, 5], rake: [5, 7], well: 4, decks: [[-1, -0.48, 11], [-1, -0.58, 21], [-1, -0.68, 31], [0.6, 1, 12], [0.68, 1, 22]], windows: 3, balconies: 2, gear: [['hatch', 39, 1.8], ['hatch', -18, 1.8], ['boat', 18, 1.3], ['capstan', 52, 1], ['tiller', -58, 1.6]], strakes: [0.86, 1.1, 0.86, 1.1] },
    rig: { masts: [{ x: 62, h: 138, r: 2.1, lean: 0, square: [[0.26, 0.55, 42, 42], [0.59, 0.86, 33, 33]] }, { x: 4, h: 152, r: 2.3, lean: 0, square: [[0.22, 0.54, 46, 46], [0.58, 0.87, 36, 36]] }, { x: -56, h: 134, r: 2, lean: 0, square: [[0.34, 0.6, 36, 36], [0.64, 0.88, 28, 28]] }], ribbed: true },
  },
  // ---------- Rivers and coasts ----------
  spray: {
    hull: { long: 71, beam: 23, deep: 6.5, draft: 4.5, bluff: 2.9, stern: 0.68, sheer: [3.4, 2], rake: [7, 2], well: 3, decks: [[-1, -0.56, 3], [0.62, 1, 3.5]], windows: 1, gear: [['hatch', 4], ['boat', -9.5, 0.6], ['tiller', -27]] },
    rig: { masts: [{ x: 15, h: 50, r: 0.75, lean: -2, slant: { at: 0.84, yard: 56, steep: 0.85 } }, { x: -17, h: 46, r: 0.7, lean: 1, slant: { at: 0.86, yard: 50, steep: 0.88 } }] },
  },
  runner: {
    hull: { long: 82, beam: 13, deep: 5, draft: 3.5, bluff: 1.5, stern: 0.5, sheer: [3, 1.6], rake: [12, 2], well: 2.8, decks: [[-1, -0.66, 5.5]], windows: 1, gear: [['hatch', 2, 0.8], ['tiller', -32, 0.8]] },
    rig: { masts: [{ x: 18, h: 46, r: 0.65, lean: -2, slant: { at: 0.84, yard: 54, steep: 0.8 } }, { x: -14, h: 44, r: 0.65, lean: 1, slant: { at: 0.86, yard: 50, steep: 0.84 } }] },
  },
  tub: {
    hull: { long: 64, beam: 27, deep: 7, draft: 4.5, bluff: 6, stern: 0.8, sheer: [2.4, 2], rake: [3, 1.5], well: 3, decks: [[-1, -0.54, 6.5]], windows: 1, gear: [['hatch', -4, 1.1], ['hatch', 20, 0.8], ['tiller', -23]] },
    rig: { masts: [{ x: 8, h: 54, r: 0.9, lean: 0, square: [[0.27, 0.84, 20, 19]] }] },
  },
  squat: {
    hull: { long: 116, beam: 38, deep: 11, draft: 9, bluff: 4.2, stern: 0.76, sheer: [3, 3], rake: [6, 3], well: 3.2, decks: [[-1, -0.5, 7.5], [0.66, 1, 6]], windows: 1, gear: [['hatch', 25, 1.2], ['hatch', -12, 1.2], ['boat', 11, 0.9], ['tiller', -42]] },
    rig: { masts: [{ x: 33, h: 76, r: 1.2, lean: 0, square: [[0.24, 0.6, 26, 25], [0.63, 0.84, 18, 15]] }, { x: 2, h: 84, r: 1.3, lean: 0, square: [[0.22, 0.6, 28, 27], [0.63, 0.85, 20, 16]] }, { x: -32, h: 64, r: 1, lean: 1, square: [[0.34, 0.66, 19, 18]] }], sprit: { long: 16, rise: 8 }, jibs: 1 },
  },
  barge: { hull: { long: 84, beam: 25, deep: 4.2, draft: 2.5, bluff: 6, stern: 0.88, sheer: [1.4, 1], rake: [3, 2], well: 3.4, decks: [[-1, -0.78, 1.4]], gear: [['tiller', -33, 0.9]] }, oars: [4, -0.5, 0.62, 30] },
  peaked: { hull: { long: 25, beam: 6.6, deep: 1.9, draft: 1, bluff: 1.9, stern: 0.6, sheer: [4.4, 0.5], rake: [3, 0.6], well: 1.35, gear: [['thwart', 5], ['thwart', 1.4], ['thwart', -1.8], ['cabin', -7.4, 0.58]] }, oars: [2, 0.02, 0.32, 13] },
  many: { hull: { long: 76, beam: 9, deep: 2.6, draft: 1.5, bluff: 1.8, stern: 0.5, sheer: [3, 1.2], rake: [5, 1], well: 1.9, gear: [...Array.from({ length: 10 }, (_, i) => ['thwart', 27 - i * 5.4] as const), ['tiller', -30, 0.7]] }, oars: [20, -0.64, 0.72, 15] },
  twelve: { hull: { long: 36, beam: 7.6, deep: 2.4, draft: 1.3, bluff: 2, stern: 0.55, sheer: [1.4, 0.8], rake: [3, 0.6], well: 1.75, gear: [...Array.from({ length: 6 }, (_, i) => ['thwart', 11.5 - i * 4] as const), ['tiller', -12, 0.7]] }, oars: [6, -0.48, 0.64, 13] },
  fisher: { hull: { long: 22, beam: 7, deep: 2, draft: 1, bluff: 2.3, stern: 0, sheer: [1.2, 1.2], rake: [1.4, 1.4], well: 1.4, gear: [['thwart', 4.6], ['thwart', -4.6]] } },
  bumboat: { hull: { long: 25, beam: 9.6, deep: 2.3, draft: 1.2, bluff: 3.4, stern: 0.7, sheer: [1, 0.6], rake: [1.4, 0.6], well: 1.6, gear: [['thwart', 7.4], ['thwart', -6]] }, oars: [1, 0.44, 0.44, 13] },
} as const satisfies Record<string, Ship>;
export type Name = keyof typeof SHIPS;

/** What stands on the stocks in Illian and Tear: as large as the great ships that lie in those harbours. */
const GREAT: Hull = { ...SHIPS.squat.hull, long: 150, beam: 42, deep: 13, draft: 13 }, SMALL: Hull = { ...SHIPS.spray.hull, draft: 6 };
export const DRAFT = { great: GREAT.draft, small: SMALL.draft };

const made: Record<string, Form> = {};
for (const [name, ship] of Object.entries(SHIPS) as [Name, Ship][]) {
  const h = ship.hull;
  made[`${name}-hull`] = form(hull(h, name === 'greatship' ? 26 : h.long > 60 ? 30 : 18)); made[`${name}-hull-broken`] = form(wreckOf(h));
  if (h.long > 60 && name !== 'greatship') made[`${name}-band`] = form(bandOf(h, 0.72, 0.9), { keep: 1.2 });
  if (name === 'soarer') made[`${name}-shutters`] = form(shuttersOf(h));
  if (ship.rig) { made[`${name}-rig`] = form(spars(h, ship.rig)); made[`${name}-sails`] = form(sailsOf(h, ship.rig)); made[`${name}-furled`] = form(furledOf(ship.rig)); }
  if (ship.oars) made[`${name}-oars`] = form(oarsOf(h, ship.oars[0], [ship.oars[1], ship.oars[2]], ship.oars[3]));
}
for (const [name, h] of [['great', GREAT], ['small', SMALL]] as const) {
  made[`stocks-${name}-ribs`] = form(ribsOf(h, name === 'great' ? 32 : 26)); made[`stocks-${name}-tops`] = form((m, rich) => ribsOf(h, name === 'great' ? 32 : 26, rich ? 0.5 : 0.2)(m, rich)); made[`stocks-${name}-planks`] = form(planksOf(h, 0.58)); made[`stocks-${name}-planks-low`] = form(planksOf(h, 0.3)); made[`stocks-${name}-hull`] = form(hull({ ...h, gear: [] }, 30)); made[`stocks-${name}-hull-broken`] = form(wreckOf(h));
}
export const vessels: Forms = made;
