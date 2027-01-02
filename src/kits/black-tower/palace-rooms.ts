// The upper storey of Taim's palace: a hall behind the doors, and the throne room under the great dome. See docs/ROOMS.md.
import { DARK } from '../../layers/settlements/kits';
import { at } from '../../story/when';
import type { Raise } from '../format';
import type { Finish, Inside, Rooms } from '../rooms';
import { CEILING, COLUMNS, DOME, SIDES, WALL } from './palace-parts';
import { BLACK, book, CANVAS, GOLD, INK, MARBLE, OAK, RED } from './stuffs';

/** In the building's own feet: the floor, the middle of the throne room, the inner face of the front wall, and how high the dome rises over the ring. */
const FLOOR = 18.5, MID = -100, FRONT = -58, RISE = 25, LOW = 17.1, Q = Math.PI / 2, TAU = Math.PI * 2;
const marble: Finish = { mat: MARBLE, shade: 0.95 }, tiles: Finish = { mat: RED, lay: 'tiles', mats: [RED, DARK], size: 2, shade: 1.1 };

/** A tall lamp with its mirror. The light comes from in front of it. */
function stand(r: Rooms, b: Raise, x: number, z: number, turn: number, strength: number) {
  b.from(x, 0, z, turn).put('stand-lamp', GOLD, 0, 0, 0).put('lamplight', 'glow', 0, 6, 0.1, { size: [0.5, 1, 0.5] });
  r.light(x - 1.6 * Math.sin(turn), FLOOR + 6.8, z + 1.6 * Math.cos(turn), strength);
}

export const inside: Inside = {
  opens: at('WH', 0), // with the village in layers/settlements/black-tower.ts
  says: [
    { what: 'In the throne room a ring of black columns, cut in spirals, carries the largest dome. It is gilded within and half full of gilded lamps on chains, and tall lamps with mirrors stand along the curved wall.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Taim sat on a massive gilded chair, raised on a dais of white marble.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Floors of red and black tile, and hangings that show battles.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'The hall behind the doors, the number of columns and lamps, and the sizes of the rooms.', basis: 'guess', why: 'The novel gives no measures. About a hundred men stood along the sides of the throne room.' },
  ],
  build(r) {
    r.room({ id: 'hall', name: 'The hall behind the doors', x: [-13.3, 13.3], z: [MID + WALL + 0.6, FRONT], y: [FLOOR, FLOOR + 17.5], floor: tiles, walls: marble, ceiling: { ...marble, shade: 0.9 }, spot: [0, FRONT - 3, Math.PI] });
    const R = WALL / Math.cos(Math.PI / SIDES);
    r.room({ id: 'throne-room', name: 'Taim’s throne room', plan: Array.from({ length: SIDES }, (_, i) => { const a = ((i + 0.5) / SIDES) * TAU; return [R * Math.sin(a), MID + R * Math.cos(a)] as const; }), y: [FLOOR, FLOOR + CEILING], vault: { rise: RISE }, floor: tiles, walls: marble, ceiling: { mat: GOLD, shade: 0.8 }, spot: [0, MID + 25, Math.PI] });
    r.door({ at: [0, FRONT], turn: 0, w: 12, h: 14.5, y: FLOOR, out: 3.8, mat: MARBLE, shade: 1.05, leaf: { part: 'fist-leaf', mat: OAK, shade: 0.5, out: 2.5, on: [{ part: 'fist-relief-left', mat: GOLD, y: 3, out: 2.85 }], twin: [{ part: 'fist-relief', mat: GOLD, y: 3, out: 2.85 }] } });
    r.door({ at: [0, MID + WALL + 0.3], turn: 0, w: 7, h: 14, y: FLOOR, mat: MARBLE, shade: 1.05 });

    const hall = r.on('hall'), z = (MID + WALL + 0.6 + FRONT) / 2;
    for (const s of [-1, 1]) { const side = hall.from(s * 13.3, 0, z, s * Q); side.put('battle-cloth', `sail|${s > 0 ? 9 : 2}`, 0, 3.4, 0.05, { shade: 0.9 }).put('battle-hosts', CANVAS, 0, 3.6, 0.32); stand(r, hall, s * 9.5, MID + WALL + 2.2, 0, 1.6); }

    const b = r.on('throne-room').from(0, 0, MID);
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * TAU, x = Math.sin(a), y = Math.cos(a);
      b.from(DOME * x, LOW, DOME * y, Math.PI - a).put('rotunda-ring', MARBLE, 0, 0, 0, { shade: 0.95 });
      if (i) b.from(WALL * x, 0, WALL * y, Math.PI - a).put('rotunda-panel', MARBLE, 0, 0, 0, { shade: 0.95 });
    }
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; b.put('twist-column', BLACK, COLUMNS * Math.sin(a), 0, COLUMNS * Math.cos(a), { size: [undefined, LOW], shade: INK * 0.9 }); }
    // Lamps enough to half fill the dome, each on its chain. Every third of them lights the room for the rest.
    for (const [n, far, y] of [[14, 15.5, 17.5], [9, 10, 20.5], [5, 4.6, 24]] as const) for (let i = 0; i < n; i++) {
      const a = ((i + 0.3) / n) * TAU, x = far * Math.cos(a), z = far * Math.sin(a), top = CEILING + RISE * Math.sqrt(1 - (far / WALL) ** 2);
      b.put('gilt-lamp', GOLD, x, y, z).put('lamplight', 'glow', x, y + 1.7, z).put('lamp-chain', GOLD, x, y + 2, z, { size: [0.2, top - y - 2, 0.2] });
      if (i % 3 === 0) r.light(x, FLOOR + y + 3, MID + z, 3);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * (0.6 + i * 0.46); stand(r, b.from(0, 0, -MID), 27 * Math.sin(a), MID + 27 * Math.cos(a), Math.PI - a, 1.6); }
    // The dais keeps clear behind the columns, so that none of them comes up through a step.
    b.put('steps-dais', MARBLE, 0, 0, -25.7).put('throne', GOLD, 0, 3, -27.2).put('box', RED, 0, 5, -26.8, { size: [3, 0.35, 2.4] }).put('box', RED, 0, 6, -28.3, { size: [3.2, 4.6, 0.3] });
  },
};
