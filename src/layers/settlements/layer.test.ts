// The whole layer over a made-up land, with no screen: which districts are drawn, and how.
import { type InterleavedBufferAttribute, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ctx, Place, XY } from '../../contracts';
import { isBlocked, standingSpot } from './footprint';
import { Instances } from '../../core/shader';
import settlements from './index';
import { Use } from './plan';
import { Pool, ROW, uSeen } from './pool';

const MILE = 6000;
const place = (id: string, pos: XY, culture: string, type = 'city'): Place => ({
  id, name: id, aliases: [], type, region: null, pos, posErr: 0, elevFt: 100, area: 'a', importance: 1, status: type === 'ruin' ? 'ruined' : 'inhabited',
  culture, look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [],
}) as Place;

async function start(places: Place[], tier: 'low' | 'high' = 'low') {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 0.45, 0.001, 5000), material = () => new MeshBasicMaterial(), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const refine: ((x0: number, y0: number, x1: number, y1: number) => void)[] = [], space = {
    propScale: 1, exaggeration: 2, toScene: (p: XY, ft: number, out = new Vector3()) => out.set(p[0], (ft / MILE) * 2, -p[1]),
  };
  const ctx = {
    scene, camera, space, flight, quality: { tier }, renderer: { domElement: { clientHeight: 800 }, compileAsync: async () => {} }, style: { material, biomeColor: new Array(40).fill('#808080') },
    terrain: { elevFt: () => 100, cover: () => null, onRefine: (cb: typeof refine[number]) => { refine.push(cb); return () => {}; } },
    world: { places, lines: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 } },
  } as unknown as Ctx;
  await settlements.init(ctx);
  const look = (pos: XY, feet: number, heading = 0, pitch = -0.1) => {
    flight.pos = pos; flight.altitudeMiles = feet / MILE;
    space.propScale = Math.max(1, (flight.altitudeMiles / 3) ** 0.6);
    camera.position.set(pos[0], (100 / MILE) * 2 + feet / MILE, -pos[1]);
    camera.rotation.set(pitch, -heading, 0, 'YXZ');
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  };
  const run = (frames: number, dt = 0.06) => { for (let i = 0; i < frames; i++) settlements.update({ dt, time: i, altitudeMiles: flight.altitudeMiles }); };
  const meshes = () => { const out: Instances[] = []; scene.traverse((o) => { if (o instanceof Instances && o.visible) out.push(o); }); return out; };
  return {
    look, run, refine, calls: () => meshes().length,
    parts: () => meshes().reduce((n, m) => n + m.geometry.instanceCount, 0),
    triangles: () => meshes().reduce((n, m) => n + (m.geometry.instanceCount * m.geometry.getAttribute('position').count) / 3, 0),
    /** Far fields, orchards and hedges that the shader shows. */
    fields: () => {
      const flush = vi.spyOn(Pool.prototype, 'flush');
      run(1);
      const rows = (flush.mock.contexts[0] as Pool).data;
      flush.mockRestore();
      let n = 0;
      for (const m of meshes()) for (let i = 0; i < m.geometry.instanceCount; i++) {
        const code = Math.floor(m.extra.aLod[i * 4 + 3]);
        if (code % 8 === Use.Field && m.extra.aLod[i * 4] < rows[Math.floor(code / 8) * ROW + 9]) n++;
      }
      return n;
    },
    /** Swell of each town's houses, as the GPU gets it. */
    swells: () => {
      const out = new Map<number, number>(), flush = vi.spyOn(Pool.prototype, 'flush');
      run(1);
      const rows = (flush.mock.contexts[0] as Pool).data;
      flush.mockRestore();
      for (const m of meshes()) {
        for (let i = 0; i < m.geometry.instanceCount; i++) { const row = Math.floor(m.extra.aLod[i * 4 + 3] / 8); out.set(row, rows[row * ROW + 4]); }
      }
      return [...out.values()];
    },
    /** What a style can tell one part from another by: its shape and its place in its town. */
    marks: () => new Set(meshes().flatMap((m) => Array.from({ length: m.geometry.instanceCount }, (_, i) => `${m.geometry.getAttribute('position').count},${m.matrices.slice(i * 16, i * 16 + 15).join()},${m.extra.aTint[i * 4]},${(m.extra.aLod[i * 4 + 3] % 1).toFixed(3)}`))),
    /** What grows in by its size: where each stands from the camera, and the feet at which it can begin to show. */
    details: () => {
      const out = new Map<string, number>();
      for (const m of meshes()) for (let i = 0; i < m.geometry.instanceCount; i++) {
        const big = Math.abs(m.extra.aLod[i * 4]), use = Math.floor(m.extra.aLod[i * 4 + 3]) % 8, [x, z] = [m.matrices[i * 16 + 12], m.matrices[i * 16 + 14]];
        if (big < 1 || (use !== Use.Wall && use !== Use.Ground)) continue;
        const far = Math.hypot(x - flight.pos[0], -z - flight.pos[1], flight.altitudeMiles) * MILE;
        out.set(`${m.geometry.getAttribute('position').count},${x},${z},${m.matrices[i * 16 + 13]}`, far / (big * uSeen.value));
      }
      return out;
    },
    sent: () => meshes().reduce((n, m) => n + (m.geometry.getAttribute('aM0') as InterleavedBufferAttribute).data.version, 0),
  };
}
afterEach(() => settlements.dispose!());

const CAEMLYN = place('caemlyn', [0, 0], 'andoran'), TEAR = place('tear-city', [300, -600], 'tairen');
describe('the settlements layer', () => {
  it('builds the same street whether flown to or jumped to', async () => {
    const a = await start([CAEMLYN, TEAR]);
    a.look([0.3, -0.8], 40); a.run(500);
    const fresh = a.parts();
    expect(fresh).toBeGreaterThan(4000);
    a.look([300, -600.5], 40); a.run(500);
    a.look([0.3, -0.8], 40); a.run(700);
    expect(Math.abs(a.parts() / fresh - 1)).toBeLessThan(0.02);
  });
  it('keeps the street while finer ground arrives', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.3, -0.8], 40); a.run(500);
    const before = a.parts();
    for (const cb of a.refine) cb(-2, -2, 2, 2);
    for (let i = 0; i < 20; i++) { a.run(3); expect(a.parts()).toBeGreaterThan(before * 0.95); }
  });
  it('swells the houses of every distant town, whichever comes first', async () => {
    const a = await start([CAEMLYN, place('tanchico', [60, 40], 'taraboner'), place('lugard', [-60, 30], 'murandian')]);
    a.look([0, -60], 150 * MILE, 0, -1.2); a.run(900);
    expect(a.swells().length).toBe(3);
    for (const s of a.swells()) expect(s).toBeGreaterThan(3);
  });
  it('keeps the same houses, of the same colours, while the camera pans', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.3, -0.8], 300, 0, -0.3); a.run(500);
    const before = a.marks();
    a.look([0.302, -0.799], 300, 0.06, -0.3); a.run(60);
    const after = a.marks(), kept = [...after].filter((m) => before.has(m)).length;
    expect(kept / after.size).toBeGreaterThan(0.85);
  });
  it('brings details in and lets them go only where they are too small to see', async () => {
    const a = await start([CAEMLYN]);
    const seen = new Map<string, number>();
    a.look([0.2, -1.1], 200, 0, -0.25); a.run(500);
    for (const [k, v] of a.details()) seen.set(k, v);
    expect(seen.size).toBeGreaterThan(1500);
    let came = 0;
    for (let i = 1; i < 90; i++) {
      a.look([0.2, -1.1 + i * 0.006], 200, 0, -0.25); a.run(2); // 300 feet a second
      const now = a.details();
      for (const [k, v] of now) if (!seen.has(k)) { came++; expect(v).toBeGreaterThan(0.97); }
      seen.clear();
      for (const [k, v] of now) seen.set(k, v);
    }
    expect(came).toBeGreaterThan(1000);
  });
  it('brings the fields of a small town in a few at a time', async () => {
    const a = await start([place('emonds-field', [0, 0], 'andoran', 'village')]);
    const counts: number[] = [];
    for (let miles = 3.2; miles > 0.7; miles *= 0.94) { a.look([0, -miles], 900, 0, -0.1); a.run(counts.length ? 20 : 400); counts.push(a.fields()); }
    const most = Math.max(...counts);
    expect(most).toBeGreaterThan(300);
    for (let i = 1; i < counts.length; i++) expect(Math.abs(counts[i] - counts[i - 1])).toBeLessThan(most * 0.3);
  });
  it('sends little while the camera turns', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.2, -1.1], 200, 0, -0.25); a.run(500);
    const show = vi.spyOn(Pool.prototype, 'fill');
    for (let i = 0; i < 30; i++) { a.look([0.2, -1.1], 200, i * 0.05, -0.25); a.run(1, 1 / 30); } // 1.5 radians in a second
    expect(show.mock.calls.length).toBeLessThan(10);
    show.mockRestore();
  });
  it('sends nothing new while the view stays as it is, and little from high up', async () => {
    const a = await start([CAEMLYN, TEAR]);
    a.look([0, -300], 300 * MILE, 0, -1.2); a.run(600);
    const before = a.sent();
    for (let i = 0; i < 20; i++) { a.look([0, -300 + i * 0.5], 300 * MILE, 0, -1.2); a.run(3); }
    expect(a.sent() - before).toBeLessThan(a.calls() * 4);
  });
  it('stays within the phone budget in and over the biggest cities', async () => {
    const a = await start([CAEMLYN, TEAR, place('chachin', [-300, 300], 'kandori'), place('illian-city', [-300, -600], 'illianer')]);
    for (const [x, y] of [[0, -0.9], [300, -600.9], [-300, 299.3], [-300, -600.8]]) for (const feet of [40, 900, 5000]) {
      a.look([x, y], feet, 0, feet > 500 ? -0.5 : -0.1); a.run(500);
      expect(a.triangles()).toBeLessThan(200_000);
      expect(a.calls()).toBeLessThan(36);
    }
  });
  it('lets people stand in the street and not walk through walls', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.3, -0.8], 40); a.run(500);
    const spot = standingSpot([0.3, -0.8])!;
    expect(isBlocked(spot.pos)).toBe(false);
    let hits = 0;
    for (let i = 0; i < 400; i++) if (isBlocked([0.3 + i / 4000, -0.8])) hits++;
    expect(hits).toBeGreaterThan(20);
    expect(standingSpot([50, 50])).toBeNull();
  });
  it('keeps the broken walls of a ruin when people come near', async () => {
    const a = await start([place('shadar-logoth', [0, 0], 'aridhol', 'ruin')]);
    a.look([0, -0.5], 1300, 0, -0.5); a.run(500);
    const far = a.parts();
    a.look([0, -0.5], 30); a.run(500);
    expect(a.parts()).toBeGreaterThan(far * 0.25);
  });
});
