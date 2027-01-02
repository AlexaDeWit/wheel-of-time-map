// Moves the camera. rig.ts holds how it moves, gestures.ts and steering.ts what people do with their hands.
import { PerspectiveCamera } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Flight, type ServiceLayer, type XY } from '../contracts';
import { globe } from '../core/globe';
import { headingOf, open as house, outOf } from '../core/rooms';
import { houseOf, waysIn } from '../core/doors';
import { bound } from '../core/bound';
import { caveAt, deckAt, openDeck } from '../core/caves';
import { standingFt } from '../core/ground';
import { solidity, Surroundings } from '../core/solids';
import { EXAGGERATION } from '../core/scale';
import { isBlocked } from '../layers/settlements/footprint';
import { Controls } from './controls';
import { Door } from './door';
import { Gestures } from './gestures';
import { Indoors } from './indoors';
import { Landing } from './landing';
import { Notice } from './notice';
import { AFOOT, MIN_CLEAR, Rig, type Pose } from './rig';
import { dropKeys, listenForKeys, readSteering } from './steering';
import { RAD } from './view';

export interface FlightService extends Flight {
  /** Puts the camera somewhere at once. For scripts that fly a fixed route. */
  place(p: XY, clearMiles: number, headingDeg: number, pitchDeg: number): void;
  /** Is what looks solid solid? Scripts that hold a key and must come out at the same place each time say no. */
  solid: boolean;
  /** The same for a pose, also in a room. */
  put(pose: Pose): void;
  /** Lets a ride steer until it gives null. True if it got there, false if a hand or another flight took over. */
  follow(ride: Ride): Promise<boolean>;
  /** Goes up whenever a hand, a panel or a call moves the camera or stops it. So one can tell if a trip was left alone. */
  readonly moves: number;
  readonly pose: Pose;
}
/** A flight along a way of its own: the next pose, `dt` seconds on. */
export type Ride = (dt: number) => Pose | null;

const off = new AbortController();
let ctx: Ctx;
let rig: Rig | undefined;
let controls: Controls;
let gestures: Gestures;
let landing: Landing;
let indoors: Indoors;
let around: Surroundings;
/** A height in the scene as feet above the sea. */
const feet = (y: number) => (y * FEET_PER_MILE) / EXAGGERATION;
let door: Door;
let notice: Notice;
let enabled = true;
let northward = false;
let moves = 0;
let led: { ride: Ride; done: (arrived: boolean) => void } | null = null;
/** Whoever steered last no longer does. */
function takeOver() {
  moves++;
  northward = false;
  const { done } = led ?? {};
  led = null;
  done?.(false);
  until?.done(false);
  until = null;
}

/** Nobody flies through a ceiling. What takes one away from a room begins on its doorstep, behind a veil. */
async function outside(then?: () => unknown): Promise<void> {
  const step = house.indoors ? indoors.doorstep() : null;
  if (step && rig) {
    const mine = moves, { p, heading } = step;
    rig.stop();
    leaving = true;
    await door.through(() => { leaving = false; if (!house.indoors) return; rig?.place(p, MIN_CLEAR, heading, 0); indoors.settle(true); }); // unless put elsewhere meanwhile
    if (moves !== mine && then) return; // somebody wants something else by now
  }
  await then?.();
}
let leaving = false;
/** Seconds of pushing down onto a roof that take one into the street. */
const SUNK = 0.7;
/** In by the nearest door, or out again. */
function goThrough() {
  takeOver();
  landing.cancel();
  if (house.indoors) { void outside(); return; }
  const way = indoors.enter();
  if (!way || !rig) return;
  if (!rig.calm) { void service.follow(way); return; }
  void door.through(() => { let at = null, next; while ((next = way(0.1))) at = next; if (at && rig) { rig.lead(at, 0); indoors.settle(true, true); } });
}
/** Seconds that somebody waits over a town for a building to be there, and at its door for the rooms. */
const FOR_HOUSE = 40, FOR_ROOMS = 20;
/** Feet from a door at which one is set down before going in. */
const BEFORE = [14, 18, 24, 32, 11, 9];
/** Feet up to a door from which it has steps or a court before it, and miles round such a door in which one comes down level with it. */
const STEPS = 4, COURT = 80 / FEET_PER_MILE;
let until: { met: () => boolean; left: number; done: (met: boolean) => void } | null = null;
const wait = (met: () => boolean, left: number) => new Promise<boolean>((done) => { until?.done(false); until = { met, left, done }; });
/** To a building's door from anywhere on the map, and in. */
async function goInside(id: string): Promise<void> {
  const way = waysIn().find((w) => w.id === id), place = way && ctx.world.places.find((p) => p.id === way.place);
  if (!rig || !way || !place) return;
  const mine = moves, { fronts: [front] } = way, far = (a: XY, b: XY) => Math.hypot(rig!.lapDelta(a[0], b[0]), b[1] - a[1]), find = () => houseOf(id, place.pos, far);
  if (!front) {
    if (!way.mouth?.opens) return landing.land(place.pos);
    const { pos, elevFt, opens: { turn, house: leads } } = way.mouth, gate = { house: { id: leads, pos, turn, elevFt } };
    return enterBy((o) => outOf(gate, 0, o), (headingOf(gate, 0) + 180) % 360, leads, mine);
  }
  if (!find()) {
    await rig.flyTo(place.pos, { altitudeMiles: rig.groundAt(place.pos) + 0.9, look: true });
    if (moves !== mine || rig.cut || !(await wait(() => !!find(), FOR_HOUSE)) || moves !== mine) return;
  }
  const home = { house: find()! }, { at: [x, sill, z], turn } = front, spot = (out: number) => outOf(home, x - Math.sin(turn) * out, z + Math.cos(turn) * out);
  // Steps and raised courts belong to the model, and the map's own ground is under them.
  const clear = sill > STEPS ? openDeck((p) => (far(p, spot(0)) < COURT ? home.house.elevFt() + sill : null)) : null;
  try { await enterBy(spot, (headingOf(home, turn) + 180) % 360, id, mine, !!clear); } finally { clear?.(); }
}
/** Down to a door that is so many feet behind `spot`, and through it once it can be opened. */
async function enterBy(spot: (out: number) => XY, land: number, id: string, mine: number, level = false): Promise<void> {
  if (!rig) return;
  await rig.flyTo(spot(BEFORE.find((o) => level || !isBlocked(spot(o))) ?? BEFORE[0]), { land });
  if (moves !== mine || rig.cut) return;
  // A town may have been laid out anew meanwhile.
  if (await wait(() => house.now?.house.id === id && !!indoors.offer, FOR_ROOMS) && moves === mine) goThrough();
}
/** Straight into a room that was picked from the list. */
function goTo(id: string) {
  takeOver();
  landing.cancel();
  rig?.stop();
  const mine = moves;
  void door.through(() => { const pose = moves === mine ? indoors.spotIn(id) : null; if (pose && rig) { rig.set(pose); indoors.settle(true, true); } });
}

const service: FlightService = {
  get pos() { return rig?.pos ?? [0, 0]; },
  get altitudeMiles() { return rig?.y ?? 10; },
  get headingDeg() { return rig?.heading ?? 0; },
  get enabled() { return enabled; },
  set enabled(on) {
    enabled = on;
    if (!rig) return;
    gestures.enabled = controls.enabled = door.enabled = on;
    if (!on) { dropKeys(); takeOver(); landing.cancel(); }
  },
  get solid() { return solidity.on; },
  set solid(on) { solidity.on = on; },
  place(p, clear, heading, pitch) { takeOver(); landing?.cancel(); rig?.place(p, clear, heading, pitch); indoors?.settle(true); },
  put(pose) { takeOver(); landing?.cancel(); rig?.set(pose); indoors?.settle(true); },
  land(p, heading) { takeOver(); return rig ? outside(() => landing.land(p, heading)) : Promise.resolve(); },
  flyTo(p, opts) { takeOver(); landing?.cancel(); return rig ? outside(() => rig!.flyTo(p, opts)) : Promise.resolve(); },
  goInside(id) { takeOver(); landing?.cancel(); return rig ? outside(() => goInside(id)) : Promise.resolve(); },
  follow(ride) {
    takeOver();
    if (!rig || !enabled) return Promise.resolve(false);
    landing.cancel();
    rig.stop();
    if (!house.indoors) return new Promise((done) => { led = { ride, done }; });
    return new Promise((done) => { const mine = moves; void outside().then(() => { if (moves === mine) led = { ride, done }; else done(false); }); });
  },
  get moves() { return moves; },
  get pose(): Pose { return rig ? { p: rig.pos, y: rig.y, heading: rig.heading, pitch: rig.pitch } : { p: [0, 0], y: 10, heading: 0, pitch: -45 }; },
};

/** The first thing one sees: the Westlands from orbit, with the Wheel rising behind them, as large as the screen allows. */
function open(rig: Rig, camera: Ctx['camera']) {
  const tall = camera instanceof PerspectiveCamera ? (camera.fov / 2) * RAD : 27.5 * RAD, wide = camera instanceof PerspectiveCamera ? Math.atan(Math.tan(tall) * camera.aspect) : tall;
  rig.place([-500, -1100], globe!.radius / Math.sin(Math.min(wide * 0.95, tall * 0.6)) - globe!.radius, 18, -81);
}

const flight: ServiceLayer<FlightService> = {
  name: 'flight', service,
  init(c) {
    ctx = c;
    indoors = new Indoors(() => rig, (p) => standingFt(ctx.terrain, p, rig && feet(rig.y)), isBlocked);
    const { signal } = off, mine = new Rig(c.world.meta, globe!, (p) => indoors.groundFt(p), (p) => indoors.blocked(p), (p, ft) => (indoors.covers(p) ? null : caveAt(p, ft)), deckAt);
    rig = mine;
    mine.solids = around = new Surroundings((a, b) => mine.way(a, b));
    mine.gap = indoors.gap;
    open(mine, c.camera);
    c.camera.rotation.order = 'YXZ';
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    mine.calm = still.matches;
    still.addEventListener('change', () => { mine.calm = still.matches; }, { signal });
    landing = new Landing(c, mine);
    notice = new Notice(c.ui, () => { takeOver(); landing.cancel(); });
    const touched = () => { takeOver(); landing.cancel(); controls.dismissHint(); };
    const faceNorth = () => { mine.stop(); northward = true; };
    controls = new Controls(c.ui, touched, faceNorth, () => { void (mine.clear < AFOOT || house.indoors ? outside(() => landing.rise()) : landing.land()); });
    door = new Door(c.ui, goThrough, goTo, signal);
    gestures = new Gestures(c.renderer.domElement, mine, () => { takeOver(); landing.held(); controls.dismissHint(); }, (p) => { void landing.land(p); }, signal, (gear) => controls.showSpeed(gear));
    listenForKeys(() => enabled, touched, faceNorth, signal);
    addEventListener('blur', () => controls.drop(), { signal });
    service.enabled = enabled;
  },
  update({ dt }) {
    if (!rig) return;
    if (until && (until.met() || (until.left -= dt) <= 0)) { const { met, done } = until; until = null; done(met()); }
    const { camera, space } = ctx;
    if (camera instanceof PerspectiveCamera) {
      rig.lens.tanV = Math.tan((camera.fov / 2) * RAD);
      rig.lens.aspect = camera.aspect;
    }
    const steer = readSteering(controls.touch);
    if (!enabled) steer.ahead = steer.side = steer.turn = steer.climb = steer.nod = 0;
    if (steer.ahead || steer.side || steer.climb) landing.cancel(); // whoever steers wants to go somewhere else
    gestures.frame(dt, Boolean(steer.ahead || steer.side || steer.turn || steer.climb));
    landing.update(dt, !gestures.busy && !steer.ahead && !steer.side && !steer.turn && !steer.climb && !steer.nod);
    if ((led || rig.travelling) && (steer.ahead || steer.side || steer.turn || steer.climb || steer.nod)) takeOver(); // a gamepad touches nothing
    const next = led?.ride(dt);
    if (next) rig.lead(next, dt);
    else {
      if (led) { const { done } = led; led = null; done(true); }
      const from = rig.pos, steered = steer.ahead || steer.side;
      rig.step(dt, steer);
      if (steered && !rig.travelling) indoors.usher(...rig.way(from, rig.pos));
      if (rig.sunk > SUNK) { rig.sunk = 0; takeOver(); void landing.land(rig.pos); }
    }
    if (next || rig.travelling || house.indoors) around.forget(); else around.look(rig.pos, feet(rig.y), feet(rig.clear));
    const down = landing.goal; // further on than the trip, which ends above the town
    bound.to = down ? { pos: down, up: rig.groundAt(down) + MIN_CLEAR } : rig.destination;
    indoors.settle();
    const thrown = house.indoors && house.thrown;
    house.thrown = false;
    if ((indoors.pressed || thrown) && !leaving) { takeOver(); void outside(); }
    notice.update(dt, landing.waitsFor?.name);
    door.update(leaving ? null : indoors.offer, () => indoors.rooms);
    ctx.ui.classList.toggle('indoors', house.indoors);
    if (steer.turn) northward = false;
    if (northward) {
      const left = ((rig.heading + 180) % 360) - 180, turn = rig.calm || Math.abs(left) < 0.2 ? left : left * (1 - Math.exp(-dt / 0.16));
      if (rig.pitch < -8) rig.orbit(-turn, 0); else rig.look(-turn, 0);
      if (turn === left) northward = false;
    }
    const at = space.toScene(rig.pos);
    camera.position.set(at.x, rig.y, at.z);
    camera.rotation.set(rig.pitch * RAD, -rig.heading * RAD, rig.roll * RAD);
    controls.update(rig.heading, rig.clear < AFOOT, house.indoors);
  },
  restyle() {},
  dispose() { bound.to = null; off.abort(); controls.dispose(); door.dispose(); notice.dispose(); },
};
export default flight;
