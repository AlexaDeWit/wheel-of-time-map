// The ordinary houses of Arafel. The novels show none, so all of this is a guess, and every house says so.
import type { House, Plot, Raise, Say } from '../format';
import { bed, along, BRICKS, chimes, cote, doorBell, ends, lamps, LIT, over, PAINTS, RINGING, roofTone, roses, ROSES, SIZES, spot, stacks, strongDoor, tone, UNTOLD, windows, type Side, type Walls } from './build';
import { BLUE, FIELD, SLATE, STONE, WHITE, YELLOW } from './stuffs';

interface Ways { /** What the floors over the ground floor are faced with. */ upper?: 'brick' | 'frame' | 'boards'; shop?: boolean; barn?: boolean; grand?: boolean; garden?: boolean; /** Leaves the ground before it to a trade. */ bare?: boolean }
/** The walls of the plot and the roof over it, which must be exactly the far house, and a skin over each floor. */
function shell(b: Raise, p: Plot, upper: Ways['upper']): Walls {
  const walls = b.walls(p.w, p.deep), shade = tone(p.body), up = roofTone(p.roof), floor = p.h / p.storeys, open: Side[] = ['front', 'back', ...ends(p)];
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade }).roof(p.roof === SLATE ? 'slates' : 'shingles', p.roof, { ...p, up: p.h, as: 'roof', shade: up }).gables(p.body, { ...p, up: p.h, as: 'roof', shade });
  for (const k of open) {
    const long = along(k, p), low = floor;
    walls[k].bays(p.body === STONE ? 'fieldstone' : 'stone-floor', STONE, long, 0, { size: [undefined, low], seen: 0, shade: FIELD });
    for (let y = low, i = 1; i < p.storeys; i++) {
      const high = floor;
      if (p.body === YELLOW || upper === 'brick') walls[k].bays('brick', YELLOW, long, y, { size: [undefined, high], seen: 0, shade: 0.92 }); else if (p.body === STONE && upper !== 'boards') walls[k].bays('fieldstone', STONE, long, y, { size: [undefined, high], seen: 0, shade: FIELD });
      if (upper === 'frame' && high > 6) walls[k].bays('frame', 'wood', long, y, { size: [undefined, high], z: 0.2, shade: 0.8, seen: 1.5 });
      y += high;
    }
  }
  return walls;
}
export function home(b: Raise, p: Plot, { upper, shop = false, barn = false, grand = false, garden = false, bare = false }: Ways = {}) {
  const walls = shell(b, p, upper), floor = p.h / p.storeys, side = b.rng() < 0.5 ? 1 : -1, paint = b.pick(PAINTS), eave = over(p.deep);
  // With a barn under the same roof, the people have only one end of it.
  const part = barn ? p.w * 0.52 : p.w, hx = barn ? side * (p.w - part) / 2 : 0, n = Math.max(2, Math.round(part / 11)), i0 = shop ? (side > 0 ? n - 1 : 0) : Math.floor(b.rng() * n), door = hx + spot(part, n, i0), high = Math.min(7.8, floor - 1.3);
  const at = (i: number) => hx + spot(part, n, i), wide = Math.min(5.6, (part / n) * 0.72), tall = Math.min(4.6, floor * 0.46);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    if (k || (i !== i0 && !shop)) walls.front.put('window-shuttered', paint, at(i), k * floor + floor * 0.34, 0.45, { size: [wide, tall, undefined] });
    if (k || i !== i0) walls.back.put('window-shuttered', 'wood', -at(i), k * floor + floor * 0.34, 0.45, { size: [wide, tall, undefined] });
  }
  for (const k of ends(p)) { if (p.storeys > 1) windows(walls, p, k, 2, paint, (f) => !f); walls[k].put('window-shuttered', 'wood', 0, p.h + p.rise * 0.2, 0.1, { size: [4.6, 3.8, undefined] }); }
  strongDoor(walls.front, door, { wide: 4.7, high, stone: STONE, bright: FIELD * 1.2 }); walls.back.put('door-strapped', 'wood', -door, 0.3, 0.45, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  const out = i0 === 0 ? 1 : -1; lamps(walls.front, [door + out * 3.9], Math.min(7, floor - 2)); doorBell(walls.front, door - out * 3.5, Math.min(5.4, floor - 3.6));
  // Bells under the eaves, where the wind finds them.
  for (let i = 0; i < n; i++) if (i !== i0 || p.storeys > 1) if (b.rng() < (grand ? 0.9 : 0.45)) chimes(walls.front, at(i), p.h - 0.9, Math.max(0.5, eave - 1.2), Math.min(8, part / n - 1.4));
  if (shop) {
    const long = Math.min(15, p.w - 11.5), sx = -side * (p.w / 2 - long / 2 - 1.6);
    walls.front.put('shopfront', paint, sx, 0, 0.5, { size: [long, Math.min(8.9, floor - 0.6), undefined], shade: 1.05 }).put('barrel', 'wood', sx - side * (long / 2 - 1), 0, 4); chimes(walls.front, sx, floor + 0.4, 2, 7);
  }
  if (barn) {
    const sx = -side * part / 2;
    for (const s of [-1, 1]) walls.front.put('barn-door', 'wood', sx + s * p.w * 0.12, 0.1, 0.45, { size: [7.8, Math.min(8.4, floor - 0.8), undefined] });
    for (const s of [-1, 0, 1]) walls.back.put('window-small', 'wood', -sx + s * p.w * 0.14, 5, 0.45);
    walls.front.put('trough', STONE, sx, 0, 7, { shade: FIELD });
  }
  if (grand) { for (const k of ['front', 'back'] as const) walls[k].bays('band', STONE, p.w, floor - 0.3, { z: 0.1, shade: FIELD * 1.2 }); }
  // Roses by the door, and a bed along the wall.
  const free = (i0 + 1) % n, beside = at(free);
  if (!shop && !bare && b.rng() < 0.6) roses(b, walls.front, (door + beside) / 2 + Math.sign(beside - door) * 0.3, 5.2, Math.min(p.h - 2.4, 14));
  if (garden || b.rng() < 0.35) if (!shop && !bare) bed(b, beside, p.deep / 2 + 3.4, Math.min(10, part / n - 1), 3, [b.rng() < 0.5 ? BLUE : YELLOW, WHITE]);
  if (!shop && b.rng() < 0.4) walls.back.put('firewood', 'wood', -beside, 0, 0.7, { size: [6, 3.4, undefined] });
  // The roof: chimneys, and over the finest houses a bell of their own.
  stacks(b, p, p.w > 46 ? [(hx + part * 0.28) / p.w, (hx - part * 0.3) / p.w] : [hx / p.w + side * 0.3]);
  if (grand && p.place !== 'middle') cote(b, -side * p.w * 0.22, p.h + p.rise, STONE, FIELD * 1.15);
  return { walls, door, beside };
}
export const STEEP: Say = { what: 'Snow slides off the steep roof with its wide eaves, whether of shingles or of slate.', basis: 'guess', why: 'As in Shienar and Kandor. No roof in Arafel is described.' };
const FRAMED: Say = { what: 'The house is timber above stone.', basis: 'guess', why: 'Timber is among what the country sells most of, by the Companion. Where wood is cheap, people build with it.' };
export const pitch = [0.92, 1] as const, slated = { deep: [22, 24.5], pitch } as const, shingled = { deep: [23, 28], pitch } as const;
export const houses: readonly House[] = [
  { id: 'village-house', name: 'A house in a village', weight: 5, quarter: ['village'], ...shingled, bodies: [STONE], roofs: ['wood'], w: [26, 40], storeys: [1, 2], says: [UNTOLD, STEEP, LIT, RINGING, ROSES, SIZES], build: (b, p) => home(b, p, { garden: true }) },
  { id: 'framed-house', name: 'A framed house', weight: 3, quarter: ['village', 'outer'], ...shingled, bodies: [YELLOW], roofs: ['wood'], w: [26, 40], storeys: [2, 2], says: [UNTOLD, BRICKS, FRAMED, STEEP, LIT, RINGING, SIZES], build: (b, p) => home(b, p, { upper: 'frame', garden: true }) },
  { id: 'long-house', name: 'A farmer’s long house', weight: 2, quarter: ['village'], ...shingled, bodies: [STONE], roofs: ['wood'], w: [54, 66], storeys: [1, 1], says: [UNTOLD, { what: 'The barn is under the same roof as the house, each with its own door.', basis: 'guess', why: 'It spares a farmer a walk through the snow. Tifan’s Well has a barn that stands apart, and we built that one so.' }, STEEP, LIT, SIZES], build: (b, p) => home(b, p, { barn: true }) },
  { id: 'town-house', name: 'A brick house', weight: 5, quarter: ['outer', 'city'], ...slated, bodies: [YELLOW], roofs: [SLATE], w: [24, 36], storeys: [2, 3], says: [UNTOLD, BRICKS, STEEP, LIT, RINGING, ROSES, SIZES], build: (b, p) => home(b, p) },
  { id: 'shop', name: 'A shop', weight: 2.4, quarter: ['outer', 'city'], ...slated, bodies: [YELLOW], roofs: [SLATE], w: [28, 38], storeys: [2, 3], says: [UNTOLD, BRICKS, STEEP, LIT, RINGING, { what: 'A wide shop window that closes with shutters.', basis: 'guess', why: 'No shop in Arafel is shown.' }, SIZES], build: (b, p) => home(b, p, { shop: true }) },
  { id: 'bell-house', name: 'A house with its own bell', weight: 3, quarter: ['city', 'inner'], ...slated, bodies: [YELLOW], roofs: [SLATE], w: [36, 46], storeys: [3, 3], says: [UNTOLD, BRICKS, STEEP, LIT, { what: 'A bell in an arch on the ridge, and more under the eaves.', basis: 'guess', why: 'Ten thousand bells have to hang somewhere. The book gives the name of the city and not a word on how it came by it.' }, ROSES, SIZES], build: (b, p) => home(b, p, { grand: true }) },
];
