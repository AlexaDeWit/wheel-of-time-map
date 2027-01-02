import { expect, it } from 'vitest';

/** Layers that put things into the picture and let the camera through them, and why. A new layer either reports what it stands up (laySolids in
 *  core/solids.ts) or goes on this list. */
const LETS_THROUGH: Record<string, string> = {
  terrain: 'is the ground', water: 'is water', sky: 'is light and smoke', fog: 'is air', season: 'is rain and snow',
  undergrowth: 'is grass and crops', blight: 'is leaves, lights and wings', rooms: 'has its own rules: src/flight/indoors.ts',
  traffic: 'moves, and nobody is pushed by what moves', townsfolk: 'moves', animals: 'moves', falme: 'moves',
};
it('has every layer say whether what it draws is solid', () => {
  const files = import.meta.glob<string>('./*/**/*.ts', { eager: true, query: '?raw', import: 'default' }), draws = new Set<string>(), solid = new Set<string>();
  for (const [path, text] of Object.entries(files)) {
    if (path.includes('.test.')) continue;
    const layer = path.split('/')[1];
    if (/scene\.add\(/.test(text)) draws.add(layer);
    if (/laySolids\(/.test(text)) solid.add(layer);
  }
  expect([...solid].sort()).toEqual(['farmland', 'landmarks', 'roads', 'settlements', 'vegetation']);
  expect([...draws].filter((l) => !solid.has(l) && !(l in LETS_THROUGH))).toEqual([]);
});
