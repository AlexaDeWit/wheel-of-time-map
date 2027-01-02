// A Borderfort of Malkier: one of the strongholds along the Blight that Cowin's men left almost empty. +z is north, towards the Blight.
import type { Building } from '../format';
import { lamp } from '../borderland/build';
import { grayed, house, lamps, rows, strongDoor, type Main } from '../kandori/build';
import { curtain, gateway, parapet, roundTower, steps } from '../shienar/forts';
import { book, craneBanner, craneFlag, WHITE_CRANE } from './build';
import { DARK, GROUND, PALE, PAVING, SLATE, STONE, TEAL, TRIM } from './stuffs';

const X = 92, Z = 84, WALK = 40, THICK = 16;
export const fort: Building = {
  id: 'malkier-borderfort', name: 'A Borderfort', place: 'malkier-borderfort', ground: [230, 220], sign: null,
  says: [
    { what: 'Borderforts stood along the edge of the Blight, in Malkier as in other Borderlands.', basis: 'book', src: book('EotW', 47, ['Companion', 'Borderforts']) },
    { what: 'When Cowin and Breyan wanted the throne for her son, they drew the soldiers back from these forts. The Trollocs came through like a flood.', basis: 'book', src: book('EotW', 47) },
    { what: 'Malkier was overrun in 953 NE, when Lan was still in his cradle. By 957 the Blight had swallowed all of it.', basis: 'book', src: book('EotW', 47, ['Companion', 'Malkier']) },
    WHITE_CRANE,
    { what: 'The fort is square, with a round tower on each corner, one gate on the side away from the Blight, and a strong house in the middle.', basis: 'guess', why: 'No book describes a Borderfort. Small forts on many frontiers have had this plan.' },
    { what: 'Every tower has a fire basket, to warn the next fort.', basis: 'guess', why: 'The towers of Shienar and Kandor pass signals. Nothing is told of Malkier’s.' },
    { what: 'It is pale gray stone under slate, with a few doors and shutters painted the colour of the lakes.', basis: 'guess', why: 'No colour is told.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [X * 2, 0.1, Z * 2], seen: 0 }).put('strip', PAVING, 0, 0.12, -58, { size: [16, 0.1, 100], seen: 0 });
    grayed(b, () => {
      const north = b.from(0, 0, Z), south = b.from(0, 0, -Z, Math.PI); curtain(north, 0, X * 2 - 30, WALK, { thick: THICK }); steps(b.from(0, 0, Z - THICK, Math.PI), -30, 0, WALK);
      for (const s of [-1, 1]) { curtain(b.from(s * X, 0, 0, (-s * Math.PI) / 2), 0, Z * 2 - 30, WALK, { thick: THICK }); for (const x of [-56, -28, 0, 28, 56]) north.put('arrowslit', 'stone', x, 19, 0.4); }
      const g = gateway(south, 0, 24, 56, { k: 1.15 }); parapet(south, g.w, 56); parapet(south.from(0, 0, -24, Math.PI), g.w, 56);
      for (const s of [-1, 1]) { roundTower(south, s * (g.w / 2 + 9), -6, 26, 64, { slits: 2 }); const a = g.w / 2 + 16, c = X - 14; curtain(south, (s * (a + c)) / 2, c - a, WALK, { thick: THICK }); lamp(south, s * (g.clear + 2.6), 10, 0.3); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) roundTower(b, x * (X - 4), z * (Z - 4), 34, z > 0 ? 74 : 60, { slits: 3, face: Math.atan2(x, z) });
    }, PALE * 0.94);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const h = z > 0 ? 74 : 60; b.put('brazier', DARK, x * (X - 4), h + 0.6, z * (Z - 4), { shade: 1.1 }).put('lamplight', 'glow', x * (X - 4), h + 4, z * (Z - 4), { size: [0.6, 1.1, 0.6], seen: 1 }); if (z > 0) craneFlag(b, x * (X - 12), h + 0.5, Z - 12, { tall: 24 }); }
    const south = b.from(0, 0, -Z, Math.PI); for (const s of [-1, 1]) craneBanner(south, s * 41, 15, 0.7, 1.25);
    // The strong house, and what a garrison needs along the walls.
    const m: Main = { w: 62, deep: 36, h: 40, storeys: 3, rise: 25, body: STONE, shade: PALE, roof: SLATE }, at = b.from(0, 0, 12, Math.PI), walls = house(at, m);
    rows(walls, m, 'front', 6, TEAL, 1, { slits: true, skip: (f, i) => !f && (i === 2 || i === 3) }); rows(walls, m, 'back', 6, TEAL, 1, { slits: true }); for (const k of ['left', 'right'] as const) rows(walls, m, k, 3, TEAL, 1, { slits: true });
    strongDoor(walls.front, 0, { wide: 6.3, high: 10, stone: STONE, bright: TRIM }); lamps(walls.front, [-6, 6], 8); craneBanner(walls.front, 0, 21, 0.4, 0.95); for (const x of [-18, 18]) at.put('chimney-stack', STONE, x, 56, 0, { size: [6.4, 17, undefined], turn: Math.PI / 2, seen: 0, shade: PALE });
    for (const s of [-1, 1]) {
      const r: Main = { w: 84, deep: 22, h: 13, storeys: 1, rise: 15, body: STONE, shade: PALE, roof: SLATE }, side = b.from(s * (X - THICK - 12), 0, 4, (s * Math.PI) / 2), w = house(side, r, ['front', 'left', 'right']);
      for (let i = 0; i < 6; i++) { const x = -35 + i * 14; if (s > 0 || i % 2) w.front.put('window', TEAL, x, 4.4, 0.25, { size: [5, 4.9, undefined] }); else w.front.put('barn-door', 'wood', x, 0, 0.3, { size: [9, 9.4, undefined], shade: 1.05 }); } if (s > 0) { strongDoor(w.front, 0, { stone: STONE, bright: TRIM }); side.put('chimney-stack', STONE, 28, 22, 0, { size: [6, 14, undefined], turn: Math.PI / 2, seen: 0, shade: PALE }); } lamp(w.front, 7, 8, 0.3);
    }
    b.put('well', STONE, 24, 0, -34, { shade: TRIM }).put('trough', STONE, -38, 0, -30, { shade: TRIM }).put('hitchrail', 'wood', -40, 0, -22).put('firewood', 'wood', 40, 0, 46).put('beast-horse', 'wood', -44, 0, -27, { turn: 0.3, shade: 0.8, seen: 4 }).put('beast-horse', STONE, -34, 0, -26, { turn: -0.4, shade: 0.5, seen: 4 });
    for (let i = 0; i < 6; i++) b.put('barrel', 'wood', 50 - (i % 3) * 2.5, 0, 56 + Math.floor(i / 3) * 2.5);
  },
};
