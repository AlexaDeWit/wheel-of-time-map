// A granary by Southharbor, with the harbor wall and a stretch of the roofed wharf behind it.
import type { Building, Raise } from '../format';
import { book, clad, corners, entrance, frieze, hang, lamp, line, lowShell, SIDES } from './build';
import { CREAM, DARK, GOLD, PAVING, POOL, REDSTONE, SACK, SLATE, TILE, WHITE } from './mats';

const GLOUCESTER = { work: 'North Warehouse, Gloucester Docks: list entry 1245466', author: 'Historic England', url: 'https://historicengland.org.uk/listing/the-list/list-entry/1245466', note: 'Built for corn merchants in 1826 to 1827: brick with stone sills and cornice under slate, four storeys and an attic over a vaulted basement, and a gabled hoist at the eaves above each column of loading doors.' };
const GDANSK = { work: 'Granary Island', author: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Granary_Island', note: 'Granaries stood by the river at Gdańsk from the 14th century, and grew to about 300.' };

/** One front of the granary: loading doors one over another under a hoist, and hatches between. */
function face(wall: Raise, w: number, floors: number, floor: number, doors: readonly number[]) {
  const h = floors * floor;
  for (const x of doors) {
    wall.put('coach-arch', WHITE, x, 0, 0.2, { size: [13.4, 12.2, undefined], seen: 0 }).put('coach-doors', 'wood', x, 0, 0.3, { size: [9.65, 10.95, undefined], seen: 0 });
    for (let k = 1; k < floors - 1; k++) wall.put('barn-door', 'wood', x, k * floor + 1.2, 0.3, { size: [7.8, 7.6, undefined], shade: 0.95 }).put('box', WHITE, x, k * floor + 0.5, 0.7, { size: [9.2, 0.7, 1.8], seen: 2 });
    wall.put('hoist', 'wood', x, h - floor + 0.9, 0.25, { size: [7, 12, 6], seen: 0, shade: 1.05 });
  }
  const n = Math.round(w / 8.6);
  for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (w - 4); if (doors.every((d) => Math.abs(d - x) > (k ? 6.4 : 8.6))) wall.put('hatch', WHITE, x, k * floor + 4, 0.25, { shade: 1.04 }); }
}

/** The granary by itself, 156 by 48 with its middle at 0. Its loading doors look to +z and to -z. */
export function granaryHall(b: Raise) {
  const W = 156, D = 48, F = 4, H = 11.4, h = F * H, at = b, box = { w: W, deep: D, h }, w = lowShell(at, { ...box, rise: 18, body: WHITE, roof: SLATE }), doors = [-52, 0, 52];
  clad(w, box, 'ashlar', WHITE, SIDES, 0.95); corners(w, box, WHITE); line(w, box, 'cornice', WHITE, h - 1.9, ['left', 'right']); line(w, box, 'footing', 'stone', 0, SIDES, 2);
  for (const k of ['front', 'back'] as const) { face(w[k], W, F, H, doors); for (const x of [-77, -26, 26, 77]) for (let i = 0; i < 2; i++) w[k].put('pier', WHITE, x, i * h / 2, 0.1, { size: [2.6, h / 2, 1.2], seen: 3, shade: 1.03 }); }
  frieze(w, box, 'frieze', H * 1 + 0.2, ['left', 'right']);
  for (const k of ['left', 'right'] as const) { for (let f = 0; f < F; f++) for (const x of [-15, -5, 5, 15]) if (f || Math.abs(x) > 9) w[k].put('hatch', WHITE, x, f * H + 4, 0.25, { shade: 1.04 }); entrance(w[k], 0, WHITE, 9.4); w[k].put('hatch', WHITE, 0, h + 5, 0.1); }
  hang(w.front, -43.4, 13.2, [['wheat', GOLD, 1.3]], DARK); for (const x of doors) for (const s of [-1, 1]) lamp(w.front, x + s * 7.9, 7);
  for (const x of [-26, 26]) { at.put('cupola', WHITE, x, h + 18 - 4, 0, { size: [11, 15, 11], seen: 7 }).put('cupola-dome', SLATE, x, h + 18 + 10.3, 0, { size: [11, 9.5, 11], seen: 7, shade: 0.6 }); }
}

export const granary: Building = {
  id: 'harbor-granary', name: 'A granary at Southharbor', place: 'tar-valon', ground: [230, 250],
  sign: { what: 'An ear of wheat is on the sign.', basis: 'guess', why: 'The granary itself is ours, and so is its sign.' },
  says: [
    { what: 'The books never show a granary in Tar Valon. This one is imagined.', basis: 'guess', why: 'They do say that the city would starve inside a month if nothing came in by its harbors (CoT 17), and that it is larger than Caemlyn and Cairhien together (ACoS 11). So much bread has to lie somewhere near the ships.' },
    { what: 'Cairhien, which also lives by its river, has tall granaries on the far bank, great windowless buildings of stone.', basis: 'book', src: book('TGH', 25, ['LoC', 54]) },
    { what: 'Southharbor is a huge round basin made by Ogier, inside high walls of white stone streaked with silver. One long wharf runs round it, most of it under a roof, with lamps on the beams.', basis: 'book', src: book('TDR', 32) },
    { what: 'An arch of polished redstone leads through to the wharf.', basis: 'book', src: book('TDR', 32) },
    { what: 'Broad steps go down from that arch to the wharf. They are missing here.', basis: 'guess', why: 'The gallery’s ground is flat, so wharf and street lie level.' },
    { what: 'Floors stacked one over another, with loading doors in a line under each hoist, and small openings with slats to keep the grain dry.', basis: 'history', read: [GLOUCESTER], why: 'Corn stores beside water were built so for centuries. The slats are ours.' },
    { what: 'This is one granary of many, all close together.', basis: 'history', read: [GDANSK], why: 'A river port that lived by grain came to have hundreds.' },
    { what: 'Carved ears and leaves run round it, as on any house in the quarter.', basis: 'inferred', src: book('TDR', 30), why: 'Even the shops that sell ships’ goods are carved there.' },
  ],
  build(b) {
    granaryHall(b.from(0, 0, 62));
    b.put('strip', PAVING, 0, 0, 0, { size: [226, 0.1, 246], seen: 0 });
    for (const [x, z, t] of [[-64, 96, 0.3], [30, 97, 1.5], [70, 99, -0.5]]) b.put('grain-cart', 'wood', x, 0, z, { turn: t, seen: 0 }).put('sacks', SACK, x, 2.7, z, { turn: t + Math.PI / 2, size: [7.2, 3.1, 4.2], seen: 0 });
    for (const [x, z] of [[-40, 92], [13, 92], [-14, 20], [62, 22], [-64, 26], [38, 14]]) b.put('sacks', SACK, x, 0, z, { turn: b.between(-0.2, 0.2), seen: 3, shade: b.between(0.9, 1.1) });
    for (let i = 0; i < 6; i++) b.put('barrel', 'wood', 84 + (i % 3) * 2.5, 0, 24 + Math.floor(i / 3) * 2.6, { shade: b.between(0.88, 1.12) });
    // The harbor wall, and the arch.
    const Z = -24, high = 32, thick = 13, A = 20, side = 103, wall = (x: number, wide: number) => { const q = b.from(x, 0, Z); q.put('block', WHITE, 0, 0, 0, { size: [wide, high, thick], seen: 0 }); const s = q.walls(wide, thick); for (const k of ['front', 'back'] as const) { s[k].bays('ashlar-great', WHITE, wide, 0, { size: [undefined, high], seen: 0 }); s[k].from(0, high, -1.2).bays('battlement', WHITE, wide, 0, { seen: 0 }); } };
    for (const s of [-1, 1]) { wall(s * (A / 2 + side / 2), side); b.put('box', REDSTONE, s * 8.6, 0, Z, { size: [3.6, 24, thick - 1.6], seen: 0, shade: 1.1 }); }
    b.put('box', REDSTONE, 0, 24, Z, { size: [A, high - 24, thick - 1.6], seen: 0, shade: 1.1 }); for (const t of [0, Math.PI]) b.from(0, 0, Z, t).put('archway', REDSTONE, 0, 0, thick / 2 - 0.6, { size: [A, undefined, undefined], seen: 0, shade: 1.25 }).from(0, high, thick / 2 - 1.2).put('battlement', WHITE, 0, 0, 0, { size: [A, undefined, undefined], seen: 0 });
    // The wharf under its roof, and the edge of the basin.
    const P = b.from(0, 0, -52), L = 210, n = 15, one = L / n; for (const z of [-14, 14]) for (let i = 0; i < n; i++) P.put('wharf-post', 'wood', (i + 0.5) * one - L / 2, 0, z, { seen: 0 }); P.roof('tiles-low', TILE, { w: L, deep: 30, rise: 9.5, up: 13, shade: 1.55 }).gables('wood', { w: L, deep: 30, rise: 9.5, up: 13 });
    for (let i = 0; i < n; i += 2) for (const z of [-14, 14]) { const q = P.from((i + 0.5) * one - L / 2, 8, z + 0.5); lamp(q, 0, 0); }
    for (const [x, z, k] of [[-80, 4, 0], [-50, -3, 1], [-30, 6, 0], [34, 2, 1], [60, -4, 0], [88, 5, 0]]) if (k) P.put('grain-cart', 'wood', x, 0, z, { turn: 1.4, seen: 0 }).put('sacks', SACK, x, 2.7, z, { turn: 1.4 + Math.PI / 2, size: [7.2, 3.1, 4.2] }); else P.put('sacks', SACK, x, 0, z, { seen: 3 });
    for (let i = 0; i < 8; i++) P.put('barrel', 'wood', b.between(-98, 98), 0, b.between(-8, -3), { shade: b.between(0.88, 1.12) });
    b.put('strip', CREAM, 0, 0.06, -77, { size: [226, 0.5, 4], seen: 0, shade: 0.8 }).put('strip', POOL, 0, 0.05, -101, { size: [226, 0.1, 44], seen: 0 });
  },
};
