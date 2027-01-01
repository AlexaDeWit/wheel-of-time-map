// The farm that became the Black Tower, twice: as Mazrim Taim first saw it, and on the day that Rand let it keep its new name.
import type { Building, Raise, Say } from '../format';
import { BLACK, book, BRICK, CANVAS, DEAL, EARTH, GRASS, GROUND, INK, LANE, OAK, RED, SOOT, THATCH, WORN } from './stuffs';
import { hall } from './village';

function farmhouse(b: Raise, fresh: boolean) {
  const tone = fresh ? 1.15 : 0.82, shade = 0.6, low = b.from(38, 0, 2), m = hall(b, { w: 52, d: 28, h: 18, rise: 22, mat: DEAL, face: 'boards', shade, tone }), n = hall(low, { w: 30, d: 24, h: 16, rise: 18, mat: DEAL, face: 'boards', shade: shade * 1.06, tone });
  for (const k of ['front', 'back'] as const) { for (const x of [-20, -9, 2, 13]) { if (x === 2 && k === 'front') m[k].put('door', 'wood', x, 0.9, 0.3, { shade: 1.1 }).put('steps', 'stone', x, -0.2, 0.4); else m[k].put('window', 'wood', x, 2.9, 0.3); m[k].put('window', 'wood', x, 11.2, 0.3); } for (const x of [-5, 6]) { if (k === 'back' && x > 0) n[k].put('door', 'wood', x, 0.9, 0.3).put('steps', 'stone', x, -0.2, 0.4); else n[k].put('window', 'wood', x, 2.9, 0.3); n[k].put('window', 'wood', x, 10.2, 0.3, { size: [undefined, 4.2, undefined] }); } }
  m.left.put('window', 'wood', 0, 2.9, 0.3).put('window', 'wood', 0, 11.2, 0.3).put('firewood', 'wood', -8, 0, 0.5); n.right.put('window', 'wood', 0, 2.9, 0.3); b.put('chimney', 'stone', -14, 34, 0, { size: [4.6, 15, undefined], seen: 0 }); low.put('chimney', 'stone', 6, 27, 0, { size: [4, 14, undefined], seen: 0 }); m.front.put('bench', 'wood', 12, 0, 1.7);
  if (!fresh) { b.put('haystack', THATCH, -18, 0, 25, { size: [12.4, 10.8, 12.4], seen: 0, shade: 1.2 }); }
}
const wash = (b: Raise, x: number, z: number, turn: number, fresh: number) => b.from(x, 0, z, turn).put('wash-line', 'wood', 0, 0, 0, { seen: 1.5 }).put('washing', CANVAS, 0, 0, 0, { seen: 3 }).put('washing-b', fresh ? BRICK : RED, 0, 0, 0, { seen: 3, shade: 1.5 });
/** A square pen of rails with its middle at x, z. */
function pen(b: Raise, x: number, z: number, nx: number, nz: number) { for (const s of [-1, 1]) { for (let i = 0; i < nx; i++) b.put('fence', 'wood', x + (i - (nx - 1) / 2) * 9, 0, z + s * nz * 4.5); for (let i = 0; i < nz; i++) b.put('fence', 'wood', x + s * nx * 4.5, 0, z + (i - (nz - 1) / 2) * 9, { turn: Math.PI / 2 }); } b.put('yard', GROUND, x, 0, z, { size: [nx * 9.4, 0.1, nz * 9.4], seen: 0 }); }
/** The forest that stands all round. `wild-` trees would outlive the place; these are plain ones, and the land brings its own. */
function wood(b: Raise, w: number, d: number, n: number) { for (let i = 0; i < n; i++) { const a = ((i + b.rng()) / n) * 4, e = a % 1, side = Math.floor(a), k = b.between(0.76, 1), [x, z] = side === 0 ? [e - 0.5, -0.5] : side === 1 ? [0.5, e - 0.5] : side === 2 ? [0.5 - e, 0.5] : [-0.5, 0.5 - e]; if (side === 2 && Math.abs(x) < 0.09) continue; const tall = b.between(34, 52), X = x * w * k, Z = z * d * k; b.put('trunk', 'trunk', X, 0, Z, { size: [2.4, tall * 0.5, 2.4], seen: 0 }).put('crown', 'leaf', X, tall * 0.28, Z, { size: [tall * 0.62, tall * 0.74, tall * 0.62], seen: 0, shade: b.between(0.8, 1.05) }); } }
const SIZES: Say = { what: 'How everything lies on the ground, and all sizes.', basis: 'guess', why: 'The book names the things in the farmyard, and gives few distances.' };
const LED: Say = { what: 'A dirt track leads here through the forest, a few miles from Caemlyn.', basis: 'book', src: book('LoC', 3) };

export const before: Building = {
  id: 'black-tower-farm', name: 'The farm, when Taim first saw it', place: 'black-tower', ground: [320, 320], sign: null,
  says: [
    { what: 'A clearing with forest all round. Here Rand kept the men who wanted to learn to channel, with their families.', basis: 'book', src: book('LoC', 3) },
    { what: 'The farmhouse sprawls, two storeys of weathered wood under thatch, which was being mended.', basis: 'book', src: book('LoC', 3) },
    { what: 'The large barn leans so that one can see it.', basis: 'book', src: book('LoC', 3) },
    { what: 'Two dun cows in a pen of rails, black goats on tethers, hens, a high-wheeled cart, a well, and two lines of washing.', basis: 'book', src: book('LoC', 3) },
    { what: 'They practised on a clear patch of hard red clay beyond the barn, with a few weeds on it.', basis: 'book', src: book('LoC', 11) },
    LED, { what: 'Props hold the barn up.', basis: 'guess', why: 'Something has to. The book says only that it leans.' }, SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [170, 0.1, 130], seen: 0 }).put('strip', LANE, 0, 0, 105, { size: [12, 0.14, 108], seen: 0 }); farmhouse(b.from(-34, 0, -44), false);
    b.from(62, 0, 30, 0.2).put('leaning-walls', DEAL, 0, 0, 0, { seen: 0, shade: 0.5 }).put('leaning-thatch', THATCH, 0, 0, 0, { seen: 0, shade: 0.78 });
    b.put('yard', BRICK, 78, 0, 90, { size: [70, 0.14, 44], seen: 0, shade: 1.2 }).put('weeds', GRASS, 66, 0, 84, { seen: 3 }).put('weeds', WORN, 92, 0, 98, { seen: 3 }); pen(b, -84, 32, 4, 3); b.put('beast-cow', THATCH, -88, 0, 30, { turn: 0.5, seen: 3, shade: 0.8 }).put('beast-cow', THATCH, -76, 0, 36, { turn: 2.6, seen: 3, shade: 0.72 });
    for (const [x, z, t] of [[-42, 62, 0.4], [-28, 70, 2], [-54, 74, 4]] as const) b.put('beast-goat', SOOT, x, 0, z, { turn: t, seen: 2, shade: 0.4 }).put('box', 'wood', x + 4, -0.5, z + 2, { size: [0.25, 2, 0.25], seen: 1 });
    b.put('well', 'stone', 4, 0, 4).put('yard-cart', 'wood', 26, 0, 12, { turn: 0.3 }); wash(b, -64, -12, 0.2, 0); wash(b, -62, -4, 0.2, 0); b.put('beast-hens', WORN, -12, 0, -6, { seen: 2 }).put('beast-hens', CANVAS, 12, 0, -14, { turn: 1, seen: 2, shade: 0.85 }).put('coop', 'wood', 56, 0, -32, { turn: -0.2 });
    for (let i = 0; i < 10; i++) b.put('weeds', GRASS, b.between(-120, 120), 0, b.between(-100, 110), { seen: 3 }); wood(b, 284, 284, 130);
  },
};

export const named: Building = {
  id: 'black-tower-farm-named', name: 'The farm, on the day it was named', place: 'black-tower', ground: [560, 500], sign: null,
  says: [
    { what: 'Some weeks later the farmhouse had new thatch. The barn had been built anew, far larger, and stood straight.', basis: 'book', src: book('LoC', 42) },
    { what: 'Beyond the barn stood more than a dozen long white tents in a row.', basis: 'book', src: book('LoC', 42) },
    { what: 'The frames of two buildings were going up, each much larger than the house.', basis: 'book', src: book('LoC', 42) },
    { what: 'Horses had a corral, the goats had a pen, and there were rows of coops for hens. The cows and sheep had been moved off.', basis: 'book', src: book('LoC', 42) },
    { what: 'The edge of the forest had been cut back.', basis: 'book', src: book('LoC', 42) },
    { what: 'On bare, beaten ground stood the Stone, a plain black block polished like a mirror, with two steps cut in its back. The students already called the place the Black Tower, and Rand let that stand. From this stone he named them Asha’man.', basis: 'book', src: book('LoC', 42) },
    LED, SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, -60, 0, -40, { size: [230, 0.1, 190], seen: 0 }).put('strip', LANE, 0, 0, 190, { size: [14, 0.14, 116], seen: 0 }).put('yard', GROUND, 0, 0, 100, { size: [190, 0.14, 84], seen: 0, shade: 0.95 }); farmhouse(b.from(-120, 0, -30), true);
    const barn = b.from(0, 0, -50), s = hall(barn, { w: 92, d: 46, h: 20, rise: 34, mat: 'wood', face: 'boards', shade: 1.15, tone: 1.15 }); for (const x of [-26, 26]) s.front.put('barn-door', OAK, x, 0, 0.3, { size: [12, 11.5, undefined] }); for (const x of [-8, 0, 8]) s.front.put('window-small', OAK, x, 8, 0.3); for (const k of ['left', 'right'] as const) s[k].put('barn-door', OAK, 0, 0, 0.3, { size: [12, 11.5, undefined] }).put('barn-door', OAK, 0, 21, 0.1, { size: [7.8, 8, undefined] });
    for (let i = 0; i < 13; i++) b.put('tent-walled', CANVAS, -138 + i * 23, 0, -150, { size: [15, 12, 28], seen: 0, shade: b.between(0.86, 0.94) });
    for (const x of [105, 195]) { const f = b.from(x, 0, 10), w = 76, d = 50, fs = f.walls(w, d); for (const k of ALL) fs[k].bays('frame-bay', 'wood', k === 'front' || k === 'back' ? w : d, 0, { z: -0.9, seen: 0, shade: 1.15 }); for (const k of [-1, 1]) f.put('box', 'wood', k * 12.6, 21.4, 0, { size: [0.9, 1, d - 1], seen: 0, shade: 1.1 }).put('box', 'wood', k * 12.6, 10.6, 0, { size: [0.9, 1, d - 1], seen: 0, shade: 1.1 }); f.put('yard', GROUND, 0, 0, 0, { size: [w + 10, 0.1, d + 14], seen: 0 }).put('firewood', 'wood', -18, 0, 36, { size: [9, 4.4, 2.1] }); }
    pen(b, 150, -76, 7, 5); for (const [x, z, t, k] of [[140, -80, 0.3, 0.9], [162, -70, 2.6, 0.6], [150, -62, 4, 0.5], [170, -86, 1.4, 0.75]]) b.put('beast-horse', OAK, x, 0, z, { turn: t, seen: 4, shade: k }); pen(b, -180, 42, 4, 3); for (const [x, z, t] of [[-186, 38, 0.4], [-176, 46, 2], [-170, 36, 4], [-190, 50, 5]] as const) b.put('beast-goat', SOOT, x, 0, z, { turn: t, seen: 2, shade: 0.4 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) b.put('coop', 'wood', -210 + i * 12, 0, -40 - j * 13, { shade: b.between(0.9, 1.1) }); b.put('beast-hens', WORN, -186, 0, -28, { seen: 2 }).put('beast-hens', CANVAS, -204, 0, -28, { seen: 2, shade: 0.85 });
    b.put('well', 'stone', -66, 0, 2).put('yard-cart', 'wood', -56, 0, -24, { turn: 0.8 }); wash(b, -146, 4, 0.1, 1); wash(b, -146, 13, 0.1, 1);
    b.put('pedestal-stone', BLACK, 0, 0, 118, { turn: Math.PI, seen: 0, shade: INK * 0.8 }).put('stone-sheen', BLACK, 0, 0, 114.95, { turn: Math.PI, seen: 2, shade: INK * 3 });
    for (let i = 0; i < 26; i++) { const a = b.rng() * 6.28, x = Math.cos(a) * b.between(190, 200), z = Math.sin(a) * b.between(168, 178); if (Math.abs(x) < 20) continue; b.put('block', 'trunk', x, 0, z, { size: [2.4, b.between(1.2, 2.4), 2.4], seen: 2, shade: 1.3 }); } for (let i = 0; i < 12; i++) b.put('weeds', i % 3 ? GRASS : EARTH, b.between(-210, 210), 0, b.between(140, 200), { seen: 3 }); wood(b, 524, 464, 220);
  },
};
const ALL = ['front', 'back', 'left', 'right'] as const;
