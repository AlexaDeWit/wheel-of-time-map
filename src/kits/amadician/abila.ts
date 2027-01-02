// The house in Abila that the Prophet has taken over.
import type { Building } from '../format';
import { corners, dormer, entrance, tall } from '../andor/shell';
import { SLATE, SLATED } from './mats';
import { at, book, house, lamp, line, SIDES, SIZES, stoneFence, YARD, yardGate, type Main } from './shell';

const prophet: Building = {
  id: 'prophets-house-abila', name: 'The Prophet’s house in Abila', place: 'abila', ground: [110, 120], sign: null,
  says: [
    { what: 'This is a merchant’s house, four storeys of gray stone with mouldings and window frames of white marble.', basis: 'book', src: book('TPoD', 30) },
    { what: 'The roof is slate, like every other in Abila.', basis: 'book', src: book('TPoD', 30) },
    { what: 'The large room where the Prophet receives people has a hearth at either end.', basis: 'book', src: book('TPoD', 30) },
    { what: 'So a broad chimney stands at each end of the house.', basis: 'inferred', src: book('TPoD', 30), why: 'Two hearths at the ends of one large room need them about there.' },
    { what: 'The street before it is paved, and his visitors leave their horses there among the guards.', basis: 'book', src: book('WH', 1) },
    { what: 'The doorway, the dormers and the yard behind.', basis: 'guess', why: 'Any rich merchant’s house would have something like them.' },
    SIZES,
  ],
  build(b) {
    const in_ = b.from(0, 0, 14), m: Main = { w: 66, deep: 40, h: 47, storeys: 4, rise: 21, body: 'stone', skin: 'ashlar', roof: SLATE, cover: 'slates-broad' }, trim = 'whitestone', floor = m.h / 4, w = in_.walls(m.w, m.deep);
    house(in_, m); corners(w, m, trim, ['front']);
    for (const k of SIDES) { const sides = [k]; line(w, m, 'cornice', trim, m.h - 2, sides); if (k !== 'back') for (let f = 1; f < 4; f++) line(w, m, 'band', trim, f * floor + 0.2, sides); }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 7; i++) { const high = [8.6, 9, 8.4, 7.4][f]; if (f || i !== 3) tall(w.front, at(7, i, m.w), f * floor + 1.7, trim, high); if (i < 5 && (f || i !== 2)) tall(w.back, at(5, i, m.w), f * floor + 1.7, trim, high); if (i < 3) for (const k of ['left', 'right'] as const) tall(w[k], at(3, i, m.deep), f * floor + 1.7, trim, high); }
    entrance(w.front, 0, trim, 11.4, 1.2); lamp(w.front, -5.2, 6.2); lamp(w.front, 5.2, 6.2); w.back.put('door', 'wood', 0, 0.3, 0.35);
    for (const s of [-1, 1]) b.put('chimney-stack', 'stone', s * 29.5, 47 + 11, 14, { size: [undefined, 18, undefined], turn: Math.PI / 2, seen: 0 });
    for (const x of [-18, 0, 18]) dormer(in_, x, 0.22, { ...m, up: m.h }, SLATE, SLATED);
    for (let i = 0; i < 6; i++) b.put('slabs', 'stone', -40 + i * 16, 0, 45, { size: [16, undefined, 16], seen: 0 });
    stoneFence(b, [-48, 0], [-33, 0]); stoneFence(b, [-48, 0], [-48, -54]); stoneFence(b, [-48, -54], [48, -54]); stoneFence(b, [48, 0], [48, -54]); yardGate(b, 40.5, 0, 9.5);
    b.put('yard', YARD, 0, 0, -28, { size: [92, 0.1, 48], seen: 0 }).put('well', 'stone', -30, 0, -26); for (const x of [-20, -17.4]) b.put('barrel', 'wood', x, 0, -10);
  },
};
export const abila = [prophet];
