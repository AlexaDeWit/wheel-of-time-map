import { Mesh, type Object3D } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FEET_PER_MILE as MILE } from '../../contracts';
import { gardenFt } from '../../core/reshape/eye-of-the-world';
import { Rig } from '../../flight/rig';
import { at, START } from '../../story/when';
import neutral from '../../styles/neutral';
import { buildNow, groundData, seatNow } from '../kit';
import { almond, bankAt, bowl, DEEP, domeAt, FLOOR, floorOf, hollowAt, MID, middle, MOUTH_Z, POOL, stair, STAIR, TALL, wallAt } from './hollow';
import landmark from './index';

const flat = { levelFt: 500, at: () => 500 }, EMPTY = at('EotW', 52);
const made = (rich: boolean, now = START) => { const o = buildNow(landmark, 0, neutral, rich, now); o.traverse((c: Object3D) => seatNow(c, flat)); return o; };
const meshes = (o: Object3D) => { const out: Mesh[] = []; o.traverse((c) => { if (c instanceof Mesh) out.push(c); }); return out; };

/** The land over the cavern as the terrain draws it, whose finest cells are some 250 feet wide, from the foot of the arch. */
const CELL = 250, drawn = (x: number, z: number) => {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL), u = x / CELL - i, v = z / CELL - j, h = (a: number, b: number) => gardenFt((i + a) * CELL, (j + b) * CELL);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
};
const landOver = (x: number, z: number) => drawn(x, z) - drawn(0, -128);

describe('the way down to the Eye', () => {
  it('stays within its share, full and empty', () => {
    for (const now of [START, EMPTY]) for (const rich of [true, false]) {
      const all = meshes(made(rich, now)), triangles = all.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
      expect(all.length).toBeLessThanOrEqual(4);
      expect(triangles).toBeLessThan(rich ? 90_000 : 24_000);
      for (const m of all) for (const a of Object.values(m.geometry.attributes)) expect([...a.array].every(Number.isFinite)).toBe(true);
    }
  });
  it('lies under the hill, all but its mouth', () => {
    for (let d = 62; d < DEEP; d += 6) expect(landOver(middle(d), MOUTH_Z - d)).toBeGreaterThan(floorOf(d) + TALL + 1);
    for (let a = 0; a < 6.3; a += 0.1) for (const t of [0, 0.5, 1]) { const r = wallAt(a) * 1.1 * t; expect(landOver(MID.x + r * Math.cos(a), MOUTH_Z - MID.d - r * Math.sin(a))).toBeGreaterThan(FLOOR + domeAt(t) * 1.1 + 15); }
  });
  it('leaves a walk of some five paces round the whole pool', () => {
    for (let a = 0; a < 6.28; a += 0.05) {
      let least = Infinity; const r = wallAt(a), x = r * Math.cos(a), z = r * Math.sin(a);
      for (let u = -POOL.long; u <= POOL.long; u += 0.5) for (const s of [-1, 1]) least = Math.min(least, Math.hypot(x - u, z - s * POOL.wide * (1 - Math.abs(u / POOL.long) ** 1.7)));
      expect(least).toBeGreaterThan(14);
      expect(least).toBeLessThan(20);
    }
  });
  it('shows its faces to whoever stands inside', () => {
    for (const m of meshes(made(true)).filter((m) => m.name === 'rock' || m.name === 'corridor')) {
      const { position: p, normal: n } = m.geometry.attributes;
      let wrong = 0;
      for (let i = 0; i < p.count; i += 3) {
        const mid = (k: 'getX' | 'getY' | 'getZ') => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3, d = -mid('getZ'), to = m.name === 'rock' ? [MID.x, FLOOR + 9, -MID.d] : [middle(d), floorOf(d) + 8, -d];
        if (m.name === 'rock' && mid('getY') < FLOOR + 2) continue; // pebbles
        if ((to[0] - mid('getX')) * n.getX(i) + (to[1] - mid('getY')) * n.getY(i) + (to[2] - mid('getZ')) * n.getZ(i) < 0) wrong++;
      }
      expect(wrong).toBe(0);
    }
  });
  const walker = (empty: boolean, from?: [x: number, z: number], heading = 180) => {
    const meta = { xMin: -50, xMax: 50, yMin: -50, yMax: 50, start: { pos: [0, 0], altitudeMiles: 1, headingDeg: 0, pitchDeg: 0 } } as any;
    const globe = { move: ([x, y]: number[], e: number, n: number) => ({ p: [x + e, y + n], turn: 0 }), radius: 1e9 } as any;
    const rig = new Rig(meta, globe, ([x, y]) => landOver(x * MILE, -y * MILE), undefined, ([x, y], ft) => hollowAt(x * MILE, MOUTH_Z + y * MILE, ft, empty) ?? bankAt(x * MILE, MOUTH_Z + y * MILE, ft, (x, d) => landOver(x, MOUTH_Z - d)));
    const spot = () => ({ x: rig.pos[0] * MILE, d: rig.pos[1] * MILE + MOUTH_Z, y: rig.y * MILE });
    const go = (seconds: number, to: () => [number, number]) => { for (let t = 0; t < seconds; t += 1 / 30) { const s = spot(), [x, d] = to(); rig.heading = (Math.atan2(x - s.x, d - s.d) * 180) / Math.PI; rig.step(1 / 30, { ahead: 1, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 }); } };
    if (from) { rig.place([from[0] / MILE, -from[1] / MILE], 5.5 / MILE, heading, 0); return { spot, go }; }
    rig.place([0, (-MOUTH_Z - 30) / MILE], 5.5 / MILE, 0, 0);
    go(110, () => { const d = Math.max(0, spot().d) + 12; return d > DEEP ? [MID.x, MID.d] : [middle(d), d]; });
    return { spot, go };
  };
  it('lets one walk down from the clearing as far as the water', () => {
    const { spot, go } = walker(false), s = spot();
    expect(s.d).toBeGreaterThan(DEEP + 5);
    expect(almond(s.x - MID.x, s.d - MID.d)).toBeGreaterThan(0.95);
    expect(s.y - FLOOR).toBeLessThan(9);
    go(12, () => [MID.x + 90, MID.d - 20]); // and along the walk, but not through the rock
    const e = spot();
    expect(e.x - MID.x).toBeGreaterThan(15);
    expect(Math.hypot(e.x - MID.x, e.d - MID.d)).toBeLessThan(wallAt(Math.atan2(e.d - MID.d, e.x - MID.x)));
  });
  it('lets one go down the steps once the pool is empty', () => {
    const { spot, go } = walker(true);
    go(30, () => [MID.x + 2, MID.d - 4]);
    expect(spot().y).toBeLessThan(FLOOR - 4);
  });
  it('never lets anyone fall in from the hill over it, or walk into the bank', () => {
    for (const x of [-60, -20, -6, 0, 4, 10, 30, 70]) {
      const { spot, go } = walker(false, [x, -330]);
      let low = Infinity;
      for (let i = 0; i < 60; i++) { go(1, () => [x, -200]); const s = spot(); if (s.d > -4 && s.d < 200) low = Math.min(low, s.y - landOver(s.x, MOUTH_Z - s.d)); }
      expect(low).toBeGreaterThan(3);
    }
    for (const x of [-40, -12, 9, 25]) { const { spot, go } = walker(false, [x, -95], 0); go(20, () => [x, 300]); expect(spot().d).toBeLessThan(1); }
  });
  it('keeps the steps on the bed of the pool, and clear of the crystal', () => {
    expect(stair(-STAIR.from + 0.01)).toBeGreaterThan(-1);
    expect(stair(-STAIR.to)).toBeCloseTo(-POOL.deep);
    for (let z = -STAIR.from + 1; z < -STAIR.to; z++) expect(stair(z)).toBeGreaterThan(bowl(0, z) - 1);
  });
  it('is hill everywhere else', () => {
    expect(hollowAt(7, 2, 5, false)).toBeNull(); // beside the arch
    expect(hollowAt(middle(200), 200, 60, false)).toBeNull(); // on the slope above
    expect(hollowAt(MID.x, MID.d, 90, false)).toBeNull();
    expect(groundData(made(false).children[0]).cave!(middle(100), MOUTH_Z - 100, 500 + floorOf(100) + 6)!.floorFt).toBeCloseTo(500 + floorOf(100));
  });
});
