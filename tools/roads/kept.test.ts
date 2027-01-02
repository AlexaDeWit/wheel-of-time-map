import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import type { World, XY } from '../../src/contracts';
import { Ground } from './ground';
import { Kept, Stale, type Asked } from './kept';
import { lay } from './roads';

/** Ground with an answer to each question, which notes those that were put to it. */
class Words implements Asked {
  list?: Set<string>;
  constructor(readonly said: Record<string, string>) {}
  note(list?: Set<string>) { this.list = list; }
  answer(q: string) { return this.said[q]; }
  ask(q: string) { this.list?.add(q); return this.said[q]; }
}

it('uses an answer again until something it was made from is no longer the same', () => {
  const folder = mkdtempSync(join(tmpdir(), 'kept-')), ground = new Words({ hill: 'high', lake: 'deep' });
  let worked = 0;
  const go = (code = 'a', given: unknown = [1], chance = 1, fresh = false) => { const kept = new Kept(folder, code, fresh, () => chance); return kept.of('road', given, ground, () => { worked++; return [ground.ask('hill'), 0.1 + 0.2, worked > 90 ? 'odd' : null]; }); };
  const times = (...given: Parameters<typeof go>) => { const before = worked; expect(go(...given)).toEqual([ground.said.hill, 0.1 + 0.2, null]); return worked - before; };
  expect(times()).toBe(1);
  expect(times()).toBe(0);
  ground.said.lake = 'dry'; // it never asked about that
  expect(times()).toBe(0);
  ground.said.hill = 'low';
  expect([times(), times()]).toEqual([1, 0]);
  expect([times('b'), times('b'), times('b', [2]), times('b', [2])]).toEqual([1, 0, 1, 0]);
  expect(times('b', [2], 1, true)).toBe(1); // asked to do all anew
  expect(times('b', [2], 0)).toBe(1); // drawn by lot to be worked out again, and the same
  worked = 90;
  expect(() => go('b', [2], 0)).toThrow(Stale);
});

it('throws out only what nobody asked for', () => {
  const folder = mkdtempSync(join(tmpdir(), 'kept-')), ground = new Words({});
  for (const name of ['a', 'b']) new Kept(folder, '').of(name, 0, ground, () => 1);
  const kept = new Kept(folder, '', false, () => 1);
  kept.of('b', 0, ground, () => 1);
  kept.tidy();
  expect([kept.again, readdirSync(folder)]).toEqual([1, [expect.stringMatching(/json$/)]]);
});

it('knows the ground that a road was laid on, and all that shapes it', () => {
  const root = 'public/test-world', read = () => { const w = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World; w.meta.relief = { cell: 1000, cols: 34, unitFt: 10, data: Buffer.alloc(34 * 11, 40).toString('base64'), cities: {} }; return w; }, world = read();
  const from = world.places.find((p) => p.type === 'city')!.pos, to: XY = [from[0] + 9, from[1] + 2], ground = new Ground(root, world), asked = new Set<string>();
  ground.note(asked);
  const way = lay(ground, [from, to]);
  ground.note();
  expect(asked.size).toBeGreaterThan(3);
  /** How many of the questions have another answer in a world that is changed a little. */
  const changed = (change: (w: World, g: Ground) => void) => { const w = read(); change(w, { tread() {} } as unknown as Ground); const g = new Ground(root, w); change(w, g); return [...asked].filter((q) => g.answer(q) !== ground.answer(q)).length; };
  expect(changed(() => {})).toBe(0);
  expect(changed((w) => { for (const p of w.places) { p.look = 'Otherwise.'; p.name = 'Elsewhere'; } })).toBe(0);
  expect(changed((w) => { w.places.push({ ...w.places[0], id: 'far', type: 'city', pos: [from[0] + 300, from[1]] }); })).toBe(0);
  expect(changed((w) => { w.places.push({ ...w.places[0], id: 'near', type: 'city', pos: [from[0] + 4, from[1] + 1] }); })).toBeGreaterThan(0);
  expect(changed((w) => { w.lines.push({ id: 'new', name: '', type: 'river', importance: 5, confidence: 'low', points: [[from[0] + 4, from[1] - 20, 9, 0.1], [from[0] + 4, from[1] + 20, 8, 0.1]] }); })).toBeGreaterThan(0);
  expect(changed((_, g) => g.tread(way))).toBeGreaterThan(0); // another road that is there already
  expect(changed((w) => { for (const k of Object.keys(w.meta.tiles)) w.meta.tiles[k] = 'other'; })).toBeGreaterThan(0);
});
