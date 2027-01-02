import { Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ctx, StylePack } from '../../contracts';
import type { Open } from '../../core/rooms';
import { POINT, type Somebody } from '../../kits/rooms-people';
import type { Person } from '../../people/crowd';
import { story } from '../../story/date';
import { at } from '../../story/when';
import { Household } from './people';

const there: Person[] = [];
vi.mock('../../people/dresser', () => ({ dressed: async () => ({ models: [{ id: 'tear/servant' }, { id: 'tear/lord' }], bones: {} }) }));
vi.mock('../townsfolk/wardrobe', async () => {
  const { somebody } = await import('../../people/cast'), { allFolk } = await import('../../people/folk'), moves = await import('../../people/moves');
  class Crowd { at = new Vector3(); async model() {} add(p: Person) { there.push(p); return p; } update() {} hide() {} dispose() {} }
  return { ...moves, somebody, allFolk, Crowd, clothOf: async () => ({}), shift: (p: Person, move: number, pace: number) => { p.move = move; p.pace = pace; } };
});
const one = (points: [number, number][], more: Partial<Somebody> = {}): Somebody => ({
  look: 'tear/servant', does: points.length > 1 ? 'walk' : 'stand', turn: 0, seed: 5, rests: [], parts: points.map(() => 'hall'), ...more,
  at: Float32Array.from(points.flatMap(([x, z]) => { const p = Array<number>(POINT).fill(0); p[0] = x; p[2] = z; p[3] = 0.5; return p; })),
});
const row = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [0, i * 2]);
async function home(people: Somebody[], sun = { y: 1 }) {
  there.length = 0;
  const open = { people: [] } as unknown as Open, ctx = { camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } }, style: { id: 'x', uniforms: { uWheelDir: { value: sun } } } } as unknown as Ctx;
  const h = new Household(people, 0, ctx, open);
  h.dress({ id: 'x' } as StylePack);
  await vi.waitFor(() => expect(open.peopled).toBe(true));
  const go = (seconds: number, eye: [number, number, number] | null = [90, 5.5, 90], each = () => {}, near = ['hall']) => { for (let i = 0; i < seconds * 30; i++) { h.update(1 / 30, new Vector3(), near, eye); each(); } };
  return { h, open, go, sun };
}
afterEach(() => { vi.restoreAllMocks(); });

describe('people in rooms', () => {
  it('go their way and back, rest at its ends, and never leap', async () => {
    const { open, go } = await home([one(row(12), { rests: [[11, 2]] })]);
    let was = -1, least = 99, most = -1, still = 0;
    go(40, undefined, () => { const { z } = open.people[0]; if (was >= 0) { expect(Math.abs(z - was)).toBeLessThan(0.35); if (z === was && z > 21.9) still++; } was = z; least = Math.min(least, z); most = Math.max(most, z); });
    expect(least).toBeCloseTo(0, 1); expect(most).toBeCloseTo(22, 1); expect(still).toBeGreaterThan(30);
  });
  it('stop before a visitor, and turn back when nobody lets them by', async () => {
    const { open, go } = await home([one(row(12))]);
    let near = 99, least = 99;
    for (let i = 0; i < 400 && !(open.people[0]?.z < 12); i++) go(0.1);
    go(30, [0, 5.5, 21], () => { const { z } = open.people[0]; near = Math.min(near, 21 - z); least = Math.min(least, z); });
    expect(near).toBeGreaterThan(3.5); expect(least).toBeLessThan(1);
  });
  it('are only there in the parts that are drawn, and in their own days', async () => {
    const { open, go } = await home([one([[0, 0]]), one([[4, 0]], { when: 'stone-card-game' }), one([[8, 0]], { parts: ['cellar'] })]);
    go(0.1); expect(open.people.map((p) => p.x)).toEqual([0]);
    go(0.1, undefined, undefined, ['cellar']); expect(open.people.map((p) => p.x)).toEqual([8]);
    vi.spyOn(story, 'now', 'get').mockReturnValue(at('TSR', 5)); go(0.1); expect(open.people.map((p) => p.x)).toEqual([0, 4]);
  });
  it('come and go by the hour where nobody sees it', async () => {
    const { open, go, sun } = await home([one([[0, -10]], { hours: 'day' }), one([[0, 40]], { hours: 'night' })]);
    go(0.1, [0, 5.5, 0]); expect(open.people.map((p) => p.z)).toEqual([-10]); // the camera looks along -z
    sun.y = -1; go(0.1, [0, 5.5, 0]); expect(open.people.map((p) => p.z)).toEqual([-10, 40]);
    go(0.1, [0, 5.5, -30]); expect(open.people.map((p) => p.z)).toEqual([40]);
  });
  it('go along with somebody: as far behind and beside them all the way, and stopping when they do', async () => {
    const loop = (corners: [number, number][], more: Partial<Somebody>) => {
      const points: [number, number][] = [], turns: number[] = [];
      [...corners, corners[0]].forEach(([x, z], k, all) => {
        if (k) { const [px, pz] = all[k - 1], n = Math.round(Math.hypot(x - px, z - pz) / 2); for (let j = 1; j < n; j++) points.push([px + ((x - px) * j) / n, pz + ((z - pz) * j) / n]); }
        turns.push(points.length); points.push([x, z]);
      });
      return one(points, { round: true, turns, ...more });
    };
    const first = loop([[0, 0], [0, 60], [12, 60], [12, 0]], { rests: [[30, 3]] }), { open, go } = await home([first, loop([[2, 2], [2, 58], [10, 58], [10, 2]], { after: { who: 0, behind: 5 } })]);
    let was: number[] = [], apart: number[] = [], beside = 0;
    const see = () => {
      const [a, b] = open.people; if (was.length) expect(Math.hypot(b.x - was[0], b.z - was[1])).toBeLessThan(0.5);
      was = [b.x, b.z]; apart.push(Math.hypot(a.x - b.x, a.z - b.z));
      if (a.x === 0 && a.z > 12 && a.z < 55) { expect(b.x).toBeCloseTo(2, 3); expect(a.z - b.z).toBeGreaterThan(3); expect(a.z - b.z).toBeLessThan(7); beside++; }
    };
    go(80, undefined, see); expect(beside).toBeGreaterThan(100); expect(Math.max(...apart)).toBeLessThan(9); expect(Math.min(...apart)).toBeGreaterThan(1.5);
    // A visitor who stands before either of them holds up both.
    for (let i = 0; i < 2000 && !(open.people[0].x === 0 && open.people[0].z > 20 && open.people[0].z < 24); i++) go(0.05);
    go(20, [0, 5.5, 40], () => { expect(open.people[0].z).toBeLessThan(37); }); const where = open.people.map((p) => p.z); go(3, [0, 5.5, 40]); expect(open.people.map((p) => p.z)).toEqual(where);
  });
});
