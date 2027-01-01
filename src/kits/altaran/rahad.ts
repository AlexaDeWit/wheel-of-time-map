// Two houses across the river: the one that hid the Bowl of the Winds, and a tavern known by its door.
import { GROUND } from '../../layers/settlements/kits';
import { tenement } from './houses';
import type { Building, Plot } from '../format';
import { BLUE, BRICK, PLASTER, WATER } from './stuffs';

const PLOT: Plot = { w: 50, deep: 44, h: 57, rise: 0, storeys: 6, place: 'alone', body: PLASTER, roof: PLASTER };

export const bowlHouse: Building = {
  id: 'bowl-house', name: 'The house that hid the Bowl of the Winds', place: 'ebou-dar', ground: [110, 110], sign: null,
  says: [
    { what: 'Six floors under a flat roof, its plaster and brick in as poor a state as those of all its neighbours. It is too deep and too wide for one stair to serve.', basis: 'book', src: [{ book: 'ACoS', ch: 38 }] },
    { what: 'Nobody lives there, so no laundry is out.', basis: 'book', src: [{ book: 'ACoS', ch: 38 }] },
    { what: 'Mud has filled about half of the Rahad’s canals. Its bridges are plain, with dirty and broken parapets.', basis: 'book', src: [{ book: 'ACoS', ch: 38 }] },
    { what: 'That a canal and a bridge lie right beside this house, and all sizes.', basis: 'guess', why: 'To show the quarter round it. Canals run everywhere there.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [104, 0.1, 62], seen: 0, shade: 0.8 }).put('strip', WATER, 0, 0, 44, { size: [108, 0.25, 20], seen: 0, shade: 0.62 });
    tenement(b, PLOT, false);
    for (let i = 0; i < 9; i++) for (const z of [33.2, 53.6]) { if (Math.abs(-44 + i * 11 - 33) < 9) continue; b.from(-44 + i * 11, 0, z, z > 44 ? Math.PI : 0).put('quay', 'stone', 0, 0, 0, { size: [11, undefined, 2.4], seen: 0, shade: 0.75 }); }
    const over = b.from(33, 0, 43.5, Math.PI / 2);
    over.put('span', 'stone', 0, 0, 0, { size: [58.5, 9.2, 13], seen: 0, shade: 0.72 });
    for (const s of [-1, 1]) over.put('rail-broken', 'stone', 0, 0, s * 5.7, { size: [58.5, 9.2, 1.1], seen: 0, shade: 0.72 });
    for (const [x, z] of [[-30, 20], [-34, 2], [28, -12]]) b.put('rubble', BRICK, x, 0, z, { size: [6, 1.6, 5], shade: 0.7 });
  },
};

export const goldenCrown: Building = {
  id: 'golden-crown-of-heaven', name: 'The Golden Crown of Heaven', place: 'ebou-dar', ground: [60, 60],
  sign: null,
  says: [
    { what: 'A dark little place in the Rahad with no sign but its blue door, which has lost some of its paint.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'ACoS', ch: 38 }] },
    { what: 'It fills the ground floor of a tenement like the rest.', basis: 'guess', why: 'Nothing is told of the building. Nearly all in the quarter are tall.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 20, { size: [54, 0.1, 22], seen: 0, shade: 0.8 });
    tenement(b, { ...PLOT, w: 30, deep: 28, h: 47, storeys: 5 }, true, BLUE);
    b.put('barrel', 'wood', -9, 0, 16.5, { shade: 0.8 }).put('rubble', BRICK, 19, 0, 12, { size: [6, 1.3, 5], shade: 0.7 });
  },
};
