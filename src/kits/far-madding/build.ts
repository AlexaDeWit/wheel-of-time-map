// What Far Madding's houses have in common: squared gray stone without a window at the sides or the back, slate, deep eaves.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, LANE, PAVING, WATER, type Mat } from '../../layers/settlements/kits';
import { SAG, signs, type Plot, type Raise, type Say } from '../format';

export { DARK, LANE, PAVING, WATER, YARD };
/** Gray stone, and a darker slate of the same dye. The pack's own stone is warm. Murandy's stuffs.ts explains it. */
export const STONE: Mat = `stone|${Biome.Ice}`, SLATE = STONE, MARBLE: Mat = 'whitestone', BLUE: Mat = `roof|${Biome.Ocean}`;
export const YELLOW: Mat = `wall|${Biome.Beach}`, RED: Mat = `roof|${Biome.Rock}`, GREEN: Mat = `wall|${Biome.Grassland}`, GOLD: Mat = 'metal';
export const GRAY = 0.62, ROOF = 0.24;
export const book = (...chs: number[]) => chs.map((ch) => ({ book: 'WH', ch }));
export type Walls = ReturnType<Raise['walls']>;
export type Side = keyof Walls;

export const SAYS = {
  stone: { what: 'Far Madding is built of stone under slate. The stone is gray.', basis: 'book', src: book(22) },
  blind: { what: 'Every window looks out on the street. The sides and the back are bare stone.', basis: 'inferred', src: book(22, 33), why: 'The alleys run between windowless walls, and nobody wants a window on the rubbish carts. Zeram’s house has windows only in front.' },
  sizes: { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' },
  windows: {
    what: 'Windows with fixed glass in lead above and wooden shutters below, and tall chimneys on the gables.', basis: 'history',
    read: [{ work: 'Historic Environment Scotland, listed building LB29233: 481 and 483 Lawnmarket, Gladstone’s Land, Edinburgh', url: 'https://portal.historicenvironment.scot/designation/LB29233', note: 'A merchant’s tenement of 1621: gray ashlar front, gray slate, fixed leaded glass over timber shutters, stepped gables, tall stacks with cornices, a shop at street level.' }],
    why: 'Old Edinburgh was also a crowded trading city of gray stone and slate, with tall houses let by the floor over shops. The novels mention shutters and bubbled panes and say no more.',
  },
} satisfies Record<string, Say>;

export interface Hall { w: number; deep: number; h: number; storeys: number; rise: number; place?: Plot['place']; as?: boolean; shade?: number; /** Deep eaves, for the lower houses. */ eaves?: boolean; /** Gables that go up in steps. */ stepped?: boolean }
/** The sides that touch no neighbour. */
export const open = ({ place = 'alone' }: Hall): Side[] => (['front', 'back', 'left', 'right'] as const).filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
export const along = (k: Side, o: Pick<Hall, 'w' | 'deep'>) => (k === 'front' || k === 'back' ? o.w : o.deep);
/** How high the windows of the top floor may reach. */
const limit = (o: Hall) => o.h - SAG * o.rise - (o.eaves ? 1 : 2.1);

/** Walls and a roof with its ridge along the street. */
export function hall(b: Raise, o: Hall): Walls {
  const { w, deep, h, rise, place, as, shade = GRAY } = o, walls = b.walls(w, deep), face = h > 15 ? 'ashlar-high' : 'ashlar', rows = Math.max(1, Math.round(h / b.sizeOf(face)[1]));
  b.put('body', STONE, 0, 0, 0, { size: [w, h, deep], seen: 0, shade, as: as ? 'walls' : undefined });
  b.roof('slates', SLATE, { w, deep, rise, up: h, place, shade: ROOF, as: as ? 'roof' : undefined }).gables(STONE, { w, deep, rise, up: h, shade, as: as ? 'roof' : undefined });
  for (const k of open(o)) {
    const wide = along(k, o), n = Math.ceil(wide / 20.9);
    for (let r = 0; r < rows; r++) walls[k].bays(face, STONE, wide, (r * h) / rows, { size: [undefined, h / rows, undefined], shade });
    for (let i = 0; i < n; i++) walls[k].put('footing', STONE, ((i + 0.5) / n - 0.5) * wide, 0, 0, { size: [wide / n, 1.8, undefined], shade: shade * 0.9 });
    if (k === 'left' || k === 'right') walls[k].put('ashlar-gable', STONE, 0, h, 0, { size: [deep, rise, undefined], shade }).put(o.stepped ? 'steps-gable' : 'skew', STONE, 0, h, 0, { size: [deep, rise, undefined], shade: shade * 1.06, seen: 3 });
    else if (!o.eaves) walls[k].bays('cornice', STONE, w, h - SAG * rise - 2, { shade: shade * 1.05, seen: 3 });
  }
  if (o.eaves) {
    // From just outside the wall, where they lie on the slates, to where they cover the edge of the plain roof.
    const foot = h - SAG * rise - 0.6, top = h + rise - ((1 + SAG) * rise * (deep / 2 + 0.4)) / (0.6 * deep) + 0.3, out = Math.max(5, 0.1 * deep + 2);
    for (const k of ['front', 'back'] as const) { walls[k].bays('eaves', SLATE, w, foot, { size: [undefined, top - foot, out], shade: ROOF, seen: 2.5 }); walls[k].bays('eave-brackets', 'wood', w, foot - 1.5, { size: [undefined, undefined, out - 0.5], seen: 3, shade: 0.9 }); }
  }
  return walls;
}
/** The windows of the street front, `n` to a floor. `pairs` says where one is double. */
export function rows(wall: Raise, o: Hall, n: number, { wide = o.w - 1.5, skip = () => false, pairs = () => false }: { wide?: number; skip?: (floor: number, bay: number) => boolean; pairs?: (floor: number, bay: number) => boolean } = {}) {
  const floor = o.h / o.storeys, one = wide / n, { rng } = wall;
  for (let k = 0; k < o.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) {
    const top = Math.min((k + 1) * floor - 0.9, limit(o)), high = Math.max(4.6, Math.min(6.8, top - k * floor - 2.5)), y = top - high, x = (i + 0.5) * one - wide / 2;
    const two = pairs(k, i), sash = (u: number) => wall.put(rng() < 0.35 ? 'sash-open' : 'sash', 'wood', x + u, y + 0.5, 0.3, { size: [undefined, high - 1.2, undefined], shade: 1.1 });
    wall.put(two ? 'frame-pair' : 'frame', STONE, x, y, 0.2, { size: [undefined, high, undefined], shade: GRAY * 1.14 });
    if (two) { sash(-1.75); sash(1.75); } else sash(0);
  }
}
/** A doorway with its door and the steps to it. */
export function entry(wall: Raise, x: number, { foot = 0.6, high = 1, tone = 1, mat = 'wood' as Mat } = {}) {
  wall.put('doorway', STONE, x, foot, 0.2, { size: [6.4 * high, 9.2 * high, undefined], shade: GRAY * 1.14 }).put('door', mat, x, foot, 0.64, { size: [3.8 * high, 7.4 * high, undefined], shade: tone });
  wall.put('steps', STONE, x, foot - 1.1, 0.5, { size: [5.4, 1.1, undefined], shade: GRAY });
}
/** A plain way in from the alley. */
export const backDoor = (wall: Raise, x: number) => wall.put('door', 'wood', x, 0.3, 0.6, { size: [3.5, 6.6, undefined], shade: 0.85 });
export const lamp = (wall: Raise, x: number, y: number, z = 0.3) => { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.14, z + 1, { seen: 1 }); };
/** Stacks at shares of the width, on the ridge. */
export const chimneys = (b: Raise, o: Hall, at: readonly number[], big = 1) => { for (const x of at) b.from(0, 0, 0, Math.PI / 2).put('chimney', STONE, 0, o.h + o.rise * 0.62, -x * o.w, { size: [6 * big, Math.min(20, o.rise * 0.38 + 8), 3], shade: GRAY * 0.95, seen: 0 }); };
/** The trapdoor by which a roof is mended, `up` of the way to the ridge. z is towards the slope's own street. */
export const trap = (wall: Raise, o: Hall, x: number, up = 0.72) => { const s = ((1 + SAG) * o.rise) / (0.6 * o.deep); wall.put('roof-trap', DARK, x, o.h + o.rise * up - 1.5 * s, ((1 - up) * o.rise) / s - o.deep / 2, { size: [3, 3 * s, 3], shade: 1.3, seen: 1.5 }); };
export const hang = signs;
/** A wall round a yard, from a to b. */
export function yardWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 9, mat: Mat = STONE, shade = GRAY * 0.96) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', mat, 0, 0, 0, { size: [long, high, 1.6], seen: 0, shade });
  for (const turn of [0, Math.PI]) { const f = at.from(0, 0, 0, turn), rows = Math.max(1, Math.round(high / 12)); if (long > 9.4) for (let r = 0; r < rows; r++) f.bays('ashlar', mat, long, (r * high) / rows, { size: [undefined, high / rows, undefined], z: 0.8, shade }); if (long > 7) f.bays('band', mat, long, high - 0.3, { z: 0.72, shade: shade * 1.14 }); }
}
/** A gate for wagons in a yard's wall, its front towards +z. 17 wide. */
export function wagonGate(b: Raise) {
  b.put('block', STONE, 0, 0, 0, { size: [17.2, 16.6, 2.6], seen: 0, shade: GRAY * 0.96 });
  for (const turn of [0, Math.PI]) b.from(0, 0, 0, turn).put('coach-arch', STONE, 0, 0, 1.3, { shade: GRAY * 1.1 }).put('coach-doors', 'wood', 0, 0, 1.35).bays('band', STONE, 17, 15.9, { z: 1.2, shade: GRAY * 1.14 });
}
/** A stable or coach house with wide doors. A few slits let in air. */
export function barn(b: Raise, o: { w: number; deep: number; h: number; rise: number; doors: readonly number[] }): Walls {
  const walls = hall(b, { ...o, storeys: 1 }), high = Math.min(9.4, o.h - 2.6), n = Math.round(o.w / 9);
  for (const x of o.doors) walls.front.put('barn-door', 'wood', x * o.w, 0, 0.3, { size: [9.4, high, undefined], shade: 1.05 }).put('box', STONE, x * o.w, high, 0.4, { size: [13, 1, 0.9], shade: GRAY * 1.1, seen: 2 });
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * o.w; if (o.doors.every((d) => Math.abs(d * o.w - x) > 8.5)) walls.front.put('arrowslit', STONE, x, 3, 0.2, { size: [1.6, 4.8, undefined], shade: GRAY * 1.02 }); }
  return walls;
}
/** Runs a helper that builds in the towns' own stone, and turns that stone gray. */
export function grayed(b: Raise, shade: number, build: () => void) { const from = b.parts.length; build(); for (const p of b.parts.slice(from)) if (p.mat === 'stone') { p.mat = STONE; p.shade *= shade; } }
