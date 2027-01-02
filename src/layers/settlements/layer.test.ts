// The whole layer over a made-up land, with no screen: which districts are drawn, and how.
// These take minutes, and one file runs its tests one after another. So four files share them, each on a core of its own:
// layer.1.test.ts and its neighbours run this one again with a share of their own. Each test belongs to exactly one.
import neutral from '../../styles/neutral';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, Frustum, Matrix4, Sphere, type Mesh } from 'three/webgpu';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ctx, Line, Place, World, XY } from '../../contracts';
import { isFilled } from '../../core/pad';
import { bound } from '../../core/bound';
import { padsOf } from '../../core/pads';
import { isBlocked, isBuilt, planned, standingSpot } from './footprint';
import { warmth } from '../../core/shader';
import { Picked } from '../../core/picked';
import settlements from './index';
import { Use } from './plan';
import { Desk } from './desk';
import { gzipSync } from 'node:zlib';
import { Draughtsman } from './draft';
import { write } from './file';
import { gistOf } from './gist';
import { surveyOf, townsOf } from './who';
import type { Site } from './site';
import { lookAt } from '../../story/towns';
import { story } from '../../story/date';
import { forms, uFine, EASE, Pool, RISEN, TREES, uSeen, uWards } from './pool';
import { AT, BLOCK, kindIn, PART, ROW, useIn } from './stock';
import { SEEN } from './close';

const SHARES = 4, share = (globalThis as { layerShare?: number }).layerShare ?? 0;
let turn = 0;
beforeEach(({ skip }) => skip(turn++ % SHARES !== share, 'in another share'));

const MILE = 6000;
const place = (id: string, pos: XY, culture: string, type = 'city'): Place => ({
  id, name: id, aliases: [], type, region: null, pos, posErr: 0, elevFt: 100, area: 'a', importance: 1, status: type === 'ruin' ? 'ruined' : 'inhabited',
  culture, look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [],
}) as Place;

const clamp = (v: number) => Math.min(1, Math.max(0, v)), ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
/** Where `data` has its axis along its depth, which the card works out. */
const DEEP = PART;
interface Shown { id: string; kind: number; use: number; big: number; size: number; seed: number; feet: number; row: number[]; data: number[]; /** The kind that is drawn: its own, or its plain form. */ drawn: number }
/** What the card would pick: standing() and pick() in pool.ts once more, in plain numbers. */
function cardPicks({ things: all, rows }: Picked, camera: PerspectiveCamera): Shown[] {
  const things = all!, out: Shown[] = [], frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), ball = new Sphere(), FT = 1 / MILE;
  for (let b = 0; b * ROW < rows.length; b++) if (rows[b * ROW + 3]) for (let i = b * BLOCK; i < (b + 1) * BLOCK; i++) {
    const r = rows.subarray(b * ROW, (b + 1) * ROW), it = things.subarray(i * PART, (i + 1) * PART), d = [...it, -it[2] * it[AT.deep], it[AT.deep + 1], it[0] * it[AT.deep]], kind = kindIn(d[AT.what]), use = useIn(d[AT.what]), seed = d[AT.what] % 1;
    const e = d.slice(AT.ground), dry = e[0] > -5;
    const root = (h: number) => new Vector3(r[0] + d[AT.x], h - camera.position.y, r[1] + d[AT.z]), feet = root(e[1]).length() / FT;
    const grown = (big: number, s: number) => { const from = big * uSeen.value * (1 - s * 0.2); return ease((from - feet) / (from / 2)); }, within = (share: number) => (share > 0 ? ease((share * (1 + EASE) - d[AT.order]) / (share * EASE)) : 0);
    const spot = Math.sin(d[AT.x] * 12.98 + d[AT.z] * 78.23) * 4375.5, big = Math.abs(d[AT.seen]), shows = big ? grown(big, spot - Math.floor(spot)) * r[7] : 1, own = grown(SEEN, seed) * r[7];
    const span = feet / uWards.value, oneByOne = (all: number) => ease(all * 1.6 - seed * 0.6), sunk = (v: number) => ease((v - RISEN - seed * 0.1) / (0.9 - RISEN)), risen = (v: number) => ease((v - RISEN + 0.2 - seed * 0.1) / 0.1);
    const size = use === Use.House ? (r[8] > 0 ? (1 - sunk(span)) * oneByOne(r[2]) : 0) : use === Use.Ward ? risen(span) : use === Use.Field ? within(r[9]) : use === Use.Ground ? shows * within(r[10]) : use === Use.Wall ? shows * r[11] : shows;
    if (size * oneByOne(r[6]) <= 0.004 || !dry) continue; // the second is a town coming up house by house
    const reach = ((Math.hypot(d[0], d[2]) + Math.hypot(d[DEEP], d[DEEP + 2])) / 2) + d[AT.tall] * Math.max(1, d[AT.seen + 1]) + Math.max(d[AT.up], d[AT.seen + 2]);
    ball.set(root(e[1] + (e[0] - e[1]) * own).add(camera.position), reach);
    if (!frustum.intersectsSphere(ball)) continue;
    const form = forms[kind], far = root(e[1] + (e[0] - e[1]) * own).length();
    const plain = form.w > 0 && form.w < 2.5 && Math.hypot(form.x * Math.hypot(d[0], d[1], d[2]), form.y * d[AT.tall], form.z * Math.hypot(d[DEEP], d[DEEP + 1], d[DEEP + 2])) * uFine.value * (1 - seed * 0.2) < far;
    if (plain && form.w > 1.5) continue; // trees have shapes of their own: see `reached`
    out.push({ id: [kind, d[AT.x], d[AT.z], d[AT.up], d[0], d[AT.tall]].join(), kind, use, big, size, seed, feet, row: [...r], data: d, drawn: kind + +plain });
  }
  return out;
}

async function start(places: Place[], tier: 'low' | 'high' = 'low', lines: Line[] = [], tall = 800, aspect = 0.45, files: World['meta']['towns'] = undefined) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, aspect, 0.001, 5000), material = () => new MeshBasicMaterial(), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const refine: ((x0: number, y0: number, x1: number, y1: number) => void)[] = [], space = {
    exaggeration: 1, toScene: (p: XY, ft: number, out = new Vector3()) => out.set(p[0], ft / MILE, -p[1]),
  };
  const ctx = {
    asset: (path: string) => path, scene, camera, space, flight, quality: { tier }, renderer: { getDrawingBufferSize: (v: { set(x: number, y: number): unknown }) => v.set(390, 844),
      domElement: { clientHeight: tall }, compileAsync: async () => {}, compute: () => {},
      getArrayBufferAsync: async () => { const each = new Uint32Array(512); for (const p of shown()) each[p.drawn]++; return each.buffer; },
    }, style: { material, biomeColor: new Array(40).fill('#808080'), trees: neutral.trees, herbs: neutral.herbs, stock: neutral.stock },
    terrain: { elevFt: () => 100, cover: () => null, onRefine: (cb: typeof refine[number]) => { refine.push(cb); return () => {}; } },
    world: { places, lines, regions: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000, towns: files } },
  } as unknown as Ctx;
  let picked: Picked | undefined;
  // The layer works for so many milliseconds a frame. Here each look at the clock takes a little, whatever the machine.
  let clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 0.01));
  vi.spyOn(Picked.prototype, 'flush').mockImplementation(function (this: Picked) { picked = this; (this as unknown as { resting: boolean }).resting = false; for (const m of this.meshes) m.visible = true; });
  /** A tree has four shapes, from under one's eyes to its outline. */
  const reached = (p: Shown): Shown => { const far = p.feet / (p.data[AT.tall] * MILE) / uSeen.value; const kind = p.kind + TREES.filter((t) => far > t).length; return picked!.meshes[p.kind].geometry.attributes.aDye ? { ...p, kind, drawn: kind } : p; };
  const shown = () => (picked ? cardPicks(picked, camera).map(reached) : []), corners = (k: number) => picked!.meshes[k].geometry.attributes.position.count;
  await settlements.init(ctx);
  const look = (pos: XY, feet: number, heading = 0, pitch = -0.1) => {
    flight.pos = pos; flight.altitudeMiles = feet / MILE;
    camera.position.set(pos[0], 100 / MILE + feet / MILE, -pos[1]);
    camera.rotation.set(pitch, -heading, 0, 'YXZ');
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  };
  /** Waits now and then for the card's answer, and after each frame for shaders, which are made between frames. */
  const run = async (frames: number, dt = 0.06) => { for (let i = 0; i < frames; i++) { settlements.update({ dt, time: i, altitudeMiles: flight.altitudeMiles }); if (i % 60 === 59 || warmth.waiting > 1) await new Promise((r) => { setTimeout(r); }); } };
  const calls = () => scene.children.filter((o) => (o as Mesh).isMesh && o.visible).length;
  return {
    ctx, look, run, refine, shown, calls, scene, renderer: ctx.renderer as unknown as { compileAsync(o: unknown): Promise<void> },
    parts: () => shown().length,
    triangles: () => shown().reduce((n, p) => n + corners(p.drawn) / 3, 0),
  };
}
afterEach(() => { bound.to = null; settlements.dispose!(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const CAEMLYN = place('caemlyn', [0, 0], 'andoran'), TEAR = place('tear-city', [300, -600], 'tairen');
/** Is this part in a square of open country, and not in the town? With the camera over (0, 0), by where its middle is. */
const inCountry = ([x, z]: number[]) => [x, z].every((v) => Math.abs(Math.abs(v) % 4 - 2) < 1e-4);
describe('the settlements layer', { timeout: 240_000 }, () => {
  it('builds the same street whether flown to or jumped to', async () => {
    const a = await start([CAEMLYN, TEAR]);
    a.look([0.3, -0.8], 40); await a.run(500);
    const fresh = a.parts();
    expect(fresh).toBeGreaterThan(4000);
    a.look([300, -600.5], 40); await a.run(500);
    a.look([0.3, -0.8], 40); await a.run(700);
    expect(Math.abs(a.parts() / fresh - 1)).toBeLessThan(0.02);
  });
  it('lays out a town after leaving others half done', async () => {
    const a = await start([CAEMLYN, TEAR, place('illian-city', [-300, -600], 'illianer')]);
    a.look([300, -600.5], 40); await a.run(2);
    a.look([-300, -600.5], 40); await a.run(2);
    a.look([0.3, -0.8], 40); await a.run(500);
    expect(a.parts()).toBeGreaterThan(4000);
    expect(warmth.waiting).toBe(0);
  });
  it('lays out the town in view before the country round it', async () => {
    const a = await start([place('fal-dara', [0, 0], 'shienaran', 'town')]);
    a.look([0, -1.9], 3000, 0, -0.4);
    const land = () => a.shown().filter((p) => inCountry([p.row[0], p.row[1] + 1.9])).length;
    for (let i = 0; i < 400 && a.parts() === land(); i++) await a.run(1);
    const before = land(); // one small square may go up while the town's plan is drawn
    await a.run(60);
    expect(a.parts() - land()).toBeGreaterThan(2000);
    expect(before).toBeLessThan(land() / 4);
  });
  it('lands nobody in the next hamlet who asked for a place without streets', async () => {
    const a = await start([place('cold-rocks', [0.4, 0.9], 'aiel', 'town'), place('caemlyn', [12, 0], 'andoran')]);
    a.look([0.4, 0.9], 2000); await a.run(400);
    expect(a.shown().length).toBeGreaterThan(50);
    for (let x = -4; x < 4; x += 0.5) for (let y = -4; y < 4; y += 0.5) {
      const spot = standingSpot([x, y]);
      if (spot) expect(Math.hypot(spot.pos[0] - x, spot.pos[1] - y)).toBeLessThan(0.21);
    }
  });
  it('builds no farms where a landmark lays its own ground and water', async () => {
    const real = <T,>(name: string) => JSON.parse(readFileSync(`world/skeleton/${name}.json`, 'utf8')) as T;
    const places = real<Place[]>('places').filter((p) => Math.hypot(...p.pos) < 40), lines = real<Line[]>('lines').filter((l) => l.points.some(([x, y]) => Math.hypot(x, y) < 40));
    const a = await start(places, 'low', lines), pads = [...padsOf({ places, lines } as World).values()];
    expect(pads.length).toBeGreaterThan(0);
    a.look([-0.3, 6], 3000); await a.run(400);
    const built = [0, 0];
    // North of the town, where the river still fills the landmark's ring.
    for (let x = -4; x < 4; x += 0.01) for (let y = 5.3; y < 8; y += 0.01) if (isBlocked([x, y])) built[+isFilled(pads, x, y)]++;
    expect(built[0]).toBeGreaterThan(20);
    expect(built[1]).toBe(0);
  });
  it('builds Whitebridge beside its bridge, and no house on it', async () => {
    const real = <T,>(name: string) => JSON.parse(readFileSync(`world/skeleton/${name}.json`, 'utf8')) as T, all = real<Place[]>('places');
    const town = all.find((p) => p.id === 'whitebridge')!, lines = real<Line[]>('lines').filter((l) => l.points.some(([x, y]) => Math.hypot(x - town.pos[0], y - town.pos[1]) < 40));
    const a = await start([{ ...town, elevFt: 100 }], 'low', lines);
    a.look(town.pos, 5000, 0, -1.57); await a.run(400);
    // The town itself, and not only the country round it.
    expect(a.shown().filter((p) => p.use === Use.Wall && Math.hypot(p.row[0], p.row[1]) < 0.5).length).toBeGreaterThan(1000);
  });
  it('stands what is near by on the floor that a landmark makes', async () => {
    const a = await start([place('tar-valon', [0, 0], 'tar-valon')]);
    a.look([0.3, -0.8], 40); await a.run(500);
    const near = a.shown().filter((p) => p.use === Use.Wall);
    expect(near.length).toBeGreaterThan(200);
    for (const { data } of near) for (const k of [0, 1]) expect(data[AT.ground + k] * MILE).toBeCloseTo(100, 1);
  });
  it('keeps the street while finer ground arrives', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.3, -0.8], 40); await a.run(500);
    const before = a.parts();
    for (const cb of a.refine) cb(-2, -2, 2, 2);
    for (let i = 0; i < 20; i++) { await a.run(3); expect(a.parts()).toBeGreaterThan(before * 0.95); }
  });
  it.each([['caemlyn', 'andoran'], ['illian-city', 'illianer'], ['tar-valon', 'tar-valon']])('comes to rest over %s, however much of it is in view', async (id, culture) => {
    for (const up of [2.5, 4, 6]) {
      const a = await start([place(id, [0, 0], culture)]), at: number[] = [];
      a.look([0, 0], up * MILE, 0, -1.57); await a.run(1200);
      for (let i = 0; i < 40; i++) { await a.run(10); at.push(a.shown().reduce((n, p) => n + p.size, 0)); }
      expect(Math.max(...at) / Math.min(...at), `${id} from ${up} miles`).toBeLessThan(1.01);
      settlements.dispose!(); vi.restoreAllMocks();
    }
  });
  it('puts blocks in the place of houses too small to see, with no gap between', async () => {
    const a = await start([CAEMLYN], 'low', [], 800, 1); // wide enough to see all that is measured from a mile up
    const [X, Y] = [0.6, -2.4]; // in the New City: the hill in the middle is mostly lawns
    a.look([X, Y], 1.25 * MILE, 0, -1.57); await a.run(700);
    const ground = () => { let houses = 0, blocks = 0; for (const { use, size, data: d } of a.shown()) if (d[AT.tall] * MILE > 4 && size > 0.9) { const on = Math.hypot(d[0], d[2]) * Math.hypot(d[DEEP], d[DEEP + 2]); if (use === Use.House) houses += on; else if (use === Use.Ward) blocks += on; } return { houses, blocks }; };
    const near = ground();
    expect(near.houses).toBeGreaterThan(near.blocks);
    a.look([0, 0], 20 * MILE, 0, -1.57); await a.run(200);
    const far = ground();
    expect(far.houses).toBe(0);
    expect(far.blocks).toBeGreaterThan(0.1);
    // On the way up, what stands covers each part of town about as well as its houses did.
    const seen: [number, number[]][] = [];
    a.look([X, Y], MILE, 0, -1.57); await a.run(900); // the houses take a while to come back
    for (let miles = 1; miles < 20; miles *= 1.06) {
      a.look([X, Y], miles * MILE, 0, -1.57); await a.run(20);
      const on = new Array<number>(4).fill(0);
      // Near by, a house is the walls that close.ts makes: windows and garden walls are thinner than a house.
      const walls = (d: number[]) => Math.min(Math.hypot(d[0], d[2]), Math.hypot(d[DEEP], d[DEEP + 2])) * MILE > 9;
      for (const { use, size, big, data: d } of a.shown()) if ((use === Use.House || use === Use.Ward || (use === Use.Wall && !big && walls(d))) && size > 0.5 && d[AT.tall] * MILE > 4 && d[AT.up] < 4 / MILE) {
        // Its share in each part of town, as a block may stand across the line between two. All four are in view from a mile up.
        const wide = Math.hypot(d[0], d[2]), deep = Math.hypot(d[DEEP], d[DEEP + 2]), side = Math.sqrt(wide * deep) / 2;
        const within = (v: number, lo: number) => Math.max(0, Math.min(v + side, lo + 0.25) - Math.max(v - side, lo));
        for (let k = 0; k < 4; k++) on[k] += within(d[AT.x] - X, k > 1 ? 0 : -0.25) * within(d[AT.z] + Y, k % 2 ? 0 : -0.25);
      }
      seen.push([miles, on]);
    }
    // Measured against the last, where only the blocks stand. Lower down, they overlap with the houses, and count twice.
    const all = seen.at(-1)![1];
    for (const [m, on] of seen) on.forEach((v, k) => expect(v / all[k], `part ${k} from ${m} miles`).toBeGreaterThan(0.75));
  });
  it('sends for the houses of a far city in time, so that they are there before its blocks sink', async () => {
    const asked = vi.spyOn(Desk.prototype, 'town'), a = await start([CAEMLYN]);
    // Of the strip that is in view from nine miles up, or the edge of the screen would count as a gap.
    const cover = () => a.shown().reduce((n, { use, size, data: d }) => n + (size > 0.5 && Math.abs(d[AT.x]) < 1.9 && d[AT.tall] * MILE > 4 && d[AT.up] < 4 / MILE && (use === Use.House || use === Use.Ward) ? Math.hypot(d[0], d[2]) * Math.hypot(d[DEEP], d[DEEP + 2]) : 0), 0);
    a.look([0, 0], 120 * MILE, 0, -1.57); await a.run(500);
    const afar = cover();
    expect(afar).toBeGreaterThan(0);
    for (let up = 120; up > 9; up *= 0.97) { a.look([0, 0], up * MILE, 0, -1.57); await a.run(8); expect(cover() / afar, `from ${up} miles`).toBeGreaterThan(0.75); }
    expect(asked.mock.calls.filter(([o]) => !o.site.country).map(([o]) => o.distant)).toEqual([true, false]);
    a.look([0, 0], 1 * MILE, 0, -1.57); await a.run(900);
    expect(a.shown().filter((p) => p.use === Use.House).length).toBeGreaterThan(400); // walls and roofs
  });
  it.each([['caemlyn', 'andoran'], ['tear-city', 'tairen']])('stands no block in front of anybody who jumps to %s from far off, and then its houses for good', async (id, culture) => {
    const a = await start([place(id, [0, 0], culture)]), asked = vi.spyOn(Desk.prototype, 'town');
    const cover = () => a.shown().reduce((n, { use, size, data: d }) => n + (size > 0.5 && d[AT.tall] * MILE > 4 && d[AT.up] < 4 / MILE && (use === Use.House || use === Use.Ward) ? Math.hypot(d[0], d[2]) * Math.hypot(d[DEEP], d[DEEP + 2]) : 0), 0);
    a.look([0, 0], 120 * MILE, 0, -1.57); await a.run(700);
    const seen: number[] = [];
    let blocks = 0;
    a.look([0, 0], 3 * MILE, 0, -1.57);
    for (let i = 0; i < 180; i++) { await a.run(6); seen.push(cover()); blocks += a.shown().filter((p) => p.use === Use.Ward && p.size > 0.01).length; }
    expect(asked.mock.calls.filter(([o]) => !o.site.country).map(([o]) => o.distant)).toEqual([true, false]);
    expect(blocks).toBe(0);
    for (let i = 1; i < seen.length; i++) expect(seen[i] / seen[i - 1] || 1, `look ${i}`).toBeGreaterThan(0.99);
    expect(seen.at(-1)).toBeGreaterThan(0.05);
  });
  it('sends for the houses at once when somebody jumps into a city whose far view is still on its way', async () => {
    const a = await start([CAEMLYN]), asked = vi.spyOn(Desk.prototype, 'town'), making: (() => void)[] = [];
    let stuck = true; // it waits for shaders
    a.renderer.compileAsync = () => new Promise<void>((done) => { if (stuck) making.push(done); else done(); });
    a.look([0, 0], 120 * MILE, 0, -1.57); await a.run(200);
    const sent = () => asked.mock.calls.filter(([o]) => !o.site.country).map(([o]) => o.distant);
    expect(sent()).toEqual([true]);
    a.look([0, 0], 3 * MILE, 0, -1.57); await a.run(5);
    expect(sent()).toEqual([true, false]);
    stuck = false; for (const done of making) done(); // or the next test would wait for them too
    await a.run(200);
  });
  it('sends the houses of a great city over several frames', async () => {
    const a = await start([CAEMLYN]);
    a.look([0, 0], 120 * MILE, 0, -1.57); await a.run(700);
    a.look([0, 0], 3 * MILE, 0, -1.57); await a.run(1);
    const sent = vi.spyOn(Picked.prototype, 'send'), each: number[] = [];
    for (let i = 0; i < 700; i++) { sent.mockClear(); await a.run(1); each.push(sent.mock.calls.length); }
    expect(each.reduce((n, v) => n + v)).toBeGreaterThan(1000);
    expect(Math.max(...each)).toBeLessThan(250);
  });
  it('shows nothing of a town whose shaders are still being made', async () => {
    const a = await start([CAEMLYN]), waiting: (() => void)[] = [], made = new Set<unknown>([(a.scene.children[0] as Mesh).material]); // the first was begun at the start
    a.renderer.compileAsync = (m) => new Promise<void>((done) => { waiting.push(() => { made.add((m as Mesh).material); done(); }); });
    a.look([0.3, -0.8], 40);
    const early = () => { const kinds = new Set(a.shown().map((p) => p.kind)); return a.scene.children.filter((o, i) => (o as Mesh).isMesh && o.visible && kinds.has(i) && !made.has((o as Mesh).material)).length; };
    await a.run(300);
    expect(a.parts()).toBe(0);
    for (let i = 0; i < 400; i++) { if (i % 20 === 0) waiting.shift()?.(); await a.run(5); if (i % 20 === 0) { await new Promise((r) => { setTimeout(r); }); expect(early()).toBe(0); } }
    expect(a.parts()).toBeGreaterThan(4000);
  });
  it('lays out the country round the camera, lets it rise unseen, and lets go of it behind', async () => {
    const asked = vi.spyOn(Desk.prototype, 'town'), dropped = vi.spyOn(Desk.prototype, 'drop'), a = await start([place('whitebridge', [0, 0], 'andoran', 'town')]);
    const squares = () => new Set(asked.mock.calls.map(([o]) => o.place.id).filter((id) => id.startsWith('country/')));
    a.look([6, 0], 40 * MILE); await a.run(50);
    expect(squares().size).toBe(0); // too high up
    a.look([6, 0], 900, 0, -0.3); await a.run(400);
    const first = squares().size;
    expect(first).toBeGreaterThan(4);
    const homes = a.shown().filter((p) => p.use === Use.House);
    expect(homes.length).toBeGreaterThan(5);
    for (const p of homes) if (p.feet > 7 * MILE) expect(p.size).toBe(0);
    a.look([60, 0], 900, 0, -0.3); await a.run(400);
    expect(dropped.mock.calls.length).toBeGreaterThanOrEqual(first);
  });
  it('stands blocks for houses of every kind, and never in a river through the town', async () => {
    const narrow = (x: number) => ({ id: 'r', name: 'r', type: 'river', importance: 1, points: [[x, 20, 0, 0.03], [x, -20, 0, 0.03]] }) as unknown as Line;
    for (const [id, culture, type, x] of [['emonds-field', 'two-rivers', 'village', 5], ['katar', 'domani', 'town', 5], ['harad-dakar', 'generic', 'ruin', 5], ['jehannah', 'ghealdanin', 'city', 0.1], ['baerlon', 'andoran', 'town', 0.1]] as const) {
      const a = await start([place(id, [0, 0], culture, type)], 'low', [narrow(x)]);
      a.look([0, 0], 1.7 * MILE, 0, -1.57); await a.run(500); // where none has given way to its near self
      const cover = (of: (use: number) => boolean) => a.shown().filter(({ use, size, data: d }) => of(use) && size > 0.5 && d[AT.tall] * MILE > 4 && d[AT.up] < 5 / MILE);
      const area = (list: Shown[]) => list.reduce((n, { data: d }) => n + Math.hypot(d[0], d[2]) * Math.hypot(d[DEEP], d[DEEP + 2]), 0), houses = area(cover((u) => u === Use.House));
      expect(houses, id).toBeGreaterThan(0);
      for (const up of [6, 11, 18]) {
        a.look([0, 0], up * MILE, 0, -1.57); await a.run(60);
        const far = cover((u) => u === Use.Ward || u === Use.House);
        expect(area(far) / houses, `${id} from ${up} miles`).toBeGreaterThan(0.75);
        for (const { row, data: d } of far) expect(Math.abs(row[0] + d[AT.x] - x), `${id} from ${up} miles`).toBeGreaterThan(0.015);
      }
      settlements.dispose!(); vi.restoreAllMocks();
    }
  });
  it.each([['cairhien-city', 'cairhienin', 'city', -1.25, 30, 120], ['caemlyn', 'andoran', 'city', -3.2, 50, 120], ['baerlon', 'andoran', 'town', -0.9, 12, 50], ['tear-city', 'tairen', 'city', -3, 30, 120]] as const)('covers the same ground at %s from the street to 120 miles up, and keeps off its river', async (id, culture, type, x, whole, last) => {
    const miles = [0.01, 0.3, 1, 3, 5, 8, 12, 20, 30, 50, 80, 120];
    const river = { id: 'r', name: 'r', type: 'river', importance: 1, points: [[x, 20, 0, 0.3], [x, -20, 0, 0.3]] } as unknown as Line;
    const a = await start([place(id, [0, 0], culture, type)], 'low', [river]), edges: number[][] = [];
    for (const up of miles.filter((m) => m <= last)) { // a small town is too small to draw from higher up
      a.look([0, 0], up * MILE, 0, -Math.PI / 2 + 0.001); await a.run(up === miles[0] ? 700 : 150);
      const edge = [Infinity, -Infinity, Infinity, -Infinity];
      let bank = Infinity;
      for (const { row, data: d, use, size } of a.shown()) if (use !== Use.Field && !inCountry(row)) {
        const k = (use > 4 || use === Use.House || size > 0.99 ? 1 : size) / 2, w = (Math.abs(d[0]) + Math.abs(d[DEEP])) * k, h = (Math.abs(d[2]) + Math.abs(d[DEEP + 2])) * k, e = row[0] + d[AT.x], n = row[1] + d[AT.z];
        const over = id === 'cairhien-city' && e + w < x - 0.15; // its granaries, on the far bank
        if ((use === Use.House || use > 4) && !over) bank = Math.min(bank, e - w); // docks may stand in the water
        edge[0] = Math.min(edge[0], e - w); edge[1] = Math.max(edge[1], e + w); edge[2] = Math.min(edge[2], n - h); edge[3] = Math.max(edge[3], n + h);
      }
      if (up >= whole) edges.push(edge); // all of it is in the picture
      expect(bank, `${id} at ${up}`).toBeGreaterThan(x + 0.15);
    }
    const wide = edges[0][1] - edges[0][0];
    // Never more ground than from where all of it is first in the picture, and only the outermost scraps may be too small to draw.
    edges.forEach((e, n) => e.forEach((v, i) => {
      const out = ((v - edges[0][i]) / wide) * (i % 2 ? 1 : -1);
      expect(out, `${id}, edge ${i} at height ${n}`).toBeLessThan(0.005);
      expect(out, `${id}, edge ${i} at height ${n}`).toBeGreaterThan(-0.08);
    }));
    settlements.dispose!(); vi.restoreAllMocks();
  });
  it('keeps the same houses, of the same colours, while the camera pans', async () => {
    const a = await start([CAEMLYN]), marks = () => new Map(a.shown().map((p) => [p.data.join(), p]));
    a.look([0.3, -0.8], 300, 0, -0.3); await a.run(500);
    const before = marks();
    a.look([0.302, -0.799], 300, 0.06, -0.3); await a.run(60, 0.01);
    const after = marks();
    a.look([0.3, -0.8], 300, 0, -0.3); // of those, the ones that were in view before the turn
    const both = [...marks()].filter(([m]) => after.has(m));
    // A district that has just changed to its near houses (row[7] runs to 1 in 0.8 s) has other parts, which begin as copies of the far ones.
    const rest = both.filter(([, p]) => p.row[7] === 0 || p.row[7] === 1);
    expect(rest.length).toBeGreaterThan(both.length * 0.9);
    expect(rest.filter(([m]) => before.has(m)).length / rest.length).toBeGreaterThan(0.98);
  });
  // As tall as the city is wide, and seen from straight above: all of it comes within reach of near houses at once.
  // With a third less room than there is, as the steering has to hold whatever the limits are.
  it.each([[800, 1.6, 5000, 0], [1180, 0.69, 6000, 0], [844, 0.46, 5000, 0], [1024, 1.33, 6000, 0], [1024, 1.33, 6000, 60], [1024, 1.33, 6000, 300]])('does not bring near houses and take them away again over a whole city, on a screen %i tall, %f wide, from %i feet at %i feet a second', async (tall, aspect, feet, speed) => {
    const full = Pool.prototype.fullness;
    vi.spyOn(Pool.prototype, 'fullness').mockImplementation(async function (this: Pool, cap: number) { return 1.5 * await full.call(this, cap); });
    const a = await start([CAEMLYN], 'low', [], tall, aspect), at: number[] = [];
    a.look([0, 0], feet, 0, -1.57);
    for (let i = 0; i < 80; i++) await a.run(12); // the shaders are warm by then
    for (let i = 0; i < 30; i++) { a.look([0, (i * speed * 0.72) / MILE], feet, 0, -1.57); await a.run(12); at.push(uSeen.value); if (!speed) expect(warmth.waiting).toBe(0); }
    let turns = 0, way = 0; // how often detail went from less to more and back
    for (let i = 1, top = at[0], low = at[0]; i < at.length; i++) {
      top = Math.max(top, at[i]); low = Math.min(low, at[i]);
      if (at[i] < top * 0.97 && way !== -1) { way = -1; turns++; low = at[i]; } else if (at[i] > low * 1.03 && way !== 1) { way = 1; turns++; top = at[i]; }
    }
    expect(turns).toBeLessThan(speed ? 3 : 1);
  });
  it('lets details grow without a jump', async () => {
    const a = await start([place('tear-city', [0, 0], 'tairen')]), details = () => new Map(a.shown().filter((p) => p.big).map((p) => [p.id, p.size]));
    a.look([0.1, -0.5], 200, 0, -0.25); await a.run(500);
    let was = details(), came = 0;
    expect(was.size).toBeGreaterThan(600);
    for (let i = 1; i < 90; i++) {
      a.look([0.1, -0.5 + i * 0.006], 200, 0, -0.25); await a.run(2); // 300 feet a second
      const now = details();
      for (const [k, v] of now) { if (!was.has(k)) came++; expect(v - (was.get(k) ?? 0)).toBeLessThan(0.3); }
      was = now;
    }
    expect(came).toBeGreaterThan(1000);
  });
  it('brings the fields of a small town in a few at a time', async () => {
    const a = await start([place('emonds-field', [0, 0], 'andoran', 'village')]);
    const counts: number[] = [];
    for (let miles = 9; miles > 0.7; miles *= 0.95) { a.look([0, -miles], 900, 0, -0.1); await a.run(counts.length ? 20 : 400); counts.push(a.shown().filter((p) => p.use === Use.Field).length); }
    const most = Math.max(...counts);
    expect(most).toBeGreaterThan(300);
    for (let i = 1; i < counts.length; i++) expect(Math.abs(counts[i] - counts[i - 1])).toBeLessThan(most * 0.4);
  });
  it('keeps a town on the card while the camera turns', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(0); // a slow machine would still be building the town on the second turn
    const a = await start([CAEMLYN]), turn = async () => { for (let i = 0; i <= 105; i++) { a.look([0.2, -1.1], 200, i * 0.06, -0.25); await a.run(3, 1 / 60); } };
    a.look([0.2, -1.1], 200, 0, -0.25); await a.run(500);
    const sent = vi.spyOn(Picked.prototype, 'send');
    await turn();
    const first = sent.mock.calls.length;
    expect(first).toBeGreaterThan(1000);
    sent.mockClear();
    await turn();
    expect(sent.mock.calls.length).toBeLessThan(first / 100); // a few come in late, as a phone settles on how much it can draw
  });
  it('sends nothing new from high up', async () => {
    const a = await start([CAEMLYN, TEAR]);
    a.look([0, -20], 40 * MILE, 0, -1.2); await a.run(600);
    expect(a.parts()).toBeGreaterThan(10);
    const sent = vi.spyOn(Picked.prototype, 'send');
    for (let i = 0; i < 20; i++) { a.look([0, -20 + i * 0.1], 40 * MILE, 0, -1.2); await a.run(3); }
    expect(sent.mock.calls.length).toBeLessThan(20);
  });
  it.each([['caemlyn', 'andoran', -0.9], ['tear-city', 'tairen', -0.9], ['chachin', 'kandori', -0.7], ['illian-city', 'illianer', -0.8]])('stays within the phone budget in and over %s', async (id, culture, y) => {
    const a = await start([place(id, [0, 0], culture)]);
    for (const feet of [40, 900, 5000]) {
      a.look([0, y], feet, 0, feet > 500 ? -0.5 : -0.1); await a.run(400);
      expect(a.triangles()).toBeLessThan(700_000);
      expect(a.calls()).toBeLessThan(400); // here all kinds ever seen count: stones and stalls are some fifty of them, at about 0.01 ms each
    }
  });
  it('lets people stand in the street and not walk through walls', async () => {
    const a = await start([CAEMLYN]);
    a.look([0.4, -2.4], 40); await a.run(500);
    const spot = standingSpot([0.3, -2.1])!;
    expect(isBlocked(spot.pos)).toBe(false);
    // Round that spot, where the houses of the New City stand close. Farther out half of it is gardens.
    let hits = 0;
    for (let i = 0; i < 400; i++) if (isBlocked([spot.pos[0] - 0.05 + (i % 20) / 200, spot.pos[1] - 0.05 + Math.floor(i / 20) / 200])) hits++;
    expect(hits).toBeGreaterThan(20);
    expect(standingSpot([50, 50])).toBeNull();
  });
  it('keeps the broken walls of a ruin when people come near', async () => {
    const a = await start([place('shadar-logoth', [0, 0], 'aridhol', 'ruin')]);
    a.look([0, -0.5], 1300, 0, -0.5); await a.run(500);
    const far = a.parts();
    a.look([0, -0.5], 30); await a.run(500);
    expect(a.parts()).toBeGreaterThan(far * 0.25);
  });
  it('has the town where a trip ends built by the time one is there', async () => {
    const a = await start([place('fal-dara', [0, 0], 'shienaran', 'town'), TEAR]);
    a.look([0, 700], 400 * MILE, Math.PI, -0.4); // over the sea, with its back to both
    await a.run(200);
    expect(isBuilt('fal-dara')).toBe(false);
    bound.to = { pos: [0, -0.8], up: 0.5 };
    await a.run(700);
    a.look([0, -0.8], 3000, 0, -0.5); await a.run(1);
    bound.to = null;
    expect(planned.ids!.has('fal-dara')).toBe(true);
    await a.run(40); // it comes up at once
    expect(isBuilt('fal-dara')).toBe(true);
    expect(a.parts()).toBeGreaterThan(2000);
  });
  it('puts up a town though the ground under its neighbour goes on changing', async () => {
    const a = await start([CAEMLYN, place('fal-dara', [0.5, 9], 'shienaran', 'town')]);
    a.look([0, -3], 12_000, 0, -0.2);
    for (let i = 0; i < 400; i++) { for (const sharpened of a.refine) sharpened(-3, -3, 3, 3); await a.run(1); }
    expect([isBuilt('caemlyn'), isBuilt('fal-dara')]).toEqual([true, true]);
  });
  it('opens a town from its file, and has the desk draw up only its streets', async () => {
    const TOWN = place('whitebridge', [0, 0], 'andoran', 'town'), eye = async (a: Awaited<ReturnType<typeof start>>) => { a.look([0, -0.15], 60, 0, -0.1); await a.run(500); return new Set(a.shown().map((p) => p.id)); };
    const a = await start([TOWN]), plain = await eye(a), [town] = (await townsOf(a.ctx.world)).towns;
    const through = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
    const { site, shift } = through<{ site: Site; shift: [number, number] }>(surveyOf(a.ctx, town)), { walk: _, insides: __, ...numbers } = through(new Draughtsman().town({ key: 1, place: town.place, site }));
    settlements.dispose!();
    const look = lookAt(TOWN, story.now), asked = vi.spyOn(Desk.prototype, 'town');
    for (const [gist, full] of [[gistOf(numbers.keys, numbers.districts), 0], [1, 1]] as const) { // the second file holds some other town
      const body = gzipSync(write({ site, shift, town: numbers, gist }));
      vi.stubGlobal('fetch', async (path: string) => { expect(path).toBe('towns/whitebridge.abc.bin'); return new Response(body); });
      asked.mockClear();
      const b = await start([TOWN], 'low', [], 800, 0.45, { whitebridge: { [look]: 'abc' } });
      b.look([0, -0.15], 60, 0, -0.1);
      for (let i = 0; i < 400 && !isBuilt('whitebridge'); i++) { await b.run(1); await new Promise((r) => { setTimeout(r, 5); }); } // files are opened beside the frames
      await b.run(40);
      expect(b.parts()).toBeGreaterThan(plain.size / 3);
      const now = await eye(b);
      const towns = asked.mock.calls.filter(([o]) => !o.place.id.startsWith('country'));
      expect([towns.filter(([o]) => !o.quiet).length, towns.filter(([o]) => o.quiet).length]).toEqual([full, 1]);
      expect(Math.abs(now.size / plain.size - 1)).toBeLessThan(0.02);
      expect(isBuilt('whitebridge')).toBe(true);
      expect(standingSpot([0, 0])).not.toBeNull();
      settlements.dispose!();
    }
  });
});
