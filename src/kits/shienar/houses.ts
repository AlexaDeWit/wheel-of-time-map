// The ordinary houses of a Shienaran town: a stone house that is nearly all roof.
import { SLATE, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { House, Plot, Raise, Say } from '../format';
import { chimney, dormer, free, lamp, lowEaves, porch, slope, stones } from '../borderland/build';

export const SAYS: Say[] = [
  { what: 'The roof is steep, in big wooden shingles, and comes down almost to the ground, so that little wall is seen.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 3 }] },
  { what: 'Tall stone chimneys, set at an angle so that snow does not pile up behind them.', basis: 'book', src: [{ book: 'TGH', ch: 1 }, { book: 'TGH', ch: 3 }] },
  { what: 'A lamp burns by the door all night, since every street and alley is lit.', basis: 'inferred', src: [{ book: 'EotW', ch: 47 }, { book: 'TGH', ch: 3 }], why: 'The book says the streets are lit, not where the lamps hang.' },
  { what: 'Chimneys are turned with an edge to the slope, so that snow parts on it.', basis: 'guess', why: 'The book says only that they are angled. They could also lean.' },
  { what: 'The door comes out through the low eaves in a porch of its own, and the rooms under the roof have dormers.', basis: 'guess', why: 'With the eaves that low there is no other way in from the street, and no other light upstairs.' },
  { what: 'One roof in three is slate, as on the towns of the map.', basis: 'guess', why: 'The books tell of wood alone. In a town that expects fire arrows, some who can pay would choose stone.' },
  { what: 'The windows are small and the door sturdy.', basis: 'inferred', src: [{ book: 'ToM', ch: 24 }], why: 'Told of Maradon in Saldaea, and called usual for the cities of the Borderlands.' },
  { what: 'The shutters are thick, and the door has iron straps.', basis: 'guess', why: 'They go with such windows and doors. No book tells of them in Shienar.' },
  { what: 'Stone or board walls, and a hatch high in the gable where winter stores go in.', basis: 'guess', why: 'The walls of houses are never described.' },
];
const SHOP: Say = { what: 'Shopkeepers are out under the awnings of their shops.', basis: 'book', src: [{ book: 'TGH', ch: 3 }] };

/** Also for farms, where it is part of something larger (`part`) and no town's plain house turns into it. */
export function house(b: Raise, p: Plot, { shop = false, part = false, bare = false }: { shop?: boolean; part?: boolean; /** Leaves the ground before it to a trade. */ bare?: boolean } = {}) {
  const { w, deep, h, rise, body, roof, storeys } = p, walls = part ? undefined : 'walls', top = part ? undefined : 'roof', R = { w, deep, h, rise }, shade = roof === 'wood' ? b.between(1.1, 1.3) : 1;
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: walls, seen: 0 });
  b.roof('shingles', roof, { w, deep, rise, up: h, as: top, place: p.place, shade }).gables(body, { w, deep, rise, up: h, as: top });
  const sides = b.walls(w, deep), edge = lowEaves(sides, R, roof, 3.2, { shade }), open = free(p), floor = h / storeys;
  // The street side: the door in its porch, and a dormer over each of the other bays.
  const many = Math.max(2, Math.round(w / 13)), at = (i: number) => ((i + 0.5) / many - 0.5) * w * 0.94, door = Math.floor(b.rng() * many), wide = Math.min(7.4, w / many - 2.6);
  const front = porch(sides.front, R, at(door), body, roof, { shade, wide: Math.min(8, w / many - 2) });
  sides.front.put('steps', 'stone', at(door), -0.7, front, { size: [4.8, 1.1, 2], shade: 0.95 });
  lamp(sides.front, at(door) + (door === many - 1 ? -1 : 1) * 3.2, 5.4, front);
  const low = Math.max(h - 2, 8.5);
  for (let i = 0; i < many; i++) if (i !== door) dormer(sides.front, R, at(i), low, body, roof, { wide, shade });
  if (rise > 36) for (let i = 0; i < many - 1; i++) dormer(sides.front, R, (at(i) + at(i + 1)) / 2, low + 11.5, body, roof, { wide: wide * 0.85, shade });
  const backDoor = many - 1 - door;
  porch(sides.back, R, at(backDoor), body, roof, { shade, wide: Math.min(7, w / many - 2), high: 8 });
  for (let i = 0; i < many; i++) if (i !== backDoor) dormer(sides.back, R, at(i), low, body, roof, { wide, shade });
  // The ends, where one can see that there are walls at all.
  for (const k of ['left', 'right'] as const) if (open[k]) {
    const wall = sides[k];
    if (body === 'stone') stones(wall, body, deep - 1.6, h); 
    for (let s = 0; s < storeys; s++) for (const x of deep > 24 ? [-0.25, 0.25] : [0]) wall.put('window-shuttered', 'wood', x * deep, s * floor + 3, 0.15);
    wall.put('window-shuttered', 'wood', 0, h + rise * 0.16, 0.05);
    wall.put('door-wagon', 'wood', 0, h + rise * 0.38, 0.05, { size: [7.2, 7.2, 0.6] });
  }
  for (const x of w > 40 ? [-0.27, 0.3] : [door * 2 < many ? 0.24 : -0.24]) chimney(b, R, x * w, b.rng() < 0.5 ? -3.5 : 3.5, b.between(6, 10));
  // What stands outside.
  const spare = at(door === 0 ? many - 1 : 0), z = edge + 1;
  if (shop) {
    const cloth = b.pick(CLOTH);
    sides.front.put('awning', cloth, spare, 4.6, slope(R).out(8) + 0.4, { size: [Math.min(11, w / many - 0.5), 4, 6] }).put('table', 'wood', spare, 0, edge + 2.4, { size: [6, undefined, 2.5] }).put('barrel', 'wood', spare + 4.4, 0, edge + 1.6);
  } else if (!bare && b.rng() < 0.5) sides.front.put('bench', 'wood', spare, 0, z, { size: [5, undefined, undefined] });
  if (b.rng() < 0.7) sides.back.put('firewood', 'wood', at(many - 1 - backDoor === backDoor ? 0 : many - 1 - backDoor), 0, edge - 0.4, { size: [7, 3.5, undefined] });
  return { sides, spare, edge, many };
}
export const CLOTH: Mat[] = [`sail|${Biome.Desert}`, `sail|${Biome.Beach}`, `sail|${Biome.Rock}`];
export const fits = { w: [28, 60], deep: [24, 34], storeys: [1, 2], pitch: [1.25, 1.42], roofs: ['wood', 'wood', SLATE], says: SAYS } as const;

export const houses: House[] = [
  { id: 'stone-house', name: 'Stone house', weight: 6, bodies: ['stone'], ...fits, build(b, p) { house(b, p); } },
  { id: 'board-house', name: 'Boarded house', weight: 2, bodies: ['wood'], ...fits, build(b, p) { house(b, p); } },
  { id: 'shop', name: 'Shop', weight: 3, bodies: ['stone'], ...fits, says: [...SAYS, SHOP], build(b, p) { house(b, p, { shop: true }); } },
];
