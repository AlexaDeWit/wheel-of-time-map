// Rhuidean, the city the Jenn Aiel raised in the Waste and never finished: one of its palaces, and the one the Maidens
// took for their roof.
import type { Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { BLUE, BRONZE, CRYSTAL, DUST, GOLD, IRON, LINEN, MARBLE, NIGHT, PALE, RED, ROSE, SEA, SKIN, SKY } from './mats';

const BLACK = NIGHT;
/** What a great window shows, from its ground forward. */
const SCENES = {
  blue: [['glass-ground', SKY, 1.15], ['glass-robe', BLUE, 1.35], ['glass-skin', LINEN, 1], ['glass-hair', BLACK, 0.7]],
  red: [['glass-ground', GOLD, 1], ['glass-robe', ROSE, 1.3], ['glass-skin', SKIN, 1.15], ['glass-hair', BLACK, 0.9]],
  dawn: [['glass-ground', ROSE, 1.5], ['glass-sun', GOLD, 1.25], ['glass-hills', PALE, 0.8]],
  night: [['glass-ground', BLUE, 0.9], ['glass-stars', LINEN, 1.15], ['glass-hills', NIGHT, 1]],
} as const satisfies Record<string, readonly (readonly [string, Mat, number])[]>;
/** `k` is its size against one 20 wide and 24 high. The middle of its sill is at (x, y). */
function great(wall: Raise, x: number, y: number, k: number, scene: keyof typeof SCENES, z = 0.3, figure = k) {
  for (const [part, mat, shade] of SCENES[scene]) { const own = /robe|skin|hair/.test(part) ? figure : k; wall.put(part, mat, x, y + 2 * (k - own), z, { size: [20 * own, 25 * own, undefined], shade, seen: 6 }); }
  wall.put('window-great', MARBLE, x, y, z, { size: [20 * k, 25 * k, Math.min(3, 1.5 * k)], seen: 0 });
}
export function paved(b: Raise, w: number, d: number, z = 0, x = 0) {
  const n = Math.ceil(w / 60), m = Math.ceil(d / 60);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.put('paving', MARBLE, x + ((i + 0.5) / n - 0.5) * w, 0, z + ((j + 0.5) / m - 0.5) * d, { size: [w / n, undefined, d / m], seen: 0, shade: 0.9 });
}
const TSR24 = [{ book: 'TSR', ch: 24 }], TFOH2 = [{ book: 'TFoH', ch: 2 }], TFOH4 = [{ book: 'TFoH', ch: 4 }], TFOH6 = [{ book: 'TFoH', ch: 6 }];
const STREET: Say = { what: 'Pale smooth paving, with a broad strip of bare earth along the middle of the street for trees that were never planted.', basis: 'book', src: [...TSR24, ...TFOH2] };

/** One slab of a palace: marble fronts filled with cut glass, in double storeys. */
function slab(b: Raise, x: number, z: number, w: number, d: number, h: number, sides: readonly ('front' | 'back' | 'left' | 'right')[], skip: (k: string, i: number, row: number) => boolean = () => false) {
  b.put('block', MARBLE, x, 0, z, { size: [w, h, d], seen: 0 });
  const s = b.from(x, 0, z).walls(w, d), rows = Math.max(1, Math.round(h / 56));
  for (const k of sides) { const wide = k === 'front' || k === 'back' ? w : d, n = Math.max(1, Math.round(wide / 48)), one = wide / n; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const at = ((i + 0.5) / n - 0.5) * wide, size = [one, h / rows, undefined] as const; if (skip(k, i, r)) continue; s[k].put('palace-front', MARBLE, at, (r * h) / rows, 0, { size, seen: 0 }).put('palace-glass', CRYSTAL, at, (r * h) / rows, 0, { size, seen: 8, shade: 0.9 }); } }
  return s;
}
export const palace: Building = {
  id: 'rhuidean-palace', name: 'A palace in Rhuidean', place: 'rhuidean', ground: [330, 330], sign: null,
  says: [
    { what: 'A flat-sided palace of marble, crystal and cut glass that goes up hundreds of feet in steps and sheer walls.', basis: 'book', src: TSR24 },
    { what: 'It stops after ten storeys. There is no roof, only the ragged edge of a floor half built.', basis: 'book', src: TFOH2 },
    { what: 'Gleaming columns fifty feet thick climb a hundred paces, in red, white or blue.', basis: 'book', src: TSR24 },
    { what: 'The great windows of coloured glass picture serene men and women, thirty feet and more in height, as well as sunrises and starry skies. Some windows are empty.', basis: 'book', src: TSR24 },
    { what: 'Its towers are fluted in spirals, and as often as not they stop short too.', basis: 'book', src: [...TSR24, ...TFOH2] },
    { what: 'A dry fountain with a white rim as high as a man’s waist, where three women twice his height hold up a wide-mouthed fish.', basis: 'book', src: TSR24 },
    STREET,
    { what: 'The women of the fountain wear robes here. In the book they wear nothing.', basis: 'guess', why: 'A choice made for this map.' },
    { what: 'Which palace has which of these things, and how its parts are set.', basis: 'guess', why: 'The book tells of the city as a whole. This one gathers up what many of them have.' },
  ],
  build(b) {
    const c = b.from(0, 0, -50);
    paved(b, 330, 300, -15); b.put('strip', DUST, 0, 0.35, 151, { size: [330, 0.1, 26], seen: 0, shade: 0.85 });
    const front = slab(c, 0, 0, 170, 130, 280, ['front', 'back', 'left', 'right'], (k, i, r) => (k === 'front' && r < 3 && (r === 0 || i === 1 || i === 2)) || ((k === 'left' || k === 'right') && r < (k === 'left' ? 3 : 1)));
    slab(c, -115, 0, 60, 120, 168, ['front', 'back', 'left']); slab(c, 115, -5, 60, 110, 56, ['front', 'back', 'right']);
    // The great door, and the windows over it.
    front.front.put('arch-open', MARBLE, 0, 0, 0.2, { size: [18, 30, undefined], seen: 0 });
    for (const x of [-58, -28, 28, 58]) front.front.put('palace-front', MARBLE, x, 0, 0, { size: [30, 56, undefined], seen: 0 }).put('palace-glass', CRYSTAL, x, 0, 0, { size: [30, 56, undefined], shade: 0.9, seen: 8 });
    great(front.front, -21.5, 60, 2.1, 'red', 1); great(front.front, 21.5, 60, 2.1, 'dawn', 1); great(front.front, 0, 117, 2.1, 'night', 1);
    // The floor that was begun on top, and the one on the lower wing.
    for (const [k, wide] of [['front', 170], ['back', 170], ['left', 130], ['right', 130]] as const) c.walls(170, 130)[k].bays('unfinished-wall', MARBLE, wide, 280, { seen: 0 });
    for (const [k, wide] of [['front', 60], ['right', 110]] as const) c.from(115, 0, -5).walls(60, 110)[k].bays('unfinished-wall', MARBLE, wide, 56, { seen: 0 });
    b.put('column-colossal', RED, -126, 0, 52, { seen: 0, shade: 1.35 }).put('column-colossal', RED, 126, 0, 52, { seen: 0, shade: 1.35 });
    c.put('tower-spiral', MARBLE, 118, 0, -85, { size: [50, 400, 50], seen: 0 });
    b.put('basin', MARBLE, 0, 0, 92, { size: [34, 3.4, 34], seen: 0 }).put('pedestal', MARBLE, 0, 0, 92, { size: [9, 4.6, 9], seen: 0 }).put('fountain-women', MARBLE, 0, 4.6, 92, { seen: 0, shade: 0.97 });
  },
};

export const maidens: Building = {
  id: 'roof-of-maidens-rhuidean', name: 'The Roof of the Maidens', place: 'rhuidean', ground: [190, 210], sign: null,
  says: [
    { what: 'White stairs climb to it, as wide as the building, with steps a stride deep.', basis: 'book', src: TFOH4 },
    { what: 'The columns are thick, twenty paces high and fluted in spirals, and by day they are bright blue.', basis: 'book', src: TFOH4 },
    { what: 'The whole outside is a mosaic of white and blue glazed tile, in spirals with no end.', basis: 'book', src: TFOH4 },
    { what: 'In a huge window of coloured glass above the columns a black-haired woman in blue robes, fifteen feet high, raises her right hand. She may be Aes Sedai.', basis: 'book', src: TFOH4 },
    { what: 'Tall bronze doors, which gai’shain keep polished, stand wide open.', basis: 'book', src: TFOH4 },
    { what: 'The top floor is one great room with arched windows all around, no glass in them, under a ceiling slightly domed.', basis: 'book', src: TFOH6 },
    { what: 'It was an empty palace near the plaza until Rand chose it, and the Maidens moved in round him.', basis: 'book', src: TFOH4 },
    { what: 'Its width and depth, the two floors between, their windows, and the dome that shows outside.', basis: 'guess', why: 'The book gives the parts and not the plan. Rand climbs at least two floors between the window and the top, and the book doesn’t count them.' },
  ],
  build(b) {
    const W = 156, D = 110, H = 14, LOW = 60, TOP = 196, c = b.from(0, H, -36);
    paved(b, 190, 46, 82);
    b.put('terrace', MARBLE, 0, 0, -36, { size: [W, H, D], seen: 0 });
    b.from(0, 0, D / 2 - 36 + 30).bays('steps-stride', MARBLE, W, 0, { seen: 0 });
    // The ground floor stands back behind the columns, and the rest rides over them.
    const LD = D - 26, low = c.from(0, 0, -13).walls(W, LD), high = c.from(0, LOW, 0).walls(W, D), up = TOP - LOW;
    c.put('block', MARBLE, 0, 0, -13, { size: [W, LOW, LD], seen: 0 }).put('box', MARBLE, 0, LOW, 0, { size: [W, up, D], seen: 0 });
    const clad = (wall: Raise, wide: number, y: number, h: number) => { for (const [part, mat, shade] of [['mosaic-tiles', MARBLE, 1], ['mosaic-spirals', SEA, 1.5]] as const) wall.bays(part, mat, wide, y, { size: [undefined, h], shade, seen: part === 'mosaic-tiles' ? undefined : 2.2 }); };
    for (const y of [0, 30]) { clad(low.front, W, y, 30); clad(low.back, W, y, 30); clad(low.left, LD, y, 30); clad(low.right, LD, y, 30); }
    for (let r = 0; r < 4; r++) for (const [k, wide] of [['front', W], ['back', W], ['left', D], ['right', D]] as const) clad(high[k], wide, (r * up) / 4, up / 4);
    for (const x of [-69, -42, -15.5, 15.5, 42, 69]) c.put('column-spiral', SEA, x, 0, D / 2 - 7, { seen: 0, shade: 1.7 });
    for (const [k, wide] of [['front', W], ['left', D], ['right', D], ['back', W]] as const) for (const y of [-2, up - 2.5]) high[k].put('box', MARBLE, 0, y, 0.6, { size: [wide + 2.4, 3, 1.4], seen: 0, shade: 1.02 });
    // The doors, wide open.
    low.front.put('box', IRON, 0, 0, 0.3, { size: [18, 30, 0.4], seen: 0, shade: 0.5 });
    for (const s of [-1, 1]) low.front.put('bronze-leaf', BRONZE, s * 9.5, 0, 0.6, { turn: s > 0 ? 0.5 : Math.PI - 0.5, seen: 0, shade: 0.75 });
    for (const [x, y, w, h] of [[-10.6, 0, 2.4, 32.4], [10.6, 0, 2.4, 32.4], [0, 30, 23.6, 3]]) low.front.put('box', MARBLE, x, y, 0.7, { size: [w, h, 1.4], seen: 0 });
    great(high.front, 0, 3.5, 1.25, 'blue', 0.4, 0.97);
    for (const [k, wide] of [['front', W], ['back', W], ['left', D], ['right', D]] as const) { const wall = high[k], n = Math.round(wide / 17); for (let i = 0; i < n; i++) wall.put('arch-open', MARBLE, ((i + 0.5) / n - 0.5) * wide, up - 27, 0.25, { seen: 3 }); for (const r of [1, 2]) for (let i = 0; i < 3; i++) { const x = (i - 1) * wide * 0.32; if (k !== 'front' || r === 2 || i !== 1) wall.put('arch-open', MARBLE, x, r * 34 + 8, 0.25, { size: [10, 18, undefined], seen: 3 }); } }
    c.put('dome-low', MARBLE, 0, TOP, 0, { size: [130, 15, 94], seen: 0, shade: 0.98 });
  },
};
