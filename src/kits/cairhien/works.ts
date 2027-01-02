// The city's wall, its Jangai Gates, its docks, and the chapter house of the Illuminators outside it.
import { GROUND, PAVING, SLATE, WATER } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { SIDES, lay, raised, say, type Side } from './masonry';

/** Thirty feet to the walk: see the Topless Towers, which are twenty times as high. */
const WALL = { h: 30, t: 15 };
/** A straight length of the city wall: its front is the outside. */
function curtain(b: Raise, long: number, sides: readonly ('front' | 'back')[] = ['front', 'back'], h = WALL.h) {
  b.put('block', 'stone', 0, 0, 0, { size: [long, h, WALL.t], seen: 0 });
  const w = b.walls(long, WALL.t);
  for (const k of sides) { lay(w[k], 'ashlar-great', 'stone', long, 0, 34, { size: [undefined, h] }); w[k].bays('footing', 'stone', long, 0, { size: [undefined, 4.5, 1.3], seen: 4 }); }
  w.front.from(0, h, -1.2).bays('battlement', 'stone', long, 0, { seen: 0 });
}
/** A square tower of the wall, with battlements all round. */
function turret(b: Raise, w: number, h: number) {
  b.put('block', 'stone', 0, 0, 0, { size: [w, h, w], seen: 0 });
  const s = b.walls(w, w);
  for (const k of SIDES) {
    for (const y of [0, h / 2]) lay(s[k], 'ashlar-great', 'stone', w, y, 38.5, { size: [undefined, h / 2] }); s[k].bays('footing', 'stone', w, 0, { size: [undefined, 4.5, 1.3], seen: 4 });
    s[k].put('band', 'stone', 0, h * 0.62, 0.2, { size: [w, 1.5, 0.8], seen: 2 }); for (const x of [-w / 5, w / 5]) s[k].put('arrowslit', 'stone', x, h * 0.72, 0.3, { seen: 4 });
    s[k].from(0, h - 5, 0).bays('corbels', 'stone', w, 0, { seen: 0 }); s[k].from(0, h, 2.9).bays('battlement', 'stone', w + 7.9, 0, { seen: 0 });
  }
  b.put('box', 'stone', 0, h - 0.45, 0, { size: [w + 5, 0.6, w + 5], seen: 0 });
}
const WALLS = [
  say('Gray walls, high and exactly square, with one side to the river. Their towers are square too.', 'TFoH', 41),
  say('Battlements, with gaps in the stone to look out through.', 'ACoS', 4),
  { what: 'The walk on the wall is 30 feet up.', basis: 'inferred', src: [{ book: 'TFoH', ch: 41 }, { book: 'NS', ch: 4 }, { book: 'ACoS', ch: 'prologue' }], why: 'The Topless Towers are some twenty times as high as the wall, and still lower than the White Tower with its 600 feet.' },
] satisfies Say[];

export const walls: Building = {
  id: 'cairhien-walls', name: 'A corner of the walls of Cairhien', place: 'cairhien-city', ground: [290, 290],
  sign: null,
  says: [...WALLS, { what: 'How thick it is, the shape of its battlements, and the stairs.', basis: 'guess', why: 'The books give none of them.' }],
  build(b) {
    const out = b.from(-96, 0, 96);
    turret(out, 36, 50);
    curtain(out.from(118, 0, 0), 200); curtain(out.from(0, 0, -118, Math.PI / 2), 200);
    const back = out.from(118, 0, -WALL.t / 2, 0);
    for (const [x, y] of [[-20, 0], [1, 10.4], [22, 20.8]]) { if (y) back.put('block', 'stone', x, 0, -3.5, { size: [21, y, 7], seen: 0 }); back.put('wall-stair', 'stone', x, y, -7, { size: [21, 10.4, 7], seen: 0 }); }
  },
};

export const jangai: Building = {
  id: 'jangai-gate', name: 'The Jangai Gates', place: 'cairhien-city', ground: [330, 220],
  sign: null,
  says: [
    { what: 'Three tall square arches open side by side in the eastern wall, between towers, and their gates are bound in iron.', basis: 'book', src: [{ book: 'TFoH', ch: 46 }, { book: 'ACoS', ch: 4 }, { book: 'TGH', ch: 26 }] },
    { what: 'Just inside stands a squat guardhouse with arrow slits and a door bound in iron.', basis: 'book', src: [{ book: 'TGH', ch: 25 }, { book: 'ACoS', ch: 4 }] },
    ...WALLS,
    { what: 'How wide the arches are.', basis: 'guess', why: 'Wide enough for two carts to pass, as gates commonly were.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [88, 0.1, 210], seen: 0 });
    for (const x of [-30, 0, 30]) {
      b.put('square-arch', 'stone', x, 0, 0, { seen: 0 });
      for (const s of [-1, 1]) b.from(x + s * 7.3, 0, -3, (s * Math.PI) / 2).put('gate-leaf', 'wood', -s * 4, 0, 0, { size: [8, 23.6, undefined], seen: 0 });
      for (const t of [0, Math.PI]) b.from(0, 32, 0, t).put('battlement', 'stone', x, 0, 10.8, { seen: 0 });
    }
    for (const s of [-1, 1]) { turret(b.from(s * 64, 0, 2), 38, 52); curtain(b.from(s * 122, 0, 0), 78); }
    const g = b.from(66, 0, -66, Math.PI / 2), w = g.walls(40, 28);
    g.put('block', 'stone', 0, 0, 0, { size: [40, 17, 28], seen: 0 });
    for (const k of SIDES) { const long = k === 'front' || k === 'back' ? 40 : 28; w[k].bays('ashlar', 'stone', long, 0, { size: [undefined, 17], seen: 0 }); w[k].bays('footing', 'stone', long, 0, { seen: 2.6 }); w[k].bays('parapet', 'stone', long, 17, { seen: 2.5 }); for (const x of k === 'front' ? [-14, -8, 8, 14] : long > 30 ? [-12, 0, 12] : [-7, 7]) w[k].put('arrowslit', 'stone', x, 6, 0.3, { seen: 4 }); }
    w.front.put('doorway', 'stone', 0, 0.2, 0.4, { size: [8, 12, undefined], seen: 4 }).put('gate-leaf', 'wood', 0, 0.1, 0.55, { size: [4.4, 10.7, 0.7], seen: 0 });
  },
};

export const docks: Building = {
  id: 'cairhien-docks', name: 'The docks of Cairhien', place: 'cairhien-city', ground: [440, 400],
  sign: null,
  says: [
    say('Long quays of gray stone on the Alguenya, boxed in by high walls that run out into the river.', 'TFoH', 52),
    say('Gates lead from them into the city.', 'TFoH', 52),
    WALLS[2],
    { what: 'Three piers, the cranes, the pillars for ropes, and the ramp behind the gate.', basis: 'guess', why: 'Grain ships feed this city, so there must be ways to tie up and unload. The books do not list them.' },
  ],
  build(b) {
    const q = b.from(0, 0, -70);
    b.put('strip', WATER, 0, 0, 55, { size: [400, 0.1, 210], seen: 0 });
    const land = raised(q, 380, 9, 46, ['front']);
    for (const x of [-115, 0, 115]) { const p = raised(q.from(x, 0, 73), 22, 9, 100, ['front', 'left', 'right'] as Side[]); for (const s of [-1, 1]) for (const z of [-30, 0, 30]) p.put('bollard', 'stone', s * 8.6, 0, z, { seen: 3 }); p.from(0, 0, -6, x > 0 ? 1.57 : -1.57).put('crane', 'wood', 0, 0, 0, { size: [9, 30, 26], seen: 0 }); p.put('barrel', 'wood', 3, 0, 26).put('barrel', 'wood', 5.4, 0, 27).put('box', 'wood', -3, 0, 34, { size: [5, 3.6, 4], seen: 3 }); }
    for (const x of [-170, -60, 55, 168]) land.put('bollard', 'stone', x, 0, 20, { seen: 3 });
    for (let i = 0; i < 9; i++) land.put('box', 'wood', -74 + (i % 5) * 5.2 + (i > 4 ? 2.4 : 0), i > 4 ? 3.8 : 0, -8 + b.between(-0.5, 0.5), { size: [4.6, 3.8, 4.4], turn: b.between(-0.1, 0.1), seen: 3, shade: b.between(0.9, 1.2) });
    // The wall behind, with a gate, and its two arms.
    for (const s of [-1, 1]) { curtain(q.from(s * 105, 0, -31), 166, ['front'], 39); curtain(q.from(s * 196, 0, 50, -s * (Math.PI / 2)), 166, ['front', 'back'], 39); turret(q.from(s * 192, 0, -31), 32, 56); turret(q.from(s * 192, 0, 148), 32, 56); }
    q.put('square-arch', 'stone', 0, 9, -31, { size: [44, 38, 24], seen: 0 }).put('block', 'stone', 0, 0, -31, { size: [44, 9, 24], seen: 0 });
    for (const s of [-1, 1]) q.from(s * 11, 9, -36, (s * Math.PI) / 2).put('gate-leaf', 'wood', -s * 4.7, 0, 0, { size: [9.4, 24, undefined], seen: 0 });
    q.from(0, 0, -78, Math.PI).put('terrace-ramp', 'stone', 0, 0, 0, { size: [44, 9, 70], seen: 0 });
  },
};

export const illuminators: Building = {
  id: 'illuminators-house-cairhien', name: 'The chapter house of the Illuminators', place: 'cairhien-city', ground: [350, 350],
  sign: null,
  says: [
    say('On a hill about a mile east of the Foregate, behind a wall twice as high as an Ogier, its stones covered in white plaster.', 'TGH', 27),
    say('Long low buildings of wood without windows, plastered white, with alleys between them, round a yard of smooth pale clay. One building has windows.', 'TGH', 27),
    say('In the yard stand several dozen tubes, almost as high as a man, on wooden bases. Near them are racks of wood and a low wall some three paces long.', 'TGH', 27),
    { what: 'Low roofs of slate, and a wall in a square of 320 feet.', basis: 'guess', why: 'Neither is told. Slate does not burn.' },
  ],
  build(b) {
    const R = 320, half = R / 2;
    b.put('strip', GROUND, 0, 0, 0, { size: [170, 0.1, 150], seen: 0 });
    for (const k of SIDES) {
      const s = b.walls(R, R)[k];
      for (const x of k === 'front' ? [-86.75, 86.75] : k === 'back' ? [-half / 2, half / 2] : [-78.1, 78.1]) { const len = k === 'front' ? 146.5 : k === 'back' ? half : 156.2; s.put('block', 'whitestone', x, 0, -1.5, { size: [len, 20, 3], seen: 0 }).put('box', 'stone', x, 20, -1.5, { size: [len + 1, 0.9, 4.4], seen: 0 }).put('box', 'stone', x, -1, -1.5, { size: [len, 2.4, 4], seen: 0, shade: 0.9 }); }
      if (k !== 'front') continue;
      for (const x of [-1, 1]) { // two leaves, and both their faces
        s.put('pier', 'stone', x * 11.5, 0, -1.5, { size: [4.6, 24, 4.6], seen: 0 });
        for (const t of [0, Math.PI]) s.from(x * 4.6, 0, -1.5, t).put('plank-door', 'wood', 0, 0, 0, { size: [9.2, 11.8, undefined], seen: 0 });
      }
    }
    const shed = (x: number, z: number, long: number, turn: number, lit = false) => {
      const s = b.from(x, 0, z, turn), d = 26, h = lit ? 20 : 10, w = s.walls(long, d);
      s.put('block', 'whitestone', 0, 0, 0, { size: [long, h, d], seen: 0 }).roof('slates', SLATE, { w: long, deep: d, rise: 6.5, up: h }).gables('whitestone', { w: long, deep: d, rise: 6.5, up: h });
      for (const k of SIDES) w[k].put('box', 'stone', 0, -1, 0, { size: [k === 'front' || k === 'back' ? long : d, 2, 1.2], seen: 0, shade: 0.9 });
      for (const k of ['front', 'back'] as const) w[k].put('plank-door', 'wood', k === 'front' ? -long * 0.3 : long * 0.2, 0.4, 0.2, { size: [5.6, 7.8, undefined], seen: 4 });
      if (lit) for (const k of ['front', 'back'] as const) for (let i = 0; i < 7; i++) for (const y of [2.6, 11.4]) if (y > 3 || i !== 2) w[k].put('window', 'stone', ((i + 0.5) / 7 - 0.5) * long, y, 0.2, { size: [4, 6.4, undefined], seen: 3 });
    };
    shed(104, 0, 96, Math.PI / 2, true); // its front to the yard
    for (const [x, z, t] of [[-104, -38, 1], [-104, 42, 1], [-43, -96, 0], [43, -96, 0], [-52, 104, 0], [52, 104, 0], [-60, -132, 0], [50, -132, 0]] as const) shed(x, z, t ? 70 : 78, t ? -Math.PI / 2 : z > 0 ? Math.PI : 0);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) b.put('fire-tube', 'wood', -32 + i * 9 + b.between(-0.4, 0.4), 0, -18 + j * 8 + b.between(-0.4, 0.4), { seen: 3, shade: b.between(0.9, 1.1) });
    b.from(0, 0, -52).put('stone-wall', 'stone', 0, 0, 0, { size: [9.2, 3.6, 1.9], seen: 3 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + 0.2, x = 66 * Math.cos(a), z = 58 * Math.sin(a); b.put('fire-rack', 'wood', x, 0, z, { turn: -a + Math.PI / 2 + b.between(-0.2, 0.2), seen: 4 }); }
  },
};
