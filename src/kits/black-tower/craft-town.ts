// The Craft Town: where the men and women live who do the building, a mile from the Asha'man. Its workshops, its tavern, and the yards of its carters.
import { IRON } from '../furniture/setting';
import { signs, type Building, type Say } from '../format';
import { railed, stable } from './grounds';
import { BLACK, book, BRICK, CANVAS, DARK, DEAL, DULL, GOLD, GRASS, GRAY, GROUND, INK, LANE, MUD, OAK, SOOT, THATCH, WORN } from './stuffs';
import { hall, SIZES } from './village';

const Q = Math.PI / 2, WINTER = book('WH', 'prologue'), GUIDE = [{ book: 'Companion', note: 'Black Tower' }] as const;
const THERE: Say = { what: 'The Craft Town lies about a mile from the village of the Asha’man. All its buildings are wood under thatch.', basis: 'book', src: [...GUIDE] };
const OURS: Say = { what: 'The building, and all that stands in its yard.', basis: 'guess', why: 'The books name the trades that are here, and describe no workshop.' };
const SAWN = `wood|3` as const;

const smithy: Building = {
  id: 'craft-town-smithy', name: 'A smithy in the Craft Town', place: 'black-tower', ground: [120, 110],
  sign: { what: 'A hammer over an anvil.', basis: 'guess', why: 'No sign of this town is described.' },
  says: [{ what: 'Metalsmiths are among the craftsfolk.', basis: 'book', src: WINTER }, { what: 'Carters fetch coal and charcoal for the town.', basis: 'book', src: [...GUIDE] }, THERE, OURS, SIZES],
  build(b) {
    const s = hall(b.from(-20, 0, -14), { w: 44, d: 30, h: 13, rise: 19, mat: DEAL, face: 'boards', shade: 0.72 }); s.front.put('barn-door', OAK, -9, 0, 0.3, { size: [9, 9.4, undefined], shade: 0.7 }).put('window', OAK, 10, 3, 0.3); s.left.put('window', OAK, 0, 3, 0.3); s.back.put('window', OAK, 8, 3, 0.3);
    b.put('strip', SOOT, 24, 0, -4, { size: [44, 0.14, 40], seen: 0, shade: 0.55 }); b.put('shelter', SAWN, 24, 0, -12, { size: [19, 11, 14], seen: 0 }).put('forge', BRICK, 24, 0, -17, { seen: 0, shade: 0.8 }).put('common:flames', 'glow', 24, 3.1, -16.4, { size: [2.4, 1.4, 1.4], seen: 1 }).put('lamplight', 'glow', 24, 3.4, -14.6, { seen: 1 });
    b.put('bellows', 'wood', 30.5, 0, -16, { turn: 1.4 }).put('anvil', DARK, 21, 0, -7.5, { turn: 0.5, shade: 1.3 }).put('anvil', DARK, 31, 0, -6, { turn: -0.6, shade: 1.2 }).put('barrel', 'wood', 17, 0, -10).put('grindstone', 'stone', 40, 0, 2);
    b.put('wheels', 'wood', 2, 0, 9).put('common:rubble', SOOT, 44, 0, -24, { size: [13, 3.2, 10], shade: 0.35 }).put('firewood', 'wood', -46, 0, -14, { turn: Q }).put('hitchrail', 'wood', 30, 0, 22).put('yard-cart', 'wood', -34, 0, 24, { turn: 0.4 });
    signs(s.front, 1, 10, [['emblem-anvil', IRON, 1]]); b.put('strip', LANE, 0, 0, 46, { size: [118, 0.14, 18], seen: 0 }); for (const [x, z] of [[-52, 4], [52, 12], [-10, -38]] as const) b.put('weeds', WORN, x, 0, z, { seen: 3 });
  },
};
const masons: Building = {
  id: 'craft-town-masons', name: 'The masons’ yard', place: 'black-tower', ground: [210, 170], sign: null,
  says: [{ what: 'Masons are among the craftsfolk, and some of the men who can channel were masons before they came.', basis: 'book', src: [...WINTER, ...GUIDE] }, { what: 'The wall is black stone.', basis: 'book', src: WINTER }, THERE, OURS, SIZES],
  build(b) {
    b.put('strip', GROUND, 0, 0, 0, { size: [200, 0.12, 150], seen: 0 }).put('strip', GRAY, -6, 0.02, 12, { size: [96, 0.14, 50], seen: 0, shade: 0.9 });
    const s = hall(b.from(-62, 0, -52), { w: 52, d: 26, h: 12, rise: 17, mat: DEAL, face: 'boards', shade: 0.9 }); s.front.put('barn-door', OAK, -10, 0, 0.3, { size: [9, 9, undefined] }).put('door', OAK, 6, 0.9, 0.3).put('window', OAK, 17, 3, 0.3); s.right.put('window', OAK, 0, 3, 0.3);
    for (const x of [-2, 16, 34]) b.put('shelter', SAWN, x, 0, -46, { size: [17, 11, 13], seen: 0, shade: b.between(0.9, 1.05) }); for (const [x, z] of [[-4, -43], [15, -45], [33, -43]] as const) b.put('block', x > 30 ? BLACK : GRAY, x, 0, z, { size: [4.4, 2.5, 3], shade: x > 30 ? INK : DULL });
    for (const [x, z, t, black] of [[-70, 2, 0, 1], [-70, 12, 0.05, 1], [-52, 22, Q, 1], [-76, 30, 0, 0], [-58, 44, 0.1, 0], [66, 20, Q, 1], [78, 22, Q, 1], [72, 42, 0, 0], [20, 50, 0, 0]] as const) b.put('stone-courses', black ? BLACK : GRAY, x, 0, z, { turn: t, seen: 0, shade: black ? INK : DULL });
    for (const [x, z] of [[0, 8], [18, 20], [-18, 22], [36, 4]] as const) b.put('block', x % 36 ? GRAY : BLACK, x, 0, z, { size: [b.between(4, 7), b.between(1.6, 2.6), 3.2], turn: b.rng(), shade: x % 36 ? DULL * 1.1 : INK }); b.put('common:rubble', GRAY, 8, 0, 34, { size: [12, 1.8, 9], shade: 0.9 }).put('common:rubble', BLACK, 46, 0, 34, { size: [10, 1.6, 7], shade: INK * 1.3 });
    b.put('crane', 'wood', 44, 0, 8, { seen: 0 }).put('cart', 'wood', 84, 0, -12, { turn: 1.5 }).put('block', BLACK, 84, 3, -12, { size: [3.4, 2.2, 4.6], shade: INK }).put('grindstone', 'stone', 52, 0, -40).put('barrel', 'wood', 25, 0, -40).put('bench', 'wood', -36, 0, -34);
    b.put('strip', LANE, 0, 0, 74, { size: [206, 0.14, 20], seen: 0 }); for (const [x, z] of [[-92, -66], [92, -60], [-94, 56], [94, 58]] as const) b.put('weeds', GRASS, x, 0, z, { seen: 3 });
  },
};
const carpenters: Building = {
  id: 'craft-town-carpenters', name: 'The carpenters’ yard', place: 'black-tower', ground: [200, 160], sign: null,
  says: [{ what: 'Carpenters are among the craftsfolk.', basis: 'book', src: WINTER }, { what: 'Trees for timber are felled in the woods inside the wall.', basis: 'book', src: book('ToM', 53) }, THERE, OURS, SIZES],
  build(b) {
    b.put('strip', GROUND, 0, 0, 0, { size: [190, 0.12, 140], seen: 0 }).put('strip', WORN, 14, 0.02, 4, { size: [62, 0.14, 40], seen: 0, shade: 1.25 });
    const s = hall(b.from(-46, 0, -46), { w: 66, d: 32, h: 13.2, rise: 20, mat: DEAL, face: 'boards', shade: 1 }); s.front.put('barn-door', OAK, -14, 0, 0.3, { size: [11, 10.5, undefined] }).put('barn-door', OAK, 10, 0, 0.3, { size: [11, 10.5, undefined], shade: 0.9 }).put('window', OAK, 26, 3, 0.3); for (const k of ['left', 'right'] as const) s[k].put('window', OAK, 0, 3, 0.3);
    b.put('sawing', 'wood', 6, 0, 0, { turn: 0.15 }).put('sawing', 'wood', 28, 0, 8, { turn: -0.1, shade: 0.95 }).put('shelter', SAWN, 24, 0, -48, { size: [19, 11, 14], seen: 0 }).put('wheels', 'wood', 24, 0, -47).put('shelter', SAWN, 46, 0, -48, { size: [19, 11, 14], seen: 0, shade: 0.9 }).put('staves', SAWN, 42, 0, -47).put('staves', SAWN, 50, 0, -49, { shade: 0.9 });
    for (const [x, z, t] of [[68, -8, 0.1], [68, 6, 0], [-66, 30, Q], [-56, 30, Q]] as const) b.put('timber-pile', x > 0 ? DEAL : SAWN, x, 0, z, { turn: t, size: [17], seen: 0, shade: b.between(0.9, 1.1) }); b.put('trunks', 'trunk', 58, 0, 34, { turn: 0.08, seen: 0, shade: 1.5 }).put('trunks', 'trunk', -14, 0, 40, { turn: -0.05, seen: 0, shade: 1.6 });
    for (const x of [-32, -20]) b.put('frame-bay', 'wood', x, 0, 20, { size: [12, 16], seen: 0, shade: 1.2 }); b.put('cart', 'wood', 86, 0, -38, { turn: 1.5 }).put('barrel', 'wood', -8, 0, -26).put('strip', LANE, 0, 0, 70, { size: [196, 0.14, 18], seen: 0 }); for (const [x, z] of [[-90, -60], [90, 54], [-90, 50]] as const) b.put('weeds', GRASS, x, 0, z, { seen: 3 });
  },
};
const tavern: Building = {
  id: 'craft-town-tavern', name: 'The tavern in the Craft Town', place: 'black-tower', ground: [130, 120],
  sign: { what: 'A mug that runs over.', basis: 'guess', why: 'The tavern is mentioned without a name.' },
  says: [{ what: 'The craftsfolk have a tavern of their own.', basis: 'book', src: [...GUIDE] }, THERE, { what: 'Everything about its looks.', basis: 'guess', why: 'The guidebook only says that it is there.' }, SIZES],
  build(b) {
    const s = hall(b.from(0, 0, -12), { w: 62, d: 34, h: 20.5, rise: 23, mat: DEAL, face: 'boards', shade: 0.95 }); s.front.put('door', OAK, 0, 0.9, 0.3, { size: [5.2, 8.2, undefined] }).put('steps', 'stone', 0, -0.2, 0.4); for (const x of [-23, -11, 11, 23]) { s.front.put('window', OAK, x, 3, 0.3).put('window', OAK, x, 12, 0.3); s.back.put('window', OAK, x, 12, 0.3); } s.back.put('door', OAK, -14, 0.9, 0.3).put('window', OAK, 8, 3, 0.3); for (const k of ['left', 'right'] as const) for (const x of [-8, 8]) s[k].put('window', OAK, x, 3, 0.3).put('window', OAK, x, 12, 0.3);
    const wing = hall(b.from(-42, 0, -18), { w: 24, d: 24, h: 10, rise: 14, mat: DEAL, face: 'boards', shade: 0.88 }); wing.front.put('window', OAK, 0, 3, 0.3); wing.left.put('door', OAK, 0, 0.9, 0.3);
    b.put('chimney', BRICK, 20, 32, -12, { size: [4.2, 15, undefined], seen: 0 }).put('chimney', BRICK, -44, 17, -18, { size: [3.6, 11, undefined], seen: 0 });
    for (const x of [-12.5, 12.5]) s.front.put('bench', 'wood', x, 0, 1.7); for (const x of [-3.9, 3.9]) s.front.put('lantern', DARK, x, 6.4, 0.3).put('lamplight', 'glow', x, 6.6, 1.3, { seen: 1 }); signs(s.front, 7.5, 11, [['emblem-mug', GOLD, 0.95]]);
    b.put('strip', GROUND, 0, 0, 24, { size: [110, 0.12, 40], seen: 0 }); for (const [x, z] of [[-30, 20], [-14, 30], [26, 22]] as const) b.put('table', 'wood', x, 0, z, { turn: b.between(-0.2, 0.2) }); b.put('casks', 'wood', 42, 0, -14, { turn: Q }).put('hitchrail', 'wood', 46, 0, 24).put('trough', 'stone', 46, 0, 29).put('firewood', 'wood', -44, 0, -34).put('strip', LANE, 0, 0, 52, { size: [126, 0.14, 14], seen: 0 }); b.put('weeds', GRASS, -58, 0, 8, { seen: 3 }).put('weeds', GRASS, 58, 0, -36, { seen: 3 });
  },
};
const stables: Building = {
  id: 'craft-town-stables', name: 'The carters’ stables', place: 'black-tower', ground: [280, 230], sign: null,
  says: [{ what: 'The horses for carts and wagons are kept here, by the wagon yards. Carters go out from here to buy food, coal and whatever else is needed.', basis: 'book', src: [...GUIDE] }, { what: 'In the village of the Asha’man nobody rode but workmen on carts and wagons.', basis: 'book', src: WINTER }, THERE, OURS, SIZES],
  build(b) {
    b.put('strip', MUD, 0, 0, 14, { size: [256, 0.12, 170], seen: 0, shade: 1.15 }); stable(b.from(-62, 0, -88), 140, 9); stable(b.from(112, 0, -20, Q), 130, 8, 0.88);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) if ((i * 5 + j) % 4) b.put(i % 3 ? 'cart' : 'yard-cart', 'wood', -100 + i * 24, 0, -10 + j * 34, { turn: Q + b.between(-0.12, 0.12), shade: b.between(0.85, 1.1) });
    b.put('sacks', CANVAS, -76, 3.1, -10, { size: [6.6, 3, 3.9], turn: Q, shade: 0.85 }).put('wheels', 'wood', 54, 0, -70).put('haystack', THATCH, 44, 0, -96, { seen: 0 }).put('haystack', THATCH, 60, 0, -102, { seen: 0, shade: 0.92 }).put('trough', 'stone', -20, 0, -58).put('trough', 'stone', -8, 0, -58).put('hitchrail', 'wood', -70, 0, -60).put('hitchrail', 'wood', -95, 0, -60);
    b.put('windmill', 'wood', 66, 0, -50, { seen: 0 }).put('windmill-sails', CANVAS, 66, 23, -45, { seen: 0 }); railed(b, -50, 84, 16, 4); for (const [x, z, t, k] of [[-90, 82, 0.5, 0.6], [-60, 90, 2.9, 0.9], [-30, 78, 4.4, 0.75], [-8, 88, 1.3, 0.5], [84, -66, 3, 0.8]] as const) b.put('beast-horse', OAK, x, 0, z, { turn: t, seen: 4, shade: k });
    for (let i = 0; i < 8; i++) b.put('weeds', i % 2 ? GRASS : WORN, -132 + i * 37, 0, i % 2 ? -110 : 108, { seen: 3 });
  },
};
const shops: Building = {
  id: 'craft-town-shops', name: 'The tailors’ and the goldsmith’s', place: 'black-tower', ground: [110, 90],
  sign: { what: 'Black coats on a rail for the one, a pin like a sword for the other.', basis: 'guess', why: 'No sign of this town is described.' },
  says: [{ what: 'Tailors sew the black coats out of cloth that is brought in, and a goldsmith makes the pins for their collars.', basis: 'book', src: [...GUIDE] }, THERE, { what: 'That the two share one building.', basis: 'guess', why: 'The guidebook only says that they are there.' }, SIZES],
  build(b) {
    const s = hall(b.from(0, 0, -12), { w: 72, d: 28, h: 19.5, rise: 20, mat: DEAL, face: 'boards', shade: 0.96 }); for (const x of [-10, 24]) s.front.put('door', OAK, x, 0.9, 0.3).put('steps', 'stone', x, -0.2, 0.4); for (const x of [-30, -20, 1, 12, 32]) s.front.put('window', OAK, x, 2.9, 0.3); for (const x of [-27, -9, 9, 27]) { s.front.put('window', OAK, x, 11.8, 0.3); s.back.put('window', OAK, x, 11.8, 0.3).put('window', OAK, x, 2.9, 0.3); } for (const k of ['left', 'right'] as const) for (const y of [2.9, 11.8]) s[k].put('window', OAK, 0, y, 0.3);
    for (const x of [-24, 20]) b.put('chimney', BRICK, x, 30, -12, { size: [3.8, 13, undefined], seen: 0 });
    const rail = s.front.from(-25, 0, 7); rail.put('box', 'wood', -6, 0, 0, { size: [0.25, 6.4, 0.25] }).put('box', 'wood', 6, 0, 0, { size: [0.25, 6.4, 0.25] }).put('box', 'wood', 0, 6.2, 0, { size: [12.4, 0.2, 0.2] }); for (let i = 0; i < 6; i++) rail.put('hung-coat', i === 4 ? 'sail|navy' : 'sail|black', -4.6 + i * 1.85, 2, 0, { turn: Q + b.between(-0.3, 0.3), shade: 0.8 });
    signs(s.front, 28.5, 10.6, [['emblem-sword', IRON, 1.7]]); b.put('strip', LANE, 0, 0, 34, { size: [106, 0.14, 18], seen: 0 }).put('bench', 'wood', 10, 0, 4).put('firewood', 'wood', 40, 0, -14, { turn: Q }).put('barrel', 'wood', -40, 0, 0); b.put('weeds', GRASS, 48, 0, 8, { seen: 3 }).put('weeds', GRASS, -48, 0, -28, { seen: 3 });
  },
};
const fountain: Building = {
  id: 'craft-town-fountain', name: 'The fountain in the Craft Town', place: 'black-tower', ground: [60, 60], sign: null,
  says: [{ what: 'The town has fountains of its own, fed by windmills outside it.', basis: 'book', src: [...GUIDE] }, { what: 'The square it stands in, and its shape.', basis: 'guess', why: 'The guidebook only says that there are fountains.' }, SIZES],
  build(b) { b.put('fountain', 'stone', 0, 0, 0, { size: [20, 9, 20], seen: 0, shade: 0.85 }).put('bench', 'wood', -18, 0, 8, { turn: Q }).put('bench', 'wood', 17, 0, -6, { turn: -Q }); },
};
export const craftTown: Building[] = [smithy, masons, carpenters, tavern, stables, shops, fountain];
