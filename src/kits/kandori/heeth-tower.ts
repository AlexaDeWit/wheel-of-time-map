// Heeth Tower, on the edge of the Blight: a tower whose lower floors are a trap. The Blight is to the north, behind it.
import type { Building } from '../format';
import { book, grayed, lamps, stable, strongDoor, wagon, yardWall } from './build';
import { flag } from './gate';
import { DARK, GRAY, GREEN, GROUND, PAVING, STEEL, STONE } from './stuffs';

/** Across its foot, the radius of its shaft, and the walk on top. Storeys start at these heights: three in the trap, then four. */
const THICK = 72, R = 32, HIGH = 102, FLOORS = [0, 14, 27, 40, 55, 70, 85] as const;
const T = book('ToM', 'prologue');

export const heeth: Building = {
  id: 'heeth-tower', name: 'Heeth Tower', place: 'heeth-tower', ground: [200, 196], sign: null,
  says: [
    { what: 'Two hundred and fifty soldiers watch over the Blight from this tower, and the Blight has crept nearly to its foot.', basis: 'book', src: T },
    { what: 'Its lowest forty feet are a trap. Whoever fights a way up three floors of soldiers’ quarters finds no stair to the fourth.', basis: 'book', src: T },
    { what: 'To get beyond the second level one has to go outside, by a narrow ramp that ends at the fourth. It is made to be dropped, and archers look straight down on it.', basis: 'book', src: T },
    { what: 'Upstairs, several doors in a passage look alike, and only one hides the stair. Slits open on the steps below, for bowmen.', basis: 'book', src: T },
    { what: 'It has seven levels.', basis: 'inferred', src: T, why: 'A boy comes to the top out of breath from a run up seven of them.' },
    { what: 'Great works of steel, mirrors and lamps on the roof flash messages east and west along the Blight, and south from tower to tower to the palace in Chachin.', basis: 'book', src: T },
    { what: 'In a siege wooden galleries go up round the top and the firepots are lit.', basis: 'book', src: T },
    { what: 'Here they stand only on the side towards the Blight.', basis: 'guess', why: 'So that both the galleries and the battlements can be seen.' },
    { what: 'Boys on fast horses carry the news when mirrors won’t do, and merchants come to trade with the commander.', basis: 'book', src: T },
    { what: 'It fell to the Trollocs as the Last Battle began, and smoke rose from it.', basis: 'book', src: book('ToM', 'epilogue') },
    { what: 'It is round, of gray stone, and 102 feet to its roof.', basis: 'guess', why: 'Only the forty feet of the trap are told. Four more floors of a good height come to this.' },
    { what: 'The walled yard, its stable and well, and the tiles on the stable’s roof.', basis: 'guess', why: 'The riders’ horses had to stand somewhere. Near the Blight that means behind a wall.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 14, { size: [176, 0.1, 150], seen: 0 }).put('strip', PAVING, 0, 0.1, 64, { size: [14, 0.1, 62], seen: 0 });
    const t = b.from(0, 0, -22);
    /** On the wall of the tower, `a` round from the south side towards the east. */
    const wall = (a: number, out = 0) => t.from((R + out) * Math.sin(a), 0, (R + out) * Math.cos(a), -a);
    t.put('drum', STONE, 0, 0, 0, { size: [THICK, HIGH, THICK], seen: 0, shade: GRAY }).put('drum-top', STONE, 0, HIGH - 4.6, 0, { size: [84, 12, 84], seen: 0, shade: GRAY });
    // The one door on the ground, and the floors of the trap.
    strongDoor(wall(0, 2.6), 0, { wide: 6.2, high: 10.2 }); wall(0, 2.2).put('box', STONE, 0, 0, -1.6, { size: [11, 12.6, 4], seen: 0, shade: GRAY * 1.12 }); lamps(wall(0, 2.4), [-5.2, 5.2], 9);
    for (const [y, n, from] of [[5, 7, 0.45], [FLOORS[1] + 4, 8, 0.2], [FLOORS[2] + 4, 9, 0.5]] as const) for (let i = 0; i < n; i++) wall(from + (i / n) * Math.PI * 2, y < 8 ? 2 : 0).put('arrowslit', STONE, 0, y, -0.2, { size: [undefined, 6, undefined], shade: GRAY * 1.1 });
    // The ramp: it leaves a door on the second level and winds past slits to a door on the fourth.
    const a0 = 0.62, bays = 9, each = 0.292, lift = (FLOORS[3] - FLOORS[1]) / bays;
    for (let i = 0; i < bays; i++) wall(a0 + (i + 0.5) * each, -0.35).put('drop-ramp', 'wood', 0, FLOORS[1] + i * lift - 5 * (lift / 3) + 0.2, 0, { size: [10.6, 8 * (lift / 3), undefined], shade: 1.1, seen: 5 });
    for (const [a, y] of [[a0 - 0.1, FLOORS[1] + 0.4], [a0 + bays * each + 0.1, FLOORS[3] + 0.4]] as const) { const w = wall(a); w.put('box', STONE, 0, y - 0.6, -0.9, { size: [7, 10, 1.8], seen: 4, shade: GRAY * 1.15 }).put('door-strapped', 'wood', 0, y, 0.9, { size: [4.8, 8, undefined], shade: 1.1 }).put('box', 'wood', 0, y - 0.7, 2.4, { size: [7, 0.6, 5], seen: 4 }); for (const x of [-2.6, 2.6]) w.put('box', 'wood', x, y - 2.6, 1.5, { size: [0.6, 1.9, 3], seen: 3, shade: 0.8 }); }
    // Over the trap: rooms with windows, the commander’s among them, and slits between.
    for (let k = 3; k < 7; k++) for (let i = 0; i < 8; i++) {
      const a = ((i + (k % 2) / 2) / 8) * Math.PI * 2 + 0.2, south = Math.cos(a) > 0.15;
      if (k === 3 && Math.abs(a - (a0 + bays * each + 0.1)) < 0.4) continue;
      if (south && k > 3) wall(a).put('window-shuttered', 'wood', 0, FLOORS[k] + 4, -0.15, { size: [4.8, 5, undefined] }); else wall(a).put('arrowslit', STONE, 0, FLOORS[k] + 4, -0.2, { size: [undefined, 6.4, undefined], shade: GRAY * 1.1 });
    }
    // The roof. Galleries on the north side, fires, and the works.
    const top = HIGH + 0.4;
    for (let i = -4; i <= 4; i++) { const a = Math.PI + i * 0.285; t.from(39.4 * Math.sin(a), 0, 39.4 * Math.cos(a), -a).put('hoarding', 'wood', 0, HIGH - 2, 0, { seen: 0 }).put('box', 'wood', 0, HIGH + 9.4, 2.6, { size: [13, 0.6, 9], seen: 0, shade: 0.85 }); }
    const on = t.from(0, top, 0), big = 1.36, up = on.from(0, 5, 0);
    on.put('block', STONE, 0, 0, 0, { size: [34, 5, 34], seen: 0, shade: GRAY * 1.05 }); up.put('signal-works', DARK, 0, 0, 0, { size: [24 * big, 18.6 * big, 24 * big], seen: 0, shade: 1.3 });
    for (let k = -1; k <= 1; k++) { const a = k * Math.PI / 2, at = up.from(8.4 * big * Math.sin(a), 0, 8.4 * big * Math.cos(a), -a); at.put('mirror', STEEL, 0, 2.5, -2.4, { size: [14, 14, 5.4], seen: 0, shade: 1.35 }); at.put('box', DARK, 0, -0.4, -0.7, { size: [0.9, 10.2, 0.9], seen: 0 }).put('box', DARK, 0, -0.6, 4.4, { size: [1.2, 1, 1.2], seen: 0 }); at.put('lamp-shelf', DARK, 0, 0.1, 4.4, { size: [7.6, undefined, undefined], shade: 1.3, seen: 3 }); for (const x of [-2.85, -0.95, 0.95, 2.85]) at.put('lamplight', 'glow', x, 1, 4.4, { seen: 1 }); }
    for (const a of [2.2, 2.8, 3.5, 4.1]) { const at = on.from(31 * Math.sin(a), 0, 31 * Math.cos(a), -a); at.put('kettle', DARK, 0, 0, 0, { shade: 1.15 }).put('lamplight', 'glow', 0, 0.4, 0, { size: [0.6, 1, 0.6], seen: 1.5 }); }
    for (const [x, z] of [[-20, 16], [-22.5, 14.5], [-19, 19], [22, -12], [24, -9]]) on.put('barrel', 'wood', x, 0, z);
    on.put('box', STONE, 21, 0, 21, { size: [10, 9.5, 10], seen: 0, shade: GRAY }).put('box', 'wood', 21, 9.5, 21, { size: [11.4, 0.7, 11.4], seen: 3, shade: 0.9 }); on.from(21, 0, 16, Math.PI).put('door-strapped', 'wood', 0, 0.1, 0, { size: [4.2, 7.4, undefined] });
    flag(t, -24, top, 20, 0.4);
    // The yard.
    const X = 88, Z = 88, N = -18, H = 15;
    yardWall(b, [-X, Z], [-9, Z], H); yardWall(b, [9, Z], [X, Z], H); for (const s of [-1, 1]) yardWall(b, [s * X, s > 0 ? Z : N], [s * X, s > 0 ? N : Z], H); yardWall(b, [X, N], [31, N], H); yardWall(b, [-31, N], [-X, N], H);
    grayed(b, () => { for (const s of [-1, 1]) b.put('block', 'stone', s * 13, 0, Z, { size: [10, 22, 11], seen: 0 }).put('box', 'stone', s * 13, 22, Z, { size: [11.6, 1.4, 12.6], seen: 3, shade: 1.1 }); b.put('box', 'stone', 0, 17, Z, { size: [16.4, 5, 7], seen: 0 }); });
    for (const s of [-1, 1]) b.from(s * 8.3, 0, Z - 5, (s * Math.PI) / 2).put('coach-doors', 'wood', 0, 0, 0, { size: [9, 13, undefined], shade: 1, seen: 5 });
    lamps(b.from(0, 0, Z + 5.5), [-13, 13], 9);
    stable(b.from(66, 0, 36, Math.PI / 2), { w: 76, deep: 26, rise: 17, body: STONE, shade: GRAY * 1.05, roof: GREEN }, [-0.3, 0, 0.3]);
    b.put('well', STONE, -40, 0, 40, { shade: GRAY * 1.3 }).put('hitchrail', 'wood', 40, 0, 62).put('trough', STONE, 40, 0, 22, { shade: GRAY * 1.3 }).put('firewood', 'wood', -84, 0, 30, { size: [9, 5.6, undefined], turn: Math.PI / 2 }).put('firewood', 'wood', -84, 0, 42, { size: [9, 5.6, undefined], turn: Math.PI / 2 });
    wagon(b, -52, 64, 0.3, true); wagon(b, -28, 70, 0.1, false); for (let i = 0; i < 6; i++) b.put('barrel', 'wood', -70 + (i % 3) * 2.5, 0, 54 + Math.floor(i / 3) * 2.5, { shade: 0.9 + 0.2 * b.rng() });
  },
};
