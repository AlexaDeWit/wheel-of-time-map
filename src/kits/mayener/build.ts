// Ways to put Mayene's parts together, and the facts that its buildings share.
import type { Mat } from '../../layers/settlements/kits';
import type { Plot, Raise, Say } from '../format';
import { BLUE, BLUE_CLOTH, DARK, FIG, GLASS, GLOW, GOLD, GOLD_CLOTH, GREEN, OLIVE, PAINTS, PINK, PLASTER, SAND, STONE, TEAL, WHITE_PAINT, WOOD, tone } from './stuffs';

export const SIDES = ['front', 'back', 'left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export type Walls = Record<Side, Raise>;
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);
export const along = (k: Side, { w, deep }: { w: number; deep: number }) => (k === 'left' || k === 'right' ? deep : w);
export const lamp = (wall: Raise, x: number, y: number, z = 0.3) => { wall.put('lantern', DARK, x, y, z).put('lamplight', GLOW, x, y + 0.15, z + 1, { seen: 1 }); };
/** A run of glazed gallery, `wide` along a wall, its floor at y. The foot carries the lowest one and the roof covers the top one. */
export function glazed(wall: Raise, x: number, y: number, wide: number, high: number, { floors = 1, roof, paint = WHITE_PAINT, foot = true, z = 0 }: { floors?: number; roof: Mat; paint?: Mat; foot?: boolean; z?: number }) {
  const at = wall.from(x, 0, 0);
  if (foot) at.bays('gallery-foot', paint, wide, y - 3, { z });
  for (let f = 0; f < floors; f++) { at.bays('gallery-glass', GLASS, wide, y + f * high, { z, size: [undefined, high, undefined], shade: tone(GLASS) }); at.bays('gallery', paint, wide, y + f * high, { z, size: [undefined, high, undefined] }); }
  at.bays('gallery-roof', roof, wide, y + floors * high, { z, shade: tone(roof) });
}
export function entry(wall: Raise, x: number, paint: Mat, { high = 9.6, shell = true, z = 0, steps = true }: { high?: number; shell?: boolean; z?: number; steps?: boolean } = {}) {
  wall.put('doorway', STONE, x, 0.4, z, { size: [undefined, high, undefined], shade: tone(STONE) }).put('door', paint, x, 0.4, z + 0.08, { size: [4.6, high * 0.877, undefined] });
  if (shell) wall.put('shell', STONE, x, 0.4 + high, z, { size: [5.6, 2.8, undefined], shade: tone(STONE) });
  if (steps) wall.put('steps', STONE, x, -0.75, z, { size: [5.6, 1.15, undefined], shade: 0.95 * tone(STONE) });
}
/** A room on the roof from which to watch the sea. `up` is where its floor lies. */
export function watch(b: Raise, x: number, z: number, up: number, body: Mat, k = 1) {
  b.put('lookout', body, x, up, z, { size: [11 * k, 19.6 * k, 11 * k], seen: 7, shade: tone(body) }).put('lookout-top', body, x, up + 10.6 * k, z, { size: [11.2 * k, 12.9 * k, 11.2 * k], seen: 7, shade: tone(body) });
}
/** The golden hawk on blue. It has a fringe of gold when the First is at home. */
export function colours(b: Raise, x: number, y: number, z: number, { k = 1, pole = 34, turn = 0.35, home = true } = {}) {
  const at = b.from(x, y, z, turn);
  at.put('pole', GOLD, 0, 0, 0, { size: [0.9, pole, 0.9], seen: 3 });
  const s = (w: number, h: number, d: number) => ({ size: [w * k, h * k, d * k] as const }), up = pole - 11.6 * k;
  at.put('flag', BLUE_CLOTH, 0.4, up, 0, { ...s(18, 11, 1.2), seen: 0, shade: tone(BLUE_CLOTH) }).put('flag-hawk', GOLD, 0.4, up, 0, { ...s(18, 11, 1.4), seen: 3, shade: 1.15 });
  if (home) at.put('flag-fringe', GOLD_CLOTH, 0.4, up, 0, { ...s(19, 12, 1.3), seen: 3 });
}
export function tree(b: Raise, x: number, z: number, high: number, kind: 'fig' | 'olive' = 'fig') {
  const w = high * (kind === 'fig' ? 1.15 : 0.9);
  b.put('trunk', 'trunk', x, 0, z, { size: [high * 0.1, high * 0.5, high * 0.1], seen: 4 }).put('leafy-crown', kind === 'fig' ? FIG : OLIVE, x, high * 0.28, z, { size: [w, high * 0.74, w], seen: 0, turn: x * 1.7 + z, shade: kind === 'fig' ? 1.25 : 1.3 });
}

export interface Kind { gallery?: boolean; watch?: boolean; shop?: boolean; quay?: boolean }
/** One house of the city. All of its plain shape is the plot's; the rest is detail. */
export function house(b: Raise, p: Plot, o: Kind) {
  const { w, deep, h, rise, storeys, body, roof, place } = p, shade = tone(body), walls = b.walls(w, deep), floor = h / storeys, { front, back } = walls, paint = b.pick(PAINTS);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade });
  const t = { w, deep, rise, up: h, as: 'roof' as const }, hip = place === 'alone' && !o.quay && !o.shop && o.watch !== undefined;
  if (hip) b.hip(w > 52 ? 'hip-wide' : 'hip-tile', roof, { ...t, shade: tone(roof) }); else b.roof('tile', roof, { ...t, place, shade: tone(roof) }).gables(body, { ...t, shade });
  const free = SIDES.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
  for (const k of free) {
    const wide = along(k, p), n = Math.ceil(wide / 20.9); for (const x of spread(n, wide)) walls[k].put('footing', STONE, x, 0, 0, { size: [wide / n, 1.9, undefined], shade: 0.9 });
    if (k === 'front' || place === 'alone') walls[k].bays('cornice', STONE, wide, h - 1.9, { shade: tone(STONE) });
  }
  const many = Math.max(3, Math.floor(w / 8.4)), xs = spread(many, w * 0.97), door = o.gallery ? Math.floor(many / 2) : Math.floor(b.rng() * many), high = Math.min(6.8, floor - 2.6), size = [Math.min(6.4, (w * 0.97) / many - 0.5), high, undefined] as const;
  // The gallery covers the upper floors, all but a strip at each side.
  const wide = o.gallery ? Math.max(18, Math.min(w - 3, place === 'alone' ? w * 0.72 : w - 3)) : 0;
  for (let s = 0; s < storeys; s++) xs.forEach((x, i) => {
    if (!s && (i === door || o.shop)) return;
    if (s && Math.abs(x) < wide / 2 + 2.5) return;
    front.put('window', paint, x, s * floor + (s ? 1.5 : 2), 0.02, { size });
  });
  if (o.gallery && storeys > 1) glazed(front, 0, floor + 0.3, wide, Math.min(12.5, (h - floor - 2.6) / (storeys - 1)), { floors: storeys - 1, roof });
  entry(front, xs[door], paint, { high: Math.min(9.4, Math.max(7.4, floor - (o.gallery ? 2.8 : 0.9))), shell: false });
  if (o.shop) { const s = door * 2 < many ? 1 : -1, room = w - w / many - 3, at = s * (w / 2 - 1.2 - room / 2), long = Math.min(16, room); front.put('shopfront', paint, at, 0, 0, { size: [long, Math.min(8.4, floor - 0.8), undefined] }).put('glassware', `wall|${b.pick([1, 0, 11])}` as Mat, at, 2.45, 0, { shade: 1.5, size: [Math.min(9, long - 1.5), undefined, undefined] }); }
  for (const k of free) if (k !== 'front') {
    const at = spread(k === 'back' ? Math.max(2, many - 1) : 2, along(k, p) * 0.9);
    for (let s = 0; s < storeys; s++) at.forEach((x, i) => { if (k === 'back' && !s && !i) entry(back, x, WOOD, { high: Math.min(8.6, floor - 0.9), shell: false }); else walls[k].put('window', paint, x, s * floor + 2, 0.02, { size: [6, high, undefined] }); });
  }
  lamp(front, xs[door] + (door ? -1 : 1) * 3.9, 6.2, 0.1);
  b.put('chimney', body, (b.rng() < 0.5 ? -1 : 1) * w * (hip ? 0.14 : 0.32), h + rise * 0.55, -2.2, { size: [undefined, rise * 0.45 + 6, undefined], seen: 5, shade });
  if (o.watch) watch(b, w * (hip ? 0.02 : 0.1), -1, h + rise * 0.8, body, 0.95);
}

const src = (book: string, ch?: number | string) => (ch === undefined ? { book } : { book, ch });
const CORUNA = { work: 'Avenida de la Marina, A Coruña City Council', url: 'https://www.coruna.gal/tourism/en/what-to-do-in-a-coruna/the-essentials/avenida-de-la-marina', note: 'Read for what glazed galleries do for a house that faces a harbour.' };
const GALLEON = { work: 'Las galerías de A Coruña y el diente de oro, El Español', url: 'https://elespanol.com/quincemil/cultura/conoce-tu-ciudad/20191211/galerias-marina-coruna-diente-oro-historia-icono/451206695_0.html', note: 'Read for where such galleries come from: the stern of a galleon.' };
const CADIZ = { work: 'The Watchtowers of Cádiz, Turismo Andaluz', url: 'https://www.turismoandalucia.org/en/blog/torres-vigias-cadiz', note: 'Read for who built towers on their houses, and why.' };
export const HONFLEUR = { work: 'Saint Catherine’s Church, Honfleur Tourist Office', url: 'https://www.ot-honfleur.fr/en/Honfleur/unmissable-in-honfleur/saint-catherine-church/', note: 'Read for a town that raised a great wooden hall with the skills of its shipyards.' };
export const BOOK = {
  ships: { what: 'Small as it is, Mayene rivals Illian at building ships. It is also the first port for ships that come back from Shara.', basis: 'book', src: [src('Companion')] },
  glass: { what: 'Its glassblowers may be the best in the world, and its gold and silver work is famous.', basis: 'book', src: [src('Companion')] },
  oil: { what: 'Lamp oil from the oilfish makes the city rich and keeps it free of Tear. Only its own sailors know where the shoals are.', basis: 'book', src: [src('TDR', 'glossary'), src('TSR', 6), src('Companion')] },
  figs: { what: 'Figs and olives grow here, though too few of them to sell abroad.', basis: 'book', src: [src('Companion')] },
  warm: { what: 'There is no real winter in Mayene.', basis: 'book', src: [src('TPoD', 30), src('AMoL', 13)] },
} satisfies Record<string, Say>;
export const FILL = {
  look: { what: 'Pale plaster under tiles in the greens and blues of the sea, with shell shapes cut in the stone.', basis: 'guess', why: 'No street or house in Mayene is ever described.' },
  galleries: { what: 'Upper floors look out through glazed galleries, made of small panes in white wood.', basis: 'history', read: [GALLEON, CORUNA], why: 'The harbour front of A Coruña in Spain is built so, after the sterns of galleons. Mayene has both the shipwrights and the glass for it.' },
  watch: { what: 'Merchants build a room on the roof, with a terrace over it, to see whose ships are coming in.', basis: 'history', read: [CADIZ], why: 'The merchants of Cádiz did so when their wealth came by sea. Mayeners also have Tear to keep an eye on.' },
  lamps: { what: 'A lamp burns beside every door.', basis: 'guess', why: 'In the city that sells the oil, light is cheap.' },
  size: { what: 'Its size, and where doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' },
} satisfies Record<string, Say>;
export const BODIES: readonly Mat[] = [PLASTER, PLASTER, PLASTER, PINK, SAND], ROOFS: readonly Mat[] = [TEAL, TEAL, TEAL, BLUE, GREEN];
