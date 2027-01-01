// Perrin and Faile's manor above Emond's Field, and the old sickhouse in the Westwood.
import { GROUND as YARD, MOSSY, THATCH, WOODLAND } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { book, chimney, doorway, lamp, lights, raise, SIDES, SIZES, spread, type Frame } from './build';

export const manor: Building = {
  id: 'perrins-manor', name: 'Perrin and Faile’s manor', place: 'emonds-field', ground: [200, 150],
  sign: null,
  says: [
    { what: 'It stands a hundred paces north of the village. Faile calls it a manor and knows that it is an overgrown farmhouse.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'On the third floor, at the front, is a porch with columns and a roof.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'Nynaeve sees it go up in the World of Dreams: a very large, spread-out house of three floors, just outside the village.', basis: 'inferred', src: book('TFoH', 49), why: 'She does not know whose it is. Its height, its place and the time all fit the manor.' },
    { what: 'The greatroom is less than fifteen paces long, with a stone fireplace at each end and doorways beside the far one. Its wood panels are still pale.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'They chose thatch, and Cenn Buie has not finished it. Faile threatens him with tiles.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'A white frame on a foot of stone, a wing on each side, and the east wing as the one without thatch.', basis: 'guess', why: 'Its walls and its plan are never told. This is how farmhouses are built there.' },
    SIZES,
  ],
  build(b) {
    const H = 29.4, M: Frame = { w: 52, deep: 34, h: H, rise: 27, floors: 3 }, at = b.from(0, 0, -14), s = raise(at, M);
    // The porch: two closed floors and an open one, under a gable of its own.
    const pw = 24, pd = 13, porch = at.from(0, 0, 17 + pd / 2), P = porch.walls(pw, pd), up = 19.8;
    for (const x of [-10.8, 10.8]) for (const y of [0, 9.9]) P.front.put('post-braced', 'wood', x, y, -0.9, { size: [4.7, 9.9, undefined], seen: 0 });
    porch.put('box', 'wood', 0, 9.5, 0, { size: [pw, 0.5, pd], seen: 0 }).put('box', 'wood', 0, up - 0.5, 0, { size: [pw + 1, 0.6, pd + 1], seen: 0 });
    for (const x of [-10.8, -3.8, 3.8, 10.8]) P.front.put('post-braced', 'wood', x, up, -0.9, { size: [4.7, H - up, undefined], seen: 0, shade: 1.1 });
    for (const y of [9.9, up]) { for (const x of [-7.3, 0, 7.3]) P.front.put('porch-rail', 'wood', x, y, -0.9, { size: [6.9, undefined, undefined], shade: 1.1 }); for (const k of ['left', 'right'] as const) P[k].put('porch-rail', 'wood', 0, y, -0.9, { size: [11.4, undefined, undefined], shade: 1.1 }); }
    const over = at.from(0, 0, 10, Math.PI / 2), roof = { w: 40, deep: pw + 1, rise: 19, up: H }; over.roof('thatch', THATCH, { ...roof, place: 'right' }); over.walls(39, pw + 1).right.put('gable-wall', 'whitestone', 0, H, -0.4, { size: [pw + 1, 19, 1], seen: 0 }).bays('timber', 'whitestone', 9, H + 0.6, { size: [undefined, 7, undefined], z: -0.3 });
    porch.put('box', 'wood', 0, H - 0.3, 0, { size: [pw, 0.5, pd], seen: 0, shade: 0.8 });

    for (let k = 0; k < 3; k++) { const y = k * 9.8 + 3; lights(s.front, k ? [-20, -6, 6, 20] : [-20, 20], y); lights(s.back, k ? spread(5, 50) : [-20, -10, 10, 20], y); }
    doorway(s.front, 0, { wide: 5.7, high: 8 }); for (const x of [1, 2]) s.front.put('door', 'wood', 0, x * 9.9 + 0.1, 0.4, { size: [4.6, 7.6, undefined], shade: 1.15 }); doorway(s.back, 0); for (const x of [-5, 5]) lamp(s.front, x);
    for (const x of [-23.4, 23.4]) chimney(at, M, x, 0, 6, 5.4); // the two hearths of the greatroom

    const west = b.from(-46, 0, -12, Math.PI / 2), W: Frame = { w: 56, deep: 34, h: H, rise: 26, floors: 3 }, w = raise(west, W);
    for (let k = 0; k < 3; k++) { const y = k * 9.8 + 3; for (const e of [w.left, w.right]) lights(e, [-9, 9], y); lights(w.front, spread(5, 52).filter((_, i) => k || i !== 2), y); }
    doorway(w.front, 0); for (const e of [w.left, w.right]) e.put('window', 'wood', 0, H + 5, 0.1); chimney(west, W, -14, 3); chimney(west, W, 16, -3);
    // East, with its rafters still bare.
    const east = b.from(44, 0, -14, Math.PI / 2), E = { w: 48, deep: 32 }, e = east.walls(E.w, E.deep), one = H / 3;
    east.put('body', 'whitestone', 0, 0, 0, { size: [E.w, H, E.deep], seen: 0 }).put('box', 'wood', 0, H, 0, { size: [E.w - 1, 0.2, E.deep - 1], seen: 0, shade: 0.9 });
    for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? E.w : E.deep; e[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.8], seen: 0 }); for (let i = 0; i < 3; i++) e[k].bays('timber', 'whitestone', wide, i * one + (i ? 0 : 1.6), { size: [undefined, one - (i ? 0 : 1.6)], seen: 0 }); }
    east.roof('bare-roof', 'wood', { ...E, rise: 24, up: H, shade: 2.1 });
    for (let k = 0; k < 3; k++) { const y = k * 9.8 + 3; for (const x of [e.left, e.right]) lights(x, [-9, 9], y); lights(e.back, spread(4, 46), y); }
    east.put('chimney', 'stone', 10, H - 1, 0, { size: [5, 23, undefined], seen: 0 });
    e.right.put('scaffold', 'wood', 0, 0, 0.5, { shade: 1.9, seen: 3 }); e.back.put('scaffold', 'wood', -12, 0, 0.5, { shade: 1.9, seen: 3 });
    for (const [x, z, t] of [[58, 32, 0.2], [45, 38, 0.1], [70, 40, 1.3]]) b.put('reed-stack', THATCH, x, 0, z, { turn: t, shade: 1.05 });
    b.put('cart', 'wood', 26, 0, 46, { turn: -0.4 }).put('yard', YARD, 2, 0, 28, { size: [170, 0.1, 86], seen: 0 }).put('hitchrail', 'wood', -24, 0, 26).put('trough', 'stone', -36, 0, 28).put('well', 'stone', -62, 0, 40);
    w.right.put('bench', 'wood', 0, 0, 1.6); s.back.put('firewood', 'wood', 15, 0, 0.5, { size: [10, 5.6, undefined] });
  },
};

export const sickhouse: Building = {
  id: 'two-rivers-sickhouse', name: 'The old sickhouse', place: null, ground: [150, 130],
  sign: null,
  says: [
    { what: 'One sprawling storey in the Westwood, where people with a catching illness were once cared for. A windstorm wrecked it when Perrin was small, and a new one was built east of the village.', basis: 'book', src: book('TSR', 30, ['TSR', 31]) },
    { what: 'It leans badly, and is so overgrown with vines and briars, walls and thatch alike, that Perrin wonders whether anything else keeps it standing.', basis: 'book', src: book('TSR', 31) },
    { what: 'Half of its rooms are open to the sky, and out of one grows a sourgum tree forty feet tall. The forest stands close on every side.', basis: 'book', src: book('TSR', 31) },
    { what: 'The front door has been cleared. Behind it is a large bare room with a stone hearth, where Verin and Alanna stay unseen.', basis: 'book', src: book('TSR', 31) },
    { what: 'A badger has its den under the back steps, as Perrin remembers.', basis: 'book', src: book('TSR', 30) },
    { what: 'Board walls, how many rooms there are, and which of them have lost their roof.', basis: 'guess', why: 'The book tells how it looks as a whole, and not its plan.' },
  ],
  build(b) {
    b.put('yard', MOSSY, 0, 0, 0, { size: [146, 0.1, 126], seen: 0, shade: 0.7 }).put('box', YARD, 0, 0.1, 0, { size: [70, 0.15, 25], seen: 0, shade: 0.55 });
    const DEEP = 26, N = 6, BAY = 12, x0 = (-N * BAY) / 2, X = (i: number) => x0 + (i + 0.5) * BAY, HIGH = 9, lean = 0.2, tone = 0.72;
    // Three bays on the left keep their thatch, three on the right are open.
    ['window', 'door', 'window', 'torn', 'window', 'torn'].forEach((k, i) => b.put(`sick-${k}`, 'wood', X(i), 0, DEEP / 2, { seen: 0, shade: tone }));
    ['window', 'window', 'door', 'torn', 'window', 'torn'].forEach((k, i) => b.from(0, 0, -DEEP / 2, Math.PI).put(k === 'window' ? 'sick-back' : `sick-back-${k}`, 'wood', -X(i), 0, 0, { seen: 0, shade: tone }));
    for (const z of [-6.5, 6.5]) { b.from(x0, 0, z, Math.PI / 2).put('sick-end-in', 'wood', 0, 0, 0, { size: [13, undefined, undefined], seen: 0, shade: tone }); b.from(-x0, 0, z, -Math.PI / 2).put('sick-end', 'wood', 0, 0, 0, { size: [13, undefined, undefined], seen: 0, shade: tone }); b.from(0, 0, z, -Math.PI / 2).put('sick-end', 'wood', 0, 0, 0, { size: [13, undefined, undefined], seen: 0, shade: tone * 0.9 }); }
    const top = b.from(lean * HIGH, HIGH, 0);
    for (const i of [0, 1, 2]) { top.put('sick-thatch', THATCH, X(i), 0, 0, { seen: 0, shade: 0.62 }); top.put('vine-net', 'leaf', X(i), 0, 0, { seen: 0, shade: 0.95 }); }
    for (const i of [3, 4]) top.put('sick-rafters', 'wood', X(i), 0, 0, { seen: 0, shade: 0.75 });
    // The hearth of the front room, with what is left of its chimney.
    b.put('chimney', 'stone', x0 + 7, 0, -3, { size: [5.4, 23, 5], seen: 0, shade: 0.9 });
    b.put('steps', 'stone', X(1), -0.5, DEEP / 2 + 0.4, { shade: 0.85 });
    b.from(X(2), 0, -DEEP / 2, Math.PI).put('steps', 'stone', 0, 0, 0.5, { shade: 0.85 }).put('mound', WOODLAND, 4.4, -0.4, 2.6, { size: [6, 2.2, 5], seen: 2, shade: 0.7 }).put('tower', 'stone', 3.2, -0.4, 4.4, { size: [1.9, 1, 1.9], seen: 1, shade: 0.12 }); // the badger's door
    // Vines on the walls, and the sourgum tree in its room.
    for (const [turn, off, wide] of [[0, DEEP / 2, N], [Math.PI, DEEP / 2, N]] as const) { const w = b.from(0, 0, 0, turn).from(0, 0, off); for (let i = 0; i < wide * 2; i++) { const x = x0 + (i + 0.5) * 6; if (turn === 0 && Math.abs(x - X(1)) < 4) continue; w.put('creeper', 'leaf', x + (turn ? -0.8 : 0.8), 0, 0.55, { size: [7, b.between(6, 11), undefined], seen: 0, shade: b.between(0.75, 1) }); } }
    for (const [x, turn] of [[x0, Math.PI / 2], [-x0, -Math.PI / 2]] as const) for (const z of [-9, -3, 3, 9]) b.from(x, 0, z, turn).put('creeper', 'leaf', 0, 0, x < 0 ? -0.2 : 1, { size: [7, b.between(6, 10), undefined], seen: 0, shade: b.between(0.75, 1) });
    for (let i = 0; i < 26; i++) { const a = b.between(0, 6.28), x = Math.cos(a) * b.between(40, 47), z = Math.sin(a) * b.between(17, 24); if (Math.abs(x - X(1)) < 8 && z > 0) continue; b.put('scrub', 'leaf', x, 0, z, { size: [b.between(4, 8), b.between(2.4, 4.5), b.between(4, 7)], turn: a, seen: 2, shade: b.between(0.7, 0.95) }); }
    for (const k of ['trunk', 'crown']) b.put(`oak-${k}`, k === 'trunk' ? 'wood' : 'leaf', X(4), 0, 1, { size: [36, 40, 36], seen: 0, shade: 1.1 }); // as tall as the book has it
    b.put('block', MOSSY, X(3) + 2, -0.5, -4, { size: [8, 1, 0.8], turn: 0.6, seen: 2 }); // a fallen sill
    for (const [x, z, k] of [[-60, 34, 52], [-62, -12, 60], [-46, -46, 55], [-12, -50, 62], [22, -46, 50], [54, -40, 60], [62, 2, 54], [56, 40, 62]]) { const t = k * b.between(0.9, 1.1); if (k < 57) { for (const o of ['trunk', 'crown']) b.put(`oak-${o}`, o === 'trunk' ? 'wood' : 'leaf', x * 0.84, 0, z * 0.9, { size: [44, t, 44], turn: k, seen: 0, shade: 0.9 }); continue; } b.put('trunk', 'trunk', x, 0, z, { size: [t * 0.055, t * 0.5, t * 0.055], seen: 0 }).put('crown', 'leaf', x, t * 0.32, z, { size: [Math.min(t * 0.55, 2 * (74.9 - Math.abs(x))), t * 0.7, t * 0.55], seen: 0, shade: b.between(0.75, 1) }); }
  },
};
