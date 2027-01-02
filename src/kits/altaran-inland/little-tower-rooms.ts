// The rooms of the Little Tower. docs/ROOMS.md explains the format.
//
// From the books: the common room where sisters work at tables that don't match, set in careful rows; plaster with the laths
// showing and hearths short of stones; the patched stair of unpainted wood; the kitchen corridor and the back door; the chamber with beetle-eaten
// panels where the six meet, later the Amyrlin's study; the private dining room with its narrow table; the tiny room with two beds one over
// the other; the Amyrlin's bedroom with the best that Salidar could find; and the night when the Hall sits in the great room, by the
// lamps on its four mantels. Which room lies where is ours.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { at } from '../../story/when';
import type { Raise } from '../format';
import type { Inside, Rooms, Span } from '../rooms';
import { bare, bed, boards, candle, casement, CLAY, fire, flags, holed, holedAbove, IRON, lamp, LINEN, overhead, papers, PEWTER, plaster, Q, rough, shut, TO, wash } from './room-things';

/** When the sisters move in, the night of the Hall, the first morning of the new Amyrlin, and the day they march. */
const MENDED = at('TFoH', 27), HALL = at('LoC', 35), RAISED = at('LoC', 36), LEFT = at('LoC', 52);
/** A soft red. */
const ROSE: Mat = `roof|${Biome.Rock}`;
const LOW: Span = [1, 11.6], TALL: Span = [1, 24], UP: Span = [13, 24], BACK = 6.5, FRONT = 61.5, SIDE = 29, WALL = 27.5;
/** The seven Ajahs in the order in which their colors run down the Amyrlin's chair. */
const AJAHS: readonly (readonly [Mat, number])[] = [[`leaf|${Biome.Steppe}`, 1.3], ['sail|blue', 1], ['sail|green', 1], [LINEN, 1], [`stone|${Biome.Ice}`, 0.9], [`wood|${Biome.Rock}`, 0.8], ['sail|red', 1]];

export const inside: Inside = {
  opens: MENDED, turns: [MENDED, HALL, RAISED, LEFT],
  says: [
    { what: 'What was the common room is full of tables, none like the next, in careful rows. Sisters read and write at them and send people running.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }, { book: 'LoC', ch: 29 }] },
    { what: 'The plaster has holes that show the laths, and stones are missing from the cold hearths.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }, { book: 'LoC', ch: 29 }] },
    { what: 'A rickety stair with a railing of unpainted wood leads up to a corridor and a tiny room with two beds, one built over the other.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }] },
    { what: 'A chamber beside the great room has panels that beetles have been at. Sheriam’s circle meets there, on a silk carpet and chairs that don’t match.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }, { book: 'LoC', ch: 15 }] },
    { what: 'A long chamber was the private dining room. A narrow table stands near one wall, with chairs behind it.', basis: 'book', src: [{ book: 'LoC', ch: 30 }] },
    { what: 'For one night the tables are gone. Nine chairs stand along either side and lamps burn on all four mantels, on the stairs and on the railed walk above.', basis: 'book', src: [{ book: 'LoC', ch: 35 }] },
    { what: 'Afterwards one bedroom has lace at its windows, a mirror in a silver frame and a stand-mirror with all its gilding.', basis: 'book', src: [{ book: 'LoC', ch: 36 }] },
    { what: 'The chamber with the worm-eaten panels is the study that opens off the great room.', basis: 'inferred', src: [{ book: 'LoC', ch: 15 }, { book: 'LoC', ch: 36 }], why: 'Both are near the common room and have two windows and such panels.' },
    { what: 'Which room lies beside which, how large they are, the kitchen, the Sitters’ room, and all that the sisters left behind them.', basis: 'guess', why: 'The books say little of where the rooms are.' },
  ],
  build(r, now) {
    const used = now >= MENDED && now < LEFT, night = now >= HALL && now < RAISED, amyrlin = now >= RAISED;
    r.room({ id: 'common', name: 'The great room', x: [-WALL, WALL], z: [27.5, 60], y: TALL, floor: boards, walls: plaster, ceiling: overhead });
    r.room({ id: 'dining', name: 'The private dining room', x: [-WALL, -17.5], z: [8, 27], y: LOW, floor: boards, walls: plaster, ceiling: overhead });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-17, -3.3], z: [8, 27], y: LOW, floor: flags, walls: plaster, ceiling: overhead });
    r.room({ id: 'passage', name: 'The way to the kitchen', x: [-2.8, 2.4], z: [8, 27], y: LOW, floor: flags, walls: plaster, ceiling: overhead });
    r.room({ id: 'study', name: 'The chamber with the eaten panels', x: [2.9, 15], z: [8, 27], y: LOW, floor: boards, walls: { ...bare, shade: 0.72 }, ceiling: overhead });
    r.room({ id: 'sitters', name: 'A room with a battered table', x: [15.5, WALL], z: [8, 27], y: LOW, floor: boards, walls: plaster, ceiling: overhead });
    r.room({ id: 'corridor', name: 'The upstairs corridor', x: [-WALL, WALL], z: [22, 27], y: UP, floor: rough, walls: plaster, ceiling: overhead });
    r.room({ id: 'sister', name: 'A sister’s room', x: [-WALL, -13.5], z: [8, 21.5], y: UP, floor: rough, walls: plaster, ceiling: overhead });
    r.room({ id: 'bunks', name: 'A tiny room', x: [0, 7.5], z: [8, 21.5], y: UP, floor: rough, walls: plaster, ceiling: overhead });
    r.room({ id: 'bedroom', name: 'The best bedroom', x: [8, WALL], z: [8, 21.5], y: UP, floor: boards, walls: plaster, ceiling: overhead });

    const leaf = { part: 'door-leaf', mat: 'wood', shade: 1.1, out: 0.3 } as const;
    r.door({ at: [0, FRONT], turn: 0, w: 4.1, h: 7.55, y: 1, out: 0.97, mat: 'wood', shade: 0.9, trim: 'wood', leaf: { ...leaf, size: [4.1, 7.55] } });
    r.door({ at: [-0.8, BACK], turn: Math.PI, w: 3.5, h: 7, y: 1, out: 0.9, mat: 'wood', shade: 0.9, trim: 'wood', leaf });
    const way = (x: number, z: number, turn = 0, y = 1) => r.door({ at: [x, z], turn, w: 3.5, h: 7.1, y, mat: 'wood', trim: 'wood' });
    way(-20.5, 27.25); way(-0.8, 27.25); way(5.5, 27.25); way(24.6, 27.25); way(-3.05, 13.5, Q);
    way(-0.8, 27.25, 0, 13); way(-20.5, 21.75, 0, 13); way(4, 21.75, 0, 13); way(12, 21.75, 0, 13);
    for (const x of [-21.5, -10.5, 10.5, 21.5]) casement(r, x, FRONT, 0, 4); for (const x of [-21.5, -10.5, 0, 10.5, 21.5]) casement(r, x, FRONT, 0, 16);
    for (const x of [-21.5, -12.5, -6, 6.8, 12.2, 21.5]) casement(r, x, BACK, Math.PI, 4); for (const x of [-20.5, 4, 13.5, 22]) casement(r, x, BACK, Math.PI, 16);
    casement(r, -SIDE, 51, Q, 4); casement(r, -SIDE, 16, Q, 4); casement(r, SIDE, 16, -Q, 4);
    for (const z of [51, 41, 16]) { casement(r, -SIDE, z, Q, 16); casement(r, SIDE, z, -Q, 16); }

    r.climb({ x: [-WALL, -23.5], z: [31.9, 49], y: [1, 13], up: '-z', mat: 'wood', shade: 1.2, thick: 1 });
    r.climb({ x: [-WALL, WALL], z: [27.5, 31.9], y: [13, 13], up: '+x', mat: 'wood', shade: 1.15, thick: 1, smooth: true });
    great(r, used, night); kitchen(r, used); chambers(r, used, amyrlin); upstairs(r, used, amyrlin);
  },
};

/** A great hearth that has lost some of its stones. */
const cold = (b: Raise, x: number, z: number, turn: number, seed: number) => {
  const at = b.from(x, 0, z, turn); at.put('great-hearth', 'stone', 0, 0, 0, { size: [12.8, 9, 3.1], shade: 0.85 });
  for (let i = 0; i < 4; i++) at.put('box', DARK, -5.4 + ((i * 37 + seed * 17) % 11), i % 2 ? 5.9 + 0.5 * i : 1.4 + 0.8 * i, i % 2 ? 1.9 : 2.86, { size: [0.9, 0.45, 0.16], shade: 0.35 });
  return at;
};
function great(r: Rooms, used: boolean, night: boolean) {
  const b = r.on('common'), floor = TALL[0], front = b.from(0, 0, 60, TO.front), west = b.from(-WALL, 0, 0, TO.west), east = b.from(WALL, 0, 0, TO.east), back = b.from(0, 0, 27.5, TO.back);
  const hearths = [[WALL, 52, TO.east], [WALL, 36, TO.east], [15.5, 27.5, TO.back], [-10, 27.5, TO.back]] as const;
  hearths.forEach(([x, z, turn], i) => {
    const at = cold(b, x, z, turn, i);
    if (night) for (const u of [-4.6, -1.6, 1.6, 4.6]) { lamp(r, at, u, 5.45, 1.6, floor, { lit: false, mat: (i + u) % 2 > 0 ? 'metal' : IRON, k: 0.9 + 0.1 * (i % 3) }); at.put('lamp-glass', 'glow', u, 6.05, 1.6); }
    if (night) r.light(x - 4.4 * Math.sin(turn), floor + 6.6, z + 4.4 * Math.cos(turn), 2.2);
  });
  for (const x of [-18, -6, 6, 18]) b.put('box', 'wood', x, 22, 43.75, { size: [0.9, 1, 32.5], shade: 0.75 });
  holedAbove(b, 23, [[-12, 50, 1.3], [1.5, 36, 1.6], [12.5, 55, 1], [22, 42, 1.2], [-21, 34, 1.1]]);
  holed(front, [[16, 9.6, 1.4], [-5.6, 2.2, 0.9], [-16.2, 17.5, 1.2]]); holed(west, [[55.6, 9.5, 1.2], [45.5, 17, 1]]); holed(east, [[-44, 13.5, 1.5], [-58, 12.6, 0.8]]); holed(back, [[2.6, 8.4, 0.6], [20, 15.6, 1.1], [-12, 18, 1.3]]);
  // The stair, and the railed walk along the wall.
  for (const i of [0, 1]) b.from(-23.6, 6 * i, 49 - 4.275 - 8.55 * i, -Q).put('cobbled-rail', 'wood', 0, 0, 0, { shade: 1.25 });
  for (let i = 0; i < 8; i++) b.from(-20.2 + i * 6.36, 12, 31.7).put('balustrade', 'wood', 0, 0, 0, { size: [6.36], shade: i % 3 ? 1.15 : 1.35 });
  if (night) {
    // The Hall sits: three chairs for each Ajah, and at the far end the chair of the Amyrlin on a low box.
    for (const s of [-1, 1]) for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) b.put(k === 1 ? 'chair' : (a + k) % 2 ? 'high-chair' : 'chair', 'wood', s * 13, 0, 40 + a * 6.6 + k * 1.95, { turn: s > 0 ? Q : -Q, shade: 0.9 + 0.12 * ((a + k) % 3), size: [1.55 * 1.05] });
    b.put('box', 'wood', 2.6, 0, 35.6, { size: [5, 0.75, 4.4], shade: 1.15 });
    const seat = b.from(2.6, 0.75, 35.2); seat.put('high-chair', LINEN, 0, 0, 0, { size: [2.7, 5.4, 2.4] });
    AJAHS.forEach(([dye, tone], i) => { const y = 0.3 + i * 0.66; for (const s of [-1, 1]) seat.put('box', dye, s * 1.22, y, -0.92, { size: [0.32, 0.62, 0.34], shade: tone }); seat.put('box', dye, -0.96 + i * 0.32, 1.9, 0.42, { size: [0.3, 0.05, 1.1], shade: tone }); });
    for (const [x, z] of [[-20.8, 57.8], [25, 58.6], [25.4, 44], [-20.4, 33.8]]) { b.put('box', 'metal', x, 0, z, { size: [0.28, 6, 0.28] }).put('box', 'metal', x, 0, z, { size: [1.5, 0.3, 1.5] }).put('box', PEWTER, x, 5.2, z, { size: [2.2, 1.6, 0.1], turn: Math.atan2(x - 2, -(z - 45)) + Math.PI, shade: 1.3 }); for (const k of [-0.7, 0, 0.7]) b.put('candle-flame', 'glow', x + k, 6.1, z - Math.sign(z - 45) * 0.5); r.light(x - Math.sign(x) * 2, floor + 6.6, z - Math.sign(z - 45) * 1.5, 1.6); }
    for (const u of [0.12, 0.45, 0.8]) { const z = 49 - 17.1 * u, y = 12 * u; b.put('lamp-glass', 'glow', -26.6, y + 1.1, z).put('oil-lamp', IRON, -26.6, y + 0.45, z); r.light(-25, floor + y + 2.6, z, 0.5); }
    for (const x of [-14, -4, 6, 16]) { b.put('lamp-glass', 'glow', x, 12.7, 31).put('oil-lamp', 'metal', x, 12.05, 31); r.light(x, floor + 14, 32.6, 0.6); }
    return;
  }
  // Tables of every sort, in rows that somebody has measured.
  const rows = [37.8, 45.8, 53.4], lamps: readonly Mat[] = ['metal', IRON, CLAY, 'metal', 'whitestone', PEWTER];
  [-15.6, -7.2, 6.4, 15.2].forEach((x, i) => rows.forEach((z, j) => {
    const n = i * 3 + j, round = n % 5 === 3, low = n % 4 === 1, h = round ? 2.5 : 2.55, top = low ? 2.7 : h;
    if (round) b.put('round-table', 'wood', x, 0, z, { size: [4.1, undefined, 4.1], shade: 0.95 + 0.1 * (n % 3) });
    else if (low) b.put('box', 'wood', x, 0, z + 0.9, { size: [4.9, 2.5, 0.2], shade: 0.9 }).put('box', 'wood', x, 2.5, z, { size: [5.4, 0.2, 2.6], shade: 1.1 }).put('box', 'wood', x - 2.2, 0, z - 0.2, { size: [0.2, 2.5, 2], shade: 0.85 }).put('box', 'wood', x + 2.2, 0, z - 0.2, { size: [0.2, 2.5, 2], shade: 0.85 });
    else b.put('trestle-table', 'wood', x, 0, z, { size: [5.6 + (n % 3) * 0.5, undefined, 2.5], shade: 0.9 + 0.12 * (n % 4) });
    b.put(n % 3 ? 'chair' : 'stool', 'wood', x + 0.3, 0, z - 2.1, { turn: 0.15 * ((n % 3) - 1), shade: 0.9 + 0.1 * (n % 3) });
    if (!used) return;
    papers(b, x, top, z, 3); if (n % 2) b.put('open-book', LINEN, x - 1.1, top, z - 0.3, { turn: 0.2 }); else b.put('books', n % 4 ? 'sail|navy' : DARK, x + 1.5, top, z + 0.6, { shade: 0.8 });
    if (n % 2) lamp(r, b, x + 1.7, top, z + 0.5, floor, { mat: lamps[n % 6], k: 0.85 + 0.12 * (n % 4) }); else candle(r, b, x - 1.5, top, z + 0.5, floor, true, 0.45);
    b.put('jar', n % 3 ? CLAY : DARK, x - 0.4, top, z + 0.9, { size: [0.3, 0.35, 0.3] });
  }));
  for (const x of [-6, 6.2, 16]) front.put('long-bench', 'wood', x, 0, 0.8, { shade: 0.9 });
  if (used) { front.put('pegs', 'wood', 16, 6.2, 0).put('hung-cloth', `leaf|${Biome.Forest}`, 16.6, 2.3, 0.15, { shade: 0.8 }).put('hung-cloth', 'sail|navy', 15, 2.3, 0.15, { shade: 0.7 }); }
}

function kitchen(r: Rooms, used: boolean) {
  const floor = LOW[0], p = r.on('passage'), b = r.on('kitchen'), west = b.from(-17, 0, 0, TO.west), inner = b.from(0, 0, 27, TO.front);
  if (used) lamp(r, p, 1.5, 3.2, 20, floor, { mat: IRON }); p.from(2.4, 0, 0, TO.east).put('shelves', 'wood', 20, 0, 0, { size: [5, 3.1], shade: 0.95 });
  holed(p.from(-2.8, 0, 0, TO.west), [[20, 5.2, 1.1]]);
  const hearth = west.from(18.5, 0, 0); hearth.put('small-hearth', 'stone', 0, 0, 0, { size: [6.8, 9.8, 2.4], shade: 0.85 });
  if (used) { fire(r, hearth, [-13.4, floor + 2, 18.5], 2); hearth.put('kettle', IRON, 0, 1.7, 1.5, { shade: 1.2, size: [1.4, 1.35, 1.1] }); }
  b.put('trestle-table', 'wood', -9.4, 0, 15.6, { size: [8, 2.7, 3.2], turn: Q, shade: 1.1 });
  inner.put('shelves', 'wood', 12.5, 0, 0).put('barrel', 'wood', 6, 0, 1.4, { shade: 1.05 }).put('barrel', 'wood', 8.6, 0, 1.5, { shade: 0.9 });
  b.from(0, 0, 8, TO.back).put('barrel', 'wood', -15.4, 0, 1.4).put('dresser', 'wood', -9.3, 0, 0, { size: [4.4, 6], shade: 0.95 });
  if (!used) return;
  b.put('loaf', CLAY, -9.2, 2.7, 13.4).put('loaf', CLAY, -10.1, 2.7, 14.3, { turn: 0.6 }).put('bowl', 'whitestone', -9.4, 2.7, 16.4, { size: [1, 0.45, 1] }).put('crock', 'whitestone', -10.2, 2.7, 18, { shade: 0.85 }).put('mug', PEWTER, -8.6, 2.7, 17.7);
  for (let i = 0; i < 9; i++) inner.put('crock', i % 2 ? CLAY : 'whitestone', 10.9 + (i % 3) * 1.5, 0.2 + Math.floor(i / 3) * 1.5, 0.55, { size: [0.85, 1, 0.85], shade: 0.8 });
  for (const [x, z] of [[-13, 11], [-6.2, 24]]) b.put('hung-herbs', `leaf|${Biome.Steppe}`, x, 9.3, z, { shade: 0.9 });
  lamp(r, b, -8.6, 2.7, 19.1, floor, { strength: 0.9 });
}

function chambers(r: Rooms, used: boolean, amyrlin: boolean) {
  const floor = LOW[0], d = r.on('dining'), s = r.on('study'), t = r.on('sitters');
  // Chairs in a line behind a narrow table, like a magistrate's bench.
  d.put('trestle-table', 'wood', -24.2, 0, 17, { size: [9, undefined, 2.3], turn: Q, shade: 1 });
  for (let i = 0; i < 6; i++) d.put(i % 3 === 1 ? 'high-chair' : 'chair', 'wood', -26.3, 0, 12.2 + i * 1.95, { turn: -Q, size: [1.55 * 1.12], shade: 0.85 + 0.1 * (i % 4) });
  d.put('round-table', 'wood', -19.2, 0, 10, { size: [2.7, undefined, 2.7] }); if (used) { lamp(r, d, -19.2, 2.5, 10, floor, { strength: 1 }); candle(r, d, -24.2, 2.55, 20.5, floor); papers(d, -24.2, 2.55, 15, 2); }
  holedAbove(d, 10.6, [[-22, 13, 1.2], [-20, 23, 0.9]]); holed(d.from(-17.5, 0, 0, TO.east), [[-16.5, 4, 1.3]]);

  s.put('floor-rug', amyrlin ? ROSE : 'sail|red', 9, 0, amyrlin ? 17.6 : 18, { size: amyrlin ? [5, undefined, 7] : [9, undefined, 9], shade: 0.85 });
  for (let i = 0; i < 16; i++) { const e = s.from(i % 2 ? 2.9 : 15, 0, 0, i % 2 ? TO.west : TO.east); e.put('box', DARK, (i % 2 ? 1 : -1) * (10 + ((i * 5) % 15)), 1.2 + ((i * 29) % 80) / 11, 0, { size: [0.5 + 0.1 * (i % 4), 0.12, 0.05], shade: 0.35, turn: 0 }); } // the beetles' galleries
  if (amyrlin) {
    s.put('trestle-table', 'wood', 9, 0, 14, { size: [5.6, undefined, 2.5], shade: 1.15 }).put('high-chair', 'wood', 9, 0, 11.4, { shade: 1.05 });
    for (const x of [7, 11]) s.put('chair', 'wood', x, 0, 18.6, { turn: Math.PI, shade: x > 9 ? 0.85 : 1.1 });
    if (used) { s.put('box', 'sail|green', 9, 2.1, 11.5, { size: [1.5, 0.3, 1.4] }); papers(s, 8.4, 2.55, 14, 2); lamp(r, s, 11, 2.55, 13.7, floor, { strength: 1.1 }); }
  } else {
    // Six chairs in half a ring, for those who stand before them.
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.06 + (0.88 * i) / 5); s.put(i % 2 ? 'high-chair' : 'chair', 'wood', 9 - 4.3 * Math.cos(a), 0, 16.4 - 4 * Math.sin(a) + 1, { turn: (a - Q) * -1 * -1, shade: 0.85 + 0.12 * (i % 3) }); }
    s.from(15, 0, 0, TO.east).put('trestle-table', 'wood', -22.4, 0, 1.5, { size: [6, undefined, 2.4], shade: 1 }); if (used) { papers(s, 13.5, 2.55, 21.5, 3); s.put('chest', 'metal', 13.5, 2.55, 24, { size: [1.9, 1.1, 1], turn: Q }); lamp(r, s, 13.4, 2.55, 20.3, floor, { strength: 1.1 }); }
  }
  if (used) for (const x of [6.8, 12.2]) s.from(0, 0, 8, TO.back).put('curtains', `sail|${Biome.City}`, x, 2.2, 0.1, { size: [4.9, 5] });

  // A table that was ornate once, with the Sitters' papers all over it.
  t.put('trestle-table', `wood|${Biome.Rock}`, 21.5, 0, 16.5, { size: [7.4, undefined, 3.4], shade: 1.1 });
  for (const [x, z, turn] of [[19.6, 13.8, 0.1], [23.4, 13.7, -0.15], [21, 19.6, 3.1]]) t.put('chair', 'wood', x, 0, z, { turn, shade: 0.9 + 0.1 * (x % 2) });
  if (used) { papers(t, 20, 2.55, 16.4, 4); papers(t, 23, 2.55, 16.8, 4); for (const x of [19, 21.4, 24]) t.put('jar', DARK, x, 2.55, 17.6, { size: [0.3, 0.35, 0.3] }); lamp(r, t, 21.7, 2.55, 16.6, floor, { mat: CLAY, k: 1.15, strength: 1 }); }
  holedAbove(t, 10.6, [[19, 24, 1], [25.3, 12, 1.2]]);
}

function upstairs(r: Rooms, used: boolean, amyrlin: boolean) {
  const floor = UP[0], c = r.on('corridor'), s = r.on('sister'), k = r.on('bunks'), m = r.on('bedroom');
  shut(c, -7, 22, TO.back); shut(c, 22, 22, TO.back); c.from(WALL, 0, 0, TO.east); shut(c, WALL, 24.5, TO.east);
  for (const x of [-14, 10]) { const w = c.from(x, 0, 27, TO.front); w.put('box', 'wood', 0, 4.6, 0.4, { size: [1, 0.15, 0.8] }); candle(r, w, 0, 4.75, 0.4, floor, false); if (used) { w.put('candle-flame', 'glow', 0, 5.55, 0.4); r.light(x, floor + 6, 25.6, 0.7); } }
  holed(c.from(0, 0, 22, TO.back), [[-13.6, 5, 1.2], [17, 2, 1]]); holedAbove(c, 11, [[-4, 24.6, 1], [16, 24.4, 1.1]]);

  // A sister's own room, with what she could get.
  bed(s, -25.6, 16.8, Math.PI, 'sail|blue', 3.3); s.put('floor-rug', 'sail|blue', -20, 0, 15, { size: [5, undefined, 4], shade: 0.7 });
  s.from(0, 0, 8, TO.back).put('chest', 'wood', -25.6, 0, 1, { size: [3.2] }); wash(s.from(-13.5, 0, 0, TO.east), -11.4);
  s.put('round-table', 'wood', -16, 0, 17.8, { size: [2.7, undefined, 2.7] }).put('high-chair', 'wood', -18.8, 0, 18, { turn: -Q, shade: 1.05 }).put('chair', 'wood', -16.2, 0, 15, { turn: 0 });
  if (used) { lamp(r, s, -16, 2.5, 17.8, floor, { strength: 1 }); s.put('mug', PEWTER, -16.7, 2.5, 18.3).put('mug', PEWTER, -15.4, 2.5, 17.2, { turn: 2 }); }

  // Two beds on the wall, one over the other, a stool, and a washstand on a brick.
  const wall = k.from(0, 0, 0, TO.west), cot = (y: number, dye: Mat) => wall.put('box', 'wood', 12.2, y, 1.3, { size: [6.4, 0.3, 2.6], shade: 1.15 }).put('box', 'wood', 12.2, y + 0.2, 2.6, { size: [6.4, 0.55, 0.16], shade: 1.25 }).from(12.2, y + 0.3, 1.3, Q).put('bedding', LINEN, 0, 0, 0, { size: [2.4, 0.8, 6.2], shade: 0.85 }).put('comforter', dye, 0, 0, -0.9 * -1, { size: [2.5, 0.95, 4.2], shade: 0.75 });
  cot(1.1, CLAY); cot(5, `sail|${Biome.Hills}`); for (const x of [9, 15.4]) wall.put('box', 'wood', x, 0, 2.5, { size: [0.3, 6.4, 0.3], shade: 1.1 });
  k.put('stool', 'wood', 5.4, 0, 14.6); wash(k.from(7.5, 0, 0, TO.east), -10.6); k.from(7.5, 0, 0, TO.east).put('pegs', 'wood', -18, 5.2, 0, { size: [3] });
  holedAbove(k, 11, [[4, 16, 1.1]]); holed(k.from(0, 0, 21.5, TO.front), [[-1.3, 8.2, 0.7]]); if (used) { candle(r, k, 6.7, 2.66, 11.6, floor, true, 0.5); k.from(7.5, 0, 0, TO.east).put('hung-cloth', LINEN, -17.4, 1.5, 0.1, { size: [1.4, 3.7] }); }

  // The best that Salidar had to offer: nothing matches here either.
  const bm = m.from(22.6, 0, 17.6, Math.PI); bm.put('four-poster', 'wood', 0, 0, 0, { shade: 1.15 }).put('bedding', LINEN, 0, 1.1, 0.05).put('comforter', amyrlin ? ROSE : CLAY, 0, 0.95, 1.05, { shade: amyrlin ? 1 : 0.8 });
  const mb = m.from(0, 0, 8, TO.back), me = m.from(WALL, 0, 0, TO.east); wash(mb, 17.8); m.from(8, 0, 0, TO.west).put('dresser', 'wood', 11.5, 0, 0, { size: [4.3, 7.4], shade: 0.85 });
  m.put('high-chair', amyrlin ? 'sail|green' : 'wood', 15.4, 0, 17.8, { turn: 2.5, size: [2.6, undefined, 2.4] });
  if (amyrlin) {
    for (const x of [13.5, 22]) mb.put('curtains', LINEN, x, 2.1, 0.1, { size: [4.9, 5.2], shade: 1.05 }); me.put('curtains', LINEN, -16, 2.1, 0.1, { size: [4.9, 5.2], shade: 1.05 });
    m.from(9.6, 0, 20, -Q - 0.75).put('box', 'glow', 0, 0.5, 0, { size: [2.5, 5.7, 0.16], shade: 0.35 }).put('box', PEWTER, 0, 0.7, 0.12, { size: [2.1, 5.3, 0.06], shade: 1.5 }); // a stand-mirror in its gilding
    m.put('floor-rug', 'sail|red', 15.6, 0, 13.4, { size: [7, undefined, 5], shade: 0.8 });
    me.put('trestle-table', 'wood', -10.4, 0, 1.1, { size: [4.9, undefined, 2.1] }).put('box', PEWTER, -10.4, 3.3, 0.1, { size: [1.8, 2.4, 0.14], shade: 1.4 });
  } else me.put('chest', 'wood', -10.6, 0, 1, { shade: 0.95 });
  if (used) { m.put('round-table', 'wood', 18, 0, 20, { size: [2.7, undefined, 2.7] }); lamp(r, m, 18, 2.5, 20, floor, { strength: 1.3 }); }
  holedAbove(m, 11, [[12, 12, 0.8]]);
}
