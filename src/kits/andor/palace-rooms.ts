// The rooms of the Royal Palace of Andor that the books lead us into: the Grand Hall with its thrones, the rooms where Elayne lives
// and receives people, the library, and the dungeon. x is west and z north, as in palace.ts; here z is 99 less than there, and y 20 more.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { stateOf, SUBJECTS } from '../../story/changes';
import { bookWall, casks, fire, foot, GILT, head, hung, lamp, LINEN, Q, ringLamp, runner, shut, stairwell, stand, tapestry, TO } from '../furniture/setting';
import { carve, hang } from '../heraldry/banner';
import { palacePeople, palaceSays } from './palace-people';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { book } from './inns';
import { GOLD, REDSTONE, SNOW, WHITE } from './palace-build';

/** The Hall: half its breadth, its two ends, its floor, where the vault springs, and its bays. */
export const HALL = { x: 53, z: [-286, -51.6] as Span, y: 27, wall: 86, mid: -169, bay: 240 / 9, bays: 9 } as const;
/** The door that opens, one half of the great one in front: its middle, its size and its sill. */
export const GATE = { x: 3.2, z: 51, w: 6, h: 9.2, y: 27.1 } as const;
const RED_GLASS: Mat = `glow|${Biome.Rock}`, WHITE_GLASS: Mat = `glow|${Biome.Snow}`, SUN_GLASS: Mat = `glow|${Biome.Beach}`, BLUE_GLASS: Mat = `glow|${Biome.Ocean}`, VIOLET_GLASS: Mat = `glow|${Biome.City}`;
const marble: Finish = { mat: WHITE, shade: 0.98, size: 4 }, checks: Finish = { mat: WHITE, lay: 'tiles', mats: [REDSTONE, WHITE], size: 4, shade: 1 }, tiles: Finish = { mat: WHITE, lay: 'tiles', size: 1.6, shade: 0.92 };
const panels: Finish = { mat: 'wood', lay: 'boards', size: 1.8, shade: 0.72 }, plaster: Finish = { mat: 'whitestone', shade: 0.94 }, rough: Finish = { mat: 'stone', lay: 'blocks', shade: 0.66, size: 1.7 }, slabs: Finish = { mat: 'stone', lay: 'slabs', shade: 0.7 };
/** Storeys of this part of the palace, from the cellars up. */
const LOW: Span = [14, 25.5], GROUND: Span = [27, 37], FIRST: Span = [38.5, 54], BACK = -26.4;

/** Three lights under round arches, as every upper bay shows them. `k` is how much the bay is stretched. */
function lights(r: Rooms, x: number, z: number, turn: number, k = 1) { for (const u of [-1, 0, 1]) r.window({ at: [x + u * 4.9 * k, z], turn, w: 3.66 * k, h: u ? 8.4 : 9.4, arch: 1.8, y: 40.85, out: 1.5, mat: WHITE, trim: 'wood', panes: [2, 4] }); }
/** A cornice of carved birds along a wall that is `long`. */
const birds = (r: Rooms, id: string, x: number, z: number, turn: number, long: number, high: number) => { const o = r.on(id).from(x, 0, z, turn), n = Math.round(long / 8); for (let i = 0; i < n; i++) o.put('bird-cornice', 'wood', ((i + 0.5) / n - 0.5) * long, high - 1.7, 0, { size: [long / n], shade: 0.95 }); };
/** A tall hearth of fine stone, with a fire. */
const hearth = (r: Rooms, id: string, x: number, z: number, turn: number, floor: number, mat: Mat, [w, h]: readonly [number, number], strength: number) => { const b = r.on(id); fire(r, b, 'small-hearth', x, z, turn, floor, strength, [w, h, 2.9], mat, 1.05); carve(b.from(x, 0, z, turn), 'andor', mat, 0, h * 0.62, 1.7, h * 0.2, { shade: 0.9 }); };

function state(r: Rooms) {
  r.room({ id: 'entry', name: 'Inside the front doors', part: 'state', spot: [6, 40, Math.PI], x: [-34, 34], z: [-15, 48], y: [27, 54], floor: checks, walls: marble, ceiling: marble });
  r.room({ id: 'ante', name: 'Before the doors of the Grand Hall', part: 'state', x: [-34, 34], z: [-46.4, -15.6], y: [27, 54], floor: checks, walls: marble, ceiling: marble });
  r.door({ at: [GATE.x, GATE.z - 1.4], turn: 0, w: GATE.w, h: GATE.h, y: GATE.y, out: 1.8, mat: WHITE, trim: 'wood', leaf: { part: 'gilded-door', mat: GOLD, out: 1.2, size: [GATE.w, GATE.h] } });
  r.door({ at: [0, -15.3], turn: 0, w: 34, h: 23, arch: 9, y: 27, mat: WHITE });
  const b = r.on('entry'), a = r.on('ante');
  for (const e of [-1, 1]) {
    for (const z of [-4, 15, 34]) b.put('clustered-column', WHITE, e * 22, 0, z, { size: [4.4, 27, 4.4] });
    for (const z of [5.5, 24.5]) { const side = b.from(e * 34, 0, z, e > 0 ? TO.east : TO.west); hang(side, 'andor', 0, 6, 0.1, 15, 0); }
    for (const z of [-9, 15, 43]) stand(r, b, e * 32.6, z, e > 0 ? TO.east : TO.west, 27, 3);
    tapestry(a, e * 26, -15.6, TO.front, 'sail|green', LINEN, 11, 15, 4); stand(r, a, e * 12, -45, TO.back, 27, 3); stand(r, a, e * 32.6, -42, e > 0 ? TO.east : TO.west, 27, 2.5); a.put('long-bench', 'wood', e * 23, 0, -44.6, { size: [9], shade: 0.8 }); hang(a.from(e * 23, 0, -46.4, TO.back), 'andor', 0, 7, 0.1, 15, 0);
  }
  ringLamp(r, b, 0, 15, 28, 27, 27, 14); ringLamp(r, b, 0, 15, 3, 27, 27, 14); ringLamp(r, a, 0, 15, -31, 27, 27, 14);
}

function grandHall(r: Rooms, now: number) {
  const { x: X, z: [z0, z1], y: F, wall, mid, bay, bays } = HALL, tall = wall - F;
  r.room({ id: 'hall', name: 'The Grand Hall', part: 'hall', spot: [0, -66, Math.PI], x: [-X, X], z: [z0, z1], y: [F, wall], floor: { ...checks, size: 5.85 }, walls: { ...marble, size: 6 }, ceiling: { ...marble, shade: 0.95, size: 6 }, vault: { rise: 26, along: 'z' } });
  r.door({ at: [0, -49], turn: 0, w: 13.4, h: 16.6, arch: 6, y: F, mat: WHITE });
  const b = r.on('hall');
  for (let i = 0; i < bays; i++) {
    const z = mid + (i - (bays - 1) / 2) * bay;
    for (const e of [-1, 1]) {
      r.window({ at: [e * 55.2, z], turn: -e * Q, w: 8, h: 36, arch: 4, y: 36.1, out: 1.7, mat: WHITE, trim: DARK, panes: [4, 10] });
      if (i < bays - 1) hang(b.from(e * X, 0, z + bay / 2, e > 0 ? TO.east : TO.west), 'andor', 0, 14, 0.15, 24, 0);
      stand(r, b, e * 27, z, TO.back, F, 6.5);
    }
    // In the ceiling the Lion takes turns with queens and with battles that Andor won.
    const what = i % 2 === 0 ? ([[RED_GLASS, 'field', 0.5], [WHITE_GLASS, 'lion', 0.8]] as const) : i % 4 === 1 ? ([[BLUE_GLASS, 'field', 0.5], [RED_GLASS, 'queen', 0.6], [SUN_GLASS, 'gold', 0.75], [WHITE_GLASS, 'pale', 0.7]] as const) : ([[SUN_GLASS, 'field', 0.6], [VIOLET_GLASS, 'horses', 0.45], [RED_GLASS, 'lances', 0.6]] as const);
    b.put('glass-frame', DARK, 0, tall + 23.4, z, { size: [22, undefined, 22], shade: 0.9 }); for (const [mat, part, shade] of what) b.put(`glass-${part}`, mat, 0, tall + 23.4, z, { size: [22, undefined, 22], shade });
    r.light(0, F + 62, z, 13);
  }
  for (const e of [-1, 1]) {
    for (let i = 0; i <= bays; i++) { const z = mid + (i - bays / 2) * bay * 0.97; b.put('hall-column', WHITE, e * 32, 0, z).put('box', WHITE, e * 32, 65, z, { size: [3, 15, 3] }); }
    b.put('box', WHITE, e * 32, 60, mid, { size: [5, 5, z1 - z0 - 0.4], shade: 1.03 });
  }
  // The great arched doors stand open against the wall, with the Lion on each leaf. Behind the dais two small ones lead to the robing rooms.
  for (const e of [-1, 1]) { const leaf = b.from(e * 10.9, 0, z1, TO.front); leaf.put('box', 'wood', 0, 0, 0.25, { size: [6.6, 15.8, 0.4], shade: 0.8 }); carve(leaf, 'andor', 'wood', 0, 6.4, 0.5, 5.4, { shade: 1.15 }); shut(b, e * 42, z0, TO.back); }
  const far = b.from(0, 0, z0, TO.back); for (const x of [-24, 24]) { far.put('box', WHITE, x, 12, 0.3, { size: [15, 17, 0.6], shade: 1.06 }); carve(far, 'andor', WHITE, x, 14, 0.5, 12.4, { shade: 0.8 }); } hang(far, 'andor', 0, 12, 0.1, 32, 0);
  // The dais, four steps of white marble under a red carpet.
  const t = b.from(0, 0, -265, 0), red: Mat = `roof|${Biome.Rock}`; for (let i = 0; i < 4; i++) t.put('box', WHITE, 0, i * 0.75, 0, { size: [34 - i * 3.4, 0.75, 26 - i * 3.4], shade: 1.02 + 0.03 * (i % 2) }).put('box', red, 0, i * 0.75, 0, { size: [8, 0.8, 26.2 - i * 3.4], shade: 1.6 });
  t.put('rug', red, 0, 0, 21, { size: [8, undefined, 16], shade: 1.6 });
  const dragon = stateOf('lion-throne', now) === 'trophy', lion = t.from(0, dragon ? 10 : 3.02, dragon ? -8.6 : -2, 0);
  if (dragon) { t.put('box', WHITE, 0, 0, -8.6, { size: [8.4, 9.2, 7], shade: 0.78 }).put('box', WHITE, 0, 9.2, -8.6, { size: [9.2, 0.8, 7.8], shade: 1 }).put('box', WHITE, 0, 0, -8.6, { size: [9.2, 4.2, 7.8], shade: 0.9 }); t.from(0, 3.02, 0.4, 0).put('dragon-throne', GILT, 0, 0, 0).put('dragon-enamel', `roof|${Biome.Rock}`, 0, 0, 0, { shade: 1.5 }).put('dragon-eyes', `glow|${Biome.Beach}`, 0, 0, 0); }
  lion.put('lion-throne', GOLD, 0, 0, 0).put('throne-rubies', `glow|${Biome.Rock}`, 0, 5.95, -1.65, { shade: 0.5 }); carve(lion, 'andor', SNOW, 0, 6.35, -1.5, 3.3, { shade: 1.3 });
  for (const e of [-1, 1]) stand(r, b, e * 12.5, -249, TO.back, F, 6); r.light(0, F + 16, -250, 6);
}

function queens(r: Rooms) {
  const stairs = { id: 'stairs', name: 'The stairs', x: [-61, -34.8] as Span, z: [-13, 0] as Span, up: '-x', side: 'back', storeys: [LOW, GROUND, FIRST], floor: { ...marble, shade: 0.9 }, walls: marble, ceiling: marble, mat: WHITE, part: 'stairs' } as const;
  stairwell(r, stairs); r.door({ at: [-34.4, -4], turn: -Q, w: 4.6, h: 8, y: 27, mat: WHITE, trim: 'wood' });
  for (const [i, s] of [LOW, GROUND, FIRST].entries()) hung(r, r.on(`stairs-${i}`), -48, -3.5, s[0], s[1] - s[0], 2.2, 2);
  const [y, top] = FIRST, high = top - y;
  r.room({ id: 'way', name: 'The hallway upstairs', part: 'way', x: [-190, -35], z: [0.6, 7], y: FIRST, floor: { ...checks, size: 2.2 }, walls: marble, ceiling: marble }); r.door({ at: [head(stairs), 0.3], turn: 0, w: 4, h: 8, y, mat: WHITE, trim: 'wood' });
  const w = r.on('way'); for (let i = 0; i < 6; i++) stand(r, w, -46 - i * 26, 1.6, TO.back, y, 2.2); for (const [x, t] of [[-72, 'sail|green'], [-98, 'sail|navy'], [-150, 'sail|blue'], [-178, 'sail|green']] as const) tapestry(w, x, x < -115 ? 7 : 0.6, x < -115 ? TO.front : TO.back, t, LINEN, 8, 9.5, 3); for (const x of [-132, -165]) shut(w, x, 7, TO.front); runner(w, -188, -37, 2.6, 5, `roof|${Biome.Rock}`, 'sail|navy');

  // Where Elayne receives the heads of Houses.
  r.room({ id: 'great', name: 'The great sitting room', part: 'great', spot: [-88, 10, 0], x: [-111, -65], z: [7.6, 28.4], y: FIRST, floor: tiles, walls: panels, ceiling: plaster }); r.door({ at: [-88, 7.3], turn: 0, w: 7, h: 9.6, y, mat: 'wood', trim: 'wood' });
  for (const x of [-100, -76]) lights(r, x, 30.2, 0);
  const g = r.on('great'); hearth(r, 'great', -111, 18, TO.west, y, `stone|${Biome.Snow}`, [10.5, 14.4], 5); for (const [x, z, a, b, c] of [[-94, 18, 24, 15, 'sail|red'], [-76, 18, 17, 13, 'sail|blue'], [-101, 18, 11, 9, 'sail|navy']] as const) g.put('rug', c, x, 0.02, z, { size: [a, undefined, b], shade: 0.7 });
  for (let i = 0; i < 9; i++) { const a = ((i - 4) / 4) * 1.95; g.put('heavy-chair', 'wood', -96 + 7.6 * Math.cos(a), 0, 18 + 7.6 * Math.sin(a), { turn: a + Q, shade: 0.95 }); } // a horseshoe, open to the fire
  for (const [x, z, t] of [[-108.8, 9, TO.back], [-108.8, 27, TO.front], [-67, 9, TO.back], [-67, 27, TO.front]] as const) stand(r, g, x, z, t, y, 3); g.from(-65, 0, 18, TO.east).put('dresser', 'wood', 0, 0, 0, { size: [6.4], shade: 0.8 }).put('pitcher-and-basin', 'metal', 0, 3.1, 1); ringLamp(r, g, -84, 8.4, 18, high, y, 6);

  // Her own rooms, whose doors have a lion carved on them.
  const wall: Finish = panels, rose: Finish = { ...tiles, mat: REDSTONE, shade: 1.25 }, room = (id: string, name: string, x: Span, spot?: readonly [number, number, number]) => r.room({ id, name, part: 'rooms', x, z: [BACK, 0], y: FIRST, floor: id === 'bed' ? rose : tiles, walls: wall, ceiling: plaster, ...(spot && { spot }) });
  room('sitting', 'The sitting room with two hearths', [-139.4, -89.1], [-114, -2, Math.PI]); room('small', 'The smaller sitting room', [-88.5, -65]); room('bed', 'The bedchamber', [-164.4, -140], [-143, -3, 2.2]); room('dressing', 'The dressing room', [-190, -165]);
  r.door({ at: [-114.3, 0.3], turn: 0, w: 6, h: 9, y, mat: 'wood', trim: 'wood' }); for (const x of [-139.7, -164.7, -88.8]) r.door({ at: [x, x === -88.8 ? -20 : -21], turn: Q, w: 3.8, h: 7.8, y, mat: 'wood', trim: 'wood' });
  for (let i = 0; i < 5; i++) lights(r, -76.57 - i * 25.143, -28.3, Math.PI, 1.0476);
  for (const s of [-1, 1]) { const o = w.from(-114.3 + s * 5, 0, 0.6, TO.back); o.put('box', 'wood', 0, 0, 0.08, { size: [3.6, 9, 0.16], shade: 0.8 }); carve(o, 'andor', 'wood', 0, 3.4, 0.2, 3.2, { shade: 1.15 }); }
  const s = r.on('sitting'); hearth(r, 'sitting', -139.4, -11, TO.west, y, WHITE, [8.6, 14], 4); hearth(r, 'sitting', -89.1, -11, TO.east, y, WHITE, [8.6, 14], 4);
  for (const [x, z, a, b, c] of [[-114, -13, 21, 15, 'sail|red'], [-130, -12, 12, 15, 'sail|navy'], [-98, -12, 12, 15, 'sail|blue']] as const) s.put('rug', c, x, 0.02, z, { size: [a, undefined, b], shade: 0.7 });
  s.put('carved-table', 'wood', -114, 0, -13, { size: [10.5, undefined, 4.6], shade: 0.95 }); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.put('chair', 'wood', -117.4 + i * 3.4, 0, -13 + e * 3.4, { turn: e > 0 ? Math.PI : 0, shade: 0.95 });
  s.put('books', `leaf|${Biome.Steppe}`, -118, 2.55, -12.6, { size: [1.6, 0.9, 1.1], shade: 0.8 }).put('open-book', LINEN, -115.6, 2.55, -14.2).put('inkstand', 'metal', -114, 2.55, -12.4).put('teapot', 'metal', -111.4, 2.55, -13).put('bowl', WHITE, -110.4, 2.55, -14, { size: [0.6, 0.4, 0.6] });
  for (const [x, z, t] of [[-137.6, -2, TO.west], [-91, -2, TO.east], [-128, -1, TO.front], [-100.5, -1, TO.front], [-137.6, -25, TO.back], [-91, -25, TO.back]] as const) stand(r, s, x, z, t, y, 2.6); for (const e of [0, 1]) birds(r, 'sitting', -114.25, e ? 0 : BACK, e ? TO.front : TO.back, 50.3, high);
  for (const x of [-123, -105]) s.from(x, 0, 0, TO.front).put('dresser', 'wood', 0, 0, 0, { size: [6], shade: 0.8 }).put('pitcher-and-basin', 'metal', 0, 3.1, 1);
  const o = r.on('small'); hearth(r, 'small', -76.7, 0, TO.front, y, WHITE, [10.5, 13], 3.4); o.put('rug', 'sail|green', -76.7, 0.02, -9, { size: [18, undefined, 13], shade: 0.7 }); for (let i = -3; i <= 3; i++) { const a = i * 0.46; o.put('chair', 'wood', -76.7 + 7.4 * Math.sin(a), 0, -4.6 - 7.4 * Math.cos(a), { turn: a, shade: 1.05 }); } for (const e of [-1, 1]) stand(r, o, -76.7 + e * 10, -1.2, TO.front, y, 2.2); // low chairs in a half ring before the fire
  o.put('carved-table', 'wood', -72, 0, -22.4, { size: [6.4, undefined, 3.2], shade: 0.95 }).put('inkstand', 'metal', -73.4, 2.55, -22.2).put('open-book', LINEN, -71.4, 2.55, -22.4).put('chair', 'wood', -72, 0, -24.8, { shade: 1.05 }); for (const z of [-7, -15]) o.from(-65, 0, z, TO.east).put('dresser', 'wood', 0, 0, 0, { size: [5.4], shade: 0.8 });
  const c = r.on('bed'), pillow = c.from(-140, 0, -9, TO.east); pillow.put('four-poster', 'wood', 0, 0, 3.8, { shade: 0.95 }).put('bedding', LINEN, 0, 1.1, 3.85).put('comforter', 'sail|blue', 0, 0.95, 4.85); hearth(r, 'bed', -164.4, -9, TO.west, y, WHITE, [7.6, 12], 3); for (const z of [-4.8, -13.2]) c.put('rug', LINEN, -157, 0.02, z, { size: [8.4, undefined, 5.4], shade: 1 }).put('slipper-bath', `metal|${Biome.Rock}`, -157, 0.08, z, { turn: 0.12 * (z + 9), shade: 1.5 }); for (const z of [-2.6, -15.6]) { c.put('common:round-table', 'wood', -141.8, 0, z, { size: [2.4, 2.5, 2.4], shade: 0.9 }); lamp(r, c, -141.8, 2.5, z, y, 1.4); } c.put('chest', 'wood', -149.2, 0, -9, { turn: TO.east, shade: 0.9 }).put('rug', 'sail|navy', -149, 0.02, -20, { size: [14, undefined, 8], shade: 0.7 }); stand(r, c, -162.6, -1.4, TO.front, y, 2);
  const d = r.on('dressing'); hearth(r, 'dressing', -190, -11, TO.west, y, WHITE, [7, 11.6], 3); d.put('chair', 'wood', -183.4, 0, -11, { turn: Q, shade: 1 }).put('rug', 'sail|blue', -174, 0.02, -11, { size: [9, undefined, 12], shade: 0.7 }); for (const x of [-184, -177.5]) d.from(x, 0, 0, TO.front).put('dresser', 'wood', 0, 0, 0, { size: [5.6], shade: 0.85 }); d.from(-165, 0, -9, TO.east).put('washstand', 'wood', 0, 0, 1.3, { shade: 0.9 }).put('pitcher-and-basin', WHITE, 0, 2.56, 1.3).put('picture-frame', GILT, 0, 3.9, 0, { size: [3, 3.6] }).put('box', `glow|${Biome.Ice}`, 0, 4.2, 0.05, { size: [2.4, 3, 0.06], shade: 0.5 }); for (const z of [-4.6, -13.4]) stand(r, d, -166.4, z, TO.east, y, 2);
}

function library(r: Rooms) {
  const [y, top] = GROUND; r.room({ id: 'library', name: 'The library', part: 'library', spot: [47, -3, Math.PI], x: [34.8, 61], z: [-45, -0.6], y: GROUND, floor: { mat: 'wood', lay: 'boards', shade: 0.95 }, walls: panels, ceiling: plaster });
  r.door({ at: [34.4, -23], turn: -Q, w: 5, h: 8, y, mat: 'wood', trim: 'wood' }); r.window({ at: [62.8, -36.5], turn: -Q, w: 8.8, h: 6.8, arch: 4.4, y: 27.1, out: 1.9, mat: WHITE, trim: 'wood', panes: [4, 3] });
  const b = r.on('library'); bookWall(b, 61, -16, TO.east, 6); bookWall(b, 34.8, -10.5, TO.west, 3); bookWall(b, 34.8, -35.5, TO.west, 3); bookWall(b, 47.9, -0.6, TO.front, 4); bookWall(b, 47.9, -45, TO.back, 4);
  for (const z of [-12, -24]) { bookWall(b, 48, z - 0.7, TO.front, 2); bookWall(b, 48, z - 0.7, TO.back, 2); }
  b.put('carved-table', 'wood', 51, 0, -36.5, { turn: Q, shade: 0.95 }).put('open-book', LINEN, 51, 2.55, -35).put('book-stand', 'wood', 41, 0, -31, { shade: 0.9 }); lamp(r, b, 51, 2.55, -38.6, y, 1.6); for (const e of [-1, 1]) b.put('high-chair', 'wood', 51 + e * 3.4, 0, -36.5, { turn: e * Q, shade: 0.95 });
  for (const z of [-6, -18, -30, -40]) hung(r, b, 42, z, y, top - y, 2.2, 2.2);
}

function below(r: Rooms) {
  const [y] = LOW; r.room({ id: 'stores', name: 'A cellar for stores', part: 'below', x: [-61, -10], z: [0.6, 26], y: LOW, floor: slabs, walls: rough, ceiling: { ...rough, shade: 0.8 } }); r.door({ at: [foot({ x: [-61, -34.8], up: '-x' }), 0.3], turn: 0, w: 4, h: 7.4, y, mat: 'stone' });
  const b = r.on('stores'); casks(b, -30, 26, TO.front, 6); casks(b, -61, 13, TO.west, 5); for (const [x, z] of [[-54, 23.4], [-50.6, 23.8], [-53, 20.6], [-20, 3], [-16.8, 2.8], [-18.4, 6]] as const) b.put('barrel', 'wood', x, 0, z, { shade: 0.9 + 0.1 * (Math.round(x) % 3) }); for (const [x, z, h] of [[-26, 3, 3], [-25.6, 7, 2.4], [-46, 24, 2.8]] as const) b.put('box', 'wood', x, 0, z, { size: [3.4, h, 3], shade: 0.9, turn: 0.1 }); for (const x of [-48, -24]) hung(r, b, x, 13, y, 11.5, 3, 2);
  r.room({ id: 'cells', name: 'The dark hallway under the palace', part: 'below', x: [-9.4, 30], z: [8.6, 17], y: [14, 23], floor: slabs, walls: rough, ceiling: { ...rough, shade: 0.7 } }); r.door({ at: [-9.7, 12.8], turn: Q, w: 3.8, h: 7.2, y, mat: 'stone' });
  r.room({ id: 'cell', name: 'A cell', part: 'below', x: [-3, 7], z: [17.6, 27], y: [14, 22.5], floor: slabs, walls: rough, ceiling: { ...rough, shade: 0.7 } }); r.door({ at: [2, 17.3], turn: 0, w: 3.6, h: 7, y, mat: 'stone' });
  const h = r.on('cells'); stand(r, h, 28.6, 12.8, TO.east, y, 2.2); for (const [x, z, t] of [[20, 17, TO.front], [2, 8.6, TO.back], [20, 8.6, TO.back]] as const) h.from(x, 0, z, t).put('cell-door', 'wood', 0, 0, 0, { shade: 0.7 }); h.put('common:stool', 'wood', 25.6, 0, 15.4, { shade: 0.8 });
  const c = r.on('cell'); c.put('box', 'wood', 5.2, 0, 23.5, { size: [3, 1.2, 6], shade: 0.7 }).put('bedding', LINEN, 5.2, 0.6, 23.5, { size: [2.9, 0.9, 5.8], shade: 0.6 }); r.light(2, y + 6, 20, 0.35);
}

export const palaceRooms: Inside = {
  turns: SUBJECTS['lion-throne'].turns.map((t) => t.from),
  says: [
    { what: 'A mast would fit under the white columns of the Grand Hall, for they are sixty feet high. Much of the ceiling is coloured glass, and whoever looks up finds the White Lion there over and over, among the first queens of Andor and the wars they won. Underfoot it is all red and white.', basis: 'book', src: book('TFoH', 56, ['LoC', 7], ['WH', 10], ['TPoD', 28]) },
    { what: 'Rand has set a throne of gilded Dragons on the dais, red and gold with sunstones for eyes. The Lion Throne looks down on it from a pedestal behind.', basis: 'book', src: book('LoC', 'prologue', ['LoC', 7], ['LoC', 16]) },
    { what: 'Elayne comes home to find the Lion Throne in its old place. The Dragons are gone.', basis: 'book', src: book('TPoD', 28) },
    { what: 'Elayne’s rooms have a lion carved on their doors. In the larger of her two sitting rooms carved birds run round the top of dark panels, and a fire burns at either end. Carpets lie over carpets there, on a floor of white tile.', basis: 'book', src: book('WH', 9, ['CoT', 12], ['KoD', 15]) },
    { what: 'Her smaller sitting room has a wide white hearth with low chairs before it.', basis: 'book', src: book('CoT', 12) },
    { what: 'She and Aviendha take their baths in the bedchamber, in two copper tubs on a floor of rose tiles. Water comes up from the kitchens in pails with lids on. Next door is a dressing room with a fire of its own.', basis: 'book', src: book('CoT', 12) },
    { what: 'Heads of Houses sit in a large room with dark panels, where the chairs make a horseshoe before a hearth of white marble with red veins. To be asked in here counts for more than a place before the throne, since a guest comes so much closer.', basis: 'book', src: book('CoT', 13) },
    { what: 'The library is not small. An Aes Sedai who spends hours there keeps finding worn old books that she says are known nowhere else.', basis: 'book', src: book('WH', 7) },
    { what: 'One stand-lamp lights a hallway with four cells under the palace. Their doors are thick and have a small barred window.', basis: 'book', src: book('ToM', 23) },
    ...palaceSays,
    { what: 'That the cells are there at any date. Elayne once thinks of her cellars as good for storage and nothing more, yet later there are prisoners in them.', basis: 'inferred', why: 'Thick old doors with bars are not made in a winter.', src: book('WH', 8, ['ToM', 23]) },
    { what: 'How one walks from any of these to the next, the entrance hall, the stairs, and the storeroom beside the cells. Most hangings and much of the furniture are ours as well, above all in the library and the dressing room.', basis: 'guess', why: 'The books name these rooms one at a time. None of them gives us a plan, and few get more than a line about what stands in them.' },
  ],
  build(r, now) { state(r); grandHall(r, now); queens(r); library(r); below(r); palacePeople(r); },
};
