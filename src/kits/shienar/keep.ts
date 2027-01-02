// The keep of Fal Dara, on the highest hill of the town, with its moat and the paved ground round it.
// The books name its parts but not where they lie. What is known of that: the gate leads into the outer courtyard; a smaller
// court with a fountain lies on the way from there to the Lord's Stable on the north side, which is built into the wall, with a
// smithy across its yard and the sally gate round the corner; the Dog Gate is at the back. Front is south here.
import { GROUND, PAVING, WATER } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { Biome } from '../../contracts';
import { hoardings, lamp, stones, streetLamp } from '../borderland/build';
import { garden, hall, SHINGLE, VAST } from './halls';
import { inside } from './keep-rooms';
import { curtain, flag, gateway, hawkBanner, IRON, parapet, roundTower, squareTower, STEEL, steps } from './forts';

/** The keep's side, how thick its wall is, its walk above the courts, the moat's width and depth, and the square beyond. */
const W = 440, THICK = 14, WALK = 44, MOAT = 60, DEEP = 30, OUT = 240, IN = W / 2 - THICK;
/** Where the bridges lie on each side: how far along it, and half the width of the gap. */
const WAYS: Partial<Record<'front' | 'back' | 'left' | 'right', readonly [number, number]>> = { front: [0, 11], right: [120, 5.5], back: [0, 3.5] };
const all = ['front', 'back', 'left', 'right'] as const;

export const keep: Building = {
  id: 'fal-dara-keep', name: 'The keep of Fal Dara', place: 'fal-dara', ground: [1044, 1044], sign: null,
  says: [
    { what: 'This massive stone fortress is in the middle of the town, on its highest hill. Even its courtyards are ringed with towers and battlements.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 1 }] },
    { what: 'Polished stone faces the dry moat, which is ten paces deep and twenty wide. Steel spikes crowd its bottom, sharp and as tall as a man. A low slanted wall runs round it.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 3 }] },
    { what: 'A timber drawbridge leads to gates with a portcullis, between towers.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'The square outside is paved, and a hundred paces wide from the wall to the first streets.', basis: 'book', src: [{ book: 'TGH', ch: 3 }] },
    { what: 'Half a dozen smithies work in the outer courtyard, a huge square laid with big paving blocks. Archers’ balconies look down on it.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 2 }] },
    { what: 'The tower where Lan taught Rand the sword is ten paces across on top, behind a chest-high crenellated wall.', basis: 'book', src: [{ book: 'TGH', ch: 1 }] },
    { what: 'The Lord’s Stable, tall and long, is built into the wall on the north side. It keeps horses on two floors, big windows face the yard, and there is a smithy across from it.', basis: 'book', src: [{ book: 'TGH', ch: 2 }] },
    { what: 'At the back is the Dog Gate, where one man on foot can just get through. Trollocs came in and left by it.', basis: 'book', src: [{ book: 'TGH', ch: 3 }, { book: 'TGH', ch: 6 }] },
    { what: 'There is a bell tower, a small court with a fountain, and gardens, among them one below the women’s apartments and Lord Agelmar’s own.', basis: 'book', src: [{ book: 'TGH', ch: 2 }, { book: 'TGH', ch: 5 }] },
    { what: 'Archers shoot at butts of straw in a yard beside the wall, where fletchers have their stalls.', basis: 'inferred', src: [{ book: 'TGH', ch: 2 }], why: 'Fletchers’ stalls line the outer courtyard, and so many bowmen must practise somewhere. Where the yard lies is a guess.' },
    { what: 'The ground slopes up to the moat on every side.', basis: 'inferred', src: [{ book: 'EotW', ch: 46 }], why: 'The keep stands on the top of a hill.' },
    { what: 'The four towers along the side walls are ten paces across on top. One of them stands for the tower of the sword lessons.', basis: 'guess', why: 'The book does not say where in the keep that tower is.' },
    { what: 'The sally gate and the Dog Gate have narrow bridges of their own.', basis: 'guess', why: 'Both are used in the story, and the moat runs all the way round. How one crosses it there is not told.' },
    { what: 'How large it is, which building stands where, its heights, and its steep shingled roofs.', basis: 'guess', why: 'The books give none of it. The plan puts each place where the walks through the keep in TGH 2 and 3 can happen, and the roofs follow the town’s.' },
  ],
  inside,
  build(b) {
    // ---------- Outside: the slope, the moat, the bridge ----------
    const lip = W / 2 + MOAT, far = lip + OUT, rim = b.walls(lip * 2, lip * 2), K = b.from(0, DEEP, 0), wall = b.walls(W, W);
    b.put('strip', GROUND, 0, 0, 0, { size: [lip * 2, 0.15, lip * 2], seen: 0, shade: 0.7 });
    for (const k of all) {
      rim[k].put('terrace-slope', PAVING, 0, 0, 0, { size: [far * 2, DEEP, OUT], seen: 0 });
      const way = WAYS[k]; // the low wall is open where a bridge lands
      for (const [x0, x1] of way ? [[-lip, way[0] - way[1]], [way[0] + way[1], lip]] : [[-lip, lip]]) rim[k].from((x0 + x1) / 2, DEEP, 2.5).bays('moat-wall', 'stone', x1 - x0, 0, { seen: 5 });
      for (let i = 0; i < 7; i++) wall[k].put('spike-field', STEEL, (i - 3) * 71.4 + 30, 0, MOAT / 2, { size: [71.4, undefined, 54], shade: 0.9 });
    }
    wall.front.put('block', 'stone', 0, 0, MOAT - 12, { size: [22, DEEP - 1, 24], seen: 0 }).put('drawbridge', 'wood', 0, DEEP - 2, 17, { size: [14, undefined, 38], shade: 1.15, seen: 0 });
    for (const s of [-1, 1]) { rim.front.from(s * 16, 0, 5).put('block', 'stone', 0, 0, 0, { size: [7, DEEP + 9, 7], seen: 0 }).put('brazier', IRON, 0, DEEP + 9, 0, { shade: 1.2 }).put('lamplight', 'glow', 0, DEEP + 11.5, 0, { size: [0.63, 1.2, 0.63] }); }

    // ---------- The wall ----------
    b.put('terrace', 'stone', 0, 0, 0, { size: [W - 2, DEEP, W - 2], seen: 0 });
    K.put('strip', PAVING, 0, 0.02, 0, { size: [IN * 2, 0.1, IN * 2], seen: 0, shade: 0.95 });
    const gateHalf = 13.75, top = DEEP + WALK;
    for (const k of all) {
      if (k === 'front') for (const s of [-1, 1]) curtain(wall.front, s * (W / 2 + gateHalf) / 2, W / 2 - gateHalf, top, { thick: THICK, from: 2, face: VAST });
      else curtain(wall[k], 0, k === 'back' ? W : W - THICK * 2, top, { thick: THICK, from: 2, face: VAST });
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) roundTower(b, x * (W / 2 - 6), z * (W / 2 - 6), 46, top + 24, { from: DEEP, slits: 2, face: Math.atan2(x, z) });
    for (const k of ['left', 'right'] as const) for (const x of [-72, 72]) { const t = wall[k].from(x, 0, 0); roundTower(t, 0, -2, 30, top + 14, { from: DEEP, slits: 1 }); }
    flag(b, W / 2 - 6, top + 24, W / 2 - 6, { tall: 30 }); flag(b, -W / 2 + 6, top + 24, W / 2 - 6, { tall: 30 });

    // The gate, between two stout towers.
    const gate = wall.front.from(0, DEEP, 0), g = gateway(gate, 0, 34, 58);
    parapet(gate, g.w, 58);
    for (const s of [-1, 1]) { roundTower(gate, s * 34, -4, 46, 76, { slits: 2 }); gate.from(s * 34, 0, 0).put('block', 'stone', 0, 0, -22, { size: [30, 58, 30], seen: 0 }); hawkBanner(gate, s * 34, 26, 17.2, 1.15); }
    for (const s of [-1, 1]) lamp(gate, s * 10.5, 9, 0.4);

    // ---------- The outer courtyard, 190 by 170 ----------
    const C = { x: 95, z0: 34, z1: IN }, mid = (C.z0 + C.z1) / 2, long = C.z1 - C.z0;
    const west = hall(K.from(-C.x - 32, 0, mid, Math.PI / 2), long, 64, 38, { rise: 48, sides: ['back'] }), east = hall(K.from(C.x + 32, 0, mid, -Math.PI / 2), long, 64, 38, { rise: 48, sides: ['back'] });
    // A quarter turn either way brings one long side to the court.
    for (const [side, s] of [[west.back, 1], [east.back, 1]] as const) {
      for (const x of [-52, 0, 52]) side.put('archers-balcony', 'stone', x * s, 17, 0);
      for (const x of [-56, 0, 56]) { side.put('forge', 'stone', x, 0, 0.2).put('little-roof', SHINGLE, x, 11.5, 6, { size: [15, 9, 13], shade: 1.1 }); if (x) side.put('lamplight', 'glow', x, 2.5, 2.6, { size: [0.63, 1, 0.63], seen: 2 }); }
      for (const x of [-28, 28]) { side.put('door-strapped', 'wood', x, 0.2, 0.3, { size: [5.6, 9, undefined] }); lamp(side, x + 5, 7.5, 0.3); }
    }
    for (const [x, z] of [[-40, 60], [44, 74], [-52, 150]]) { K.put('hitchrail', 'wood', x, 0, z).put('trough', 'stone', x, 0, z + 5); }
    for (const s of [-1, 1]) { steps(wall.front.from(0, DEEP, -THICK, Math.PI), s > 0 ? 44 : -44 - WALK * 1.2, 0, WALK); streetLamp(K, s * 24, 190); }

    // ---------- The fortress itself ----------
    const main = K.from(0, 0, -8), front = hall(main, 200, 84, 56, { rise: 0, rows: [0.32, 0.7], sides: ['front', 'back'], doors: { front: [0, 8.9], back: [-10, 3] } });
    for (const x of [-58, 58]) front.front.put('archers-balcony', 'stone', x, 27, 0);
    front.front.put('archway', 'stone', 0, 0, -1, { size: [18, 23, undefined] }).put('flat-wall', 'stone', 0, 0, 0.5, { size: [11.4, 17.4, undefined], shade: 0.9 }).put('hall-door', 'wood', 0, 1.1, 0.7, { size: [6.6, 9.6, undefined] });
    stones(front.front, 'stone', 17.8, 31, 23);
    main.from(-100, 0, 27, Math.PI / 2).put('archers-balcony', 'stone', 0, 11, 0); // off the infirmary
    front.back.put('hall-door', 'wood', -10, 1.1, 0.6, { size: [5.2, 8.7, undefined] }).put('steps', 'stone', -10, 0, 0.6, { size: [6, 1.1, 3] }).put('arrowslit', 'stone', -28.4, 56 * 0.32, 0.2);
    front.front.put('steps', 'stone', 0, 0, 0.6, { size: [6.7, 1.1, 3] }); for (const s of [-1, 1]) lamp(front.front, s * 11, 9, 0.2);
    hawkBanner(front.front, 0, 26, 0.5, 1.45);
    main.from(0, 56, -4).put('box', 'stone', 0, 0, 0, { size: [130, 12, 46], seen: 0 }).roof('shingles-great', SHINGLE, { w: 132, deep: 46, rise: 42, up: 12, shade: 1.15 }).gables('stone', { w: 130, deep: 46, rise: 42, up: 12 });
    for (const x of [-45, 0, 45]) main.put('chimney-cornerwise', 'stone', x, 56 + 36, -8, { size: [7, 32, 7], seen: 6 });
    // The great tower and the bell tower.
    const great = K.from(-78, 0, -62);
    squareTower(great.from(0, 0, 29), 0, 58, 58, 132, { gallery: false, face: VAST, slits: 3 });
    great.put('block', 'stone', 12, 132, -12, { size: [22, 20, 22], seen: 0 }); hoardings(great.from(12, 0, -12), 22, 22, 152, 24); flag(great, 12, 184, -12, { tall: 26 });
    const bells = K.from(86, 0, -62), high = 124, bs = bells.walls(45, 45);
    bells.put('block', 'stone', 0, 0, 0, { size: [45, high, 45], seen: 0 });
    for (const k of all) { stones(bs[k], 'stone', 45, high - 33, 0, VAST); bs[k].put('archway', 'stone', 0, high - 28, -1, { size: [20, 26, undefined] }).put('box', 'stone', 0, high - 27, -0.9, { size: [13, 19, 0.6], shade: 0.25 }); bs[k].put('bell', 'metal', 0, high - 22, 0.6); }
    bells.put('spire', SHINGLE, 0, high, 0, { size: [52, 64, 52], seen: 0, shade: 1.1 });

    // ---------- Behind it: gardens to the west, the small court, the stable to the north-east ----------
    const women = K.from(-176, 0, -118), w = hall(women.from(0, 0, 0, Math.PI / 2), 150, 50, 42, { rise: 40, every: 1.35, sides: ['back'] });
    for (const x of [-50, 0, 50]) w.back.put('chimney-cornerwise', 'stone', x, 42 + 18, -12, { size: [6, 30, 6], seen: 6 });
    w.back.put('door-strapped', 'wood', 0, 0.2, 0.3); lamp(w.back, 4.5, 6, 0.3);
    for (let i = -3.5; i < 4; i++) w.back.put('hoarding', 'wood', i * 14, 15, 0, { size: [14, undefined, undefined], seen: 8 }); // the long balcony
    w.back.bays('skirt', SHINGLE, 112, 26.3, { size: [undefined, 5, 7.6], shade: 1.1 });
    const way = K.from(-129, 0, -68.75), over = way.walls(44, 15); // the covered way to them from the great tower
    way.put('block', 'stone', 0, 0, 0, { size: [44, 37, 15], seen: 0 });
    for (const k of ['front', 'back'] as const) { stones(over[k], 'stone', 44, 35); parapet(over[k], 44, 37); }
    garden(K.from(-97, 0, -152), 96, 88);
    garden(K.from(-176, 0, 8), 48, 54);
    const court = K.from(8, 0, -112);
    court.put('fountain', 'stone', 0, 0, 0).put('box', WATER, 0, 1.4, 0, { size: [13, 0.5, 13], turn: 0.4, seen: 6, shade: 1.15 });
    for (const [x, z] of [[-17, 0], [17, 0]]) court.from(x, 0, z, Math.PI / 2).put('bench', 'wood', 0, 0, 0);
    hall(K.from(8, 0, -174), 88, 40, 30, { rise: 34, rows: [0.4], every: 0.7, sides: ['front'] });

    // ---------- The archery yard, between the main hall and the wall: five butts, a rail to shoot from, and stalls where fletchers work ----------
    const yard = K.from(160, 0, -22); yard.put('strip', GROUND, 0, 0.06, 0, { size: [76, 0.1, 88], seen: 2, shade: 1.1 });
    for (let i = 0; i < 5; i++) yard.put('archery-butt', `leaf|${Biome.Steppe}`, -28 + i * 14, 0, -38, { seen: 2 }); for (const x of [-20, 20]) yard.put('hitchrail', 'wood', x, 0, 36, { seen: 3 });
    for (const [x, z, turn] of [[33, 2, -Math.PI / 2], [33, 18, -Math.PI / 2]] as const) yard.from(x, 0, z, -turn).put('little-roof', SHINGLE, 0, 7.5, 0, { size: [13, 5, 9], shade: 1.1 }).put('box', 'wood', -5.4, 0, 3.4, { size: [0.5, 8, 0.5], seen: 0 }).put('box', 'wood', 5.4, 0, 3.4, { size: [0.5, 8, 0.5], seen: 0 }).put('box', 'wood', -5.4, 0, -3.4, { size: [0.5, 8, 0.5], seen: 0 }).put('box', 'wood', 5.4, 0, -3.4, { size: [0.5, 8, 0.5], seen: 0 }).put('table', 'wood', 0, 0, 1);

    const stable = K.from(118, 0, -IN + 19), st = stable.walls(150, 38);
    stable.put('block', 'stone', 0, 0, 0, { size: [150, 30, 38], seen: 0 }).roof('shingles-great', SHINGLE, { w: 152, deep: 38, rise: 34, up: 30, shade: 1.15 }).gables('stone', { w: 150, deep: 38, rise: 34, up: 30 });
    stones(st.front, 'stone', 150, 28, 0, VAST);
    for (const x of [-52, 0, 52]) { st.front.put('door-wagon', 'wood', x, 0, 0.4, { size: [11, 11.5, undefined], shade: 1.15 }); lamp(st.front, x + 8, 9, 0.4); }
    for (const x of [-26, 26, -68, 68]) st.front.put('window-shuttered', 'wood', x, 4, 0.4, { size: [7.4, 5.9, 0.9] });
    for (const x of [-65, -39, -13, 13, 39, 65]) st.front.put('window-shuttered', 'wood', x, 17, 0.4, { size: [7.4, 5.9, 0.9] });
    const smithy = K.from(150, 0, -98); smithy.put('forge', 'stone', 0, 0, 0).put('box', 'stone', 0, 0, -11, { size: [34, 15, 22], seen: 0 }).from(0, 0, -5).roof('shingles-great', SHINGLE, { w: 36, deep: 32, rise: 26, up: 15, shade: 1.1 }).gables('stone', { w: 34, deep: 32, rise: 26, up: 15 });
    for (const x of [90, 120]) K.put('hitchrail', 'wood', x, 0, -152); K.put('trough', 'stone', 105, 0, -146).put('well', 'stone', 62, 0, -140);

    // The sally gate, round the corner from the stable, and the Dog Gate at the back. Each has a bridge of its own.
    const sally = wall.right.from(120, DEEP, 0);
    sally.put('archway', 'stone', 0, 0, -1, { size: [13, 18.6, undefined] }).put('box', 'stone', 0, 0, -0.9, { size: [9, 13.4, 0.6], shade: 0.35 });
    for (const s of [-1, 1]) sally.put('gate-leaf', IRON, s * 1.9, 0, 0.1, { size: [3.75, 10.7, 0.7], shade: 1.25 });
    sally.put('drawbridge', 'wood', 0, -2, 32.5, { size: [8, undefined, 66], shade: 1.15 });
    const dog = wall.back.from(0, DEEP, 0);
    dog.put('door-strapped', 'wood', 0, 0.2, 0.3, { size: [3.6, 6.6, undefined], shade: 0.8 }).put('drawbridge', 'wood', 0, -2, 32.5, { size: [4, undefined, 66], shade: 1.1 });
  },
};
