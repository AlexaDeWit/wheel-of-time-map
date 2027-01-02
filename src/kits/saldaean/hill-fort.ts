// The fortified hill north of Maradon, over the only good ford of the Arinelle. +z is north, towards the river and the Blight.
import type { Building, Raise } from '../format';
import { book, horse, keep, openings, spot, wagon, wayIn } from './build';
import { DIM, GRASS, GROUND, IRON, LANE, LINEN, STONE, TRIM } from './stuffs';
import { THATCH } from '../../layers/settlements/kits';

/** Three steps of earth, one on top of the other: how high each is, how far its slope and its ledge reach, and the flat top. */
const STEP = 22, SLOPE = 50, LEDGE = 24, W = 170, D = 88, SIDE = 30, STEEP = 14, N = 3;
const F = book('ToM', 18);
const CLOTHS = [[LINEN, 0.95], [LINEN, 0.8], ['roof', 0.9], [LINEN, 0.7]] as const;

/** One step of the hill. `half` is half its width, and it reaches from `back` to `front`. */
function step(b: Raise, y: number, half: number, back: number, front: number) {
  const c = b.from(0, y, 0), mid = (back + front) / 2, long = front - back;
  c.put('terrace', GROUND, 0, 0, mid, { size: [half * 2, STEP, long], seen: 0 }).put('strip', GROUND, 0, STEP, mid, { size: [half * 2 - 0.5, 0.12, long - 0.5], seen: 0 });
  c.put('terrace-glacis', GRASS, 0, 0, front + SLOPE / 2, { size: [half * 2, STEP, SLOPE], seen: 0 }); c.from(0, 0, back - STEEP / 2, Math.PI).put('terrace-glacis', GRASS, 0, 0, 0, { size: [half * 2, STEP, STEEP], seen: 0 });
  for (const s of [-1, 1]) { c.from(s * (half + SIDE / 2), 0, mid, (-s * Math.PI) / 2).put('terrace-glacis', GRASS, 0, 0, 0, { size: [long, STEP, SIDE], seen: 0 }); c.put('hill-corner', GRASS, s * half, 0, front, { size: [SIDE * 2, STEP, SLOPE * 2], seen: 0 }).put('hill-corner', GRASS, s * half, 0, back, { size: [SIDE * 2, STEP, STEEP * 2], seen: 0 }); }
  // The bulwark along its edge: a trench with the earth of it thrown up in front, and stakes.
  const at = c.from(0, STEP, front), n = Math.round((half * 2 - 8) / 52), one = (half * 2 - 8) / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * one - half + 4, gap = 7;
    at.put('terrace', GROUND, x, -1, -3.5, { size: [one - gap, 5, 5], seen: 0, shade: 0.86 }).put('strip', GROUND, x, 0.12, -10, { size: [one - gap, 0.12, 7], seen: 0, shade: 0.42 }).put('box', 'wood', x, 0, -13.7, { size: [one - gap, 1, 0.5], seen: 3, shade: 0.8 });
    at.from(x, -0.6, -1.3).bays('stake-row', 'wood', one - gap, 0, { seen: 4 });
  }
}
function fire(b: Raise, x: number, z: number) { b.put('fire-ring', STONE, x, 0, z, { shade: TRIM }).put('faggots', 'wood', x, 0, z, { shade: 0.6 }).put('embers', 'glow', x, 0, z, { seen: 1.5 }).put('tripod', IRON, x, 0, z); }

export const hillFort: Building = {
  id: 'maradon-hill-fort', name: 'The hill fort at the ford', place: 'maradon', ground: [560, 620], sign: null,
  says: [
    { what: 'Trenches, bulwarks and towers for archers have turned this hill, a little north of Maradon, into a fortress over years.', basis: 'book', src: F },
    { what: 'A long slope runs down from it to the only good ford of the Arinelle near here. Behind, the ground falls steeply.', basis: 'book', src: F },
    { what: 'The top is flat enough for a camp and a command pavilion with a wooden roof. A second camp lies in the shelter of the hill behind.', basis: 'book', src: F },
    { what: 'Rodel Ituralde and his army held it against the Trollocs from the ford until it was overrun. Their retreat broke, and riders from Maradon saved them and let them in.', basis: 'book', src: book('ToM', 18, ['ToM', 21]) },
    { what: 'The ford and the river are not built here. They belong to the land in front.', basis: 'inferred', src: F, why: 'The map draws the Arinelle itself.' },
    { what: 'Three steps of earth, each with its trench, its bank and a row of stakes.', basis: 'guess', why: 'The book names trenches and bulwarks without a plan. In steps like these each line can shoot over the heads of the one below.' },
    { what: 'The towers are of timber, and so is the breastwork on them.', basis: 'guess', why: 'Nothing says what they are made of. Outside the walls the law about fire matters less.' },
    { what: 'There is a small guardhouse of dark stone on the top.', basis: 'guess', why: 'Saldaea built the place before Ituralde came. Somebody must have kept it.' },
  ],
  build(whole) {
    const b = whole.from(0, 0, -72);
    for (let i = N - 1; i >= 0; i--) step(b, STEP * (N - 1 - i), W + SIDE * i, -D - STEEP * i, D + (SLOPE + LEDGE) * i);
    const top = b.from(0, STEP * N, 0);
    for (let i = 0; i < 5; i++) top.put('archers-tower', 'wood', (i - 2) * 70, 0, D - 26, { seen: 0, shade: 0.95 + 0.1 * b.rng() });
    for (const s of [-1, 1]) { top.put('archers-tower', 'wood', s * (W - 14), 0, 4, { seen: 0 }); b.from(0, STEP * 2, 0).put('archers-tower', 'wood', s * 116, 0, D + SLOPE + 2, { seen: 0, shade: 0.9 }); }
    // The pavilion: canvas walls under a roof of shingles, open to the north.
    const p = top.from(0, 0, -6), w = 42, deep = 30, h = 10.5, sides = p.walls(w, deep);
    p.put('box', 'wood', 0, 0, 0, { size: [w + 1, 0.7, deep + 1], seen: 0, shade: 0.9 }).roof('shingles', 'wood', { w, deep, rise: 25.5, up: h, shade: 0.7 }).gables('wood', { w, deep, rise: 25.5, up: h, shade: 0.9 });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.put('box', 'wood', (i - 2) * (w / 4) * 0.98, 0.6, (s * deep) / 2 - s * 0.4, { size: [0.9, h, 0.9], seen: 0, shade: 0.85 });
    for (const k of ['back', 'left', 'right'] as const) sides[k].put('box', LINEN, 0, 0.8, -0.3, { size: [k === 'back' ? w - 1 : deep - 1, h - 1.4, 0.2], seen: 0, shade: 0.9 });
    p.put('table', 'wood', 0, 0.7, 0, { shade: 1.1 }); for (const s of [-1, 1]) p.put('bench', 'wood', s * 9, 0.7, -2).put('lantern', IRON, s * 9, 7.6, deep / 2 - 0.4, { seen: 2 }).put('lamplight', 'glow', s * 9, 7.9, deep / 2 + 0.4, { seen: 1.5 });
    // The upper camp.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { if (s > 0 && i === 3 && j === 2) continue; const [mat, shade] = b.pick(CLOTHS); top.from(s * (48 + i * 22), 0, 24 - j * 28, 0.1 * (b.rng() - 0.5)).put(i === 0 ? 'tent-walled' : 'tent-small', mat, 0, 0, 0, { shade }); }
    for (const s of [-1, 1]) { fire(top, s * 34, 30); fire(top, s * 81, 10); fire(top, s * 125, -18); top.put('lances', 'wood', s * 28, 0, 20).put('crates', 'wood', s * 30, 0, -30).put('casks', 'wood', s * 30, 0, -44); }
    const g = top.from(0, 0, -62), m = { w: 46, deep: 26, h: 20, storeys: 2, rise: 17 }, { walls, m: full } = keep(g, m, undefined, undefined, { front: [[spot(46, 5, 2), 3.4]] });
    for (const k of ['front', 'back', 'left', 'right'] as const) openings(walls, full, k, k === 'front' || k === 'back' ? 5 : 2, { skip: (f, i) => k === 'front' && !f && i === 2 }); wayIn(walls.front, 0); g.put('chimney-stack', STONE, 12, 31, 0, { size: [6, 12, undefined], turn: Math.PI / 2, seen: 0, shade: DIM });
    // The road up the steep side, and the lower camp behind it.
    for (let i = 0; i < N; i++) b.from(-90, STEP * (N - 1 - i), -D - STEEP * i - STEEP / 2, Math.PI).put('terrace-glacis', LANE, 0, 0.3, 0, { size: [16, STEP, STEEP], seen: 0 });
    top.put('strip', LANE, -90, 0.14, -D + 15, { size: [16, 0.12, 30], seen: 0 });
    const low = b.from(0, 0, -D - STEEP * N - 54); low.put('yard', GROUND, 0, 0, 0, { size: [440, 0.1, 92], seen: 0 }).put('strip', LANE, -90, 0.12, 10, { size: [16, 0.12, 86], seen: 0 });
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) { const x = -60 + i * 18; if (x > 178 || (j === 1 && i % 5 === 2)) continue; const [mat, shade] = b.pick(CLOTHS); low.from(x, 0, 24 - j * 27, Math.PI + 0.12 * (b.rng() - 0.5)).put('tent-small', mat, 0, 0, 0, { shade }); }
    for (const i of [2, 7, 12]) fire(low, -60 + i * 18, -3);
    for (let i = 0; i < 4; i++) { const x = -196 + i * 25; low.put('horse-line', 'wood', x, 0, 12).put('horse-line', 'wood', x, 0, -22); for (const z of [12, -22]) for (const d of [-7, 5]) horse(low, x + d, z - 5.4, 0.25 * (b.rng() - 0.5), i * 2 + (d > 0 ? 1 : 0) + (z > 0 ? 3 : 0)); }
    low.put('hay', THATCH, -206, 0, -6); low.put('hay', THATCH, -192, 0, -7, { turn: 1 });
    for (let i = 0; i < 3; i++) wagon(low, 196, 26 - i * 24, 0.1 * i, i !== 1);
  },
};
