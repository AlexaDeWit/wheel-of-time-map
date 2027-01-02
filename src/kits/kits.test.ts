// What every kit has to keep to. docs/KITS.md says why.
import { isDeepStrictEqual } from 'node:util';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { allKits } from './all';
import { EAVES } from '../layers/settlements/plan';
import { shape } from '../layers/settlements/shapes';
import { common } from './common';
import { EAVE, Raise, SAG, type Form, type Forms, type Placed, type Say } from './format';
import { apart, facing, modelled, shaped } from './shapes';
import { Model } from './model';
import { PANTILE, SLATES, hipped, pitched } from './roofs';
import { alone, lane, plotFor, quartersOf, raiseBuilding, raiseHouse } from './plots';
import { DECAYS, ruin } from './ruin';
import { treesOf } from './trees';

const volume = ({ pos }: Model) => { let v = 0; for (let i = 0; i < pos.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = pos.slice(i, i + 9); v += (a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g)) / 6; } return v; };
/** Brightness, by the area that carries it, or by what of it shows from above. */
const tone = ({ pos, shade }: Model, above = false) => {
  let sum = 0, all = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const u = [0, 1, 2].map((k) => pos[i + 3 + k] - pos[i + k]), v = [0, 1, 2].map((k) => pos[i + 6 + k] - pos[i + k]);
    const a = above ? Math.max(0, u[2] * v[0] - u[0] * v[2]) : Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    sum += a * shade[i / 3]; all += a;
  }
  return sum / all;
};
const formOf = (p: Placed): Form | null => { const [kit, part] = p.shape.split(':'); return part ? (kit === 'common' ? common : allKits.find((k) => k.id === kit)!.parts)[part] : null; };
const counted = new Map<Form, number>(); // a palace lays the same part a thousand times: model it once
const fineOf = (f: Form) => { let n = counted.get(f); if (n === undefined) counted.set(f, (n = modelled(f.fine).triangles)); return n; };
const triangles = (parts: Placed[]) => parts.reduce((n, p) => { const f = formOf(p); return n + (f ? fineOf(f) : 12); }, 0);

it('turns every face of a box and a beam outwards', () => {
  expect(volume(new Model().box(0, 0, 0, 2, 3, 4))).toBeCloseTo(24);
  for (const to of [[0, 0, 5], [5, 0, 0], [3, 4, 0], [0, 5, 0], [-2, 3, 1], [-4, 0, -3]] as const) expect(volume(new Model().beam([0, 0, 0], to, 0.5, 1))).toBeCloseTo(Math.hypot(...to) / 2);
});

it('turns the light on every triangle the way three.js does', () => {
  const at = new Float32Array(new Model().box(1, 2, 3, 2, 3, 4).beam([0, 0, 0], [3, 4, 1], 0.5, 1).pos), g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3));
  g.computeVertexNormals();
  const ours = facing(at), theirs = g.getAttribute('normal').array;
  expect(ours.length).toBe(theirs.length);
  ours.forEach((v, i) => expect(v).toBeCloseTo(theirs[i], 5));
  expect([...facing(new Float32Array(9))]).toEqual(new Array(9).fill(0)); // no size, no way to face
});

it('turns a ball’s skin away from its middle, and leaves the rest flat', () => {
  const { fine } = shaped({ size: [4, 4, 4], fine: (m) => m.box(3, 0, 3, 4, 1, 4).ball(0, 2, 0, 2, 12, 6), plain: 'bare' }), flat = 36 * 3;
  for (let i = flat; i < fine.at.length; i += 3) [fine.at[i] / 0.5, (fine.at[i + 1] - 0.5) / 0.5, fine.at[i + 2] / 0.5].forEach((v, k) => expect(fine.out[i + k]).toBeCloseTo(v, 4));
  expect([...fine.out.slice(0, flat)].every((v) => Math.abs(v) < 1e-6 || Math.abs(Math.abs(v) - 1) < 1e-6)).toBe(true);
});

const sets: [string, Forms][] = [['common', common], ...allKits.map((k): [string, Forms] => [k.id, k.parts])];
describe.each(sets)('parts of %s', (_, forms) => {
  it.each(Object.entries(forms))('%s is light enough, and its plain form can stand in for it', (_, form) => {
    const fine = modelled(form.fine), biggest = Math.max(...form.size);
    expect([...fine.pos, ...fine.shade].every(Number.isFinite)).toBe(true);
    expect(fine.triangles).toBeGreaterThan(0);
    expect(fine.triangles).toBeLessThanOrEqual(2600);
    if (form.plain === 'bare') return;
    const plain = modelled(form.plain);
    expect(plain.triangles).toBeLessThanOrEqual(Math.max(120, fine.triangles / 7)); // enough to be closed all round
    expect(Math.abs(tone(fine, !!form.differs) - tone(plain, !!form.differs))).toBeLessThan(form.differs ? 0.1 : 0.2);
    expect(Math.hypot(...apart(form).map((v, i) => v * form.size[i]))).toBeLessThan(Math.max(0.6, biggest * 0.2)); // or the plain one would come too late to help
  });
});

describe.each([['tile', PANTILE], ['slate', SLATES]] as const)('a roof of %s', (_, cover) => {
  const size = [44, 16, 30] as const, half = hipped(cover, size), { bay, end } = pitched(cover, [8, 18, 37]), great = hipped(cover, [72, 15, 72]);
  it('can be drawn, and its plain form can stand in for it', () => {
    for (const form of [half, great, bay, end]) {
      const fine = modelled(form.fine), plain = modelled(form.plain as (m: Model) => void);
      expect(fine.triangles).toBeLessThanOrEqual(2600);
      expect(Math.abs(tone(fine) - tone(plain))).toBeLessThan(0.2);
      expect(Math.hypot(...apart(form).map((v, i) => v * form.size[i]))).toBeLessThan(1.3);
    }
  });
  it('covers in two halves what the plain hip of the towns covers', () => {
    const corners = (pos: ArrayLike<number>, by: readonly number[], turns: number[]) => new Set(turns.flatMap((t) => Array.from({ length: pos.length / 3 }, (_, i) => [pos[i * 3] * t, pos[i * 3 + 1], pos[i * 3 + 2] * t].map((v, k) => (v * by[k] + 0).toFixed(2)).join()).filter((c) => !c.includes('-0.78'))));
    const ours = corners(modelled(half.plain as (m: Model) => void).pos, [1, 1, 1], [1, -1]), towns = corners(shape('hip').getAttribute('position').array, size, [1]);
    const sorted = (s: Set<string>) => [...s].map((c) => c.replaceAll('-0.00', '0.00')).sort().filter((c, i, l) => c !== l[i - 1]);
    expect(sorted(ours)).toEqual(sorted(towns));
  });
});

const fair = (says: readonly Say[]) => { for (const s of says) {
  if (s.basis === 'book' || s.basis === 'inferred') expect(s.src?.length, s.what).toBeGreaterThan(0);
  if (s.basis === 'history') expect(s.read?.length, s.what).toBeGreaterThan(0);
  if (s.basis !== 'book') expect(s.why, s.what).toBeTruthy();
} };
const strains = (parts: Placed[]) => parts.flatMap((p) => {
  const f = formOf(p);
  if (!f) return [];
  const most = typeof f.stretch === 'object' ? f.stretch : [f.stretch ?? 1.35, f.stretch ?? 1.35, f.stretch ?? 1.35];
  return [p.w, p.h, p.d].some((v, i) => Math.max(v / f.size[i], f.size[i] / v) > most[i] + 0.001) ? [`${p.shape} at ${[p.w, p.h, p.d].map((v) => v.toFixed(1))}, made for ${f.size}`] : [];
});

describe.each(allKits.map((k) => [k.id, k] as const))('%s', (id, kit) => {
  it('belongs to a people and a folder', () => {
    expect(existsSync(`src/kits/${id}/index.ts`)).toBe(true);
    expect(existsSync(`research/peoples/${kit.people}.json`)).toBe(true);
    const ids = [...kit.houses, ...kit.buildings].map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(quartersOf(kit))('has the plain houses of a street (%s) in few enough kinds of part to draw at once', (quarter) => {
    const kinds = new Set(lane(kit, 1500, 7, quarter).map((p) => `${p.shape}/${p.mat.includes('|') ? 'dyed' : p.mat}`));
    // Each kind in view is one draw call, about 0.01 ms. When the yards brought 33 more, a low flight over a city took no longer.
    expect(kinds.size).toBeLessThanOrEqual(56);
  });
  it.each(kit.houses.map((h) => [h.id, h] as const))('house %s covers the plain house that stands there from afar', (_, house) => {
    fair(house.says);
    for (let seed = 1; seed < 40; seed++) {
      const plot = plotFor(house, seed, alone(house) ? 'alone' : (['alone', 'left', 'middle', 'right'] as const)[seed % 4]), parts = raiseHouse(kit, house, plot, seed);
      expect(strains(parts)).toEqual([]);
      const walls = parts.filter((p) => p.as === 'walls'), roof = parts.filter((p) => p.as === 'roof' && p.mat === plot.roof && !p.shape.endsWith(':gable-wall'));
      expect(walls.map((p) => [p.w, p.h, p.d, p.x, p.z, p.up, p.mat])).toEqual([[plot.w, plot.h, plot.deep, 0, 0, 0, plot.body]]);
      const shape = house.shape ?? 'gable';
      if (shape === 'flat' || shape === 'stack') expect(roof).toEqual([]);
      else if (shape !== 'gable') {
        // One part, or two halves that face opposite ways.
        expect(roof.length === 1 || (roof.length === 2 && Math.abs(Math.abs(roof[0].turn - roof[1].turn) - Math.PI) < 1e-6)).toBe(true);
        for (const p of roof) expect([p.w, p.h, p.d, p.up, p.x, p.z]).toEqual([plot.w * EAVES, plot.rise, plot.deep, plot.h, 0, 0]);
      }
      else expect(roof.reduce((s, p) => s + p.w, 0)).toBeCloseTo(plot.w);
      if (shape === 'gable') for (const p of roof) { expect(p.d).toBeCloseTo(plot.deep * EAVE); expect(p.up + p.h).toBeCloseTo(plot.h + plot.rise); expect(p.up).toBeCloseTo(plot.h - SAG * plot.rise); }
      expect(parts.length).toBeLessThanOrEqual(110);
      expect(raiseHouse(kit, house, plot, seed)).toEqual(parts);
    }
  });
  it.each(kit.buildings.map((b) => [b.id, b] as const))('building %s keeps to its ground and its budget', (_, building) => {
    fair([...building.says, ...(building.sign ? [building.sign] : [])]);
    const parts = raiseBuilding(kit, building);
    // A wing takes the bays and the roof of its house over a smaller space: see yards/wing.ts.
    expect(strains(kit.borrows ? parts.filter((p) => p.shape.startsWith(`${id}:`)) : parts)).toEqual([]);
    expect(parts.filter((p) => !(Math.abs(p.x) <= building.ground[0] / 2 && Math.abs(p.z) <= building.ground[1] / 2))).toEqual([]);
    const acres = (building.ground[0] * building.ground[1]) / 43_560; // a palace fills as much of the screen as the street it stands in place of
    expect(parts.length).toBeLessThanOrEqual(Math.max(600, 160 * acres));
    expect(triangles(parts)).toBeLessThanOrEqual(Math.max(162_000, 61_000 * acres));
    if (!kit.borrows) for (const state of DECAYS) {
      const left = ruin(kit, parts, state);
      expect(strains(left)).toEqual([]);
      expect(isDeepStrictEqual(ruin(kit, parts, state), left), 'the same ruin twice').toBe(true); // as strict as toEqual, which takes seconds over a palace
      if (state !== 'empty') expect(left.filter((p) => p.shape.endsWith('-end'))).toEqual([]);
    }
  }); // a palace has up to thirteen thousand parts
});
it('lets a fortress on raised ground fall without leaving anything in the air', () => {
  const kit = { ...allKits[0], lasts: ['stone'] as const }, b = Raise.from(kit.id, kit.parts, common, 3), up = b.from(0, 10, 0, 0.4);
  up.put('terrace', 'stone', 0, -10, 0, { size: [200, 10, 90] }).put('block', 'stone', 0, 0, 30, { size: [180, 45, 22] }).put('drum', 'stone', -90, 0, 30).put('archway', 'stone', 0, 0, 41).put('drum', 'stone', 60, 45, 30, { size: [20, 30, 20] });
  b.put('block', 'stone', 0, 0, 90, { size: [40, 60, 40] }).put('drum', 'wood', 80, 0, 90).put('battlement', 'stone', 0, 60, 110);
  for (const state of ['fallen', 'buried'] as const) {
    const left = ruin(kit, b.parts, state);
    expect(strains(left)).toEqual([]);
    expect(left.some((p) => p.shape === 'common:broken-drum' && p.mat === 'wood')).toBe(false);
    expect(left.filter((p) => p.shape === 'common:broken-drum').length).toBe(1);
    const feet = left.filter((p) => p.shape === 'block');
    expect(feet.length).toBeGreaterThan(20);
    for (const p of feet) expect([0, 10]).toContain(Math.round(p.up));
    for (const p of left.filter((q) => q.shape.endsWith('broken-wall') && q.up > 11)) expect(feet.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 12 && f.up + f.h > p.up - 1)).toBe(true);
  }
});
it('needs no houses, and leaves no animal or fire behind in a ruin', () => {
  const kit = { ...allKits[0], houses: [], parts: { 'beast-horse': common.barrel, embers: common.barrel, cup: common.barrel } }, b = Raise.from(kit.id, kit.parts, common, 3);
  expect(quartersOf(kit)).toEqual([]);
  for (const part of Object.keys(kit.parts)) b.put(part, 'wood', 0, 0, 0);
  expect(ruin(kit, b.parts, 'empty').map((p) => p.shape)).toEqual([`${kit.id}:cup`]);
});
it('lets a house of turf sink, and leaves what grows wild as it was', () => {
  const kit = { ...allKits[0], lasts: ['stone'] as const, parts: { 'earth-mound': { ...common.barrel, stretch: 3 }, 'wild-tree': common.barrel } }, b = Raise.from(kit.id, kit.parts, common, 3);
  b.put('earth-mound', 'leaf', 0, 0, 0, { size: [6, 4, 6] }).put('wild-tree', 'trunk', 50, 0, 0);
  const high = DECAYS.map((state) => { const left = ruin(kit, b.parts, state); expect(left).toContainEqual(b.parts[1]); return left.find((p) => p.shape.endsWith('earth-mound'))!.h; });
  expect(high[0]).toBe(4); expect(high[1]).toBeLessThan(4); expect(high[2]).toBeLessThan(high[1]);
});
it('has no long quotations', () => {
  for (const f of allKits.flatMap((k) => [...k.buildings, ...k.houses])) for (const s of f.says) expect(s.what.split(/\s+/).length).toBeLessThan(60);
});

const RECORDS = 'research/structures';
it.runIf(existsSync(RECORDS))('takes its ids from the catalogue', () => {
  const known = new Set(readdirSync(RECORDS).flatMap((f) => (JSON.parse(readFileSync(`${RECORDS}/${f}`, 'utf8')).structures ?? []).map((s: { id: string }) => s.id)));
  expect(allKits.filter((k) => !k.samples).flatMap((k) => k.buildings.map((b) => b.id)).filter((id) => !known.has(id))).toEqual([]);
});

it('a ruin in a dry land gets sand and scrub, and no forest', () => {
  const kit = allKits.find((k) => k.id === 'aiel')!, grown = new Set<string>();
  for (const state of DECAYS) for (const b of kit.buildings) {
    const before = new Set(raiseBuilding(kit, b).map((p) => p.shape));
    for (const p of ruin(kit, raiseBuilding(kit, b), state)) if (!before.has(p.shape)) grown.add(p.shape);
  }
  for (const s of ['common:drift', 'common:scrub', 'common:worn-wall']) expect(grown).toContain(s);
  for (const s of ['common:creeper', 'common:roots']) expect(grown).not.toContain(s);
  expect([...grown].filter((s) => s.startsWith('tree-'))).toEqual([]);
});

it('a ruin in the Blight gets sickly growth, and nothing green', () => {
  const kit = { ...allKits.find((k) => k.id === 'shienar')!, land: 'blight' as const }, grown = new Set<string>(), trees = new Set<string>();
  for (const b of kit.buildings.slice(0, 6)) {
    const before = new Set(raiseBuilding(kit, b).map((p) => p.mat));
    for (const p of ruin(kit, raiseBuilding(kit, b), 'buried')) { if (!before.has(p.mat)) grown.add(p.mat); if (p.shape.startsWith('tree-')) trees.add(p.shape); }
  }
  expect([...trees]).toContain('tree-blighted');
  expect(grown).toContain('blighted');
  for (const m of ['leaf', 'trunk']) expect(grown).not.toContain(m);
});

it('has whole trees in its gardens and ruins, of the kinds that grow in its country', () => {
  const two = allKits.find((k) => k.id === 'two-rivers')!, b = Raise.from(two.id, two.parts, common, 3);
  for (let i = 0; i < 60; i++) b.tree(i * 31, 0, 40);
  expect(new Set(b.parts.map((p) => p.shape))).toEqual(new Set(['tree-oak', 'tree-leatherleaf', 'tree-pine']));
  for (const k of allKits) expect(treesOf(k.id).length).toBeGreaterThan(0);
  const left = ruin(two, two.buildings.flatMap((q) => raiseBuilding(two, q)), 'buried');
  expect(left.filter((p) => p.shape.startsWith('tree-')).length).toBeGreaterThan(5);
  expect(left.some((p) => p.shape === 'crown' || p.shape === 'willow')).toBe(false);
});
it('hangs blossom on the boughs of a fruit tree, and leaves the rest of the building as it was', () => {
  const andor = allKits.find((k) => k.id === 'andor')!, a = Raise.from('andor', andor.parts, common, 3), b = Raise.from('andor', andor.parts, common, 3).from(0, 0, 0, 0.7);
  b.tree(9, 4, 17, { bloom: 'whitestone' });
  const [tree, bloom] = b.parts;
  expect(tree.shape).toBe('tree-fruit'); expect(bloom.shape).toBe('andor:crown-bloom');
  for (const k of ['x', 'z', 'up', 'turn', 'w', 'h', 'd'] as const) expect(bloom[k]).toBeCloseTo(tree[k], 6);
  expect(b.rng()).toBe(a.rng());
});
