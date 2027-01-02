// A tower of Arafel that hands a warning on from the Blight to Shol Arbela.
import type { Building } from '../format';
import { along, home, hut, mirrorWorks, saysOf, squareShaft, stalls, stores, yard, type Skin } from '../borderland/signal-tower';
import { broadly, chimes, cote, roseBanner, yardWall } from './build';
import { FIELD, PINE, ROOF, SLATE, STONE, YELLOW } from './stuffs';

const SKIN: Skin = { mat: STONE, shade: FIELD, roof: SLATE, roofing: 'slates', tone: ROOF, chimney: 'chimney-stack', stack: YELLOW, stackTone: 0.95, paint: PINE, face: 'fieldstone' };

export const signal: Building = {
  id: 'arafel-signal-tower', name: 'A signal tower in Arafel', place: 'shol-arbela', ground: [88, 126], sign: null,
  says: [...saysOf(false),
    { what: 'Square, of gray stone below and yellow brick above, like the other towers that we built for Arafel.', basis: 'guess', why: 'The books describe no tower of Arafel’s. One fireplace in Tifan’s Well is of yellow brick.' },
    { what: 'A bell beside the mirror, to wake the watch and call in whoever is out on the hill.', basis: 'guess', why: 'The capital is called the City of Ten Thousand Bells. We couldn’t leave its towers without one.' },
  ],
  build(b) {
    const stone = { mat: STONE, shade: FIELD, trim: FIELD * 1.15 };
    const W = 27, s = squareShaft(b, W, stone, YELLOW, 0.92);
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      broadly(s[k], W, 22); for (const y of [22, 37]) s[k].bays('brick-high', YELLOW, W, y, { size: [undefined, 15.4], seen: 0, shade: 0.92 });
      s[k].bays('cornice', STONE, W + 1, 21, { shade: FIELD * 1.15 });
      for (const e of [-1, 1]) for (const y of [22.6, 33.4, 42.6]) s[k].put('quoins', STONE, e * (W / 2 - 1.2), y, 0.03, { size: [undefined, 10, undefined], seen: 3, shade: FIELD * 1.15 });
    }
    roseBanner(s.right, 0, 30, 0.5, 0.9); chimes(s.front, 0, 52, 1, 8);
    mirrorWorks(b, stone); stores(b, W / 2); cote(b.from(0, 0, 9), -6, 57.6, STONE, FIELD * 1.1);
    yard(b, along(b, (at, long) => { const e = long / 2; yardWall(at, [-e, 0], [e, 0], 9, false); }), STONE, FIELD * 1.1);
    hut(home(b), { w: 28, deep: 22, h: 9.5, rise: 16 }, SKIN); hut(stalls(b), { w: 30, deep: 22, h: 10, rise: 16 }, { ...SKIN, roofing: 'slates' }, true);
    b.apart(10, 50).put('well', STONE, 0, 0, 0, { shade: FIELD }); b.apart(-14, 54).put('hitchrail', 'wood', 0, 0, 0);
  },
};
