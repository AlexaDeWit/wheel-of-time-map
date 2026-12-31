// STUB, owned by the Flight piece. Drag to look, wheel to climb or drop, WASD or arrows to move.
import type { Ctx, Flight, ServiceLayer, XY } from '../contracts';

const RAD = Math.PI / 180;
const CLEARANCE = 0.05;
const keys = new Set<string>();
const off = new AbortController();
let ctx: Ctx;
let pitch = 0;
let trip: { from: XY; dx: number; dy: number; alt0: number; alt1: number; t: number; seconds: number; done: () => void } | null = null;

const state = { pos: [0, 0] as XY, altitudeMiles: 10, headingDeg: 0, enabled: true };
/** Shortest way round the world from a to b. */
const lapDelta = (a: number, b: number) => {
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, d = b - a;
  return d - Math.round(d / lap) * lap;
};

const service: Flight = {
  get pos() { return state.pos; },
  get altitudeMiles() { return state.altitudeMiles; },
  get headingDeg() { return state.headingDeg; },
  get enabled() { return state.enabled; },
  set enabled(on) { state.enabled = on; if (!on) keys.clear(); },
  flyTo(p, { altitudeMiles = state.altitudeMiles, seconds = 2 } = {}) {
    trip?.done();
    return new Promise((done) => {
      trip = { from: state.pos, dx: lapDelta(state.pos[0], p[0]), dy: p[1] - state.pos[1], alt0: state.altitudeMiles, alt1: altitudeMiles, t: 0, seconds, done };
    });
  },
};

const flight: ServiceLayer<Flight> = {
  name: 'flight', service,
  init(c) {
    ctx = c;
    const { start } = c.world.meta;
    Object.assign(state, { pos: start.pos, altitudeMiles: start.altitudeMiles, headingDeg: start.headingDeg });
    pitch = start.pitchDeg;
    c.camera.rotation.order = 'YXZ';
    const el = c.renderer.domElement, { signal } = off;
    el.addEventListener('pointerdown', (e) => el.setPointerCapture(e.pointerId), { signal });
    el.addEventListener('pointermove', (e) => {
      if (!e.buttons || !state.enabled) return;
      state.headingDeg = (state.headingDeg - e.movementX * 0.15 + 360) % 360;
      pitch = Math.min(89, Math.max(-89, pitch + e.movementY * 0.15));
    }, { signal });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (state.enabled) state.altitudeMiles *= Math.exp(e.deltaY * 0.001);
    }, { signal, passive: false });
    addEventListener('keydown', (e) => {
      if (state.enabled && !(e.target instanceof HTMLInputElement)) keys.add(e.code);
    }, { signal });
    addEventListener('keyup', (e) => keys.delete(e.code), { signal });
    addEventListener('blur', () => keys.clear(), { signal });
  },
  update({ dt }) {
    const { space, terrain, camera, world: { meta } } = ctx;
    const axis = (plus: string[], minus: string[]) => Number(plus.some((k) => keys.has(k))) - Number(minus.some((k) => keys.has(k)));
    const ahead = axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']), side = axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);
    let [x, y] = state.pos;
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / Math.max(trip.seconds, 1e-3));
      const e = trip.t * trip.t * (3 - 2 * trip.t);
      x = trip.from[0] + trip.dx * e;
      y = trip.from[1] + trip.dy * e;
      state.altitudeMiles = trip.alt0 * (trip.alt1 / trip.alt0) ** e;
      if (trip.t === 1) { trip.done(); trip = null; }
    } else if (ahead || side) {
      const step = dt * Math.max(0.3, state.altitudeMiles * 0.8), h = state.headingDeg * RAD;
      x += (Math.sin(h) * ahead + Math.cos(h) * side) * step;
      y += (Math.cos(h) * ahead - Math.sin(h) * side) * step;
    }
    const lap = meta.xMax - meta.xMin;
    x -= Math.floor((x - meta.xMin) / lap) * lap;
    state.pos = [x, Math.min(meta.yMax, Math.max(meta.yMin, y))];
    const at = space.toScene(state.pos, Math.max(0, terrain.elevFt(state.pos)));
    state.altitudeMiles = Math.min(9000, Math.max(at.y + CLEARANCE, state.altitudeMiles));
    camera.position.set(at.x, state.altitudeMiles, at.z);
    camera.rotation.set(pitch * RAD, -state.headingDeg * RAD, 0);
  },
  restyle() {},
  dispose() { off.abort(); },
};
export default flight;
