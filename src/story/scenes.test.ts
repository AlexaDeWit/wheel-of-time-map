import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { raiseBuilding } from '../kits/plots';
import { allKits } from '../kits/found';
import { deckOf } from '../layers/settlements/decks';
import { planTown } from '../layers/settlements/plan';
import { Walkable, walkOf } from '../layers/settlements/spot';
import type { Place } from '../contracts';
import { ELAYNES_TREE, inCaemlyn, RANDS_SEAT, TOP } from '../kits/andor/palace-hill';
import { limitFor } from './date';
import { headingOf, isTold, SCENES, scenesAt } from './scenes';
import { at, dateOf, START } from './when';

it('marks scenes in places of the map, and never before their chapter', () => {
  const ids = new Set((places as { id: string }[]).map((p) => p.id));
  for (const s of SCENES) {
    expect(ids, s.id).toContain(s.place);
    expect(s.src.every(({ book, ch }) => dateOf(book, ch)! <= s.from), s.id).toBe(true);
    expect(s.from, s.id).toBeGreaterThan(START);
    expect(isTold(s, limitFor(null)), s.id).toBe(false); // no book is open
    expect(s.reach, s.id).toBeLessThan(600); // quiet: only for who is there
  }
  expect(scenesAt('caemlyn', at('EotW', 39))).toEqual([]);
  expect(scenesAt('caemlyn', at('EotW', 40)).map((s) => s.id)).toEqual(['rand-meets-elayne']);
});

it('puts Rand and his visitor on the grass inside the garden wall, by the tree', () => {
  const caemlyn = (places as unknown as Place[]).find((p) => p.id === 'caemlyn')!, town = planTown(caemlyn, { roads: [-3.05, -2.52, -1.29, 0.06], blocked: () => false }), walls = new Walkable(walkOf(town));
  const scene = SCENES.find((s) => s.id === 'rand-meets-elayne')!, { ft } = deckOf('caemlyn')!, near = (shape: string, [x, z]: readonly [number, number]) => Math.min(...[...town.parts, ...town.details].filter((p) => p.shape === `andor:${shape}`).map((p) => Math.hypot(p.x - x, p.z - z)));
  for (const p of [scene.spot, scene.stand]) { expect(ft(...p)).toBe(TOP); expect(walls.solid(...p, 5)).toBe(false); }
  expect(near('climb-trunk', inCaemlyn(ELAYNES_TREE))).toBeLessThan(1); // as the town has turned it
  expect(near('climb-trunk', scene.spot)).toBeLessThan(12);
  expect(near('cliff-wall', inCaemlyn(RANDS_SEAT))).toBeLessThan(10);
  expect(near('stone-bench', scene.spot)).toBeLessThan(25);
  // The wall and the trunk stop one who walks, and the street below the hill is as low as ever.
  expect(walls.solid(...inCaemlyn(RANDS_SEAT))).toBe(true); expect(walls.solid(...inCaemlyn(ELAYNES_TREE))).toBe(true);
  expect(ft(640, -560)).toBe(0);
  expect(headingOf(scene)).toBeGreaterThan(300); // north, and a little west
});

it('keeps the garden round that spot clear of other trees', () => {
  const kit = allKits.find((k) => k.id === 'andor')!, parts = raiseBuilding(kit, kit.buildings.find((b) => b.id === 'royal-palace-caemlyn')!), trunk = parts.find((p) => p.shape === 'andor:climb-trunk')!;
  expect(parts.filter((p) => p.shape.startsWith('tree-') && Math.hypot(p.x - trunk.x, p.z - trunk.z) < 18)).toEqual([]);
});
