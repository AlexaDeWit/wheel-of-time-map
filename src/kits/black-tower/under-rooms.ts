// What Taim had dug under the foundations: a way down, a trench for the rain, cells, and a great chamber. See docs/ROOMS.md.
import { at, type When } from '../../story/when';
import { DARK } from '../../layers/settlements/kits';
import { IRON, sconce } from '../furniture/setting';
import type { Finish, Inside, Span } from '../rooms';
import { book, EARTH, GRAY, MUD, OAK } from './stuffs';

const Q = Math.PI / 2, CELLS = book('AMoL', 4);
const dug: Finish = { mat: EARTH, shade: 0.5 }, trodden: Finish = { mat: MUD, shade: 0.72 }, roof: Finish = { mat: EARTH, shade: 0.34 };
/** Where the way in is, in the foundations' own feet: the middle of its door, in the face of the bank of earth. */
export const MOUTH = { x: -37.5, z: 113, sill: 0.8 } as const;
/** The floors: where the two ways part, and the cells and the chamber below. */
const FORK = -12.4, LOW = -17, X = MOUTH.x;
/** The day after the cells were broken open, and when the last of it is over. */
const FALLEN: When = at('AMoL', 8), OVER: When = at('AMoL', 15);

export const under: Inside = {
  turns: [FALLEN, OVER],
  says: [
    { what: 'Taim had secret tunnels dug under the foundations, with earth walls shored up like those of a mine. They fork once.', basis: 'book', src: CELLS },
    { what: 'A trench catches the rain that runs in from the pit above.', basis: 'book', src: CELLS },
    { what: 'Behind a thick wooden door lies a row of crude cells. Each is a hole in the earth with a door, too low to stand up in.', basis: 'book', src: CELLS },
    { what: 'The roof came down there in a fight.', basis: 'book', src: book('AMoL', 4, ['AMoL', 8]) },
    { what: 'The great chamber is as large as a small throne room, with a broad, round dais at its far end.', basis: 'book', src: book('AMoL', 8, ['AMoL', 14]) },
    { what: 'There is a second way in, through a door in the bank of earth, and it slopes down to the fork.', basis: 'inferred', src: CELLS, why: 'In the book one of the two tunnels climbs, and someone supposes that it leads out.' },
    { what: 'The people who were brought here to be broken are left out, and so are those who did it. One empty chair stands for them.', basis: 'guess', why: 'We would rather not show it.' },
    { what: 'How the rooms lie, and every size.', basis: 'guess', why: 'The book tells of it in the dark and in haste.' },
  ],
  build(r, now) {
    const room = (id: string, name: string, x: Span, z: Span, y: Span, more: object = {}) => r.room({ id, name, x, z, y, floor: trodden, walls: dug, ceiling: roof, part: 'tunnels', ...more });
    const way = (x: number, z: number, turn: number, y: number, w = 5, h = 6.9) => r.door({ at: [x, z], turn, w, h, y, mat: 'wood', shade: 0.7 });
    const fallen = now >= FALLEN, wide: Span = [X - 3.2, X + 3.2], y0 = MOUTH.sill;
    // Down from the door, in three lengths under a roof that steps down with them.
    room('mouth', 'Behind the bank of earth', wide, [104, 112.5], [y0, y0 + 7.4]);
    r.door({ at: [X, 112.5], turn: 0, w: 4.2, h: 6.6, y: y0, out: 1.4, mat: 'wood', shade: 0.7, leaf: { part: 'door-leaf', mat: OAK, out: 0.6, size: [4.2, 6.6], shade: 0.7 } });
    const drop = (y0 - FORK) / 3;
    for (let i = 0; i < 3; i++) { const z1 = 103.5 - i * 18, z0 = z1 - 17.5, y = y0 - drop * (i + 1); room(`slope-${i + 1}`, 'The way down', wide, [z0, z1], [y, y + drop + 7]); r.climb({ x: wide, z: [z0 + 3, z1], y: [y, y + drop], up: '+z', mat: MUD, shade: 0.72, smooth: true }); way(X, z1 + 0.25, 0, y + drop); }
    room('fork', 'Where the two ways part', [X - 6.5, X + 6.5], [37.5, 49.5], [FORK, FORK + 8], { spot: [X, 47, Math.PI] }); way(X, 49.75, 0, FORK);
    // One way goes on under the pit, which is boarded over.
    room('drain', 'The trench under the pit', wide, [-32, 37], [FORK, FORK + 7.2]); way(X, 37.25, 0, FORK);
    room('pit', 'Under the boards', [X - 7, X + 7], [-46, -32.5], [FORK, FORK + 9], { ceiling: { mat: 'wood', lay: 'boards', shade: 0.35 }, spot: [X, -35, Math.PI] }); way(X, -32.25, 0, FORK);
    // The other goes deeper, to the cells.
    const x1 = X + 6.5, span: Span = [x1 + 0.5, x1 + 24], lane: Span = [40.3, 46.7];
    room('down', 'The lower way', span, lane, [LOW, FORK + 7], { part: 'tunnels' }); r.climb({ x: [span[0], span[1] - 4], z: lane, y: [LOW, FORK], up: '-x', mat: MUD, shade: 0.72, smooth: true }); way(x1 + 0.25, 43.5, Q, FORK);
    const c0 = span[1] + 0.5, c1 = c0 + 34; room('cells', 'The cells', [c0, c1], [38.5, 49.5], [LOW, LOW + 8], { part: 'deep', spot: [c0 + 3, 44, -Q] }); way(c0 - 0.25, 43.5, Q, LOW, 4.4, 6.8);
    room('before', 'Before the great chamber', [c1 + 0.5, c1 + 12], [40.3, 46.7], [LOW, LOW + 7.4], { part: 'deep' }); way(c1 + 0.25, 43.5, Q, LOW);
    const g0 = c1 + 12.5, g1 = g0 + 46, gz: Span = [22, 65]; room('chamber', 'The great chamber', [g0, g1], gz, [LOW, LOW + 15], { part: 'deep', floor: { ...trodden, shade: 0.85 }, spot: [g0 + 4, 43.5, -Q] }); way(g0 - 0.25, 43.5, Q, LOW, 5.5, 7);

    const props = (id: string, x: number, z: number, turn: number, w: number, h: number, y = 0) => { const o = r.on(id).from(x, y, z, turn); for (const s of [-1, 1]) o.put('box', 'wood', s * (w / 2 - 0.35), 0, 0, { size: [0.6, h - 0.5, 0.6], shade: 0.75 + 0.1 * s }); o.put('box', 'wood', 0, h - 0.62, 0, { size: [w, 0.6, 0.7], shade: 0.7 }); };
    props('mouth', X, 106, 0, 6.2, 7.3); for (let i = 1; i < 4; i++) props(`slope-${i}`, X, [0, 87.6, 69.6, 51.6][i], 0, 6.2, drop + 6.9); for (const z of [39, 48.4]) props('fork', X, z, 0, 12.6, 7.9); for (const z of [32, 23, 14, 5, -4, -13, -22, -30]) props('drain', X, z, 0, 6.2, 7.1); for (const x of [x1 + 21]) props('down', x, 43.5, Q, 6.2, FORK - LOW + 6.9);
    for (const x of [c0 + 1, c0 + 12, c0 + 23]) if (!fallen || x < c0 + 20) props('cells', x, 44, Q, 10.8, 7.9); for (const x of [g0 + 11, g0 + 23, g0 + 35]) for (const s of [-1, 1]) r.on('chamber').put('box', 'wood', x, 0, 43.5 + s * 12, { size: [1.1, 14.9, 1.1], shade: 0.8 }).put('box', 'wood', x, 14, 43.5, { size: [1, 1, 42.6], shade: 0.65 });
    // Boards along the trench, and water in it.
    const d = r.on('drain'); d.put('box', DARK, X + 1.9, 0.02, 2.5, { size: [1.7, 0.03, 68.6], shade: 0.5 }).put('box', `metal|1`, X + 1.9, 0.05, 2.5, { size: [1.3, 0.02, 68.6], shade: 0.35 }).put('box', 'wood', X + 1, 0, 2.5, { size: [0.14, 0.4, 68.6], shade: 0.7 });
    const p = r.on('pit'); p.put('box', `metal|1`, X + 1.9, 0.04, -39, { size: [7, 0.02, 9], shade: 0.35 }).put('common:rubble', EARTH, X - 4, 0, -43, { size: [5, 1.6, 4], shade: 0.5 }).put('barrel', DARK, X - 4.6, 0, -36, { shade: 0.6 }); r.light(X + 1, FORK + 7.5, -40, 0.7);
    for (const [id, x, z, turn, y, s] of [['mouth', X - 3.2, 108, Q, y0, 0.9], ['slope-2', X + 3.2, 77, -Q, y0 - 2 * drop, 1], ['fork', X - 6.5, 43.5, Q, FORK, 1.5], ['drain', X - 3.2, 18, Q, FORK, 1], ['drain', X - 3.2, -18, Q, FORK, 1], ['down', x1 + 22.5, 46.7, Math.PI, LOW, 1.1]] as const) sconce(r, r.on(id), x, z, turn, y, 5.3, s);

    // The cells: five low doors in the wall, one of them open. What is behind it is only dark.
    const c = r.on('cells'); for (let i = 0; i < 5; i++) { const x = c0 + 4.5 + i * 6.2, open = i === 2; if (fallen && i > 2) continue; c.put('box', 'wood', x, 0, 38.75, { size: [4.4, 4.9, 0.5], shade: 0.55 }); if (open) c.put('box', DARK, x, 0.15, 39.02, { size: [3.3, 4.1, 0.06], shade: 0.06 }).from(x - 1.7, 0.15, 39.1, -1.9).put('door-leaf', OAK, 1.7, 0, 0, { size: [3.3, 4.7], shade: 0.6 }); else c.put('door-leaf', OAK, x, 0.1, 39, { size: [3.3, 4.7], shade: 0.62 }).put('box', IRON, x + 1.1, 2, 39.28, { size: [0.5, 0.6, 0.16], shade: 1.2 }); }
    sconce(r, c, c0 + 8, 49.5, Math.PI, LOW, 5.6, 1.3); c.put('stool', 'wood', c0 + 4, 0, 47.6).put('barrel', 'wood', c0 + 12, 0, 48, { size: [1.9, 2.6, 1.9] });
    if (fallen) { for (const [x, z, w, h, e] of [[c0 + 27, 40.6, 12, 6.4, 5], [c0 + 30, 48.2, 8, 3, 3.4], [c0 + 20.5, 40, 6, 2.4, 3.4]] as const) c.put('common:rubble', EARTH, x, 0, z, { size: [w, h, e], shade: 0.55 }); c.from(c0 + 24, 0.4, 41.5, 0.7).put('box', 'wood', 0, 0, 0, { size: [0.6, 8, 0.6], shade: 0.7 }).put('box', 'wood', 0.6, 1.4, 0, { size: [9, 0.6, 0.6], shade: 0.6 }); sconce(r, c, c0 + 20, 49.5, Math.PI, LOW, 5.6, 1.1); }
    sconce(r, r.on('before'), c1 + 6, 46.7, Math.PI, LOW, 5.3, 1);

    // The chamber: a round dais of two steps at the far end, and hooks in the floor by the near wall.
    const g = r.on('chamber'), dx = g1 - 14.5; for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI, w = 2 * (12 - k * 1.6); g.put('box', GRAY, dx, k * 0.55, 43.5, { size: [w, 0.55 - i * 0.002, w * Math.tan(Math.PI / 24)], turn: a, shade: 0.5 + k * 0.08 }); }
    g.put('heavy-chair', 'wood', dx, 1.1, 43.5, { turn: -Q, shade: 0.7 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.put('box', IRON, g0 + 3 + i * 3, 0, 43.5 + s * 19.6, { size: [0.3, 0.5, 0.3], shade: 1.4 });
    for (const [x, z, t] of [[g0 + 12, 22, 0], [g0 + 34, 22, 0], [g0 + 12, 65, Math.PI], [g0 + 34, 65, Math.PI], [g1, 36, Q + Math.PI], [g1, 51, Q + Math.PI]] as const) sconce(r, g, x, z, t, LOW, 7, 2.6);
    for (const [x, z] of [[g0 + 4, 27], [g0 + 6.4, 25.6], [g1 - 4, 62]] as const) g.put('barrel', 'wood', x, 0, z, { shade: 0.8 }); g.put('crates', 'wood', g1 - 7, 0, 25.5, { shade: 0.8 }).put('common:rubble', EARTH, g0 + 5, 0, 61, { size: [7, 2.4, 5], shade: 0.55 });

    // Taim's men keep watch here while it lasts.
    const when = 'black-tower-watch'; r.who('fork', 'black-tower/dedicated', 'stand', X - 4, 46.5, 2.4, { when }).who('cells', 'black-tower/ashaman', 'proud', c0 + 3, 41.4, -0.9, { when }).who('before', 'black-tower/dedicated', 'stand', c1 + 9.8, 41.6, 0.9, { when }).who('chamber', 'black-tower/ashaman', 'listen', g0 + 16, 27.5, -0.7, { when }).who('chamber', 'black-tower/ashaman', 'talk', g0 + 19, 28.6, 1.9, { when }); r.goes('chamber', 'black-tower/dedicated', 'walk', [[g0 + 5, 47, 8], [g0 + 15, 58], [g0 + 29, 60, 8]], { when });
  },
};
