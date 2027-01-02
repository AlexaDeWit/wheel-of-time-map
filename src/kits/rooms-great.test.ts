// What only great buildings need: vaults, ramps, courts, round heads on doors, and rooms in groups.
import { describe, expect, it } from 'vitest';
import kit from './tar-valon';
import { ceilingAt, EYE, footing, roomAt, spell, type Finish, type Inside } from './rooms';
import { drawRooms } from './rooms-drawn';

const stone: Finish = { mat: 'whitestone' };
const room = (id: string, x: [number, number], z: [number, number], y: [number, number]) => ({ id, name: id, x, z, y, floor: stone, walls: stone, ceiling: stone });
const inside: Inside = {
  says: [], turns: [2000, 5000],
  build(r, now) {
    r.room({ ...room('nave', [-10, 10], [-30, 0], [0, 12]), part: 'a', vault: { rise: 10, along: 'z' }, spot: [0, -4, Math.PI] });
    r.room({ ...room('court', [-10, 10], [-60, -31], [0, 20]), part: 'b', sky: true });
    r.room({ ...room('upper', [11, 30], [-60, -31], [8, 18]), part: 'c', vault: { rise: 5 } });
    r.room({ ...room('far', [31, 50], [-60, -31], [8, 18]), part: 'd' });
    r.door({ at: [0, 1], turn: 0, w: 6, h: 9, y: 0, out: 2, mat: 'whitestone', stands: 90 });
    r.door({ at: [0, -30.5], turn: 0, w: 6, h: 9, y: 0, mat: 'whitestone', arch: 3 });
    r.door({ at: [10.5, -56], turn: -Math.PI / 2, w: 5, h: 8, y: 8, mat: 'whitestone' });
    r.door({ at: [30.5, -45], turn: -Math.PI / 2, w: 5, h: 8, y: 8, mat: 'whitestone' });
    r.climb({ x: [4, 10], z: [-52, -34], y: [0, 8], up: '-z', mat: 'whitestone', smooth: true, rails: [true, false] });
    r.climb({ x: [4, 10], z: [-60, -52], y: [8, 8], up: '+x', mat: 'whitestone', smooth: true, unseen: true });
    if (now >= 2000) r.on('nave').put('plinth', 'whitestone', 6, 0, -10);
  },
};
const draw = (now: number) => { const steps = drawRooms(kit, { name: 'x', inside }, now); for (;;) { const s = steps.next(); if (s.done) return s.value; } };

describe('a great building', () => {
  const drawn = draw(0), { plan } = drawn, by = (id: string) => plan.rooms.find((r) => r.id === id)!;
  it('has room under its vaults, and the sky over its courts', () => {
    expect(ceilingAt(by('nave'), 0, -10)).toBeCloseTo(22); expect(ceilingAt(by('nave'), 10, -10)).toBeCloseTo(12); expect(ceilingAt(by('nave'), 0, -29)).toBeCloseTo(22);
    expect(ceilingAt(by('upper'), 20.5, -45.5)).toBeCloseTo(23); expect(ceilingAt(by('court'), 0, -45)).toBe(Infinity);
    expect(roomAt(plan, 0, -10, 20)?.id).toBe('nave'); expect(roomAt(plan, 9.5, -10, 20)).toBeUndefined(); expect(roomAt(plan, 0, -45, 30)).toBeUndefined();
  });
  it('can be walked up by a ramp, whose rail keeps one on it', () => {
    let floor = 0;
    for (let z = -33; z > -56; z -= 0.5) { const f = footing(plan, 7, z, floor + EYE)!; expect(f.free, `at ${z}`).toBe(true); floor = f.floor; }
    expect(floor).toBe(8);
    for (let x = 7; x < 20; x += 0.5) { const f = footing(plan, x, -56, floor + EYE)!; expect(f.free, `at ${x}`).toBe(true); floor = f.floor; }
    expect(footing(plan, 4.4, -46, 5.3 + EYE)?.free).toBe(false);
    expect(footing(plan, 0, -56, 8 + EYE)?.free, 'nobody steps off its edge').toBe(false);
  });
  it('draws only what lies within two doors', () => { expect(plan.sees.a.sort()).toEqual(['a', 'b', 'c']); expect(plan.sees.d.sort()).toEqual(['b', 'c', 'd']); });
  it('keeps what its doors, its list and its dates need', () => {
    expect(drawn.gates[0].stands).toBe(90); expect(by('nave').spot).toEqual([0, -4, Math.PI]); expect(by('court').spot).toBeUndefined();
    expect(drawn.spell).toEqual([-Infinity, 2000]); expect(spell(inside, 3000)).toEqual([2000, 5000]); expect(draw(3000).skins.reduce((n, s) => n + s.at.length, 0)).toBeGreaterThan(drawn.skins.reduce((n, s) => n + s.at.length, 0));
  });
});
