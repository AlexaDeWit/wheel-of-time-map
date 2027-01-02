// The Foregate, as it was until the Shaido siege of 999: its ordinary houses, a house of seven storeys, one of its halls and
// the Bunch of Grapes.
import { BRICK, GROUND, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import { signs, type Building, type House, type Plot, type Raise, type Say } from '../format';

const dye = (role: 'roof' | 'wood' | 'wall', b: Biome): Mat => `${role}|${b}`;
/** Paint, bright once. */
const PAINT: readonly Mat[] = [dye('roof', Biome.Ocean), dye('roof', Biome.Forest), dye('roof', Biome.Blight), dye('roof', Biome.Desert), dye('roof', Biome.Shallows), dye('wall', Biome.Desert)];
const SHAKES = dye('wood', Biome.Hills), all = ['front', 'back', 'left', 'right'] as const;

const SAYS: Say[] = [
  { what: 'The houses are wood, much of it new and badly put together. Some are seven storeys high and more, and sway a little.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  { what: 'Dirt streets and alleys run every way here, crowded with hawkers, tables of wares and music.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  { what: 'It burned in the Shaido siege. Charred timbers on stone foundations and black chimneys are left, and later a camp of huts and torn tents on the ash.', basis: 'book', src: [{ book: 'TFoH', ch: 46 }, { book: 'ACoS', ch: 4 }] },
  { what: 'Paint in many colours, outside walks, and beams to shore up walls.', basis: 'guess', why: 'The books give bright clothes and bad building. People who dress so would paint, and walls like those need help.' },
  { what: 'The steep roofs are of split wood.', basis: 'guess', why: 'No roof there is described. Cheap timber towns were shingled.' },
];

/** Boards and crooked windows on every side that stands free. */
function timbered(b: Raise, p: Plot, paint: Mat) {
  const { w, deep, h, storeys, body } = p, walls = b.walls(w, deep), floor = h / storeys;
  const free = (k: (typeof all)[number]) => k === 'front' || k === 'back' || p.place === 'alone' || p.place === k;
  for (const k of all) if (free(k)) {
    const long = k === 'front' || k === 'back', wide = long ? w : deep, n = long ? Math.max(2, Math.round(w / 10)) : 2, door = k === 'front' ? Math.floor(b.rng() * n) : -1;
    walls[k].put('box', 'stone', 0, -1, 0.1, { size: [wide, 1.9, 0.9], seen: 1.8, shade: 0.8 });
    for (let s = 0; s < storeys; s++) {
      walls[k].bays('planks', s === 0 || !long ? body : b.rng() < 0.4 ? paint : body, wide, s * floor, { size: [undefined, floor], seen: 0 });
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * wide + b.between(-0.7, 0.7);
        if (s === 0 && i === door) { walls.front.put('plank-door', paint, x, 0.5, 0.3, { size: [undefined, Math.min(7.4, floor - 1.2), undefined], shade: 0.9 }); continue; }
        if (b.rng() < (long ? 0.1 : 0.35)) continue;
        walls[k].put('plank-window', s && b.rng() < 0.5 ? paint : 'wood', x, s * floor + 2.6 + b.between(-0.3, 0.4), 0.28, { size: [Math.min(5.2, wide / n - 0.6), 4.3, undefined], shade: b.between(0.9, 1.2) });
      }
    }
  }
  return walls;
}
function rickety(b: Raise, p: Plot) {
  const { w, deep, h, rise, roof, storeys } = p, paint = b.pick(PAINT), floor = h / storeys;
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
  b.roof('shakes', roof, { w, deep, rise, up: h, as: 'roof', place: p.place }).gables(p.body, { w, deep, rise, up: h, as: 'roof' });
  const walls = timbered(b, p, paint);
  b.put('chimney-thin', BRICK, (b.rng() < 0.5 ? -1 : 1) * w * 0.28, h + rise * 0.35, deep * 0.12, { size: [undefined, rise * 0.65 + 4, undefined], seen: 3 });
  if (storeys > 1 && b.rng() < 0.6) { const s = 1 + Math.floor(b.rng() * (storeys - 1)); walls.front.bays('gallery', 'wood', w * 0.94, s * floor - 2.9, { seen: 3 }); }
  if (storeys > 2 && (p.place === 'alone') && b.rng() < 0.5) walls.right.put('prop', 'wood', b.between(-5, 5), 0, 0.3, { seen: 3 });
  if (b.rng() < 0.55) { const x = b.between(-0.2, 0.2) * w; walls.front.put('stall', 'wood', x, 0, 1).put('awning', paint, x, 6.2, 0.7); }
  return { walls, paint };
}
const fits = { w: [20, 34], deep: [20, 28], pitch: [0.5, 0.6], quarter: ['outer'], says: SAYS } as const;
export const foregateHouses: House[] = [
  { id: 'plank-house', name: 'Foregate house', weight: 5, bodies: ['wood'], roofs: [SHAKES], storeys: [2, 4], ...fits, build(b, p) { rickety(b, p); } },
  { id: 'daubed-house', name: 'Foregate house, painted over', weight: 2, bodies: ['wall'], roofs: [SHAKES], storeys: [1, 3], ...fits, build(b, p) { rickety(b, p); } },
];

const plot = (w: number, deep: number, storeys: number, floor: number, rise: number): Plot => ({ w, deep, storeys, h: storeys * floor, rise, place: 'alone', body: 'wood', roof: SHAKES });

export const tall: Building = {
  id: 'foregate-house', name: 'A house of seven storeys in the Foregate', place: 'cairhien-city', ground: [70, 64], sign: null,
  says: [...SAYS, { what: 'This house: its size, the floors that hang out over the street, its leaning beams and its washing line of flags.', basis: 'guess', why: 'Made as the worst of them might have been.' }],
  build(b) {
    const W = 34, D = 28, F = 9, paint = PAINT[3];
    // Each few floors were put on by someone else, and none of them measured.
    let up = 0;
    for (const [n, w, d, x, z, mat] of [[2, W, D, 0, 0, 'wood'], [3, W + 3, D + 3, 0.8, 0.9, 'wood'], [2, W - 3, D - 1, -1.2, -0.6, 'wall']] as const) {
      const f = b.from(x, up, z), h = n * F;
      f.put(up ? 'box' : 'body', mat, 0, 0, 0, { size: [w, h, d], seen: 0 });
      const walls = f.walls(w, d);
      for (const k of all) { const long = k === 'front' || k === 'back', wide = long ? w : d, c = long ? 4 : 3; for (let s = 0; s < n; s++) {
        walls[k].bays('planks', (s + n) % 3 === 1 ? paint : mat, wide, s * F, { size: [undefined, F], seen: 0 });
        for (let i = 0; i < c; i++) { const u = ((i + 0.5) / c - 0.5) * wide + b.between(-0.8, 0.8); if (!up && !s && k === 'front' && i === 1) { walls.front.put('plank-door', PAINT[0], u, 0.5, 0.3); continue; } if (b.rng() < 0.85) walls[k].put('plank-window', b.rng() < 0.3 ? b.pick(PAINT) : 'wood', u, s * F + 2.7 + b.between(-0.4, 0.4), 0.28, { shade: b.between(0.9, 1.25) }); }
      } }
      if (up) for (const s of [0, 1]) if (b.rng() < 0.8) walls.front.bays('gallery', 'wood', w * 0.95, s * F - 2.9, { seen: 0 });
      up += h;
    }
    b.from(-1.2, 0, -0.6).roof('shakes', SHAKES, { w: W - 3, deep: D - 1, rise: 13, up }).gables('wall', { w: W - 3, deep: D - 1, rise: 13, up });
    const w = b.walls(W, D);
    for (const [k, x] of [['right', -7], ['right', 6], ['left', 2]] as const) w[k].put('prop', 'wood', x, 0, k === 'right' ? 2.4 : 1, { size: [1.5, 42, 13], seen: 0 });
    for (const k of ['front', 'back'] as const) w[k].put('box', 'stone', 0, -1, 0, { size: [W, 1.9, 1], shade: 0.8 });
    b.put('chimney-thin', BRICK, 8, up + 4, 3, { size: [undefined, 15, undefined], seen: 0 }).put('yard', GROUND, 0, 0, 8, { size: [64, 0.1, 46], seen: 0 });
    w.front.put('stall', 'wood', 9, 0, 1.2).put('awning', PAINT[0], 9, 6.2, 0.9).put('barrel', 'wood', -14, 0, 2.2).put('barrel', 'wood', -11.5, 0, 2.4);
    w.front.from(-10, 17, 5.2).put('bunting', PAINT[2], 0, 0, 0);
  },
};

export const hall: Building = {
  id: 'foregate-hall', name: 'A hall for shows in the Foregate', place: 'cairhien-city', ground: [150, 130],
  sign: { what: 'Men play the flute and the harp, tumble and juggle.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  says: [
    { what: 'The hall is large, all of wood, and without a single window.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
    { what: 'Inside is one great room with balconies round it and a stage at one end. The middle has no roof.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
    { what: 'Any day, processions work huge puppets on poles through its streets, half again as tall as a man. One is a Trolloc with too large a head.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
    { what: 'It burned with the rest of the Foregate.', basis: 'book', src: [{ book: 'TFoH', ch: 46 }] },
    { what: 'Shaped and sized like the Globe playhouse in London: three levels of galleries round an open yard, near 100 feet across, with a stage that stands out into it.', basis: 'history', read: [{ work: 'Globe Theatre, Wikipedia', url: 'https://en.wikipedia.org/wiki/Globe_Theatre', note: 'Read for its size, its galleries, its open yard and its stage.' }], why: 'The room in the book is the same idea, and that house shows how carpenters built one. This one is square, as plain carpentry would be.' },
  ],
  build(b) {
    const R = 50, W = 24, H = 34, paint = PAINT[0];
    b.put('yard', GROUND, 0, 0, 6, { size: [140, 0.1, 118], seen: 0 });
    // Four ranges round a yard. Their backs are to the street.
    for (const [x, z, t, len] of [[0, R - W / 2, 0, 2 * R], [0, -R + W / 2, Math.PI, 2 * R], [-R + W / 2, 0, Math.PI / 2, 2 * (R - W)], [R - W / 2, 0, -Math.PI / 2, 2 * (R - W)]] as const) {
      const r = b.from(x, 0, z, t), w = r.walls(len, W);
      r.put('body', 'wood', 0, 0, 0, { size: [len, H, W], seen: 0 });
      r.roof('shakes', SHAKES, { w: len, deep: W, rise: 12, up: H }).gables('wood', { w: len, deep: W, rise: 12, up: H });
      for (let s = 0; s < 3; s++) { const y = (s * H) / 3, h = H / 3; w.front.bays('planks', s === 1 ? paint : 'wood', len, y, { size: [undefined, h], seen: 0 }); if (len > 90) for (const k of ['left', 'right'] as const) w[k].bays('planks', s === 1 ? paint : 'wood', W, y, { size: [undefined, h], seen: 0 }); }
      for (let s = 0; s < 3; s++) w.back.bays('gallery', 'wood', len > 90 ? len - 2 * W : len - 12, s * 10 + 3, { seen: 3 });
      w.front.put('box', 'stone', 0, -1, 0, { size: [len, 2, 0.9], shade: 0.8 });
    }
    b.put('box', 'wood', 0, 0, -R + W + 9, { size: [43, 5, 20], seen: 0, shade: 1.2 }); // the stage
    const street = b.from(0, 0, R);
    for (const x of [-4.4, 4.4]) street.put('plank-door', PAINT[2], x, 0.3, 0.4, { size: [8.4, 11, undefined], seen: 0 });
    street.put('players-board', 'whitestone', 0, 13.5, 0.5, { size: [27, 8.4, undefined], seen: 0 });
    for (const x of [-27, 27]) street.put('bunting', PAINT[3], x, 24, 0.9, { size: [26, 3.4, undefined] }).put('lantern', 'metal', x * 0.36, 9, 0.4, { shade: 0.5 }).put('lamplight', 'glow', x * 0.36, 9.2, 1.4, { seen: 1 });
    for (const [x, m] of [[-38, PAINT[1]], [36, PAINT[4]]] as const) street.put('stall', 'wood', x, 0, 1.2).put('awning', m, x, 6.2, 0.9);
    b.from(24, 0, R + 9, 0.5).put('puppet', PAINT[5], 0, 0, 0, { size: [4.4, 9, 2.4], seen: 0 });
  },
};

export const grapes: Building = {
  id: 'bunch-of-grapes', name: 'The Bunch of Grapes', place: 'cairhien-city', ground: [92, 120],
  sign: { what: 'The sign is a bunch of purple grapes.', basis: 'guess', why: 'Only the name is told.' },
  says: [
    { what: 'This old, rickety wooden inn of three storeys is on a quiet street of the Foregate, just beyond the Jangai Gate.', basis: 'book', src: [{ book: 'TGH', ch: 25 }, { book: 'TGH', ch: 26 }] },
    { what: 'Its stairs creak, and its common room is clean and full.', basis: 'book', src: [{ book: 'TGH', ch: 26 }] },
    { what: 'A flower grows in a pot on the sill of the upstairs room that Thom and Dena share.', basis: 'book', src: [{ book: 'TGH', ch: 26 }] },
    { what: 'An alley runs behind it.', basis: 'guess', why: 'Alleys run all through the Foregate. None is told of here.' },
    { what: 'It was lost when all the Foregate burned.', basis: 'inferred', src: [{ book: 'TFoH', ch: 46 }], why: 'Nothing of the Foregate was left standing. The inn itself is not named again.' },
    { what: 'Its size, its outside walk, the sagging wing and the shed.', basis: 'guess', why: 'The book gives three storeys and no measures.' },
  ],
  build(b) {
    const p = plot(58, 34, 3, 9.6, 17), { w, deep, h, rise } = p;
    b.put('yard', GROUND, 0, 0, 0, { size: [88, 0.1, 104], seen: 0 }).put('body', 'wood', 0, 0, 0, { size: [w, h, deep], seen: 0, shade: 0.95 });
    b.roof('shakes', SHAKES, { w, deep, rise, up: h }).gables('wood', { w, deep, rise, up: h });
    const walls = b.walls(w, deep);
    for (const k of all) {
      const long = k === 'front' || k === 'back', wide = long ? w : deep, n = long ? 6 : 3;
      walls[k].put('box', 'stone', 0, -1, 0.1, { size: [wide, 2, 0.9], shade: 0.8 });
      for (let s = 0; s < 3; s++) {
        walls[k].bays('planks', 'wood', wide, s * 9.6, { size: [undefined, 9.6], seen: 0, shade: 0.95 });
        for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * wide; if (s === 0 && ((k === 'front' && i === 2) || (k === 'back' && i === 4))) walls[k].put('plank-door', PAINT[2], x, 0.6, 0.3, { size: [5.4, 7.8, undefined], shade: 1.1 }).put('steps', 'stone', x, -0.5, 0.4, { size: [6, 1.1, undefined] }); else walls[k].put('plank-window', long ? PAINT[2] : 'wood', x, s * 9.6 + 2.7, 0.28, { shade: 1.1 }); }
      }
    }
    walls.front.from(w * 0.17, 0, 0).bays('gallery', 'wood', w * 0.62, 9.6 - 2.9, { seen: 0 }); // it stops short of the sign
    // The flower pot, at the head of the stairs.
    walls.front.put('barrel', BRICK, 14.5, 9.6 * 2 + 3.1, 0.9, { size: [1.75, 2.4, 1.75], seen: 1 }).put('crown', 'leaf', 14.5, 9.6 * 2 + 5, 0.9, { size: [1.4, 1.5, 1.4], seen: 1 });
    signs(walls.front, -14.4, 11.5, [['emblem-grapes', PAINT[2], 1.3], ['emblem-leaf', 'leaf', 1.3]]);
    for (const x of [-8.3, -1.2]) walls.front.put('lantern', 'metal', x, 4.9, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, 5.1, 1.3, { seen: 1 });
    for (const x of [-20, 16]) b.put('chimney-thin', BRICK, x, h + 6, 5, { size: [undefined, 17, undefined], seen: 0 });
    walls.left.put('prop', 'wood', 4, 0, 0.3);
    for (const x of [-22, 20]) walls.front.put('bench', 'wood', x, 0, 1.6);
    walls.back.put('firewood', 'wood', -12, 0, 0.5).put('barrel', 'wood', 20, 0, 2).put('barrel', 'wood', 22.4, 0, 2.2);
    // The stable over the alley.
    const shed = b.from(8, 0, -44), S = { w: 40, deep: 20, rise: 9.5, up: 9 }, s = shed.walls(S.w, S.deep);
    shed.put('body', 'wood', 0, 0, 0, { size: [S.w, S.up, S.deep], seen: 0, shade: 0.9 }).roof('shakes', SHAKES, { ...S }).gables('wood', { ...S });
    for (const k of all) s[k].bays('planks', 'wood', k === 'front' || k === 'back' ? S.w : S.deep, 0, { size: [undefined, 9], seen: 0, shade: 0.9 });
    for (const x of [-10, 10]) s.front.put('plank-door', 'wood', x, 0, 0.3, { size: [8, 7.8, undefined], shade: 1.2 });
  },
};
