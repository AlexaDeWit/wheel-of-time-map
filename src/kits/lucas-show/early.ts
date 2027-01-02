// The show as it was before it grew: in a clearing by the road, then behind canvas of its own outside Samara. Only the map has
// these, so there is nothing of them in the gallery.
import type { Raise } from '../format';
import { Room, fire, horseLine, lay, washing } from '../travelers/build';
import { ASH, BLUE, CANVAS, GOLD, GREEN, HEMP, OAK, ORANGE, PURPLE, RED, ROSE, SKY, STRAW, TAN, WHITE, YELLOW, type Paint } from '../travelers/stuffs';
import { boars, cage, edge, fence, freight, home, plain, platform, tent, type Beast, type Cast, type Oval } from './show';

const DULL: Paint = [TAN[0], TAN[1] * 0.55];
/** Ropes on posts along a line of `n` lengths. */
const ropes = (b: Raise, x: number, z: number, n: number, turn = 0) => { const at = b.from(x, 0, z, turn); for (let i = 0; i < n; i++) lay(at, 'crowd-rope', HEMP, (i - (n - 1) / 2) * 11, 0, 0, { size: [11, undefined, undefined], seen: 2.5 }); };
/** What the lions and bears live in, in the order of a walk past them. */
const CAGED: readonly Beast[] = ['lion', 'lioness', 'bear', 'leopard', 'leopard'];

/** A big clearing beside the road (The Fires of Heaven 13 and 17). No town is near, and nobody is there to watch: they practise. */
export function clearing(b: Raise, cast: Cast) {
  const room = new Room();
  lay(b.from(-62, 0, -40, 0.15), 'highwalk', ASH, 0, 0, 0, { seen: 0 }); for (const x of [-116, -89, -62, -35, -8]) room.hold(x, -40 + (x + 62) * 0.15, 14);
  const herd = b.from(74, 0, 66, -0.5); room.hold(74, 66, 40); boars(herd, cast); lay(herd.from(-30, 0, -10), 'hay', STRAW, 0, 0, 0, { seen: 0 });
  CAGED.forEach((w, i) => { const a = -0.62 + i * 0.3, x = 150 * Math.cos(a), z = 128 * Math.sin(a); cage(b.from(x, 0, z, a + Math.PI / 2), w, [RED, GREEN, YELLOW, SKY, ORANGE][i]); room.hold(x, z, 17); });
  room.hold(0, 132, 17); // the way out to the road
  for (let i = 0; i < 19; i++) { // wagons in a ragged ring, and some tents among them
    const a = 0.95 + i * 0.235, x = (152 + b.between(-14, 16)) * Math.cos(a), z = (126 + b.between(-10, 16)) * Math.sin(a); if (!room.take(x, z, 15)) continue;
    if (i % 5 === 3) tent(b.from(x, 0, z, a + Math.PI / 2)); else if (i % 7 === 5) freight(b.from(x, 0, z, a + Math.PI / 2)); else home(b.from(x, 0, z, a + Math.PI / 2 + b.between(-0.3, 0.3)));
  }
  for (const [x, z] of [[-94, 46], [8, -92], [-30, 96]] as const) { fire(b.from(x, 0, z), { logs: 3 }); room.hold(x, z, 9); cast.add(b, 'spangled', x + 7, z + 2, 1.7).add(b, 'handler', x - 5, z - 6, -0.7); }
  washing(b.from(-112, 0, 12, 1.2), RED, WHITE);
  horseLine(b.from(20, 0, -178, 0.05), 92, 5.6, [1, -1], 0.9); horseLine(b.from(-120, 0, -150, -0.6), 60, 5.6, [1], 0.9);
  cast.tower(b.from(-8, 0, 30, 0.3)).add(b, 'tumbler', -16, 34, 0.4).add(b, 'juggler', 30, 4, -0.4).add(b, 'juggler', 38, 8, 1.1).add(b, 'spangled', 118, -18, -1.7);
}

/** Outside Samara. */
export const SAMARA: Oval = { a: 178, b: 150, mid: 0 };
const PACES = 250;
/** The canvas by itself, which was left behind (The Fires of Heaven 47). */
export const abandoned = (b: Raise) => { fence(b, SAMARA); sign(b); };
function sign(b: Raise) {
  const front = b.from(0, 0, SAMARA.b + 12), cloth = { size: [40, 6.4, 1.8] as const, seen: 0 };
  for (const s of [-1, 1]) lay(front, 'mast', ASH, s * 20.6, 0, 0, { size: [0.9, 21, 0.9], seen: 0 });
  lay(front, 'show-sign', RED, 0, 13.5, 0, cloth); for (const turn of [0, Math.PI]) lay(front.from(0, 0, 0, turn), 'show-sign-name', GOLD, 0, 13.5, 0, { ...cloth, shade: 1.2 });
}
/** Behind the canvas (The Fires of Heaven 38 to 40): the boar-horses by the way in, the highwalk in the middle, and a lane for an archer
 *  along the far wall. The wagons are outside, close to the fence. */
export function menagerie(b: Raise, cast: Cast) {
  const { b: B } = SAMARA, room = new Room();
  abandoned(b);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lay(b.from(s * 5.5, 0, B - 6 + i * 11, Math.PI / 2), 'crowd-rope', HEMP, 0, 0, 0, { size: [11, undefined, undefined], seen: 2 });
  for (const s of [-1, 1]) cast.add(b, 'handler', s * 8, B + 6, 0); cast.add(b, 'handler', -14, -B - 12, Math.PI).add(b, 'handler', 12, -B - 11, Math.PI);
  // Two men of no particular height could look over the canvas at the biggest of them (TFoH 38).
  const herd = b.from(88, 0, 92); boars(herd, cast); ropes(herd, -4, -24, 7); ropes(herd, -42, 0, 4, Math.PI / 2); cast.crowd(b.from(88, 0, 92, Math.PI * 0.75), 46, 20, -0.75, 0.75);
  lay(b.from(-20, 0, -14, 0.06), 'highwalk', ASH, 0, 0, 0, { seen: 0 }); cast.add(b.from(-20, 0, -14, 0.06), 'ropewalker', 0, 0, -Math.PI / 2, 30.2).crowd(b.from(-20, 0, -48, 0.06), 56, 36, -0.75, 0.75, 3);
  // The lane, a hundred paces long, and the piece of fence at its end.
  const lane = -B * 0.77; for (const z of [-9, 9]) ropes(b, 0, lane + z, 21);
  lay(b.from(-PACES / 2, 0, lane, -Math.PI / 2), 'archery-fence', OAK, 0, 0, 0, { seen: 0 }); cast.add(b, 'archer', PACES / 2, lane, Math.PI / 2);
  for (let i = 0; i < 62; i++) cast.add(b, undefined, b.between(-108, 104), lane + 12.5 + (i % 3) * 2.8, Math.PI + b.between(-0.3, 0.3));
  for (const [k, [x, z, turn, who]] of ([[-112, 96, -0.75, 'contortionist'], [-136, 22, -1.4, 'juggler']] as const).entries()) { const on = b.from(x, 0, z, turn); platform(on, [YELLOW, GREEN][k], [PURPLE, ROSE][k]); cast.add(on, who, 2, 1, 0, 4).crowd(on, 14, 14, -0.9, 0.9); }
  const ring = b.from(-44, 0, 74, 0); cast.tower(ring).add(ring, 'tumbler', 8, 3).crowd(ring, 16, 24, -1.5, 1.5); cast.add(b, 'juggler', 44, 30, 0.5).add(b, 'juggler', 36, 36, 0.2).crowd(b.from(40, 0, 32, 0.4), 12, 15, -1.4, 1.4);
  CAGED.forEach((w, i) => { const a = 0.13 - i * 0.16, [x, z] = edge(a, 0.89, SAMARA), [u, v] = edge(a - 0.02, 0.89, SAMARA); cage(b.from(x, 0, z, Math.atan2(v - z, u - x)), w, [BLUE, RED, GREEN, ROSE, SKY][i]); if (i < 3) cast.crowd(b.from(x, 0, z, Math.PI / 2), 12, 6, -0.9, 0.9); });
  // Outside, behind the canvas: where they live.
  for (let i = 0; i < 26; i++) {
    const a = Math.PI + 0.35 + i * 0.1, k = 1.17 + (i % 2) * 0.2, [x, z] = edge(a, k + b.between(-0.02, 0.02), SAMARA); if (Math.abs(x) < 16 || !room.take(x, z, 14.5)) continue;
    if (i % 9 === 4) tent(b.from(x, 0, z, a + Math.PI / 2)); else if (i % 8 === 7) freight(b.from(x, 0, z, a + Math.PI / 2)); else home(b.from(x, 0, z, a + Math.PI / 2 + b.between(-0.14, 0.14)), {}, plain(b));
  }
  for (const x of [-120, -40, 62]) { fire(b.from(x, 0, -B - 62), { logs: 2 }); } washing(b.from(104, 0, -B - 66, 0.2), SKY, CANVAS);
  for (const x of [-150, 30, 140]) horseLine(b.from(x, 0, -B - 98, 0.03 * Math.sign(x)), 62, 5.6, [1], 0.9);
}
/** One of the two other menageries outside the same town, behind brown canvas (TFoH 38). What is in it isn't told. */
export function rival(b: Raise, k: number) {
  const o: Oval = { a: 118 - k * 14, b: 96 - k * 8, mid: 0 };
  fence(b, o, DULL);
  CAGED.slice(k, k + 3).forEach((w, i) => { const a = -0.5 - i * 0.42, [x, z] = edge(a, 0.8, o); cage(b.from(x, 0, z, a + Math.PI / 2), i === 1 ? 'empty' : w, DULL); });
  for (let i = 0; i < 9; i++) { const a = Math.PI + 0.3 + i * 0.32, [x, z] = edge(a, 1.24, o); if (i % 3 === 2) freight(b.from(x, 0, z, a + Math.PI / 2)); else home(b.from(x, 0, z, a + Math.PI / 2)); }
  horseLine(b.from(0, 0, -o.b - 58), 74, 5.6, [1], 0.85); platform(b.from(-o.a * 0.45, 0, -10, -0.6), DULL, RED);
}
