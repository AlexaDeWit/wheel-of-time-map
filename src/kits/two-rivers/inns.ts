// The other inns of the Two Rivers: the White Boar at Watch Hill, the Goose and Pipe at Deven Ride, and the Archers,
// which goes up in Emond's Field when it has become a town.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, TILE, WATER, type Mat } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';
import { fly } from '../heraldry/banner';
import { book, chimney, doorway, lamp, lights, raise, SIDES, SIZES, spread, unsigned, type Frame, type Walls } from './build';

/** A boarded stable under thatch, its doors towards +z. */
export function stable(b: Raise, w: number, deep: number): Walls {
  const s = raise(b, { w, deep, h: 11.5, rise: deep * 0.82, skin: 'boards' });
  for (const x of w > 50 ? [-w * 0.28, w * 0.28] : [0]) s.front.put('barn-door', 'wood', x, 0, 0.25, { shade: 1.12 });
  for (const x of spread(4, w * 0.95)) if (w > 50 ? Math.abs(Math.abs(x) - w * 0.28) > 6.5 : Math.abs(x) > 6.5) s.front.put('window-small', 'wood', x, 5.4, 0.25);
  s.left.put('barn-door', 'wood', 0, 12, 0.05, { size: [7.8, 7.5, undefined], shade: 0.95 }); s.right.put('window-small', 'wood', 0, 16, 0.1);
  return s;
}

export const whiteBoar: Building = {
  id: 'white-boar', name: 'The White Boar', place: 'watch-hill', ground: [128, 150],
  sign: unsigned('A white boar.'),
  says: [
    { what: 'The inn is at the very top of the round hill that the village of Watch Hill covers, and has the only tiled roof there. All the others are thatch.', basis: 'book', src: book('TSR', 31, ['TSR', 53]) },
    { what: 'Mat ranks it well below the Winespring Inn, and Perrin stands up for it. Both would like one of its mutton pies.', basis: 'book', src: book('EotW', 11) },
    { what: 'During the Trolloc war the Red Eagle of Manetheren flies from a tall pole in front.', basis: 'book', src: book('TSR', 53) },
    { what: 'It is smaller than the Winespring Inn, with river stone below and a white frame above.', basis: 'guess', why: 'Its walls and its size are never told. This is how the other tiled inn of the Two Rivers is built.' },
    { what: 'The tiles are of the same red.', basis: 'guess', why: 'No colour is given.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 30), M: Frame = { w: 62, deep: 32, low: 10.4, h: 20.4, rise: 19, cover: 'tiles' }, s = raise(at, M);
    lights(s.front, [-25, -14, 14, 25], 3.2); lights(s.front, spread(6, 60), 13); lights(s.back, [-24, -12, 24], 3.2); lights(s.back, spread(5, 58), 13);
    for (const k of ['left', 'right'] as const) { lights(s[k], [-8, 8], 3.2); lights(s[k], [-8, 8], 13); s[k].put('window-small', 'wood', 0, 26, 0.1); }
    doorway(s.front, 0, { wide: 5.4, high: 8 }); doorway(s.back, 8); for (const x of [-4.6, 4.6]) lamp(s.front, x);
    signs(s.front, 7.4, 9.4, [['emblem-boar', 'whitestone', 1.15]], DARK);
    { const n = b.parts.length; fly(b.apart(-18, 62), 'manetheren', 0, 0, 0, 9, { turn: 0.5, staff: 44 }); for (const p of b.parts.slice(n)) p.when = 'watch-hill-ringed'; }
    for (const [x, z] of [[-25, 2], [-7, -3], [11, 3], [26, -2]]) chimney(at, M, x, z);
    for (const x of [-19.5, 20]) s.front.put('bench', 'wood', x, 0, 1.7); s.back.put('barrel', 'wood', 15, 0, 2).put('barrel', 'wood', 17.4, 0, 2.3, { shade: 1.1 }).put('firewood', 'wood', -18, 0, 0.5, { size: [9, 5, undefined] });
    b.put('yard', YARD, 0, 0, 56, { size: [104, 0.1, 32], seen: 0 }).put('yard', YARD, 0, 0, -12, { size: [88, 0.12, 52], seen: 0 });
    const y = b.from(0, 0, -50); stable(y, 56, 24).front.put('hitchrail', 'wood', 0, 0, 7); y.put('trough', 'stone', 21, 0, 18); b.put('well', 'stone', 36, 0, -6);
  },
};

export const goose: Building = {
  id: 'goose-and-pipe', name: 'The Goose and Pipe', place: 'deven-ride', ground: [170, 210],
  sign: unsigned('A goose that smokes a long pipe.'),
  says: [
    { what: 'It is at the head of the green in Deven Ride, under thatch like every house there.', basis: 'book', src: book('TSR', 53) },
    { what: 'This inn is slightly bigger than the Winespring Inn, though Perrin supposes that even fewer strangers come by.', basis: 'book', src: book('TSR', 53) },
    { what: 'On the green is a pond, and a spring with a stone wall round it that feeds it. The overflow has run so long that it has deepened the cuts made for it.', basis: 'book', src: book('TSR', 53) },
    { what: 'Its two ranges were built at different times, and have bare dark beams.', basis: 'guess', why: 'So that it is not the Winespring Inn again. The book tells its roof and its size, and no more.' },
    { what: 'The spring and the pond lie right before the door.', basis: 'guess', why: 'All are at the green, but the book does not say how far apart.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-16, 0, -14), M: Frame = { w: 72, deep: 38, h: 20, rise: 31, floors: 2, beams: 'wood' }, s = raise(at, M);
    const wing = b.from(38, 0, -22, Math.PI / 2), N: Frame = { w: 54, deep: 36, h: 18.4, rise: 28, floors: 2, beams: 'wood' }, n = raise(wing, N); // its ridge runs back from the green
    lights(s.front, [-29, -18, 4, 15, 27], 3.2); lights(s.front, spread(6, 70), 12.6); doorway(s.front, -7, { wide: 5.4, high: 7.9 }); for (const x of [-11.6, -2.4]) lamp(s.front, x);
    lights(s.back, [-26, -2, 10, 28], 3.2); lights(s.back, [-26, -14, -2, 10, 28], 12.6); doorway(s.back, -14); lights(s.left, [-10, 10], 3.2); lights(s.left, [-10, 10], 12.6); s.left.put('window', 'wood', 0, 24, 0.2);
    // Turned a quarter, its `right` looks at the green and its `back` away from the other range.
    lights(n.right, [-10, 0, 10], 3.2); lights(n.right, [-10, 0, 10], 11.8); n.right.put('window', 'wood', 0, 22, 0.2); lights(n.left, [-9, 9], 3.2); lights(n.left, [-9, 9], 11.8); lights(n.back, [-20, -8, 4, 18], 3.2); lights(n.back, [-20, -8, 4, 18], 11.8);
    signs(s.front, 9.6, 10.2, [['emblem-goose', 'whitestone', 1.15], ['emblem-pipe', 'wood', 1.5]], DARK);
    for (const [x, z] of [[-30, 3], [-12, -4], [8, 4], [24, -3]]) chimney(at, M, x, z); for (const [x, z] of [[-18, 3], [8, -3], [22, 2]]) chimney(wing, N, x, z);
    for (const x of [-23.5, 21]) s.front.put('bench', 'wood', x, 0, 1.6); s.back.put('firewood', 'wood', 19, 0, 0.5, { size: [11, 5.4, undefined] }); for (const [x, z] of [[-5, 2], [-7.4, 2.4]]) s.back.put('barrel', 'wood', x, 0, z);
    b.put('yard', YARD, 0, 0, 18, { size: [136, 0.1, 26], seen: 0 }).put('yard', YARD, -20, 0, -52, { size: [92, 0.12, 42], seen: 0 });
    stable(b.from(-22, 0, -86), 78, 26).front.put('hitchrail', 'wood', 0, 0, 8).put('trough', 'stone', 34, 0, 6);

    // The spring in its wall, and the water on its way from the cut to the pond.
    b.put('pond-wall', 'stone', 22, 0, 44, { size: [17, 2.8, 17], seen: 0, shade: 0.95 }).put('tower', WATER, 22, 0, 44, { size: [15.6, 1.5, 15.6], seen: 0, shade: 1.15 }).put('strip', WATER, 9.6, 0.03, 53.3, { size: [2, 0.5, 15], turn: 0.927, seen: 0, shade: 1.25 });
    // The pond is part of the village's ground, in src/layers/settlements/deven-ride.ts. Three of the geese are on it.
    for (const [x, z, t] of [[34, 60, 0.6], [39, 66, 1.1], [33, 68, 2.2], [-58, 46, -0.7], [-16, 70, 2.6], [-26, 76, 2]]) b.put('beast-goose', 'whitestone', x, x < 0 ? -0.5 : 0, z, { turn: t, seen: 1.5 });
    b.put('bench', 'wood', 26, 0, 84, { turn: -1 });
  },
};

const BLUE: Mat = `roof|${Biome.Ocean}`, GREEN: Mat = `roof|${Biome.Jungle}`;
export const archers: Building = {
  id: 'archers-inn', name: 'The Archers', place: 'emonds-field', ground: [224, 190],
  sign: { what: 'A large sign over the door gives its name.', basis: 'book', src: book('WH', 26) },
  says: [
    { what: 'Many times larger than the old inn, the new one reaches across the ancient foundation with the oak. When Elayne and Egwene see it, it is almost finished and already has its sign.', basis: 'book', src: book('WH', 26) },
    { what: 'It is seen in the World of Dreams, in winter.', basis: 'book', src: book('WH', 26) },
    { what: 'It has three storeys of dressed stone, under tiles in several colours.', basis: 'inferred', src: book('WH', 26), why: 'Most houses round the green are stone by then. Some in the town have three storeys, and its tiles come in every hue. The inn’s own walls are not described.' },
    { what: 'The last roof still has to be tiled, and the scaffold is still up.', basis: 'guess', why: 'The book says only that it is almost finished.' },
    { what: 'Two wings enclose a yard.', basis: 'guess', why: 'An inn of that size needs light in its rooms, and a place for wagons.' },
    SIZES,
  ],
  build(b) {
    const H = 31, W = 150, D = 44, at = b.from(0, 0, 56), M: Frame = { w: W, deep: D, low: H, h: H, rise: 27, stone: 'ashlar', cover: 'tiles-broad' }, s = raise(at, M);
    for (let k = 0; k < 3; k++) { const y = k * 10.2 + 3.2; lights(s.front, spread(12, 146).filter((x) => k || Math.abs(x) > 9), y, 5.4, 6.4); lights(s.back, spread(6, 60), y, 5); for (const e of [s.left, s.right]) lights(e, [-13, 0, 13], y, 5); }
    for (const e of [s.left, s.right]) lights(e, [-5, 5], 38, 4.6);
    s.front.put('barn-door', 'wood', 0, 0.9, 0.5, { size: [9.6, 9.4, undefined], shade: 1.25 }).put('steps', 'stone', 0, -0.2, 0.5, { size: [6.7, 1.2, 2.9] });
    s.front.put('name-board', 'whitestone', 0, 11.1, 0.4, { seen: 2 }).put('archers-name', DARK, 0, 11.8, 0.66, { size: [22, 2.6, undefined], seen: 1.5, shade: 0.5 });
    for (const x of [-7, 7]) lamp(s.front, x, 7); for (const x of [-60, -36, 36, 60]) s.front.put('bench', 'wood', x, 0, 1.8);
    for (const x of spread(7, 142)) chimney(at, M, x, x % 2 > 0 ? 4 : -4, 4, 4.8);
    // The wings. The one to the east is without its tiles.
    for (const e of [-1, 1]) {
      const wing = b.from(e * 54, 0, -20, Math.PI / 2), long = 108, deep = 42, N: Frame = { w: long, deep, low: H, h: H, rise: 25, stone: 'ashlar', cover: 'tiles-broad', roof: e < 0 ? BLUE : GREEN, tone: 1.8 }, done = e < 0;
      let n: Walls;
      if (done) n = raise(wing, N);
      else {
        n = wing.walls(long, deep); wing.put('body', 'stone', 0, 0, 0, { size: [long, H, deep], seen: 0 }).put('box', 'wood', 0, H, 0, { size: [long - 2, 0.3, deep - 2], seen: 0 });
        for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? long : deep; if (wide > 60) n[k].bays('ashlar-great', 'stone', wide, 0, { size: [undefined, H], seen: 0 }); else for (let r = 0; r < 3; r++) n[k].bays('ashlar', 'stone', wide, (r * H) / 3, { size: [undefined, H / 3], seen: 0 }); n[k].bays('footing', 'stone', wide + 0.8, 0, { size: [undefined, 1.8], shade: 0.85 }); }
        const half = wing.from(-long / 4, 0, 0), r = { deep, rise: 25, up: H }; half.roof('tiles-broad', GREEN, { ...r, w: long / 2, shade: 1.8, place: 'middle' }); wing.from(long / 4, 0, 0).roof('bare-roof', 'wood', { ...r, w: long / 2, shade: 2.1 }); n.left.put('gable-wall', 'stone', 0, H, 0, { size: [deep, 25, 1], seen: 0 }); n.right.put('gable-wall', 'stone', 0, H, 0, { size: [deep, 25, 1], seen: 0 }); for (const k of ['left', 'right'] as const) n[k].put('gable-wall', 'stone', 0, H, -0.1, { size: [deep, 25, 1], turn: Math.PI, seen: 0 }); // and as one sees them from inside
      }
      const [out, yard] = e < 0 ? [n.front, n.back] : [n.back, n.front]; // turned a quarter, `front` looks west
      for (let k = 0; k < 3; k++) { const y = k * 10.2 + 3.2; lights(out, spread(8, 104), y, 5); lights(yard, spread(7, 98).filter((_, i) => k || i !== 3), y, 5); lights(n.left, [-12, 0, 12], y, 5); }
      doorway(yard, 0); if (done) lights(n.left, [-5, 5], 37, 4.6);
      if (done) for (const x of [0, 26, 46]) chimney(wing, N, x, 3, 4, 4.6);
      else { for (const x of [-38, -24, -10]) out.put('scaffold', 'wood', x, 0, 0.6, { shade: 1.9, size: [undefined, 32, undefined], seen: 3 }); n.left.put('scaffold', 'wood', 0, 0, 0.6, { shade: 1.9, size: [undefined, 32, undefined], seen: 3 }); }
    }
    b.put('yard', YARD, 0, 0, -20, { size: [84, 0.12, 110], seen: 0 }).put('yard', YARD, 0, 0, 86, { size: [176, 0.1, 15], seen: 0 });
    for (const [x, z] of [[16, -60], [22, -64], [14, -52]]) b.put('block', TILE, x, 0, z, { size: [4.5, 3, 3], turn: x, shade: 1.5, seen: 3 }); // tiles that wait to go up
    b.put('cart', 'wood', -12, 0, -50, { turn: 0.9 }).put('well', 'stone', 0, 0, -6).put('hitchrail', 'wood', -14, 0, 20).put('rubble', 'stone', 26, 0, -40, { size: [9, 2.4, 7], shade: 1.1 });
  },
};
