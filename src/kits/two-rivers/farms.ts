// Two large farms of the Two Rivers: the Aybaras' by the Waterwood, with the graves of their family, and Jac al'Seen's in the
// open country below Watch Hill. Their fields, ponds and lanes are in src/layers/settlements/farms.ts.
import { EARTH, GROUND as YARD, GRASS } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { stable } from './inns';
import { book, chimney, doorway, lights, raise, SIDES, SIZES, spread, type Frame } from './build';

/** A wing of a farmhouse: whitewashed and timbered like the cottages, its front towards +z. */
function wing(b: Raise, f: Partial<Frame> & { w: number; deep: number }, { doors = [0], hearths = [0] }: { doors?: readonly number[]; hearths?: readonly number[] } = {}) {
  const two = (f.floors ?? 1) > 1, F: Frame = { h: two ? 17 : 9.5, rise: f.deep * 0.84, ...f }, s = raise(b, F), n = Math.max(2, Math.round(F.w / 12)), clear = (x: number) => doors.every((d) => Math.abs(d - x) > 5.6);
  for (const y of two ? [3, 11] : [3]) { lights(s.front, spread(n, F.w * 0.94).filter((x) => y > 3 || clear(x)), y, 4.2, 5); lights(s.back, spread(Math.max(2, n - 2), F.w * 0.84), y, 4, 5); }
  for (const k of ['left', 'right'] as const) s[k].put('window-small', 'wood', 0, F.h + 5, 0.1);
  for (const x of doors) doorway(s.front, x, { wide: 4.4, high: 7 });
  for (const x of hearths) chimney(b, F, x, 0, 4.5, 4.2);
  return s;
}
/** Boards, a great door towards +z and a loft, steep enough to shed a winter's snow. */
function barn(b: Raise, w: number, deep: number) {
  const h = 13.5, s = raise(b, { w, deep, h, rise: deep * 0.86, skin: 'boards' });
  s.front.put('barn-door', 'wood', 0, 0, 0.25, { size: [12, 11, undefined], shade: 1.1 });
  for (const k of ['left', 'right'] as const) s[k].put('barn-door', 'wood', 0, h + 1, 0.05, { size: [7.8, 7.8, undefined], shade: 0.95 });
  for (const x of [-w * 0.34, w * 0.34]) { s.front.put('window-small', 'wood', x, 6, 0.25); s.back.put('window-small', 'wood', x, 6, 0.25); }
  return s;
}
const curing = (b: Raise, x: number, z: number, turn: number) => b.apart(x, z, turn).put('curing-shed', 'wood', 0, 0, 0, { seen: 0 }).put('barn-door', 'wood', 0, 0, 9.3, { size: [7.7, 8, 0.6] });
/** A pen of stone or rails, `w` by `d`, with a gate in the middle of its front. */
function pen(b: Raise, w: number, d: number, of: 'stone-wall' | 'fence') {
  const s = b.walls(w, d), mat = of === 'fence' ? 'wood' : 'stone';
  for (const k of SIDES) {
    const wide = k === 'left' || k === 'right' ? d : w;
    if (k !== 'front') { s[k].bays(of, mat, wide, 0, { seen: 0 }); continue; }
    for (const e of [-1, 1]) s.front.from((e * (wide / 2 + 5)) / 2, 0, 0).bays(of, mat, wide / 2 - 5, 0, { seen: 0 });
    s.front.put('fence', 'wood', 0, 0, 0, { size: [10, undefined, undefined], shade: 1.15 });
  }
  if (of === 'stone-wall') for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.put('wall-head', 'stone', x, 0, z, { seen: 0 });
}

export const aybaraFarm: Building = {
  id: 'aybara-farm', name: 'The Aybara farm', place: 'aybara-farm', ground: [300, 250], sign: null,
  says: [
    { what: 'This is a sprawling farm, and several families live on it together: Perrin’s parents, his sisters and brother, two uncles with their wives and children, and a great-aunt.', basis: 'book', src: book('TSR', 29, ['TSR', 40]) },
    { what: 'The old house has been added to on both sides, a wing for each new household.', basis: 'guess', why: 'Somebody has to sleep somewhere. The book only calls the farm sprawling.' },
    { what: 'Barns, a stone sheep pen, a goat shed, two curing sheds and a well lie round one long yard.', basis: 'inferred', src: book('EotW', 5, ['TSR', 32]), why: 'These are what other farms of the Two Rivers have, and a family of this size needs more of each.' },
    SIZES,
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 6, { size: [150, 0.1, 96], seen: 0 });
    const old = b.apart(-4, -66), s = wing(old, { w: 58, deep: 27, floors: 2 }, { doors: [-6], hearths: [-20, 14] });
    s.back.put('firewood', 'wood', 14, 0, 0.5, { size: [12, 5.6, undefined] }); s.front.put('bench', 'wood', 8, 0, 1.6);
    wing(b.apart(-52, -52, Math.PI / 2), { w: 44, deep: 24 }, { doors: [6], hearths: [-8] }).back.put('firewood', 'wood', -8, 0, 0.5, { size: [11, 4.6, undefined] });
    wing(b.apart(46, -60), { w: 40, deep: 24, skin: 'boards' }, { doors: [-4], hearths: [12] }).front.put('bench', 'wood', 7, 0, 1.6);
    barn(b.apart(-112, 22, -Math.PI / 2), 66, 34); barn(b.apart(112, 2, Math.PI / 2), 54, 32);
    stable(b.apart(-34, 84, Math.PI), 52, 24); // for the goats, and the plow horses
    curing(b, -104, -62, 0.4); curing(b, -126, -94, 0.7);
    pen(b.apart(62, 82, Math.PI), 64, 48, 'stone-wall'); b.apart(62, 50).put('trough', 'stone', -22, 0, 0, { size: [9, 2.2, 2.8], seen: 0 });
    b.apart(14, -14).put('well', 'stone', 0, 0, 0); b.apart(-62, 30).put('cart', 'wood', 0, 0, 0, { turn: 0.7 });
    const plot = b.apart(20, -100); for (const k of ['left', 'right', 'back'] as const) plot.walls(64, 34)[k].bays('fence', 'wood', k === 'back' ? 64 : 34, 0, { seen: 1.5 }); // a kitchen garden
  },
};

/** Where the long row of new graves lies, and how far apart they are. */
const NEW = { z: 34, one: 6.4, many: 14 } as const;
export const aybaraGraves: Building = {
  id: 'aybara-graves', name: 'The graves of the Aybaras', place: 'aybara-farm', ground: [124, 92], sign: null,
  says: [
    { what: 'Under the apple trees on a low hill, generations of the family are buried. Grass has closed over them, and their carved wooden headpieces are cracked and hard to read. The oldest dates are almost three hundred years back.', basis: 'book', src: book('TSR', 40) },
    { what: 'In one long row are fourteen new mounds, with wet earth still to be seen through the grass.', basis: 'book', src: book('TSR', 29, ['TSR', 40]) },
    { what: 'The row is drawn without headpieces.', basis: 'inferred', src: book('TSR', 40), why: 'Only the old ones are said to have them, and the men of the village had to bury fourteen people in one day.' },
    { what: 'How many old graves there are, and how they lie.', basis: 'guess', why: 'The book says generations, and no number.' },
  ],
  build(b) {
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 11 + b.between(-2.4, 2.4), z = -34 + r * 12.5 + b.between(-1.6, 1.6), age = r / 4, skip = b.rng() > 0.55 + 0.35 * age, at = b.apart(x, z, b.between(-0.07, 0.07)), high = b.between(3.1, 3.9) * (0.72 + 0.28 * age);
      if (skip) continue;
      at.put('headpiece', 'wood', 0, 0, -3.4, { size: [2.1, high, undefined], turn: b.between(-0.12, 0.12), shade: 0.62 + 0.3 * age, seen: 2 }); // the older, the grayer and the lower
      if (age > 0.2) at.put('grave', GRASS, 0, 0, 0.6, { size: [2.7, 0.35 + 0.5 * age, 6.6], shade: 1.06, seen: 3 });
    }
    for (let i = 0; i < NEW.many; i++) { // the children's are shorter
      const small = i % 5 > 2 || i === 13, at = b.apart((i - (NEW.many - 1) / 2) * NEW.one, NEW.z + b.between(-0.5, 0.5), b.between(-0.05, 0.05));
      at.put('grave', EARTH, 0, 0, 0, { size: [3, b.between(1.1, 1.4), small ? 5 : 7], shade: 0.8, seen: 0, when: 'aybara-graves-new' });
    }
  },
};

export const alSeenFarm: Building = {
  id: 'al-seen-farm', name: 'The al’Seen farm', place: 'al-seen-farm', ground: [420, 340], sign: null,
  says: [
    { what: 'The farmhouse rambles under its thatch, and round it are three tall barns and five sheds for curing tabac.', basis: 'book', src: book('TSR', 32) },
    { what: 'Sheep with black faces fill a cote with stone walls. Rails keep the spotted milk cows away from the black cattle, and the pigs have a wallow.', basis: 'book', src: book('TSR', 32) },
    { what: 'When the Trollocs come back, cousins and neighbours move in, and their carts crowd the yard. Boys with bows keep watch from the thatch.', basis: 'book', src: book('TSR', 32) },
    { what: 'How the buildings lie round the yard.', basis: 'guess', why: 'The book counts them and doesn’t say where they stand.' },
    SIZES,
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 10, { size: [170, 0.1, 120], seen: 0 });
    const s = wing(b.apart(0, -74), { w: 66, deep: 28, floors: 2 }, { doors: [-8], hearths: [-24, 16] });
    s.front.put('bench', 'wood', 6, 0, 1.6); s.back.put('firewood', 'wood', -12, 0, 0.5, { size: [12, 6, undefined] });
    wing(b.apart(-56, -62, Math.PI / 2), { w: 50, deep: 25 }, { doors: [4], hearths: [-10] });
    wing(b.apart(54, -84), { w: 42, deep: 25 }, { doors: [0], hearths: [10] }); wing(b.apart(86, -62, -Math.PI / 2), { w: 38, deep: 22, skin: 'boards' }, { doors: [-4], hearths: [8] });
    barn(b.apart(-128, 6, -Math.PI / 2), 74, 38); barn(b.apart(128, 26, Math.PI / 2), 68, 36); barn(b.apart(-20, 96, Math.PI), 72, 38);
    for (let i = 0; i < 5; i++) curing(b, -168 + i * 33, -132 - (i % 2) * 9, 0.2 * (i - 2));
    pen(b.apart(104, 118, Math.PI), 92, 62, 'stone-wall');                                                     // the cote
    pen(b.apart(-142, 84), 58, 56, 'fence'); pen(b.apart(-142, 140, Math.PI), 58, 56, 'fence');                // milk cows, and beef
    pen(b.apart(150, -96), 32, 36, 'fence'); b.apart(150, -96).put('yard', EARTH, 0, 0.05, 2, { size: [28, 0.1, 22], seen: 0, shade: 0.7 }); // the pigs
    b.apart(22, -20).put('well', 'stone', 0, 0, 0); b.apart(-74, 52).put('trough', 'stone', 0, 0, 0, { size: [9, 2.2, 2.8], seen: 0 });
    for (const [x, z, turn] of [[-62, 6, 0.3], [-48, 26, 0.5], [58, 12, 2.7], [64, 34, 2.9], [-8, 36, 1.3], [84, -14, 1.7]] as const) b.apart(x, z).put('cart', 'wood', 0, 0, 0, { turn, when: 'al-seen-kin' });
  },
};
