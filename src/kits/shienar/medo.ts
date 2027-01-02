// The docks at Medo, on the night the Amyrlin Seat sails. +z is the River Mora. Its water is at y = 0, and the bank is raised.
import { Biome } from '../../contracts';
import { GROUND, PAVING, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Plot, Raise } from '../format';
import { lamp, stones } from '../borderland/build';
import { IRON } from './forts';
import { house } from './houses';
import { LIFT, MASTS, REACH, WATERLINE } from './river-parts';

const BANK = 7.8, LONG = 150, WIDE = 22, DOCK = 58, X = 190, BACK = 140, T = [{ book: 'TGH', ch: 12 }], CANVAS: Mat = `sail|${Biome.Snow}`, HULLS: readonly (readonly [Mat, number])[] = [['wood', 0.8], ['wood', 1], ['wood', 0.65]];

function ship(b: Raise, x: number, z: number, turn: number, k: number) {
  const at = b.from(x, -WATERLINE, z, turn), [mat, shade] = HULLS[k % HULLS.length];
  at.put('river-ship', mat, 0, 0, 0, { seen: 0, shade }).put('river-masts', 'wood', 0, 0, 0, { seen: 0, shade: 0.95 }).put('river-sails', CANVAS, 0, 0, 0, { seen: 8, shade: 0.9 });
  for (const [d, top] of MASTS) at.put('lantern', IRON, 0, top - 0.3, d - 1, { seen: 2 }).put('lamplight', 'glow', 0, top - 0.1, d, { size: [0.6, 1.1, 0.6], seen: 0 });
}
/** A torch on a tall post. */
const torch = (b: Raise, x: number, z: number) => b.put('torch', 'wood', x, 0, z, { seen: 4 }).put('lamplight', 'glow', x, 8.8, z, { size: [0.6, 1.15, 0.6], seen: 1 });
/** The dressed face of a wall in the water. */
const quay = (wall: Raise, long: number) => wall.bays('quay-stones', 'stone', long, 0, { seen: 5 });
/** A boom on a dock, and a horse in her cradle at the end of it. `up` is how high her feet are. */
function hoist(b: Raise, x: number, z: number, turn: number, up: number | null) {
  const at = b.from(x, 0, z, turn); at.put('boom', 'wood', 0, 0, 0, { seen: 0 }); if (up === null) return;
  const h = at.from(0, up, REACH, 0.9); h.put('beast-horse', 'wood', 0, 0, 0, { shade: 0.9, seen: 4 }).put('canvas-cradle', CANVAS, 0, 0, 0, { seen: 4 }).put('box', IRON, 0, 9.5, 0, { size: [0.14, LIFT - up - 9.5, 0.14], seen: 3 });
}
const plot = (w: number, deep: number, rise: number, body: Mat = 'stone'): Plot => ({ w, deep, h: 9.5, rise, body, roof: 'wood', storeys: 1, place: 'alone' });

export const medo: Building = {
  id: 'medo-docks', name: 'The docks at Medo', place: 'medo', ground: [384, 380], sign: null,
  says: [
    { what: 'Medo is a village as big as Emond’s Field on the Mora, the river between Shienar and Arafel. Its streets are narrow.', basis: 'book', src: T },
    { what: 'Two stone docks stick out into the river like fingers. Each has a pair of small ships at it.', basis: 'book', src: T },
    { what: 'The ships have two masts with lanterns at their heads, and high stout sides. More of them wait out on the water.', basis: 'book', src: T },
    { what: 'Booms and cables lift horses on board, with cradles of canvas under their bellies. Rowing boats carry out archers and pikemen.', basis: 'book', src: T },
    { what: 'It is the night the Amyrlin Seat left for Tar Valon, with Egwene and Nynaeve, by the light of torches.', basis: 'book', src: T },
    { what: 'Medo was burned in the Last Battle.', basis: 'book', src: [{ book: 'AMoL', ch: 13 }, { book: 'Companion' }] },
    { what: 'The houses by the water have steep shingled roofs that come down almost to the ground.', basis: 'inferred', src: [{ book: 'TGH', ch: 10 }], why: 'This is how the villages of Shienar are built elsewhere. The houses of Medo are not described.' },
    { what: 'The docks are 150 feet long, and the ships 60.', basis: 'guess', why: 'The book calls the ships small, but each carries horses and soldiers.' },
    { what: 'There is a store, and a stone edge to the river with bollards along it.', basis: 'guess', why: 'A landing that ships come to needs somewhere to keep goods dry.' },
  ],
  build(whole) {
    const b = whole.from(0, 0, -28), v = b.from(0, BANK, 0), out = LONG + 58;
    b.put('strip', WATER, 0, 0.04, out / 2, { size: [X * 2, 0.1, out], seen: 0 });
    b.put('terrace', GROUND, 0, 0, -BACK / 2 + 8, { size: [X * 2, BANK, BACK - 16], seen: 0 }).put('strip', GROUND, 0, BANK, -BACK / 2 + 8, { size: [X * 2, 0.1, BACK - 16], seen: 0 });
    b.from(0, 0, -BACK + 4, Math.PI).put('terrace-glacis', GROUND, 0, 0, 0, { size: [X * 2, BANK, 24], seen: 0 });
    // The edge of the river, and the two docks.
    b.put('block', 'stone', 0, 0, -5, { size: [X * 2, BANK + 0.2, 10], seen: 0 }); quay(b, X * 2);
    for (const s of [-1, 1]) {
      const d = b.from(s * DOCK, 0, LONG / 2), w = d.walls(WIDE, LONG);
      d.put('block', 'stone', 0, 0, 0, { size: [WIDE, BANK, LONG], seen: 0 }).put('strip', PAVING, 0, BANK + 0.05, 0, { size: [WIDE - 2.4, 0.1, LONG - 1.4], seen: 0 });
      quay(w.left, LONG); quay(w.right, LONG); w.front.put('quay-stones', 'stone', 0, 0, 0, { size: [WIDE * 1.36, undefined, undefined], seen: 5 });
      for (const e of [-1, 1]) { d.put('box', 'stone', e * (WIDE / 2 - 0.5), BANK, 0, { size: [1.4, 0.8, LONG], seen: 3, shade: 1.08 }); for (const z of [-50, -18, 14, 46, 70]) d.put('barrel', IRON, e * (WIDE / 2 - 2.6), BANK - 0.2, z, { size: [1.9, 2.5, 1.9], seen: 3, shade: 1.1 }); }
      const t = b.from(s * DOCK, BANK, 0); for (const z of [16, 62, 108, 144]) { torch(t, -s * 8.4, z); torch(t, s * 8.4, z + 20 > LONG ? z - 12 : z + 20); }
      for (const [e, z] of [[-1, 70], [1, 92]] as const) ship(b, s * DOCK + e * (WIDE / 2 + 12.5), z, e * s > 0 ? 0 : Math.PI, (s > 0 ? 2 : 0) + (e > 0 ? 1 : 0));
      hoist(t, 2 * s, 76, (s * Math.PI) / 2, null); hoist(t, -1.5 * s, 104, (-s * Math.PI) / 2 + s * 0.5, null);
      for (const [x, z] of [[-3, 30], [3, 33], [-2, 44]] as const) t.from(x * s, 0, z, 0.1 * x).put('beast-horse', 'wood', 0, 0, 0, { shade: 0.6 + 0.12 * (x + 3), seen: 4 });
      for (let i = 0; i < 5; i++) t.put('barrel', 'wood', s * 6 + (i % 2) * 2.4 - 3, 0, 124 + i * 1.7, { shade: 0.9 + 0.05 * i });
    }
    hoist(b.from(-DOCK, BANK, 0), 4, 54, -Math.PI / 2, 7.4); hoist(b.from(DOCK, BANK, 0), -4, 50, Math.PI / 2, 9.6);
    // Ships that are loaded already, or wait for their turn, and boats going out to them.
    ship(b, -150, 128, 0.16, 1); ship(b, 152, 104, -0.1, 0); ship(b, 0, 172, 1.35, 2);
    for (const [x, z, a, pikes] of [[-118, 82, -0.5, true], [-10, 66, 0.15, true], [8, 118, 0.3, true], [122, 52, 0.7, false], [-96, 22, 0.2, false], [-165, 30, 0.1, true]] as const) { const at = b.from(x, -0.7, z, a); at.put('rowboat', 'wood', 0, 0, 0, { seen: 4, shade: 0.9 }); if (pikes) at.put('pikes', 'wood', 0, 0.8, 0, { seen: 4 }); }
    // The village: one street along the water, and narrow ones between the houses.
    for (const [x, w, deep, rise, body, back] of [[-160, 34, 25, 32, 'stone', 0], [-112, 38, 25, 33, 'wood', 0], [18, 34, 24, 31, 'stone', 0], [124, 38, 25, 34, 'stone', 0], [-136, 36, 25, 33, 'stone', 1], [0, 36, 25, 32, 'wood', 1], [150, 36, 25, 32, 'wood', 1]] as const) house(v.from(x, 0, back ? -104 : -50, 0.04 * Math.sin(x)), plot(w, deep, rise, body), { part: true });
    const store = v.from(-54, 0, -60), R = { w: 52, deep: 32, rise: 38, up: 13 }, q = store.walls(52, 32); store.put('block', 'stone', 0, 0, 0, { size: [52, 13, 32], seen: 0 }).roof('shingles', 'wood', { ...R, shade: 1.1 }).gables('wood', R); stones(q.front, 'stone', 52, 13); stones(q.left, 'stone', 32, 13); stones(q.right, 'stone', 32, 13);
    q.front.put('door-wagon', 'wood', 0, 0, 0.3, { size: [12, 11.4, undefined], shade: 1.1 }); for (const s of [-1, 1]) { lamp(q.front, s * 8, 8, 0.3); q.front.put('window-shuttered', 'wood', s * 17, 5, 0.2); }
    for (let i = 0; i < 7; i++) v.put('barrel', 'wood', -36 + (i % 4) * 2.5, 0, -30 + Math.floor(i / 4) * 2.5); v.put('firewood', 'wood', -84, 0, -46).put('well', 'stone', 62, 0, -72).put('trough', 'stone', 72, 0, -70).put('hitchrail', 'wood', 92, 0, -40);
    for (const x of [-176, -130, -84, -20, 30, 84, 140, 178]) torch(v, x, -11);
    for (const [x, z, a] of [[86, -36, 0.2], [96, -35, -0.3], [-66, -22, 1.4], [48, -24, -1.2], [60, -19, -1.4]] as const) v.from(x, 0, z, a).put('beast-horse', 'wood', 0, 0, 0, { shade: 0.55 + 0.01 * Math.abs(x % 50), seen: 4 });
  },
};
