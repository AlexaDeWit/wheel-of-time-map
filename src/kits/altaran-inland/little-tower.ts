// The Little Tower in Salidar: an abandoned inn that the rebel sisters mended and ruled from. The other two old inns are
// built as it is: see salidar.ts. Its rooms are in little-tower-rooms.ts.
import { GROUND, THATCH } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';
import { inside } from './little-tower-rooms';

/** Feet: the Little Tower's walls, and the height of each of its three storeys. Its rooms have to agree. */
export const INN = { w: 58, d: 55, z: 34, floor: 12 } as const;
/** Windows along each wall, on each floor, by where they are in the building's own x, or in z from the middle of a side wall. */
export const ROWS = {
  front: [[-21.5, -10.5, 10.5, 21.5], [-21.5, -10.5, 0, 10.5, 21.5], [-21.5, -10.5, 0, 10.5, 21.5]],
  back: [[-21.5, -12.5, -6, 6.8, 12.2, 21.5], [-20.5, -9, 4, 13.5, 22], [-20.5, -9, 4, 13.5, 22]],
  left: [[17, -18], [17, 7, -18], [17, 7, -7, -18]], right: [[-18], [17, 7, -18], [17, 7, -7, -18]],
} as const;
type Side = keyof typeof ROWS;
/** From a place along a wall in the building's own x or z to the wall's own x. */
const along = (k: Side, at: number) => (k === 'front' || k === 'right' ? (k === 'front' ? at : -at) : k === 'back' ? -at : at);

/** River stones along a wall, in pieces as wide as they may be: each has over a thousand triangles. */
const cobbled = (at: Raise, length: number, y: number, h: number) => { const n = Math.ceil(length / 10.3), one = length / n; for (let i = 0; i < n; i++) at.put('cobble', 'stone', (i + 0.5) * one - length / 2, y, 0, { size: [one, h], seen: 0 }); };

/** A stone house with a doorway one can walk through: no stones of the wall may stand behind the door. */
export function stoneWalls(b: Raise, w: number, d: number, floors: number, floor: number, doors: Partial<Record<Side, number>>) {
  const s = b.walls(w, d);
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const wide = k === 'front' || k === 'back' ? w : d, door = doors[k];
    for (let f = 0; f < floors; f++) {
      const cut = f === 0 && door !== undefined;
      for (const [from, to] of cut ? [[-wide / 2, door - 4], [door + 4, wide / 2]] : [[-wide / 2, wide / 2]]) cobbled(s[k].from((from + to) / 2, 0, 0), to - from, f * floor, floor);
      if (cut) s[k].put('cobble-door', 'stone', door, 1.6, 0, { size: [undefined, floor - 1.6], seen: 0 });
    }
    for (const [from, to] of door === undefined ? [[-wide / 2, wide / 2]] : [[-wide / 2, door - 2.9], [door + 2.9, wide / 2]]) s[k].from((from + to) / 2, 0, 0).bays('footing', 'stone', to - from, 0, { size: [undefined, 1.8], shade: 0.9 });
  }
  return s;
}
/** Thatch over walls. While the village is being mended a stretch of it is still bare poles, and the thatchers' things stand below. */
export function thatched(b: Raise, { w, deep, rise, up, bare }: { w: number; deep: number; rise: number; up: number; bare: readonly number[] }) {
  const from = b.parts.length;
  b.roof('thatch', THATCH, { w, deep, rise, up });
  const bays = b.parts.slice(from);
  for (const i of bare) { const p = bays[i]; b.parts.push({ ...p, shape: p.shape.replace(':thatch', ':bare-roof') as typeof p.shape, mat: 'wood', shade: 1.1, when: 'salidar-mending' }); p.when = '!salidar-mending'; }
  b.gables('stone', { w, deep, rise, up });
}
/** A scaffold against a wall, a ladder on it, and reed in bundles. `b` is the wall, and x where. */
export function thatchers(b: Raise, x: number, high: number) {
  const when = 'salidar-mending';
  b.put('scaffold', 'wood', x, 0, 0.5, { size: [16, high, undefined], when }).put('ladder', 'wood', x + 10.4, 0, 0.9, { size: [2, Math.min(22, high * 0.72), 5.4], when });
  b.put('reed-stack', THATCH, x - 3, 0, 13, { turn: 0.2, when }).put('reed-stack', THATCH, x + 8, 0, 15, { turn: -0.35, when });
}
/** A stable of the same stones, under thatch and without doors, its open side to +z. */
export function stable(b: Raise, w: number, d: number, h = 11, { loft = false } = {}) {
  const s = b.walls(w, d), rise = d * 0.7, stalls = Math.max(1, Math.floor(w / 16));
  b.put('body', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0 });
  b.roof('thatch', THATCH, { w, deep: d, rise, up: h }).gables('stone', { w, deep: d, rise, up: h });
  for (const k of ['front', 'back', 'left', 'right'] as const) cobbled(s[k], k === 'front' || k === 'back' ? w : d, 0, h);
  for (let i = 0; i < stalls; i++) { const x = ((i + 0.5) / stalls - 0.5) * w * 0.95; s.front.put('box', 'stone', x, 0, 0.32, { size: [10, 8.8, 0.2], shade: 0.2, seen: 0 }); for (const e of [-1, 1]) s.front.put('box', 'wood', x + e * 5.2, 0, 0.4, { size: [0.8, 9, 0.7], shade: 1.1 }); s.front.put('box', 'wood', x, 8.8, 0.4, { size: [12, 0.9, 0.9], shade: 1.1 }); }
  if (loft) s.right.put('door', 'wood', 0, h + 0.8, 0.25, { size: [4, 6.6, undefined], shade: 0.95 });
  return s;
}

export const littleTower: Building = {
  id: 'little-tower', name: 'The Little Tower', place: 'salidar', ground: [130, 160], inside,
  sign: { what: 'An old board, bleached until nobody can tell what was on it.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
  says: [
    { what: 'Salidar has three old inns, and this is the largest: a cube of stone three storeys high, under new thatch.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }, { book: 'LoC', ch: 'prologue' }] },
    { what: 'Stone posts with iron rings stand before it for the horses.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
    { what: 'The back door opens on the yard. In its middle is the stump of a great tree, and there is a stone stable under thatch without doors.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }] },
    { what: 'The stones are rounded, as in the village’s houses.', basis: 'inferred', src: [{ book: 'TFoH', ch: 26 }], why: 'The houses beside it are built so. The inns are only called stone.' },
    { what: 'All sizes, the windows and the chimneys.', basis: 'guess', why: 'None are told, but for the three storeys.' },
  ],
  build(b) {
    const { w: W, d: D, z, floor: F } = INN, H = 3 * F, rise = 34;
    b.put('yard', GROUND, 0, 0, 0, { size: [120, 0.1, 148], seen: 0 });
    const inn = b.from(0, 0, z), s = stoneWalls(inn, W, D, 3, F, { front: 0, back: 0.8 });
    inn.put('body', 'stone', 0, 0, 0, { size: [W, H, D], seen: 0 });
    thatched(inn, { w: W, deep: D, rise, up: H, bare: [1, 2] });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      ROWS[k].forEach((row, f) => { for (const at of row) s[k].put('window', 'wood', along(k, at), f * F + 4, 0.3, { size: [5, 4.6, undefined], shade: 1.1 }); });
      if (k === 'left' || k === 'right') for (const x of [-5, 5]) s[k].put('window-small', 'wood', x, H + 7, 0.1, { shade: 1.1 });
    }
    s.front.put('door-to-rooms', 'wood', 0, 1, 0.3, { size: [5.4, 8.2, 0.65], shade: 1.25 }).put('steps', 'stone', 0, 0, 0.3, { size: [6.4, 1, 2.8] });
    s.back.put('door-to-rooms', 'wood', 0.8, 1, 0.3, { shade: 1.05 }).put('steps', 'stone', 0.8, 0, 0.3, { size: [undefined, 1, undefined] });
    signs(s.front, 0, 10.6, [], 'wood');
    // Over the hearths: two in the eastern wall of the common room, and two in the wall behind it.
    for (const [x, v] of [[26, 18], [26, 2], [15.5, -6], [-10, -6]]) { const up = H + rise * (1 - Math.abs(v) / (D / 2)) - 3; inn.put('chimney', 'stone', x, up, v, { size: [4.6, Math.min(19, Math.max(10, H + rise + 7 - up)), 4], seen: 0 }); }
    for (const x of [-20, -13, 13, 20]) s.front.put('hitch-post', 'stone', x, 0, 13);
    s.front.put('bench', 'wood', -10.5, 0, 1.8, { size: [6, undefined, undefined] });
    thatchers(s.left, 2, H + 2);

    // The stable across the yard, open to it, and the stump between them.
    stable(b.from(0, 0, -56), 54, 24);
    b.put('stump', 'wood', 0, 0, -18, { shade: 1.25 });
    b.put('trough', 'stone', 34, 0, -38, { size: [8, undefined, undefined] }).put('firewood', 'wood', -14, 0, 4.9, { size: [9, undefined, undefined], turn: Math.PI });
    for (const [x, v, h] of [[-54, -20, 34], [-48, -44, 28], [50, -14, 38], [52, 30, 30]]) b.tree(x, v, h);
  },
};
