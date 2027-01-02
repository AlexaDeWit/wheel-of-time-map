// The inn in Kayacun where Nynaeve asks the men of Malkier whether their king rides alone.
import type { Building } from '../format';
import { dormer, stable } from '../kandori/build';
import { book, corners, hang, horse, horsePost, keep, lamps, LIKE_MARADON, line, mount, openings, peppers, SIZES, spot, stacks, turret, unsigned, wagon, wayIn, yardGate, yardWall } from './build';
import { BLUE, DIM, GROUND, OCHRE, OXBLOOD, PAVING, ROOF, SILVER, SLATE, STONE, TRIM } from './stuffs';

export const queensLance: Building = {
  id: 'queens-lance', name: 'The Queen’s Lance', place: 'kayacun', ground: [150, 156],
  sign: unsigned('A lance with a royal pennant, and a crown.'),
  says: [
    { what: 'Buyers and sellers of ice peppers meet in this merchants’ inn in Kayacun, in a large common room, each with a clerk and a guard, and gems change hands on black velvet.', basis: 'book', src: book('KoD', 20) },
    { what: 'The common room has several tall fireplaces of stone, with a low platform for a musician beside one of them.', basis: 'book', src: book('KoD', 20) },
    { what: 'Here three men of Malkier stood up and shouted that the Golden Crane flies for the Last Battle.', basis: 'book', src: book('KoD', 20) },
    { what: 'It has four great chimneys, and tall windows for the common room.', basis: 'inferred', src: book('KoD', 20), why: 'Several large hearths need as many flues, and dealers in gems want light.' },
    LIKE_MARADON,
    { what: 'Three storeys with a wing behind, a walled yard, and a turret at each front corner.', basis: 'guess', why: 'The book never shows it from outside. Men who carry gems would want walls round them.' },
    { what: 'Ropes of white ice peppers hang by the kitchen door, and sacks of them are on a wagon in the yard.', basis: 'guess', why: 'They are what the town lives by.' }, SIZES,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 65, { size: [148, 0.1, 22], seen: 0 }).put('strip', GROUND, 0, 0.01, -12, { size: [138, 0.08, 126], seen: 0 });
    const at = b.from(-14, 0, 30), n = 7, floor = 11.6, { walls: w, m } = keep(at, { w: 84, deep: 36, h: floor * 3, storeys: 3, rise: 25 }, undefined, undefined, { front: [[0, 42]], back: [[8, 4]] });
    for (const k of ['left', 'right'] as const) corners({ ...w }, m, STONE, [k]);
    line(w, m, 'band', STONE, floor - 0.2); line(w, m, 'cornice', STONE, m.h - 2, ['front', 'back']);
    for (const p of at.parts) if (/band|cornice|quoins/.test(p.shape)) p.shade = TRIM;
    openings(w, m, 'front', n, { paint: OXBLOOD, skip: (k, i) => !k || (k === 1 && i === 3) }); openings(w, m, 'back', 6, { skip: (k, i) => i > 3 || (!k && (i === 3 || i === 2)) });
    for (const k of ['left', 'right'] as const) { openings(w, m, k, 3, { paint: OXBLOOD }); w[k].put('arrowslit', STONE, 0, m.h + 5, 0.1, { shade: TRIM }); }
    for (let i = 0; i < n; i++) if (i !== 3) w.front.put('window-pointed', STONE, spot(m.w, n, i), 1.6, 0.2, { size: [5.4, 8.6, undefined], shade: TRIM });
    // The door, with a stone balcony over it.
    wayIn(w.front, 0, { wide: 6, high: 8.6, shade: 1.15 }); w.front.put('door-strapped', 'wood', 0, floor + 0.8, 0.2, { size: [4, 7.6, undefined] }).put('bowmens-balcony', STONE, 0, floor - 2.3, 0.1, { size: [13, undefined, undefined], shade: TRIM, seen: 5 });
    lamps(w.front, [-6, 6, -36, 36], 7.6);
    hang(w.front, 10.4, floor - 1.2, [['lance', SILVER, 1], ['lance-head', 'metal', 1.1], ['lance-pennant', BLUE, 1.25]], OCHRE);
    for (const s of [-1, 1]) turret(at, s * (m.w / 2 - 0.5), m.deep / 2 - 0.5, m.h + 7, { big: 1.3 });
    for (const i of [1, 2, 4, 5]) dormer(at, spot(m.w, n, i), 0.2, { deep: m.deep, up: m.h, rise: m.rise }, SLATE, ROOF);
    stacks(at, m, [-0.4, -0.14, 0.14, 0.4]);
    for (const x of [-24, -15, 15, 24]) horsePost(at, x, 30); mount(w.front, 30); mount(w.front, -30); horse(at, -13, 30, -0.6, 1); horse(at, 27, 30.5, 0.5, 3);
    // A wing back into the yard: the kitchen, and rooms over it.
    const wing = b.from(-37, 0, -20, -Math.PI / 2), { walls: q, m: v } = keep(wing, { w: 62, deep: 34, h: floor * 2, storeys: 2, rise: 23 }, ['front', 'back', 'left', 'right'], undefined, { back: [[0, 4]] });
    openings(q, v, 'front', 5); openings(q, v, 'back', 5, { paint: OXBLOOD, skip: (k, i) => !k && i > 0 && i < 4 }); openings(q, v, 'right', 2); openings(q, v, 'left', 2, { skip: (k) => !k });
    wayIn(q.back, 0); lamps(q.back, [5], 7.2); peppers(q.back, 14, 2.6, 8); peppers(q.back, -14, 2.6, 8); stacks(wing, v, [-0.1, 0.25]);
    w.back.put('door-strapped', 'wood', 8, 0.4, 0.25, { shade: 1.05 }); lamps(w.back, [3], 7.2);
    // The yard.
    const st = stable(b.from(22, 0, -58), { w: 86, deep: 26, rise: 19, body: STONE, shade: DIM, roof: SLATE }, [-0.3, 0.02, 0.33]);
    for (const p of b.parts.slice(-60)) if (p.shape.includes('chimney')) p.shade = DIM;
    st.front.put('trough', STONE, 12, 0, 5, { shade: TRIM });
    yardWall(b, [66, 46], [66, -70], 11); yardWall(b, [-56, -51], [-21, -51], 11, false); yardWall(b, [28, 46], [39, 46], 11, false); yardWall(b, [57, 46], [66, 46], 11, false); yardGate(b, 48, 46, STONE, DIM * 1.1, SLATE);
    b.put('well', STONE, 4, 0, -16, { shade: TRIM }); const cart = wagon(b, 44, 4, Math.PI / 2, false); for (let i = 0; i < 6; i++) cart.put('box', 'whitestone', -4 + (i % 3) * 3.4, 4.4, i < 3 ? -1.3 : 1.3, { size: [2.6, 2.4, 2.1], turn: 0.12 * (i % 3) - 0.1, seen: 2, shade: 0.9 + 0.06 * (i % 2) });
    horse(b, 20, -34, 1.9, 0); horse(b, 30, -30, 2.6, 2); for (const [x, z] of [[-12, -6], [-9.4, -5.2]]) b.put('barrel', 'wood', x, 0, z); w.back.put('firewood', 'wood', -18, 0, 0.6);
  },
};
