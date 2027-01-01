// Moves the camera. rig.ts holds how it moves, gestures.ts and steering.ts what people do with their hands.
import { PerspectiveCamera } from 'three/webgpu';
import type { Ctx, Flight, ServiceLayer, XY } from '../contracts';
import { globe } from '../core/globe';
import { standingFt } from '../core/ground';
import { isBlocked } from '../layers/settlements/footprint';
import { Controls } from './controls';
import { Gestures } from './gestures';
import { Landing } from './landing';
import { AFOOT, Rig } from './rig';
import { dropKeys, listenForKeys, readSteering } from './steering';
import { RAD } from './view';

export interface FlightService extends Flight {
  /** Puts the camera somewhere at once. For scripts that fly a fixed route. */
  place(p: XY, clearMiles: number, headingDeg: number, pitchDeg: number): void;
}

const off = new AbortController();
let ctx: Ctx;
let rig: Rig | undefined;
let controls: Controls;
let gestures: Gestures;
let landing: Landing;
let enabled = true;
let northward = false;

const service: FlightService = {
  get pos() { return rig?.pos ?? [0, 0]; },
  get altitudeMiles() { return rig?.y ?? 10; },
  get headingDeg() { return rig?.heading ?? 0; },
  get enabled() { return enabled; },
  set enabled(on) {
    enabled = on;
    if (!rig) return;
    gestures.enabled = controls.enabled = on;
    if (!on) dropKeys();
  },
  place(p, clear, heading, pitch) { northward = false; landing?.cancel(); rig?.place(p, clear, heading, pitch); },
  land(p) { northward = false; return rig ? landing.land(p) : Promise.resolve(); },
  flyTo(p, opts) { northward = false; landing?.cancel(); return rig?.flyTo(p, opts) ?? Promise.resolve(); },
};

/** The first thing one sees: the Westlands from orbit, with the Wheel rising behind them, as large as the screen allows. */
function open(rig: Rig, camera: Ctx['camera']) {
  const tall = camera instanceof PerspectiveCamera ? (camera.fov / 2) * RAD : 27.5 * RAD, wide = camera instanceof PerspectiveCamera ? Math.atan(Math.tan(tall) * camera.aspect) : tall;
  rig.place([-500, -1100], globe!.radius / Math.sin(Math.min(wide * 0.95, tall * 0.6)) - globe!.radius, 345, -81);
}

const flight: ServiceLayer<FlightService> = {
  name: 'flight', service,
  init(c) {
    ctx = c;
    const { signal } = off, mine = new Rig(c.world.meta, (p) => standingFt(ctx.terrain, p), isBlocked, globe);
    rig = mine;
    if (globe) open(mine, c.camera);
    c.camera.rotation.order = 'YXZ';
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    mine.calm = still.matches;
    still.addEventListener('change', () => { mine.calm = still.matches; }, { signal });
    landing = new Landing(c, mine);
    const touched = () => { northward = false; landing.cancel(); controls.dismissHint(); };
    const faceNorth = () => { mine.stop(); northward = true; };
    controls = new Controls(c.ui, touched, faceNorth, () => { void (mine.clear < AFOOT ? landing.rise() : landing.land()); });
    gestures = new Gestures(c.renderer.domElement, mine, touched, (p) => { void landing.land(p); }, signal, (gear) => controls.showSpeed(gear));
    listenForKeys(() => enabled, touched, faceNorth, signal);
    addEventListener('blur', () => controls.drop(), { signal });
    service.enabled = enabled;
  },
  update({ dt }) {
    if (!rig) return;
    const { camera, space } = ctx;
    if (camera instanceof PerspectiveCamera) {
      rig.lens.tanV = Math.tan((camera.fov / 2) * RAD);
      rig.lens.aspect = camera.aspect;
    }
    const steer = readSteering(controls.touch);
    if (!enabled) steer.ahead = steer.side = steer.turn = steer.climb = steer.nod = 0;
    gestures.frame(dt, Boolean(steer.ahead || steer.side || steer.turn || steer.climb));
    landing.update(dt, !gestures.busy && !steer.ahead && !steer.side && !steer.turn && !steer.climb && !steer.nod);
    rig.step(dt, steer);
    if (steer.turn) northward = false;
    if (northward) {
      const left = ((rig.heading + 180) % 360) - 180, turn = rig.calm || Math.abs(left) < 0.2 ? left : left * (1 - Math.exp(-dt / 0.16));
      if (rig.pitch < -8) rig.orbit(-turn, 0); else rig.look(-turn, 0);
      if (turn === left) northward = false;
    }
    const at = space.toScene(rig.pos);
    camera.position.set(at.x, rig.y, at.z);
    camera.rotation.set(rig.pitch * RAD, -rig.heading * RAD, rig.roll * RAD);
    controls.update(rig.heading, rig.clear < AFOOT);
  },
  restyle() {},
  dispose() { off.abort(); controls.dispose(); },
};
export default flight;
