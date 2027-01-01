// What is not a house in a street: a farm by the Caemlyn Road, and the markets before the gates of Caemlyn.
import type { Building, Raise } from '../format';
import { LANE } from '../../layers/settlements/kits';
import { book, chimneys, house, rows, SIZES, stable, YARD, type Main } from './inns';
import { BRICK, PURPLE, THATCH, TILE } from './mats';
import { line, SIDES, vines } from './shell';

/** Bays of hedge or rail fence from a to b. */
const run = (b: Raise, part: 'hedge' | 'fence', [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]) => { const at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)); at.bays(part, part === 'hedge' ? 'leaf' : 'wood', Math.hypot(bx - ax, bz - az), 0, { seen: part === 'hedge' ? 0 : undefined }); };

const farm: Building = {
  id: 'andor-road-farm', name: 'A farm by the Caemlyn Road', place: null, ground: [300, 300], sign: null,
  says: [
    { what: 'Small farmhouses with red brick chimneys, ever closer together toward Caemlyn, until there is always the light of one in sight.', basis: 'book', src: book('EotW', 33, ['EotW', 34]) },
    { what: 'Trimmed hedges and rail fences line the road and the fields.', basis: 'book', src: book('EotW', 33, ['EotW', 34]) },
    { what: 'Haystacks stand in the fields, some under a cloth against the rain, and smaller by the end of winter.', basis: 'book', src: book('EotW', 31, ['EotW', 34]) },
    { what: 'A barn where travellers may sleep in return for chores, with a trough in front.', basis: 'book', src: book('EotW', 31) },
    { what: 'Brick and thatch.', basis: 'inferred', src: book('EotW', 33), why: 'The villages along this stretch are.' },
    { what: 'The yard between house, barn and shed, the orchard and the kitchen garden.', basis: 'guess', why: 'The story passes by these farms and seldom stops at one.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-30, 0, 62), m: Main = { w: 46, deep: 24, h: 10.5, storeys: 1, rise: 19.5, body: BRICK, skin: 'brick', roof: THATCH, cover: 'thatch' }, w = house(at, m);
    line(w, m, 'footing', 'stone', 0, SIDES, 1.4); rows(w, m, 'front', 5, (_, i) => i === 2, 'shutters'); rows(w, m, 'back', 4, (_, i) => i === 1, 'shutters'); rows(w, m, 'left', 1, undefined, 'shutters');
    w.front.put('door', 'wood', 0, 0.7, 0.25, { shade: 1.2 }).put('steps', 'stone', 0, -0.4, 0.3).put('bench', 'wood', 9, 0, 1.5); w.back.put('door', 'wood', -5.5, 0.4, 0.25).put('barrel', 'wood', -1, 0, 1.8);
    for (const k of ['left', 'right'] as const) { w[k].put('window-small', 'wood', 0, m.h + 5, 0.08); vines(b, w[k], 24, 10.5, 0.9); } w.right.put('firewood', 'wood', 0, 0, 0.5, { size: [11, 6, undefined] });
    chimneys(at, m, [-0.38, 0.38], false);
    stable(b.from(46, 0, 6, Math.PI / 2), 62, 30, 'brick', BRICK, true, [0]); // the barn, across the yard
    const S: Main = { w: 30, deep: 16, h: 8, storeys: 1, rise: 12, body: 'wood', skin: 'boards', roof: THATCH, cover: 'thatch' }, s = house(b.from(-34, 0, -8), S); s.front.put('barn-door', 'wood', -6, 0, 0.25, { size: [8, 7.4, undefined] }).put('window-small', 'wood', 6, 4, 0.25);
    b.put('yard', YARD, 4, 0, 24, { size: [76, 0.1, 66], seen: 0 }).put('trough', 'stone', 24, 0, 10).put('well', 'stone', -4, 0, 36);
    // The road runs along the front, behind a hedge.
    run(b, 'hedge', [-146, 104], [-40, 104]); run(b, 'hedge', [-20, 104], [146, 104]); b.put('strip', LANE, 0, 0, 130, { size: [296, 0.1, 26], seen: 0 }).put('strip', YARD, -30, 0, 96, { size: [12, 0.14, 44], seen: 0 });
    run(b, 'hedge', [-146, 104], [-146, -146]); run(b, 'fence', [-146, -40], [146, -40]); run(b, 'fence', [146, 104], [146, -146]); run(b, 'fence', [-146, -146], [146, -146]);
    for (const [x, z, k, tarp] of [[-96, -88, 1, 1], [-64, -104, 0.86, 0], [-112, -116, 0.94, 0], [60, -96, 1.05, 1]] as const) { b.put('haystack', THATCH, x, 0, z, { size: [16 * k, 14 * k, 16 * k], turn: x, seen: 0, shade: 1.15 }); if (tarp) b.put('tarp', 'sail', x, 6.4 * k, z, { size: [16.4 * k, 8 * k, 16.4 * k], turn: x, seen: 0, shade: 0.9 }); }
    for (let i = 0; i < 9; i++) { const x = 92 + (i % 3) * 20 - 6, z = 30 + Math.floor(i / 3) * 24, t = b.between(13, 17); b.put('trunk', 'trunk', x, 0, z, { size: [1.1, t * 0.5, 1.1], seen: 4 }).put('crown', 'leaf', x, t * 0.28, z, { size: [t, t * 0.8, t], turn: b.rng() * 6, seen: 0 }); }
    for (let i = 0; i < 6; i++) b.put('mound', 'leaf', -96 + (i % 2) * 11, 0, 52 + Math.floor(i / 2) * 12, { size: [9, 1.6, 7], seen: 3, shade: b.between(0.9, 1.3) });
    run(b, 'fence', [-108, 84], [-62, 84]); run(b, 'fence', [-108, 44], [-62, 44]); run(b, 'fence', [-108, 84], [-108, 44]);
  },
};

const market: Building = {
  id: 'caemlyn-road-market', name: 'A market outside Caemlyn', place: 'caemlyn', ground: [260, 170], sign: null,
  says: [
    { what: 'Long markets without walls stand on both sides of the road before the gate, under roofs of red and of purple tile.', basis: 'book', src: book('EotW', 35, ['LoC', 26]) },
    { what: 'They are of brick.', basis: 'book', src: book('KoD', 32) },
    { what: 'Stalls and pens fill the ground between them, with calves, cattle, geese and chickens.', basis: 'book', src: book('EotW', 35) },
    { what: 'Arches on brick piers hold up the roofs.', basis: 'inferred', src: book('EotW', 35, ['KoD', 32]), why: 'A brick building that is open on all sides needs something like them.' },
    SIZES,
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 0, { size: [256, 0.1, 36], seen: 0 });
    const hall = (x: number, z: number, n: number, roof: typeof TILE) => {
      const at = b.from(x, 0, z), w = n * 13, deep = 28;
      for (const s of [-1, 1]) { for (let i = 0; i < n; i++) at.put('market-arch', BRICK, (i + 0.5) * 13 - w / 2, 0, s * (deep / 2 - 0.9), { seen: 0 }); const e = at.from(s * (w / 2 - 0.9), 0, 0, Math.PI / 2); for (const u of [-6.2, 6.2]) e.put('market-arch', BRICK, u, 0, 0, { size: [12.4, undefined, undefined], seen: 0 }); }
      at.roof('tiles', roof, { w, deep, rise: 15, up: 13, shade: roof === TILE ? 1.55 : 1.9 }).gables(BRICK, { w, deep, rise: 15, up: 13 }).put('yard', YARD, 0, 0, 0, { size: [w, 0.1, 34], seen: 0 });
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) if (b.rng() < 0.7) at.put(b.rng() < 0.75 ? 'stall' : 'table', 'wood', (i + 0.5) * 13 - w / 2, 0, s * 5.5, { turn: s > 0 ? 0 : Math.PI, shade: b.between(0.9, 1.2) });
      for (let i = 0; i < n; i++) if (b.rng() < 0.5) at.put('barrel', 'wood', (i + 0.5) * 13 - w / 2 + 5, 0, b.between(-3, 3));
    };
    hall(-64, 38, 9, TILE); hall(72, 38, 8, PURPLE); hall(-70, -38, 8, PURPLE); hall(62, -38, 9, TILE);
    const DYES = ['sail', TILE, PURPLE, 'sail'] as const;
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const x = -116 + i * 14.5, at = b.from(x, 0, s * 20, s > 0 ? Math.PI : 0); if (b.rng() < 0.3) continue; const dye = b.pick(DYES), tone = dye === 'sail' ? 1 : 1.7; at.put('stall', 'wood', 0, 0, 0, { shade: b.between(0.9, 1.2) }).put('stall-cloth', dye, 0, 6, 0, { shade: tone * b.between(0.92, 1.05), seen: 0 }); }
    // Pens between and behind the halls.
    for (const [x, z, w, d] of [[7, 38, 18, 26], [0, -38, 18, 26], [-96, 68, 36, 20], [-52, 68, 36, 20], [40, 68, 36, 20], [84, 68, 36, 20], [-90, -68, 36, 20], [-46, -68, 36, 20], [36, -68, 36, 20], [92, -68, 36, 20]] as const) { const side = b.from(x, 0, z).walls(w, d); for (const k of ['front', 'back', 'left', 'right'] as const) side[k].bays('fence', 'wood', k === 'front' || k === 'back' ? w : d, 0); b.put('yard', YARD, x, 0, z, { size: [w, 0.12, d], seen: 0 }); if (b.rng() < 0.6) b.put('trough', 'stone', x, 0, z + 3); else b.put('haystack', THATCH, x + 4, -1, z, { size: [11.6, 10.2, 11.6], shade: 1.15 }); }
  },
};
export const country = [farm, market];
