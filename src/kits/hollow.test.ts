import { expect, it } from 'vitest';
import { shape } from '../layers/settlements/shapes';
import { allKits } from './all';
import { burnt } from './burnt';
import type { CultureKit, Placed } from './format';
import { BELOW, facesOf, hollow, ROUND } from './hollow';
import { lane, quartersOf, raiseBuilding } from './plots';
import { DECAYS, ruin } from './ruin';
import { modelled } from './shapes';

// A wall without an end or a roof without an underside looks fine from the front, and from behind one looks straight through it.
/** Leaves are open on purpose, and so is the trunk that ends among them. */
const LEAVES = /:(wild-crown|wild-trunk|wild-great-sprays|crown-bloom|blossoms|trefoil-leaves)/;
/** Square feet that may show, and rather more where stones lie broken. */
const SLIT = 3, RUBBLE = 40;
/** Slivers that were looked at and left: both sides of a flag, and ledges high on giant things. */
const LEFT = /:(banner-|bridge-arch|terrace-lace|pavilion-stripes|wild-portal-lying|stall)/;
/** One view in `n`, in turn, and one from the street for what is whole, so that a few buildings together are seen from every side. */
const some = (i: number, n: number, street: boolean) => [...ROUND.filter((_, v) => v % n === i % n), ...(street ? [BELOW[i % BELOW.length]] : [])];

const open: string[] = [];
function look(name: string, parts: readonly Placed[], most: number, i: number, sides: { n: number; cells: number }) {
  const solid = parts.filter((p) => !LEAVES.test(p.shape));
  for (const plain of [false, true]) {
    const h = hollow(facesOf(solid, plain), { cells: sides.cells, views: some(i + (plain ? 1 : 0), sides.n, most === SLIT) });
    if (!h.parts.length) continue;
    const worst = solid[h.parts[0][0]].shape;
    if (h.area > most && !LEFT.test(worst)) open.push(`${name}${plain ? ' from afar' : ''}: ${h.area.toFixed(1)} square feet of ${worst}, near ${h.at.map((v) => v.toFixed(0))}, seen from turn ${h.turn.toFixed(2)}`);
  }
}
/** Kits are numbered as they came, and the number picks the sides a kit is seen from. Put a new kit's id at the end, or all after it in the
 *  alphabet are seen from other sides and old slits come up that are not yours. */
const LAST = ['camp-sisters', 'camp-perrin', 'camp-shaido', 'camp-siege'];
const each = (what: (kit: CultureKit, i: number) => void) => { open.length = 0; let i = 0; for (const kit of [...allKits.filter((k) => !LAST.includes(k.id)), ...LAST.map((id) => allKits.find((k) => k.id === id)!)]) what(kit, i++); return open; };

it('shows no building from the inside, whichever side one stands on', () => {
  expect(each((kit, k) => {
    kit.buildings.forEach((b, i) => look(`${kit.id}/${b.id}`, raiseBuilding(kit, b), SLIT, i + k, { n: 3, cells: 400 }));
    quartersOf(kit).forEach((q, i) => look(`a lane of ${kit.id}, ${q}`, lane(kit, 200, 7, q), SLIT, i + k, { n: 4, cells: 400 }));
  })).toEqual([]);
}, 240_000);
it('draws both slopes of a roof out to the board at its end', () => {
  // An end is one shape for the left and, turned round, for the right. Thatch once stopped a foot short of its gable on one side.
  const short: string[] = [];
  for (const kit of allKits) for (const [name, form] of Object.entries(kit.parts)) if (name.endsWith('-end')) for (const make of [form.fine, form.plain]) if (make !== 'bare') {
    const { pos } = modelled(make), to = [-Infinity, -Infinity]; // how far right the front slope comes, and the back one
    for (let i = 0; i < pos.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.slice(i, i + 9), up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), side = az + bz + cz;
      if (up > 0.2 && Math.abs(side) > 0.36 * form.size[2] && ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) * side > 0) to[side > 0 ? 0 : 1] = Math.max(to[side > 0 ? 0 : 1], ax, bx, cx);
    }
    if (Number.isFinite(to[0] + to[1]) && Math.abs(to[0] - to[1]) > 0.15) short.push(`${kit.id}:${name} reaches ${to.map((v) => v.toFixed(1)).join(' in front and ')} behind`);
  }
  expect(short).toEqual([]);
});
it('gives a back to what is left of a building', () => {
  expect(each((kit, k) => kit.buildings.forEach((b, i) => {
    if (kit.borrows) return;
    const whole = raiseBuilding(kit, b), state = DECAYS[(i + k) % 3];
    look(`${kit.id}/${b.id}, ${state}`, ruin(kit, whole, state), RUBBLE, i + k, { n: 4, cells: 200 });
    if (i % 3 === 0) look(`${kit.id}/${b.id}, burned`, burnt(whole), RUBBLE, i + k, { n: 4, cells: 200 });
  }))).toEqual([]);
}, 240_000);
it('closes the plain shapes of the towns', () => {
  for (const name of ['block', 'gable', 'hip', 'tower', 'dome', 'rampart', 'bridge', 'logs', 'wheel'] as const) expect(hollow({ pos: shape(name).getAttribute('position').array }, { thin: 0.01, cells: 80 }).area, name).toBeLessThan(0.01);
});
