// What every kit has to keep to. docs/KITS.md says why.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allKits } from './all';
import { EAVES } from '../layers/settlements/plan';
import { common } from './common';
import { EAVE, SAG, type Form, type Forms, type Placed, type Say } from './format';
import { apart, modelled } from './geometry';
import { Model } from './model';
import { lane, plotFor, raiseBuilding, raiseHouse } from './plots';
import { DECAYS, ruin } from './ruin';

const volume = ({ pos }: Model) => { let v = 0; for (let i = 0; i < pos.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = pos.slice(i, i + 9); v += (a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g)) / 6; } return v; };
/** Brightness, by the area that carries it. */
const tone = ({ pos, shade }: Model) => {
  let sum = 0, all = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const u = [0, 1, 2].map((k) => pos[i + 3 + k] - pos[i + k]), v = [0, 1, 2].map((k) => pos[i + 6 + k] - pos[i + k]);
    const a = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    sum += a * shade[i / 3]; all += a;
  }
  return sum / all;
};
const formOf = (p: Placed): Form | null => { const [kit, part] = p.shape.split(':'); return part ? (kit === 'common' ? common : allKits.find((k) => k.id === kit)!.parts)[part] : null; };
const triangles = (parts: Placed[]) => parts.reduce((n, p) => { const f = formOf(p); return n + (f ? modelled(f.fine).triangles : 12); }, 0);

it('turns every face of a box and a beam outwards', () => {
  expect(volume(new Model().box(0, 0, 0, 2, 3, 4))).toBeCloseTo(24);
  for (const to of [[0, 0, 5], [5, 0, 0], [3, 4, 0], [0, 5, 0], [-2, 3, 1], [-4, 0, -3]] as const) expect(volume(new Model().beam([0, 0, 0], to, 0.5, 1))).toBeCloseTo(Math.hypot(...to) / 2);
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
    expect(plain.triangles).toBeLessThanOrEqual(Math.max(90, fine.triangles / 8));
    expect(Math.abs(tone(fine) - tone(plain))).toBeLessThan(0.2);
    expect(Math.hypot(...apart(form).map((v, i) => v * form.size[i]))).toBeLessThan(Math.max(0.6, biggest * 0.2)); // or the plain one would come too late to help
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
  it('has its plain houses in few enough kinds of part to draw at once', () => {
    const kinds = new Set(lane(kit, 1500).map((p) => `${p.shape}/${p.mat.includes('|') ? 'dyed' : p.mat}`));
    expect(kinds.size).toBeLessThanOrEqual(32);
  });
  it.each(kit.houses.map((h) => [h.id, h] as const))('house %s covers the plain house that stands there from afar', (_, house) => {
    fair(house.says);
    for (let seed = 1; seed < 40; seed++) {
      const plot = plotFor(house, seed, (['alone', 'left', 'middle', 'right'] as const)[seed % 4]), parts = raiseHouse(kit, house, plot, seed);
      expect(strains(parts)).toEqual([]);
      const walls = parts.filter((p) => p.as === 'walls'), roof = parts.filter((p) => p.as === 'roof' && p.mat === plot.roof && !p.shape.endsWith(':gable-wall'));
      expect(walls.map((p) => [p.w, p.h, p.d, p.x, p.z, p.up, p.mat])).toEqual([[plot.w, plot.h, plot.deep, 0, 0, 0, plot.body]]);
      const shape = house.shape ?? 'gable';
      if (shape === 'flat' || shape === 'stack') expect(roof).toEqual([]);
      else if (shape !== 'gable') expect(roof.map((p) => [p.w, p.h, p.d, p.up])).toEqual([[plot.w * EAVES, plot.rise, plot.deep, plot.h]]);
      else expect(roof.reduce((s, p) => s + p.w, 0)).toBeCloseTo(plot.w);
      if (shape === 'gable') for (const p of roof) { expect(p.d).toBeCloseTo(plot.deep * EAVE); expect(p.up + p.h).toBeCloseTo(plot.h + plot.rise); expect(p.up).toBeCloseTo(plot.h - SAG * plot.rise); }
      expect(parts.length).toBeLessThanOrEqual(110);
      expect(raiseHouse(kit, house, plot, seed)).toEqual(parts);
    }
  });
  it.each(kit.buildings.map((b) => [b.id, b] as const))('building %s keeps to its ground and its budget', (_, building) => {
    fair([...building.says, ...(building.sign ? [building.sign] : [])]);
    const parts = raiseBuilding(kit, building);
    expect(strains(parts)).toEqual([]);
    for (const p of parts) { expect(Math.abs(p.x)).toBeLessThanOrEqual(building.ground[0] / 2); expect(Math.abs(p.z)).toBeLessThanOrEqual(building.ground[1] / 2); }
    expect(parts.length).toBeLessThanOrEqual(600);
    expect(triangles(parts)).toBeLessThanOrEqual(160_000);
    for (const state of DECAYS) {
      const left = ruin(kit, parts, state);
      expect(strains(left)).toEqual([]);
      expect(ruin(kit, parts, state)).toEqual(left);
      if (state !== 'empty') expect(left.filter((p) => p.shape.endsWith('-end'))).toEqual([]);
    }
  });
});
it('has no long quotations', () => {
  for (const f of allKits.flatMap((k) => [...k.buildings, ...k.houses])) for (const s of f.says) expect(s.what.split(/\s+/).length).toBeLessThan(60);
});

const RECORDS = 'research/structures';
it.runIf(existsSync(RECORDS))('takes its ids from the catalogue', () => {
  const known = new Set(readdirSync(RECORDS).flatMap((f) => (JSON.parse(readFileSync(`${RECORDS}/${f}`, 'utf8')).structures ?? []).map((s: { id: string }) => s.id)));
  expect(allKits.flatMap((k) => k.buildings.map((b) => b.id)).filter((id) => !known.has(id))).toEqual([]);
});
