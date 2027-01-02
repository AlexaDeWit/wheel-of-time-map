// The inn by the harbour of Falme where Min finds Domon.
import type { Building } from '../format';
import { SAYS, entry, hang, lamp, pane, paved, shell, spread, wallTo } from './build';
import { BLUE, DIRT, DRIFT, GOLD, SEA, SLATE, SLATED, WHITE, WOOD } from './mats';

export const inn: Building = {
  id: 'three-plum-blossoms', name: 'The Three Plum Blossoms', place: 'falme', ground: [104, 128],
  sign: { what: 'Somebody painted three plum blossoms in such haste that some letters of the older name still show.', basis: 'guess', why: 'The new paint and the part of the old name that shows, about a Watcher, are in the book (TGH 43). The blossoms are ours, from the new name.' },
  says: [
    { what: 'It is by the harbour, where sailors crowd the sloping street and the air smells of salt and pitch.', basis: 'book', src: [{ book: 'TGH', ch: 43 }, { book: 'Companion' }] },
    { what: 'A fire burns on a hearth at each end of the common room.', basis: 'book', src: [{ book: 'TGH', ch: 43 }] },
    { what: 'So a great chimney stands on each gable.', basis: 'inferred', src: [{ book: 'TGH', ch: 43 }], why: 'Two such hearths need two stacks.' },
    SAYS.stone, SAYS.squat,
    { what: 'It is wide and low, two storeys, with a walled yard and a stable behind.', basis: 'guess', why: 'The book tells only of the common room. It follows the town round it.' },
    SAYS.gables, SAYS.small,
  ],
  build(b) {
    const main = { w: 72, deep: 34, h: 20, rise: 20, storeys: 2 }, at = b.from(0, 0, 34), { front, back, left, right } = shell(at, main), wood = BLUE;
    const xs = spread(7, main.w * 0.95);
    xs.forEach((x, i) => { if (i !== 3) pane(front, x, 3, 9, wood); pane(front, x, 12.8, 7, wood, { high: 0.85 }); if (i !== 2) pane(back, x, 3, 9, wood, { stone: false }); if (i % 2 === 0) pane(back, x, 12.4, 9, wood); });
    for (const side of [left, right]) for (const x of [-9, 9]) { pane(side, x, 3, 8, wood); pane(side, x, 12.4, 8, wood); }
    entry(front, xs[3], wood, { foot: 1.8, high: 7.6, wide: 5.4 }); entry(back, xs[2], WOOD, { high: 7, wide: 4.6 });
    for (const s of [-1, 1]) lamp(front, s * 5.2, 7.4);
    const before = b.parts.length;
    hang(front, 15.4, 11.2, [['paint-patch', SEA, 0.55], ['old-letters', GOLD, 0.95], ['plum-twig', DRIFT, 0.8], ['blossoms', WHITE, 1.12]], BLUE);
    for (const p of b.parts.slice(before)) if (/paint-patch|plum-twig|blossoms/.test(p.shape)) p.when = 'falme-changed'; // until then only the old name is there
    for (const k of [-0.28, 0.28]) { const t = 0.3, z = (main.deep / 2) * (1 - t); at.put('dormer', wood, k * main.w, main.h + main.rise * t - 0.4, z - 2.4).put('dormer-roof', SLATE, k * main.w, main.h + main.rise * t + 3.9, z - 2.2, { shade: SLATED }); }
    front.put('bench', DRIFT, -13, 0, 1.9).put('barrel', WOOD, 24, 0, 1.9).put('barrel', WOOD, 26.6, 0, 2.2, { shade: 0.9 }).put('creels', WOOD, 31, 0, 2.2, { shade: 1.1 });
    paved(b, 96, 10, 0, 57); b.put('yard', DIRT, 0, 0, -18, { size: [84, 0.1, 62], seen: 0 });
    // The yard behind: a wall with a gap for carts, and the stable along its far side.
    const stable = { w: 60, deep: 23, h: 10.5, rise: 13, storeys: 1 }, s = b.from(4, 0, -47), walls = shell(s, stable, { stacks: 0 });
    for (const x of [-15, 15]) walls.front.put('barn-door', WOOD, x, 0, 0.75, { size: [9.2, 8.8, undefined] });
    for (const x of [-26, 0, 26]) walls.front.put('window-small', WOOD, x, 5, 0.3);
    walls.front.put('trough', 'stone', -1, 0, 4).put('hitchrail', WOOD, 22, 0, 9);
    wallTo(b, [42, 17], [42, -46]); wallTo(b, [-42, 17], [-42, -12]); wallTo(b, [-42, -30], [-42, -58]); wallTo(b, [-42, -58], [-26, -58]); wallTo(b, [34, -58], [42, -58]); wallTo(b, [42, -46], [42, -58]); wallTo(b, [-42, 17], [-36, 17]); wallTo(b, [36, 17], [42, 17]);
    b.from(-20, 0, 2, 0.2).put('net-rack', DRIFT, 0, 0, 0); back.put('firewood', WOOD, 20, 0, 0.6, { size: [9, 5, undefined] });
    for (const x of [0, 2.4]) back.put('barrel', WOOD, -30 + x, 0, 2, { shade: 0.9 + x * 0.06 });
  },
};
