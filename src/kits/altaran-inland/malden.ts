// The north end of Malden: Lady Cairen's fortress, the square before it, and the great cistern with its aqueduct.
import { Biome } from '../../contracts';
import { GROUND, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { plotFor } from '../plots';
import { houses } from './houses';
import { GRAY } from './warehouses';
import { ARCH } from './works';

const T = 0.56, BLACK: Mat = `stone|${Biome.BlastedLands}`, COPPER: Mat = `wall|${Biome.Desert}`;
/** A wall with battlements, from one end to the other, its outside towards +z of `b`. */
function curtain(b: Raise, long: number, high: number, thick: number, both = false) {
  b.put('block', GRAY, 0, 0, 0, { size: [long, high, thick], seen: 0, shade: T }); const s = b.walls(long, thick);
  for (const k of both ? (['front', 'back'] as const) : (['front'] as const)) s[k].bays('battlement', GRAY, long, high, { z: -1.2, seen: 0, shade: T * 1.05 });
  for (const k of ['front', 'back'] as const) s[k].bays('ashlar-great', GRAY, long, 0, { size: [undefined, high, undefined], seen: 3, shade: T });
  s.front.bays('batter', GRAY, long, 0, { shade: T * 0.96 });
}
const tower = (b: Raise, x: number, z: number, high: number, wide: number) => { const d = wide + 4; b.put('drum', GRAY, x, 0, z, { size: [d, high, d], seen: 0, shade: T }).put('drum-top', GRAY, x, high - 4, z, { size: [(d * 42) / 36, 12 * (d / 36), (d * 42) / 36], seen: 0, shade: T * 1.06 }); };
/** A square block of the keep. */
function mass(b: Raise, x: number, z: number, w: number, d: number, h: number) {
  const at = b.from(x, 0, z), s = at.walls(w, d); at.put('block', GRAY, 0, 0, 0, { size: [w, h, d], seen: 0, shade: T });
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; s[k].bays('ashlar-great', GRAY, wide, h > 48 ? h - 44 : 0, { size: [undefined, Math.min(44, h), undefined], seen: 3, shade: T }); s[k].bays('battlement', GRAY, wide, h, { z: -1.2, seen: 0, shade: T * 1.05 }); for (let y = h - 14; y > 46; y -= 16) for (const u of wide > 60 ? [-0.3, 0, 0.3] : [-0.2, 0.2]) s[k].put('arrowslit', GRAY, u * wide, y, 0.5, { shade: T * 1.3 }); }
}
export const fortress: Building = {
  id: 'malden-fortress', name: 'The fortress and cistern of Malden', place: 'malden', ground: [620, 560], sign: null,
  says: [
    { what: 'At the north end of the town, on a wide square paved with stone, is a mass of gray stone with towers.', basis: 'book', src: [{ book: 'CoT', ch: 9 }] },
    { what: 'What looks like a stretch of town wall at the east end of the square, gray and thirty feet high, is the side of a great cistern. Four pumps stand there, each worked by two men.', basis: 'book', src: [{ book: 'CoT', ch: 9 }] },
    { what: 'An aqueduct on high stone arches, closed over like a tunnel, fills it from a lake five miles to the east.', basis: 'book', src: [{ book: 'KoD', ch: 'prologue' }, { book: 'KoD', ch: 26 }, { book: 'CoT', ch: 9 }] },
    { what: 'The Shaido’s captives did the washing at the foot of the cistern, where a long blackwood table stands on lions’ feet, with washtubs on it and a copper kettle steaming at one end.', basis: 'book', src: [{ book: 'CoT', ch: 9 }] },
    { what: 'The town has walls of gray granite, ten paces high, and gates strapped with iron between towers of stone.', basis: 'book', src: [{ book: 'CoT', ch: 9 }, { book: 'KoD', ch: 5 }, { book: 'KoD', ch: 28 }] },
    { what: 'One can go from the cistern to the fortress by the guards’ walk on the wall.', basis: 'book', src: [{ book: 'KoD', ch: 26 }] },
    { what: 'How many towers there are and their round shape, the gatehouse, the plan, and all sizes but the height of the cistern and the town wall.', basis: 'guess', why: 'The books never describe the fortress more closely.' },
  ],
  build(b) {
    const S = 110; // where the square's middle lies
    b.put('strip', 'stone', -8, 0, S, { size: [330, 0.14, 160], seen: 0, shade: 0.9 }).put('yard', GROUND, -20, 0, -120, { size: [300, 0.1, 230], seen: 0 });
    // The fortress: an outer wall with round towers, and a tall keep in several blocks.
    const F = { x: -20, z: -120, w: 310, d: 260 }, at = b.from(F.x, 0, F.z), s = at.walls(F.w, F.d), gate = 32, half = (F.w - gate) / 2;
    for (const e of [-1, 1]) curtain(s.front.from(e * (gate / 2 + half / 2), 0, -6), half, 44, 12);
    for (const k of ['left', 'right'] as const) curtain(s[k].from(0, 0, -6), F.d, 44, 12); curtain(s.back.from(0, 0, -6), F.w, 44, 12);
    for (const x of [-1, 1]) for (const z of [-1, 1]) tower(at, (x * F.w) / 2, (z * F.d) / 2, 74, 32);
    for (const x of [-1, 1]) { tower(s.front, x * 27, 2, 66, 25); tower(at, (x * F.w) / 2, 0, 62, 28); }
    s.front.put('box', GRAY, 0, 27, -6, { size: [gate + 4, 25, 13], seen: 0, shade: T }).put('archway', GRAY, 0, 0, 0.2, { size: [30, 30, 3.4], seen: 0, shade: T * 1.05 }).put('portcullis', 'metal', 0, 13.2, -4, { size: [18, 14, undefined], shade: 0.4, seen: 2 }); s.front.from(0, 0, -13.5, Math.PI).put('archway', GRAY, 0, 0, 0, { size: [30, 30, 3.4], seen: 0, shade: T });
    s.front.bays('battlement', GRAY, gate, 52, { seen: 0, shade: T * 1.05 }); for (const e of [-1, 1]) s.front.from(e * 9.6, 0, -17, (e * Math.PI) / 2).put('gate-leaf', 'metal', 0, 0, 0, { size: [8.6, 19, undefined], shade: 0.42, seen: 0 });
    mass(at, -14, -26, 120, 92, 74); mass(at, -58, -52, 52, 60, 104); mass(at, 46, -46, 58, 74, 90); mass(at, 78, 20, 50, 60, 58); mass(at, -96, 14, 50, 66, 58);
    tower(at, -14, 22, 112, 30); tower(at, 62, -84, 128, 27); tower(at, -86, -84, 96, 27);
    // The cistern closes the square's east end. The town's wall runs on behind it, and the aqueduct comes in over that.
    const C = { x: 205, z: S - 8, w: 92, d: 168 }, c = b.from(C.x, 0, C.z), w = c.walls(C.w, C.d);
    c.put('block', GRAY, 0, 0, 0, { size: [C.w, 26, C.d], seen: 0, shade: T }); for (const e of [-1, 1]) { c.put('box', GRAY, e * (C.w / 2 - 4), 26, 0, { size: [8, 4, C.d], seen: 0, shade: T * 1.02 }); c.put('box', GRAY, 0, 26, e * (C.d / 2 - 4), { size: [C.w - 16, 4, 8], seen: 0, shade: T * 1.02 }); }
    c.put('strip', WATER, 0, 26, 0, { size: [C.w - 15, 1.6, C.d - 15], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? C.w : C.d; w[k].bays('ashlar-great', GRAY, wide, 0, { size: [undefined, 30, undefined], seen: 3, shade: T }); }
    for (const x of [-60, -20, 20, 60]) w.left.put('pump', 'metal', x, 0, 0.4, { shade: 0.5, seen: 3 }).put('strip', WATER, x, 0.05, 9, { size: [11, 0.12, 9], shade: 0.8 });
    w.left.put('lion-table', BLACK, 0, 0.1, 9, { size: [21, undefined, undefined], shade: 0.45 }); for (const x of [-7.8, -3, 2, 7]) w.left.put('tub', 'wood', x, 3, 9, { size: [3.7, undefined, 3.7], shade: b.between(0.95, 1.2) }); w.left.put('kettle', COPPER, 14.5, -0.6, 9, { shade: 1 }).put('firewood', 'wood', 31, 0.1, 4, { size: [6.2, 3.9, undefined] });
    for (const [x, z] of [[-13, 10], [-13.5, 7.6]]) w.left.put('barrel', 'wood', x, 0.1, z, { size: [1.75, 2.35, 1.75] });
    curtain(b.from(258, 0, 0, -Math.PI / 2), 540, 30, 12, true); tower(b, 258, -262, 50, 30); tower(b, 258, -100, 50, 30); tower(b, 258, 262, 50, 30);
    const link = b.from((C.x + F.x + F.w / 2) / 2 + 10, 0, C.z - C.d / 2 - 2); link.put('block', GRAY, 0, 0, 0, { size: [C.x - F.x - F.w / 2 + 76, 30, 9], seen: 0, shade: T }); for (const k of ['front', 'back'] as const) { const long = C.x - F.x - F.w / 2 + 76; link.walls(long, 9)[k].bays('ashlar-great', GRAY, long, 0, { size: [undefined, 30, undefined], seen: 3, shade: T }); link.walls(long, 9)[k].bays('battlement', GRAY, long, 30, { z: -1.2, seen: 0, shade: T }); }
    const water = b.from(0, 0, S + 20); for (let i = 0; i < 2; i++) water.put('aqueduct-arch', GRAY, 269 + i * ARCH, 0, 0, { size: [undefined, 54, 12], seen: 0, shade: T * 1.1 });
    // Houses on the square's other sides: as many of timber as of stone.
    const home = houses.find((h) => h.id === 'malden-house')!;
    for (let i = 0; i < 7; i++) { const plot = plotFor(home, 31 + i * 7); home.build(b.from(-150 + i * 46, 0, S + 80 + 18 + plot.deep / 2 - 14, Math.PI), { ...plot, w: Math.min(plot.w, 38), body: i % 2 ? 'wood' : GRAY }); }
    for (let i = 0; i < 3; i++) { const plot = plotFor(home, 77 + i * 5); home.build(b.from(-192 - plot.deep / 2, 0, S - 52 + i * 48, -Math.PI / 2), { ...plot, w: Math.min(plot.w, 40), body: i % 2 ? GRAY : 'wood' }); }
  },
};
