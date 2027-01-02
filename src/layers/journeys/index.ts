// A character's journey through one book: a thread on the land, its stops, and a flight along it. Nothing of it
// shows, and no journey is even fetched, until someone asks.
import { Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type Place, type XY } from '../../contracts';
import { bent, globe } from '../../core/globe';
import { standingFt } from '../../core/ground';
import type { FlightService } from '../../flight';
import { RAD } from '../../flight/view';
import { Course } from '../water/course';
import { story } from '../../story/date';
import { travel } from '../story';
import { h } from '../ui/dom';
import { lapDelta } from '../ui/feature';
import { mayRead, onReading, readUpTo } from '../ui/reading';
import type { Road } from './books';
import './journeys.css';
import { Panel } from './panel';
import { behind, headingAt, Ride, type Land } from './ride';
import { Thread } from './thread';
import { Ways } from './ways';

/** Miles above a stop, by what stands there. */
const LOW: Record<string, number> = { city: 3.2, town: 1.8, village: 1.1, farm: 0.6, inn: 0.8, fortress: 1.8 };
const ROUGH = 3; // above a stop that the books place only roughly
/** Long enough to read what happened there. */
const readingTime = (text: string) => Math.min(16, 2.5 + text.split(/\s+/).length / 3.2);

let ctx: Ctx, flight: FlightService, land: Land, ways: Ways, panel: Panel;
let road: Road | null = null;
let courses: (Course | null)[] = [];
let threads: Thread[] = [];
/** The stop one is at or comes from, -1 before the first, and the share of the way to the next. */
let at = -1, share = 0;
/** What flight.moves was after this layer last moved the camera: still so if nobody else has since. */
let mine = -1;
let playing = false, moving = false, turn = 0;
let calm: MediaQueryList;
let offBooks = () => {};

const box = h('div', { class: 'journey-stops', 'aria-hidden': 'true' });
let marks: { el: HTMLElement; pos: XY; x: number; y: number; on: boolean }[] = [];
const point = new Vector3(), from = new Vector3();

const ground = (p: XY) => ((standingFt(ctx.terrain, p) || 0) / FEET_PER_MILE) * ctx.space.exaggeration;
function lowAt(i: number) {
  const stop = road!.stops[i], place: Place | undefined = stop.record.at ? ctx.world.places.find((p) => p.id === stop.record.at) : undefined;
  return place ? LOW[place.type] ?? 2 : ROUGH;
}
/** The way one will leave a stop, if there is a thread to follow. */
function leaving(i: number) {
  const way = courses[i + 1];
  return way ? headingAt(way, 0, Math.min(way.length, lowAt(i) * 2), land) : null;
}

function tell() { panel.tell(road, at, moving || share > 0, playing); drawMarks(); }

// ---------- Flying
/** Flies to look at a point. False if someone took the camera on the way. */
async function go(p: XY, altitudeMiles: number) {
  const trip = flight.flyTo(p, { altitudeMiles, look: true }), moves = (mine = flight.moves);
  await trip;
  return flight.moves === moves;
}
/** Takes the world to the date at which they come to a stop. */
function rewind(i: number) { const when = road!.stops[i]?.when; if (when) travel(when[0]); }
/** Time passes with them: a share of the way to a stop, or of their stay there. */
function pass(a: number | undefined, b: number | undefined, part: number) { if (a !== undefined && b !== undefined && story.settled) story.between(a, b, part); }
/** Goes straight to a stop. False if someone took the camera on the way. */
async function jump(i: number) {
  const { pos } = road!.stops[i];
  return go(pos, ground(pos) + lowAt(i));
}
async function play() {
  if (!road) return;
  const me = ++turn, { stops } = road, ride = new Ride(land, flight.pose);
  playing = true;
  flight.enabled = true;
  if (at >= stops.length - 1) { at = -1; share = 0; }
  const stopped = (fine: boolean) => {
    if (me !== turn) return true; // something else plays now, or nothing
    if (!fine) { playing = moving = false; tell(); }
    return !fine;
  };
  // The world goes to where their road begins, or to where one left it.
  const left = stops[at]?.when?.[1], next = stops[at + 1]?.when?.[0];
  if (left !== undefined && next !== undefined) travel(story.along(left, next, share)); else rewind(Math.max(0, at));
  let fresh = true; // the camera may be anywhere
  while (at < stops.length - 1) {
    moving = at >= 0;
    const way = courses[at + 1];
    if (at >= 0 && way && !calm.matches) {
      if (fresh) { // back to the road first, if one has strayed far from it
        const here = way.place(share * way.length), up = lowAt(at), goal = behind(land, [here.x, here.y], ground([here.x, here.y]), up, flight.headingDeg), { p, y } = flight.pose;
        if (Math.hypot(land.delta(p[0], goal.p[0]), p[1] - goal.p[1], y - goal.y) > 4 * up) {
          if (stopped(await go([here.x, here.y], goal.y))) return;
        }
      }
      tell();
      const on = ride.along(way, [lowAt(at), lowAt(at + 1)], share, (s) => { share = s; pass(stops[at].when?.[1], stops[at + 1].when?.[0], s); });
      let joins = fresh; // only when it sets off: whoever was in a room is led to its doorstep first
      if (stopped(await flight.follow((dt) => { if (joins) ride.join(flight.pose); joins = false; return on(dt); }))) return;
    } else {
      tell();
      const near = at >= 0 && Math.hypot(land.delta(stops[at].pos[0], stops[at + 1].pos[0]), stops[at].pos[1] - stops[at + 1].pos[1]) < 0.05;
      if (!near || fresh || calm.matches) {
        if (stopped(await jump(at + 1))) return;
        ride.join(flight.pose);
      }
    }
    fresh = moving = false;
    at++;
    share = 0;
    tell();
    const { record } = stops[at];
    if (at === stops.length - 1) break;
    const { pos } = stops[at], still = flight.pose;
    const whole = readingTime(`${record.what} ${record.why ?? ''}`), when = stops[at].when;
    let left = whole;
    const look = calm.matches ? () => (left <= 0 ? null : still) : ride.rest(pos, lowAt(at), left, leaving(at));
    const wait = (dt: number) => { left -= dt; pass(when?.[0], when?.[1], 1 - left / whole); return look(dt); };
    if (stopped(await flight.follow(wait))) return;
  }
  playing = false;
  tell();
}
function pause() {
  turn++;
  playing = moving = false;
  if (flight.enabled) void flight.follow(() => null); // ends the ride where it is
  tell();
}
async function step(i: number) {
  if (!road || i < 0 || i >= road.stops.length) return;
  const on = playing, me = ++turn;
  at = i;
  share = 0;
  moving = false;
  tell();
  rewind(i);
  const fine = await jump(i);
  if (me !== turn) return;
  if (!fine || !on) { playing = false; tell(); } else void play();
}
const WHOLE = 2500; // miles. One night in Seanchan must not push the rest of the road off the screen
/** Back far enough to see the whole road, but for a stop or two on the far side of the world. */
function overview() {
  if (!road) return;
  turn++;
  playing = moving = false;
  const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1], stops = road.stops.map((s) => s.pos), x0 = stops[0][0] + middle(stops.map((p) => land.delta(stops[0][0], p[0]))), y0 = middle(stops.map((p) => p[1]));
  const all = road.stops.flatMap((s) => [s.pos, ...(s.way ?? [])]).filter((p) => Math.hypot(land.delta(x0, p[0]), p[1] - y0) < WHOLE), dx = all.map((p) => land.delta(x0, p[0])), ys = all.map((p) => p[1]);
  const [w, e, s, n] = [Math.min(...dx), Math.max(...dx), Math.min(...ys), Math.max(...ys)];
  // The strip covers the left on a wide screen and the top on a narrow one, where buttons also stand on the right, so the road goes in what is left.
  const wide = innerWidth >= 720, left = wide ? 400 : 0, right = wide ? 0 : 75, top = wide ? 60 : 300, half = Math.max((n - s) / (innerHeight - top), (e - w) / Math.max(200, innerWidth - left - right), 8 / innerHeight) * 0.5 * innerHeight * 1.25;
  const h0 = flight.headingDeg * RAD, side = (half * (right - left)) / innerHeight, ahead = (half * top) / innerHeight;
  const goal = land.move([x0 + (w + e) / 2, (s + n) / 2], Math.cos(h0) * side + Math.sin(h0) * ahead, Math.cos(h0) * ahead - Math.sin(h0) * side);
  void go(goal, Math.min(6000, half / Math.tan(27.5 * RAD)));
  tell();
}

// ---------- Showing
function open(next: Road) {
  close();
  road = next;
  at = -1;
  share = 0;
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  courses = next.stops.map((s, i) => s.way && new Course({ id: `journey-${i}`, name: '', type: 'road', importance: 1, confidence: 'low', points: s.way.map((p) => [p[0], p[1], 0, 0]) }, lap, ctx.terrain));
  const ways = next.stops.flatMap((s) => (s.way ? [s.way] : []));
  if (ways.length) threads.push(new Thread(ctx, ways));
  marks = next.stops.map((s, i) => ({ el: h('div', { class: s.sure ? 'stop' : 'stop rough' }, h('span', {}, String(i + 1))), pos: s.pos, x: 0, y: 0, on: false }));
  box.replaceChildren(...marks.map((m) => m.el));
  flight.enabled = true;
  overview();
}
function close() {
  turn++;
  if ((playing || flight.moves === mine) && flight.enabled) void flight.follow(() => null);
  playing = moving = false;
  road = null;
  for (const t of threads) t.leave();
  marks = [];
  box.replaceChildren();
  tell();
}
function drawMarks() { marks.forEach((m, i) => m.el.classList.toggle('now', i === at)); }
/** Puts each stop's number in its place. Where several would lie on each other, the one that matters now stays. */
function placeMarks() {
  if (!marks.length) return;
  const { camera, space } = ctx, width = ctx.renderer.domElement.clientWidth, height = ctx.renderer.domElement.clientHeight, taken: { x: number; y: number }[] = [];
  const next = at + 1, order = marks.map((_, i) => i).sort((a, b) => Number(b === at) - Number(a === at) || Number(b === next) - Number(a === next) || a - b);
  for (const i of order) {
    const m = marks[i];
    space.toScene(m.pos, standingFt(ctx.terrain, m.pos) || 0, point);
    bent(point);
    let on = !globe?.behind(from.copy(point).sub(camera.position)) && from.copy(point).applyMatrix4(camera.matrixWorldInverse).z < 0;
    if (on) {
      point.project(camera);
      m.x = ((point.x + 1) / 2) * width;
      m.y = ((1 - point.y) / 2) * height;
      on = Math.abs(point.x) < 1.1 && Math.abs(point.y) < 1.1 && !taken.some((t) => Math.hypot(t.x - m.x, t.y - m.y) < 22);
      if (on) { taken.push(m); m.el.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`; }
    }
    if (on !== m.on) { m.on = on; m.el.classList.toggle('on', on); }
  }
}

const journeys: Layer = {
  name: 'journeys',
  init(c) {
    ctx = c;
    flight = c.flight as FlightService;
    const { meta } = c.world, lap = meta.xMax - meta.xMin;
    land = { ground, move: (p, east, north) => globe?.move(p, east, north).p ?? [p[0] + east, p[1] + north], delta: (a, b) => lapDelta(a, b, lap) };
    ways = new Ways(c.world.lines, lap);
    calm = matchMedia('(prefers-reduced-motion: reduce)');
    c.ui.append(box);
    offBooks = onReading(() => { if (road && !mayRead(road.book, readUpTo())) close(); });
    panel = new Panel(c, ways, { open, close, play: () => { void play(); }, pause, step: (i) => { void step(i); }, overview });
  },
  update(f) {
    if (threads.some((t) => t.faded)) { for (const t of threads) if (t.faded) t.dispose(); threads = threads.filter((t) => !t.faded); }
    for (const t of threads) t.update(f);
    placeMarks();
  },
  restyle(style) { for (const t of threads) t.restyle(style); },
  dispose() { offBooks(); close(); for (const t of threads) t.dispose(); threads = []; box.remove(); panel.dispose(); },
};
export default journeys;
