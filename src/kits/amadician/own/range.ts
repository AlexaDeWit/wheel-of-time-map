// More of the houses of Amadicia. The books describe what the rich build in Amador and not what everyone else there lives in, and they hardly
// say what people in its towns do for a living.
import type { House, Plot, Raise, Say } from '../../format';
import { ABILA, abila, AMADOR, carved, cottage, MARDECIN, PLAIN, townhouse } from '../houses';
import { BRICK, SLATE, THATCH, TILE } from '../mats';
import { book } from '../shell';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const LAW: Say = { what: 'Lords must build in wood by the king’s law, so that no house can be held against the king.', basis: 'book', src: book('TFoH', 13) };

/** Horses are shod before the door. */
function farrier(b: Raise, p: Plot, tall: boolean) {
  const { front, floor, beside, room } = tall ? abila(b, p, true) : townhouse(b, p, true);
  front.put('barn-door', 'wood', beside, 0, 0.3, { size: [Math.min(11, room - 1), Math.min(9.4, floor - 0.6), undefined] }).put('anvil', 'wood', beside - 4.4, 0, 3.4).put('trough', 'stone', beside + 2.6, 0, 4).put('hitchrail', 'wood', beside, 0, 7.6);
}
/** A door for wagons, and a hoist over it. */
function warehouse(b: Raise, p: Plot) {
  const { front, floor, beside, room } = abila(b, p, true, true);
  front.put('barn-door', 'wood', beside, 0, 0.3, { size: [Math.min(12, room - 1), Math.min(9.6, floor - 0.6, Math.max(7.4, p.h - 12.9)), undefined] }).put('hoist', 'wood', beside, p.h - 12.6, 0.3, { size: [5.6, 9.6, undefined] }).put('barrel', 'wood', beside - 7.4, 0, 2).put('barrel', 'wood', beside + 7.4, 0, 2, { shade: 0.9 });
}
/** Lengths of cloth hang before it to dry. */
function weaver(b: Raise, p: Plot) { const { front, beside, room } = townhouse(b, p, true); front.put('cloth-lines', 'sail', beside, 0, 6.2, { size: [Math.min(15, room), 7.6, 7], shade: 1 }).put('window', 'wood', beside, 2.8, 0.3); }
/** Two cotes on the thatch. */
function pigeons(b: Raise, p: Plot) { cottage(b, p); for (const s of [-1, 1]) b.put('cote', 'wood', s * p.w * 0.14, p.h + p.rise * 0.5, p.deep * 0.2, { shade: 1.05 }); }

export const range: readonly House[] = [
  { id: 'amador-plain-house', name: 'Plain house in Amador', weight: 1.8, quarter: ['inner'], bodies: ['stone', BRICK], roofs: [TILE, TILE, SLATE], w: [24, 36], deep: [24, 29], storeys: [2, 3], pitch: [0.54, 0.64], build: (b, p) => { townhouse(b, p); }, says: [LAW, MADE('People without a title build in stone or brick, under red tile or slate.', 'The law is for lords. Nobody describes an ordinary street in Amador, so this is the country’s other towns with one floor more.')] },
  { id: 'amador-carved-shop', name: 'Carved shop in Amador', weight: 1.1, quarter: ['inner'], bodies: ['wood'], roofs: [TILE], w: [34, 46], deep: [28, 34], storeys: [2, 3], pitch: [0.5, 0.6], build: (b, p) => carved(b, p, true), says: [...AMADOR, MADE('A shop takes half of the stone floor.', 'Merchants sell things.')] },
  { id: 'amador-farrier', name: 'Farrier’s in Amador', weight: 0.5, quarter: ['inner'], bodies: ['stone', BRICK], roofs: [TILE, SLATE], w: [28, 36], deep: [24, 29], storeys: [2, 3], pitch: [0.54, 0.64], build: (b, p) => farrier(b, p, false), says: [LAW, MADE('Horses are shod before the door.', 'The Children of the Light ride, and they have their fortress here.')] },
  { id: 'abila-narrow-house', name: 'Narrow house in Abila', weight: 2, quarter: ['city'], bodies: ['stone', BRICK, BRICK], roofs: [SLATE], w: [19, 25], deep: [28, 36], storeys: [3, 4], pitch: [0.5, 0.6], build: (b, p) => { abila(b, p); }, says: [...ABILA, MADE('It is two windows wide.', 'Where houses go up four storeys, ground is dear.')] },
  { id: 'abila-warehouse', name: 'Warehouse in Abila', weight: 1, quarter: ['city'], bodies: ['stone', BRICK], roofs: [SLATE], w: [32, 42], deep: [28, 36], storeys: [2, 4], pitch: [0.5, 0.6], build: warehouse, says: [...ABILA, MADE('A door for wagons, and a hoist under the eaves.', 'A town with stone markets has goods to store.')] },
  { id: 'amadicia-farrier', name: 'Farrier’s', weight: 1, quarter: ['outer', 'village'], bodies: ['stone'], roofs: [THATCH, SLATE], w: [28, 38], deep: [21, 25], storeys: [1, 2], build: (b, p) => farrier(b, p, false), pitch: [0.66, 0.78], says: [PLAIN[0], PLAIN[2], MADE('An anvil, a trough and a rail for horses stand before broad doors.', 'Whitecloaks ride through every village in this country.')] },
  { id: 'amadicia-weaver', name: 'Weaver’s', weight: 1, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [SLATE, THATCH], w: [28, 38], deep: [21, 27], storeys: [1, 2], pitch: [0.62, 0.74], build: weaver, says: [...MARDECIN.slice(0, 1), MADE('Lengths of cloth hang before it to dry.', 'A dressmaker in Mardecin must get her cloth from somebody.')] },
  { id: 'amadicia-pigeon-house', name: 'Pigeon keeper’s house', weight: 1, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [28, 40], deep: [19, 25], storeys: [1, 1], build: pigeons, says: PLAIN },
];
