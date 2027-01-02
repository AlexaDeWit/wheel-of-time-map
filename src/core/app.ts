import { ColorManagement, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Frame, type Layer } from '../contracts';
import flight, { type FlightService } from '../flight';
import { createBus } from './bus';
import { FirstView } from '../opening';
import { closest } from './solids';
import { caveAt } from './caves';
import { pageIsOld } from './fresh';
import { Globe, globe, plainTable, useGlobe } from './globe';
import { standingFt } from './ground';
import { keepFiles } from './kept';
import { layers, terrain } from './layers';
import { fetchFirst, loadWorld } from './loader';
import { breath, Clock, late, took } from './motion';
import { open } from './rooms';
import { Post } from './post';
import { MOST_TILES, SlowFrameWatch, startQuality } from './quality';
import { pickers } from './picked';
import { countRight, sceneUniforms, sideBySide, warmth } from './shader';
import { MovingSpace } from './space';
import { applyCss, loadStyle } from './styles';
import { skipUnseen } from './view';

export interface Stats {
  frames: number; drawCalls: number; triangles: number;
  /** Objects that stay hidden until their shaders are made. */
  waiting: number;
  /** Pieces of ground in view that have not loaded yet. */
  missing: number;
  /** Milliseconds of script in the last frame, by layer, plus `render`. */
  parts: Record<string, number>;
}
export interface MapHandle { ctx: Ctx; flight: FlightService; ready: Promise<void>; stats: Stats }

/** The browser can't draw the map at all. */
export class NoWebGPU extends Error {}

/** The renderer, or null where there is no WebGPU. */
async function startDrawing(trackTimestamp: boolean, onLost: () => void): Promise<WebGPURenderer | null> {
  const card = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); // the one three asks for
  if (!card) return null;
  // Without a graphics card, smoothing edges makes every triangle take four times as long.
  const software = card.info?.architecture === 'swiftshader';
  const renderer = new WebGPURenderer({ antialias: !software, reversedDepthBuffer: true, alpha: false, powerPreference: 'high-performance', trackTimestamp,
    // Every device gives 256, and most far more. One tile of the ground takes one.
    requiredLimits: { maxTextureArrayLayers: Math.min(MOST_TILES, card.limits.maxTextureArrayLayers) } });
  // Our shaders write screen colours themselves, so three needs no last pass to turn linear ones into them.
  renderer.outputColorSpace = ColorManagement.workingColorSpace;
  await renderer.init();
  if (!(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend) return null; // three fell back to WebGL
  // A phone may take the graphics card away, for example from a page in the background. Nothing brings it back but a new start.
  const report = renderer.onDeviceLost;
  renderer.onDeviceLost = (info) => { report.call(renderer, info); renderer.setAnimationLoop(null); onLost(); };
  countRight(renderer);
  sideBySide(renderer);
  return renderer;
}

export async function startApp(root: HTMLElement, onLost: () => void, { times = false }: { /** Time the graphics card's work, for the recorder. */ times?: boolean } = {}): Promise<MapHandle> {
  const params = new URLSearchParams(location.search);
  let lost = false;
  const layout = import('../../world/skeleton/globe.json'), drawing = startDrawing(times, () => { lost = true; onLost(); }); // while the world is still on its way
  drawing.catch(() => {}); // heard below
  const [{ world, asset }, style] = await Promise.all([loadWorld(params.get('world')).then(fetchFirst), loadStyle(params.get('style'))]);
  if (await pageIsOld(world.meta.page, [...document.scripts].map((s) => s.src), location.href)) {
    location.reload();
    await new Promise(() => {}); // nothing more happens on this page
  }
  const { quality, locked } = startQuality(params.get('tier'));

  useGlobe(new Globe(world.meta, asset('').endsWith('/world/') ? (await layout).default : plainTable()));

  applyCss(style, document.documentElement); // first, because what one reads when there is no WebGPU wears it too
  const renderer = await drawing;
  if (!renderer) throw new NoWebGPU();
  if (lost) return new Promise(() => {}); // onLost has said so
  renderer.info.autoReset = false;
  root.append(renderer.domElement);
  const ui = document.createElement('div');
  ui.id = 'ui';
  root.append(ui);

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.01, 1000);
  const space = new MovingSpace(world.meta);
  space.origin = [Math.round(world.meta.start.pos[0]), Math.round(world.meta.start.pos[1])];
  [space.patternOrigin.x, space.patternOrigin.y] = space.origin;
  const bus = createBus();
  const post = new Post(renderer);
  const ctx: Ctx = { renderer, scene, camera, ui, world, space, bus, quality, style, asset,
    terrain: terrain.service, flight: flight.service };

  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  bus.on('quality', resize);
  resize();
  post.restyle(style);

  const stats: Stats = { frames: 0, drawCalls: 0, triangles: 0, waiting: 0, missing: 0, parts: {} };

  // One broken layer must not take the map down: it is reported and left out.
  const running: Layer[] = [];
  const start = async (layer: Layer) => {
    try {
      const before = ctx.style;
      await layer.init(ctx);
      if (ctx.style !== before) layer.restyle(ctx.style); // the style changed while it was starting
      running.push(layer);
    } catch (e) { console.error(`Layer "${layer.name}" failed to start`, e); }
  };
  const update = (layer: Layer, f: Frame) => {
    const start = performance.now();
    try { layer.update(f); stats.parts[layer.name] = performance.now() - start; } catch (e) {
      console.error(`Layer "${layer.name}" stopped`, e);
      running.splice(running.indexOf(layer), 1);
    }
  };

  let wanted = 0;
  bus.on('style', async ({ id }) => {
    const turn = ++wanted;
    try {
      const next = await loadStyle(id);
      if (turn !== wanted) return; // a later choice overtook this one
      ctx.style = next;
      applyCss(next, document.documentElement);
      post.restyle(next);
      for (const l of [...running]) {
        try { l.restyle(next); } catch (e) { console.error(`Layer "${l.name}" could not change style`, e); }
      }
    } catch (e) { console.error(`Style "${id}" could not be applied`, e); }
  });

  await start(flight);
  // One after another, with room between them for a frame: together they take half a second or more, and the ground can load meanwhile.
  const ready = (async () => {
    const begun: Promise<void>[] = [];
    for (let i = 0, from = performance.now(); i < layers.length; i++) {
      begun.push(start(layers[i]));
      if (performance.now() - from > 8) { await breath(); from = performance.now(); }
    }
    await Promise.all(begun);
  })();

  const slow = new SlowFrameWatch(), clock = new Clock();
  let opening: FirstView | null = new FirstView();
  let last = performance.now(), built = last, clear = Infinity; // miles above the ground, in the last frame
  const time0 = last;
  renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (opening?.step(now, late.ground, warmth.missed)) { opening = null; void keepFiles(ctx); } // about the last frame, so that one which fails can't keep the bar up
    const { tier } = quality;
    if (!locked && slow.step(dt, quality)) { if (quality.tier === tier) resize(); else bus.emit('quality', quality); }
    const f: Frame = { dt: clock.step(dt), time: (now - time0) / 1000, altitudeMiles: 0 };

    if (running.includes(flight)) update(flight, f);
    space.follow(camera, clear);
    globe!.settle(space.origin, camera.position);
    f.altitudeMiles = camera.position.y;
    // Near and far follow the height above ground, which keeps depth precise from street level to space.
    // On a terrace high over the land, that is the ground. Under a roof a wall may be right beside one.
    const { pos } = ctx.flight, cave = caveAt(pos, (camera.position.y / space.exaggeration) * FEET_PER_MILE), close = cave && cave.roofFt < Infinity ? 1 : open.close;
    const ground = space.toScene(pos, Math.max(standingFt(ctx.terrain, pos, (camera.position.y / space.exaggeration) * FEET_PER_MILE), cave && cave.roofFt === Infinity ? cave.floorFt : -Infinity)).y;
    clear = Math.max(0.001, camera.position.y - ground);
    camera.near = Math.max(0.0005, clear * 0.05, (camera.position.y - 20) * 0.6) * (1 - close) + 0.000075 * close; // nothing stands 20 miles tall, so low coasts stay clear of the sea
    camera.near = Math.min(camera.near, Math.max(0.000075, (closest.ft * 0.5) / FEET_PER_MILE)); // a wall that one slides along is nearer than the ground
    camera.far = Math.min(24_000, 400 + camera.position.y * 60);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    sceneUniforms.uExaggeration.value = space.exaggeration;
    sceneUniforms.uTime.value = f.time;
    const wrap = (v: number) => ((v % 1024) + 1024) % 1024;
    sceneUniforms.uOrigin.value.set(wrap(space.patternOrigin.x), wrap(space.patternOrigin.y));

    ctx.style.update?.(f);
    const building = performance.now();
    for (const l of [...running]) if (l !== flight) update(l, f);
    took(performance.now() - building, building - built);
    built = building;

    skipUnseen(scene, camera);

    renderer.info.reset();
    warmth.missed = 0;
    warmth.opening = !!opening;
    const drawing = performance.now();
    post.render(scene, camera, quality);
    stats.parts.render = performance.now() - drawing;
    stats.frames++;
    stats.waiting = warmth.waiting + warmth.missed;
    stats.missing = late.ground;
    stats.drawCalls = renderer.info.render.drawCalls;
    stats.triangles = renderer.info.render.triangles;
    for (const p of pickers) stats.triangles += p.triangles;
  });

  return { ctx, flight: flight.service, ready, stats };
}
