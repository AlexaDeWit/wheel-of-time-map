// The ordinary houses of Tar Valon: the harbor quarter, the grander streets, the brick towns at the bridges, the hamlets.
import type { House, Plot, Raise, Say } from '../format';
import { dormer, tall } from '../andor/shell';
import { BOOK, GUESS, climbing, clad, corners, cupola, entrance, figure, frieze, hipped, line, lowShell, rubbled, shellWindow, type Side, type Walls } from './build';
import { BLUE, BRICK, BROWN, DARK, GRAY, GRAYED, SLATE, THATCH, TILE, WHITE, sheen } from './mats';

/** How a house of some trade differs from the plain run of them. */
interface Ways { /** Its street floor has a door, and room for other things beside it. */ bare?: boolean; /** A room over the roof with a window on every side. */ loft?: boolean }
const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
const spot = (p: Plot, n: number, i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.95;
const stack = (b: Raise, p: Plot, at: number, big = false) => { b.put(big ? 'chimney-stack' : 'chimney-brick', BRICK, at * p.w, p.h + p.rise * 0.62, 0, { size: [undefined, Math.max(8.5, p.rise * 0.38 + 6), undefined], turn: big ? Math.PI / 2 : 0 }); };

/** Near Southharbor: work meant to rival the Ogier, on a shop or a seaman's lodging. */
export function harbor(b: Raise, p: Plot, { bare = false, loft = false }: Ways = {}) {
  const walls = lowShell(b, { ...p, as: 'roof' }), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9.5)), free = open(p), brick = p.body === BRICK;
  if (brick) clad(walls, p, 'brick', BRICK, free);
  if (p.place === 'alone') corners(walls, p, WHITE, ['front']);
  line(walls, p, 'cornice', WHITE, p.h - 1.9, ['front']);
  const carved = b.pick(['frieze', 'frieze', 'waves'] as const), shop = b.rng() < 0.55 && !bare && !loft, door = b.rng() < 0.5 ? 0 : n - 1, side = door ? 1 : -1, niche = p.storeys > 2 && n > 2 && b.rng() < 0.55 ? Math.floor(n / 2) : -1;
  frieze(walls, p, carved, floor - 0.9, ['front'], 2);
  const room = Math.min(8.6, floor - 1.1);
  if (shop) {
    const wide = Math.min(16, p.w - 9);
    front.put('shopfront', 'wood', -side * (p.w / 2 - wide / 2 - 1.5), 0, 0.2, { size: [wide, room, undefined], shade: b.between(0.9, 1.25) }).put('door', 'wood', side * (p.w / 2 - 3.8), 0.3, 0.25, { size: [4.2, Math.min(7.6, room), undefined] });
  } else { entrance(front, spot(p, n, door), WHITE, room); if (!bare) for (let i = 0; i < n; i++) if (i !== door) tall(front, spot(p, n, i), 1.6, WHITE, room - 1.7, 5); }
  for (let k = 1; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    if (i === niche && k > 1 && k < 3) { figure(front, spot(p, n, i), k * floor - 0.9, 0.83); continue; }
    const top = k === p.storeys - 1; // the cornice takes the head of the last storey
    if (top || (i + k) % 2) tall(front, spot(p, n, i), k * floor + 1.5, WHITE, Math.min(7.2, floor - (top ? 3.8 : 2.2)), 4.7);
    else shellWindow(front, spot(p, n, i), k * floor + 1.4, 5.5, 4.7);
  }
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < 2; i++) if (k || i) back.put('window-tall', 'wood', (i - 0.5) * p.w * 0.5, k * floor + 2.6, 0.22, { size: [undefined, Math.min(5.8, floor - 3.6), undefined] });
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.2, { size: [4, 7.2, undefined] });
  if (b.rng() < 0.3) climbing(front, side * (p.w / 2 - 1.5), p.h - 2);
  if (loft) b.put('loft', p.body, -side * p.w * 0.12, p.h + p.rise * 0.55, 0, { seen: 6 }).put('loft-roof', p.roof, -side * p.w * 0.12, p.h + p.rise * 0.55 + 10.9, 0, { seen: 6, shade: sheen(p.roof) });
  else if (p.place === 'alone' ? b.rng() < 0.6 : p.place === 'middle' && b.rng() < 0.5) cupola(b, 0, p.h + p.rise, { k: 0.85, dome: b.pick([WHITE, p.roof]), shade: 1.1 });
  stack(b, p, p.place === 'left' ? -0.38 : 0.38, p.w > 30);
  // Room on the street floor beside the door: its middle, and how wide.
  const wide = p.w / 2 + Math.abs(spot(p, n, door)) - 4.5;
  return { walls, floor, side, beside: -side * (p.w / 2 - 0.5 - wide / 2), wide };
}

/** The homes of bankers and merchants, and the better lodging houses, on a broad avenue. */
function grand(b: Raise, p: Plot) {
  const walls = b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).walls(p.w, p.deep), { front } = walls, floor = p.h / p.storeys, n = Math.max(3, 2 * Math.floor(p.w / 20) + 1), mid = (n - 1) / 2;
  hipped(b, { ...p, up: p.h, as: 'roof' }, p.roof); corners(walls, p, WHITE, ['front']);
  line(walls, p, 'cornice', WHITE, p.h - 1.9, ['front', 'left', 'right']); frieze(walls, p, 'waves', floor - 0.8, ['front'], 2);
  front.put('shell-crest', WHITE, 0, p.h, 0.3, { size: [13, 8, 1.4], seen: 7, shade: 1.06 });
  entrance(front, 0, WHITE, Math.min(8.9, floor - 0.9));
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) if (k || i !== mid) {
    const x = spot(p, n, i), y = k * floor + 1.5, top = k === p.storeys - 1;
    if (k === 1 && Math.abs(i - mid) === 1 && p.storeys > 2) { figure(front, x, floor + 1.2, 0.8); continue; }
    if (k && !top) shellWindow(front, x, y, 5.6, 5); else tall(front, x, y, WHITE, Math.min(7.4, floor - (top ? 3.8 : 2.6)), 5);
  }
  for (const k of ['left', 'right', 'back'] as const) for (let f = 0; f < p.storeys; f++) for (const x of [-0.24, 0.24]) walls[k].put('window-tall', 'wood', x * (k === 'back' ? p.w : p.deep), f * floor + 2.3, 0.22, { size: [undefined, Math.min(5.8, floor - 3.8), undefined] });
  front.put('balcony', DARK, 0, floor + 1, 0.15, { size: [9, 3.6, 3.2] });
  cupola(b, 0, p.h + p.rise, { k: 1, shade: 1.1 });
  for (const s of [-1, 1]) b.put('chimney-stack', BRICK, s * p.w * 0.29, p.h + p.rise * 0.42, 0, { size: [undefined, p.rise * 0.58 + 6, undefined], turn: Math.PI / 2 });
}

/** The towns at the bridges: plain brick, kept in good order, with a little of the city's stone about the door. */
export function bridgeTown(b: Raise, p: Plot, small: boolean, bare = false) {
  const walls = b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).walls(p.w, p.deep), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9.8)), free = open(p), cover = p.roof === SLATE ? 'slates' : 'tiles';
  b.roof(cover, p.roof, { ...p, up: p.h, as: 'roof', shade: sheen(p.roof) }).gables(p.body, { ...p, up: p.h, as: 'roof' });
  clad(walls, p, 'brick', p.body, free); line(walls, p, 'footing', 'stone', 0, free, 1.5);
  if (p.storeys > 1) line(walls, p, 'band', WHITE, floor - 0.4, ['front']);
  const shop = b.rng() < 0.32 || bare, door = shop ? (b.rng() < 0.5 ? 0 : n - 1) : Math.floor(b.rng() * n), side = door * 2 < n ? -1 : 1, high = Math.min(5.2, floor - 4), wide = Math.min(13, p.w - 9);
  if (shop && !bare) front.put('shopfront', 'wood', -side * (p.w / 2 - wide / 2 - 1.4), 0, 0.3, { size: [wide, Math.min(8.6, floor - 0.7), undefined], shade: b.between(0.9, 1.25) });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i);
    if (!k && i === door) front.put('door', 'wood', shop ? side * (p.w / 2 - 3.6) : x, 0.7, 0.25, { size: [4.3, 7.2, undefined], shade: b.between(0.95, 1.3) }).put('steps', 'stone', shop ? side * (p.w / 2 - 3.6) : x, -0.4, 0.3, { size: [4.8, 1.1, undefined] });
    else if (k || !shop) front.put('window', 'wood', x, k * floor + 2.8, 0.22, { size: [5.6, high, undefined], shade: b.between(0.95, 1.1) });
    if (i < 2) back.put(k || i ? 'window' : 'door', 'wood', (i - 0.5) * p.w * 0.5, k || i ? k * floor + 2.8 : 0.5, 0.22, k || i ? { size: [5.2, high, undefined] } : { size: [4.2, 7.2, undefined] });
  }
  for (const k of free.slice(2)) { walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.22, 0.05); if (p.storeys > 1) walls[k].put('window', 'wood', 0, floor + 2.8, 0.22, { size: [5.2, high, undefined] }); }
  if (!small && b.rng() < 0.55) for (const x of p.w > 30 ? [-0.24, 0.24] : [0]) dormer(b, x * p.w, 0.26, { ...p, up: p.h }, p.roof, sheen(p.roof), 1, 0.85);
  if (!bare && b.rng() < 0.4) front.put('bench', 'wood', spot(p, n, door ? 0 : n - 1), 0, 1.5, { size: [4.8, undefined, undefined] });
  stack(b, p, b.rng() < 0.5 ? -0.36 : 0.36); if (p.w > 34) stack(b, p, 0.05);
  return { walls, floor, side, beside: -side * 3.6, wide: p.w - 8.5 };
}

/** Long and low, of stone, in a hamlet or on a farm. */
export function hamlet(b: Raise, p: Plot) {
  const gray = p.body === GRAY, tone = gray ? GRAYED : 1, walls = b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade: tone }).walls(p.w, p.deep), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 11)), free = open(p), door = n > 2 ? 1 : 0;
  b.roof(p.roof === THATCH ? 'thatch' : 'slates', p.roof, { ...p, up: p.h, as: 'roof', shade: sheen(p.roof) }).gables(p.body, { ...p, up: p.h, as: 'roof', shade: tone });
  rubbled(walls, p, p.body, free, tone);
  for (const [wall, d] of [[front, door], [back, n - 1 - door]] as [Walls['front'], number][]) for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    if (!k && i === d) wall.put('door', 'wood', spot(p, n, i), 0.7, 0.35, { size: [4.3, Math.min(7.2, floor - 1), undefined], shade: b.between(0.95, 1.25) }).put('steps', 'stone', spot(p, n, i), -0.4, 0.35, { size: [5, 1.1, undefined] });
    else wall.put('window', 'wood', spot(p, n, i), k * floor + Math.min(3, floor * 0.3), 0.32, { size: [5.5, Math.min(4.6, floor * 0.46), undefined], shade: b.between(0.95, 1.1) });
  }
  for (const k of free.slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.18, 0.1);
  if (b.rng() < 0.5) back.put('firewood', 'wood', (spot(p, n, 0) + spot(p, n, 1)) / 2, 0, 0.5, { size: [5, 3.6, undefined] });
  if (b.rng() < 0.4) front.put('barrel', 'wood', p.w / 2 - 2, 0, 1.9);
  for (const s of p.w > 36 ? [-0.42, 0.42] : [0.42]) stack(b, p, s);
}

export const HARBOR: Say[] = [BOOK.harbor, BOOK.leaves, BOOK.roofs, GUESS.white, GUESS.shells, { what: 'Houses go from two storeys to four.', basis: 'inferred', src: [{ book: 'TDR', ch: 30 }], why: 'Mat climbs from a one-storey roof, a storey at a time, to one some forty feet over the street.' }];
const AVENUE: Say[] = [
  { what: 'Merchants and bankers live in houses like palaces, with domes, spires and columns. The lodging houses and homes among them are hardly less carved.', basis: 'book', src: [{ book: 'NS', ch: 4 }] },
  GUESS.shells, { what: 'The great shell over the front, the balcony and the turret.', basis: 'guess', why: 'These stand for the plainer of the grand houses. The ones shaped like waves and cliffs are single works.' },
];
const ALINDAER: Say[] = [
  { what: 'In a village that is nearly a town, with its own inns, shops and markets, the houses are brick under blue tile. They have two storeys, and some even three.', basis: 'book', src: [{ book: 'NS', ch: 4 }] },
  { what: 'War has burned the place again and again, so that no house is very old.', basis: 'inferred', src: [{ book: 'NS', ch: 4 }], why: 'At least six burnings are counted up to the siege by Hawkwing. That was still long ago.' },
  { what: 'The brick is red, with shutters, dormers and a course of white stone.', basis: 'guess', why: 'The book gives no colour for the brick. The stone comes over the bridge from a white city.' },
];
const DAREIN: Say[] = [
  { what: 'Small houses and shops of red and of brown brick line streets paved with stone.', basis: 'book', src: [{ book: 'TDR', ch: 11 }] },
  { what: 'Rebuilt after the Aiel War, when it was last burned, not quite twenty years before the story.', basis: 'book', src: [{ book: 'TDR', ch: 11 }] },
  { what: 'They have one or two storeys, under red tile or slate.', basis: 'guess', why: 'The book says only that the houses are small. Blue tile is told of Alindaer alone.' },
];
export const COUNTRY: Say[] = [
  { what: 'Among the farms lie hamlets, each of some ten or twelve houses, in stone under thatch or slate.', basis: 'book', src: [{ book: 'CoT', ch: 16 }] },
  { what: 'The houses have another shape than those of the Two Rivers, and their roofs another slant.', basis: 'book', src: [{ book: 'CoT', ch: 16 }] },
  { what: 'So they are long, and their roofs are less steep.', basis: 'guess', why: 'The book does not say in what way they differ. Roofs in the Two Rivers are drawn steep here.' },
];
const DORLAN: Say[] = [
  { what: 'Dorlan is fifteen houses of gray stone under slate, each with a cowbarn a little way behind it.', basis: 'book', src: [{ book: 'CoT', ch: 'prologue' }] },
  { what: 'It has two storeys, with shutters.', basis: 'inferred', src: [{ book: 'CoT', ch: 'prologue' }], why: 'The mayor’s house has both. It is the largest, and not every other need match it.' },
];

export const houses: House[] = [
  { id: 'harbor-house', name: 'House near Southharbor', weight: 7, quarter: ['city'], bodies: [WHITE, WHITE, BRICK], roofs: [TILE, TILE, SLATE], w: [26, 42], deep: [28, 36], storeys: [2, 4], pitch: [0.32, 0.4], says: HARBOR, build: (b, p) => { harbor(b, p); } },
  { id: 'avenue-house', name: 'House on an avenue', weight: 3, quarter: ['inner'], shape: 'hip', bodies: [WHITE], roofs: [TILE, SLATE, BLUE], w: [48, 60], deep: [34, 42], storeys: [3, 4], pitch: [0.4, 0.48], says: AVENUE, build: grand },
  { id: 'avenue-row', name: 'House in a row, off an avenue', weight: 3, quarter: ['inner'], bodies: [WHITE], roofs: [TILE, SLATE], w: [28, 42], deep: [30, 36], storeys: [3, 4], pitch: [0.34, 0.4], says: [BOOK.inns, GUESS.shells], build: (b, p) => { harbor(b, p); } },
  { id: 'alindaer-house', name: 'House in Alindaer', weight: 5, quarter: ['outer'], bodies: [BRICK], roofs: [BLUE], w: [26, 42], deep: [26, 34], storeys: [2, 3], pitch: [0.5, 0.6], says: ALINDAER, build: (b, p) => { bridgeTown(b, p, false); } },
  { id: 'darein-house', name: 'House in Darein', weight: 4, quarter: ['outer'], bodies: [BRICK, BROWN], roofs: [TILE, SLATE], w: [22, 32], deep: [24, 28], storeys: [1, 2], pitch: [0.52, 0.62], says: DAREIN, build: (b, p) => { bridgeTown(b, p, true); } },
  { id: 'hamlet-house', name: 'House in a hamlet near Tar Valon', weight: 5, quarter: ['village'], bodies: ['stone'], roofs: [SLATE, SLATE, THATCH], w: [34, 54], deep: [22, 28], storeys: [1, 2], pitch: [0.62, 0.72], says: COUNTRY, build: hamlet },
  { id: 'dorlan-cottage', name: 'House in Dorlan', weight: 2, quarter: ['village'], bodies: [GRAY], roofs: [SLATE], w: [32, 44], deep: [22, 26], storeys: [2, 2], pitch: [0.6, 0.7], says: DORLAN, build: hamlet },
];
