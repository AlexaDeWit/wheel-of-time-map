// Emond's Field from The Shadow Rising on: the village that fights, and the town that it becomes.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, THATCH, TILE, type Mat } from '../../layers/settlements/kits';
import type { Building, House, Say } from '../format';
import { fly } from '../heraldry/banner';
import { book, chimney, doorway, lights, raise, SIDES, SIZES, spread, type Frame } from './build';

export const catapult: Building = {
  id: 'emonds-field-catapult', name: 'A catapult of Emond’s Field', place: 'emonds-field', ground: [34, 34],
  sign: null,
  says: [
    { what: 'The village carpenters built six of them, after two Warders had shown them how. More came later.', basis: 'book', src: book('TSR', 42, ['TSR', 45], ['TSR', 56]) },
    { what: 'They are square things, taller than a man, of heavy timber and thick twisted rope. The arm swings up and slams into a beam with a leather pad.', basis: 'book', src: book('TSR', 42, ['TSR', 44]) },
    { what: 'Beside each lies a heap of stones that are bigger than a man’s head.', basis: 'book', src: book('TSR', 42) },
    { what: 'How long its arm is, and how the rope holds it.', basis: 'history', why: 'The book gives its timbers and its rope, and the way it works follows from them.', read: [{ work: 'Mangonel', author: 'Wikipedia contributors', url: 'https://en.wikipedia.org/wiki/Mangonel', note: 'the one-armed engine driven by twisted rope' }] },
  ],
  build(b) {
    b.put('catapult', 'wood', 0, 0, 0, { seen: 0 });
    for (const [x, z, k] of [[9, -5, 1], [12.4, -3, 0.9], [10.6, -8.4, 0.85]]) b.put('rubble', 'stone', x, 0, z, { size: [5 * k, 2.2 * k, 4.4 * k], turn: x, shade: 1.1 });
    b.put('barrel', 'wood', -8, 0, -6);
  },
};
export const wolfPole: Building = {
  id: 'emonds-field-banner', name: 'The banner on the Green', place: 'emonds-field', ground: [30, 30],
  sign: null,
  says: [
    { what: 'In the middle of the Green stands a tall pole with a white banner. It has a red border, and a red wolf’s head on it.', basis: 'book', src: book('TSR', 42) },
    { what: 'The villagers put it up when they heard how much Trollocs fear wolves.', basis: 'book', src: book('TSR', 42) },
    { what: 'How tall the pole is, and how large the banner.', basis: 'guess', why: 'The book only calls the pole tall.' },
  ],
  build(b) { fly(b, 'wolfhead', 0, 0, 0, 9, { staff: 44 }); b.put('rubble', 'stone', 0, 0, 0, { size: [5, 1.6, 5] }); },
};
export const nameStone: Building = {
  id: 'emonds-field-name-stone', name: 'The stone with the names', place: 'emonds-field', ground: [66, 30],
  sign: null,
  says: [
    { what: 'After the battle a great marble stone goes up on the Green, five paces high and carved all over with names.', basis: 'book', src: book('TFoH', 49, ['WH', 26]) },
    { what: 'Most of the names are from the Two Rivers. Egwene takes it for a battle monument.', basis: 'book', src: book('TFoH', 49, ['WH', 26]) },
    { what: 'On each side of it stands a tall flagpole on a stone base. One flies the red wolf’s head and the other the Red Eagle of Manetheren.', basis: 'book', src: book('TFoH', 49, ['WH', 26]) },
    { what: 'Its steps, how broad it is, and how high the poles are.', basis: 'guess', why: 'Only the height of the stone is told.' },
  ],
  build(b) {
    b.put('name-stone', 'whitestone', 0, 0, 0, { seen: 0 });
    for (const [x, who] of [[-24, 'wolfhead'], [24, 'manetheren']] as const) { b.put('block', 'stone', x, -0.6, 0, { size: [5, 3.2, 5], seen: 0 }); fly(b, who, x, 2.5, 0, 8, { staff: 42 }); }
  },
};
export const frameHouse: Building = {
  id: 'emonds-field-new-house', name: 'A house going up', place: 'emonds-field', ground: [66, 52],
  sign: null,
  says: [
    { what: 'After the battle the village grows, and the wooden frames of new houses stand among the thatched ones.', basis: 'book', src: book('TFoH', 49) },
    { what: 'Posts, rails and rafters, with reed and timber lying ready.', basis: 'inferred', src: book('EotW', 1, ['TFoH', 49]), why: 'Houses there are frame-built and thatched.' },
    SIZES,
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [60, 0.1, 44], seen: 0 }).put('house-frame', 'wood', 0, 0.4, -4, { seen: 0, shade: 1.5 });
    for (const [x, z, t] of [[-20, 16, 0.2], [-9, 18, 0.1]]) b.put('reed-stack', THATCH, x, 0, z, { turn: t });
    b.put('firewood', 'wood', 12, 0, 16, { shade: 1.5 }).put('firewood', 'wood', 21, 0, 17, { shade: 1.4 });
  },
};
export const foundry: Building = {
  id: 'emonds-field-foundry', name: 'The iron foundry', place: 'emonds-field', ground: [130, 110],
  sign: null,
  says: [
    { what: 'The grown town has an iron foundry outside its wall, near gristmills, sawmills and the large workshops of weavers.', basis: 'book', src: book('WH', 26) },
    { what: 'A long stone hall with two stout chimneys, charcoal sheds and heaps of ore.', basis: 'guess', why: 'The book names the foundry and doesn’t describe it.' },
    SIZES,
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [124, 0.1, 104], seen: 0, shade: 0.7 });
    const F: Frame = { w: 84, deep: 38, low: 17, h: 17, rise: 19, stone: 'ashlar', cover: 'tiles-broad', tone: 1.4 }, at = b.from(0, 0, -18), s = raise(at, F);
    lights(s.front, [-32, -20, 20, 32], 6); lights(s.back, spread(6, 80), 6); for (const e of [s.left, s.right]) lights(e, [-10, 10], 6);
    for (const x of [-7, 7]) s.front.put('barn-door', 'wood', x, 0, 0.4, { size: [8.4, 9.2, undefined] });
    chimney(at, F, -26, 2, 9, 5.2); chimney(at, F, 26, -2, 9, 5.2);
    b.from(-46, 0, 30).put('rubble', DARK, 0, 0, 0, { size: [12, 4, 10], shade: 0.4, seen: 0 }); b.put('rubble', 'stone', 44, 0, 32, { size: [12, 3.6, 9], shade: 0.8, seen: 0 }).put('rubble', 'stone', 32, 0, 38, { size: [8, 2.4, 7], shade: 0.7 });
    b.put('cart', 'wood', 6, 0, 30, { turn: 0.5 }).put('firewood', 'wood', -20, 0, 34, { size: [8, undefined, undefined] });
  },
};

/** Tiles in every hue (WH 26): red, blue, green, yellow and purple. */
const HUES: readonly Mat[] = [TILE, `roof|${Biome.Ocean}`, `roof|${Biome.Jungle}`, `roof|${Biome.Desert}`, `roof|${Biome.Blight}`];
const TOLD: Say[] = [
  { what: 'When Emond’s Field has grown into a town, nearly a third of its houses are of dressed stone, and some have three storeys.', basis: 'book', src: [{ book: 'WH', ch: 26 }] },
  { what: 'More roofs have tiles than thatch by then, in every hue.', basis: 'book', src: [{ book: 'WH', ch: 26 }] },
];
const town = (id: string, name: string, body: readonly Mat[], storeys: readonly [number, number], stony: boolean): House => ({
  id, name, weight: 2, quarter: ['city'], bodies: body, roofs: HUES, w: [24, 50], deep: [21, 32], storeys,
  says: [...TOLD, { what: stony ? 'Square windows, a plain door up a step, and a chimney at the end.' : 'A whitewashed frame like the older houses, only under tiles.', basis: 'guess', why: 'The new houses are seen from the street, and only their stone, their height and their tiles are told.' }],
  build(b, p) {
    const { w, h, deep, rise, roof, body: mat, storeys: floors } = p, floor = h / floors, s = b.walls(w, deep), free = { front: true, back: true, left: p.place === 'alone' || p.place === 'left', right: p.place === 'alone' || p.place === 'right' };
    b.put('body', mat, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
    b.roof('tiles-house', roof, { w, deep, rise, up: h, as: 'roof', place: p.place, shade: 1.6 }).gables(mat, { w, deep, rise, up: h, as: 'roof' });
    for (const k of SIDES) if (free[k]) {
      const wide = k === 'front' || k === 'back' ? w : deep;
      s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.7] });
      for (let i = 0; i < floors; i++) { const y = i * floor + (i ? 0 : 1.5), high = floor - (i ? 0 : 1.5); if (stony) s[k].bays('ashlar', 'stone', wide, y, { size: [undefined, high], seen: 0 }); else s[k].bays('timber', mat, wide, y, { size: [undefined, high], seen: 0 }); }
    }
    const many = Math.max(2, Math.floor(w / 11)), at = (i: number) => ((i + 0.5) / many - 0.5) * w * 0.94, door = Math.floor(b.rng() * many);
    for (let i = 0; i < many; i++) for (const [side, mine] of [[s.front, door], [s.back, many - 1 - door]] as const) for (let k = 0; k < floors; k++) {
      if (!k && i === mine) doorway(side, at(i), { wide: 4.4, high: 7.2, up: 0.9 });
      else side.put('window', 'wood', at(i), k * floor + 3, 0.5, { size: [5.2, Math.min(4.8, floor * 0.5), undefined] });
    }
    for (const k of ['left', 'right'] as const) if (free[k]) for (let i = 0; i < floors; i++) s[k].put('window', 'wood', 0, i * floor + 3, 0.5, { size: [5.2, Math.min(4.8, floor * 0.5), undefined] });
    b.put('chimney', 'stone', (b.rng() < 0.5 ? -1 : 1) * (w / 2 - 4), h + rise * 0.55, 0, { size: [4, Math.max(10, rise * 0.45 + 5), undefined] });
  },
});
export const townHouses: House[] = [town('dressed-stone-house', 'Dressed stone house', ['stone'], [2, 3], true), town('tiled-house', 'Tiled frame house', ['whitestone', 'wall'], [1, 2], false)];

export const stakes: Building = {
  id: 'emonds-field-stakes', name: 'The stakes round Emond’s Field', place: 'emonds-field', ground: [50, 18],
  sign: null,
  says: [
    { what: 'Row on row of sharpened stakes stands round the village a little out from the houses. They are waist-high and slant outwards.', basis: 'book', src: book('TSR', 42) },
    { what: 'They leave gaps only where the roads come in.', basis: 'book', src: book('TSR', 42, ['TSR', 45]) },
    { what: 'How many rows there are, and how far apart.', basis: 'guess', why: 'The book gives no number.' },
  ],
  build(b) { for (const [z, seen, off] of [[3.4, 0, 0], [-1, 4, 0.6], [-5.4, 4, -0.5]]) b.from(off, 0, z).bays('stake-hedge', 'wood', 48, 0, { seen }); },
};
export const roadBlock: Building = {
  id: 'emonds-field-road-block', name: 'Wagons across the road', place: 'emonds-field', ground: [44, 26],
  sign: null,
  says: [
    { what: 'Two wagons close each gap in the stakes, and are rolled aside to let people in.', basis: 'book', src: book('TSR', 45) },
    { what: 'Farm carts, drawn up end to end.', basis: 'guess', why: 'The book doesn’t say what kind they are.' },
  ],
  build(b) { for (const [x, t] of [[-9, 0.1], [9, -0.14]]) b.put('cart', 'wood', x, 0, 0, { turn: t + Math.PI / 2, seen: 0 }); },
};
export const wallWorks: Building = {
  id: 'emonds-field-wall-works', name: 'The town wall, half built', place: 'emonds-field', ground: [66, 46],
  sign: null,
  says: [
    { what: 'A thick stone wall with towers and iron-plated gates goes up round the town.', basis: 'book', src: book('WH', 26) },
    { what: 'On the eastern side only the lower courses are laid, with scaffolds and cut stone beside them.', basis: 'guess', why: 'The book says that the wall isn’t finished, and not where.' },
  ],
  build(b) {
    b.put('block', 'stone', 0, -0.6, 0, { size: [64, 10, 13], seen: 0 }); for (const turn of [0, Math.PI]) b.from(0, 0, 0, turn).from(0, 0, 6.5).bays('ashlar', 'stone', 64, 0, { size: [undefined, 9.4], seen: 2 });
    for (const x of [-20, 6]) b.from(x, 0, -6.6, Math.PI).put('scaffold', 'wood', 0, 0, 0.4, { shade: 1.9, seen: 3 });
    for (const [x, z, t] of [[-22, -19, 0.2], [-16, -17, 0.1], [18, -18, 1.1]]) b.put('block', 'stone', x, 0, z, { size: [5, 2.6, 3], turn: t, shade: 1.15, seen: 2 });
  },
};
