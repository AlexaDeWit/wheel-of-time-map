// More houses for the cities across the ocean. Nobody in the books describes one, so all of this is ours: the same white walls, lacquer and
// plates as the rest of the kit, put to more uses.
import type { House, Plot, Raise, Say } from '../../format';
import { BOOK, FILL, lay } from '../build';
import { fits, house, narrow, SAYS } from '../houses';
import { BLACK, GREEN, GREEN_ROOF, OAK, RED, RED_ROOF, ROSE, TEAL_ROOF } from '../stuffs';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });

/** Chests and bowls stand out to dry, each in one coat of its color. */
function lacquer(b: Raise, p: Plot) {
  const { sides: { front }, beside, room, floor } = house(b, p, { row: true, work: true }), n = Math.max(2, Math.floor(room / 6));
  lay(front, 'lattice', OAK, beside, 1.6, 0.1, { size: [Math.min(11, room - 2), Math.min(7.5, floor - 3), undefined], shade: 0.8 });
  for (let i = 0; i < n; i++) lay(front, 'box', [RED, BLACK, GREEN][i % 3], beside + ((i + 0.5) / n - 0.5) * room * 0.9, 0.2, 5.6 + (i % 2) * 2.2, { size: [3.2, 2.1, 2], shade: b.between(0.9, 1.15), seen: 2 });
  lay(front, 'box', OAK, beside, 0, 6.7, { size: [room * 0.94, 0.25, 5], shade: 1.2, seen: 3 });
}
/** Goods for the boats: doors as broad as the front, and jars by the wall. */
function store(b: Raise, p: Plot) {
  const { sides: { front }, beside, room, floor, side } = house(b, p, { row: true, work: true });
  lay(front, 'shop', OAK, beside, 0.3, 0.25, { size: [Math.min(16, room - 1), floor - 1.6, undefined], shade: 0.9 });
  for (let i = 0; i < 4; i++) lay(front, 'jar', i % 2 ? BLACK : RED, beside + side * (room / 2 - 1.6 - i * 2.5), 0, 5 + (i % 2), { size: [undefined, b.between(3.2, 4.6), undefined], seen: 2 });
}
/** Clipped hedges and blossom before the door. */
function garden(b: Raise, p: Plot) {
  const { sides: { front }, at } = house(b, p, { open: true });
  for (const s of [-1, 1]) {
    const from = at + s * 4, to = (s * p.w) / 2, long = Math.abs(to - from); if (long < 7) continue;
    const n = Math.ceil(long / 11); for (let i = 0; i < n; i++) front.put('hedge', 'leaf', from + s * ((i + 0.5) * long) / n, 0, 11, { size: [Math.max(6.8, long / n), 3.6, undefined] });
    front.put('bush', 'leaf', (from + to) / 2, 0, 5.4, { size: [6, 4.4, 6], seen: 4 }).put('bush-bloom', ROSE[0], (from + to) / 2, 0, 5.4, { size: [6.6, 4.9, 6.6], shade: ROSE[1], seen: 3 });
  }
}
/** A yard with a fence as high as a man can reach, and what it was built for. */
function beasts(b: Raise, p: Plot) {
  const { sides: { front }, beside } = house(b, p, { work: true });
  lay(front, 'pen', OAK, beside, 0, 15.5, { size: [25, 9, undefined] }); for (const s of [-1, 1]) lay(front.from(beside + s * 12.4, 0, 8.2, Math.PI / 2), 'pen', OAK, 0, 0, 0, { size: [16.4, 9, undefined] });
  front.put('beast-boar-horse-cow', 'stone', beside, 0, 8, { shade: 0.7 });
}

const city = { ...narrow, quarter: ['outer', 'city'] as const };
export const range: House[] = [
  { ...city, id: 'seanchan-lacquer-works', name: 'Lacquer works', weight: 1, w: [26, 36], storeys: [2, 3], build: lacquer, says: [...SAYS, MADE('Chests stand out on a low stage to dry between one coat and the next.', 'So much lacquer has to be made somewhere.')] },
  { ...city, id: 'seanchan-store', name: 'Storehouse', weight: 1.2, w: [26, 36], storeys: [2, 3], build: store, says: [...SAYS, MADE('The whole front opens, and jars stand along the wall.', 'The cities of an empire must be fed.')] },
  { ...fits, id: 'seanchan-garden-house', name: 'House behind a hedge', weight: 2, quarter: ['outer', 'village'], shape: 'hip', w: [34, 50], storeys: [1, 2], build: garden, says: [BOOK.none, BOOK.lacquer, FILL.plates, FILL.lattice, FILL.vent, MADE('A clipped hedge and two flowering bushes take the place of the covered walk.', 'So that the neighbours differ.')] },
  { ...fits, id: 'seanchan-beast-yard', name: 'Beast keeper’s yard', weight: 0.5, quarter: ['village', 'outer'], shape: 'hip', w: [44, 50], deep: [28, 34], roofs: [TEAL_ROOF, RED_ROOF, GREEN_ROOF], storeys: [1, 2], build: beasts, says: [BOOK.none, FILL.plates, FILL.lattice, FILL.vent, MADE('A high fence holds one of the great gray beasts that the Seanchan call s’redit.', 'The army brings them across the ocean, so somebody at home must raise them.')] },
];
