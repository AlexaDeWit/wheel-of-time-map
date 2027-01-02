// The rest of Salidar: the two other old inns, the kitchens in the open, the yard where the washing is done, a stable, and two
// small houses that one can go into. src/layers/settlements/salidar.ts lays out the village with them.
import { Biome } from '../../contracts';
import { GROUND, THATCH } from '../../layers/settlements/kits';
import { at } from '../../story/when';
import { signs, type Building, type Raise } from '../format';
import type { Inside, Span } from '../rooms';
import { stable, stoneWalls, thatched, thatchers } from './little-tower';
import { bed, boards, candle, casement, CLAY, holed, holedAbove, IRON, lamp, LINEN, overhead, plaster, Q, rough, shut, TO, wash } from './room-things';

/** When the sisters come, and when they march. */
const COME = at('TFoH', 27), GONE = at('LoC', 52);
/** What is there only while the sisters are. */
const when = 'salidar-folk', EARTH = `road|${Biome.Hills}` as const;
const SIZES = { what: 'All sizes, and what stands where.', basis: 'guess', why: 'The books give none.' } as const;
/** A great kettle, over a fire or turned over nothing. */
function kettle(b: Raise, x: number, z: number, k = 1, lit = true) {
  b.put('great-kettle', IRON, x, 0, z, { size: [5.9 * k, 4.35 * k, 4.9 * k], turn: b.rng() * 3, shade: 1.25, when });
  if (lit) { b.put('box', 'wood', x, 0.05, z, { size: [3.4, 0.4, 0.5], turn: 0.5, shade: 0.5, when }).put('box', 'wood', x, 0.1, z, { size: [3.4, 0.4, 0.5], turn: -0.8, shade: 0.5, when }); for (const t of [0, 1.1, 2.2]) b.put('flames', 'glow', x, 0.2, z, { size: [3, 1.7, 0.9], turn: t, shade: 0.9, when, seen: 2 }); }
  else b.put('box', `wood|${Biome.BlastedLands}`, x, 0, z, { size: [3.6, 0.12, 3.2], shade: 0.7, when });
}

export const oldInn: Building = {
  id: 'salidar-old-inn', name: 'One of Salidar’s old inns', place: 'salidar', ground: [84, 100],
  sign: { what: 'An old board with nothing left on it.', basis: 'guess', why: 'The Little Tower’s board has bleached, and these have hung in the same weather.' },
  says: [
    { what: 'Two more old inns stand in Salidar, cubes of stone like the Little Tower but smaller.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }, { book: 'LoC', ch: 'prologue' }] },
    { what: 'Men in shirtsleeves were laying new thatch on all three when Siuan rode in.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
    SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [82, 0.1, 96], seen: 0 });
    const W = 46, D = 44, F = 11.5, H = 3 * F, rise = 28, s = stoneWalls(b, W, D, 3, F, {});
    b.put('body', 'stone', 0, 0, 0, { size: [W, H, D], seen: 0 });
    thatched(b, { w: W, deep: D, rise, up: H, bare: [1, 3] });
    for (const k of ['front', 'back', 'left', 'right'] as const) for (let f = 0; f < 3; f++) for (const x of [-15.5, -5.2, 5.2, 15.5]) { if (!f && (k === 'front' || k === 'back') && Math.abs(x) < 6) continue; s[k].put('window', 'wood', x, f * F + 3.8, 0.3, { size: [5, 4.6, undefined], shade: 1.1 }); }
    s.front.put('door', 'wood', 0, 0.7, 0.3, { size: [5.4, 8.6, undefined], shade: 1.2 }).put('steps', 'stone', 0, -0.3, 0.3); s.back.put('door', 'wood', 0, 0.7, 0.3).put('steps', 'stone', 0, -0.3, 0.3);
    for (const x of [-20, 20]) b.put('chimney', 'stone', x, H + 15, -3, { size: [4.8, 18, 4.2], seen: 0 });
    for (const x of [-14, 14]) s.front.put('hitch-post', 'stone', x, 0, 9); s.front.put('bench', 'wood', 10, 0, 1.8).put('barrel', 'wood', -6, 0, 1.8); s.back.put('firewood', 'wood', -12, 0, 1.2);
    signs(s.front, 0, 10.4, [], 'wood');
    thatchers(s.right, -2, H + 2);
  },
};

export const kitchens: Building = {
  id: 'salidar-kitchens', name: 'The kitchens in the open', place: 'salidar', ground: [84, 66], sign: null,
  says: [
    { what: 'Salidar feeds everybody from kitchens that all share. Kettles as large as a grown sheep stand on fires in a fenced yard, beside an alley full of withered weeds.', basis: 'book', src: [{ book: 'LoC', ch: 8 }, { book: 'LoC', ch: 15 }] },
    { what: 'Whoever has displeased a sister scrubs the kettles here.', basis: 'book', src: [{ book: 'LoC', ch: 15 }] },
    SIZES,
  ],
  build(b) {
    const W = 78, D = 58, s = b.walls(W, D);
    b.put('yard', GROUND, 0, 0, 0, { size: [82, 0.1, 62], seen: 0 }).put('yard', EARTH, 0, 0.06, 0, { size: [W - 4, 0.1, D - 4], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) { const long = k === 'front' || k === 'back' ? W : D, n = Math.round(long / 9); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * long; if (k === 'front' && Math.abs(x - 13) < 6) continue; s[k].put('fence', 'wood', x, 0, 0, { size: [long / n, 4.1, undefined], shade: 0.9 + 0.2 * b.rng(), seen: 3, when }); } }
    for (const [x, z, k] of [[-28, -16, 1.2], [-14, -18, 1.3], [1, -16, 1.15], [-28, 2, 1.1], [-13, 0, 1.25]] as const) kettle(b, x, z, k);
    for (const [x, z] of [[26, -18], [31, -9]] as const) kettle(b, x, z, 1.2, false);
    for (const [x, z, t] of [[8, 8, 0.1], [22, 12, -0.15]] as const) { b.put('table', 'wood', x, 0, z, { turn: t, when }).put('crock', CLAY, x - 1.4, 2.6, z, { seen: 2, when }).put('bowl', 'whitestone', x + 0.6, 2.6, z, { size: [1, 0.45, 1], seen: 2, when }); }
    for (const [x, z] of [[14, -19], [17, -20.5], [34, 4]] as const) b.put('barrel', 'wood', x, 0, z, { when });
    b.put('firewood', 'wood', -22, 0, 22, { size: [11, 5.5, undefined], turn: Math.PI, when }).put('firewood', 'wood', -8, 0, 24, { size: [9, undefined, undefined], turn: Math.PI, when });
  },
};

export const washYard: Building = {
  id: 'salidar-wash-yard', name: 'The washing yard', place: 'salidar', ground: [84, 70], sign: null,
  says: [
    { what: 'Behind the Little Tower’s stable an old stone wall rings a yard full of cold ashes. Trees have grown up in it and thrown it down in places.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }] },
    { what: 'Huge kettles stand along the wall, scrubbed clean of rust. Novices bend over washpots, and two kettles steam.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }] },
    SIZES,
  ],
  build(b) {
    const W = 72, D = 56, s = b.walls(W, D);
    b.put('yard', GROUND, 0, 0, 0, { size: [80, 0.1, 64], seen: 0 }).put('yard', EARTH, 0, 0.06, 0, { size: [W - 4, 0.1, D - 4], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const long = k === 'front' || k === 'back' ? W : D, n = Math.round(long / 8);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * long, down = (i * 5 + k.length) % 7;
        if (k === 'front' && i === 6) continue;
        if (down === 3) { s[k].put('rubble', 'stone', x, 0, 0.5, { size: [9, 2, 6], seen: 4, shade: 0.9 }).tree(x, -0.5, b.between(26, 38)); continue; }
        s[k].put('stone-wall', 'stone', x, 0, 0, { size: [long / n, down === 5 ? 3.4 : 5.2, undefined], shade: 0.95, seen: 0 });
      }
    }
    for (const [x, z, lit] of [[-10, -3, 1], [3, -6, 1], [-26, -20, 0], [-16, -21, 0], [-4, -21.5, 0], [10, -21, 0], [26, -20, 0], [-29, -7, 0]] as const) kettle(b, x, z, lit ? 1.25 : 1.1 + 0.1 * b.rng(), !!lit);
    for (const [x, z] of [[14, 2], [21, 4], [17, 11]] as const) b.put('barrel', 'wood', x, 0, z, { size: [2.4, 2.45, 2.4], shade: 1.1, when }).put('box', 'wood', x, 1.85, z, { size: [1.3, 1.6, 0.14], turn: b.rng() * 6, shade: 1.2, when });
    for (const z of [14, 21]) { for (const x of [-26, -4]) b.put('box', 'wood', x, 0, z, { size: [0.35, 7.5, 0.35], when }); b.put('box', IRON, -15, 7.2, z, { size: [22, 0.08, 0.08], seen: 2, when }); for (let i = 0; i < 5; i++) b.put('hung-cloth', LINEN, -23.5 + i * 4.3, 3.2, z, { size: [1.9, 4.2, undefined], shade: b.between(0.9, 1.05), seen: 3, when }); }
  },
};

export const walledStable: Building = {
  id: 'salidar-stable', name: 'A stable in Salidar', place: 'salidar', ground: [66, 84], sign: null,
  says: [
    { what: 'Salidar has five stables, all full to bursting. One has a yard with a stone wall, just large enough for six horses, and a door to its hayloft.', basis: 'book', src: [{ book: 'LoC', ch: 44 }] },
    { what: 'The banners that hang from its loft for some days are not shown.', basis: 'guess', why: 'They belong to the soldiers in red and white who sleep there.', src: [{ book: 'LoC', ch: 44 }] },
    SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [62, 0.1, 80], seen: 0 });
    stable(b.from(0, 0, 14), 48, 26, 12, { loft: true });
    for (const [x, z, t, long] of [[-24, -18, Q, 38], [24, -18, Q, 38], [-8, -37, 0, 32]] as const) { const w = b.from(x, 0, z, t), n = Math.round(long / 8); for (let i = 0; i < n; i++) w.put('stone-wall', 'stone', ((i + 0.5) / n - 0.5) * long, 0, 0, { size: [long / n, 5, undefined], seen: 0, shade: 0.95 }); }
    b.put('trough', 'stone', -17, 0, -14, { turn: Q }).put('barrel', 'wood', 18, 0, -4).put('firewood', 'wood', -12, 0, -33.6, { shade: 0.9 });
  },
};

// ---------- Two houses with rooms ----------
const TOP = 9.8, LOW: Span = [1, TOP];
function cottage(b: Raise, w: number, d: number, door: number, panes: Record<'front' | 'back' | 'left' | 'right', readonly number[]>, chimney: number) {
  const F = 11, rise = d * 0.8, s = stoneWalls(b, w, d, 1, F, { front: door });
  b.put('body', 'stone', 0, 0, 0, { size: [w, F, d], seen: 0 });
  b.roof('thatch', THATCH, { w, deep: d, rise, up: F }).gables('stone', { w, deep: d, rise, up: F });
  s.front.put('door-to-rooms', 'wood', door, 1, 0.3, { shade: 1.1 }).put('steps', 'stone', door, 0, 0.3, { size: [undefined, 1, undefined] });
  for (const k of ['front', 'back', 'left', 'right'] as const) for (const x of panes[k]) s[k].put('window', 'wood', x, 3.4, 0.3, { size: [5, 4.6, undefined], shade: 1.1 });
  b.put('chimney', 'stone', chimney, F + rise * 0.6, d * 0.08, { size: [undefined, rise * 0.4 + 5, undefined], shade: 0.95 });
  return s;
}
const leaf = { part: 'door-leaf', mat: 'wood', shade: 1.05, out: 0.3 } as const;

const crowded: Inside = {
  opens: COME,
  says: [
    { what: 'The room is tiny. Two narrow beds leave hardly any floor between them, and a small table with a tilt is wedged in the gap.', basis: 'book', src: [{ book: 'LoC', ch: 'prologue' }, { book: 'LoC', ch: 7 }] },
    { what: 'In the corner is a rickety washstand with a chipped pitcher. The yellowed plaster has holes that show the laths, and dresses hang on pegs.', basis: 'book', src: [{ book: 'LoC', ch: 7 }] },
    { what: 'The one window looks into an alley, and a few late wildflowers stand on the table in a vase with a broken neck.', basis: 'book', src: [{ book: 'LoC', ch: 7 }, { book: 'LoC', ch: 12 }] },
    { what: 'A cramped hallway without a window runs through the house. Many women sleep here, four of them in a room with two beds.', basis: 'book', src: [{ book: 'LoC', ch: 12 }, { book: 'LoC', ch: 14 }] },
    { what: 'How the rooms lie, and the front room.', basis: 'guess', why: 'Only the one room and the hallway are described.' },
  ],
  turns: [COME, GONE],
  build(r, now) {
    const used = now >= COME && now < GONE, floor = LOW[0];
    r.room({ id: 'hallway', name: 'A cramped hallway', x: [-2.1, 2.1], z: [-11.5, 11.5], y: LOW, floor: rough, walls: { mat: 'wood', lay: 'boards', shade: 0.9, size: 0.9 }, ceiling: overhead });
    r.room({ id: 'theirs', name: 'A tiny room', x: [-11, -2.6], z: [-11.5, -1.5], y: LOW, floor: rough, walls: { ...plaster, shade: 0.76 }, ceiling: overhead });
    r.room({ id: 'four', name: 'A room for four', x: [2.6, 17.5], z: [-11.5, -1], y: LOW, floor: rough, walls: plaster, ceiling: overhead });
    r.room({ id: 'front', name: 'The front room', x: [-17.5, -2.6], z: [-1, 11.5], y: LOW, floor: boards, walls: plaster, ceiling: overhead });
    r.door({ at: [0, 13], turn: 0, w: 3.4, h: 7, y: 1, out: 0.9, mat: 'wood', shade: 0.9, trim: 'wood', leaf });
    const way = (x: number, z: number) => r.door({ at: [x, z], turn: Q, w: 3.2, h: 6.8, y: 1, mat: 'wood', trim: 'wood' });
    way(-2.35, -3.6); way(2.35, -4); way(-2.35, 5);
    casement(r, -6.8, -13, Math.PI, 3.4); casement(r, 9, -13, Math.PI, 3.4); casement(r, -10, 13, 0, 3.4);
    const t = r.on('theirs'), f = r.on('four'), n = r.on('front'), h = r.on('hallway'), east = h.from(2.1, 0, 0, TO.east);
    shut(east, 5, 0, 0); 
    bed(t, -9.4, -8.2, 0, 'sail|blue', 2.7); bed(t, -4.2, -8.2, 0, 'sail|green', 2.7);
    t.put('box', 'wood', -6.8, 0, -10.4, { size: [0.3, 2.3, 0.3] }).put('box', 'wood', -6.8, 2.3, -10.4, { size: [1.8, 0.14, 1.9], shade: 1.1 }); wash(t.from(-11, 0, 0, TO.west), -3.1);
    holed(t.from(0, 0, -1.5, TO.front), [[8.6, 4.4, 0.9]]); holed(t.from(-11, 0, 0, TO.west), [[-8.5, 5, 1.1], [-4.6, 6.6, 0.6]]); holedAbove(t, TOP - 1, [[-7, -5, 1]]);
    t.from(-2.6, 0, 0, TO.east).put('pegs', 'wood', -8.3, 5.3, 0);
    for (const [x, z] of [[6, -8.3], [14.6, -8.3]] as const) bed(f, x, z, 0, CLAY, 3.9); wash(f.from(0, 0, -1, TO.front), -12); f.put('chest', 'wood', 10.3, 0, -10.4, { size: [3, 1.8] }); holedAbove(f, TOP - 1, [[11, -5, 1.3]]);
    for (const z of [1.2, 9.2]) bed(n, -15.9, z + 1.6, 0, z > 5 ? `sail|${Biome.Hills}` : 'sail|navy', 2.9); n.put('round-table', 'wood', -8, 0, 3, { size: [2.7, undefined, 2.7] }).put('stool', 'wood', -10.4, 0, 3).put('chair', 'wood', -7.6, 0, 0.6);
    if (!used) return;
    candle(r, t, -7.2, 2.44, -10.1, floor, true, 0.7); t.put('mug', CLAY, -6.3, 2.44, -10.8).put('jar', `roof|${Biome.Beach}`, -6.4, 2.44, -9.9, { size: [0.4, 0.6, 0.4], shade: 1.2 }).put('hung-herbs', 'sail|white', -6.4, 2.9, -9.9, { size: [0.5, 0.9, 0.5], turn: 1 });
    t.from(-2.6, 0, 0, TO.east).put('hung-cloth', LINEN, -9.2, 1.4, 0.1, { size: [1.5, 3.9] }).put('hung-cloth', LINEN, -7.6, 1.4, 0.1, { size: [1.5, 3.9], shade: 0.9 });
    candle(r, f, 10.3, 1.85, -10.4, floor, true, 0.5); candle(r, n, -8.2, 2.5, 3.2, floor, true, 0.5);
  },
};
export const crowdedHouse: Building = {
  id: 'nynaeves-house-salidar', name: 'A house full of sleepers', place: 'salidar', ground: [60, 58], sign: null, inside: crowded,
  says: [
    { what: 'One small house under thatch, cut up into sleeping rooms. Nynaeve and Elayne share the smallest.', basis: 'book', src: [{ book: 'LoC', ch: 'prologue' }, { book: 'LoC', ch: 7 }] },
    { what: 'A narrow alley runs behind it along a leaning fence, and from the window one can just see the back of the Little Tower.', basis: 'book', src: [{ book: 'LoC', ch: 'prologue' }, { book: 'LoC', ch: 12 }] },
    SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [56, 0.1, 54], seen: 0 });
    const s = cottage(b, 38, 26, 0, { front: [-10, 10], back: [-9, 6.8], left: [], right: [] }, 11);
    for (let i = 0; i < 5; i++) b.put('fence', 'wood', -18 + i * 9, 0, -20.5 - (i % 2) * 0.5, { turn: 0.07 * ((i % 3) - 1), size: [undefined, 4.5, undefined], shade: 0.8 + 0.1 * (i % 2), seen: 3 });
    s.front.put('barrel', 'wood', 5, 0, 1.8); s.right.put('firewood', 'wood', 2, 0, 1);
  },
};

const quiet: Inside = {
  opens: COME,
  says: [
    { what: 'The house has only two rooms, and its thick stone walls keep it cool.', basis: 'book', src: [{ book: 'LoC', ch: 29 }] },
    { what: 'The floor is swept clean under a red and gold carpet. Chairs and tables are well made, and no two are alike. A man sits reading by the window with his pipe.', basis: 'book', src: [{ book: 'LoC', ch: 29 }] },
    { what: 'What the second room is for, and where things stand.', basis: 'guess', why: 'Only the one room is described.' },
  ],
  turns: [COME, GONE],
  build(r, now) {
    const used = now >= COME && now < GONE, floor = LOW[0];
    r.room({ id: 'sitting', name: 'The front room', x: [-14.2, 3], z: [-9.2, 9.2], y: LOW, floor: boards, walls: plaster, ceiling: overhead });
    r.room({ id: 'sleeping', name: 'The bedroom', x: [3.6, 14.2], z: [-9.2, 9.2], y: LOW, floor: boards, walls: plaster, ceiling: overhead });
    r.door({ at: [-3, 11.5], turn: 0, w: 3.4, h: 7, y: 1, out: 0.9, mat: 'wood', shade: 0.9, trim: 'wood', leaf });
    r.door({ at: [3.3, 1], turn: Q, w: 3.4, h: 6.9, y: 1, mat: 'wood', trim: 'wood' });
    casement(r, -10.4, 11.5, 0, 3.4); casement(r, 9, 11.5, 0, 3.4); casement(r, -6, -11.5, Math.PI, 3.4);
    const b = r.on('sitting'), m = r.on('sleeping'), west = b.from(-14.2, 0, 0, TO.west);
    west.put('small-hearth', 'stone', -2, 0, 0, { size: [6.4, 8.7, undefined], shade: 0.9 });
    b.put('floor-rug', 'sail|red', -5.5, 0, 0.5, { size: [11, undefined, 8], shade: 0.9 }); for (const z of [-2.2, 3.2]) b.put('floor-rug', `roof|${Biome.Beach}`, -5.5, 0.03, z, { size: [9.6, undefined, 2.3] }); b.put('floor-rug', 'sail|red', -5.5, 0.06, 0.5, { size: [9, undefined, 6.8], shade: 0.95 });
    b.put('high-chair', 'wood', -10.6, 0, 5.2, { turn: -0.7 - Q, shade: 1.1 }).put('round-table', 'wood', -7.6, 0, 6.6, { size: [2.7, undefined, 2.7], shade: 0.9 }).put('trestle-table', 'wood', -5, 0, -6.6, { size: [6, undefined, 2.4], shade: 1.1 }).put('chair', 'wood', -6.2, 0, -4.2, { turn: Math.PI }).put('stool', 'wood', -3.2, 0, -4.4).put('chair', 'wood', 0.8, 0, -7.4, { turn: 0.5, shade: 1.2 });
    bed(m, 12, -4.8, 0, CLAY, 3.8); wash(m.from(0, 0, 9.2, TO.front), -5.9); m.from(14.2, 0, 0, TO.east).put('chest', 'wood', 4.5, 0, 1);
    if (!used) return;
    lamp(r, b, -7.5, 2.5, 6.7, floor, { strength: 1 }); b.put('open-book', LINEN, -8.3, 2.5, 6, { turn: 0.5 }).put('books', 'sail|navy', -4, 2.55, -6.8).put('mug', 'metal', -6.5, 2.55, -6.4).put('teapot', 'whitestone', -5.3, 2.55, -6.9); candle(r, b, -3, 2.55, -6.3, floor);
    candle(r, m, 12.9, 2.1, 4.5, floor);
  },
};
export const quietHouse: Building = {
  id: 'logains-house-salidar', name: 'Logain’s house', place: 'salidar', ground: [56, 46], sign: null, inside: quiet,
  says: [
    { what: 'Logain is kept in a small house under thatch on the edge of the village.', basis: 'book', src: [{ book: 'LoC', ch: 29 }] },
    SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [52, 0.1, 42], seen: 0 });
    const s = cottage(b, 32, 23, -3, { front: [-10.4, 9], back: [6], left: [], right: [] }, -12);
    s.front.put('bench', 'wood', 3.4, 0, 1.7, { size: [5, undefined, undefined] }); s.back.put('firewood', 'wood', -6, 0, 1);
  },
};
export const salidar: Building[] = [oldInn, kitchens, washYard, walledStable, crowdedHouse, quietHouse];
