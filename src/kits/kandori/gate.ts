// A gate of Canluum: the wall, the dry moat in front of it, and one of the five bridges.
// The bottom of the moat is at y = 0, and the ground on both sides is raised. On the map the moat is dug: see `moat` in format.ts.
import { GRASS, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { curtain, gateway, parapet, roundTower, steps } from '../shienar/forts';
import { lamp } from '../borderland/build';
import { book, grayed, house, rows, strongDoor, type Main } from './build';
import { GRAY, GREEN, GROUND, LINEN, PAVING, SCARLET, STONE, tone } from './stuffs';

/** Half the width of it all, the moat's depth and breadth, the walk of the wall over the ground, and where things lie along z. */
const X = 205, DEEP = 30, MOAT = 150, WALK = 52, FACE = -38, LIP = FACE + MOAT, FAR = 60, BACK = -172, FLAT = 62;

/** The Red Stag on white, hung down a wall. `y` is the foot of the cloth. */
function stagBanner(wall: Raise, x: number, y: number, z: number, big: number) {
  wall.put('banner', LINEN, x, y, z, { size: [8 * big, 16 * big, undefined], seen: 8 }).put('stag', SCARLET, x, y + 5.2 * big, z + 0.55, { size: [5.6 * big, 6 * big, undefined], seen: 5, shade: 1.35 });
}
export function flag(b: Raise, x: number, y: number, z: number, turn: number) { b.put('pole', 'wood', x, y, z, { size: [0.9, 28, 0.9], seen: 6 }); b.from(x, y + 22.4, z, turn).put('pennant', SCARLET, 0, 0, 0, { seen: 6, shade: 1.3 }); }
/** A round tower with battlements, and inside those a watch room under a cone of green tile. */
export function tower(b: Raise, x: number, z: number, thick: number, high: number, face: number, roof: Mat = GREEN) {
  roundTower(b, x, z, thick, high, { slits: 2, face });
  const k = thick / 36, r = 13 * k;
  b.put('drum', STONE, x, high - 2, z, { size: [20 * Math.max(1, k), 20, 20 * Math.max(1, k)], seen: 0, shade: GRAY }).put('cone-roof', roof, x, high + 17.8, z, { size: [r * 2 + 1, 27 * k, r * 2 + 1], seen: 0, shade: tone(roof) });
  for (let i = 0; i < 4; i++) { const a = face + (i * Math.PI) / 2, q = 8.4 * Math.max(1, k); b.from(x + q * Math.sin(a), 0, z + q * Math.cos(a), -a).put('arrowslit', STONE, 0, high + 7, 0, { size: [undefined, 6, undefined], shade: GRAY }); }
}

export const gate: Building = {
  id: 'canluum-gate', name: 'A gate of Canluum', place: 'canluum', ground: [412, 470], sign: null, moat: { deep: DEEP, near: FACE, far: LIP, wall: FACE - 13 },
  says: [
    { what: 'High gray walls with towers, and a dry moat round them, fifty paces wide and ten deep.', basis: 'book', src: book('NS', 15) },
    { what: 'Five broad bridges of stone cross it. Each has towers at both ends, as tall as the towers of the wall.', basis: 'book', src: book('NS', 15) },
    { what: 'By day the gates, plated with iron, stand open. A stone guardhouse stands inside. At night they are barred, with lamps near them.', basis: 'book', src: book('NS', 15, ['NS', 19]) },
    { what: 'Guards at the outer towers look under every hood before they let anyone cross. They wear the Red Stag of Lord Varan, whose crest has antlers.', basis: 'book', src: book('NS', 15) },
    { what: 'The road outside is beaten nearly as hard as stone, and stony hills stand round.', basis: 'book', src: book('NS', 15) },
    { what: 'The towers at the inner end of the bridge are the ones beside the gate.', basis: 'guess', why: 'The moat runs along the foot of the wall, so there is no room for a second pair.' },
    { what: 'The wall is 52 feet high. Its towers are round, with a watch room under green tile.', basis: 'guess', why: 'No measure or shape is given. Fal Dara’s wall, built against the same enemy, is fifty.' },
    { what: 'The bridge has three arches.', basis: 'guess', why: 'The book says stone, and fifty paces is far for one.' },
    { what: 'A white ground behind the Stag.', basis: 'guess', why: 'Only the Stag’s own colour is told.' },
  ],
  build(b) {
    const city = b.from(0, DEEP, 0), up = LIP + FLAT;
    b.put('strip', GROUND, 0, 0, FACE + MOAT / 2, { size: [X * 2 - 2, 0.15, MOAT], seen: 0, shade: 0.72 });
    // Ground on both sides, falling away behind.
    b.put('terrace', STONE, 0, 0, (FACE + BACK) / 2, { size: [X * 2, DEEP, FACE - BACK], seen: 0, shade: GRAY }).put('terrace', STONE, 0, 0, LIP + FLAT / 2, { size: [X * 2, DEEP, FLAT], seen: 0, shade: GRAY });
    b.put('terrace-glacis', GRASS, 0, 0, up + FAR / 2, { size: [X * 2, DEEP, FAR], seen: 0 }); b.from(0, 0, BACK - FAR / 2, Math.PI).put('terrace-glacis', GROUND, 0, 0, 0, { size: [X * 2, DEEP, FAR], seen: 0 });
    city.put('strip', GRASS, 0, 0.02, LIP + FLAT / 2 + 1, { size: [X * 2, 0.12, FLAT - 1.4], seen: 0 }).put('strip', GROUND, 0, 0.02, (FACE + BACK) / 2, { size: [X * 2, 0.12, FACE - BACK], seen: 0 });
    city.put('strip', PAVING, 0, 0.1, LIP + FLAT / 2, { size: [30, 0.12, FLAT], seen: 0 }).put('strip', PAVING, 0, 0.1, (FACE + BACK) / 2, { size: [30, 0.12, FACE - BACK], seen: 0 }).put('strip', PAVING, 0, 0.08, -86, { size: [X * 2 - 8, 0.12, 24], seen: 0 });
    // The road goes on down the slopes.
    for (const [z, turn] of [[up + FAR / 2, 0], [BACK - FAR / 2, Math.PI]] as const) b.from(0, 0, z, turn).put('terrace-glacis', PAVING, 0, 0.25, 0, { size: [30, DEEP, FAR], seen: 0 });
    for (const [z, turn] of [[FACE, 0], [LIP, Math.PI]] as const) b.from(0, 0, z, turn).bays('ashlar-great', STONE, X * 2, 0, { size: [undefined, DEEP - 0.5], seen: 10, shade: GRAY * 0.92 });
    for (const s of [-1, 1]) b.from(s * (X + 18) / 2, DEEP, LIP + 2.4).bays('moat-wall', STONE, X - 18, 0, { seen: 5, shade: GRAY * 1.1 });

    // The bridge.
    for (let i = 0; i < 3; i++) {
      const at = b.from(0, 0, FACE + 25 + i * 50, Math.PI / 2);
      at.put('moat-arch', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.08 });
      for (const s of [-1, 1]) at.put('bridge-wall', STONE, 0, DEEP, s * 15.1, { seen: 0, shade: GRAY * 1.12 });
    }
    for (const z of [0, 50]) for (const s of [-1, 1]) b.put('block', STONE, s * 18, 0, FACE + 50 + z, { size: [6.5, DEEP + 2.6, 8], seen: 0, shade: GRAY * 1.05 }).put('lamp-post', 'wood', s * 17.4, DEEP + 2.6, FACE + 50 + z, { seen: 5, shade: 0.8 }).put('lamplight', 'glow', s * 17.4, DEEP + 12.9, FACE + 50 + z, { size: [0.55, 1, 0.55], seen: 1.5 });
    city.put('strip', PAVING, 0, 0.12, FACE + MOAT / 2, { size: [28.4, 0.12, MOAT], seen: 0, shade: 0.95 });

    grayed(b, () => {
      // The wall, its gate and its towers.
      const w = city.from(0, 0, FACE - 3), g = gateway(w, 0, 34, 64, { k: 1.4 });
      parapet(w, g.w, 64);
      const from = (x: number, far: number) => { for (const s of [-1, 1]) curtain(w, (s * (x + far)) / 2, far - x, WALK, { thick: 20 }); };
      from(g.w / 2 + 30, 152); from(176, X);
      for (const s of [-1, 1]) {
        tower(w, s * (g.w / 2 + 16), -12, 38, 84, 0); w.put('block', 'stone', s * (g.w / 2 + 14), 0, -22, { size: [28, 64, 24], seen: 0 });
        tower(w, s * 164, -6, 34, 80, 0); stagBanner(w, s * (g.w / 2 + 16), 34, 7.2, 1.2);
        for (const x of [70, 130]) w.put('arrowslit', 'stone', s * x, 24, 0.3);
        lamp(w, s * (g.clear + 3.4), 10, 0.3); lamp(w.from(0, 0, -34, Math.PI), s * (g.clear + 3.4), 10, 0.3);
      }
      const inside = w.from(0, 0, -20, Math.PI); steps(inside, -128, 0, WALK); steps(inside, 66, 0, WALK);
      // The towers at the far end of the bridge, and the arch that the guards stand under.
      const o = city.from(0, 0, LIP + 30), h = gateway(o, 0, 20, 46, { k: 1.4 }); parapet(o, h.w, 46); parapet(o.from(0, 0, -20, Math.PI), h.w, 46);
      for (const s of [-1, 1]) { tower(o, s * (h.w / 2 + 16), -10, 36, 84, 0); stagBanner(o, s * (h.w / 2 + 16), 34, 8.6, 1.1); lamp(o, s * (h.clear + 3.4), 10, 0.3); }
    });
    flag(city, 30, 124, FACE - 15, 0.4); flag(city, -30, 124, FACE - 15, 0.4); flag(city, 30, 124, LIP + 20, 0.4);

    // The guardhouse, and what a guard needs.
    const at = city.from(56, 0, -128), m: Main = { w: 54, deep: 28, h: 21, storeys: 2, rise: 21, body: STONE, shade: GRAY * 1.08, roof: GREEN }, back = house(at, m).back, walls = at.walls(m.w, m.deep);
    rows(walls, m, 'back', 5, 'wood', 1.1, { skip: (k, i) => !k && i === 2, slits: true }); rows(walls, m, 'front', 5, 'wood', 1.1, { slits: true }); for (const k of ['left', 'right'] as const) rows(walls, m, k, 2, 'wood', 1.1, { slits: true });
    strongDoor(back, 0); lamp(back, 5, 7, 0.3); at.put('chimney-stack', STONE, 18, 33, 0, { size: [6, 15, undefined], turn: Math.PI / 2, shade: GRAY, seen: 0 }); stagBanner(walls.left, 0, 9, 0.5, 0.75);
    city.put('hitchrail', 'wood', 60, 0, -104).put('trough', STONE, 36, 0, -104, { shade: GRAY * 1.1 }).put('brazier', 'stone', 20, 0, -78, { shade: 0.5 }).put('brazier', 'stone', -20, 0, LIP + 42, { shade: 0.5 });
    for (const s of [-1, 1]) city.put('lamp-post', 'wood', s * 20, 0, -134, { seen: 5, shade: 0.8 }).put('lamplight', 'glow', s * 20, 10.3, -134, { size: [0.55, 1, 0.55], seen: 1.5 });
    city.put('barrel', 'wood', -24, 0, -76).put('barrel', 'wood', -26.4, 0, -75.4);
  },
};
