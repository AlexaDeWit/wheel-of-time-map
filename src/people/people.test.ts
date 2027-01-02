import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { humanBones, modelOf, somebody } from './cast';
import { DYES, SLOTS, type Cloth } from './dyes';
import { allFolk } from './folk';
import { B, BONES, FRAMES, measures, type Frame } from './human';
import { MOVES, gripOf, placeOf, strideOf, walks, type MoveName } from './moves';
import { MOMENTS, type V } from './rig';
import type { Skin } from './shape';
import { alike, meet } from '../kits/flicker';

/** The most triangles that a figure may have, close by, across a street and from afar. */
const MOST = [10_200, 2400, 500];
const { table } = humanBones();
/** Where a bone takes a point, as the card works it out. */
const moved = (frame: Frame, move: MoveName, i: number, bone: number, [x, y, z]: V): V => {
  const o = ((placeOf(frame, move) * MOMENTS + (i % MOMENTS)) * BONES + bone) * 12;
  return [0, 4, 8].map((r) => table[o + r] * x + table[o + r + 1] * y + table[o + r + 2] * z + table[o + r + 3]) as unknown as V;
};
const posed = (skin: Skin, frame: Frame, move: MoveName, i: number): V[] => Array.from({ length: skin.pos.length / 3 }, (_, c) => {
  const p = [...skin.pos.subarray(c * 3, c * 3 + 3)] as unknown as V, out = [0, 0, 0];
  for (let k = 0; k < 4; k++) { const w = skin.shares[c * 4 + k]; if (w) moved(frame, move, i, skin.bones[c * 4 + k], p).forEach((v, j) => (out[j] += v * w)); }
  return out as unknown as V;
});
/** Where two cloths of a figure lie in one plane and would flicker, held as a movement has them. Ten times as large as life, as
 *  meet() leaves out what is small on a building. */
const fights = (skin: Skin, frame: Frame, move: MoveName, i: number): string[] => {
  const at = posed(skin, frame, move, i), pos = [...skin.index].flatMap((c) => at[c].map((v) => v * 10)), paint = (k: number) => [...skin.index].map((c) => skin.paint[c * 2 + k]), dye = paint(0), found: string[] = [];
  meet(pos, alike(paint(1), dye), (s, t, on) => found.push(`${SLOTS[dye[s * 3]] ?? DYES[dye[s * 3] - SLOTS.length]} and ${SLOTS[dye[t * 3]] ?? DYES[dye[t * 3] - SLOTS.length]} at ${on.at.map((v) => (v / 10).toFixed(2))}`));
  return found;
};
const soles = (frame: Frame, move: MoveName, i: number) => ([[B.footL, 1], [B.footR, -1]] as const).map(([b, k]) => {
  const { tall: T, hips } = measures[frame];
  return [-0.03, 0.085].map((z) => moved(frame, move, i, b, [k * hips * T, 0, z * T]));
});

describe('movements', () => {
  it.each(FRAMES)('keep the feet of a %s on the ground', (frame) => {
    for (const move of MOVES) if (move !== 'ride') for (let i = 0; i < MOMENTS; i++) {
      const low = Math.min(...soles(frame, move, i).flat().map((p) => p[1]));
      expect(Math.abs(low), `${move} ${i}`).toBeLessThan(0.06);
    }
  });
  it.each(FRAMES)('let no foot of a %s slide while it is down', (frame) => {
    const T = measures[frame].tall, each = strideOf(frame, T) / MOMENTS;
    for (const move of MOVES.filter(walks)) for (let i = 3; i < 8; i++) { // flat on the ground
      const [a] = soles(frame, move, i), [b] = soles(frame, move, i + 1);
      expect(a[0][2] - b[0][2], `${move} ${i}`).toBeCloseTo(each, 2);
    }
  });
  it('bring the hands to the slope of a washing tank, and to the crank of a well', () => {
    // As atWell() in townsfolk/rounds.ts places them: 4.25 ft from the middle of a tank, whose rim is 3.3 ft out and 1.95 up, and 1.5 ft from a crank 4.65 up.
    for (const frame of ['man', 'woman'] as const) for (const b of [B.handL, B.handR]) for (let i = 0; i < MOMENTS; i++) {
      const { arm, fore, broad, shoulder, tall: T } = measures[frame], k = b === B.handL ? 1 : -1, a = (9 * Math.PI) / 180, palm = [k * (broad + (arm + fore) * Math.sin(a)) * T, (shoulder - (arm + fore) * Math.cos(a) - 0.05) * T, 0] as const;
      const [x, y, z] = moved(frame, 'wash', i, b, [...palm]), slope = 1.4 + ((4.25 - z - 2) / 1.3) * 0.55;
      expect(Math.abs(x)).toBeLessThan(0.7); expect(y - slope, `${frame} ${i} at ${4.25 - z}`).toBeGreaterThan(-0.15); expect(y - slope).toBeLessThan(0.6);
      const [, high, far] = moved(frame, 'crank', i, b, [...palm]);
      expect(Math.abs(high - 4.5)).toBeLessThan(0.3); expect(Math.abs(far - 1.5)).toBeLessThan(0.35);
    }
  });
  it('set the foot of a shaft on the ground', () => {
    for (const frame of FRAMES) for (const move of ['guard', 'staff'] as const) {
      const low = Math.min(...Array.from({ length: MOMENTS }, (_, i) => moved(frame, move, i, B.tool, [0, -gripOf(frame) * measures[frame].tall, 0])[1]));
      expect(Math.abs(low), `${frame} ${move} ${low}`).toBeLessThan(0.15);
    }
  });
});

describe.each(allFolk.map((f) => [f.id, f] as const))('%s', (id, folk) => {
  it('has a record, and ids of its own', () => {
    expect(existsSync(`src/people/folk/${id}.ts`)).toBe(true);
    expect(existsSync(`research/peoples/${folk.people}.json`)).toBe(true);
    expect(new Set(folk.looks.map((l) => l.id)).size).toBe(folk.looks.length);
    expect(new Set(folk.looks.map((l) => l.build.frame)).size, 'men, women, the old and the young').toBe(FRAMES.length);
  });
  it('says what the books say, and what is made up', () => {
    for (const s of [folk, ...folk.looks].flatMap((x) => { expect(x.says.length, x.id).toBeGreaterThan(0); return x.says; })) {
      if (s.basis === 'guess') expect(s.src, s.what).toBeUndefined(); else expect(s.src?.every((c) => c.ch), s.what).toBe(true);
      if (s.basis !== 'book') expect(s.why, s.what).toBeTruthy();
    }
  });
  it.each(folk.looks.map((l) => [l.id, l] as const))('dresses %s', (_, look) => {
    const { frame } = look.build, { levels } = modelOf(folk, look), still = look.moves.find((m) => m !== 'ride')!, high = levels.map((skin, level) => {
      const corners = skin.pos.length / 3;
      expect(skin.index.length / 3).toBeLessThan(MOST[level]);
      for (const a of [skin.pos, skin.normal, skin.shares, skin.paint]) expect(a.every(Number.isFinite)).toBe(true);
      expect(skin.index.every((i) => i < corners) && skin.bones.every((b) => b < BONES)).toBe(true);
      const inks = new Set<number>();
      let off = 0;
      for (let c = 0; c < corners; c++) { const at = c * 4, w = skin.shares; off = Math.max(off, Math.abs(w[at] + w[at + 1] + w[at + 2] + w[at + 3] - 1)); inks.add(skin.paint[c * 2]); }
      expect(off, 'shares of the bones').toBeLessThan(1e-4);
      for (const ink of inks) { const slot = SLOTS[ink]; if (slot && slot !== 'skin' && slot !== 'hair') expect(look.dyes[slot], `the dye of slot ${slot}`).toBeTruthy(); }
      const all = posed(skin, frame, still, 5), low = Math.min(...all.map((p) => p[1]));
      expect(fights(skin, frame, still, 5).slice(0, 5), `cloths in one plane, level ${level}`).toEqual([]);
      expect(low, 'sinks into the ground').toBeGreaterThan(-0.16 - (look.lift ?? 0) * 1.15);
      return Math.max(...all.map((p) => p[1]));
    });
    expect(Math.max(...high) - Math.min(...high), 'as tall from afar as close by').toBeLessThan(0.4);
    expect(look.tall[0] < look.tall[1] && look.tall[0] > 2.8 && look.tall[1] < (folk.id === 'ogier' ? 10.5 : 6.8)).toBe(true);
    for (const seed of [1, 2, 3]) expect(Object.values(somebody(folk, look, seed).dyes).every((d) => DYES.includes(d))).toBe(true);
  });
});

it('has a color for every dye in every style that dyes its own cloth', () => {
  expect(DYES.length).toBeLessThanOrEqual(64);
  for (const [path, { default: cloth }] of Object.entries(import.meta.glob<{ default: Cloth }>('../styles/*/cloth.ts', { eager: true }))) expect(Object.keys(cloth).sort(), path).toEqual([...DYES].sort());
});
