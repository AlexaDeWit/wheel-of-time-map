// The gardens of the Royal Palace, first among them the one that Rand falls into. +z is north and +x is west.
import type { Raise } from '../format';
import { YELLOW } from './mats';
import { DEEP, FL, GOLD, GRAVEL, GRAY, LEAF, PAVING, REDSTONE, SCARLET, SNOW, SUN, VIOLET, WATER, WHITE, arbour, bed, bench, edged, fishes, fountain, ground, hedge, partition, pond, range, rose, run, tree, trellis, walk } from './palace-build';
import { bySeat, ELAYNES_TREE, OUTLINE, RAND_LANDS } from './palace-hill';

/** Steps and a round-headed door out into a garden, in a wall whose floor is 7 ft over the grass. */
const door = (wall: Raise, x: number) => wall.put('flight', GRAY, x, 0, 0.6, { size: [14, 6.9, 13.5], seen: 0 }).put('coach-arch', WHITE, x, 6.9, 0.3, { size: [12.6, 12.6, undefined], seen: 0 }).put('coach-doors', 'wood', x, 6.9, 0.5, { size: [9.1, 11.3, undefined], seen: 0, shade: 0.75 });

/** Elayne's garden, in the northeast corner over the street, and the small court with the fish pool beside it. */
export function eastGarden(b: Raise, p: Raise) {
  // The bank under the wall, in red and white.
  OUTLINE.forEach(([ax, az, kind], i) => {
    if (kind !== 'rough') return;
    const [cx, cz] = OUTLINE[(i + 1) % OUTLINE.length], long = Math.hypot(cx - ax, cz - az), at = b.from((ax + cx) / 2, 0, (az + cz) / 2, Math.atan2(cz - az, cx - ax)), n = Math.max(1, Math.round(long / 24));
    for (let j = 0; j < n; j++) { const x = ((j + 0.5) / n - 0.5) * long; at.put('bank-leaves', LEAF, x, 0, 19, { seen: 0 }).put('bank-flowers', (i + j) % 2 ? SCARLET : SNOW, x, 0, 19, { seen: 8 }); if ((i + j) % 3 === 0) at.from(3, 0, 1).put('bank-flowers', (i + j) % 2 ? SNOW : SCARLET, x, 0, 18, { seen: 8 }); }
  });
  // The palace wall, with roses on frames between the doors.
  const wall = p.from(-306, 0, 0, Math.PI / 2); for (const z of [82, 118]) trellis(wall, z, SNOW);
  const low = p.from(-300, 0, 0, Math.PI / 2); for (const z of [-82, -58, -12, 12, 36]) trellis(low, z, SNOW); door(low, -35);
  const north = p.from(-306, 0, 100, Math.PI / 2); door(north, 0);
  // The wall towards the small court, and in it the gate that nobody has used for years.
  partition(p, [-306, 312], [-306, 138], 11); const gate = p.from(-307, 0, 268, Math.PI / 2);
  gate.put('door-arched', 'wood', 0, 0, 0.1, { seen: 0, shade: 0.7 }).put('surround', WHITE, 0, 0, 0.05, { size: [6.2, 10, undefined], seen: 0 }); for (const x of [-7, 7]) gate.put('creeper', 'leaf', x, 0, 0.1, { size: [10, 11, undefined], seen: 0 }); gate.put('creeper', 'leaf', 0.8, 5.4, 0.7, { size: [7, 6, 1], seen: 0 }); for (const x of [-4, 5]) rose(gate, x, 3, 5, SCARLET, 0.7);
  for (const z of [152, 176, 200, 224, 300]) trellis(p.from(-307, 0, 0, Math.PI / 2), z, z % 48 ? SCARLET : SNOW, z % 48 ? 0.75 : 1);

  // Walks of slate wind from the gate to the doors, round by the wall.
  const main = walk(p, [[-314, 268], [-344, 296], [-374, 328], ...[bySeat(25, -6)].map(({ x, z }) => [x, z] as const), [-438, 302], [-454, 262], [-452, 214], [-424, 172], [-436, 124], [-478, 92], [-470, 44], [-424, 22], [-376, 6], [-344, -34], [-316, -35]]);
  edged(p, [...walk(p, [[-436, 124], [-400, 104], [-356, 112], [-322, 100]]), ...walk(p, [[-470, 44], [-500, 8], [-488, -44], [-446, -72], [-396, -52], [-376, 6]])], [SNOW, SCARLET, SUN, DEEP]);
  // The arbour, and under it the bench of white stone.
  for (const m of main.filter((m) => m.z < 246 && m.z > 176 && m.x < -428)) { arbour(p, m); p.from(m.x, 0, m.z, m.turn - Math.PI / 2).put('hoop-grapes', VIOLET, 0, 0, 0, { seen: 3, shade: 0.75 }); }
  // The bench of white stone under its arbour, across the walk from where Rand falls (EotW 40).
  for (const u of [-5, 5]) arbour(p, bySeat(36, u - 3)); const seat = bySeat(38, -3); bench(p, seat.x, seat.z, seat.turn);

  // The tree that Elayne climbs. Its branches reach out over the wall. Nothing else grows round its foot.
  const T = [ELAYNES_TREE.x, ELAYNES_TREE.z] as const; p.from(T[0], 0, T[1], ELAYNES_TREE.turn).put('climb-trunk', 'trunk', 0, 0, 0, { seen: 0 }).put('climb-limbs', 'trunk', 0, 0, 0, { seen: 0 }).put('climb-leaves', LEAF, 0, 0, 0, { seen: 0 });
  const kept = (x: number, z: number, room: number) => [ELAYNES_TREE, RAND_LANDS, bySeat(36, -3), bySeat(25, -16)].every((o) => Math.hypot(x - o.x, z - o.z) > room);
  // Pears and apples, in flower and in fruit.
  const PINK = SCARLET; for (const [x, z, h, c] of [[-352, 236, 17, 0], [-378, 214, 16, 1], [-346, 192, 15, 2], [-384, 170, 17, 0], [-352, 152, 16, 1], [-402, 246, 15, 2], [-478, 262, 18, 0], [-500, 218, 17, 1], [-470, 176, 16, 0], [-512, 160, 15, 2], [-400, 60, 17, 1], [-360, 52, 16, 0], [-352, 84, 15, 2], [-440, -24, 17, 0], [-412, -14, 15, 1], [-456, -46, 16, 2], [-356, -76, 17, 0], [-516, -34, 16, 1]] as const) tree(p, x, z, h, { bloom: c === 0 ? SNOW : c === 1 ? PINK : SUN, shade: 1.05 });
  for (const [x, z, h] of [[-528, 62, 34], [-352, 346, 24], [-520, 118, 28], [-520, -74, 34], [-330, 322, 27], [-512, 14, 26], [-420, 236, 20], [-470, 236, 24], [-388, 30, 22], [-430, 92, 25], [-466, -84, 28], [-382, -92, 24], [-356, 312, 22], [-470, 292, 24]] as const) tree(p, x, z, h, { shade: p.between(0.88, 1.02) });
  for (let i = 0; i < 34; i++) { const x = p.between(-508, -322), z = p.between(-84, 300); if (main.every((m) => Math.hypot(m.x - x, m.z - z) > 11) && kept(x, z, 20) && Math.hypot(x + 404, z - 196) > 16 && z < 300 - Math.max(0, -470 - x) * 1.6) { if (i % 3) rose(p, x, z, p.between(4.6, 8), [SNOW, SCARLET, VIOLET, SUN][i % 4], i % 4 === 1 ? p.between(0.6, 1.1) : 1); else tree(p, x, z, p.between(13, 24), { shade: p.between(0.88, 1.05), bloom: i % 2 ? SNOW : undefined }); } }
  // Beds along the walks. The sunflowers stand against the wall, where the light is.
  const PETALS = [SNOW, SCARLET, SUN, VIOLET, DEEP, SNOW, SUN] as const;
  main.forEach((m, i) => { if (i < 2 || i > main.length - 3) return; const s = i % 2 ? 1 : -1, d = 10 + (i % 3), x = m.x - Math.sin(m.turn) * s * d, z = m.z + Math.cos(m.turn) * s * d; if (!kept(x, z, 13)) return; if (i % 5 === 2) rose(p, x, z, 7, i % 2 ? SNOW : SCARLET, i % 2 ? 1 : 0.8); else bed(p, x, z, p.between(9, 13), PETALS[i % 7]); });
  // Flowers everywhere: borders on both sides of the walks, and drifts of one colour in the grass between the trees.
  const HUES = [SCARLET, SUN, VIOLET, SNOW, DEEP, SCARLET, SUN] as const, clear = (x: number, z: number, far: number) => main.every((m) => Math.hypot(m.x - x, m.z - z) > far) && kept(x, z, 13) && Math.hypot(x + 404, z - 196) > 17;
  main.forEach((m, i) => { if (i < 2 || i > main.length - 3) return; for (const s of i % 3 ? [-1, 1] : []) { const x = m.x - Math.sin(m.turn) * s * 7.6, z = m.z + Math.cos(m.turn) * s * 7.6; if (clear(x, z, 6.4) && !(m.z < 246 && m.z > 176 && m.x < -428)) bed(p, x, z, 7.5, HUES[(Math.floor(i / 2) + (s > 0 ? 3 : 0)) % 7], 1.1, 7.5); } });
  for (const [x, z, t] of [[-478, 294, 2.5], [-510, 244, 2.1], [-462, 318, 2.6], [-540, 150, 1.7]] as const) { const g = p.from(x, 0, z, t); for (const u of [-5, 5]) g.put('giant-stems', LEAF, u, 0, 0, { seen: 5 }).put('giant-flowers', YELLOW, u, 0, 0, { seen: 5, shade: 1.5 }); }
  for (const [x, z] of [[-366, 284], [-462, 130], [-404, 138], [-486, 20], [-398, -30]] as const) p.put('bed-leaves', LEAF, x, 0, z, { size: [8, undefined, 8], seen: 5 }).put('bird-flowers', SCARLET, x, 0, z, { seen: 3 }).put('bird-flowers', GOLD, x + 1, 0.3, z + 0.6, { seen: 3, turn: 1.3 });
  fountain(p, -404, 196, 20);

  // The small court of white stone, with its fish.
  const c = p.from(-238, 0, 228); ground(c, WHITE, 0, 3, 134, 182, 0.97); fishPool(c);
  // A columned walk goes all the way round it. Its corners are open, so that one may step out into the court there.
  for (const [x, z, t, long] of [[-66, -7, -Math.PI / 2, 150], [66, -7, Math.PI / 2, 150], [0, 90, Math.PI, 108], [0, -90, 0, 108]] as const) c.from(x, 0, z, t).bays('palace-walk', WHITE, long, 0, { seen: 0 });
  partition(p, [-172, 318], [-306, 318], 12);
}
/** A round pool with a rim one can sit on, lilies, and white and yellow fish. */
function fishPool(c: Raise) {
  c.put('basin', WHITE, 0, 0, 0, { size: [40, undefined, 40], seen: 0 }).put('water', WATER, 0, 1.9, 0, { size: [34.4, undefined, 34.4], seen: 0 });
  for (const [x, z, s] of [[-7, 6, 15], [8, -4, 13], [1, -11, 10]] as const) c.put('lilies', LEAF, x, 2, z, { size: [s, undefined, s], turn: x, seen: 3 }).put('lily-flowers', SNOW, x, 2, z, { size: [s, undefined, s], turn: x, seen: 2 });
  fishes(c, 2, 1.9, 2, 22);
  for (const e of [-1, 1]) { bench(c, 34, e * 30, Math.PI / 2); for (const z of [-58, 58]) c.put('jar', WHITE, e * 30, 0.1, z, { seen: 2 }).put('bush', LEAF, e * 30, 2.8, z, { size: [4.2, 3.6, 4.2], seen: 3 }); }
}

/** West of the Grand Hall, under its window. */
export function hallGarden(p: Raise) {
  const c = p.from(148, 0, -34); for (const x of [-62, 62]) walk(c, [[x, 96], [x, -112]], 7, 'yard', GRAVEL, 0.9); for (const z of [-60, 30]) walk(c, [[-86, z], [86, z]], 7, 'yard', GRAVEL, 0.9);
  c.put('paving-rings', GRAY, 0, 0.1, -15, { size: [52, 0.1, 52], seen: 0, shade: 1.05 }); fountain(c, 0, -15, 30, REDSTONE);
  // Right under the window: the bench and the red myrtle.
  tree(c, -78, -24, 21, { bloom: SCARLET }); bench(c, -74, -6, Math.PI / 2);
  for (const [x, z] of [[-36, 72], [36, 72], [-36, 2], [36, 2], [-36, -34], [36, -34], [-36, -92], [36, -92]] as const) bed(c, x, z, 17, [SNOW, SCARLET, SUN, VIOLET][Math.abs((x > 0 ? 1 : 0) + z) % 4]);
  for (const x of [-20, 0, 20]) for (const z of [56, 86]) rose(c, x, z, 7, (x + z) % 3 ? SNOW : SCARLET); for (const [x, z, h] of [[76, 76, 30], [-76, 78, 28], [76, -20, 26], [78, -50, 22]] as const) tree(c, x, z, h, { shade: p.between(0.9, 1.05) });
  for (const x of [-20, 20]) bench(c, x, -46, 0); for (const e of [-1, 1]) { for (const [z0, z1] of [[36, 94], [-54, 24], [-112, -66]] as const) { hedge(c, [e * 56, z0], [e * 56, z1]); hedge(c, [e * 68, z0], [e * 68, z1]); } for (const z of [36, 24, -54, -66]) hedge(c, [e * 20, z], [e * 52, z]); }
}

/** A garden with a white fountain, shade trees and whitestar bushes, and the Rose March with its pond. */
export function northWest(p: Raise) {
  const c = p.from(246, 0, 226); for (const a of [0, 1, 2, 3]) { const t = (a * Math.PI) / 2; edged(c, walk(c, [[20 * Math.cos(t), 20 * Math.sin(t)], [62 * Math.cos(t), 82 * Math.sin(t)]], 8, 'yard', GRAVEL, 0.9), [SNOW, SUN, SNOW], 8); }
  c.put('paving-rings', GRAY, 0, 0.1, 0, { size: [50, 0.1, 50], seen: 0, shade: 1.05 }); fountain(c, 0, 0, 32);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { tree(c, x * 42, z * 50, p.between(30, 36), { shade: p.between(0.9, 1.05) }); tree(c, x * 54, z * 20, 24); for (const [u, v] of [[16, 34], [18, 62], [38, 76], [30, 18]] as const) rose(c, x * u, z * v, 7.5, v % 4 ? SNOW : SCARLET); bench(c, x * 21, z * 21, x * z > 0 ? -0.78 : 0.78); }
  // Red roses on a frame over a long walk.
  const march = walk(p, [[322, 268], [352, 232], [388, 190], [414, 140], [428, 84], [430, 30], [420, -24]], 9, 'yard', GRAVEL, 0.9); for (const m of march.slice(1, -1)) arbour(p, m, SCARLET);
  pond(p, 372, 92, 58, 0.5); for (const [x, z, t] of [[366, 128, 0.2], [340, 78, 1.9], [384, 56, 0.3]] as const) bench(p, x, z, t);
  for (const [x, z, h] of [[464, 150, 34], [488, 96, 38], [470, 30, 33], [500, 8, 30], [456, -14, 27], [340, 132, 24], [352, 36, 28], [428, 210, 32], [380, 246, 30]] as const) tree(p, x, z, h, { shade: p.between(0.86, 1.05) });
  for (const [x, z, k] of [[344, 104, 0], [352, 62, 1], [396, 120, 2], [400, 66, 0], [322, 148, 1], [462, 78, 2], [474, 120, 0]] as const) bed(p, x, z, 12, [SNOW, VIOLET, SUN][k]);
}

/** Along the west, and the Pensioners' Quarters in the corner. */
export function west(p: Raise) {
  edged(p, walk(p, [[420, -24], [396, -80], [410, -140], [380, -196], [350, -226]], 8, 'yard', GRAVEL, 0.9), [SUN, SNOW, VIOLET, SCARLET], 8);
  for (let i = 0; i < 16; i++) { const x = p.between(330, 480), z = p.between(-225, 20); if (Math.abs(x - 400) > 26) rose(p, x, z, p.between(4.8, 8), [SNOW, VIOLET, SUN][i % 3]); }
  for (const [x, z, h] of [[470, -50, 38], [500, -90, 34], [452, -110, 30], [484, -150, 40], [446, -190, 34], [344, -60, 27], [352, -130, 30], [470, -230, 32], [420, -226, 24], [330, -10, 24]] as const) tree(p, x, z, h, { shade: p.between(0.84, 1.05) });
  for (const [x, z, k] of [[372, -60, 0], [430, -84, 1], [380, -130, 2], [426, -160, 0], [356, -190, 1]] as const) bed(p, x, z, 13, [SUN, SNOW, VIOLET][k]);
  // Three ranges round a court, and a garden in the middle of it.
  range(p.from(352, 0, -275, Math.PI), 158, 34, 2, { front: [[-44, 44]], back: true, left: true, right: true }, { upper: 'bay-upper' }); for (const e of [-1, 1]) range(p.from(352 + e * 62, 0, -339, (-e * Math.PI) / 2), 94, 34, 2, { front: true, back: true, left: true, right: true });
  const c = p.from(352, 0, -345); ground(c, PAVING, 0, 0, 90, 104, 1.1); fountain(c, 0, 4, 20); for (const x of [-30, 30]) for (const z of [-34, 4, 36]) { bed(c, x, z, 11, z ? SNOW : SUN); bench(c, x * 0.62, z, Math.PI / 2); } for (const x of [-26, 26]) tree(c, x, -18, 20, { bloom: SNOW });
  partition(p, [306, -392], [398, -392], 9);
}

/** South of the palace: gravel, low spreading trees, and the round court standing out into it. */
export function southGarden(p: Raise) {
  const c = p.from(0, 0, -322); const w = [...walk(c, [[-230, 50], [-150, 34], [-60, 46], [20, 30], [84, 8], [150, -12], [216, 10], [262, 44]], 9, 'yard', GRAVEL, 0.9), ...walk(c, [[20, 30], [-30, -16], [-110, -42], [-190, -30], [-232, 6], [-230, 50]], 8, 'yard', GRAVEL, 0.9), ...walk(c, [[84, 8], [60, -38], [-20, -62]], 8, 'yard', GRAVEL, 0.9)]; edged(c, w, [SNOW, SUN, SCARLET, VIOLET], 9);
  for (const [x, z, h] of [[-180, 4, 17], [-132, -8, 19], [-84, 12, 18], [-20, 14, 16], [-64, -40, 18], [30, -18, 17], [112, -34, 19], [170, -44, 17], [214, -18, 18], [222, 48, 16], [-196, 62, 17], [-106, 60, 16], [0, 56, 17], [62, 40, 16], [-210, -50, 18]] as const) tree(c, x, z, h, { low: true, shade: p.between(0.9, 1.08) });
  for (const [x, z, k] of [[-160, 54, 0], [-40, 28, 1], [-120, 28, 2], [44, 10, 0], [98, 30, 1], [196, 30, 2], [140, -36, 1], [0, -30, 0], [-160, -12, 1]] as const) bed(c, x, z, 12, [SCARLET, SNOW, VIOLET][k]);
  fountain(c, -110, 4, 22); for (const [x, z, t] of [[-94, 20, 0.8], [-126, 20, -0.8], [40, 44, 0.3], [180, 14, 0.2]] as const) bench(c, x, z, t);
}

/** The servants' quarters by the Plum Gate, of the same white stone as the rest. */
export function servants(p: Raise) {
  const s = range(p.from(-300, 0, -412, 0.0), 150, 36, 2, { front: true, back: true, left: true, right: true }, { rise: 10.4 }); s.back.put('door-arched', 'wood', 0, 0, 1, { size: [5.4, 11, undefined], seen: 0 });
  walk(p, [[-418, -436], [-380, -452], [-320, -450], [-240, -452], [-196, -470]], 10, 'yard', GRAVEL, 0.9); ground(p, PAVING, -412, -428, 40, 36, 1);
  p.from(-300, 0, -470, 0.16).put('laundry', WHITE, -20, 0, 0, { seen: 2 }).put('laundry', WHITE, -12, 0, 0, { seen: 2 }); p.put('firewood', 'wood', -262, 0, -434, { seen: 2 }).put('barrel', 'wood', -350, 0, -434, { seen: 2 }).put('well', 'stone', -330, 0, -466, { seen: 3 });
  for (const [x, z, h] of [[-366, -350, 30], [-250, -350, 27], [-310, -368, 24], [-440, -376, 28], [-262, -488, 26], [-210, -500, 24], [300, -470, 30], [250, -480, 32], [200, -490, 27], [210, -430, 28]] as const) tree(p, x, z, h, { shade: p.between(0.86, 1.05) });
  for (const x of [-350, -280]) bed(p, x, -378, 11, SUN); run(s.front, 'balustrade', WHITE, [-60, 60], FL, { z: 1.2 });
}
