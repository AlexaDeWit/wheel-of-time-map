// What every animal has to keep to, so that it can be moved by a shader and doesn't skate, sink or fall apart.
import { describe, expect, it } from 'vitest';
import { flesh } from './beast';
import { beasts } from './list';
import { bend, carried, posed } from './rig';

it('has a name of its own for each', () => { expect(new Set(beasts.map((b) => b.id)).size).toBe(beasts.length); });

describe.each(beasts.map((b) => [b.id, b] as const))('%s', (_, beast) => {
  const { bones, gaits } = beast, skins = ['', ...Object.keys(beast.also ?? {})].map((p) => flesh(beast, true, p)), by = (n: string) => bones.findIndex((b) => b.name === n);
  it('has a skeleton small enough for a shader, parents first', () => {
    expect(bones.length).toBeLessThanOrEqual(32);
    bones.forEach((b, i) => { expect(b.parent).toBeLessThan(i); expect(b.at.every(Number.isFinite)).toBe(true); });
    expect(bones.filter((b) => b.parent < 0)).toHaveLength(1);
  });
  it('has only bones that are there in its gaits, and poses that it can take', () => {
    for (const g of gaits) for (const n of [...Object.keys(g.at(0.3).turns), ...(g.at(0.3).gone ?? [])]) expect(by(n), `${g.id}: ${n}`).toBeGreaterThanOrEqual(0);
    for (const [, gait] of beast.poses) expect(gaits.map((g) => g.id)).toContain(gait);
  });
  it.each(gaits.map((g) => [g.id, g] as const))('can %s round and round, and stays on the ground', (id, g) => {
    const first = bend(bones, g.at(0)).flat(), last = bend(bones, g.at(1)).flat();
    first.forEach((v, i) => expect(Math.abs(v - last[i])).toBeLessThan(1e-6));
    if (beast.id === 'dolphin' || ['fly', 'glide', 'ride'].includes(id)) return;
    for (const t of [0, 0.2, 0.45, 0.7]) {
      const m = bend(bones, g.at(t)); let low = Infinity;
      for (const at of skins.map((f) => posed(f, m))) for (let i = 1; i < at.length; i += 3) low = Math.min(low, at[i]);
      expect(Number.isFinite(low)).toBe(true);
      expect(low, `at ${t}`).toBeGreaterThan(-0.1 * beast.high - 0.06);
      if (id !== 'gallop' && id !== 'leap' && id !== 'run' && id !== 'trot') expect(low, `at ${t}`).toBeLessThan(0.08 * beast.high + 0.05);
    }
  });
  it('does not skate: a foot that is down goes back as fast as the ground', () => {
    for (const g of gaits.filter((q) => q.stride > 0 && ['walk', 'trot'].includes(q.id))) for (const name of ['hind-toeL', 'fore-toeL']) {
      const i = by(name); if (i < 0) continue;
      const at = (t: number) => carried(bend(bones, g.at(t))[i], bones[i].at), h = 1e-3; let down = 0;
      for (let t = 0; t < 1; t += 0.05) { const a = at(t), b = at(t + h); if (Math.abs(a[1] - bones[i].at[1]) < 0.02 * beast.high && Math.abs((a[2] - b[2]) / h / g.stride - 1) < 0.1) down++; }
      expect(down, `${g.id} ${name}`).toBeGreaterThanOrEqual(7); // of 20: such feet are down for 0.45 of a round and more, and the heel comes up early
    }
  });
  it('tells its readers what is from the books, in few words', () => {
    expect(beast.says.length).toBeGreaterThan(0);
    for (const s of beast.says) { expect(s.what.split(/\s+/).length).toBeLessThan(60); if (s.basis === 'book' || s.basis === 'inferred') expect(s.src?.length, s.what).toBeGreaterThan(0); if (s.basis !== 'book') expect(s.why, s.what).toBeTruthy(); }
  });
  it('carries a rider on its back, if it has a seat', () => {
    const { seat } = beast; if (!seat) return;
    expect(by(seat.bone)).toBeGreaterThanOrEqual(0);
    expect(seat.foot[1]).toBeGreaterThan(0.5); expect(seat.foot[1]).toBeLessThan(seat.at[1]); expect(seat.foot[0]).toBeGreaterThan(0);
  });
});
