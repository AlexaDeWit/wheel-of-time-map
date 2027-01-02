// The recorder: opens with ?record, flies a short fixed route and shows how evenly the map moved on this very
// device, and what its worst moments were doing, on one screen. For phones, which no automatic check can stand in
// for. It sends nothing anywhere. See docs/SMOOTHNESS.md.
import type { XY } from '../contracts';
import type { MapHandle } from '../core/app';
import { h } from '../layers/ui/dom';
import { asText, beatOf, hitches, sumLegs, sumParts, type CardTime, type Shot, type Work } from './sums';
import './recorder.css';

// ---------- Counting
const now = performance.now.bind(performance);
const none = (): Work => ({ bufferKB: 0, textureKB: 0, shaders: 0, arrived: 0 });
let work = none();
/** Times of work that blocked the page: reported late, so they find their frames at the end. */
const busy: { start: number; end: number }[] = [], ends: number[] = [];
const shots: Shot[] = [], card: CardTime[] = [];
let map: MapHandle | undefined, leg = -1, began = 0;

function wrap<T extends object, K extends keyof T>(type: { prototype: T }, name: K, note: (args: any[]) => void) {
  const was = type.prototype[name] as (...a: unknown[]) => unknown;
  (type.prototype as any)[name] = function (this: T, ...a: unknown[]) { note(a); return was.apply(this, a); };
}
/** Before the map starts: listens in on what each frame asks of the browser. */
export function install() {
  if (!navigator.gpu) return;
  wrap(GPUQueue, 'writeBuffer', ([, , data, from = 0, n]) => {
    const each = data.BYTES_PER_ELEMENT ?? 1;
    work.bufferKB += (n === undefined ? data.byteLength - from * each : n * each) / 1024;
  });
  wrap(GPUQueue, 'writeTexture', ([, data]) => { work.textureKB += data.byteLength / 1024; });
  for (const name of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync'] as const) wrap(GPUDevice, name, () => { work.shaders++; });
  const get = window.fetch;
  window.fetch = (...a) => get(...a).finally(() => { work.arrived++; });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) busy.push({ start: e.startTime, end: e.startTime + e.duration }); }).observe({ entryTypes: ['longtask'] });
  } catch { /* this browser doesn't tell */ }

  const heap = () => ((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576, raf = window.requestAnimationFrame.bind(window);
  let last = 0, asking = false;
  window.requestAnimationFrame = (run) => raf((t) => {
    const start = now(), heapMB = heap(), between = work, passes = map?.ctx.renderer.info.compute.calls;
    work = none();
    run(t);
    const end = now(), inside = work;
    work = none();
    // Anything else that asks for a frame runs at the same beat, and is not a frame of the map.
    if (!map || leg < 0 || t === last) { last = t; return; }
    const mine = leg, r = map.ctx.renderer;
    shots.push({ leg, at: (t - began) / 1000, gap: t - last, script: end - start, parts: { ...map.stats.parts }, inside, between, heapMB, heapEndMB: heap(), blocked: 0, missing: map.stats.missing });
    ends.push(end);
    last = t;
    // While one answer is on its way, asking again would only give it a second time.
    if (asking || !(r.backend as { trackTimestamp?: boolean }).trackTimestamp) return;
    asking = true;
    const computed = r.info.compute.calls !== passes;
    Promise.all([r.resolveTimestampsAsync('render'), computed ? r.resolveTimestampsAsync('compute') : 0]).then(([drawn, picked]) => {
      if (drawn) card.push({ leg: mine, ms: drawn + (picked ?? 0) });
    }).catch(() => { /* without the card's times, then */ }).finally(() => { asking = false; });
  });
}
/** Gives each frame the work that blocked the page just before it. */
function matchBusy() {
  shots.forEach((s, i) => {
    const from = ends[i - 1] ?? Infinity, to = ends[i] - s.script;
    for (const b of busy) if (b.start >= from - 1 && b.end <= to + 1) s.blocked = Math.max(s.blocked, b.end - b.start);
  });
}

// ---------- The route
interface Leg {
  name: string; seconds: number;
  /** Starts somewhere new: a place, miles east and north of it, miles above the ground, heading, pitch. */
  from?: [id: string, off: XY, up: number, heading: number, pitch: number];
  /** Keys held down, so that the camera moves exactly as it does by hand. */
  keys?: string[];
  /** Share of the usual pixels. */
  pixels?: number;
}
const LEGS: Leg[] = [
  { name: 'Standing still', seconds: 3, from: ['tar-valon', [-0.5, -1.2], 0.025, 20, -10] },
  { name: 'Over the roofs', seconds: 9, keys: ['ArrowUp'] },
  { name: 'Turning', seconds: 4, keys: ['ArrowRight'] },
  { name: 'Climbing', seconds: 3, keys: ['ArrowUp', 'KeyR'] },
  { name: 'Cruising', seconds: 6, keys: ['ArrowUp'] },
  { name: 'Descending', seconds: 3, keys: ['ArrowUp', 'KeyF'] },
  { name: 'To a new city', seconds: 9, from: ['caemlyn', [-3, -4], 0.5, 37, -8], keys: ['ArrowUp'] },
  { name: 'Mountains', seconds: 7, from: ['dragonmount', [0, -9], 0.8, 0, -5], keys: ['ArrowUp'] },
  { name: 'Woods', seconds: 6, from: ['emonds-field', [-4, 1], 0.06, 270, -6], keys: ['ArrowUp'] },
  { name: 'Roofs, still', seconds: 2, from: ['tar-valon', [-0.5, -1.2], 0.025, 20, -10] },
  // The low tier draws up to 2 pixels for each point of the screen. This is what 2.7 would cost, about all a Pixel 9 has.
  { name: 'Roofs, sharper', seconds: 2, pixels: 4 / 3 },
  { name: 'Cruising again', seconds: 3, from: ['tar-valon', [-3, -3], 2.5, 45, -20], keys: ['ArrowUp'] },
  { name: 'Cruising, sharper', seconds: 3, from: ['tar-valon', [-3, -3], 2.5, 45, -20], keys: ['ArrowUp'], pixels: 4 / 3 },
];

const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
let held: string[] = [];
// The map lets go of every key when the page loses the focus, for instance to a notification.
addEventListener('blur', () => { disturbed = true; held = []; });
let disturbed = false, lost = false;
/** The phone has taken the graphics card away. Ends the flight, if it has begun. */
export function loseCard() { lost = true; }
function hold(keys: string[]) {
  for (const code of held) if (!keys.includes(code)) dispatchEvent(new KeyboardEvent('keyup', { code }));
  for (const code of keys) if (!held.includes(code)) dispatchEvent(new KeyboardEvent('keydown', { code }));
  held = keys;
}

async function fly(tell: (s: string) => void, legs: Leg[], stopped: () => boolean) {
  const { ctx, flight } = map!;
  began = now();
  flight.solid = false; // the same way each time, through a spire if need be
  for (const [i, l] of legs.entries()) {
    if (l.from) {
      leg = -1;
      hold([]);
      const [id, off, up, heading, pitch] = l.from, base = ctx.world.places.find((p) => p.id === id)?.pos ?? ctx.world.meta.start.pos;
      const put = () => flight.place([base[0] + off[0], base[1] + off[1]], up, heading, pitch);
      tell('Getting ready');
      put();
      // Long enough to load what one would see on arriving. What lies ahead loads on the way, as it does by hand.
      await wait(2500);
      put(); // its ground may have sharpened
      await wait(700);
    }
    leg = -1;
    ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * (l.pixels ?? 1));
    if (l.pixels) await wait(400);
    tell(l.name);
    hold(l.keys ?? []);
    leg = i;
    await wait(l.seconds * 1000);
    if (stopped()) break;
  }
  leg = -1;
  hold([]);
  flight.solid = true;
  ctx.renderer.setPixelRatio(ctx.quality.pixelRatio);
}

// ---------- The page
const f = (v: number, d = 1) => v.toFixed(d);
function table(head: string[], rows: string[][]) {
  return h('table', {}, h('tr', {}, ...head.map((t) => h('th', {}, t))), ...rows.map((r) => h('tr', {}, ...r.map((t) => h('td', {}, t)))));
}
/** Every frame as a bar: how long it stayed on screen. */
function drawBars(beat: number, tall: number) {
  const canvas = h('canvas', { class: 'bars' }), css = getComputedStyle(document.documentElement), w = Math.min(innerWidth, 720) - 24, scale = devicePixelRatio;
  canvas.width = w * scale; canvas.height = tall * scale;
  canvas.style.height = `${tall}px`;
  const c = canvas.getContext('2d')!, most = beat * 8, each = new Array<number>(Math.ceil(w)).fill(0);
  c.scale(scale, scale);
  shots.forEach((s, i) => { const x = Math.floor((i / shots.length) * w); each[x] = Math.max(each[x], s.gap); });
  c.fillStyle = css.getPropertyValue('--ui-accent');
  each.forEach((g, x) => { const y = Math.min(1, g / most) * tall; c.fillRect(x, tall - y, 1, y); });
  c.fillStyle = css.getPropertyValue('--ui-muted');
  shots.forEach((s, i) => { if (i && shots[i - 1].leg !== s.leg) c.fillRect((i / shots.length) * w, 0, 1, tall); });
  for (const n of [2, 4]) c.fillRect(0, tall * (1 - n / 8), w, 0.5);
  return canvas;
}

function report(legs: Leg[], about: string[], tier: string): HTMLElement {
  const beat = beatOf(shots.map((s) => s.gap)), sums = sumLegs(legs.map((l) => l.name), shots, card, beat), worst = hitches(shots, 6).filter((w) => w.gap > beat * 1.5), parts = sumParts(shots);
  const sentMB = shots.reduce((n, s) => n + s.inside.bufferKB + s.inside.textureKB + s.between.bufferKB + s.between.textureKB, 0) / 1024, shaders = shots.reduce((n, s) => n + s.inside.shaders + s.between.shaders, 0);
  const facts = [...about, `screen ${Math.round(1000 / beat)} Hz`, `quality ${tier}`, `sent ${Math.round(sentMB)} MB`, `${shaders} shaders on the way`];
  const copy = h('button', { onclick: () => {
    navigator.clipboard.writeText(asText(facts, sums, worst, parts)).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Could not copy'; });
  } }, 'Copy as text');
  return h('div', { class: 'sheet' },
    h('h2', {}, 'How smoothly it flew'),
    h('p', {}, facts.join(' \u00b7 ')),
    drawBars(beat, 54),
    table(['', 'fps', 'uneven', 'late', 'worst', 'script', 'card', 'loading'], sums.filter((s) => s.frames).map((s) => [s.name, `${s.fps}`, `${s.uneven}%`, `${s.late}%`, `${s.worst}`, s.script.map((v) => f(v)).join('/'), s.card ? s.card.map((v) => f(v)).join('/') : '\u2013', `${s.missing}%`])),
    h('div', { class: 'two' },
      h('div', {}, h('h3', {}, 'Late frames'), ...(worst.length ? [] : [h('p', {}, 'None. Every frame was on time.')]), ...worst.map((w) => h('p', {}, `${Math.round(w.gap)} ms, ${legs[w.leg].name.toLowerCase()} ${f(w.at, 0)} s: ${w.causes.join(', ')}`))),
      h('div', {}, h('h3', {}, 'Script by layer, ms'), table(['', 'usual', '1 in 100', 'worst'], parts.slice(0, 8).map((p) => [p.name, ...p.ms.map((v) => f(v))])))),
    h('div', { class: 'buttons' }, copy, h('button', { onclick: () => location.reload() }, 'Fly again')),
    h('p', { class: 'small' }, 'Take a screenshot of this page, or copy it as a few lines of text. Nothing was sent anywhere.'));
}

/** Once the map is up: offers the flight, flies it and shows what it found. `short` keeps every leg brief, for checks. */
export async function start(handle: MapHandle, short = false) {
  map = handle;
  const root = h('div', { class: 'recorder' }), ui = handle.ctx.ui;
  ui.classList.add('recording');
  ui.append(root);
  const legs = short ? LEGS.map((l) => ({ ...l, seconds: Math.min(1, l.seconds) })) : LEGS;
  await new Promise<void>((go) => {
    const b = h('button', { onclick: () => go() }, 'Start');
    root.replaceChildren(h('div', { class: 'sheet' }, h('h2', {}, 'Test flight'),
      h('p', {}, `The map flies itself for about ${Math.round((legs.reduce((n, l) => n + l.seconds + (l.from ? 3.2 : 0), 0)) / 10) * 10} seconds and measures how smoothly it moves here. Leave the screen alone until the numbers appear. Nothing is sent anywhere.`),
      h('div', { class: 'buttons' }, b)));
  });
  const note = h('p', { class: 'note' }, 'Getting ready'), { quality, renderer, world } = handle.ctx, first = quality.tier, size = renderer.domElement;
  root.replaceChildren(note);
  await handle.ready;
  // A phone that dims or locks would end the flight.
  const awake = await navigator.wakeLock?.request('screen').catch(() => null);
  let hidden = false;
  disturbed = false;
  document.addEventListener('visibilitychange', () => { hidden ||= document.hidden; });
  await fly((s) => { note.textContent = s; }, legs, () => hidden || lost);
  void awake?.release();
  matchBusy();
  const info = (renderer.backend as unknown as { device: GPUDevice & { adapterInfo?: GPUAdapterInfo } }).device.adapterInfo;
  root.replaceChildren(report(legs, [`release ${world.meta.release}`, [info?.vendor, info?.architecture].filter(Boolean).join(' ') || 'unknown card', `${size.width}\u00d7${size.height}`, ...(lost ? ['CUT SHORT: the phone took the graphics card away'] : hidden ? ['CUT SHORT: the page was hidden'] : disturbed ? ['DISTURBED: something came in front'] : [])], first === quality.tier ? first : `${first} to ${quality.tier}`));
}
