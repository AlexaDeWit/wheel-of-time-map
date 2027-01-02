// Tam and Rand al'Thor's farm in the Westwood.
import { GROUND as YARD, THATCH } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';

const all = ['front', 'back', 'left', 'right'] as const;
/** A boarded building under thatch. */
function barn(b: Raise, w: number, d: number, h: number, rise: number) {
  const walls = b.walls(w, d);
  b.put('body', 'wood', 0, 0, 0, { size: [w, h, d], seen: 0 }).roof('thatch', THATCH, { w, deep: d, rise, up: h }).gables('wood', { w, deep: d, rise, up: h });
  for (const k of all) { const wide = k === 'front' || k === 'back' ? w : d; walls[k].bays('boards', 'wood', wide, 1.5, { size: [undefined, h - 1.5], seen: 0 }); walls[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.6] }); }
  return walls;
}

export const farm: Building = {
  id: 'al-thor-farm', name: 'The al’Thor farm', place: null, ground: [230, 220], sign: null,
  says: [
    { what: 'The house is a plain rectangle with most of its rooms on one floor, and two bedrooms and a storeroom under steep thatch.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] },
    { what: 'Its walls are stout wood, and winter has worn most of the whitewash off them.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] },
    { what: 'The barn, the house and the stone pen for the sheep make a triangle round the farmyard. By the pen are an open shed for shearing and a dipping trough of stone.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] },
    { what: 'The curing shed is a tall, tight-walled cone at the edge of the fields. There is a smokehouse and a well.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] },
    { what: 'Firewood is stacked against the side of the house, most of it up to the eaves.', basis: 'book', src: [{ book: 'EotW', ch: 5 }] },
    { what: 'All sizes and distances, and which way each building faces.', basis: 'guess', why: 'The book gives the arrangement and no measures.' },
  ],
  build(b) {
    b.put('yard', YARD, -4, 0, 4, { size: [96, 0.1, 92], seen: 0 });
    const H = { w: 42, d: 26, h: 9.5, rise: 23 }, house = b.apart(0, -52), walls = house.walls(H.w, H.d);
    house.put('body', 'wood', 0, 0, 0, { size: [H.w, H.h, H.d], seen: 0, shade: 1.5 }).roof('thatch', THATCH, { w: H.w, deep: H.d, rise: H.rise, up: H.h }).gables('wood', { w: H.w, deep: H.d, rise: H.rise, up: H.h, shade: 1.5 });
    for (const k of all) { const wide = k === 'front' || k === 'back' ? H.w : H.d; walls[k].bays('boards', 'wood', wide, 1.6, { size: [undefined, H.h - 1.6], seen: 0, shade: 1.5 }); walls[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.8] }); }
    for (const k of ['front', 'back'] as const) {
      walls[k].put('door', 'wood', 0, 0.9, 0.25).put('steps', 'stone', 0, -0.2, 0.4);
      for (const x of [-13, 13]) walls[k].put('window', 'wood', x, 2.9, 0.25);
    }
    for (const k of ['left', 'right'] as const) walls[k].put('window-small', 'wood', 0, H.h + 6, 0.05);
    walls.left.put('window', 'wood', 0, 2.9, 0.25);
    for (const x of [-7.5, 0.5, 8.5]) walls.right.put('firewood', 'wood', x, 0, 0.4, { size: [7.8, x > 8 ? 5 : 7.4, 2] });
    house.put('chimney', 'stone', -12, H.h + H.rise * 0.66, 0, { size: [4.8, 14.5, 4.2], seen: 0 });
    walls.front.put('bench', 'wood', 7, 0, 1.6);

    const big = barn(b.apart(-72, 22, Math.PI * 0.42), 54, 32, 13, 27);
    big.back.put('barn-door', 'wood', 0, 0, 0.25, { size: [12, 11, undefined], shade: 1.1 });
    for (const k of ['left', 'right'] as const) big[k].put('barn-door', 'wood', 0, 14, 0.05, { size: [7.8, 7.8, undefined], shade: 0.95 });
    for (const x of [-18, 18]) big.back.put('window-small', 'wood', x, 6, 0.25);

    // The pen, with a rail gate towards the yard, and the open shed and trough beside it.
    const pen = b.apart(62, 36), side = pen.walls(48, 40);
    for (const k of all) {
      if (k !== 'left') { side[k].bays('stone-wall', 'stone', k === 'right' ? 40 : 48, 0, { seen: 0 }); continue; }
      for (const x of [-14.5, 14.5]) side.left.put('stone-wall', 'stone', x, 0, 0, { size: [10, undefined, undefined], seen: 0 });
      for (const x of [-4.5, 4.5]) side.left.put('fence', 'wood', x, 0, 0);
    }
    for (const z of [-20, 20]) for (const x of [-24, 24]) pen.put('wall-head', 'stone', x, 0, z, { seen: 0 });
    for (const z of [-9.6, 9.6]) pen.put('wall-head', 'stone', -24, 0, z, { seen: 0 });
    const shed = b.apart(56, -6), S = { w: 26, d: 14, h: 8, rise: 11 };
    for (const x of [-12, 0, 12]) for (const z of [-6, 6]) shed.put('box', 'wood', x, -1, z, { size: [0.9, S.h + 2, 0.9], seen: 0, shade: 0.85 });
    shed.roof('thatch', THATCH, { w: S.w, deep: S.d, rise: S.rise, up: S.h }).gables('wood', { w: S.w, deep: S.d, rise: S.rise, up: S.h });
    shed.put('table', 'wood', 3, 0, 0).put('barrel', 'wood', -9, 0, 2);
    b.apart(82, 8).put('trough', 'stone', 0, 0, 0, { size: [9, 2.2, 2.8], seen: 0 });

    const smoke = barn(b.apart(38, -66), 12, 11, 9, 9);
    smoke.front.put('door', 'wood', 0, 0.4, 0.2, { size: [3.8, 6.6, undefined] });
    b.apart(-62, -70).put('curing-shed', 'wood', 0, 0, 0, { seen: 0 }).put('barn-door', 'wood', 0, 0, 9.3, { size: [7.7, 8, 0.6] });
    b.apart(10, -12).put('well', 'stone', 0, 0, 0);
  },
};
