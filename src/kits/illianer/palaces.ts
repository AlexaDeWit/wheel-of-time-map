// The King's Palace and the Great Hall of the Council, which face each other across the Square of Tammaz. The Council
// was told to build nothing larger than the king's, so its hall is the same building, two feet less in every measure.
import type { Building, Raise, Say } from '../format';
import { SIDES, along, corners, hip, line, spread, type Walls } from './build';
import { DARK, GREEN_CLOTH, PAVING, PURPLE, RED_STONE, MARBLE as WHITE, tone } from './stuffs';

const BASE = 8, PACE = 3, SPAN = 2 * PACE;
/** A tower that stands on the ground, `high` to its eaves. */
function tower(b: Raise, x: number, z: number, high: number, wide: number, crest: 'cone' | 'wall') {
  const top = crest === 'wall' ? high - 4.2 : high, size = [wide, top, wide] as const;
  b.put('shaft', WHITE, x, 0, z, { size, seen: 0 });
  b.put('tower-ring', WHITE, x, top * 0.66 - 3, z, { size: [wide * 1.08, 6.7, wide * 1.08], seen: 0 });
  if (crest === 'cone') b.put('tower-cone', PURPLE, x, top, z, { size: [wide * 1.14, wide * 2.1, wide * 1.14], seen: 0, shade: tone(PURPLE) });
  else b.put('tower-wall', RED_STONE, x, top, z, { size: [wide * 1.0, 4.4, wide * 1.0], seen: 0, shade: tone(RED_STONE) });
}
/** A range of the palace: smooth white walls, mouldings, and tall windows on each floor. */
function range(b: Raise, w: number, deep: number, h: number, floors: number, rise: number, open: (k: (typeof SIDES)[number], floor: number) => boolean): Walls {
  const box = { w, deep, h }, s = b.put('block', WHITE, 0, 0, 0, { size: [w, h, deep], seen: 0 }).walls(w, deep), floor = h / floors;
  hip(b, { w, deep, rise, up: h }, PURPLE);
  for (const k of SIDES) {
    const wide = along(k, box); line(s[k], 'cornice', WHITE, wide, h - 2.4);
    for (let f = 1; f < floors; f++) line(s[k], 'course', WHITE, wide, f * floor - 0.5);
    for (let f = 0; f < floors; f++) if (open(k, f)) for (const x of spread(Math.max(2, Math.round(wide / 22)), wide)) s[k].put('surround', WHITE, x, f * floor + 2.4, 0.03, { size: [7, Math.min(12.4, floor - 5), undefined], shade: 1.04 });
  }
  corners(s, box, WHITE, ['front', 'back'], 0.02);
  return s;
}
/** `less` is how many feet are missing from every measure. `edge` draws the near end of the square as well. */
export function palace(whole: Raise, less: number, edge = true) {
  const b = whole.from(0, 0, 31), L = (v: number) => v - less, site = b.from(0, 0, -62), up = site.from(0, BASE, 0);
  site.put('terrace', WHITE, 0, 0, -38, { size: [L(384), BASE, L(206)], seen: 0, shade: 0.95 });
  // The middle: three floors, two of them behind columns, with a balcony high over the square.
  const W = L(122), D = L(88), H = L(60), F = H / 3, hall = up.from(0, 0, 0), front = range(hall, W, D, H, 3, L(30), (k, f) => k !== 'front' || f === 2).front, bays = 9, one = W / bays;
  for (const f of [0, 1]) for (const x of spread(bays, W)) front.put('colonnade', WHITE, x, f * F, 0, { size: [one, F, undefined], seen: 0 });
  for (const x of spread(bays, W)) front.put('balustrade', WHITE, x, F + 0.3, 9.6, { size: [one, 3.4, undefined], seen: 0 }).put('balustrade', WHITE, x, 2 * F, 9.8, { size: [one, undefined, undefined], seen: 0 });
  front.put('flight', WHITE, 0, -BASE, 13, { size: [L(64), BASE, 21], seen: 0 }).put('doorway', WHITE, 0, 0, 0.6, { size: [9.2, 13.2, undefined], seen: 0 }).put('door', DARK, 0, 0, 0.75, { size: [6.1, 11.2, undefined], seen: 0, shade: 1.5 });
  const wing = L(112), deep = L(62), high = L(42);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + wing / 2 - 1), part = up.from(x, 0, -6), walls = range(part, wing, deep, high, 2, L(20), (k, f) => k !== 'front' || f === 1), n = 7;
    for (const u of spread(n, wing)) walls.front.put('colonnade', WHITE, u, 0, 0, { size: [wing / n, high / 2, undefined], seen: 0 }).put('balustrade', WHITE, u, high / 2, 9.8, { size: [wing / n, undefined, undefined], seen: 0 });
    for (const u of [-0.25, 0.25]) walls.back.put('balcony', WHITE, u * wing, high / 2 - 0.4, 0, { size: [14, undefined, undefined] });
    // A range runs back from each end, round a court.
    const end = up.from(s * (W / 2 + wing - 30), 0, -84, s * (Math.PI / 2)), side = range(end, L(104), L(56), high, 2, L(20), (k) => k !== (s > 0 ? 'left' : 'right')); // its front looks over the court
    for (const u of [-28, 0, 28]) side.back.put('balcony', WHITE, u, high / 2 - 0.4, 0, { size: [14, undefined, undefined] });
    tower(site, s * (W / 2 + 1), 30, L(118), L(16), 'cone');
    tower(site, s * (W / 2 + wing + 4), 24, L(92), L(15), 'cone');
    tower(site, s * (W / 2 + 4), -46, L(104), L(15), 'cone');
    // High balconies, up where the breeze is.
    for (const u of [1, 2]) front.put('balcony', WHITE, s * u * one * 2, 2 * F + F * 0.16 - 1.4, 0, { size: [11, undefined, undefined] });
    // Nine golden bees on green.
    const flag = site.from(s * (L(64) / 2 + 10), BASE, D / 2 + 22); flag.put('pole', WHITE, -6.9, 0, 0, { size: [0.9, 33, 0.9], seen: 3 }).put('flag', GREEN_CLOTH, 0, 9, 0, { seen: 0, shade: 1.25 }).put('flag-bees', 'metal', 0, 9, 0, { seen: 3, shade: 1.3 });
  }
  tower(site, 0, -56, L(50 * PACE), L(19), 'wall'); // fifty paces, the highest point in the city
  if (!edge) return;
  // The edge of the square, with the first of the great columns.
  b.put('strip', PAVING, 0, 0, 80, { size: [396, 0.1, 150], seen: 0, shade: 1.05 });
  for (const x of spread(6, 384)) b.put('great-column', WHITE, x, 0, 128, { size: [undefined, 15 * SPAN, undefined], seen: 0, shade: 1.02 }).put('wreath', WHITE, x, 15 * SPAN, 128, { shade: 1.05, seen: 5 });
}
const SAYS: Say[] = [
  { what: 'A huge white palace stands at either end of the Square of Tammaz, all columned walks, airy balconies and slender towers under purple roofs.', basis: 'book', src: [{ book: 'TDR', ch: 42 }, { book: 'ACoS', ch: 41 }] },
  { what: 'The square is ringed by white marble columns at least fifteen spans tall and two thick. They carry nothing but a wreath of olive branches, carved in stone.', basis: 'book', src: [{ book: 'TDR', ch: 42 }, { book: 'ACoS', ch: 41 }] },
  { what: 'Nine golden bees on green are the banner of Illian.', basis: 'book', src: [{ book: 'ACoS', ch: 'glossary' }] },
  { what: 'The plan, the number of towers, the steps and the court behind are ours, and so is every size but that of the highest tower.', basis: 'guess', why: 'The books give no plan. Six of the columns are drawn here; the square has many more.' },
];
const SIZE: Say = { what: 'The first king let the Council of Nine have any palace, as long as it was no larger than his. They copied his, two feet smaller in every measure.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] };
const ground = [404, 348] as const;
export const palaces: Building[] = [
  { id: 'illian-kings-palace', name: 'The King’s Palace of Illian', place: 'illian-city', ground, sign: null, says: [...SAYS, { what: 'One tower rises fifty paces, higher than anything else in the city. Its top is not five paces across, inside a wall of red stone nearly chest high.', basis: 'book', src: [{ book: 'ACoS', ch: 41 }] }, SIZE], build: (b) => palace(b, 0) },
  { id: 'illian-council-hall', name: 'The Great Hall of the Council', place: 'illian-city', ground, sign: null, says: [...SAYS, SIZE, { what: 'Ogier masons from Stedding Shangtai built it, and come back when it needs repair.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] }], build: (b) => palace(b, 2) },
];
