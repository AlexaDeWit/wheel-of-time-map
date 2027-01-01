// The recorder: opens with ?record, flies a short fixed route and shows how evenly the map moved on this very
// device, and what its worst moments were doing, on one screen. For phones, which no automatic check can stand in
// for. It sends nothing anywhere. See docs/SMOOTHNESS.md.
import type { XY } from '../contracts';
import type { MapHandle } from '../core/app';
import { h } from '../layers/ui/dom';
import { beatOf, hitches, sumLegs, sumParts, type CardTime, type Shot } from './sums';
import './recorder.css';

// ---------- Counting
const now = performance.now.bind(performance);
const work = { bufferKB: 0, textureKB: 0, shaders: 0, arrived: 0, blocked: 0 };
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
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime > inFrame[1]) work.blocked += e.duration; }).observe({ entryTypes: ['longtask'] });
  } catch { /* this browser doesn't tell */ }

  const heap = () => ((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576, raf = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = (run) => raf((t) => {
    const start = now(), heapMB = heap();
    run(t);
    const end = now();
    inFrame[0] = start; inFrame[1] = end;
    // Anything else that asks for a frame runs at the same beat, and is not a frame of the map.
    if (!map || leg < 0 || t === last) { last = t; if (leg < 0) for (const k in work) work[k as keyof typeof work] = 0; return; }
    const mine = leg;
    shots.push({ leg, at: (t - began) / 1000, gap: t - last, script: end - start, parts: { ...map.stats.parts }, ...work, heapMB, heapEndMB: heap(), missing: map.stats.missing });
    last = t;
    for (const k in work) work[k as keyof typeof work] = 0;
    const r = map.ctx.renderer;
    if ((r.backend as { trackTimestamp?: boolean }).trackTimestamp) {
      Promise.all([r.resolveTimestampsAsync('render'), r.resolveTimestampsAsync('compute')]).then((ms) => {
        const sum = ms.reduce<number>((a, b) => a + (b ?? 0), 0);
        if (sum > 0 && leg === mine) card.push({ leg: mine, ms: sum });
      }).catch(() => { /* without the card's times, then */ });
    }
  });
}
const inFrame = [0, 0];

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
  { name: 'Over the roofs', seconds: 9, keys: ['KeyW'] },
  { name: 'Turning', seconds: 4, keys: ['KeyE'] },
  { name: 'Climbing', seconds: 3, keys: ['KeyW', 'KeyR'] },
  { name: 'Cruising', seconds: 6, keys: ['KeyW'] },
  { name: 'Descending', seconds: 3, keys: ['KeyW', 'KeyF'] },
  { name: 'To a new city', seconds: 9, from: ['caemlyn', [-3, -4], 0.5, 37, -8], keys: ['KeyW'] },
  { name: 'Mountains', seconds: 7, from: ['dragonmount', [0, -9], 0.8, 0, -5], keys: ['KeyW'] },
  { name: 'Woods', seconds: 6, from: ['emonds-field', [-4, 1], 0.06, 270, -6], keys: ['KeyW'] },
  { name: 'Roofs, still', seconds: 2, from: ['tar-valon', [-0.5, -1.2], 0.025, 20, -10] },
  { name: 'Half the pixels', seconds: 2, pixels: 0.7071 },
];

const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
let held: string[] = [];
function hold(keys: string[]) {
  for (const code of held) if (!keys.includes(code)) dispatchEvent(new KeyboardEvent('keyup', { code }));
  for (const code of keys) if (!held.includes(code)) dispatchEvent(new KeyboardEvent('keydown', { code }));
  held = keys;
}

async function fly(tell: (s: string) => void, legs: Leg[], stopped: () => boolean) {
  const { ctx, flight } = map!, full = ctx.renderer.getPixelRatio();
  began = now();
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
    if (l.pixels) { ctx.renderer.setPixelRatio(full * l.pixels); await wait(300); }
    tell(l.name);
    hold(l.keys ?? []);
    leg = i;
    await wait(l.seconds * 1000);
    if (stopped()) break;
  }
  leg = -1;
  hold([]);
  ctx.renderer.setPixelRatio(full);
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
  const beat = beatOf(shots.map((s) => s.gap)), sums = sumLegs(legs.map((l) => l.name), shots, card, beat), worst = hitches(shots, 8), parts = sumParts(shots);
  const all = { about, tier, beat, sums, worst, parts, sentMB: shots.reduce((n, s) => n + s.bufferKB + s.textureKB, 0) / 1024, shaders: shots.reduce((n, s) => n + s.shaders, 0) };
  const copy = h('button', { onclick: () => {
    const each = shots.map((s) => [s.leg, f(s.at, 2), f(s.gap), f(s.script), ...parts.slice(0, 6).map((p) => f(s.parts[p.name] ?? 0))].join(' '));
    navigator.clipboard.writeText(JSON.stringify({ ...all, parts, each })).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Could not copy'; });
  } }, 'Copy all numbers');
  return h('div', { class: 'sheet' },
    h('h2', {}, 'How smoothly it flew'),
    h('p', {}, [...about, `screen ${Math.round(1000 / beat)} Hz`, `quality ${tier}`, `sent ${Math.round(all.sentMB)} MB`, `${all.shaders} shaders on the way`].join(' \u00b7 ')),
    drawBars(beat, 54),
    table(['', 'fps', 'uneven', 'late', 'worst', 'script', 'card', 'bare'], sums.filter((s) => s.frames).map((s) => [s.name, `${s.fps}`, `${s.uneven}%`, `${s.late}%`, `${s.worst}`, s.script.map((v) => f(v)).join('/'), s.card ? s.card.map((v) => f(v)).join('/') : '\u2013', `${s.missing}%`])),
    h('div', { class: 'two' },
      h('div', {}, h('h3', {}, 'Worst moments'), ...worst.map((w) => h('p', {}, `${Math.round(w.gap)} ms, ${legs[w.leg].name.toLowerCase()} ${f(w.at, 0)} s: ${w.causes.join(', ')}`))),
      h('div', {}, h('h3', {}, 'Script by layer, ms'), table(['', 'usual', '1 in 100', 'worst'], parts.slice(0, 11).map((p) => [p.name, ...p.ms.map((v) => f(v))])))),
    h('div', { class: 'buttons' }, copy, h('button', { onclick: () => location.reload() }, 'Fly again')),
    h('p', { class: 'small' }, 'Take a screenshot of this page. Nothing was sent anywhere.'));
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
  await handle.ready;
  const note = h('p', { class: 'note' }), { quality, renderer, world } = handle.ctx, first = quality.tier, size = renderer.domElement;
  root.replaceChildren(note);
  // A phone that dims or locks would end the flight.
  const awake = await navigator.wakeLock?.request('screen').catch(() => null);
  let hidden = false;
  document.addEventListener('visibilitychange', () => { hidden ||= document.hidden; });
  await fly((s) => { note.textContent = s; }, legs, () => hidden);
  void awake?.release();
  const info = (renderer.backend as unknown as { device: GPUDevice & { adapterInfo?: GPUAdapterInfo } }).device.adapterInfo;
  root.replaceChildren(report(legs, [`release ${world.meta.release}`, [info?.vendor, info?.architecture].filter(Boolean).join(' ') || 'unknown card', `${size.width}\u00d7${size.height}`, ...(hidden ? ['cut short: the page was hidden'] : [])], first === quality.tier ? first : `${first} to ${quality.tier}`));
}
