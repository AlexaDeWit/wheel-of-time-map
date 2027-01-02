// More of the houses that Ebou Dar would have. None is described in the books. They keep to what is told: white plaster,
// large pointed arches, flat roofs that people walk out on, balconies caged in scrolled iron, and domes drawn up to a point.
// What people do with such roofs, and how a house closes itself round a court, we take from Cadiz, Tunis and old Andalusia.
import type { House, Plot, Raise, Say } from '../../format';
import { ARCHED, aloft, CITY, entry, free, shell, WHITE, windows } from '../houses';
import { domed } from '../palaces';
import { great } from './great';
import { BLUE, BRICK, GREEN, PLASTER, TEAL, TILE } from '../stuffs';

const MADE = (what: string, why: string): Say[] => [WHITE, ARCHED, { what, basis: 'guess', why }, { what: 'Sizes, and where each door and window is.', basis: 'guess', why: 'So that neighbours differ.' }];
const DYES = [TEAL, TILE, BLUE, GREEN, 'sail'] as const;
const band = (b: Raise, p: Plot) => { const s = b.walls(p.w, p.deep); for (let k = 1; k < p.storeys; k++) s.front.bays('course', p.body, p.w, (k * p.h) / p.storeys - 0.9, { seen: 1.2 }); };

/** The best room of the house is its roof, under a cloth, with herbs in jars along the wall. */
function roofRoom(b: Raise, p: Plot) {
  const s = shell(b, p), d = entry(b, p, s), one = p.h / p.storeys, side = d.x > 0 ? -1 : 1;
  windows(b, p, s, (k, i) => i === d.at && (k === 0 || k === 1));
  if (p.storeys > 1) { s.front.put('window', PLASTER, d.x, one + 0.1, 0.1, { size: [4.6, Math.min(9.8, one * 0.86), undefined] }); s.front.put('balcony-low', PLASTER, d.x, one - 1.6, 0.05, { size: [Math.min(13, (p.w / d.many) * 1.35), undefined, undefined] }); }
  band(b, p);
  b.put('shade', b.pick(DYES), side * p.w * 0.16, p.h + 0.2, p.deep * 0.12, { size: [Math.min(17, p.w * 0.55), undefined, Math.min(13, p.deep * 0.42)], shade: b.between(0.95, 1.2) });
  b.put('bench', 'wood', side * p.w * 0.16, p.h + 0.2, p.deep * 0.04, { size: [5, undefined, undefined] }).put('hatch', 'wood', -side * p.w * 0.3, p.h + 0.2, -p.deep * 0.28);
  for (let i = 0; i < 3; i++) b.put('jar', BRICK, -side * (p.w * 0.5 - 2.9), p.h + 0.2, p.deep * (0.34 - i * 0.13), { shade: b.between(0.95, 1.3) });
}
/** A merchant's house: a small dome of its own over the stair, with a ring of colour. */
function domeHouse(b: Raise, p: Plot) {
  const s = shell(b, p, { wall: 4 }), d = entry(b, p, s), one = p.h / p.storeys, wide = Math.min(25, Math.max(21.8, p.w * 0.6)), x = (d.x > 0 ? -1 : 1) * Math.max(0, p.w / 2 - wide * 0.5 - 2);
  windows(b, p, s, (k, i) => i === d.at);
  for (let k = 1; k < p.storeys; k++) { s.front.put('window', PLASTER, d.x, k * one + 0.1, 0.1, { size: [4.6, Math.min(9.8, one * 0.86), undefined] }); s.front.put('balcony', PLASTER, d.x, k * one - 1.6, 0.05, { size: [Math.min(13, (p.w / d.many) * 1.35), one * 0.98, undefined] }); }
  band(b, p);
  domed(b, x, p.h + 0.2, -p.deep * 0.08, wide, b.pick([TILE, GREEN, BLUE, TEAL]), b.rng() < 0.5);
}
/** The street sees a gate and grilled windows. The rooms look the other way, into a court. */
function courtHouse(b: Raise, p: Plot) {
  const s = shell(b, p, { wall: 4 }), one = p.h / p.storeys, x = (b.rng() < 0.5 ? -1 : 1) * p.w * 0.14;
  s.front.put('opening', PLASTER, x, 0, 0.1, { size: [12, Math.max(7.5, Math.min(one - 0.6, 12.4)), undefined] }).put('barn-door', 'wood', x, 0, 0.16, { size: [8.2, Math.max(7.45, Math.min(one * 0.74, 8.9)), undefined], shade: 0.85 });
  const n = Math.max(3, Math.floor(p.w / 9));
  for (let i = 0; i < n; i++) { const at = ((i + 0.5) / n - 0.5) * p.w * 0.94; if (Math.abs(at - x) > 8.6) s.front.put('gap', p.body, at, one * 0.5, 0.1, { shade: 0.95 }); for (let k = 1; k < p.storeys; k++) if (Math.abs(at - x) > 7.6) s.front.put('window', PLASTER, at, k * one + 1.3, 0.1, { size: [4.2, Math.min(7.6, one * 0.7), undefined] }); }
  if (p.storeys > 1) s.front.put('screen', PLASTER, x, one + 0.5, 0.1, { size: [9, Math.min(9.4, one - 1), undefined] });
  for (const [wall, wide] of free(p, s).slice(1)) for (let k = 0; k < p.storeys; k++) for (const at of [-0.25, 0.25]) wall.put('window', PLASTER, at * wide, k * one + 1.4, 0.1, { size: [4.2, Math.min(7.4, one * 0.68), undefined] });
  band(b, p); aloft(b, p);
}
/** Cloth comes wet from the vats and dries on the roof, above the dust. */
function weavers(b: Raise, p: Plot) {
  const s = shell(b, p, { wall: 2.6, shade: 0.9 }), one = p.h / p.storeys, d = entry(b, p, s), top = (p.storeys - 1) * one, n = Math.max(3, Math.floor(p.w / 7.4));
  windows(b, p, s, (k, i) => (k === 0 && i === d.at) || k === p.storeys - 1, 0.85);
  // The looms stand at the top, where the light is.
  for (let i = 0; i < n; i++) s.front.put('opening', PLASTER, ((i + 0.5) / n - 0.5) * p.w * 0.94, top + 0.6, 0.1, { size: [Math.max(6.3, (p.w / n) * 0.84), Math.max(7.45, Math.min(one * 0.76, 8)), undefined] });
  const long = Math.min(22, p.w - 7), rows = p.deep > 30 ? [-0.2, 0.2] : [0.06];
  rows.forEach((z) => b.put('cloth-lines', b.pick(DYES), 0, p.h + 0.2, z * p.deep, { size: [Math.max(11.6, long), undefined, undefined], shade: b.between(0.95, 1.2) }));
  b.put('hatch', 'wood', p.w * 0.5 - 4, p.h + 0.2, -p.deep * 0.38);
}
/** Goods come by boat and go up by a beam, out of the wet. */
function store(b: Raise, p: Plot) {
  const s = shell(b, p, { wall: 2.4, shade: 0.85 }), one = p.h / p.storeys, top = (p.storeys - 1) * one, n = Math.max(2, Math.round(p.w / 14));
  s.front.put('barn-door', 'wood', 0, 0, 0.12, { size: [9.6, Math.min(one - 0.8, 9.6), undefined], shade: 0.9 }).put('hoist', 'wood', 0, top + 0.3, 0.1, { size: [6, Math.max(8.6, Math.min(p.h - top - 0.6, 11)), undefined] });
  for (const [wall, wide] of free(p, s)) for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * wide * 0.94; if (wall !== s.front || Math.abs(x) > 7) wall.put('gap', p.body, x, k * one + one * 0.42, 0.1, { shade: 0.9 }); }
  for (const x of [-0.5, 0.5]) s.front.put('barrel', 'wood', x * (p.w - 4), 0, 1.8, { shade: b.between(0.9, 1.2) });
  for (const [wall, wide] of free(p, s)) if (b.rng() < 0.6) wall.put('peel', BRICK, b.between(-0.25, 0.25) * wide, b.between(-1, p.h - 11), 0.02, { size: [b.between(9, 12), b.between(8.5, 10), undefined], shade: 0.95 });
  b.put('hatch', 'wood', p.w * 0.2, p.h + 0.2, 0);
}

const ROOFED = MADE('The family eats and sleeps on the roof in the hot months, under a cloth on posts.', 'The books lead people out on flat roofs here. What they do there we took from the Arab towns of the Mediterranean.');

export const range: House[] = [
  ...great,
  { id: 'ebou-dar-roof-room', name: 'House with a shaded roof', weight: 2.2, quarter: ['city'], ...CITY, storeys: [2, 3], build: roofRoom, says: ROOFED },
  { id: 'altaran-shaded-house', name: 'Village house with a shaded roof', weight: 0.7, quarter: ['village'], shape: 'flat', bodies: [PLASTER], roofs: [TILE], w: [24, 38], deep: [22, 28], storeys: [1, 2], build: roofRoom, says: ROOFED },
  { id: 'ebou-dar-dome-house', name: 'House with a dome of its own', weight: 0.7, quarter: ['city'], ...CITY, w: [30, 42], deep: [30, 38], storeys: [3, 4], build: domeHouse, says: MADE('A merchant who has done well puts up one small dome, pointed and ringed in colour like those of the palaces.', 'The books tell of a palace no bigger than a house with one dome. Others would have copied it.') },
  { id: 'ebou-dar-court-house', name: 'House round a court', weight: 1.2, quarter: ['city'], ...CITY, w: [34, 48], deep: [30, 42], storeys: [2, 3], build: courtHouse, says: MADE('Small windows and a gate look at the street. The rooms open the other way, on a court with a cistern.', 'So houses were built in hot towns with a dry season, from Seville to Damascus.') },
  { id: 'ebou-dar-weavers', name: 'Weavers’ house', weight: 1, quarter: ['city'], ...CITY, storeys: [3, 4], build: weavers, says: MADE('The looms stand on the top floor for the light, and dyed cloth dries on the roof.', 'A city that dresses as brightly as this one needs weavers and dyers.') },
  { id: 'ebou-dar-store', name: 'Store for goods from the boats', weight: 0.8, quarter: ['city', 'outer'], ...CITY, w: [28, 40], deep: [28, 38], storeys: [3, 4], build: store, says: MADE('Few openings, a wide door, and a beam over the topmost one to haul up bales.', 'The city lives by its harbour and its canals, and goods have to lie dry.') },
];
