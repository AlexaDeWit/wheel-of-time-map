// The Winespring Inn in Emond's Field, with its stable. The same footprint and heights as in layers/settlements/emonds-field.ts.
import { GROUND as YARD, THATCH, TILE, WATER } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';
import { scrawl } from '../scrawl';
import { inside } from './winespring-rooms';

const LOW = { w: 78, d: 38, h: 12 }, UP = { w: 86, d: 46, h: 11 }, RISE = 24, EAVES = LOW.h + UP.h;

export const inn: Building = {
  id: 'winespring-inn', name: 'The Winespring Inn', place: 'emonds-field', ground: [142, 236], inside,
  sign: { what: 'A spring leaps out of a rock.', basis: 'guess', why: 'The books never say what the sign shows. The inn has its name from the Winespring, which rises from a stone outcrop on the Green.' },
  says: [
    { what: 'The lower floor is river rock, on a foundation of older stone that some say came from the mountains.', basis: 'book', src: [{ book: 'EotW', ch: 1 }] },
    { what: 'A whitewashed second floor juts out over the lower one all the way round.', basis: 'book', src: [{ book: 'EotW', ch: 1 }, { book: 'TSR', ch: 29 }] },
    { what: 'It has the only tiled roof for miles, red, with a dozen tall chimneys.', basis: 'book', src: [{ book: 'EotW', ch: 1 }, { book: 'TSR', ch: 29 }] },
    { what: 'The stable is long and narrow under high-peaked thatch. There is a hitching post by the kitchen door.', basis: 'book', src: [{ book: 'EotW', ch: 4 }, { book: 'TSR', ch: 29 }] },
    { what: 'The morning after Winternight, someone has scrawled the Dragon’s Fang on the door with a burnt stick: a teardrop on its point, to accuse those inside of evil.', basis: 'book', src: [{ book: 'EotW', ch: 7 }] },
    { what: 'The frame of the upper floor shows under its whitewash, and its floor beams rest on brackets.', basis: 'guess', why: 'An upper floor that juts out needs something to hold it, and the village builds in timber frame.' },
    { what: 'Its size, the number of windows, and where the doors and chimneys stand.', basis: 'guess', why: 'The books call it small for an inn, yet the biggest building the village boys had seen.' },
  ],
  build(b) {
    // Old stone, river rock, and the floor above on its brackets.
    const low = b.walls(LOW.w, LOW.d), up = b.walls(UP.w, UP.d);
    b.put('body', 'stone', 0, 0, 0, { size: [LOW.w, LOW.h + 0.5, LOW.d], seen: 0 });
    b.put('box', 'whitestone', 0, LOW.h, 0, { size: [UP.w, UP.h, UP.d], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const side = k === 'front' || k === 'back', wide = side ? LOW.w : LOW.d, over = side ? UP.w : UP.d;
      const door = k === 'front' ? 0 : k === 'back' ? 25 : null; // one can walk in there, so nothing of the wall may show behind the door
      for (const [from, to] of door === null ? [[-wide / 2, wide / 2]] : [[-wide / 2, door - 4], [door + 4, wide / 2]]) {
        low[k].from((from + to) / 2, 0, 0).bays('cobble', 'stone', to - from, 1.6, { size: [undefined, 10.4], seen: 0 });
        low[k].from((from + to) / 2 + (from < 1 - wide / 2 ? -0.2 : 0) + (to > wide / 2 - 1 ? 0.2 : 0), 0, 0).bays('footing', 'stone', to - from + (door === null ? 0.8 : 0.4), 0, { size: [undefined, 1.9], seen: 0, shade: 0.82 });
      }
      if (door !== null) low[k].put('cobble-door', 'stone', door, 1.6, 0, { size: [undefined, 10.4], seen: 0 }).put('block', 'stone', door, 0, 0, { size: [8, 1, 1.1], seen: 0, shade: 0.8 });
      low[k].bays('jetty', 'wood', side ? over : wide, LOW.h - 3.4, { seen: 0 });
      up[k].bays('timber', 'whitestone', over, LOW.h + 0.4, { size: [undefined, UP.h - 0.4], seen: 0, shade: 0.97 });
    }
    b.roof('tiles', TILE, { w: UP.w, deep: UP.d, rise: RISE, up: EAVES, shade: 1.7 }).gables('whitestone', { w: UP.w, deep: UP.d, rise: RISE, up: EAVES });

    // Upstairs: a window to each room. Brandelwyn al'Vere's family lives in the back.
    for (const k of ['front', 'back'] as const) for (const x of [-37, -27, -16, -5.5, 5.5, 16, 27, 37]) if (k === 'back' || x !== 5.5) up[k].put('window', 'wood', x, LOW.h + 3.1, 0.3);
    for (const k of ['left', 'right'] as const) { for (const x of [-15, 0, 15]) up[k].put('window', 'wood', x, LOW.h + 3.1, 0.3); up[k].put('window-small', 'wood', -4, EAVES + 7, 0.05); up[k].put('window-small', 'wood', 4, EAVES + 7, 0.05); }
    // Downstairs: the common room looks at the Green through wide windows. The kitchen is behind it.
    for (const x of [-31, -21, -11, 12, 22, 32]) low.front.put('window', 'wood', x, 3.4, 0.25, { size: [6.6, 5, undefined] });
    for (const x of [-32, -20, -8, 12, 33]) low.back.put('window', 'wood', x, 3.4, 0.25);
    for (const x of [-11, 0, 11]) { low.right.put('window', 'wood', x, 3.4, 0.25); if (x) low.left.put('window', 'wood', x, 3.4, 0.25); }
    low.front.put('door-to-rooms', 'wood', 0, 1, 0.3, { size: [5.4, 8.2, 0.65], shade: 1.15 }).put('steps', 'stone', 0, 0, 0.4, { size: [6.4, 1, 2.8] });
    scrawl(b.parts, 'fang-winespring');
    low.back.put('door-to-rooms', 'wood', 25, 1, 0.3).put('steps', 'stone', 25, 0, 0.4, { size: [undefined, 1] });
    for (const x of [-4.4, 4.4]) low.front.put('lantern', 'metal', x, 5.9, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, 6.05, 1.3, { seen: 1 });
    signs(up.front, 7.2, LOW.h + 4.6, [['emblem-rock', 'stone', 0.8], ['emblem-spring', WATER, 1.25]]);

    // A dozen chimneys, in two lines either side of the ridge, no two quite alike.
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1, x = -37 + i * 6.72 + b.between(-1, 1), z = side * b.between(5.5, 8.5);
      b.put('chimney', 'stone', x, EAVES + RISE * (1 - Math.abs(z) / 27) - 3.2, z, { size: [b.between(3.6, 4.5), b.between(14.5, 17), undefined], seen: 0, shade: b.between(0.92, 1.06) });
    }

    // What a day leaves about.
    for (const x of [-26, -16, 17, 27]) low.front.put('bench', 'wood', x, 0, 1.7);
    for (const [x, z] of [[-33.5, 2], [-31, 2.2], [-32.2, 4.4]]) low.back.put('barrel', 'wood', x, 0, z, { shade: b.between(0.9, 1.15) });
    low.back.put('firewood', 'wood', -18, 0, 0.5, { size: [11, 5.6, undefined] }).put('hitchrail', 'wood', 13, 0, 11).put('trough', 'stone', 13, 0, 14.5);

    b.put('yard', YARD, 22, 0, -51, { size: [112, 0.12, 62], seen: 0 }).put('yard', YARD, 0, 0, 29, { size: [96, 0.1, 30], seen: 0 });

    // The stable, across the yard.
    const S = { w: 96, d: 28, h: 12, rise: 24 }, yard = b.apart(22, -92), wall = yard.walls(S.w, S.d);
    yard.put('body', 'wood', 0, 0, 0, { size: [S.w, S.h, S.d], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? S.w : S.d; wall[k].bays('boards', 'wood', wide, 1.5, { size: [undefined, S.h - 1.5], seen: 0 }); wall[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.7] }); }
    yard.roof('thatch', THATCH, { w: S.w, deep: S.d, rise: S.rise, up: S.h }).gables('wood', { w: S.w, deep: S.d, rise: S.rise, up: S.h });
    for (const x of [-30, 0, 30]) wall.front.put('barn-door', 'wood', x, 0, 0.25, { shade: 1.12 });
    for (const x of [-41, -18.5, -11, 11, 18.5, 41]) wall.front.put('window-small', 'wood', x, 5.4, 0.25);
    for (const k of ['left', 'right'] as const) wall[k].put('barn-door', 'wood', 0, S.h + 1, 0.05, { size: [7.8, 7.6, undefined], shade: 0.95 }); // where hay goes in
    for (const x of [-41, 42]) wall.front.put('barrel', 'wood', x, 0, 2.2);
    yard.from(-30, 0, 34).put('well', 'stone', 0, 0, 0);
  },
};
