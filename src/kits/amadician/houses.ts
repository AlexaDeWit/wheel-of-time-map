// The ordinary houses of Amadicia: its villages and farms, a plain town like Mardecin, a rich one like Abila, and Amador.
import type { House, Plot, Raise, Say } from '../format';
import { dormer, tall } from '../andor/shell';
import { BRICK, SLATE, THATCH, TILE } from './mats';
import { balcony, book, chimneys, face, line, roofTone, CARVED, type Main, type Side, type Walls } from './shell';

const free = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
const spot = (p: Plot, n: number, i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.96;
/** One box and a pitched roof: what the town draws here from afar. */
function shell(b: Raise, p: Plot, skin: Main['skin'], broad = false): Walls {
  const shape = { ...p, up: p.h, as: 'roof' as const };
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).roof(p.roof === THATCH ? 'thatch' : p.roof === SLATE ? (broad ? 'slates-broad' : 'slates') : 'tiles', p.roof, { ...shape, shade: roofTone(p.roof) }).gables(p.body, shape);
  const walls = b.walls(p.w, p.deep);
  face(walls, p, skin, p.body, free(p));
  return walls;
}
const stack = (b: Raise, p: Plot, x: number, brick: boolean) => chimneys(b, { ...p, skin: 'fieldstone', cover: 'thatch' }, [x], brick);

/** A plain stone house. Nothing on it is there for show. */
export function cottage(b: Raise, p: Plot) {
  const walls = shell(b, p, 'fieldstone'), { front, back } = walls, sides = free(p), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 11)), d = n > 2 ? 1 + Math.floor(b.rng() * (n - 2)) : Math.floor(b.rng() * 2), high = Math.min(4.6, floor * 0.45);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) for (const [side, at] of [[front, d], [back, n - 1 - d]] as const) {
    const x = spot(p, n, i), y = k * floor + Math.min(3, floor * 0.3);
    if (!k && i === at) side.put('door', 'wood', x, 0.4, 0.3, { size: [4.3, Math.min(7.2, floor - 1.4), undefined], shade: b.between(0.9, 1.2) }).put('lintel', 'stone', x, 0.4 + Math.min(7.2, floor - 1.4), 0.2, { size: [5.6, 0.95, undefined] });
    else if (side === front || b.rng() < 0.7) { side.put('window', 'wood', x, y, 0.3, { size: [5.2, high, undefined], shade: b.between(0.92, 1.08) }); if (y + high < p.h - 1) side.put('lintel', 'stone', x, y + high, 0.2, { size: [4.6, 0.85, undefined] }); }
  }
  for (const k of sides.slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.16, 0.05);
  if (b.rng() < 0.4) front.put('bench', 'wood', spot(p, n, d ? 0 : 1), 0, 1.5, { size: [4.8, undefined, undefined] });
  if (b.rng() < 0.5) back.put('firewood', 'wood', spot(p, n, 0), 0, 0.5, { size: [6.5, 3.6, undefined] });
  if (b.rng() < 0.4) front.put('barrel', 'wood', p.w / 2 - 2.2, 0, 1.7);
  if (p.roof === SLATE && b.rng() < 0.3) { const s = b.rng() < 0.5 ? -1 : 1; b.put('cote', 'wood', s * p.w * 0.16, p.h + p.rise * 0.5, p.deep * 0.2, { shade: 1.05 }); stack(b, p, -s * 0.34, false); } else { stack(b, p, b.rng() < 0.5 ? -0.36 : 0.36, false); if (p.w > 34) stack(b, p, 0.05, false); }
}

/** A town house of brick or stone. Some have a shop, and since the trade with Tarabon ended some of those are shut. */
export function townhouse(b: Raise, p: Plot, bare = false) {
  const brick = p.body === BRICK, walls = shell(b, p, brick ? 'brick' : 'fieldstone'), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 10)), shop = bare || (b.rng() < 0.4 && p.w > 25), side = b.rng() < 0.5 ? 1 : -1, sx = -side * (p.w / 2 - 6.4), high = Math.min(4.7, floor * 0.46);
  line(walls, p, 'footing', 'stone', 0, free(p), 1.5);
  if (shop && !bare) { if (b.rng() < 0.45) front.put('shuttered', 'wood', sx, 1.2, 0.3, { size: [9.4, Math.min(6.6, floor - 2.2), undefined], shade: 0.95 }); else front.put('shop-window', 'wood', sx, 0, 0.3, { size: [9.6, Math.min(8, floor - 0.8), undefined] }); }
  const dx = shop ? side * (p.w / 2 - 4.4) : spot(p, n, side > 0 ? n - 1 : 0);
  front.put('door', 'wood', dx, 0.5, 0.3, { size: [4.3, Math.min(7.4, floor - 1.3), undefined], shade: b.between(0.9, 1.3) });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i), y = k * floor + Math.min(3, floor * 0.3);
    if (k || (Math.abs(x - dx) > 5.5 && !(shop && Math.abs(x - sx) < 8) && !bare)) { front.put('window', 'wood', x, y, 0.3, { size: [5.4, high, undefined], shade: b.between(0.92, 1.08) }); if (y + high < p.h - 1) front.put('lintel', 'stone', x, y + high, 0.2, { size: [4.7, 0.85, undefined] }); }
    if (i < 2 && (k || i)) back.put('window', 'wood', x, y, 0.3, { size: [5.2, high, undefined] });
  }
  back.put('door', 'wood', spot(p, n, 0), 0.2, 0.3, { size: [4, Math.min(7.2, floor - 1.3), undefined] });
  for (const k of free(p).slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.18, 0.05);
  stack(b, p, side * 0.36, brick);
  // Room on the street floor beside the door: its middle, and how wide.
  return { front, floor, beside: -side * 3.9, room: p.w - 9, side };
}

/** A tall house in Abila: three or four storeys of gray stone or brick under slate. */
export function abila(b: Raise, p: Plot, bare = false, /** A beam over the bare part lifts loads to the top floor. */ lift = false) {
  const brick = p.body === BRICK, walls = shell(b, p, brick ? 'brick' : 'ashlar', true), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9.5)), shop = b.rng() < 0.5 || bare, side = b.rng() < 0.5 ? 1 : -1, sx = -side * (p.w / 2 - 7), fine = b.rng() < 0.3 ? 'whitestone' as const : 'stone' as const;
  for (let k = 1; k < p.storeys; k++) line(walls, p, 'band', fine, k * floor + 0.2, ['front']);
  line(walls, p, 'cornice', fine, p.h - 2, ['front']);
  if (shop && !bare) front.put('shop-window', 'wood', sx, 0, 0.3, { size: [10.4, Math.min(8, floor - 0.8), undefined] });
  front.put('door', 'wood', side * (p.w / 2 - 4.4), 0.5, 0.3, { size: [4.6, Math.min(7.8, floor - 1.2), undefined], shade: b.between(0.9, 1.3) });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i);
    if (lift && k > 0 && k >= p.storeys - 2 && Math.abs(x + side * 4) < 5.4) continue;
    if (k || (Math.abs(x - side * (p.w / 2 - 4.4)) > 5.2 && !(shop && Math.abs(x - sx) < 8) && !bare)) tall(front, x, k * floor + 1.4, fine, Math.min(7.4, floor - 2.5), 4.6);
    if (i < 2 && (k || i)) back.put('window-tall', 'wood', (i - 0.5) * p.w * 0.5, k * floor + 2.4, 0.25, { size: [undefined, Math.min(6, floor - 3.8), undefined] });
  }
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.3, { size: [4, 7.2, undefined] });
  if (b.rng() < 0.6) for (const x of n > 2 ? [-0.25, 0.25] : [0]) dormer(b, x * p.w, 0.24, { ...p, up: p.h }, p.roof, roofTone(SLATE), 1, 0.9);
  b.put('chimney-stack', brick ? BRICK : 'stone', (p.place === 'left' ? -0.42 : 0.42) * p.w, p.h + p.rise * 0.64, 0, { size: [undefined, p.rise * 0.36 + 6.5, undefined], turn: Math.PI / 2 });
  return { front, floor, beside: -side * 4, room: p.w - 9.5, side };
}

/** A rich house in Amador: a lord's house made small, its stone foot one floor high. */
export function carved(b: Raise, p: Plot, shop = false) {
  const walls = shell(b, p, 'battens'), { front, back } = walls, sides = free(p), floor = p.h / p.storeys, n = Math.max(3, Math.round(p.w / 9.5)), d = Math.floor(n / 2), /** Where the door is right of the middle, the shop is left of it. */ hand = n % 2 ? 1 : -1;
  for (const k of sides) { walls[k].bays('ashlar', 'stone', k === 'front' || k === 'back' ? p.w : p.deep, 0, { size: [undefined, floor - 0.6, undefined], z: 0.3, seen: 0 }); walls[k].bays('frieze-long', 'wood', k === 'front' || k === 'back' ? p.w : p.deep, p.h - 2.5, { z: 0.1, shade: CARVED }); }
  front.put('door-vines', 'wood', spot(p, n, d), 0.2, 0.65, { size: [6.2, Math.min(9.6, floor - 0.6), undefined], shade: 1.15 });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) { const x = spot(p, n, i), y = k * floor + (k ? 1 : 1.6), high = Math.max(6.05, Math.min(7.4, floor - 3)); if (k || (i !== d && !(shop && (i - d) * hand > 0))) front.put('window-carved', 'wood', x, y, k ? 0.25 : 0.6, { size: [4.7, high, undefined], shade: CARVED }); if (i < 2) back.put('window-carved', 'wood', (i - 0.5) * p.w * 0.5, y, k ? 0.25 : 0.6, { size: [4.7, high, undefined], shade: CARVED }); }
  if (shop) front.put('shop-window', 'wood', hand * p.w * 0.27, 0, 0.6, { size: [Math.min(10.6, p.w * 0.36), Math.min(8, floor - 2.6), undefined], shade: 1.1 });
  for (let k = 1; k < p.storeys; k++) { const whole = k === 1 || b.rng() < 0.5; balcony(front, 0, k * floor, whole ? p.w - 1 : p.w * 0.5, 'wood', CARVED); }
  for (const k of sides.slice(2)) { walls[k].put('barge', 'wood', 0, p.h, 0.5, { size: [p.deep, p.rise, undefined], shade: CARVED }); walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.1); }
  b.put('chimney-stack', 'stone', (p.place === 'left' ? -0.4 : 0.4) * p.w, p.h + p.rise * 0.6, 0, { size: [undefined, p.rise * 0.4 + 6, undefined], turn: Math.PI / 2 });
  if (b.rng() < 0.35) b.put('cote', 'wood', 0, p.h + p.rise * 0.5, p.deep * 0.2, { shade: 1.05 });
}

export const PLAIN: Say[] = [
  { what: 'Simple houses of stone, under thatch more often than not, line narrow winding streets. The farmhouses are of stone and thatch too.', basis: 'book', src: book('TFoH', 17, ['TFoH', 8], ['ToM', 12]) },
  { what: 'A man keeps pigeons in a cote on his roof, and reaches them through a trapdoor.', basis: 'book', src: book('TFoH', 17) },
  { what: 'The roofs that are not thatch are slate.', basis: 'inferred', src: book('TFoH', 8, ['TFoH', 17]), why: 'Slate and thatch share the roofs of Mardecin about equally, and an inn’s stable in Sienda has a slate roof.' },
  { what: 'Unworked stone, long lintels, shutters, benches and firewood.', basis: 'guess', why: 'Only the stone, the roofs and the simplicity are told.' },
];
export const MARDECIN: Say[] = [
  { what: 'Every building in Mardecin is of brick or stone. Half have thatch and the others slate.', basis: 'book', src: book('TFoH', 9, ['TFoH', 8]) },
  { what: 'Houses and shops have been empty since the trade with Tarabon ended.', basis: 'book', src: book('TFoH', 9) },
  { what: 'The shop windows have small panes.', basis: 'inferred', src: book('TFoH', 9), why: 'The dressmaker’s shop there has them.' },
  { what: 'One or two storeys, the closed shutters and the doors.', basis: 'guess', why: 'The dressmaker lives above her shop. The other houses are not described so closely.' },
];
export const ABILA: Say[] = [
  { what: 'Many buildings in Abila rise four storeys, and every one of them is roofed with slate.', basis: 'book', src: book('TPoD', 30, ['WH', 1]) },
  { what: 'The stone is gray, and sometimes the mouldings are white.', basis: 'inferred', src: book('TPoD', 30), why: 'The merchant’s house where the Prophet stays has both.' },
  { what: 'Some of them are brick.', basis: 'inferred', src: book('ToM', 12, ['TFoH', 9]), why: 'Almizar and Mardecin, towns of the same country, build in both.' },
  { what: 'The shops, the dormers and the doors.', basis: 'guess', why: 'The books tell of Abila’s paved streets, stone markets and watchtowers, and not of its house fronts.' },
];
export const AMADOR: Say[] = [
  { what: 'Rich merchants copy the lords, with a large wooden house on a base of stone, all elaborate balconies and red tiles.', basis: 'book', src: book('TFoH', 18) },
  { what: 'Lords must build in wood by the king’s law, so that no house can be held against the king.', basis: 'book', src: book('TFoH', 13) },
  { what: 'Smaller houses in the same manner fill the better streets of Amador.', basis: 'guess', why: 'The books describe one merchant’s house there, and no ordinary street.' },
  { what: 'Pigeon cotes perch on the roofs.', basis: 'book', src: book('TPoD', 8) },
  { what: 'How the wood is carved.', basis: 'guess', why: 'The books say that it is, and never what it shows.' },
];

export const houses: House[] = [
  { id: 'sienda-house', name: 'Village house', weight: 6, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [24, 40], deep: [18, 25], storeys: [1, 1], says: PLAIN, build: cottage },
  { id: 'slated-cottage', name: 'Village house under slate', weight: 3, quarter: ['village'], bodies: ['stone'], roofs: [SLATE], w: [24, 38], deep: [18, 25], storeys: [1, 2], pitch: [0.6, 0.7], says: PLAIN, build: cottage },
  { id: 'tall-cottage', name: 'Village house with an upper floor', weight: 2, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [26, 40], deep: [20, 26], storeys: [2, 2], says: PLAIN, build: cottage },
  { id: 'mardecin-house', name: 'House in Mardecin', weight: 5, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [SLATE], w: [24, 38], deep: [21, 29], storeys: [1, 2], pitch: [0.58, 0.68], says: MARDECIN, build: (b, p) => { townhouse(b, p); } },
  { id: 'mardecin-thatched', name: 'Thatched house in Mardecin', weight: 5, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [THATCH], w: [24, 38], deep: [20, 28], storeys: [1, 2], says: MARDECIN, build: (b, p) => { townhouse(b, p); } },
  { id: 'abila-house', name: 'House in Abila', weight: 5, quarter: ['city'], bodies: ['stone', 'stone', BRICK], roofs: [SLATE], w: [26, 40], deep: [28, 36], storeys: [3, 4], pitch: [0.5, 0.6], says: ABILA, build: (b, p) => { abila(b, p); } },
  { id: 'abila-low-house', name: 'Lower house in Abila', weight: 2, quarter: ['city'], bodies: ['stone', BRICK], roofs: [SLATE], w: [26, 38], deep: [26, 32], storeys: [2, 2], pitch: [0.54, 0.62], says: ABILA, build: (b, p) => { abila(b, p); } },
  { id: 'amador-house', name: 'Carved house in Amador', weight: 3, quarter: ['inner'], bodies: ['wood'], roofs: [TILE], w: [34, 52], deep: [28, 36], storeys: [2, 3], pitch: [0.5, 0.6], says: AMADOR, build: (b, p) => carved(b, p) },
];
