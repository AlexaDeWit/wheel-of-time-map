// A tower of Saldaea that watches the Blight and hands its warnings on to Maradon.
import type { Building } from '../format';
import { along, home, hut, mirrorWorks, saysOf, squareShaft, stalls, stores, yard, type Skin } from '../borderland/signal-tower';
import { book, horse, horsePost, turret, yardWall } from './build';
import { DIM, OXBLOOD, ROOF, SLATE, STONE, TRIM } from './stuffs';

const SKIN: Skin = { mat: STONE, shade: DIM * 1.1, roof: SLATE, roofing: 'slates', tone: ROOF, chimney: 'chimney-stack', stack: STONE, stackTone: DIM, paint: OXBLOOD, face: 'fieldstone' };

export const signal: Building = {
  id: 'saldaea-signal-tower', name: 'A signal tower in Saldaea', place: 'maradon', ground: [88, 126], sign: null,
  says: [...saysOf(false),
    { what: 'Dark stone, slate roofs and a square plan, as in Maradon.', basis: 'inferred', src: book('ToM', 24), why: 'That is how the city’s houses are described, and we let the army build the same way.' },
    { what: 'Round turrets on two corners, and a horse that stands saddled in the yard.', basis: 'guess', why: 'No people rides more than the Saldaeans, and a rider may have to go when the mirror can’t.' },
  ],
  build(b) {
    const stone = { mat: STONE, shade: DIM, trim: TRIM };
    const W = 27, s = squareShaft(b, W, stone);
    for (const k of ['front', 'back', 'left', 'right'] as const) for (const y of [9, 32]) s[k].bays('ashlar-broad', STONE, W, y, { size: [undefined, 23], seen: 0, shade: DIM });
    for (const [x, z] of [[-1, 1], [1, -1]] as const) turret(b, x * (W / 2 + 1.5), z * (W / 2 + 1.5), 65, { big: 1.05 });
    mirrorWorks(b, stone); stores(b, W / 2);
    yard(b, along(b, (at, long) => { const e = long / 2; yardWall(at, [-e, 0], [e, 0], 10, false); }), STONE, DIM * 1.15);
    hut(home(b), { w: 28, deep: 22, h: 10, rise: 14 }, SKIN); hut(stalls(b), { w: 30, deep: 22, h: 10.5, rise: 14 }, SKIN, true);
    b.apart(10, 50).put('well', STONE, 0, 0, 0, { shade: TRIM }); const post = b.apart(-12, 50); horsePost(post, 0, 0); horse(post, 3.4, 1, 1.5, 1);
  },
};
