// The rooms of the Wandering Woman. Mat Cauthon lives here for weeks, and later comes back by way of the kitchen, so the books show it
// from the cellar up. The common room lies along the square with the kitchen behind it, and a stair leads up from each.
import { Biome } from '../../contracts';
import { type Mat } from '../../layers/settlements/kits';
import { at } from '../../story/when';
import { beams, bedroom, casks, fire, hung, IRON, lamp, LINEN, longTable, PEWTER, Q, runner, shut, smallTable, TO, worktable } from '../furniture/setting';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { BLUE, BRICK, PLASTER, TEAL } from './stuffs';

const book = (b: string, ...ch: number[]) => ch.map((c) => ({ book: b, ch: c }));
const MAT = at('LoC', 47), DANCE = at('ACoS', 21), AFTER = at('ACoS', 22), MOVED = at('ACoS', 28);

const plaster: Finish = { mat: PLASTER, shade: 0.97 }, boards: Finish = { mat: 'wood', lay: 'boards', shade: 1.12, size: 1.3 }, slabs: Finish = { mat: 'stone', lay: 'slabs', shade: 0.9, size: 2.4 };
const panels: Finish = { mat: 'wood', lay: 'boards', across: true, shade: 0.62, size: 1.9 };
/** Floor and ceiling of the cellar, the ground floor and the one above it. */
const DEEP: Span = [-10.6, -0.3], LOW: Span = [0.9, 14], UP: Span = [15.5, 25.3];
const BACK = -5, FRONT = 45, CLAY: Mat = `wood|${Biome.Desert}`, PALE: Mat = 'whitestone', PINE: Mat = `leaf|${Biome.Forest}`;
const clay: Finish = { mat: BRICK, lay: 'tiles', shade: 1.02, size: 2.2 };

const way = (r: Rooms, x: number, z: number, turn: number, y: number, w = 3.8, h = 7.4) => r.door({ at: [x, z], turn, w, h, y, mat: PALE, trim: 'wood' });
/** A stone stair with nothing beside it to hold on to, between the ground floor and the one above. */
const open = (r: Rooms, x: Span, z: Span, up: '+x' | '-x', hole: Span) => { r.climb({ x, z, y: [LOW[0], UP[0]], up, mat: PALE, shade: 1.02, thick: 1.4 }); r.well({ x: hole, z, y: [LOW[1], UP[0]], mat: PALE }); };

function common(r: Rooms, now: number) {
  const b = r.on('common'), y = LOW[0], tall = LOW[1] - y, dance = now >= DANCE && now < AFTER;
  for (const x of [-38, -26.5, -15, 15, 26.5, 38]) { shutters(r, x, 46, 0); if (dance) b.from(x, 0, FRONT, TO.front).put('pine-branch', PINE, 0, 11.2, 0, { shade: 0.9 }); }
  for (const z of [23, 35]) for (const s of [-1, 1]) { shutters(r, s * 46, z, s > 0 ? -Q : Q); if (dance) b.from(s * 45, 0, z, s > 0 ? TO.east : TO.west).put('pine-branch', PINE, 0, 11.2, 0, { shade: 0.9 }); }
  beams(b, [-40, -30, -20, -10, 0, 10, 20], [13.3, FRONT], tall, 1.15); beams(b, [30, 40], [20, FRONT], tall, 1.15);
  // A painted band runs round the room over the windows, and another at the height of a chair's back, between them.
  for (const [mat, y0, h] of [[BLUE, 12.75, 0.45], [TEAL, 12.55, 0.14]] as const) { for (const z of [13.33, FRONT - 0.03]) b.put('box', mat, 0, y0, z, { size: [90, h, 0.05], shade: 1.2 }); for (const x of [-44.97, 44.97]) b.put('box', mat, x, y0, 29.15, { size: [0.05, h, 31.6], shade: 1.2 }); }
  for (const [x0, x1] of [[-45, -13.5], [-8.5, 20]]) b.put('box', BLUE, (x0 + x1) / 2, 0, 13.33, { size: [x1 - x0, 3.1, 0.05], shade: 1.15 }).put('box', 'wood', (x0 + x1) / 2, 3.1, 13.36, { size: [x1 - x0, 0.25, 0.12], shade: 1.1 });
  const back = b.from(-30, 0, 13.3, TO.back); back.put('dresser', 'wood', 0, 0, 0, { size: [6.6], shade: 1.1 }); for (let j = 0; j < 5; j++) back.put('common:mug', PEWTER, -2.4 + j * 1.2, 4.5, 0.5).put('plate', j % 2 ? 'sail|blue' : PALE, -2.4 + j * 1.2, 5.9, 0.5);
  casks(b, 4, 13.3, TO.back, 2); b.from(-5, 0, 13.3, TO.back).put('common:pegs', 'wood', 0, 5.6, 0).put('hung-cloth', `leaf|${Biome.Forest}`, 0.8, 1.9, 0.15, { shade: 0.9 });
  for (const x of [-30, 0, 24]) hung(r, b, x, 31, y, tall, 3.4, 2.4);
  // Where the musicians sit: two with flutes, and one with a drum.
  const m = b.from(-39.5, 0, 40.5, Math.PI - 0.7);
  for (const [x, z] of [[-2.4, 0.3], [0, -0.5], [2.4, 0.3]]) m.put('stool', 'wood', x, 0, z, { shade: 1.1 });
  m.put('knee-drum', BRICK, 0, 0, 1.3, { shade: 1.05 });
  const t = Math.PI - 0.7, near = (u: number, v: number): [number, number] => [-39.5 + u * Math.cos(t) - v * Math.sin(t), 40.5 + u * Math.sin(t) + v * Math.cos(t)];
  r.who('common', 'ebou-dar/patron', 'sit', ...near(0, -0.5), t, { seat: 1.7 }); for (const u of [-2.6, 2.6]) r.who('common', 'ebou-dar/flutist', 'pipe', ...near(u, 2.5), t - u * 0.1);
  /** Somebody in the chair or on the stool that smallTable() puts there. */
  const at = (x: number, z: number, seed: number, i: number, hours?: 'day' | 'night') => { const a = 0.5 + seed + i * Q; r.who('common', 'ebou-dar/patron', 'lean', x + 2.7 * Math.cos(a), z + 2.7 * Math.sin(a), a + Q, { seat: 1.6, ...(hours && { hours }) }); };
  // On the night of the dance most tables are out of the way. On others men toss dice at four of them, and play cards at one.
  const along = [[-40, 19], [-20.5, 18.5], [8, 41], [41, 29.5]] as const, middle = [[-27, 27], [-14, 24], [-14, 37], [12, 26], [26, 27], [30, 37.5], [-27, 38], [-36, 30]] as const;
  for (const [i, [x, z]] of along.entries()) smallTable(r, b, x, z, y, { seats: 4, chairs: true, seed: i + 1, light: i % 2 === 0 });
  for (const [i, [x, z]] of along.entries()) for (const k of i === 1 ? [0] : [0, 2]) at(x, z, i + 1, k, k ? 'night' : undefined);
  // They dance in rings, one within another.
  if (dance) { for (const [k, far] of [3.5, 6, 8.5].entries()) for (const c of [-12, 20]) r.goes('common', k === 1 ? 'ebou-dar/vest' : 'ebou-dar/townswoman', 'dance', Array.from({ length: 12 }, (_, j): [number, number] => { const a = ((j + k * 4) / 12) * Math.PI * 2; return [c + far * Math.cos(a), 30.5 + far * Math.sin(a)]; }), { round: true }); return; }
  r.goes('common', 'ebou-dar/server', 'carry', [[-11, 17, 9], [0.5, 17], [0.5, 32], [-6.5, 32, 7]]);
  for (const [i, [x, z]] of middle.entries()) {
    if (i % 2) longTable(r, b, x, z, i === 1 ? Q : 0, y, { long: 8, seed: i, light: i !== 3 }); else smallTable(r, b, x, z, y, { seats: 4, chairs: i === 4, seed: i, light: false });
    for (const k of i === 4 ? [0, 1, 2, 3] : i === 6 ? [0, 2] : [0, 1, 3]) if (i % 2 === 0) at(x, z, i, k, k === 3 && i !== 4 ? 'night' : undefined);
    b.put(i === 4 ? 'cards' : 'dice', LINEN, x + 0.2, 2.56, z - 0.1, { turn: i }).put('coins', 'metal', x - 0.3, 2.56, z + 0.9, { turn: i, shade: 1.3 });
  }
}
/** Pierced wood in a wide window, and the light that falls through it. */
function shutters(r: Rooms, x: number, z: number, turn: number) {
  const side = turn !== 0, w = side ? 7.2 : 7.6, h = side ? 8.4 : 9.4, foot = side ? 3.5 : 3.15, rise = side ? 3.5 : 3.9;
  r.window({ at: [x, z], turn, w, h, y: foot, arch: rise, out: 0.72, mat: PALE, trim: 'wood', bare: true });
  r.b.from(x, 0, z, turn + Math.PI).put('pierced-shutters', 'wood', 0, foot, -0.25, { size: [w, h, undefined], shade: 1.3 });
}

function kitchen(r: Rooms) {
  const k = r.on('kitchen'), y = LOW[0], tall = LOW[1] - y;
  // The long fireplace of brick under the west chimney, the ovens at the other end, and the stoves along the yard.
  fire(r, k, 'great-hearth', -45, 1, TO.west, y, 3.2, [11.6, tall, 3.6], BRICK, 1); k.from(-45, 0, 1, TO.west).put('spit-roast', IRON, 0, 0, 3.1, { size: [9.4, 3.6, undefined], shade: 1.2 }).put('candlestick', 'metal', -4, 7, 1.6);
  k.from(14, 0, 0, TO.east).put('bread-ovens', BRICK, 0, 0, 0, { size: [9.6, 8.4, 3.2], shade: 1.05 });
  for (const x of [-34.6, -22.3, 2]) { const s = k.from(x, 0, BACK, TO.back); s.put('tile-stove', PALE, 0, 0, 1.7).put('stove-iron', IRON, 0, 0, 1.7, { shade: 1.2 }).put('stove-pipe', IRON, 1.3, 3, 0.7, { shade: 1.1 }); s.put(x < 0 ? 'common:kettle' : 'crock', x < 0 ? 'metal' : IRON, -0.9, 3, 1.7, x < 0 ? undefined : { size: [1.9, 1.5, 1.9], shade: 1.3 }); r.light(x, y + 1.6, BACK + 4, 0.7); }
  k.put('bowl', PALE, 3, 3, BACK + 1.9);
  worktable(k, -14, 3, 0, 20); k.put('gilded-fish', CLAY, -22.5, 2.85, 3.2, { shade: 1.5 }).put('plate', PALE, -22.5, 2.72, 3.2, { size: [1.9, 0.16, 1.3] }).put('stool', 'wood', -25.6, 0, 3.2, { shade: 1.1 }); // at the end of it, one of the cook's own fish
  for (const [x, z] of [[-10, 2.4], [-7.6, 3.6], [-9, 3.9]]) k.put('common:loaf', CLAY, x, 2.7, z, { turn: x, shade: 1.15 });
  r.who('kitchen', 'ebou-dar/cook', 'knead', -9, 0.2, 0); r.who('kitchen', 'ebou-dar/cook', 'knead', -18, 5.9, Math.PI); r.who('kitchen', 'ebou-dar/server', 'hold', 6.5, 9, 2);
  const wall = k.from(2, 0, 12.7, TO.front); // along the common room
  wall.put('dresser', 'wood', 0, 0, 0, { size: [7], shade: 1.1 }); for (let j = 0; j < 5; j++) wall.put('plate', j % 2 ? 'sail|blue' : PALE, -2.4 + j * 1.2, 4.5, 0.5).put('bowl', j % 2 ? PALE : TEAL, -2.4 + j * 1.2, 5.9, 0.5);
  wall.put('pot-rail', 'metal', -8.2, 5, 0, { size: [4.6], shade: 0.95 }).put('common:pegs', 'wood', 7.4, 5.6, 0);
  for (const [x, z] of [[-43.2, 9.4], [-40.6, 10.6], [-43.4, 12]]) k.put('sack', 'sail', x, 0, z, { shade: 0.85, turn: x }); // under the head of the stairs
  k.put('barrel', 'wood', 12.2, 0, 11.3, { shade: 1.1 }).from(-11.5, 0, BACK, TO.back).put('common:pegs', 'wood', 0, 5.6, 0).put('hung-cloth', `road|${Biome.Hills}`, 0.5, 1.9, 0.15, { shade: 0.8 });
  for (const x of [-34, -6]) hung(r, k, x, 4.4, y, tall, 3.6, 2); for (const x of [-20, -17.5, -3, 8]) k.put('hung-herbs', `leaf|${Biome.Steppe}`, x, tall - 2, 5.6, { shade: 0.9 });
  const c = r.on('cellar-head'); c.from(17, 0, 12.7, TO.front).put('box', 'wood', 0, 4.4, 0.45, { size: [2.4, 0.16, 0.9], shade: 1.1 }); lamp(r, c, 17, 4.56, 12.2, y, 0.9);
}

function cellar(r: Rooms) {
  const c = r.on('cellar'), y = DEEP[0], tall = DEEP[1] - y;
  beams(c, [-34, -26, -18, -10, -2, 6, 14], [BACK, 33], tall, 0.75); beams(c, [22, 30, 38], [13, 33], tall, 0.75);
  // Barrels on their sides, then shelves, bins and crates, with aisles between. At the far end is a clear space among empty kegs.
  casks(c, 29, 33, TO.front, 7); casks(c, 1, BACK, TO.back, 5); casks(c, -24, 33, TO.front, 2);
  for (const z of [22, 23.4]) for (let i = 0; i < 6; i++) {
    const s = c.from(-6 + i * 5.2, 0, z, z < 23 ? TO.front : TO.back); s.put('shelves', 'wood', 0, 0, 0, { shade: 0.95 });
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) if ((i * 5 + k * 3 + j) % 4) { const jar = (i + k) % 4 === 0; s.put(jar ? 'crock' : 'sack', jar ? CLAY : 'sail', -1.45 + j * 1.45, 0.2 + k * 1.5, 0.6, { size: jar ? [0.9, 1.1, 0.9] : [1.2, 1.25, 0.95], turn: i + j, shade: 0.7 + 0.1 * ((i + j) % 3) }); }
  }
  for (const [i, x] of [-5, 1, 7, 13].entries()) { c.put('slat-bin', 'wood', x, 0, 12, { shade: 1 }).put('roots-heap', i % 2 ? PALE : `wood|${Biome.Desert}`, x, 0, 12, { shade: i % 2 ? 0.8 : 0.75 }); }
  for (const [x, z, n] of [[38, 24, 3], [41.2, 24.6, 2], [38.4, 21.2, 1], [-15, 15, 2], [-15.4, 18, 1]] as const) for (let j = 0; j < n; j++) c.put('crate', 'wood', x, j * 2.1, z, { turn: 0.1 * (j - 1) + x, shade: 0.95 + 0.07 * j });
  for (const [x, z] of [[-30, 20], [-35.6, 23], [-37, 11], [-26.5, 9.6]]) c.put('barrel', 'wood', x, 0, z, { shade: 0.95 }); lamp(r, c, -30, 3.05, 20, y, 1.5);
  c.put('barrel', 'wood', -32.6, 0, 16.4, { size: [1.9, 2, 1.9], shade: 1.1 }); // a keg to sit on
  lamp(r, c, 41.6, 4.3, 24.6, y, 1.2); hung(r, c, 36.5, 9.5, y, tall, 1.6, 1.3); hung(r, c, 6, 17.4, y, tall, 1.6, 1.1);
}

function upstairs(r: Rooms, now: number) {
  const b = r.on('way'), y = UP[0], tall = UP[1] - y, his = now >= MAT && now < MOVED;
  for (const [x0, x1, z, far] of [[29, 40, 13.5, 29], [-40, -29, 12.6, -29]]) { for (let i = 0; i < 2; i++) b.put('common:balustrade', 'wood', x0 + (i + 0.5) * ((x1 - x0) / 2), 0, z, { size: [(x1 - x0) / 2], shade: 1.1 }); const mid = z > 13 ? 16.6 : 9.9; b.put('common:balustrade', 'wood', far, 0, mid, { size: [z > 13 ? 6.2 : 5.2], turn: Q, shade: 1.1 }); }
  for (const x of [-22, -2, 18]) hung(r, b, x, 13.6, y, tall, 2.2, 1.5); runner(b, -26, 26, 12.2, 15.2, BLUE, TEAL);
  for (const x of [-40, -18]) shut(b, x, 20.2, TO.front); for (const x of [-20, -7, 14.5]) shut(b, x, 7.2, TO.back); shut(b, 45, 9.6, TO.east);

  const front = bedroom(r, 'front', { x: [0.3, 21.5], z: [20.8, FRONT], y, bed: 'east', fire: 'west', dye: 'sail|blue', rich: true });
  front.put('carved-table', 'wood', 9, 0, 41, { size: [6], shade: 1 }).put('pitcher-and-basin', PALE, 7.6, 2.55, 41).put('common:mug', PEWTER, 10, 2.55, 41.6).put('chair', 'wood', 9.4, 0, 38.2, { shade: 1.1 }).put('washstand', 'wood', 19.8, 0, 23, { turn: TO.east });
  if (his) front.put('iron-chest', 'wood', 16.6, 0, 42.6, { turn: Math.PI, shade: 0.8 }).put('iron-straps', IRON, 16.6, 0, 42.6, { turn: Math.PI, shade: 1.2 }); // won on the races
  const next = r.on('next'); // his manservant's, and a boy's
  for (const [z, dye] of [[40.6, 'sail|green'], [29, 'sail|navy']] as const) next.put('narrow-bed', 'wood', -8.9, 0, z, { shade: 1.1 }).put('narrow-bedding', LINEN, -8.9, 1.25, z).put('comforter', dye, -8.9, 1.15, z + 0.9, { size: [3.2, undefined, 4.6] });
  if (his) { const s = next.from(-0.3, 0, 30, TO.east); s.put('pot-rail', 'metal', 0, 4.9, 0, { size: [4.4], shade: 0.8 }).put('chest', 'wood', 0, 0, 1.2, { shade: 0.9 }); next.put('open-book', PALE, -8.7, 1.95, 41.5); }
  lamp(r, next.put('stool', 'wood', -5.6, 0, 34.6), -5.6, 1.7, 34.6, y, 1);

  const dim = r.on('inner'); dim.put('narrow-bed', 'wood', 8.4, 0, 1.6, { shade: 1 }).put('narrow-bedding', LINEN, 8.4, 1.25, 1.6, { shade: 0.9 }).put('comforter', BRICK, 8.4, 1.15, 2.6, { size: [3.2, undefined, 4.6], shade: 0.8 }).put('chest', 'wood', 3.1, 0, 0.4, { turn: TO.west, shade: 0.85 });
  for (const [x, z] of [[3, -1.2], [5.6, -1.2]]) { dim.put('stool', 'wood', x, 0, z); lamp(r, dim, x, 1.7, z, y, 0.5); }

  const best = bedroom(r, 'best', { x: [22.1, 45], z: [20.8, FRONT], y, bed: 'west', dye: TEAL, rich: true });
  for (const [x, z, t] of [[34, 37.5, 2.6], [39.5, 38, -2.5], [37, 33.5, 0.2]]) best.put('heavy-chair', 'wood', x, 0, z, { turn: t, shade: 1.1 }); best.put('common:round-table', 'wood', 36.8, 0, 36.6, { shade: 1.1 }).put('tall-vase', 'sail|blue', 36.8, 2.5, 36.6).put('washstand', 'wood', 24, 0, 42, { turn: TO.west }).put('pitcher-and-basin', PALE, 24, 2.56, 42);
  hung(r, best, 35, 33, y, tall, 2.4, 1.6);

  const dark = bedroom(r, 'yard-room', { x: [22, 41], z: [BACK, 6.6], y, bed: 'west', dye: 'sail|green' }); fire(r, dark, 'small-hearth', 41, 0.8, TO.east, y, 2.2, [6, tall, 2.3], BRICK);
  dark.put('chair', 'wood', 36, 0, 3.4, { turn: -Q - 0.4, shade: 1.1 }).put('common:round-table', 'wood', 33, 0, -2.6).put('common:mug', PEWTER, 33.4, 2.5, -2.2);
}

export const innRooms: Inside = {
  turns: [MAT, DANCE, AFTER, MOVED],
  says: [
    { what: 'The common room is high, dim and cool. In one corner two women play shrill flutes, and a man beats a small drum between his knees. Men toss dice and play cards at the tables.', basis: 'book', src: [...book('LoC', 47), ...book('ACoS', 17)] },
    { what: 'A wide stair of white stone climbs at the back of the room, with no rail.', basis: 'book', src: [...book('ACoS', 14, 17), ...book('WH', 18)] },
    { what: 'Setalle Anan allows nobody to spit on her floors, and none of those upstairs squeaks.', basis: 'book', src: book('ACoS', 17) },
    { what: 'On Swovan Night pine branches hang over the windows, and the tables are pushed to the walls to make room for the dance.', basis: 'book', src: book('ACoS', 17, 21) },
    { what: 'Enid, the cook, rules the kitchen with a long wooden spoon. It has brick ovens, stoves of white tile, spits over a long fire and a great table, and a door to the stableyard. Here too bare stone steps come down from upstairs.', basis: 'book', src: [...book('ACoS', 23), ...book('WH', 19)] },
    { what: 'Mat’s room looks over the square. His man Nerim sleeps next door with the boy Olver and a full set of pots, and across the hallway is a small room without a window.', basis: 'book', src: book('ACoS', 14, 17) },
    { what: 'A steep stair behind a heavy door goes down to a large cellar. Casks lie on their sides there, roots fill slatted bins, sacks of beans and peas fill the shelves, and empty barrels wait at the far end for the brewer.', basis: 'book', src: book('WH', 19) },
    { what: 'One of the lesser rooms is paneled in dark wood. It has a brick fireplace, and two windows on the stableyard.', basis: 'book', src: book('WH', 21) },
    { what: 'How the rooms join, which floor each is on, and their colors. The upper floors stay shut.', basis: 'guess', why: 'People go from room to room here, yet nobody counts doors or floors.' },
  ],
  build(r, now) {
    r.room({ id: 'common', name: 'The common room', x: [-45, 45], z: [13.3, FRONT], y: LOW, floor: clay, walls: plaster, ceiling: { ...plaster, shade: 0.9 } });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-45, 14], z: [BACK, 12.7], y: LOW, floor: slabs, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    r.room({ id: 'cellar-head', name: 'Behind the cellar door', x: [14.6, 32], z: [7, 12.7], y: LOW, floor: slabs, walls: { ...plaster, shade: 0.85 }, ceiling: { ...plaster, shade: 0.8 } });
    r.room({ id: 'cellar', name: 'The cellar', x: [-40, 44], z: [BACK, 33], y: DEEP, floor: { mat: 'stone', lay: 'slabs', shade: 0.72 }, walls: { mat: 'stone', lay: 'blocks', shade: 0.74, size: 1.7 }, ceiling: { mat: 'wood', shade: 0.6 } });
    r.room({ id: 'way', name: 'The hallway upstairs', x: [-45, 45], z: [7.2, 20.2], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'front', name: 'A front room over the square', x: [0.3, 21.5], z: [20.8, FRONT], y: UP, floor: boards, walls: { mat: BLUE, shade: 1.25 }, ceiling: plaster });
    r.room({ id: 'next', name: 'The smaller room next door', x: [-10.8, -0.3], z: [20.8, FRONT], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'inner', name: 'A room without a window', x: [1.7, 10.3], z: [-2, 6.6], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'best', name: 'The best room', x: [22.1, 45], z: [20.8, FRONT], y: UP, floor: boards, walls: { mat: TEAL, shade: 1.25 }, ceiling: plaster });
    r.room({ id: 'yard-room', name: 'A dark-paneled room over the yard', x: [22, 41], z: [BACK, 6.6], y: UP, floor: boards, walls: panels, ceiling: plaster });

    r.door({ at: [0, 46], turn: 0, w: 5.2, h: 10.2, y: LOW[0], arch: 3.1, out: 0.34, mat: PALE, trim: 'wood', leaf: { part: 'door-pointed', mat: 'wood', out: 0.02, size: [5.2, 10.2], shade: 1.3 } });
    r.door({ at: [-16, -6], turn: Math.PI, w: 3.9, h: 8.1, y: LOW[0], arch: 2.5, out: 0.34, mat: PALE, trim: 'wood', leaf: { part: 'door-pointed', mat: 'wood', out: 0.02, shade: 1.2 } });
    way(r, -11, 13, 0, LOW[0], 4.4, 7.8); way(r, 14.3, 9.85, Q, LOW[0], 4);
    for (const [x, z] of [[8, 20.5], [-3, 20.5], [25.6, 20.5], [6, 6.9], [31.5, 6.9]]) way(r, x, z, 0, UP[0], 3.6);
    open(r, [20, 40], [13.5, 19.7], '+x', [29, 40]); open(r, [-40, -20], [7.4, 12.6], '-x', [-40, -29]);
    r.climb({ x: [19, 33], z: [7.1, 12.6], y: [DEEP[0], LOW[0]], up: '-x', mat: 'stone', shade: 0.85, thick: 1.4 }); r.well({ x: [19, 28.4], z: [7.1, 12.6], y: [DEEP[1], LOW[0]], mat: 'stone' });

    for (const x of [-40, -29, -4, 8]) r.window({ at: [x, -6], turn: Math.PI, w: 3, h: 6.3, y: 3.98, arch: 1.9, out: 0.66, mat: PALE, trim: 'wood', panes: [2, 4] });
    for (const x of [5.4, 16, -5.4, 38]) r.window({ at: [x, 46], turn: 0, w: 3.3, h: x === -5.4 ? 6.8 : 6, y: 17.1, arch: x === -5.4 ? 2.1 : undefined, out: 0.66, mat: PALE, trim: 'wood', panes: [2, 4] });
    r.window({ at: [27, 46], turn: 0, w: 3.3, h: 7.4, y: 15.9, out: 0.66, mat: PALE, trim: 'wood', panes: [2, 5] }); // behind the balcony's ironwork
    for (const x of [24.5, 37]) r.window({ at: [x, -6], turn: Math.PI, w: 3, h: 5.6, y: 17.28, out: 0.66, mat: PALE, trim: 'wood', panes: [2, 4] });
    for (const [s, z] of [[1, 26], [1, 38], [-1, 14], [1, 14]]) r.window({ at: [s * 46, z], turn: s > 0 ? -Q : Q, w: 3, h: z > 20 ? 5.6 : 6.3, y: 17.28, arch: z > 20 ? undefined : 1.9, out: 0.66, mat: PALE, trim: 'wood', panes: [2, 4] });
    common(r, now); kitchen(r); cellar(r); upstairs(r, now);
  },
};
