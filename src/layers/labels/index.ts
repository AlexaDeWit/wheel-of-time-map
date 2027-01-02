// Names on the map: places, regions, rivers and roads. The text is HTML over the canvas. It never takes
// touches itself, so a drag that starts on a name still flies the map; short taps are matched to names here.
import { Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type XY } from '../../contracts';
import { isWater, lapDelta, reachOf, sureOfPosition, type Feature } from '../ui/feature';
import { openFeature, openScene } from '../ui/open';
import { onDoors, waysIn, type Front, type WayIn } from '../../core/doors';
import { houses, outOf, type House } from '../../core/rooms';
import { insideAt } from '../ui/inside';
import { bent, globe } from '../../core/globe';
import { standingFt } from '../../core/ground';
import { floorFt } from '../../core/hollows';
import { choose, footReach, rankOf, reachMiles, readable, spotsAlong, type Candidate } from './choose';
import { CLOSE, isHere, type Close } from './close';
import { isNamed } from '../../story/changes';
import { story } from '../../story/date';
import { isTold, onMap, SCENES, type Scene } from '../../story/scenes';
import './labels.css';

interface Item {
  of: Feature; pos: XY; importance: number;
  /** Miles from the middle to the edge: regions only. */
  reach: number;
  /** A second point, to slant the text along a river or a region's own angle. */
  toward?: XY;
  /** Something within a place, named only from near by and from low down. */
  close?: Close;
  /** The mark of a scene, shown once the story has come to it. */
  scene?: Scene;
  /** A way into a building or a cave, and how high over the sea its sill is. */
  way?: WayIn; ft?: () => number;
  text: string; cls: string; fontPx: number; spacing: number;
  width: number;                       // of the text at fontPx, 0 until measured
  el?: HTMLElement; label?: HTMLElement; raised?: number;
  /** There is something to go into at this place. */
  opens?: boolean;
  on: boolean; offAt: number;
  // The last projection
  x: number; y: number; miles: number; angle: number; scale: number; lift: number;
}

const SOLVE_EVERY = 0.15; // seconds
const FADE_MS = 300;
const box = document.createElement('div');
box.className = 'map-labels';
box.setAttribute('aria-hidden', 'true'); // search offers every name to a screen reader
const pen = document.createElement('canvas').getContext('2d')!;
const at = new Vector3(), at2 = new Vector3(), at3 = new Vector3();

let ctx: Ctx;
let off = new AbortController();
let items: Item[] = [];
let live = new Set<Item>();
let picked: string | null = null;
let untilSolve = 0, width = 1, height = 1, focal = 1;
let stops: (() => void)[] = [];

const isPicked = (it: Item) => !it.close && it.of.data.id === picked;

function make(of: Feature, pos: XY, cls: string, fontPx: number, more: Partial<Item> = {}): Item {
  return {
    of, pos, cls, fontPx, importance: of.data.importance, reach: 0, text: of.data.name, spacing: 0, width: 0,
    on: false, offAt: 0, x: 0, y: 0, miles: 0, angle: 0, scale: 1, lift: 0, ...more,
  };
}

function build(): Item[] {
  const { places, regions, lines, meta } = ctx.world;
  const lap = meta.xMax - meta.xMin;
  return [
    ...places.map((p) => make({ kind: 'place', data: p }, p.pos,
      `place i${p.importance}${sureOfPosition(p) ? '' : ' unsure'}`, [0, 18, 16, 15, 14, 13][p.importance])),
    ...places.flatMap((p) => (CLOSE[p.id] ?? []).map((c) => make({ kind: 'place', data: p },
      [p.pos[0] + c.x / FEET_PER_MILE, p.pos[1] - c.z / FEET_PER_MILE], 'place close', 14, { close: c, text: c.name }))),
    ...places.flatMap((p) => SCENES.filter((s) => s.place === p.id).map((s) => make({ kind: 'place', data: p }, onMap(p.pos, s.spot), 'place scene', 13, { close: { name: s.name, x: s.spot[0], z: s.spot[1], up: s.up, reach: s.reach }, scene: s, text: s.name }))),
    ...regions.map((r) => {
      const a = (r.labelAngleDeg * Math.PI) / 180, reach = reachOf(r, lap), water = isWater(r.type);
      return make({ kind: 'region', data: r }, r.labelAt, `region ${water ? 'water' : 'land'}`, 16, {
        reach, spacing: 0.16,
        toward: [r.labelAt[0] + Math.cos(a) * reach * 0.2, r.labelAt[1] + Math.sin(a) * reach * 0.2],
      });
    }),
    ...lines.filter((l) => l.name && l.type !== 'coast' && l.type !== 'border' && l.points.length > 1).flatMap((l) =>
      spotsAlong(l.points, 60).map((i) => {
        const a = l.points[Math.max(0, i - 2)], b = l.points[Math.min(l.points.length - 1, i + 2)], p = l.points[i];
        return make({ kind: 'line', data: l }, [p[0], p[1]], `line ${l.type === 'river' ? 'water' : 'land'}`, 13, {
          spacing: 0.06, toward: [p[0] + lapDelta(a[0], b[0], lap), p[1] + b[1] - a[1]],
        });
      })),
  ];
}

/** The ways in by now, by building: towns lay out their houses as one comes near. One name for each, over the door that is nearest. */
const ways = new Map<House | WayIn, Item>();
/** How far off a door is named, in feet. */
const DOOR_REACH = 4200;
function findDoors() {
  const { places, meta } = ctx.world, lap = meta.xMax - meta.xMin, list = new Map(waysIn().map((w) => [w.id, w])), now = new Set<House | WayIn>();
  const name = (key: House | WayIn, w: WayIn, pos: XY, up: number, ft: () => number) => {
    now.add(key);
    const old = ways.get(key);
    if (old?.way === w) { old.pos = pos; old.ft = ft; old.close!.up = up; return; }
    const data = places.find((p) => p.id === w.place);
    if (data) ways.set(key, make({ kind: 'place', data }, pos, 'place close way', 14, { way: w, ft, text: w.name, close: { name: w.name, x: 0, z: 0, up, reach: DOOR_REACH } }));
  };
  for (const house of houses) {
    const w = list.get(house.id);
    if (!w?.fronts.length) continue;
    let front: Front = w.fronts[0], pos = front.at, least = Infinity, at2: XY = house.pos;
    for (const f of w.fronts) { const p = outOf({ house }, f.at[0], f.at[2]), far = Math.hypot(lapDelta(ctx.flight.pos[0], p[0], lap), p[1] - ctx.flight.pos[1]); if (far < least - 1e-9) { least = far; front = f; pos = f.at; at2 = p; } }
    name(house, w, at2, front.h + 3, () => house.elevFt() + pos[1]);
  }
  for (const w of list.values()) if (w.mouth) name(w, w, w.mouth.pos, 0, w.mouth.elevFt);
  for (const key of ways.keys()) if (!now.has(key)) ways.delete(key); // `live` lets go of its name when it has faded
}
/** Puts the door mark by the names of places with something to go into. */
function markPlaces() {
  for (const it of items) {
    if (it.of.kind !== 'place' || it.close) continue;
    const opens = insideAt(ctx, it.of.data).length > 0;
    if (opens === !!it.opens) continue;
    it.opens = opens; it.width = 0;
    it.label?.classList.toggle('door', opens);
  }
}

/** Never NaN, which would leave a name stuck in the corner of the screen. */
const groundFt = (p: XY) => floorFt(p, ctx.terrain.elevFt(p) || 0);

/** The height of what a name belongs to. Over a hole deeper than the sea it stays level with the rim. */
const nameFt = (it: Item) => { if (it.ft) return it.ft(); const ft = groundFt(it.pos) + (it.scene?.on ?? 0); return ft > 0 || it.of.kind !== 'place' ? ft : Math.max(0, it.of.data.elevFt); };

/** Works out where an item is on screen. False if it is behind the camera or well off the edge. */
function project(it: Item): boolean {
  const { space, camera } = ctx, placed = it.of.kind === 'place' ? it.of.data : null;
  const feet = nameFt(it);
  space.toScene(it.pos, feet, at);
  bent(at);
  if (globe!.behind(at3.copy(at).sub(camera.position))) return false;
  it.miles = at.distanceTo(camera.position);
  at2.copy(at).applyMatrix4(camera.matrixWorldInverse);
  if (at2.z > -1e-3) return false;
  const depth = -at2.z;
  at.project(camera);
  it.x = ((at.x + 1) / 2) * width;
  it.y = ((1 - at.y) / 2) * height;
  if (!(Math.abs(at.x) < 1.3 && Math.abs(at.y) < 1.3)) return false;
  it.lift = 0;
  if (placed) {
    // Clear the roofs, or the tower. Peaks are already ground.
    const tall = it.close ? it.close.up : placed.type === 'peak' ? 0 : placed.landmark ? 700 : 80;
    it.lift = 7 + Math.min(height * 0.2, ((tall / FEET_PER_MILE) * focal) / depth);
  }
  it.angle = 0;
  if (it.toward) {
    space.toScene(it.toward, feet, at2);
    bent(at2);
    at2.applyMatrix4(camera.matrixWorldInverse);
    if (at2.z < -1e-3) {
      at2.applyMatrix4(camera.projectionMatrix);
      it.angle = readable((Math.atan2((at.y - at2.y) * height, (at2.x - at.x) * width) * 180) / Math.PI);
    }
  }
  return true;
}

/** Is there high ground between the camera and the item? A few samples are enough for a name. */
function hidden(it: Item): boolean {
  const { space, camera, flight } = ctx, e = space.exaggeration / FEET_PER_MILE, y0 = camera.position.y;
  const y1 = (nameFt(it) + (it.close?.up ?? 0)) * e + it.miles * 0.004;
  if (y0 > 8 * space.exaggeration) return false; // higher than any mountain
  space.toScene(it.pos, 0, at2);
  const dx = at2.x - camera.position.x, dy = camera.position.z - at2.z;
  for (let i = 1; i < 14; i++) {
    const t = i / 15;
    if (groundFt([flight.pos[0] + dx * t, flight.pos[1] + dy * t]) * e > y0 + (y1 - y0) * t) return true;
  }
  return false;
}

function measure(it: Item) {
  const font = getComputedStyle(document.documentElement).getPropertyValue('--label-font') || 'sans-serif';
  pen.font = `600 ${it.fontPx}px ${font}`;
  const land = it.of.kind === 'region' && !isWater(it.of.data.type); // drawn in capitals
  it.width = pen.measureText(land ? it.text.toUpperCase() : it.text).width + it.text.length * it.spacing * it.fontPx + (it.way || it.opens ? 1.07 * it.fontPx : 0);
}

function solve(altitude: number) {
  const ground = ((standingFt(ctx.terrain, ctx.flight.pos) || 0) / FEET_PER_MILE) * ctx.space.exaggeration, nearby = footReach(altitude - ground);
  const found: Candidate<Item>[] = [], [cx, cy] = ctx.flight.pos, lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  findDoors();
  const doors = [...ways.values()], entered = new Set(doors.map((d) => d.text));
  for (const it of [...items, ...doors]) {
    if (it.close && !it.way && entered.has(it.text)) continue; // its door has the name
    if (it.of.kind === 'place' && (!isNamed(it.of.data.id, story.now) || (it.close && !isHere(it.close, story.now)) || (it.scene && !isTold(it.scene, story.now)))) continue;
    const mine = isPicked(it);
    let rank: number;
    // The flat distance is cheap and rules most items out before anything asks for the ground height.
    if (nearby < Infinity ? it.of.kind === 'region' : it.close && !it.way) continue;
    const most = it.close ? it.close.reach / FEET_PER_MILE : Math.min(nearby, it.of.kind === 'region' ? 500 + altitude * 9 : reachMiles(it.importance, altitude) * (it.of.kind === 'line' ? 0.6 : 1));
    if (!mine && Math.hypot(lapDelta(cx, it.pos[0], lap), it.pos[1] - cy) > most) continue;
    if (!project(it)) continue;
    if (it.x < 0 || it.x > width || it.y < 0 || it.y > height) continue;
    if (it.of.kind === 'region') {
      // A region is named while it fills a fair part of the view: not when tiny, not from inside it. A nation's
      // name stands by its capital, which is worth knowing from nearer.
      const px = (it.reach * focal) / it.miles, view = Math.min(width, height);
      if (!mine && (px < 38 || px > view * (it.of.data.type === 'nation' ? 4 : 1.6) || it.miles > most)) continue;
      it.scale = Math.min(1.7, Math.max(0.7, px / (view * 0.3)));
      rank = it.importance + 0.3 + Math.abs(Math.log2(px / (view * 0.35))) * 0.5;
    } else {
      if (!mine && it.miles > most) continue;
      rank = it.close ? 4 + it.miles * 6 : rankOf(it.importance, it.miles, altitude) + (it.of.kind === 'line' ? 1 : 0);
    }
    if (it.on) rank -= 0.5; // what is showing tends to stay
    if (mine) rank = -9;
    if (!it.width) measure(it);
    const w = it.width * it.scale, h = it.fontPx * 1.25 * it.scale, a = (it.angle * Math.PI) / 180;
    const wide = Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h;
    if (!mine && (it.x - wide / 2 < -6 || it.x + wide / 2 > width + 6)) continue; // cut off by the edge
    found.push({
      item: it, rank, x: it.x, y: it.y - (it.of.kind === 'place' ? it.lift + h / 2 : 0),
      w: wide, h: Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h,
      group: it.of.kind === 'line' ? it.of.data.id : undefined,
    });
  }
  // The ground check is the dear part, so it runs only on names that could make it.
  const most = Math.round(Math.min(60, Math.max(10, (width * height) / 15000)));
  const seen = found.sort((a, b) => a.rank - b.rank).slice(0, most * 4)
    .filter((c) => c.item.of.kind === 'region' || isPicked(c.item) || !hidden(c.item));
  const shown = new Set(choose(seen, most).map((c) => c.item));
  for (const it of live) if (it.on && !shown.has(it)) { it.on = false; it.offAt = performance.now(); it.el!.classList.remove('on'); }
  const fresh = [...shown].filter((it) => !it.on);
  if (!fresh.length) return;
  fresh.forEach(attach);
  void box.offsetWidth; // one layout for the lot, so that each fade starts from nothing
  for (const it of fresh) { it.on = true; it.el!.classList.add('on'); live.add(it); }
}

function attach(it: Item) {
  if (!it.el) {
    it.el = document.createElement('div');
    it.el.className = `map-label ${it.cls}`;
    it.label = document.createElement('span');
    it.label.textContent = it.text;
    if (it.way || it.opens) it.label.classList.add('door');
    it.label.style.fontSize = `${it.fontPx}px`;
    if (it.spacing) it.label.style.letterSpacing = `${it.spacing}em`;
    it.el.append(it.label);
  }
  if (!it.el.isConnected) box.append(it.el);
}

/** The name under a tap, or else the nearest dot within a fingertip. */
function hit(px: number, py: number): Item | null {
  let best: Item | null = null, least = 22;
  for (const it of live) {
    if (!it.on) continue;
    const r = it.label!.getBoundingClientRect(), o = box.getBoundingClientRect();
    const dx = Math.max(r.left - px, 0, px - r.right), dy = Math.max(r.top - py, 0, py - r.bottom);
    const d = Math.min(Math.hypot(dx, dy), it.of.kind === 'place' ? Math.hypot(it.x + o.left - px, it.y + o.top - py) : Infinity);
    // Region names are large and lie behind the rest, so they only count for a direct tap.
    if (d < least && (it.of.kind === 'place' || d < 6)) { best = it; least = d; }
  }
  return best;
}

function listenForTaps() {
  const canvas = ctx.renderer.domElement, { signal } = off;
  let down: { id: number; x: number; y: number; t: number } | null = null;
  const fingers = new Set<number>();
  canvas.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers.clear(); // the first of a new touch: forget any press whose end was never reported
    fingers.add(e.pointerId);
    down = fingers.size === 1 && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { fingers.delete(e.pointerId); down = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    fingers.delete(e.pointerId);
    const d = down;
    down = null;
    if (!d || d.id !== e.pointerId || e.timeStamp - d.t > 350 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    const it = hit(e.clientX, e.clientY);
    if (it?.scene) openScene(ctx, it.scene); else if (it) openFeature(ctx, it.of);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : '';
  }, { signal });
}

const forgetWidths = () => { for (const it of [...items, ...ways.values()]) it.width = 0; };

const labels: Layer = {
  name: 'labels',
  init(c) {
    ctx = c;
    off = new AbortController();
    ctx.ui.prepend(box);
    items = build();
    listenForTaps();
    markPlaces();
    stops = [onDoors(markPlaces), story.on((_, settled) => { if (settled) markPlaces(); }), ctx.bus.on('select', ({ placeId }) => {
      picked = placeId;
      for (const it of live) it.el!.classList.toggle('picked', isPicked(it));
    })];
    document.fonts.addEventListener('loadingdone', forgetWidths, { signal: off.signal });
  },
  update({ dt, altitudeMiles }) {
    width = ctx.ui.clientWidth;
    height = ctx.ui.clientHeight;
    focal = (ctx.camera.projectionMatrix.elements[5] * height) / 2;
    if ((untilSolve -= dt) <= 0) {
      untilSolve = SOLVE_EVERY;
      solve(altitudeMiles);
      for (const it of live) it.el!.classList.toggle('picked', isPicked(it));
    }
    const now = performance.now(), near = 12;
    for (const it of live) {
      const there = project(it);
      if (!there || (!it.on && now - it.offAt > FADE_MS)) {
        it.on = false;
        it.el!.classList.remove('on');
        it.el!.remove();
        live.delete(it);
        continue;
      }
      // Only the outer element moves each frame. Changing the text's own transform would redraw its halo.
      const to = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px)`;
      if (it.of.kind === 'place') {
        it.el!.style.transform = to;
        const lift = Math.round(it.lift);
        if (lift !== it.raised) { it.raised = lift; it.label!.style.transform = `translate(-50%, calc(-100% - ${lift}px))`; }
        it.el!.classList.toggle('near', it.miles < near); // the place itself can be seen, so drop the dot
      } else {
        it.el!.style.transform = `${to} rotate(${it.angle.toFixed(1)}deg) scale(${it.scale.toFixed(3)})`;
      }
    }
  },
  restyle() { forgetWidths(); },
  dispose() {
    off.abort();
    for (const s of stops) s();
    for (const it of items) it.el?.remove();
    items = [];
    ways.clear();
    live = new Set();
    box.remove();
  },
};
export default labels;
