import { expect, it } from 'vitest';
import { shape } from '../layers/settlements/shapes';
import { allKits } from './all';
import { burnt } from './burnt';
import type { CultureKit, Placed } from './format';
import { facesOf, hollow, ROUND } from './hollow';
import { lane, quartersOf, raiseBuilding } from './plots';
import { DECAYS, ruin } from './ruin';

// A wall without an end or a roof without an underside looks fine from the front, and from behind one looks straight through it.
/** Leaves are open on purpose, and so is the trunk that ends among them. */
const LEAVES = /:(wild-crown|wild-trunk|wild-great-sprays|crown-bloom|blossoms)/;
/** Square feet that may show, and rather more where stones lie broken. */
const SLIT = 3, RUBBLE = 40;
/** Slivers that were looked at and left: both sides of a flag, and ledges high on giant things. */
const LEFT = /:(banner-|bridge-arch|wild-portal-lying|stall)/;
/** One view in `n`, in turn, so that a few buildings together are seen from every side. */
const some = (i: number, n: number) => ROUND.filter((_, v) => v % n === i % n);

const open: string[] = [];
function look(name: string, parts: readonly Placed[], most: number, i: number, sides: { n: number; cells: number }) {
  const solid = parts.filter((p) => !LEAVES.test(p.shape));
  for (const plain of [false, true]) {
    const h = hollow(facesOf(solid, plain), { cells: sides.cells, views: some(i + (plain ? 1 : 0), sides.n) });
    if (!h.parts.length) continue;
    const worst = solid[h.parts[0][0]].shape;
    if (h.area > most && !LEFT.test(worst)) open.push(`${name}${plain ? ' from afar' : ''}: ${h.area.toFixed(1)} square feet of ${worst}, near ${h.at.map((v) => v.toFixed(0))}, seen from turn ${h.turn.toFixed(2)}`);
  }
}
const each = (what: (kit: CultureKit, i: number) => void) => { open.length = 0; let i = 0; for (const kit of allKits) what(kit, i++); return open; };

it('shows no building from the inside, whichever side one stands on', () => {
  expect(each((kit, k) => {
    kit.buildings.forEach((b, i) => look(`${kit.id}/${b.id}`, raiseBuilding(kit, b), SLIT, i + k, { n: 3, cells: 400 }));
    quartersOf(kit).forEach((q, i) => look(`a lane of ${kit.id}, ${q}`, lane(kit, 200, 7, q), SLIT, i + k, { n: 4, cells: 400 }));
  })).toEqual([]);
}, 120_000);
it('gives a back to what is left of a building', () => {
  expect(each((kit, k) => kit.buildings.forEach((b, i) => {
    const whole = raiseBuilding(kit, b), state = DECAYS[(i + k) % 3];
    look(`${kit.id}/${b.id}, ${state}`, ruin(kit, whole, state), RUBBLE, i + k, { n: 4, cells: 200 });
    if (i % 3 === 0) look(`${kit.id}/${b.id}, burned`, burnt(whole), RUBBLE, i + k, { n: 4, cells: 200 });
  }))).toEqual([]);
}, 120_000);
it('closes the plain shapes of the towns', () => {
  for (const name of ['block', 'gable', 'hip', 'tower', 'dome', 'rampart', 'bridge', 'logs', 'wheel'] as const) expect(hollow({ pos: shape(name).getAttribute('position').array }, { thin: 0.01, cells: 80 }).area, name).toBeLessThan(0.01);
});
