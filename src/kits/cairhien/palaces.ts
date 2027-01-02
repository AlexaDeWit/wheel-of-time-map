// The Sun Palace, one of the Topless Towers, and the great houses of the city's nobles.
import { DARK, GRASS, GROUND, PAVING } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building, Raise } from '../format';
import { carve } from '../heraldry/banner';
import { SIDES, beds, lay, mansion, pile, raised, say, stepped, tree, type Side } from './masonry';

/** Two leaves of bronze standing open, for a way `w` wide. */
const bronze = (b: Raise, w: number, h: number, z: number) => { for (const s of [-1, 1]) b.from(s * (w / 2 - 0.8), 0, z, (s * Math.PI) / 2).put('bronze-gate', 'metal', -s * (w / 4), 0, 0, { size: [w / 2, h, undefined], seen: 0, shade: 0.6 }); };

export const sunPalace: Building = {
  id: 'sun-palace', name: 'The Sun Palace', place: 'cairhien-city', ground: [840, 1180],
  sign: null,
  says: [
    say('A huge block of dark stone with square corners, at the very middle of the city and on its highest hill.', 'TFoH', 46),
    say('Stepped towers, and tall narrow windows high above the ground.', 'TFoH', 46),
    { what: 'Its towers make squares one within another, the inner ones higher.', basis: 'book', src: [{ book: 'The World of Robert Jordan’s The Wheel of Time', ch: 'Cairhien' }, { book: 'TFoH', ch: 46 }] },
    say('One climbs to it by a wide ramp at the end of the street, and enters by high doors of bronze. Inside is a great court, overlooked by balconies, with gray stairs on its far side.', 'TFoH', 46),
    say('The ceiling of the Grand Hall of the Sun is fifty paces up.', 'ACoS', 5),
    { what: 'The gardens inside its walls are planted in strict squares and rectangles, with everything in them pruned to match.', basis: 'book', src: [{ book: 'The World of Robert Jordan’s The Wheel of Time', ch: 'Cairhien' }] },
    { what: 'The middle block, 170 feet high, holds that hall.', basis: 'inferred', src: [{ book: 'ACoS', ch: 5 }], why: 'A hall of that height needs a building at least so high, and the innermost square is the highest.' },
    { what: 'Here it is whole. Later part of it lies wrecked in scaffolding, some towers stop short and the Tower of the Risen Sun is gone.', basis: 'book', src: [{ book: 'CoT', ch: 'prologue' }] },
    { what: 'The tallest tower in the middle is taken to be the Tower of the Risen Sun.', basis: 'guess', why: 'The book says only that it fell. The name suits the first of them.' },
    { what: 'Its breadth of about 800 feet, the number of its towers, which courts hold the gardens, and the suns over its doors.', basis: 'guess', why: 'No measures are given. This fits a hill in a city two miles across.' },
  ],
  build(g) {
    const W = 760, D = 880, T = 60, H = 60, o = g.from(0, 0, -110);
    // The street's ramp, and the hill made square.
    g.put('strip', PAVING, 0, 0, 557, { size: [120, 0.1, 56], seen: 0 });
    const up = raised(o, 800, 22, 920);
    o.put('terrace-ramp', 'stone', 0, 0, 460 + 90, { size: [90, 22, 180], seen: 0 });
    // The outermost square: four ranges, a gate and towers.
    for (const s of [-1, 1]) {
      const long = (W - 46) / 2, half = up.from(s * (23 + long / 2), 0, (D - T) / 2);
      pile(half, long, H, T, ['front', 'back']);
      const side = up.from(s * (W - T) / 2, 0, 0, s * -Math.PI / 2); // its front to the outside
      pile(side, D - 2 * T, H, T, ['front']);
      lay(side.walls(D - 2 * T, T).back, 'palace-bay', DARK, D - 2 * T, 0, 100, { size: [undefined, H] });
      for (const z of [-1, 1]) stepped(up, s * (W / 2 - 34), 0, z * (D / 2 - 34), 80, [62, 46]);
      stepped(up, s * (W / 2 - 32), 0, -60, 74, [66, 50]);
      stepped(up, s * 54, 0, D / 2 - 22, 56, [60, 40]);
    }
    pile(up.from(0, 0, -(D - T) / 2, Math.PI), W, H, T, ['front']);
    const gate = up.from(0, 0, D / 2 - 19);
    gate.put('square-arch', DARK, 0, 0, 0, { size: [45, 48, 39], seen: 0 }).put('box', DARK, 0, 48, -10, { size: [46, 9, 59], seen: 0, shade: 0.95 }); carve(gate, 'cairhien', 'metal', 0, 48.4, 19.7, 7.7, { seen: 0 });
    for (const s of [-1, 1]) gate.put('box', DARK, s * 17.6, 0, -30, { size: [11, 48, 21], seen: 0, shade: 0.9 });
    bronze(gate, 24, 34, -8);
    // The great court, between two low wings with balconies.
    const inner = -60, front = inner + 200, court = (D / 2 - T + front) / 2, deep = D / 2 - T - front;
    for (const s of [-1, 1]) {
      const wing = up.from(s * 148, 0, court, s * Math.PI / 2); // its front to the court
      wing.put('block', DARK, 0, 0, 0, { size: [deep, 42, 34], seen: 0 });
      const w = wing.walls(deep, 34);
      for (const k of ['front', 'back'] as const) { lay(w[k], 'ashlar-great', DARK, deep, 0, 35, { size: [undefined, 42] }); w[k].put('box', DARK, 0, -1, 0, { size: [deep, 4.5, 3], seen: 0, shade: 1.05 }); }
      w.front.bays('parapet', DARK, deep, 42, { size: [undefined, 5, undefined], seen: 3 });
      for (let i = 0; i < 6; i++) w.front.put('balcony', 'stone', ((i + 0.5) / 6 - 0.5) * deep, 15, 0.4, { size: [17, 20, 6.4], seen: 0 });
      // Gardens in the courts beside it.
      const green = up.from(s * 243, 0, court - 4);
      green.put('strip', GRASS, 0, 0.1, 0, { size: [140, 0.1, deep - 20], seen: 0 });
      beds(green, 4, 5, 22, 9);
      for (const z of [-170, -60, 50]) tree(up, s * 262, z - 20, 14);
    }
    // The second square, and broad stairs up to it.
    const mid = raised(up.from(0, 0, inner), 440, 8.6, 440), m2 = 400, t2 = 50, h2 = 92;
    for (const x of [-46, 0, 46]) up.put('steps-broad', 'stone', x, 0, inner + 220, { size: [46, 8.6, 19.5], seen: 0 });
    for (const [side, turn] of [[[0, (m2 - t2) / 2], 0], [[0, -(m2 - t2) / 2], Math.PI], [[-(m2 - t2) / 2, 0], Math.PI / 2], [[(m2 - t2) / 2, 0], -Math.PI / 2]] as const) {
      const range = mid.from(side[0], 0, side[1], turn), w = pile(range, turn === 0 || turn === Math.PI ? m2 : m2 - 2 * t2, h2, t2, ['front']);
      if (turn === 0) { // the door of the palace
        for (const s of [-1, 1]) w.front.put('bronze-gate', 'metal', s * 7, 0, 3.6, { size: [13.8, 27, undefined], seen: 0, shade: 0.6 }).put('pier', DARK, s * 16.5, 0, 2.4, { size: [4.8, 31, 4.8], seen: 0 });
        w.front.put('box', DARK, 0, 31, 3, { size: [44, 4, 8], seen: 0, shade: 1.05 }).put('box', DARK, 0, 35, 2.5, { size: [32, 3, 6], seen: 0 }).put('box', DARK, 0, 38, 2, { size: [20, 3, 5], seen: 0, shade: 1.05 }); carve(w.front, 'cairhien', 'metal', 0, 41, 3.1, 15, { seen: 0 });
      }
      if (turn === 0) { // a walk of pillars along its roof
        const walk = range.from(0, h2 * 0.95, -6), long = 290;
        walk.put('box', DARK, 0, 0, -2, { size: [long, 27, 4], seen: 0, shade: 0.9 }); walk.bays('colonnade', DARK, long, 0, { size: [undefined, 28, 11], seen: 0 });
      }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) stepped(mid, x * 172, 0, z * 172, 88, [64, 56, 46]);
    // The innermost: the Grand Hall, and the towers over it.
    const core = mid, K = 224, hk = 170;
    core.put('block', DARK, 0, 0, 0, { size: [K, hk - 4, K], seen: 0 });
    for (const k of SIDES) { const w = core.walls(K, K)[k]; for (const y of [0, hk / 2]) lay(w, 'palace-bay', DARK, K, y, 115, { size: [undefined, hk / 2] }); }
    const top = core.from(0, hk - 4, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) stepped(top, x * 78, 0, z * 78, 58, [46]);
    stepped(top, 0, 0, 0, 94, [64, 54, 44]);
  },
};

export const toplessTower: Building = {
  id: 'topless-towers', name: 'One of the Topless Towers', place: 'cairhien-city', ground: [290, 290],
  sign: null,
  says: [
    { what: 'Each of the giant spires has a hill to itself. They are square in plan, propped by great buttresses, and together they form a strict pattern across the city.', basis: 'book', src: [{ book: 'CoT', ch: 'prologue' }, { book: 'ACoS', ch: 4 }, { book: 'TFoH', ch: 41 }] },
    say('The buttresses are pierced by square arches.', 'LoC', 18),
    { what: 'Fire brought them down in the Aiel War. Two decades later masons are still at work on them, and wooden scaffolds cover them.', basis: 'book', src: [{ book: 'TGH', ch: 25 }, { book: 'LoC', ch: 18 }] },
    { what: 'Their tops are jagged and unfinished.', basis: 'book', src: [{ book: 'The World of Robert Jordan’s The Wheel of Time', ch: 'Cairhien' }, { book: 'TGH', ch: 25 }] },
    say('To Rand’s eye they have at least twenty times the height of the walls.', 'TFoH', 41),
    say('Even so they never rivalled the White Tower.', 'ACoS', 'prologue'),
    { what: 'This one is 570 feet high.', basis: 'inferred', src: [{ book: 'NS', ch: 4 }, { book: 'TFoH', ch: 41 }, { book: 'ACoS', ch: 'prologue' }], why: 'The White Tower has almost a hundred spans, near 600 feet. With walls of about 30 feet, twenty times comes to just under that.' },
    { what: 'How it narrows, where the new stone begins, the crane and the stone yard.', basis: 'guess', why: 'The books show the towers only from a distance.' },
  ],
  build(g) {
    g.put('strip', GROUND, 0, 0, 0, { size: [284, 0.1, 284], seen: 0 });
    const b = raised(g, 236, 16, 236), storeys = [[98, 160, DARK], [88, 148, DARK], [78, 128, DARK], [69, 88, 'stone']] as const;
    for (const x of [-34, 0, 34]) g.put('steps-broad', 'stone', x, 0, 126, { size: [34, 8.6, 15], seen: 0 }).put('steps-broad', 'stone', x, 7.6, 118, { size: [34, 8.5, 8.4], seen: 0 }); g.put('box', 'stone', 0, 0, 122, { size: [102, 7.8, 8], seen: 0 });
    let y = 0;
    storeys.forEach(([w, h, mat], i) => {
      b.put('spire-tier', mat, 0, y, 0, { size: [w, h, w], seen: 0, shade: i === 2 ? 0.85 : 1 });
      const walls = b.walls(w, w);
      for (const k of SIDES) {
        if (i === 0) for (const x of [-34, 34]) walls[k].put('buttress', DARK, x, 0, 0, { size: [17, 236, 58], seen: 0 });
        if (i === 0) continue;
        // Scaffolds stand on the step below. They go where there is work: all over the new stone, here and there on the old.
        const n = i === 1 ? 3 : 2, rows = Math.round(h / 42), one = (w * 1.06) / n, high = h / rows;
        for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) if (i > 1 || (k === 'front' || k === 'right' ? r > 0 || c !== 1 : c === 0)) walls[k].put('scaffold', 'wood', ((c + 0.5) / n - 0.5) * n * one, y + r * high, 3, { size: [one, Math.min(46, high), 8], seen: 0 });
      }
      y += h;
    });
    b.put('broken-crown', 'stone', 0, y, 0, { size: [64, 34, 64], seen: 0 });
    for (const k of SIDES) { const w = b.walls(66, 66)[k]; for (const c of [-1, 1]) if (k !== 'left' || c > 0) w.put('scaffold', 'wood', c * 17, y, 2, { size: [34, 16, 7], seen: 0 }); }
    b.from(0, y, 0, 0.7).put('crane', 'wood', 0, 1, 0, { size: [11, 44, 36], seen: 0 });
    b.put('box', 'wood', 0, y, 0, { size: [52, 1.2, 52], seen: 0 });
    b.walls(98, 98).front.put('doorway', DARK, 0, 0, 2, { size: [12, 18, undefined], seen: 0 }).put('door', 'wood', 0, 0, 2, { size: [6.8, 13.6, undefined], seen: 0 });
    // The yard: squared stone waiting, and timber.
    for (let i = 0; i < 9; i++) for (let j = 0; j < (i % 3 === 1 ? 3 : 2); j++) g.put('box', 'stone', -126 + (i % 3) * 9 + b.between(-0.6, 0.6), j * 3.2, 60 + Math.floor(i / 3) * 7, { size: [7.4, 3.2, 5], turn: b.between(-0.06, 0.06), seen: 4, shade: b.between(0.95, 1.1) });
    for (const z of [-50, -10]) g.put('firewood', 'wood', 128, 0, z, { size: [12.5, 6, 2.1], turn: Math.PI / 2, seen: 4 });
    g.from(126, 0, 70, -0.6).put('crane', 'wood', 0, 0, 0, { seen: 0 });
  },
};

/** A plain high wall, dressed on its front. */
function shut(b: Raise, long: number) { b.put('block', DARK, 0, 0, 0, { size: [long, 20, 8], seen: 0 }); lay(b.walls(long, 8).front, 'ashlar-great', DARK, long, 0, 38, { size: [undefined, 20] }); b.put('box', DARK, 0, 20, 0, { size: [long + 1.4, 1.2, 9.4], seen: 0, shade: 1.5 }); }
/** A wall as high as an Ogier and a little more, round a square of ground. */
function garth(b: Raise, w: number, d: number, high: number, open = 0) {
  for (const [x, z, len, t] of [[0, -d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1], ...(open ? [[-(w + open) / 4, d / 2, (w - open) / 2, 0], [(w + open) / 4, d / 2, (w - open) / 2, 0]] : [[0, d / 2, w, 0]])] as const) {
    const s = b.from(x, 0, z, t ? Math.PI / 2 : 0), walls = s.walls(len, 3);
    s.put('block', 'stone', 0, 0, 0, { size: [len, high, 3], seen: 0 }).put('box', 'stone', 0, high, 0, { size: [len + 1, 0.9, 4.2], seen: 0, shade: 1.06 });
    for (const k of ['front', 'back'] as const) walls[k].bays('ashlar', 'stone', len, 0, { size: [undefined, high], seen: 0 });
  }
}

export const barthanes: Building = {
  id: 'barthanes-manor', name: 'The palace of Lord Barthanes', place: 'cairhien-city', ground: [640, 760],
  sign: null,
  says: [
    say('It is as large as a castle. All its tall windows are well above reach, and guards watch from the roofs and the towers.', 'TGH', 32),
    say('Pale stairs lead up to a pair of carved doors.', 'TGH', 32),
    say('Many blocks piled together, with hard-edged towers and plain balconies, roofed in dark tile. One of its towers goes up in steps. It lies a mile from the Sun Palace.', 'LoC', 18),
    say('After Barthanes’ death Rand’s school moves in, with its workshops and machines.', 'LoC', 18),
    { what: 'How its blocks are set out, and its size of about 600 feet.', basis: 'guess', why: 'The books give impressions and no plan.' },
  ],
  build(g) { seat(g); beds(g.from(-60, 0, -186), 5, 5, 24, 8, false); },
};
export const estate: Building = {
  id: 'barthanes-estate', name: 'Lord Barthanes’ manor', place: 'cairhien-waygate', ground: [640, 760],
  sign: null,
  says: [
    say('The manor covers as much ground as a fortress, but its tall windows are bright with lamps.', 'TGH', 32),
    say('Brick walks divide the garden behind it into squares of flowers. In its midst a wall about as high as an Ogier closes off some fifty paces each way: short grass, one pale bench, and a Waygate with a smooth back.', 'TGH', 33),
    say('The Ogier had a grove here once. It had been let go until it was a wood like any other, where people cut their firewood.', 'TGH', 33),
    { what: 'That this house and his palace in the city are two.', basis: 'inferred', src: [{ book: 'TGH', ch: 33 }, { book: 'LoC', ch: 18 }, { book: 'LoC', ch: 20 }], why: 'The grove lay outside the city, yet the school’s palace is only a mile from the Sun Palace.' },
    { what: 'That it was built to the same plan as his palace in the city, and the door in the garden’s wall.', basis: 'guess', why: 'The books give impressions and no plan. A great lord might well have used one builder.' },
  ],
  build(g) {
    seat(g);
    const close = g.from(-60, 0, -192); garth(close, 150, 150, 11.5, 6);
    for (const t of [0, Math.PI]) close.from(0, 0, 75, t).put('plank-door', 'wood', 0, 0, 0, { size: [6, 10.5, undefined], seen: 0 });
    close.put('waygate', `stone|${Biome.Ice}`, 0, 0, 0, { size: [8.4, 11, 2], seen: 0, shade: 0.56 }).put('box', 'whitestone', 30, 0, 30, { size: [7, 1.7, 2.2], seen: 2 });
  },
};
function seat(g: Raise) {
  const W = 560;
  g.put('strip', PAVING, 0, 0, 190, { size: [W, 0.1, 320], seen: 0 }).put('strip', GRASS, 0, 0, -170, { size: [W, 0.1, 380], seen: 0 });
  // The street wall and its gate.
  for (const s of [-1, 1]) { const w = g.from(s * 155, 0, 340); w.put('block', DARK, 0, 0, 0, { size: [250, 26, 10], seen: 0 }); for (const k of ['front', 'back'] as const) { w.walls(250, 10)[k].bays('ashlar-great', DARK, 250, 0, { size: [undefined, 26], seen: 0 }); w.walls(250, 10)[k].bays('parapet', DARK, 250, 26, { seen: 2.5 }); } stepped(g, s * 44, 0, 340, 34, [44]); stepped(g, s * 290, 0, 340, 40, [48, 30]); }
  g.put('square-arch', DARK, 0, 0, 340, { size: [43, 40, 26], seen: 0 });
  for (const s of [-1, 1]) g.from(s * 11.6, 0, 330, s * 1.35).put('gate-leaf', 'wood', -s * 4.4, 0, 0, { size: [8.8, 23, undefined], seen: 0 });
  for (const s of [-1, 1]) { const w = g.from(s * 285, 0, -10, s * -Math.PI / 2); shut(w, 690); }
  shut(g.from(0, 0, -355, Math.PI), 570);
  // The house: a heap of squares.
  const house = g.from(0, 0, 60), faces: [number, number, number, number, number, Side[]][] = [[0, 0, 170, 96, 130, ['front', 'back', 'left', 'right']], [-145, -6, 120, 66, 110, ['front', 'back', 'left']], [145, -6, 120, 66, 110, ['front', 'back', 'right']], [-170, 84, 74, 50, 74, ['front', 'left', 'right']], [170, 84, 74, 50, 74, ['front', 'left', 'right']]];
  for (const [x, z, w, h, d, sides] of faces) pile(house.from(x, 0, z), w, h, d, sides);
  const r = (x: number, z: number, w: number, d: number, up: number, rise: number) => house.from(x, 0, z).hip('slate-great-hip', DARK, { w, deep: d, rise, up });
  r(-148, -6, 84, 80, 62, 15); r(148, -6, 84, 80, 62, 15); r(-170, 84, 56, 56, 47, 11); r(170, 84, 56, 56, 47, 11);
  for (const [x, z, w, h] of [[-84, 62, 42, [66, 60]], [84, 62, 42, [66, 60]], [-206, -60, 40, [62, 34]], [206, -60, 40, [62, 34]]] as const) stepped(house, x, 0, z, w, h, DARK, 0.94);
  stepped(house, 30, 90, -14, 76, [56, 48, 40]); // the stepped one
  const door = house.from(0, 0, 65), high = 15.6;
  for (const x of [-40, 0, 40]) door.put('steps-broad', 'whitestone', x, 0, 20, { size: [40, 8.4, 19], seen: 0, shade: 0.9 }).put('steps-broad', 'whitestone', x, 7.6, 2, { size: [40, 8.4, 19], seen: 0, shade: 0.88 }); door.put('box', 'whitestone', 0, 0, 11, { size: [120, 7.6, 18], seen: 0, shade: 0.9 });
  for (const s of [-1, 1]) door.put('door', 'wood', s * 4, high, 3, { size: [8, 16.4, undefined], seen: 0 }).put('pier', DARK, s * 10.4, high, 2.4, { size: [4, 18, 4], seen: 0 }); door.put('box', DARK, 0, high + 18, 3, { size: [28, 3, 7], seen: 0, shade: 1.06 });
  for (const s of [-1, 1]) for (const [x, y] of [[52, 46], [132, 30], [170, 27]]) { const z = x === 52 ? 0 : x === 132 ? -16 : 56; door.put('balcony', DARK, s * x, y, z + 1, { size: [16, 21, 6.6], seen: 0 }); }
  // Gardens and outbuildings. What is in the midst of the garden is each house's own.
  for (const z of [-62, -310]) beds(g.from(-60, 0, z), 9, 2, 24, 8, false);
  for (const x of [-172, 52]) beds(g.from(x, 0, -186), 2, 4, 24, 8, false);
  for (const z of [-70, -140]) { const s = g.from(214, 0, z, Math.PI / 2); mansion(s, { w: 40, deep: 30, storeys: 2, floor: 11, rise: 6.2, along: 3, side: 2 }); }
}

export const arilyn: Building = {
  id: 'arilyns-palace', name: 'Lady Arilyn’s palace', place: 'cairhien-city', ground: [210, 230],
  sign: null,
  says: [
    say('Low and heavy, of dark stone, with slim windows, towers in steps and balconies all corners. For a palace it is small.', 'LoC', 25),
    say('Broad stairs in front, and gates.', 'LoC', 25),
    { what: 'Its size, its two towers and the forecourt.', basis: 'guess', why: 'The book gives a glance at its front.' },
  ],
  build(g) {
    g.put('strip', PAVING, 0, 0, 0, { size: [190, 0.1, 210], seen: 0 });
    const b = g.from(0, 0, -24);
    pile(b, 140, 50, 96); pile(b.from(0, 47, -8), 76, 40, 60);
    for (const s of [-1, 1]) stepped(b, s * 60, 0, 34, 40, [56, 34]);
    const f = b.from(0, 0, 48), high = 8;
    for (const x of [-22, 0, 22]) f.put('steps-broad', 'stone', x, 0, 2, { size: [22, high, 18], seen: 0 });
    for (const s of [-1, 1]) f.put('door', 'wood', s * 2.9, high, 2.2, { size: [5.8, 12.6, undefined], seen: 0 }).put('pier', DARK, s * 7.6, high, 2, { size: [3, 13.6, 3], seen: 0 }).put('balcony', DARK, s * 23.6, 19, 1, { size: [14, 20, 5.6], seen: 0 });
    f.put('box', DARK, 0, high + 13.6, 2.5, { size: [21, 2.6, 5], seen: 0, shade: 1.06 });
    for (const s of [-1, 1]) { const w = g.from(s * 53, 0, 98); w.put('block', DARK, 0, 0, 0, { size: [82, 14, 4], seen: 0 }).put('box', DARK, 0, 14, 0, { size: [83, 1, 5.4], seen: 0, shade: 1.06 }); for (const k of ['front', 'back'] as const) w.walls(82, 4)[k].bays('ashlar', DARK, 82, 0, { size: [undefined, 14], seen: 0 }); g.put('pier', 'stone', s * 11, 0, 98, { size: [4.6, 18, 4.6], seen: 0 }); g.from(s * 8.8, 0, 98, s * 0.9).put('gate-leaf', 'wood', s * -4.4, 0, 0, { size: [8.8, 14, undefined], seen: 0 }); }
    for (const s of [-1, 1]) for (const z of [52, 76]) tree(g, s * 62, z, 11);
  },
};

export const library: Building = {
  id: 'cairhien-royal-library', name: 'The Royal Library of Cairhien', place: 'cairhien-city', ground: [230, 190],
  sign: null,
  says: [
    say('Room after room of books under high vaults.', 'LoC', 50),
    { what: 'The Aiel spared it on purpose when they burned the city, for they destroy no books.', basis: 'book', src: [{ book: 'TGH', ch: 16 }, { book: 'The World of Robert Jordan’s The Wheel of Time', ch: 'Cairhien' }] },
    { what: 'It is square stone, with tall narrow windows.', basis: 'inferred', src: [{ book: 'ACoS', ch: 4 }], why: 'The whole city is built so. Only the inside of the library is told.' },
    { what: 'A walk of pillars along the front, and four plain blocks round a higher hall.', basis: 'guess', why: 'High vaults in many rooms suggest a hall with lower wings. Readers want light and shelter.' },
  ],
  build(g) {
    const b = raised(g.from(0, 0, -10), 212, 6, 150);
    pile(b.from(0, 0, -6), 100, 78, 110, ['front', 'back']);
    for (const s of [-1, 1]) for (const z of [-36, 30]) pile(b.from(s * 74, 0, z), 48, 52, 64, ['front', 'back', s < 0 ? 'left' : 'right']);
    for (const s of [-1, 1]) pile(b.from(s * 74, 0, -3), 40, 40, 8, []);
    for (let i = 0; i < 6; i++) b.put(i === 2 || i === 3 ? 'colonnade-open' : 'colonnade', 'stone', (i - 2.5) * (98 / 6), 0, 49, { size: [98 / 6, 26, 10.5], seen: 0 });
    b.from(0, 0, 49.4).put('door', 'wood', 0, 2, 0.4, { size: [7.6, 15, undefined], seen: 0 });
    for (const x of [-30, 0, 30]) b.put('steps-broad', 'stone', x, -6, 75, { size: [30, 6, 13], seen: 0 });
  },
};
