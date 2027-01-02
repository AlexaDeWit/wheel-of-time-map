// More of Abila, as Perrin finds it in the winter of the Prophet: one of its watchtowers, a lord's house he burned, and a
// gap where houses were pulled down.
import { Biome } from '../../contracts';
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { BRICK, DARK, SLATE, SLATED } from './mats';
import { at, book, door, face, foundation, house, lamp, rows, SIDES, SIZES, YARD, type Main } from './shell';

const SOOT: Mat = `wood|${Biome.BlastedLands}`, SNOW: Mat = 'whitestone';
const slabs = (b: Raise, x: number, z: number, nx: number, nz: number) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.put('slabs', 'stone', x + (i - (nx - 1) / 2) * 16, 0, z + (j - (nz - 1) / 2) * 16, { size: [16, undefined, 16], seen: 0 }); };

const tower: Building = {
  id: 'abila-watchtower', name: 'A watchtower of Abila', place: 'abila', ground: [90, 100], sign: null,
  says: [
    { what: 'Abila has no wall, though it is a good-sized town, but several tall watchtowers keep an eye on the country.', basis: 'book', src: book('TPoD', 30) },
    { what: 'The law of Amadicia forbids a wall to every town but Amador, so towers have to do. Almizar has six, round its edge.', basis: 'book', src: book('KoD', 12) },
    { what: 'No banner flies from them.', basis: 'book', src: book('WH', 1) },
    { what: 'It is gray stone under a roof of slate.', basis: 'inferred', src: book('TPoD', 30, ['WH', 1]), why: 'A merchant’s house here is gray stone, its marketplaces are stone, and every roof is slate.' },
    { what: 'Square and ninety feet to its gallery, which hangs out on timber, with a hut for the watch at its foot.', basis: 'guess', why: 'The books call the towers tall. To warn a town of four storeys they have to look far over its roofs.' },
  ],
  build(b) {
    const t = b.from(0, 0, -14), W = 27, H = 88, w = t.walls(W, W), box = { w: W, deep: W, h: H };
    foundation(t, 34, 34, 9); const up = t.from(0, 9, 0), u = up.walls(W, W);
    up.put('body', 'stone', 0, 0, 0, { size: [W, H, W], seen: 0 }); face(u, box, 'ashlar', 'stone');
    for (const k of SIDES) { for (const y of [22, 44, 66]) u[k].bays('band', 'stone', W + 0.6, y, { seen: 2 }); for (const y of [30, 52]) u[k].put('arrowslit', 'stone', 0, y, 0.3); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) u[k].put('quoins', 'stone', s * (W / 2 - 1.1), (i * H) / 6, 0.2, { size: [undefined, H / 6, undefined], shade: 1.1, seen: 3 }); u[k].bays('corbels', 'stone', W + 1, H - 5, { seen: 0, size: [undefined, 5, 4.2] }); }
    // The gallery on top, open between its posts.
    const g = up.from(0, H, 0), G = 36, v = g.walls(G, G); g.put('box', 'wood', 0, 0, 0, { size: [G, 1, G], seen: 0 }); g.put('box', 'wood', 0, 1, 0, { size: [11, 11, 11], seen: 0, shade: 0.85 });
    for (const k of SIDES) { v[k].put('box', 'wood', 0, 1, -0.4, { size: [G, 3.4, 0.5], seen: 0, shade: 1.1 }); v[k].put('box', 'wood', 0, 4.4, -0.4, { size: [G + 0.6, 0.5, 1], seen: 3, shade: 1.3 }); for (const x of [-17.5, -6, 6]) v[k].put('box', 'wood', x, 1, -0.5, { size: [1, 11, 1], seen: 0, shade: 1.15 }); v[k].put('box', 'wood', 0, 11.6, -0.5, { size: [G + 1, 1.2, 1.2], seen: 0 }); }
    g.put('spire', SLATE, 0, 12, 0, { size: [43, 27, 43], seen: 0, shade: SLATED });
    w.front.put('wall-stair', 'stone', 0, 0, 3.6, { size: [12, 9, undefined], seen: 0 }); u.front.put('door', 'wood', 0, 0.2, 0.35, { size: [4.7, 7.8, undefined], shade: 1.15 }).put('lintel', 'stone', 0, 8, 0.2, { size: [6, 1.1, undefined] }); lamp(u.front, 4.4, 6);
    const m: Main = { w: 24, deep: 18, h: 9.5, storeys: 1, rise: 10, body: 'stone', skin: 'fieldstone', roof: SLATE, cover: 'slates' }, hut = b.from(28, 0, 26, -Math.PI / 2), s = house(hut, m); door(s.front, 0, 7.2); for (const x of [-8, 8]) s.front.put('window-small', 'wood', x, 4, 0.3); s.back.put('window', 'wood', 0, 3.2, 0.3, { size: [5.6, 4.6, undefined] }); hut.put('chimney', 'stone', 7, 15, 0, { size: [3.6, 9, undefined] });
    slabs(b, -6, 30, 4, 2); b.put('bench', 'wood', -18, 0.2, 16).put('firewood', 'wood', 30, 0, 8, { turn: Math.PI, size: [9, undefined, undefined] });
  },
};

const burnt: Building = {
  id: 'abila-burnt-house', name: 'The burned house by Abila’s bridge', place: 'abila', ground: [190, 210], sign: null,
  says: [
    { what: 'Charred timbers and drifts of snow cover a large square platform of stone. It lies left of the road, just short of the town.', basis: 'book', src: book('TPoD', 30) },
    { what: 'A short wooden bridge crosses the stream that twists along the edge of the town.', basis: 'book', src: book('TPoD', 30) },
    { what: 'It was the local lord’s. He was slow to declare for the Dragon Reborn, and was flogged and fined all he had.', basis: 'book', src: book('TPoD', 30) },
    { what: 'The chimneys still stand.', basis: 'guess', why: 'They are stone, and chimneys outlast a fire elsewhere in the books.' },
    { what: 'Its size, the steps, and the bends of the stream.', basis: 'guess', why: 'Large and square is all that is told.' },
  ],
  build(b) {
    const t = b.from(-26, 0, 6), W = 92, H = 9, base = foundation(t, W, W, H), top = t.from(0, H, 0);
    base.right.put('wall-stair', 'stone', 14, 0, 0.2, { size: [14, H, undefined], seen: 0 }); base.right.put('ramp', 'stone', -18, 0, 0.3, { size: [38, H, undefined], seen: 0 });
    for (const [x, z, a, k] of [[-20, 24, 0.1, 1.2], [20, 26, -0.2, 1], [-28, -8, 1.5, 1.1], [26, -10, 1.7, 1.25], [-6, -28, 0.05, 1.3], [2, 2, 0.7, 0.9], [-4, 12, 2.4, 0.8]]) top.put('charred', SOOT, x, 0.2, z, { turn: a, size: [22 * k, 14.5 * k, 8 * k], seen: 0, shade: b.between(0.85, 1.25) });
    for (const [x, z, a] of [[14, 8, 0.4], [-14, -16, 1.9], [30, 30, 2.6], [-32, 32, 0.9]]) top.put('wreckage', SOOT, x, 0, z, { turn: a, seen: 0, shade: b.between(0.8, 1.2) });
    for (const [x, z, h] of [[-33, 6, 27], [31, 6, 19], [-2, -34, 23]]) top.put('chimney-stack', 'stone', x, h - 20, z, { size: [8, 20, 4.2], seen: 0, shade: 0.55, turn: z < -20 ? 0 : Math.PI / 2 }).put('box', 'stone', x, 0, z, { size: z < -20 ? [10, h - 19, 5] : [5, h - 19, 10], seen: 0, shade: 0.6 });
    for (const [x, z, l, d, a] of [[-24, 36, 26, 9, 0.1], [22, -32, 30, 10, 0.2], [34, 18, 20, 8, 1.4], [-38, -22, 24, 8, 1.6], [2, 18, 18, 8, 0.5]]) top.put('drift', SNOW, x, 0, z, { size: [l, b.between(1.6, 2.9), d], turn: a, seen: 0, shade: 1.02 });
    for (const [x, z, l, d, a] of [[-26, 60, 50, 12, 0], [-80, 0, 48, 12, 1.57], [-10, -48, 44, 12, 3.1], [62, 66, 24, 9, 0.5], [76, -36, 26, 9, 1.4]]) b.put('drift', SNOW, x, 0, z, { size: [l, b.between(2, 3.6), d], turn: a, seen: 0, shade: 1.02 });
    // The road, the stream across it, and the bridge.
    b.put('strip', YARD, 54, 0, 17, { size: [17, 0.14, 166], seen: 0 }).put('strip', YARD, 54, 0, -97, { size: [17, 0.14, 15], seen: 0 });
    for (const [x, z, l, a] of [[-76, -86, 42, 0.25], [-38, -84, 44, -0.28], [2, -84, 46, 0.24], [44, -78, 46, 0.06], [80, -82, 34, -0.35]]) b.put('wild-water', WATER, x, 0, z, { size: [l, 0.16 + (Math.abs(x) % 3) * 0.01, 15], turn: a, seen: 0 });
    const br = b.from(54, 0, -78); for (let i = 0; i < 15; i++) br.put('box', 'wood', 0, 1.3 + 1.2 * Math.cos(((i - 7) / 7) * 1.4), (i - 7) * 1.85, { size: [14, 0.5, 1.75], seen: 0, shade: b.between(0.95, 1.25) });
    for (const s of [-1, 1]) for (const z of [-12, -4, 4, 12]) br.put('box', 'wood', s * 6.7, 0, z, { size: [0.9, 6.2 + 1.2 * Math.cos((z / 13) * 1.4), 0.9], seen: 3, shade: 1.1 }); for (const s of [-1, 1]) for (const y of [4, 5.9]) br.put('box', 'wood', s * 6.7, y + 0.4, 0, { size: [0.5, 0.5, 25], seen: 3, shade: 1.2 });
  },
};

const gap: Building = {
  id: 'abila-pulled-down', name: 'A gap in an Abila street', place: 'abila', ground: [180, 110], sign: null,
  says: [
    { what: 'Here and there heaps of stone and timber fill the space between two buildings, where an inn stood or a merchant’s house. The Prophet has those torn down whose owners displease him.', basis: 'book', src: book('TPoD', 30) },
    { what: 'Many houses here rise four storeys, all under slate, on paved streets.', basis: 'book', src: book('TPoD', 30) },
    { what: 'The beams of the lost house have left their holes in the neighbour’s wall, and its hearths their soot.', basis: 'guess', why: 'That is what one sees where such a house comes down.' },
    SIZES,
  ],
  build(b) {
    const lay = (x: number, m: Main, inner: 'left' | 'right') => { const s = house(b.from(x, 0, 0), m), floor = m.h / m.storeys, n = Math.round(m.w / 11); rows(s, m, 'front', n, (f, i) => !f && i === 1); rows(s, m, 'back', n, (f, i) => !f && i === 1); door(s.front, at(n, 1, m.w)); door(s.back, at(n, 1, m.w), 7.2); rows(s, m, inner === 'left' ? 'right' : 'left', 3);
      const w = s[inner]; for (let f = 1; f < m.storeys; f++) for (let i = 0; i < 9; i++) w.put('box', DARK, (i - 4) * (m.deep / 9.6), f * floor - 1.2, 0.02, { size: [0.9, 1, 0.45], seen: 2, shade: 0.4 }); for (let f = 0; f < m.storeys; f++) { const e = inner === 'left' ? 1 : -1; w.put('box', DARK, e * 5, f * floor + 0.6, 0.05, { size: [4.6, 4.4, 0.45], seen: 2, shade: 0.35 }); w.put('box', 'stone', e * 5, f * floor + 5, 0.05, { size: [6.4, 1, 0.8], seen: 2, shade: 0.75 }); w.put('box', 'stone', e * 5, f * floor + 6, 0.04, { size: [4.2, floor - 5.6, 0.5], seen: 2, shade: 0.5 }); } return s; };
    const L = lay(-59, { w: 52, deep: 40, h: 47, storeys: 4, rise: 21, body: 'stone', skin: 'fieldstone', roof: SLATE, cover: 'slates-broad' }, 'right'), R = lay(58, { w: 50, deep: 38, h: 36, storeys: 3, rise: 20, body: BRICK, skin: 'brick', roof: SLATE, cover: 'slates-broad' }, 'left'); lamp(L.front, 10, 7); lamp(R.front, -2, 7);
    b.put('chimney-stack', 'stone', -79, 58, 0, { size: [undefined, 17, undefined], turn: Math.PI / 2, seen: 0 }).put('chimney-brick', BRICK, 76, 46, 0, { size: [undefined, 17, undefined], seen: 0 });
    // What is left between them.
    b.put('yard', YARD, 0, 0.02, 0, { size: [70, 0.1, 56], seen: 0 }); for (const [x, z, w, h, d] of [[-12, -4, 42, 7, 32], [14, -2, 40, 8, 34], [2, -14, 36, 9, 26]]) b.put('mound', 'stone', x, -0.5, z, { size: [w, h, d], seen: 0, shade: 0.85 });
    for (const [x, z, w, h, d, a] of [[-27, 3, 20, 5, 18, 2], [26, -12, 24, 6, 18, 0.6], [-20, -18, 24, 6, 18, 0], [-16, -4, 30, 9, 26, 0.3], [13, 2, 32, 8, 28, 1.1], [0, -15, 34, 10, 20, 2.2], [1, 13, 28, 5, 17, 0.1], [-22, 14, 16, 3.6, 12, 1.7]]) b.put('rubble', 'stone', x, Math.abs(x) < 17 && z < 8 ? 2.6 : 0, z, { size: [Math.min(25, w * 0.9), Math.min(7.4, h), Math.min(20, d)], turn: a, seen: 0, shade: b.between(0.85, 1.1) });
    for (const [x, z, h, a] of [[-10, -6, 5, 0.4], [12, -4, 5.4, 2], [0, 7, 2, 1.2], [20, 10, 0.6, 2.6], [-20, 6, 1.8, 0.9]]) b.put('wreckage', 'wood', x, h, z, { turn: a, size: [19, 8, 11], seen: 0, shade: b.between(0.8, 1.15) });
    for (const [x, z, w, h, a] of [[-26, 19.6, 11, 9, 0], [0, -20, 11, 13, 0], [14, -20, 10, 8, 0]]) b.put('broken-wall', 'stone', x, 0, z, { size: [w, h, undefined], turn: a, seen: 0 }); b.put('door', 'wood', 8, 0.6, 19, { turn: 0.4, size: [4.6, 6.6, undefined], seen: 2, shade: 0.9 });
    slabs(b, 0, 38, 11, 2);
    b.put('strip', YARD, 0, 0, -36, { size: [170, 0.1, 30], seen: 0 });
  },
};
export const works = [tower, burnt, gap];
