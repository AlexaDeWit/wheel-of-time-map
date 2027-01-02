// Two houses of the Asha'man's village that one can walk into: Logain's, and the inn that was a warehouse. See docs/ROOMS.md.
import { DARK } from '../../layers/settlements/kits';
import { beams, candle, casks, fire, hung, IRON, kitchenWall, LINEN, longTable, PEWTER, shut, smallTable, stairwell, TO, worktable, bookWall } from '../furniture/setting';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { book, EARTH, OAK, PAINT } from './stuffs';

const Q = Math.PI / 2, WINTER = book('WH', 'prologue'), INN = book('AMoL', 3);
const planks: Finish = { mat: 'wood', lay: 'boards', shade: 1.05 }, wall: Finish = { mat: 'wood', lay: 'boards', across: true, shade: 1.15, size: 1.1 }, above: Finish = { mat: 'wood', lay: 'boards', shade: 0.85 };
const pane = (r: Rooms, x: number, z: number, turn: number, y = 3.8) => r.window({ at: [x, z], turn, w: 2.6, h: 4, y, out: 0.75, mat: 'wood', trim: 'wood', panes: [3, 4] });
/** The way in: its leaf hangs where the house shows its own from afar. */
const entry = (r: Rooms, x: number, z: number, mat: typeof OAK) => r.door({ at: [x, z], turn: 0, w: 4.1, h: 7, y: 1, out: 1.24, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat, out: 0.5, size: [4.1, 7], shade: 1.1 } });

export const logainsRooms: Inside = {
  says: [
    { what: 'The front room is plain. It has bare boards, a rough fireplace of stone with a low fire, a table that is long and narrow, and chairs with ladder backs.', basis: 'book', src: WINTER },
    { what: 'On the desk stand boxes with lids for letters, leather folders full of papers, a pen and a glass bottle of ink.', basis: 'book', src: WINTER },
    { what: 'A cloak can go on a peg here.', basis: 'book', src: WINTER },
    { what: 'The kitchen has an iron stove, a square table and a few cabinets.', basis: 'book', src: WINTER },
    { what: 'How the two rooms lie, the door that is shut, and the man who waits.', basis: 'guess', why: 'The book gives no plan. Men who follow Logain do come here, and this one is nobody in particular.' },
  ],
  build(r) {
    const y: Span = [1, 9.8], front: Span = [8, 22.3], back: Span = [-2.3, 7.5];
    r.room({ id: 'front', name: 'The front room', x: [-18.3, 18.3], z: front, y, floor: planks, walls: wall, ceiling: above }).room({ id: 'kitchen', name: 'The kitchen', x: [-18.3, 6], z: back, y, floor: { ...planks, shade: 0.95 }, walls: wall, ceiling: above }).room({ id: 'passage', name: 'Under the stairs', x: [6.5, 18.3], z: back, y, floor: planks, walls: wall, ceiling: above });
    entry(r, 0, 22.3, PAINT); r.door({ at: [-7, 7.75], turn: 0, w: 3.5, h: 7.1, y: 1, mat: 'wood', trim: 'wood' }).door({ at: [6.25, 3], turn: Q, w: 3.3, h: 7.1, y: 1, mat: 'wood', trim: 'wood' });
    for (const x of [-13, 13]) { pane(r, x, 22.3, 0); if (x < 0) pane(r, x, -2.3, Math.PI); } pane(r, 13, -2.3, Math.PI); pane(r, 18.3, 10, Q);

    const f = r.on('front'); fire(r, f, 'small-hearth', 9, front[0], 0, 1, 1.6, [6, 8.7, 2.3], 'stone', 0.85); f.put('fire-irons', IRON, 12.6, 0, 9.2, { shade: 1.2 }).put('wood-box', 'wood', 5, 0, 9);
    beams(f, [-12, -4, 4, 12], front, 8.8); f.put('trestle-table', 'wood', -4.5, 0, 15.6, { size: [11, undefined, 2.7], shade: 1 }); for (const [x, z, t, k] of [[-8, 18, Math.PI, 1.1], [-4.4, 18.1, Math.PI - 0.15, 0.8], [-6.4, 13.2, 0.1, 0.95], [-2.4, 13.3, 0, 1.2], [6.2, 13.4, -2.5, 0.9]] as const) f.put('chair', 'wood', x, 0, z, { turn: t, shade: k }); candle(r, f, -4, 2.55, 15.6, 1, 0.9); f.put('common:mug', PEWTER, -7.4, 2.55, 16, { turn: 1 });
    // The desk, its back to the west wall.
    const d = f.from(-16.3, 0, 12.6, TO.west); d.put('trestle-table', 'wood', 0, 0, 0, { size: [6, 2.6, 2.9], shade: 0.9 }); for (const x of [-2, -0.7]) d.put('box', 'wood', x, 2.6, -0.8, { size: [1.1, 0.5, 0.9], shade: 1.25 }).put('box', 'wood', x, 3.1, -0.8, { size: [1.18, 0.1, 0.98], shade: 0.9 }); for (const [x, k] of [[0.5, 0.7], [0.62, 0.85]] as const) d.put('box', OAK, x, k < 0.8 ? 2.6 : 2.68, 0.2, { size: [1, 0.08, 1.3], turn: k - 0.7, shade: k }); d.put('box', DARK, 1.9, 2.6, -0.5, { size: [0.22, 0.34, 0.22], shade: 0.5 }).put('box', LINEN, 2.2, 2.7, -0.5, { size: [0.05, 0.7, 0.05] }).put('box', LINEN, -0.9, 2.6, 0.5, { size: [0.75, 0.02, 1], turn: 0.1 }).put('chair', 'wood', 0, 0, 2.6, { turn: Math.PI, shade: 1 }); candle(r, f, -17, 2.6, 15, 1, 0.5);
    f.from(6, 0, front[1], TO.front).put('pegs', 'wood', 0, 5.6, 0).put('hung-cloth', 'sail|black', -1.2, 1.6, 0.1).put('hung-cloth', 'sail|black', 0.3, 1.6, 0.1, { shade: 1.1 }); f.put('common:stool', 'wood', 15.8, 0, 14.4);

    const k = r.on('kitchen'); kitchenWall(r, k, -4.6, back[0], TO.back, 1, ['stove', 'dresser'], 6.2); k.put('trestle-table', 'wood', -12, 0, 3, { size: [4.4, 2.5, 3.8], shade: 1.05 });
    for (const [x, z, t] of [[-14.8, 3, -Q], [-9.2, 3.2, Q]] as const) k.put('chair', 'wood', x, 0, z, { turn: t, shade: 1.05 }); candle(r, k, -12, 2.5, 3, 1, 1); k.put('common:loaf', EARTH, -11.2, 2.5, 3.6).put('dresser', 'wood', -18.3, 0, 2, { turn: TO.west, size: [5.2], shade: 1.05 }).put('barrel', 'wood', 4.4, 0, -0.6);
    const p = r.on('passage'); shut(p, 18.3, 3, TO.east); p.put('chest', 'wood', 11, 0, 6.5, { turn: Math.PI });
    r.who('front', 'black-tower/ashaman', 'stand', 3.5, 11.6, -0.6);
  },
};

export const gatheringRooms: Inside = {
  says: [
    { what: 'The common room has a bar with stools, and tables and chairs for dozens of people, which don’t match yet.', basis: 'book', src: INN },
    { what: 'The inn has a library with a good many books, and its keeper is particular about who may use it.', basis: 'book', src: INN },
    { what: 'There is a cellar behind a sturdy door.', basis: 'book', src: INN },
    { what: 'The rooms upstairs aren’t ready yet, so the door to them is shut.', basis: 'book', src: INN },
    { what: 'The kitchen, how the rooms lie, what is on the tables, and who sits there.', basis: 'guess', why: 'The book names the rooms and doesn’t say where they are.' },
  ],
  build(r) {
    const y: Span = [1, 12.4], f: Span = [-23.5, 7.3], b: Span = [-35.3, -24], W = -41.3, E = 41.3;
    const room = (id: string, name: string, x: Span, z: Span, more: object = {}) => r.room({ id, name, x, z, y, floor: planks, walls: wall, ceiling: above, ...more });
    room('common', 'The common room', [W, 16.5], f); room('corner', 'The far corner of the common room', [17, E], [-10.5, 7.3]); room('library', 'The library', [W, -12], b); room('kitchen', 'The kitchen', [-11.5, E], b);
    stairwell(r, { id: 'stair', name: 'The way to the cellar', x: [17, E], z: [-23.5, -11], up: '-x', side: 'back', storeys: [[-9.5, -0.3], y], floor: planks, walls: wall, ceiling: above, but: { 0: { floor: { mat: EARTH, shade: 0.8 }, walls: { mat: 'stone', lay: 'blocks', shade: 0.75 } } } });
    room('cellar', 'The cellar', [-20, 16.5], [-23.5, -3], { y: [-9.5, -0.3], floor: { mat: EARTH, shade: 0.8 }, walls: { mat: 'stone', lay: 'blocks', shade: 0.75 }, ceiling: { ...above, shade: 0.65 } });
    const way = (x: number, z: number, turn: number, w = 3.8, floor = 1, h = 7.4) => r.door({ at: [x, z], turn, w, h, y: floor, mat: 'wood', trim: 'wood' });
    entry(r, 0, 7.3, OAK); way(16.75, -1.5, Q, 10, 1, 9); way(-30, -23.75, 0); way(-6, -23.75, 0); way(16.75, -14, Q, 3.8); way(16.75, -14, Q, 3.8, -9.5, 7.2);
    for (const x of [-32, -20]) pane(r, x, 7.3, 0, 4.5); for (const x of [20, 32]) pane(r, x, 7.3, 0, 4.5); for (const [x, z, t] of [[W, -2, -Q], [W, -26.5, -Q], [E, -2, Q], [E, -26.5, Q]] as const) pane(r, x, z, t, 4.3); pane(r, 2, b[0], Math.PI, 4.3);

    const c = r.on('common'); beams(c, [-34, -23, -12, -1, 10], f, 11.4); for (const x of [-23, -1]) c.put('box', 'wood', x, 0, -9, { size: [0.95, 10.6, 0.95], shade: 0.9 });
    fire(r, c, 'great-hearth', W, -12.5, TO.west, 1, 3.4, [12, 9, 3.3], OAK, 0.9);
    // The bar, and behind it the casks.
    c.put('box', 'wood', 5, 0, -16.4, { size: [17, 3.5, 2], shade: 0.95 }).put('box', 'wood', 5, 3.5, -16.4, { size: [17.8, 0.22, 2.7], shade: 1.25 }); casks(c, 7.4, -23.5, 0, 4); for (let i = 0; i < 5; i++) c.put('common:stool', 'wood', -2 + i * 3.4, 0, -13.6, { shade: 0.9 + 0.08 * (i % 3) }); for (const [x, t] of [[-1, 0.3], [2.4, 2], [9, 4]] as const) c.put('common:mug', PEWTER, x, 3.72, -16, { turn: t }); candle(r, c, 5.6, 3.72, -16.9, 1, 0.9);
    longTable(r, c, -29, 0.4, Q, 1, { long: 9, seed: 1, strength: 0.7 }); longTable(r, c, -16, -17.5, 0, 1, { long: 10, chairs: true, seed: 2, strength: 0.7 }); smallTable(r, c, -17.5, -4.6, 1, { seats: 4, chairs: true, seed: 1 }); smallTable(r, c, -9.5, -9.8, 1, { seats: 3, seed: 2 }); smallTable(r, c, 10, 1.8, 1, { seats: 4, chairs: true, seed: 3 }); smallTable(r, c, -19.5, 3.2, 1, { seats: 2, seed: 2 }); for (const x of [-28, -6.5, 5]) hung(r, c, x, x > 0 ? -7 : -4, 1, 11.4, 3.6, 2.2);
    const o = r.on('corner'); longTable(r, o, 32, -2, 0, 1, { long: 11, chairs: true, seed: 3, strength: 0.7 }); smallTable(r, o, 22.5, 2.8, 1, { seats: 3, seed: 0 }); hung(r, o, 29, -2, 1, 11.4, 3.6, 2.4); beams(o, [24, 35], [-10.5, 7.3], 11.4);
    const l = r.on('library'); bookWall(l, -26, b[0], TO.back, 3); bookWall(l, -12, -29.6, TO.east, 2, 3); l.put('common:round-table', 'wood', -35.5, 0, -28.4).put('chair', 'wood', -35.5, 0, -31, { shade: 1 }).put('chair', 'wood', -32.7, 0, -28.2, { turn: Q }).put('open-book', LINEN, -35.7, 2.5, -28.8).put('rug', 'sail|navy', -24, 0, -28.6, { shade: 0.8 }); candle(r, l, -34.8, 2.5, -27.9, 1, 0.9); hung(r, l, -22, -28.5, 1, 11.4, 3.6, 1.8);
    const k = r.on('kitchen'); kitchenWall(r, k, 18, b[0], TO.back, 1, ['dresser', 'stove', 'stove', 'shelves', 'pots', 'barrel']); worktable(k, 14, -28, 0, 10); hung(r, k, 14, -28.4, 1, 11.4, 3.8, 2.4); k.put('crates', 'wood', 36, 0, -27).put('barrel', 'wood', -9.6, 0, -33.4); hung(r, k, 33, -29.6, 1, 11.4, 3.8, 1.4);
    const s = r.on('stair-1'); shut(s, E, -13.4, TO.east); hung(r, s, 22, -13.4, 1, 11.4, 3.2, 1.3); hung(r, r.on('stair-0'), 30, -13.4, -9.5, 9.2, 1.9, 1.1);
    const e = r.on('cellar'); casks(e, -12, -23.5, 0, 4); longTable(r, e, 0, -12, 0, -9.5, { long: 9, seed: 1, strength: 1 }); hung(r, e, 0, -12, -9.5, 9.2, 1.9, 1.7); for (const [x, z] of [[-17, -6], [-14.5, -5.2], [13.6, -5.6]] as const) e.put('barrel', 'wood', x, 0, z, { shade: 1 }); e.put('crates', 'wood', 9, 0, -21, { shade: 0.9 }); for (const x of [-9, 6]) e.put('box', 'wood', x, 0, -16, { size: [0.9, 9.2, 0.9], shade: 0.85 });

    r.who('common', 'black-tower/wife', 'proud', 3, -19, 0).who('common', 'black-tower/soldier', 'listen', -3.8, -12.2, -0.4).who('common', 'black-tower/dedicated', 'talk', -6.6, -11.9, 1.2).who('common', 'black-tower/workman', 'stand', -14, 4.6, 2.2); r.who('kitchen', 'black-tower/wife', 'knead', 15.2, -25.4, Math.PI);
    r.goes('common', 'black-tower/wife', 'walk', [[0, -18.6, 6], [-4.4, -18.8], [-7, -14.2], [-11, -14, 7], [-7, -14.2], [-4.4, -18.8]]);
  },
};
