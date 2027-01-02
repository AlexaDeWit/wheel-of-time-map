import { Mesh, type Object3D } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FEET_PER_MILE as MILE } from '../../contracts';
import { Instances } from '../../core/shader';
import { Footing } from '../../layers/landmarks/place';
import { STAND_BACK } from '../../flight/landing';
import { Rig } from '../../flight/rig';
import { SUBJECTS } from '../../story/changes';
import { at, START } from '../../story/when';
import neutral from '../../styles/neutral';
import { buildNow, finish, groundData, seatNow, type Ground } from '../kit';
import { passSheet, slopeSheet } from './ground';
import { DEEP, edgeAt, floorOf, HALL, halfOf, hollowAt, LAKE_Y, LEDGE_Y, middle, radiusAt, SKY_Y } from './hollow';
import landmark from './index';
import { rockShape } from './pit';
import { bend, drawnFt, FACE, FOOT, LEDGE, mouth, PASS, passFt, path, risesFt, SLOPE } from './shape';

const flatLand: Ground = { levelFt: 500, at: () => 500 };
function seated(o: Object3D) { o.traverse((c) => seatNow(c, flatLand)); return o; }
function count(root: Object3D) {
  let calls = 0, triangles = 0, bad = 0;
  seated(root).traverse((o) => {
    if (!(o instanceof Mesh)) return;
    calls++;
    const { index, attributes: { position, normal } } = o.geometry;
    triangles += ((index ?? position).count / 3) * (o instanceof Instances ? o.geometry.instanceCount : 1);
    for (const a of [position.array, normal?.array ?? [], o instanceof Instances ? o.matrices : []]) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++;
  });
  return { calls, triangles, bad };
}
const DATES = [START, ...new Set(landmark.parts!.flatMap((p) => p.dated ?? []).flatMap((id) => SUBJECTS[id].turns.map((t) => t.from)))];

describe('the parts of Shayol Ghul', () => {
  it.each(landmark.parts!.map((p) => [p.id, p] as const))('%s stays within its share at every date', (_id, part) => {
    for (const now of DATES) for (const rich of [true, false]) {
      const { calls, triangles, bad } = count(buildNow(part, 0, neutral, rich, now));
      expect(bad).toBe(0);
      expect(calls).toBeLessThanOrEqual(18);
      expect(triangles).toBeLessThanOrEqual(rich ? 220_000 : 75_000);
    }
  });
  it('draws the whole mountain under its parts, so that it never shows through them', () => {
    const body = seated(buildNow(landmark, 0, neutral, true)).children[0] as Mesh, foot = new Footing(body.geometry.attributes.position.array, body.geometry.index!.array);
    let over = 0, n = 0;
    for (const [sheet, { x0, x1, z0, z1 }, lean] of [[finish(slopeSheet(true)), SLOPE, () => 0], [finish(passSheet(true)), PASS, bend]] as const) for (let x = x0 + 0.25; x < x1 - 0.25; x += 0.037) for (let z = z0 + 0.25; z < z1 - 0.25; z += 0.017) {
      n++;
      if (foot.at(x * MILE, (z + lean(x)) * MILE)! + flatLand.levelFt - FOOT > sheet.at(x * MILE, (z + lean(x)) * MILE) + 5) over++;
    }
    expect(over / n).toBeLessThan(0.004);
  });
});

describe('where the close ground ends', () => {
  it('lies on the triangles of the whole mountain, with no step and no trench', () => {
    for (const rich of [true, false]) {
      const sheet = finish(slopeSheet(rich)), { x0, x1, z0, z1 } = SLOPE, off: number[] = [];
      for (let t = 0.02; t < 1; t += 0.02) for (const [x, z] of [[x0, z0 + (z1 - z0) * t], [x1, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, z0], [x0 + (x1 - x0) * t, z1]]) off.push(Math.abs(sheet.at(x * MILE, z * MILE) - drawnFt(x, z, rich)));
      expect(Math.max(...off)).toBeLessThan(rich ? 25 : 60);
      expect(off.reduce((a, b) => a + b) / off.length).toBeLessThan(6);
    }
    for (const x of [13.3, 14.2, 15]) for (const side of [-1, 1]) for (let n = 0.2; n <= 0.5; n += 0.02) expect(passFt(x, bend(x) + side * n) - risesFt(x, bend(x) + side * n)).toBeGreaterThan(-140);
  });
});

describe('the path', () => {
  it('climbs without a step that one could not take, and comes out before the cave', () => {
    const pts = path(), sheet = finish(slopeSheet(true)), m = mouth();
    for (let i = 4; i < pts.length; i++) {
      const a = pts[i - 4], b = pts[i], far = Math.hypot(b.x - a.x, b.z - a.z) * MILE;
      expect(Math.abs(b.ft - a.ft) / far).toBeLessThan(0.45);
      expect(Math.abs(sheet.at(b.x * MILE, b.z * MILE) - b.ft)).toBeLessThan(9); // the ground that is drawn, which also levels out towards the flat place
    }
    for (let e = 4; e < LEDGE.deep; e += 7) for (let n = -60; n <= 60; n += 12) expect(Math.abs(sheet.at(m.x * MILE + e, m.z * MILE + n) - m.ft)).toBeLessThan(3);
    expect(sheet.at(m.x * MILE - FACE.tall * FACE.lean - 12, m.z * MILE)).toBeGreaterThan(m.ft + 45);
  });
});

describe('the way into the Pit of Doom', () => {
  const m = mouth();
  it('lies inside the mountain', () => {
    const sheet = finish(slopeSheet(true)), over = (d: number, n: number) => sheet.at(m.x * MILE - d, m.z * MILE + n) - m.ft;
    for (let d = 40; d < DEEP; d += 20) expect(over(d, middle(d))).toBeGreaterThan(floorOf(d) + 32);
    for (let a = 0; a < 6.3; a += 0.2) for (const y of [LAKE_Y, 0, SKY_Y]) { const r = radiusAt(y) + 20; expect(over(DEEP + HALL.radius + r * Math.cos(a), r * Math.sin(a))).toBeGreaterThan(y + 30); }
  });
  it('has no gap between the tunnel and the hall, and room to walk', () => {
    for (let d = 1; d < DEEP + 40; d += 1) { const c = hollowAt(d, middle(d), floorOf(d) + 5.5); expect(c?.wall).toBeFalsy(); expect(c!.roofFt - c!.floorFt).toBeGreaterThan(8); }
    expect(hollowAt(300, middle(300) + halfOf(300) + 3, floorOf(300) + 5)!.wall).toBe(true);
    expect(hollowAt(edgeAt(0) + 5, 0, LEDGE_Y + 5)!.drop).toBe(true);
    expect(hollowAt(300, 0, 300)).toBeNull(); // on the mountain above
  });
  it('faces inward, all of it', () => {
    const g = finish(rockShape(false, true)), { position: p, normal: n } = g.attributes;
    let out = 0, all = 0;
    for (let i = 0; i < p.count; i += 3) {
      const d = -(p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      if (d > 40 && d < DEEP - 20 && y < floorOf(d) + 1) { all++; if (n.getY(i) < 0) out++; } // the floor looks up
      if (d > DEEP + HALL.radius && y > LEDGE_Y + 30) { all++; if (n.getX(i) < 0) out++; } // the far wall looks back east
    }
    expect(all).toBeGreaterThan(300);
    expect(out / all).toBeLessThan(0.03);
  });
  it('lets one walk from the path down to the ledge, and no further', () => {
    const sheet = finish(slopeSheet(true)), k = 1 / MILE, spotOf = (x: number, y: number) => [(x - m.x) * MILE, (-y - m.z) * MILE] as const; // the world's y is north
    const meta = { xMin: -50, xMax: 50, yMin: -50, yMax: 50, start: { pos: [0, 0], altitudeMiles: 1, headingDeg: 0, pitchDeg: 0 } } as any;
    const globe = { move: ([x, y]: number[], e: number, n: number) => ({ p: [x + e, y + n], turn: 0 }), radius: 1e9 } as any;
    const rig = new Rig(meta, globe, ([x, y]) => sheet.at(x * MILE, -y * MILE), undefined, ([x, y], ft) => { const [e, n] = spotOf(x, y), c = hollowAt(-e, n, ft - m.ft); return c && { ...c, floorFt: c.floorFt + m.ft, roofFt: c.roofFt + m.ft }; });
    const walk = (seconds: number, want: () => number) => { for (let t = 0; t < seconds; t += 1 / 30) { rig.heading = want(); rig.step(1 / 30, { ahead: 1, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 }); } };
    rig.place([m.x + 70 * k, -m.z], 5.5 * k, 270, 0);
    walk(130, () => { const [e] = spotOf(...(rig.pos as [number, number])), d = Math.max(0, -e) + 14, aim = [m.x - d * k, -(m.z + middle(d) * k)]; return (Math.atan2(aim[0] - rig.pos[0], aim[1] - rig.pos[1]) * 180) / Math.PI; });
    const [e, n] = spotOf(...(rig.pos as [number, number]));
    expect(-e).toBeGreaterThan(DEEP + 30);
    expect(-e).toBeLessThan(edgeAt(n) + 1);
    expect(rig.y * MILE - m.ft - LEDGE_Y).toBeLessThan(9);
  });
  it('opens the cave to the camera once it stands', () => {
    const part = landmark.parts!.find((p) => p.id === 'pit-of-doom')!, made = seated(buildNow(part, 0, neutral, true)), { cave } = groundData(made.children[0]);
    expect(cave!(-100, middle(100), FOOT + m.ft + floorOf(100) + 8)!.floorFt).toBeCloseTo(FOOT + m.ft + 5 + floorOf(100));
  });
  it('sets a visitor down on the flat place before it', () => {
    const [x, y] = STAND_BACK['shayol-ghul'].at!, out = (x - m.x) * MILE;
    expect(out).toBeGreaterThan(20);
    expect(out).toBeLessThan(90);
    expect(Math.abs(y + m.z) * MILE).toBeLessThan(10);
  });
  it('has closed by the end', () => {
    const part = landmark.parts!.find((p) => p.id === 'pit-of-doom')!, made = seated(buildNow(part, 0, neutral, true, at('AMoL', 'epilogue')));
    expect(made.children.some((c) => groundData(c).cave)).toBe(false);
    expect(count(made).triangles).toBeGreaterThan(50);
  });
});
