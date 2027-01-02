// Backs of houses to look at in the gallery: three houses of one people side by side, with their yards. None of them
// stands for one place on the map.
import andor from '../andor';
import altaran from '../altaran';
import cairhien from '../cairhien';
import type { Building, CultureKit, Raise } from '../format';
import { stand } from '../format';
import { plotFor, raiseHouse } from '../plots';
import shienar from '../shienar';
import tear from '../tear';
import twoRivers from '../two-rivers';
import { behind } from './behind';
import { READ, waysOf } from './who';
import { wing } from './wing';

const DEEP = 46;
function backs(b: Raise, kit: CultureKit, houses: readonly string[]) {
  // Seen from behind, so the street is at the far side.
  const all = houses.map((id, i) => { const house = kit.houses.find((h) => h.id === id)!, seed = Math.floor(b.rng() * 1e6) + i; return { house, seed, plot: plotFor(house, seed) }; }), wide = all.reduce((s, h) => s + h.plot.w + 6, 0);
  let x = -wide / 2;
  for (const [i, { house, seed, plot }] of all.entries()) {
    const parts = raiseHouse(kit, house, plot, seed), w = plot.w + 6, grown = wing(kit, parts, plot, DEEP, seed + 1), yard = b.from(x + w / 2, 0, plot.deep / 2, Math.PI);
    b.parts.push(...stand([...parts, ...grown.parts], x + w / 2, 0, Math.PI));
    const tree = behind(yard, { w, deep: DEEP, ways: waysOf(kit.id), grows: (['beds', 'grass', 'earth'] as const)[i % 3], body: plot.body, roof: plot.roof, sides: { left: i === all.length - 1, right: true, back: true }, taken: grown.taken });
    if (tree) yard.tree(tree.x, tree.z, tree.wide, { kind: 'fruit' });
    x += w;
  }
}
const scene = (id: string, name: string, kit: CultureKit, houses: readonly string[]): Building => ({
  id: `yards-${id}`, name, place: null, ground: [190, 170], sign: null,
  says: [{ what: 'Privies, hens, washing and kitchen beds stand behind the houses, and some houses have grown a wing into the yard.', basis: 'history', read: [READ], why: 'The books tell of streets and inns and seldom look over a garden wall. Real towns of this size kept their yards so.' }],
  build: (b) => backs(b, kit, houses),
});
export const scenes: Building[] = [
  scene('two-rivers', 'Back yards in the Two Rivers', twoRivers, ['whitewashed', 'timbered', 'boarded']), scene('andor', 'Back yards in Andor', andor, ['caemlyn-house', 'tall-cottage', 'baerlon-house']),
  scene('cairhien', 'Back yards in Cairhien', cairhien, ['slated-house', 'flat-house', 'plank-house']), scene('altara', 'Back yards in Ebou Dar', altaran, ['ebou-dar-house', 'circle-house-ebou-dar', 'ebou-dar-shop']),
  scene('tear', 'Back yards in Tear', tear, ['wooden-house', 'row-house', 'stone-house']), scene('shienar', 'Back yards in Shienar', shienar, ['stone-house', 'board-house', 'shop']),
];
