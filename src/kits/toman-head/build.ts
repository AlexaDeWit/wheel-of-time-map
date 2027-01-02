// Ways to put the parts of Toman Head together. See parts.ts.
import type { HistorySource } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { SAG, signs, type Plot, type Raise, type Say } from '../format';
import { CROW } from './parts';
import { CLAY, CUT, PALE, SLATE, SLATED, STONE, WOOD } from './mats';

export type Sides = ReturnType<Raise['walls']>;
export const KEYS = ['front', 'back', 'left', 'right'] as const;
export type Side = (typeof KEYS)[number];
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);
/** How bright the dark walls are laid. */
export const WALL = 0.16;

const CROWS: HistorySource = { work: 'Crowsteps in Fife: The Flemish Connection, Part 1, University of St Andrews', url: 'https://flemish.wp.st-andrews.ac.uk/2013/12/06/crowsteps-in-fife-the-flemish-connection-part-1/', note: 'Read for where stepped gables are common and why plain stone favours them.' };
const PORT: HistorySource = { work: 'Pittenweem Conservation Area Appraisal, Fife Council', url: 'https://www.fife.gov.uk/__data/assets/pdf_file/0025/297223/Pittenweem-final.pdf', note: 'Read for the houses of a stone-built fishing port: gables, sail lofts and hoists, set stones in the streets.' };
const FLATS: HistorySource = { work: 'Minoan roofs, Greek Reporter, 28 November 2026', url: 'https://greekreporter.com/2026/11/28/minoan-roofs-flat-archaeological-evidence/', note: 'Read for what flat roofs on the Aegean were made of, their clay spouts, and how they were used.' };

export const SAYS = {
  stone: { what: 'The houses are dark stone under slate.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGS', ch: 35 }] },
  taller: { what: 'Houses grow larger and taller the higher their street climbs, up to three and four storeys.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
  squat: { what: 'Most of the town is squat, one storey high and built wide, as if against the sea.', basis: 'book', src: [{ book: 'TGS', ch: 35 }] },
  stoops: { what: 'Stone steps lead up to the doors, high enough for soldiers to shelter behind.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] },
  shutters: { what: 'Windows and shops have shutters that close tight.', basis: 'book', src: [{ book: 'TGH', ch: 45 }, { book: 'TGH', ch: 46 }] },
  gables: { what: 'Gables rise in steps above the slates, with the chimneys on their heads.', basis: 'history', read: [CROWS, PORT], why: 'Stone ports on the windy coast of Fife were built so, where there was good stone and no brick.' },
  loft: { what: 'Nets and sails are kept on an upper floor, with a beam to haul them up.', basis: 'history', read: [PORT], why: 'Fishermen’s houses in such ports had sail lofts with hoists. Falme lives by the sea too.' },
  small: { what: 'Small windows under long lintels, sizes, and which house has what.', basis: 'guess', why: 'One window in Falme is described, a narrow one under the eaves (TGH 42). Small ones suit the wind, and neighbours should differ.' },
  flat: { what: 'They are stone and flat-roofed, and seldom more than one storey.', basis: 'book', src: [{ book: 'TGH', ch: 41 }, { book: 'TGH', ch: 44 }] },
  beams: { what: 'The roofs lie on beams.', basis: 'book', src: [{ book: 'TGH', ch: 41 }] },
  clay: { what: 'The roof is clay rolled hard over its beams, with slabs along the edge and clay spouts to throw the water clear.', basis: 'history', read: [FLATS], why: 'Flat roofs round the Aegean were made so. The slabs and the stone roller left on top are our guess at how to keep one sound in the rain here.' },
  same: { what: 'It is the same dark stone as in Falme.', basis: 'guess', why: 'The book says stone and no more, and it is the same headland.' },
} satisfies Record<string, Say>;

/** A building's main box. */
export interface Box { w: number; deep: number; h: number; rise: number; storeys: number }
/** Which walls stand free, and how long each is. */
export const open = (place: Plot['place'], { w, deep }: Pick<Box, 'w' | 'deep'>) => KEYS.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k).map((k) => [k, k === 'front' || k === 'back' ? w : deep] as const);

interface Skin { body?: Mat; roof?: Mat; place?: Plot['place']; plot?: boolean; /** Squared stone and pale corners, as on the best houses. */ fine?: boolean; stacks?: number }
/** Walls in their stone, slates, stepped gables with the chimneys on them. */
export function shell(b: Raise, box: Box, { body = STONE, roof = SLATE, place = 'alone', plot = false, fine = false, stacks = 2 }: Skin = {}): Sides {
  const { w, deep, h, rise } = box, sides = b.walls(w, deep), t = { w, deep, rise, up: h, as: plot ? ('roof' as const) : undefined };
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: plot ? 'walls' : undefined, seen: 0, shade: WALL });
  b.roof('slates', roof, { ...t, place, shade: SLATED }).gables(body, { ...t, shade: WALL });
  for (const [k, wide] of open(place, box)) {
    if (fine) { const n = Math.ceil(wide / 60); for (let i = 0; i < n; i++) sides[k].put('ashlar-great', body, ((i + 0.5) / n - 0.5) * wide, 0, 0, { size: [wide / n, h, undefined], shade: WALL * 1.15 }); }
    else { const rows = Math.max(1, Math.round(h / 10.5)); for (let i = 0; i < rows; i++) sides[k].bays('rubblework', body, wide, (i * h) / rows, { size: [undefined, h / rows], shade: WALL * 1.1 }); }
    const n = Math.ceil(wide / 20), one = wide / n;
    for (let i = 0; i < n; i++) sides[k].put('footing', PALE, (i + 0.5) * one - wide / 2, 0, 0, { size: [one, 1.5, undefined], shade: CUT * 0.8 });
    if (fine && (k === 'front' || k === 'back')) for (const s of [-1, 1]) { const rows = Math.max(1, Math.round(h / 15)); for (let i = 0; i < rows; i++) sides[k].put('quoins', PALE, s * (wide / 2 - 1.02), (i * h) / rows, 0.25, { size: [undefined, h / rows, undefined], shade: CUT }); }
  }
  let left = stacks;
  for (const k of ['left', 'right'] as const) if (place === 'alone' || place === k) {
    for (const [part, s] of [['crow-r', 1], ['crow-l', -1]] as const) sides[k].put(part, body, s * 0, h - SAG * rise, -0.65, { size: [0.6 * deep, rise * (1 + SAG) * (1 + CROW.up / CROW.drop), undefined], seen: 0, shade: WALL * 1.2 });
    if (left-- > 0) sides[k].put('chimney', PALE, 0, h + rise * 0.72, -1.35, { size: [Math.min(6.4, deep * 0.22), rise * 0.28 + 6.5, undefined], seen: 0, shade: CUT });
  }
  return sides;
}
/** A flat roof of clay on poles, for a box that the caller has put up. */
export function lid(b: Raise, { w, deep, h }: Pick<Box, 'w' | 'deep' | 'h'>, place: Plot['place'] = 'alone', kerb: Mat = PALE) {
  const sides = b.walls(w, deep), n = Math.ceil(w / 40);
  for (let i = 0; i < n; i++) b.put('roof-earth', CLAY, ((i + 0.5) / n - 0.5) * w, h, 0, { size: [w / n - 0.2, undefined, deep - 0.4], seen: 0 });
  for (const [k, wide] of open(place, { w, deep })) sides[k].bays('kerb', kerb, wide + (k === 'front' || k === 'back' ? (place === 'alone' ? 1.2 : 0) : 0), h - 0.35, { seen: 0, shade: CUT });
  for (const k of ['front', 'back'] as const) sides[k].bays('beam-ends', WOOD, w - 2, h - 1.35, { z: 0.15, shade: 0.9 });
}
/** A small deep window. `y` is the underside of its sill and `room` what it may take of the wall. */
export function pane(wall: Raise, x: number, y: number, room: number, wood: Mat, { stone = true, high = 1 } = {}) {
  const k = Math.max(0.73, Math.min(1.05, room / 7.5));
  if (stone) wall.put('sill', PALE, x, y, 0.28, { size: [5.2 * k, 5.7 * high, undefined], shade: CUT });
  wall.put('sash', wood, x, y + 0.5 * high, 0.3, { size: [7.1 * k, 4.2 * high, undefined] });
}
/** A door in its frame, `foot` above the street with steps up to it. */
export function entry(wall: Raise, x: number, wood: Mat, { foot = 0.6, high = 7.4, wide = 4.8, frame = true } = {}) {
  wall.put('door', wood, x, foot, 0.3, { size: [wide, high, undefined], shade: 1.15 });
  if (frame) wall.put('door-frame', PALE, x, foot, 0.25, { size: [wide * 1.54, high * 1.27, undefined], shade: CUT });
  if (foot > 1.6) wall.put('steps-stoop', PALE, x, 0, 0.2, { size: [wide * 1.75, (foot * 4) / 3, foot * 2.3], shade: CUT });
  else wall.put('steps', PALE, x, foot - 1.2, 0.3, { size: [wide * 1.2, undefined, undefined], shade: CUT });
}
export const lamp = (wall: Raise, x: number, y: number) => { wall.put('lantern', DARK, x, y, 0.3).put('lamplight', 'glow', x, y + 0.15, 1.3, { seen: 1 }); };
/** Paving over w by d, in squares. */
export function paved(b: Raise, w: number, d: number, x = 0, z = 0, mat: Mat = PALE, shade = CUT * 0.85) {
  const n = Math.ceil(w / 27), m = Math.ceil(d / 27);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.put('setts', mat, x + ((i + 0.5) / n - 0.5) * w, 0, z + ((j + 0.5) / m - 0.5) * d, { size: [w / n, undefined, d / m], seen: 0, shade });
}
/** A garden wall from a to b. */
export function wallTo(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 9) {
  b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays('garden-wall', STONE, Math.hypot(bx - ax, bz - az), 0, { size: [undefined, high], seen: 0, shade: WALL * 1.15 });
}
export const hang = (wall: Raise, x: number, y: number, shows: Parameters<typeof signs>[3], board: Mat) => signs(wall, x, y, shows, board);
