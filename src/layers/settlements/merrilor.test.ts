import { expect, it } from 'vitest';
import geometry from '../../../world/skeleton/geometry.json';
import placesJson from '../../../world/skeleton/places.json';
import { FEET_PER_MILE, type Place } from '../../contracts';
import { BOGS, KNOB, merrilor } from '../../core/reshape/merrilor';
import { sizeOf } from '../../kits/war/merrilor';
import { START, at, type When } from '../../story/when';
import { LONE } from './lone-places';
import { CAMPS_AT, GROVE, PALISADE, RUINS, SEANCHAN } from './merrilor';
import { off, planTown } from './plan';

const places = placesJson as unknown as Place[], field = places.find((p) => p.id === 'field-of-merrilor')!, [east, south] = LONE[field.id].from!;
const on = (now: When) => { const t = planTown(field, { roads: [], blocked: () => false, now }), all = [...t.parts, ...t.details]; return { t, all, of: (part: string) => all.filter((p) => p.shape.endsWith(`:${part}`)) }; };
type P2 = [number, number];
const local = ([x, y]: readonly number[]): P2 => [(x - field.pos[0]) * FEET_PER_MILE, (field.pos[1] - y) * FEET_PER_MILE];
const river = (id: string) => (geometry.features as unknown as { id: string; path?: number[][] }[]).find((f) => f.id === id)!.path!.map(local);
const MORA = river('river-mora'), ERININ = river('river-erinin');
const fromRiver = (line: P2[], x: number, z: number) => Math.min(...line.slice(1).map((p, i) => off(x, z, line[i], p)));
const land = (x: number, z: number, state = 'as-drawn') => { const out = { ft: 0, biome: -1 }; merrilor.shape(x, z, state, 0, out); return out.ft; };

it('is an empty field with a ruin, until the armies come', () => {
  for (const now of [START, at('ToM', 52)]) { const { all } = on(now); expect(all.filter((p) => /:(tent|banner|palisade|dragon|wagon|hall|flames|earth|wild-great)/.test(p.shape))).toEqual([]); expect(all.some((p) => p.shape.startsWith('old-stones:'))).toBe(true); }
});
it('has each thing at its date and not before', () => {
  const count = (part: string, ...now: When[]) => now.map((w) => on(w).of(part).length);
  expect(count('hall-sides', at('AMoL', 4), at('AMoL', 5), at('AMoL', 7), at('AMoL', 8))).toEqual([0, 1, 0, 0]);
  expect(count('hall-sides-up', at('AMoL', 6), at('AMoL', 7), at('AMoL', 8))).toEqual([0, 1, 0]);
  expect(count('wild-great-trunk', at('AMoL', 6), at('AMoL', 7), at('AMoL', 'epilogue'))).toEqual([0, GROVE.length, GROVE.length]);
  expect(count('paper-walls', at('AMoL', 8), at('AMoL', 36), at('AMoL', 37))).toEqual([0, 1, 0]);
  expect(count('banner-dragon-gold', at('ToM', 56), at('AMoL', 36))).toEqual([0, 0]);
  const [before, during, after, later] = [at('AMoL', 36), at('AMoL', 37), at('AMoL', 44), at('AMoL', 'epilogue')].map(on);
  for (const part of ['flames', 'dragon-cart', 'earth-clods', 'arrows-shot', 'earth-grave']) expect(before.of(part), part).toEqual([]);
  expect(during.of('flames').length).toBeGreaterThan(40); expect(after.of('flames')).toEqual([]);
  expect(during.of('earth-grave').length + after.of('earth-grave').length).toBe(0); expect(later.of('earth-grave').length).toBeGreaterThan(300);
});
it('keeps every camp on dry ground inside the field, and clear of the others', () => {
  const all = [...Object.entries(CAMPS_AT).map(([id, c]) => ({ id, x: c.at[0], z: c.at[1], on: c.on, r: Math.hypot(...sizeOf(c)) / 2, w: sizeOf(c)[0] })), ...SEANCHAN.map(([x, z], i) => ({ id: `seanchan ${i}`, x, z, on: i ? ['after'] : ['host', 'battle', 'won'], r: 505, w: 780 }))];
  for (const { id, x, z, r } of all) {
    expect(fromRiver(MORA, x, z) - r, `${id} and the Mora`).toBeGreaterThan(400); expect(fromRiver(ERININ, x, z) - r, `${id} and the Erinin`).toBeGreaterThan(500);
    expect(Math.hypot(x, z) - r, `${id} and the grove`).toBeGreaterThan(600);
    if (!id.startsWith('seanchan')) expect(Math.hypot((x - KNOB.x) / (KNOB.long + r), (z - KNOB.z) / (KNOB.deep + r)), `${id} and the Knob`).toBeGreaterThan(1);
    expect(Math.hypot(x - RUINS[0], z - RUINS[1]) - r, `${id} and the ruins`).toBeGreaterThan(200);
  }
  expect(fromRiver(MORA, ...RUINS), 'the ruins and the Mora').toBeGreaterThan(620); // the river is 420 feet from its middle to its bank, and the fort reaches 190
  for (const a of all) for (const b of all) if (a.id < b.id && a.on.some((s) => b.on.includes(s)) && !/^(tower|sisters)/.test(a.id + b.id)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} and ${b.id}`).toBeGreaterThan((a.w + b.w) / 2 + 60);
  expect(PALISADE.x).toBeLessThan(CAMPS_AT['tower-nw'].at[0] - sizeOf(CAMPS_AT['tower-nw'])[0] / 2);
});
it('has the Heights across the river, steep towards it, and the Knob on the field', () => {
  expect(land(-7500, -16_000)).toBeGreaterThan(33); expect(land(-7500, -16_000)).toBeLessThan(47);
  // From the rim down to the river, and the same way down the other side
  expect(land(-6000, -12_100) - land(-5500, -11_550)).toBeGreaterThan(30); expect(land(-6000, -22_800) - land(-6400, -23_400)).toBeLessThan(28);
  expect(land(KNOB.x + 300, KNOB.z)).toBeGreaterThan(90); expect(land(KNOB.x - 30, KNOB.z + KNOB.deep - 210)).toBeLessThan(5); // and a house fits in the cleft
  for (let i = -5; i <= 5; i++) for (const z of [170, 210, 250]) expect(land(KNOB.x - 30 + i * 6, KNOB.z + KNOB.deep - z), `${i} ${z}`).toBeLessThan(5);
  expect(land(BOGS.x, BOGS.z)).toBeLessThan(0);
  for (let a = 0; a < 6.28; a += 0.05) expect(land(27_000 * Math.cos(a), 27_000 * Math.sin(a))).toBe(0);
});
it('loses the Heights at the end, and a part of the Knob before that', () => {
  const high = (state: string) => Array.from({ length: 100 }, (_, i) => land(-11_000 + (i % 10) * 800, -19_000 + Math.floor(i / 10) * 500, state)).reduce((a, b) => a + b) / 100;
  expect(high('scarred')).toBeGreaterThan(33); expect(high('fallen')).toBeLessThan(16);
  const top = (state: string) => Array.from({ length: 400 }, (_, i) => land(KNOB.x - 700 + (i % 20) * 70, KNOB.z - 550 + Math.floor(i / 20) * 55, state)).filter((v) => v > 85).length;
  expect(top('scarred')).toBeLessThan(top('as-drawn') * 0.9); expect(top('scarred')).toBeGreaterThan(top('as-drawn') * 0.5);
});
it('puts people down on open ground', () => { const { stand } = on(START).t; expect(land(stand![0] + east, stand![1] + south)).toBe(0); });
