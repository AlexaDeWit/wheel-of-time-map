// Pieces of the Shaido's camp at Malden and of the aqueduct that brings the town its water. src/layers/settlements/malden.ts lays out the
// whole of both with them.
import type { Building, Raise } from '../format';
import { GRAY } from '../altaran-inland/warehouses';
import { AIEL, BRIGHT } from '../camp-perrin/scenes';
import { campfire, SAILS, wagon } from '../camp-sisters/scenes';
import { lay, washing } from '../travelers/build';
import { ASH, CANVAS, GREEN, GROUND, OAK, PURPLE, RED, TAN, WHITE, settle, type Paint } from '../travelers/stuffs';
import { ARM, HUB, LOW_TOP, SPAN } from './parts';

const src = (book: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book, ch })), C = (...c: number[]) => src('CoT', ...c), K = (...c: number[]) => src('KoD', ...c);
/** Every color there is, and far more canvas than dye. */
const LOOTED: readonly Paint[] = [...SAILS, ...SAILS, ...BRIGHT, GREEN, PURPLE, RED];
/** Half a dozen tents that stand near each other, some ninety feet across in all. `own`: how likely they are the Aiel's. */
export function cluster(b: Raise, own = 0.5) {
  const q = b.rng(), turn = b.between(0, Math.PI * 2), shade = b.between(0.88, 1.08);
  if (q < own) lay(b, b.rng() < 0.5 ? 'low-seven' : 'low-six', b.pick(AIEL), 0, 0, 0, { turn, shade, seen: 0 });
  else if (q < own + (1 - own) * 0.5) lay(b, 'peaked-seven', b.pick(LOOTED), 0, 0, 0, { turn, shade, seen: 0 });
  else if (q < own + (1 - own) * 0.8) lay(b, 'walled-five', b.pick(LOOTED), 0, 0, 0, { turn, shade, seen: 0 });
  else for (const [i, [x, z]] of ([[-26, -20], [6, -27], [32, -8], [-22, 20], [14, 20]] as const).entries()) { const p = b.apart(x + b.between(-3, 3), z + b.between(-3, 3), turn + i * 1.3); lay(p, b.pick(['tent-round', 'tent-walled', 'tent-small', 'tent-low'] as const), b.pick(LOOTED), 0, 0, 0, { shade: b.between(0.9, 1.08), seen: 0 }); }
}
/** Sevanna's: a wall-tent of red cloth, held up by two poles. Its door looks to +z. */
export function redTent(b: Raise) {
  lay(b, 'tent-command', RED, 0, 0, 0, { size: [40, 24, 56], seen: 0 });
  for (const s of [-1, 1]) lay(b, 'mast', ASH, 0, 0, s * 13, { size: [0.6, 25.5, 0.6], seen: 2 });
}
/** A cluster of four stands on the ridge, each turned to the same wind. The sails face +z. */
export function windmill(b: Raise) {
  lay(b, 'mill-tower', [GRAY, 0.62], 0, 0, 0, { seen: 0 }); lay(b, 'mill-head', OAK, 0, 36.4, 0, { seen: 0, shade: 1.1 });
  lay(b, 'mill-arms', ASH, 0, HUB - ARM, 13, { seen: 0 }); lay(b, 'mill-sails', CANVAS, 0, HUB - ARM, 13.2, { seen: 0, shade: 1.04 });
}
const TALL = [20, 40, 80, 120] as const;
/** One length of the aqueduct along x. `high`: feet from the ground under it to the top of its roof. */
export function length(b: Raise, high: number, long = SPAN) {
  if (high < 12) { lay(b, 'channel-low', [GRAY, 0.6], 0, Math.min(0, high - LOW_TOP), 0, { size: [long, Math.max(LOW_TOP, high), undefined], seen: 0 }); return; }
  const top = TALL.reduce((a, t) => (Math.abs(Math.log(t / high)) < Math.abs(Math.log(a / high)) ? t : a)); lay(b, `arch-${top}`, [GRAY, 0.6], 0, 0, 0, { size: [long, high, undefined], seen: 0 });
}
const yard = (b: Raise, w: number, d: number) => b.put('yard', GROUND, 0, 0.02, 0, { size: [w, 0.1, d], seen: 0 });

const sevanna: Building = {
  id: 'sevannas-tent', name: 'Sevanna’s tent', place: 'malden-camp', ground: [170, 170], sign: null,
  says: [
    { what: 'The tent is tall and red, with upright walls and two poles in the middle. Nobody else among the Shaido has one like it.', basis: 'book', src: [...C(9), ...K(5)] },
    { what: 'Inside, carpets lie one over another on the ground, and she sits on a great gilded chair.', basis: 'book', src: [...C(9), ...K(5)] },
    { what: 'Low Aiel tents stand all round it, and among them are others of any shape and color that could be carried off.', basis: 'book', src: [...C(8), ...K(5)] },
    { what: 'How large the tent is, and that its walls are of plain cloth outside.', basis: 'guess', why: 'The books call it roomy, and say no more.' },
  ],
  build(b) { yard(b, 166, 166); redTent(b.from(0, 0, -30)); cluster(b.from(-60, 0, 46), 1); cluster(b.from(56, 0, 50), 0); campfire(b.from(-2, 0, 40)); settle(b.parts); },
};
const servants: Building = {
  id: 'malden-gaishain-tents', name: 'The captives’ tents under the wall', place: 'malden-camp', ground: [260, 190], sign: null,
  says: [
    { what: 'The gai’shain sleep in small peaked tents, and it is tight even for five. Muddy lanes run between them, close to the town’s walls.', basis: 'book', src: K(28) },
    { what: 'Carts and wagons stand about among the tents, most of them heaped with loot.', basis: 'book', src: C(9) },
    { what: 'There is always washing to be done.', basis: 'book', src: [...C(9), ...K(28)] },
    { what: 'Which tent stands where.', basis: 'guess', why: 'The book names the lane and the wall, and no more.' },
  ],
  build(b) { yard(b, 256, 186); for (const [x, z, t] of [[-78, -40, 0.2], [8, -46, -0.1], [92, -36, 0.3], [-60, 48, 3]] as const) lay(b.from(x, 0, z), 'peaked-seven', b.pick(SAILS), 0, 0, 0, { turn: t, seen: 0 }); washing(b.from(20, 0, 40, 0.3), WHITE, TAN); loot(b.from(76, 0, 46)); campfire(b.from(-4, 0, 22)); settle(b.parts); },
};
/** A wagon with no team, and what was not worth putting into a tent. */
export function loot(b: Raise) { wagon(b.from(0, 0, 0, b.between(-0.4, 0.4)), { covered: b.rng() < 0.35 }); lay(b, b.pick(['crates', 'casks', 'sacks'] as const), b.pick([OAK, ASH, TAN]), 14, 0, 2, { seen: 2 }); }
const mills: Building = {
  id: 'malden-windmills', name: 'The windmills above Malden', place: 'malden-windmills', ground: [300, 190], sign: null,
  says: [
    { what: 'Four tall windmills of gray stone stand in a clearing on top of a ridge. Their sails are pale, and when one swings low a man could jump up and touch it.', basis: 'book', src: K(26) },
    { what: 'The aqueduct runs along the ground between them, as high as a tall man’s shoulder. Its roof is of stone slabs that two men can lift off.', basis: 'book', src: K(26) },
    { what: 'From there it goes down to the town on high stone arches, with the channel closed in all the way.', basis: 'book', src: [...C(8, 9), ...K(26)] },
    { what: 'The whole head of a mill turns into the wind, and a long pole at the back helps it round.', basis: 'guess', why: 'The book has the heads swing when the wind shifts. Mills with such a pole were common for centuries.' },
    { what: 'What the mills are for. We take them to be pumping water up out of wells in the ridge, into the aqueduct.', basis: 'guess', why: 'They stand where the water passes, and the book mentions gears but no millstones.' },
  ],
  build(b) {
    yard(b, 296, 186); for (const [x, z] of MILL_AT) windmill(b.apart(x, z, 0.5));
    for (let i = -4; i < 4; i++) length(b.from((i + 0.5) * SPAN, 0, 0), LOW_TOP);
  },
};
/** Two on either side of the water. */
export const MILL_AT: readonly (readonly [x: number, z: number])[] = [[-62, -52], [62, -56], [-58, 54], [66, 50]];
export const buildings = [sevanna, servants, mills];
