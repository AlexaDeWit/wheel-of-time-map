// That the kinds of houses in a town come in a fair mix. A town asks for so many storeys, and the kinds that have them can push out all others: new ones once took Caemlyn from
// the houses that the books tell of, and nothing else showed it.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { choose } from './dress';
import { planTown, type Town } from './plan';
import { seeded } from './random';
import type { House } from '../../kits/format';

/** The share of each kind among the houses of a town, as close.ts raises them one by one, and how many floors they have. */
function mix(town: Town, quarter?: string) {
  const rng = seeded(7), kinds = new Map<string, number>(), floors = new Map<number, number>();
  let all = 0;
  for (const h of town.homes) if (h.dress && !h.hall && (!quarter || h.dress.quarter === quarter)) for (let i = 0; i < h.count; i++) {
    const id = i ? choose(rng, h.dress, { storeys: h.storeys, row: h.count > 1, w: h.w / h.count, body: h.body, roof: h.roof, kind: h.kind }).id : h.house!;
    kinds.set(id, (kinds.get(id) ?? 0) + 1); floors.set(h.storeys, (floors.get(h.storeys) ?? 0) + 1); all++;
  }
  return { kind: (id: string) => (kinds.get(id) ?? 0) / all, floors: (n: number) => (floors.get(n) ?? 0) / all, most: Math.max(...kinds.values()) / all, kinds, all };
}
const GROUND = { roads: [-3.05, -2.52, -1.29, 0.06], blocked: () => false };
const plan = (id: string, type: string, culture: string) => planTown({ id, name: id, type, culture, region: culture === 'almoth-plain' ? culture : null, importance: 2, status: 'inhabited', pos: [0, 0] } as unknown as Place, GROUND);

it('builds Caemlyn mostly of the tall houses that the books tell of', () => {
  const m = mix(plan('caemlyn', 'city', 'andoran'), 'city');
  // Three, four and as many as six storeys (EotW 35, KoD 31), and low houses only here and there.
  expect(m.floors(1) + m.floors(2)).toBeLessThan(0.25);
  expect(m.floors(4) + m.floors(5)).toBeGreaterThan(0.15);
  expect(m.kind('caemlyn-house')).toBeGreaterThan(0.25);
  for (const id of ['tall-house', 'narrow-shop', 'timbered-house', 'lodgings', 'court-house', 'terrace-house']) expect(m.kind(id), id).toBeGreaterThan(0.01);
});
it('keeps to what is told of the smaller towns', () => {
  const kings = mix(plan('four-kings', 'town', 'andoran')), bridge = mix(plan('whitebridge', 'town', 'andoran')), baerlon = mix(plan('baerlon', 'town', 'andoran'));
  expect(kings.kind('four-kings-house')).toBeGreaterThan(0.6);
  expect(kings.kind('four-kings-store')).toBeGreaterThan(0.05);
  expect(bridge.floors(1) + bridge.floors(2)).toBeLessThan(0.05); // tall houses (EotW 26)
  expect(bridge.kind('caemlyn-house')).toBeGreaterThan(0.3);
  expect(baerlon.kind('baerlon-house') + baerlon.kind('baerlon-tall-house') + baerlon.kind('baerlon-cabin')).toBeGreaterThan(0.6);
});

// Every people whose towns have been filled out with more kinds: src/kits/<kit>/own/range.ts. A new one gets a line here,
// with towns that are on the map: one we made up would hide that nobody lives in a kind. Where the people has nameless villages in its country, add whose they are.
const FILLED: [kit: string, towns: string[], villagesOf?: string][] = [
  ['andor', ['caemlyn', 'baerlon', 'aringill', 'four-kings']],
  ['two-rivers', ['watch-hill', 'deven-ride']],
  ['cairhien', ['cairhien-city', 'eianrod'], 'cairhienin'],
  ['tear', ['tear-city', 'godan'], 'tairen'],
  ['altaran', ['ebou-dar', 'so-tehar']],
  ['altaran-inland', ['maderin', 'jurador', 'salidar', 'nor-chasen']],
  ['murandian', ['lugard', 'remen', 'hinderstap'], 'murandian'],
  ['domani', ['bandar-eban', 'katar'], 'domani'],
  ['taraboner', ['tanchico', 'elmora', 'serana']],
  ['toman-head', ['falme'], 'toman-head'],
  ['almoth-plain', [], 'almoth-plain'],
  ['shienar', ['fal-dara', 'fal-moran'], 'shienaran'],
  ['arafellin', ['shol-arbela'], 'arafellin'],
  ['kandori', ['chachin', 'canluum']],
  ['saldaean', ['maradon'], 'saldaean'],
  ['illianer', ['illian-city'], 'illianer'],
  ['far-madding', ['far-madding']],
  ['tar-valon', ['tar-valon', 'alindaer', 'darein', 'jualdhe'], 'tar-valon'],
  ['amadician', ['amador', 'abila', 'mardecin', 'sienda']],
  ['ghealdanin', ['jehannah', 'samara', 'jarra']],
  ['seanchan-home', ['seandar'], 'seanchan'],
  ['mayener', ['mayene']],
];
const PLACES = JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as Place[];
const ranges = import.meta.glob<{ range: House[]; northRange?: House[] }>('../../kits/*/own/range.ts', { eager: true });
/** Its roofs are drawn by hold.ts, which has a mixture of its own. */
const BY_ITSELF = 'aiel';
it('has a line here for every kit with more kinds of houses', () => {
  expect(Object.keys(ranges).map((f) => f.split('/')[3]).filter((kit) => kit !== BY_ITSELF).sort()).toEqual(FILLED.map(([kit]) => kit).sort());
});
it.each(FILLED)('has somebody living in every kind added to %s, and most people in those the books led to', (kit, towns, villagesOf) => {
  const { range, northRange = [] } = ranges[`../../kits/${kit}/own/range.ts`], added = [...range, ...northRange].map((h) => h.id), seen = new Set<string>(), faults: string[] = [];
  const all = towns.map((id) => { const place = PLACES.find((p) => p.id === id); expect(place, id).toBeDefined(); return { ...place!, status: 'inhabited', pos: [0, 0] } as Place; });
  for (const place of villagesOf ? [...all, { id: 'a-village', name: 'a-village', type: 'village', culture: villagesOf, region: villagesOf, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place] : all) {
    const { id } = place, m = mix(planTown(place, GROUND)), share = added.reduce((n, k) => n + m.kind(k), 0);
    if (process.env.MIX) console.log(id, [...m.kinds].sort((a, c) => c[1] - a[1]).map(([k, n]) => `${k} ${((100 * n) / m.all).toFixed(1)}`).join(', '));
    // A kind that alone has the storeys asked for takes every such house. That put a smith behind every other door of Maradon.
    for (const k of added) { if (m.kinds.has(k)) seen.add(k); if (m.kind(k) > 0.36) faults.push(`${id}: ${k} is ${(m.kind(k) * 100).toFixed(0)}% of its houses`); }
    if (share > 0.62) faults.push(`${id}: ${(share * 100).toFixed(0)}% of its houses are of the added kinds`);
    if (m.most > 0.9) faults.push(`${id}: one kind is ${(m.most * 100).toFixed(0)}% of its houses`);
  }
  for (const k of added) if (!seen.has(k)) faults.push(`nobody lives in ${k}`);
  expect(faults).toEqual([]);
});
