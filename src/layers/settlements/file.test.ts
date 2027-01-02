import { expect, it } from 'vitest';
import { Draughtsman } from './draft';
import { read, write, type Filed } from './file';
import { gistOf } from './gist';
import type { Site } from './site';
import { AT, kindIn, PART, useIn } from './stock';
import { Use } from './basics';
import type { Place } from '../../contracts';

const place = { id: 'whitebridge', name: 'Whitebridge', type: 'town', region: null, pos: [0, 0], importance: 2, status: 'inhabited', culture: 'andoran' } as unknown as Place;
const site: Site = { roads: [0, 2, 4], drowned: false, rivers: [], clear: [], half: 9000, n: 40, ground: new Uint8Array(1600), trees: Uint8Array.of(0, 1, 2, 0) };
function laid(): Filed {
  const steps = new Draughtsman().town({ key: 1, place, site });
  for (;;) { const s = steps.next(); if (s.done) { const { walk: _, insides: __, ...town } = s.value; return { site, shift: [12, -7.5], town: { ...town, spots: [{ x: 71.375, z: -434.125, r: 165 }, { x: -3000, z: 2, r: 9.5, grassy: true }] }, gist: gistOf(town.keys, town.districts) }; } }
}
const was = laid(), bytes = write(was);

it('a town comes out of its file as it went in, to an inch', () => {
  const now = read(bytes);
  expect(now.site).toEqual(site);
  expect([now.shift, now.gist]).toEqual([was.shift, was.gist]);
  expect(now.town.districts.map(({ far: { n, ends, uses }, ...d }) => [d, n, ends, [...uses].sort()])).toEqual(was.town.districts.map(({ far: { n, ends, uses }, ...d }) => [d, n, ends, [...uses].sort()]));
  expect(now.town.spots).toEqual(was.town.spots);
  let parts = 0;
  const off = new Map<number, number>();
  now.town.districts.forEach(({ far }, i) => {
    const old = was.town.districts[i].far;
    expect(far.root).toEqual(old.root); expect(far.leans).toEqual(old.leans);
    for (let k = 0; k < far.n; k++, parts++) for (let a = 0; a < PART; a++) if (a !== AT.lost && !(a === AT.order && [Use.House, Use.Quarter, Use.Ward].includes(useIn(old.data[k * PART + AT.what])))) off.set(a, Math.max(off.get(a) ?? 0, Math.abs(far.data[k * PART + a] - old.data[k * PART + a])));
    for (let k = 0; k < far.paint.length; k++) expect(Math.abs(far.paint[k] - old.paint[k])).toBeLessThan(0.01);
  });
  expect(parts).toBeGreaterThan(2000);
  const inch = 1 / 12 / 6000;
  for (const a of [0, 2, AT.tall, AT.up, AT.x, AT.z, AT.seen + 2]) expect(off.get(a), `number ${a}`).toBeLessThan(inch);
  expect(off.get(AT.order)).toBeLessThan(1e-5);
  expect(off.get(AT.first)).toBeLessThan(0.01);
  for (const a of [1, AT.what, AT.ground]) expect(off.get(a), `number ${a}`).toBe(0);
  for (const a of [AT.deep, AT.seen, AT.seen + 1]) expect(off.get(a), `number ${a}`).toBeLessThan(0.02);
  expect(Math.max(...now.town.paint.map((v, i) => Math.abs(v - was.town.paint[i])))).toBeLessThan(0.02);
});
it('from far off it comes without its houses', () => {
  const { districts } = read(bytes, true).town, kinds = new Set<number>();
  districts.forEach(({ far, houses, amount }, i) => {
    expect([houses, amount[0]]).toEqual([0, 0]);
    expect(far.n).toBe(far.ends.at(-1));
    const old = was.town.districts[i].far, wards = (f: typeof far) => Array.from({ length: f.n }, (_, k) => f.data[k * PART + AT.what]).filter((w) => useIn(w) === Use.Ward).length;
    expect(wards(far)).toBe(wards(old));
    for (let k = 0; k < far.n; k++) { const what = far.data[k * PART + AT.what]; kinds.add(useIn(what)); expect([...far.uses]).toContain(kindIn(what)); }
  });
  expect(kinds.has(Use.House) || kinds.has(Use.Quarter)).toBe(false);
  expect(kinds.has(Use.Ward)).toBe(true);
});
