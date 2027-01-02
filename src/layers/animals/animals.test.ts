import { describe, expect, it } from 'vitest';
import { beatOf, living, dyeOf } from '../../kits/beasts/living';
import { beastOf, beasts } from '../../kits/beasts/list';
import { MOMENTS } from '../../people/rig';
import { seeded } from '../settlements/random';
import { homes } from './homes';
import { gather, live, rowOf } from './mind';

it('has a cloth for every coat', () => { for (const b of beasts) for (const c of [...b.coats, ...Object.values(b.also ?? {}).map((a) => a.paint)]) expect(() => dyeOf(c), b.id).not.toThrow(); });

describe.each(homes.map((h) => [`${h.beast} of ${h.at}, ${h.many}`, h] as const))('%s', (_, home) => {
  const beast = beastOf(home.beast), life = living(beast, [...Object.keys(home.habits), ...Object.keys(home.night)], home.bare), { count, table } = life.bones;
  it('goes into each thing and out of it without a jump', () => {
    const pose = (row: number, m: number) => table.subarray((row * MOMENTS + m) * count * 12, (row * MOMENTS + m + 1) * count * 12), off = (a: Float32Array, b: Float32Array) => a.reduce((w, v, i) => Math.max(w, Math.abs(v - b[i])), 0);
    // As the card reads it: between one moment and the next, which comes round after the last.
    const seen = (row: number, beat: number) => { const m = (beat % 1) * MOMENTS, i = Math.floor(m), a = pose(row, i), b = pose(row, (i + 1) % MOMENTS); return a.map((v, k) => v + (b[k] - v) * (m - i)); };
    for (const act of Object.values(life.acts)) if (act.in !== act.round) for (const way of [act.in, act.out]) {
      let was = seen(way.row, beatOf(0, false)), most = 0;
      const all = off(seen(way.row, beatOf(0, false)), seen(way.row, beatOf(0.999, false)));
      for (let k = 1; k <= 200; k++) { const now = seen(way.row, beatOf(k / 200, false)); most = Math.max(most, off(now, was)); was = now; }
      expect(most).toBeLessThan(Math.max(0.01, all * 0.05));
    }
    const still = pose(life.acts.stand.round.row, 0);
    for (const act of Object.values(life.acts)) if (act.in !== act.round) {
      expect(off(pose(act.in.row, 0), still)).toBeLessThan(1e-5); expect(off(pose(act.in.row, MOMENTS - 1), pose(act.round.row, 0))).toBeLessThan(1e-5);
      expect(off(pose(act.out.row, 0), pose(act.round.row, 0))).toBeLessThan(1e-5); expect(off(pose(act.out.row, MOMENTS - 1), still)).toBeLessThan(1e-5);
    }
  });
  it('keeps to its ground, apart from each other, and does all it does', () => {
    const { patch, gap, habits, night } = home, h = gather(home.many, { patch, gap, habits, night, acts: life.acts, rng: seeded(5) }), did = new Set<string>(), fast = (life.acts.walk.round.stride / life.acts.walk.round.seconds) * 1.1;
    expect(h.animals.length).toBeGreaterThan(home.many * 0.85);
    let near = Infinity;
    for (let s = 0; s < 1200 * 20; s++) {
      const was = h.animals.map((a) => [a.x, a.z, a.beat, rowOf(h, a).row, a.yaw]);
      live(h, 0.05);
      h.animals.forEach((a, i) => {
        if (Math.hypot(a.x - was[i][0], a.z - was[i][1]) > fast * 0.05 || Math.abs(a.yaw - was[i][4]) > 0.06) throw new Error('It jumps');
        if (rowOf(h, a).row !== was[i][3] && a.beat > 0.5) throw new Error('It changes in the middle of a round');
        did.add(a.act);
      });
      if (s % 20 === 0) h.animals.forEach((a, i) => { expect(patch.free(a.x, a.z)).toBe(true); for (const o of h.animals.slice(i + 1)) near = Math.min(near, Math.hypot(a.x - o.x, a.z - o.z)); });
    }
    expect(near).toBeGreaterThan(gap * 0.49);
    expect([...did].sort()).toEqual(Object.keys(habits).sort());
    for (let s = 0; s < 600 * 20; s++) live(h, 0.05, true);
    if (night.lie && home.many > 5) expect(h.animals.filter((a) => a.act === 'lie').length).toBeGreaterThan(h.animals.length / 2);
  });
});
