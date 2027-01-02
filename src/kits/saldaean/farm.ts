// A horse farm in the north of Saldaea, on fields that are watered from a stream.
import type { Building, Raise } from '../format';
import { THATCH, CROPS } from '../../layers/settlements/kits';
import { along, book, horse, horsePost, keep, lamps, LIKE_MARADON, openings, peppers, SIZES, spot, stacks, turret, wagon, wayIn, yardWall } from './build';
import { DIM, GRASS, GROUND, OXBLOOD, PINE, ROOF, SLATE, STONE, TRIM, WATER } from './stuffs';

/** A paddock: split rails on all sides but where its gate is, in the middle of the front. */
function paddock(b: Raise, w: number, d: number) {
  const s = b.walls(w, d); b.put('yard', GRASS, 0, 0, 0, { size: [w, 0.1, d], seen: 0 });
  for (const k of ['back', 'left', 'right'] as const) s[k].bays('fence', 'wood', along(k, { w, deep: d }), 0);
  for (const e of [-1, 1]) s.front.from(e * (w / 4 + 3), 0, 0).bays('fence', 'wood', w / 2 - 6, 0);
}
export const farm: Building = {
  id: 'saldaea-farm', name: 'A horse farm', place: 'saldaea-farm', ground: [330, 300], sign: null,
  says: [
    { what: 'Half the fields of Saldaea are watered by ditches.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'Trollocs raid the north as a matter of course, and in bad years whole villages are lost.', basis: 'book', src: book('LoC', 'prologue', ['TSR', 32]) },
    { what: 'Farms do stand alone here. Mazrim Taim was given one of the seals by an old farmer a few days’ ride from the Blight.', basis: 'book', src: book('LoC', 2) },
    { what: 'Ice peppers grow nowhere but in this country. They are long, white and very hot.', basis: 'book', src: book('Companion', 'ice pepper') },
    { what: 'The sheep are for wool, and the horses for the light cavalry.', basis: 'inferred', src: book('Companion', 'Saldaea', ['CoT', 24]), why: 'The country has a large trade in wool and a great many horsemen. No such farm is shown.' },
    LIKE_MARADON,
    { what: 'A tower house and a long stable that close the yard between them, a wall on the other sides, and paddocks outside it.', basis: 'guess', why: 'A lone farm here needs something to hold until help comes.' },
    { what: 'The ditches run in straight reaches with a footbridge of planks.', basis: 'guess', why: 'The book names them and says no more.' }, SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, -6, 0, -36, { size: [150, 0.1, 104], seen: 0 }).put('yard', GROUND, 20, 0.01, 50, { size: [20, 0.1, 100], seen: 0 });
    // The house: three floors, and a turret to watch from.
    const at = b.from(-52, 0, -42, -Math.PI / 2), floor = 10, { walls: w, m } = keep(at, { w: 40, deep: 32, h: floor * 3, storeys: 3, rise: 24 }, undefined, undefined, { back: [[spot(40, 3, 1), 4]] });
    openings(w, m, 'back', 3, { paint: OXBLOOD, skip: (k, i) => !k && i === 1 }); openings(w, m, 'front', 3); openings(w, m, 'left', 2, { paint: OXBLOOD }); openings(w, m, 'right', 2, { paint: OXBLOOD });
    wayIn(w.back, spot(40, 3, 1)); lamps(w.back, [5], 7); peppers(w.back, -12.6, 2.4, 6); stacks(at, m, [-0.28, 0.3]); turret(at, 20, 15.6, 37, { big: 1.25 }); turret(at, -20, -15.6, 34);
    // The long stable across the yard, with a loft.
    const st = b.from(18, 0, -92), v = { w: 112, deep: 30, h: 15, rise: 23 }, q = st.walls(v.w, v.deep);
    st.put('block', STONE, 0, 0, 0, { size: [v.w, v.h, v.deep], seen: 0, shade: DIM * 1.1 }).roof('slates', SLATE, { ...v, up: v.h, shade: ROOF }).gables(STONE, { ...v, up: v.h, shade: DIM * 1.1 }); for (const k of ['front', 'back', 'left', 'right'] as const) for (const y of [0, 7.5]) q[k].bays('fieldstone', STONE, along(k, v), y, { size: [undefined, 7.5], seen: 0, shade: DIM * 1.1 });
    for (const x of [-42, -14, 14, 42]) q.front.put('barn-door', PINE, x, 0, 0.3, { size: [9, 9.6, undefined], shade: 0.95 }); for (const x of [-28, 0, 28]) q.front.put('window-shuttered', 'wood', x, 5, 0.3); for (let i = 0; i < 8; i++) q.back.put('arrowslit', STONE, spot(v.w, 8, i), 5, 0.2, { size: [undefined, 5, undefined], shade: TRIM });
    for (const k of ['left', 'right'] as const) q[k].put('barn-door', 'wood', 0, 15.4, 0.1, { size: [8, 8, undefined], shade: 1 }); lamps(q.front, [-7, 35], 8); q.front.put('trough', STONE, 0, 0, 9, { shade: TRIM });
    // The wall round the rest, and the way in.
    yardWall(b, [-71, 22], [10, 22], 11); yardWall(b, [30, 22], [76, 22], 11); yardWall(b, [76, 22], [76, -76], 11); yardWall(b, [-71, -62], [-71, -108], 11, false); yardWall(b, [-71, -108], [-38, -108], 11, false); yardWall(b, [-71, 22], [-71, 20], 11, false); yardWall(b, [-71, 22], [-71, -21], 11);
    for (const x of [8.5, 31.5]) b.put('block', STONE, x, 0, 21, { size: [5, 15, 5], seen: 0, shade: DIM * 1.15 }); b.put('box', 'wood', 20, 13.4, 21, { size: [20, 1.1, 1.3], seen: 4, shade: 0.9 }); for (const s of [-1, 1]) b.from(20 + s * 8.6, 0.1, 15.4, Math.PI / 2).put('barn-door', 'wood', 0, 0, -0.2, { size: [9.6, 10.6, undefined], shade: 1 });
    b.put('well', STONE, 4, 0, -28, { shade: TRIM }); wagon(b, 54, -20, 0.3, false); b.from(58, 0, -52).put('hayrick', THATCH, 0, 0, 0); horsePost(b, -18, -34); horsePost(b, -18, -48); horse(b, -15, -40, 1.4, 1); horse(b, 30, -70, 2.9, 0); b.from(-28, 0, 14).put('firewood', 'wood', 0, 0, 0, { size: [9, 5, undefined] });
    // Outside: paddocks to the right, fields to the left, and the ditches between.
    paddock(b.from(104, 0, 90), 104, 96); paddock(b.from(120, 0, -46), 72, 116);
    for (const [x, z, a, c] of [[84, 74, 0.5, 0], [92, 82, 0.9, 2], [122, 104, -1.9, 1], [136, 66, 2.6, 4], [72, 116, 1.5, 3], [116, -20, 0.2, 3], [128, -60, -2.4, 1], [110, -78, 1.1, 0]] as const) horse(b, x, z, a, c);
    const ditch = (c: Raise, long: number) => { c.bays('ditch', GROUND, long, 0, { seen: 3 }); c.put('box', WATER, 0, 0, 0, { size: [long, 0.35, 4.4], seen: 3, shade: 0.9 }); };
    ditch(b.from(-66, 0, 46), 168); ditch(b.from(-66, 0, 138), 168); ditch(b.from(13, 0, 92, Math.PI / 2), 84);
    b.put('box', 'wood', -20, 1.1, 46, { size: [5, 0.35, 10], seen: 2, shade: 1.1 });
    for (let k = 0; k < 4; k++) { const x = -130 + k * 38; for (let i = 0; i < 9; i++) b.put('box', k === 2 ? CROPS[2] : CROPS[(k * 3) % CROPS.length], x, 0, 58 + i * 8.6, { size: [33, 1.5 + 0.3 * ((i + k) % 2), 4.4], seen: 3, shade: 0.95 + 0.06 * (i % 2) }); }
    for (let i = 0; i < 9; i += 1) b.put('box', 'whitestone', -54, 0.5, 58 + i * 8.6, { size: [30, 0.5, 4.7], seen: 1, shade: 0.9 }); // the peppers, ripe among their leaves
  },
};
