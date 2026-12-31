import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Ctx, Frame, Layer } from '../contracts';
import flight, { type FlightService } from '../flight';
import { createBus } from './bus';
import { SkylineCulling } from './culling';
import { layers, terrain } from './layers';
import { loadWorld } from './loader';
import { Post } from './post';
import { SlowFrameWatch, startQuality } from './quality';
import { sceneUniforms } from './shader';
import { MovingSpace } from './space';
import { applyCss, loadStyle } from './styles';

export interface Stats {
  frames: number; drawCalls: number; triangles: number;
  /** Milliseconds of script in the last frame, by layer, plus `culling` and `render`. */
  parts: Record<string, number>;
  culling: SkylineCulling['stats'];
}
export interface MapHandle { ctx: Ctx; flight: FlightService; ready: Promise<void>; stats: Stats }

export async function startApp(root: HTMLElement): Promise<MapHandle> {
  const params = new URLSearchParams(location.search);
  const [{ world, asset }, style] = await Promise.all([loadWorld(params.get('world')), loadStyle(params.get('style'))]);
  const { quality, locked } = startQuality(params.get('tier'));

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  root.append(renderer.domElement);
  const ui = document.createElement('div');
  ui.id = 'ui';
  root.append(ui);

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.01, 1000);
  const space = new MovingSpace(world.meta);
  space.origin = world.meta.start.pos;
  [space.patternOrigin.x, space.patternOrigin.y] = space.origin;
  const bus = createBus();
  const post = new Post(renderer);
  const culling = new SkylineCulling(space, terrain.service, world.meta.xMax - world.meta.xMin);
  culling.occlusion = params.get('cull') !== 'off';
  const ctx: Ctx = { renderer, scene, camera, ui, world, space, bus, quality, style, asset,
    terrain: terrain.service, culling, flight: flight.service };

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
  applyCss(style, document.documentElement);
  post.restyle(style);

  const stats: Stats = { frames: 0, drawCalls: 0, triangles: 0, parts: {}, culling: culling.stats };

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
  const ready = Promise.all(layers.map(start)).then(() => {});

  const slow = new SlowFrameWatch();
  let last = performance.now();
  const time0 = last;
  renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (!locked && slow.step(dt, quality)) bus.emit('quality', quality);
    const f: Frame = { dt: Math.min(dt, 0.1), time: (now - time0) / 1000, altitudeMiles: 0 };

    if (running.includes(flight)) update(flight, f);
    space.follow(camera);
    f.altitudeMiles = camera.position.y;
    // Near and far follow the height above ground, which keeps depth precise from street level to space.
    const ground = space.toScene(ctx.flight.pos, ctx.terrain.elevFt(ctx.flight.pos)).y;
    const clear = Math.max(0.01, camera.position.y - Math.max(0, ground));
    camera.near = Math.max(0.002, clear * 0.05);
    camera.far = Math.min(24_000, 400 + camera.position.y * 60);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    sceneUniforms.uExaggeration.value = space.exaggeration;
    sceneUniforms.uPropScale.value = space.propScale;
    sceneUniforms.uTime.value = f.time;
    const wrap = (v: number) => ((v % 1024) + 1024) % 1024;
    sceneUniforms.uOrigin.value.set(wrap(space.patternOrigin.x), wrap(space.patternOrigin.y));

    culling.update(camera, clear);
    ctx.style.update?.(f);
    for (const l of [...running]) if (l !== flight) update(l, f);

    renderer.info.reset();
    stats.parts.culling = culling.stats.ms; // also part of the time of the layer that asked first
    const drawing = performance.now();
    post.render(scene, camera, quality);
    stats.parts.render = performance.now() - drawing;
    stats.frames++;
    stats.drawCalls = renderer.info.render.calls;
    stats.triangles = renderer.info.render.triangles;
  });

  return { ctx, flight: flight.service, ready, stats };
}
