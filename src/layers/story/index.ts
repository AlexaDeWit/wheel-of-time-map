// Moving through the story: the loom along the bottom. Each chapter is a thread at its rough day, with the great moments
// named above, as far as the books are open. Past a gold edge the warp is bare: nothing there may hint at what an unopened
// book holds, neither names nor threads nor marks. The list of books (ui/books.ts) is the only way to open one.
// It starts folded to a thin line over the map, and the browser remembers how it was left.
import type { Ctx, Layer } from '../../contracts';
import { dayOf, nearest, seasonAt } from '../../story/calendar';
import { told, type Told } from '../../story/changes';
import { story } from '../../story/date';
import { momentsUpTo } from '../../story/moments';
import { ALL, bookAt, chapterAt, CHAPTERS, endOf, START, TOLD, type When } from '../../story/when';
import { clock } from '../sky/heavens';
import { books } from '../ui/books';
import { h } from '../ui/dom';
import { featuresOf } from '../ui/feature';
import { goTo } from '../ui/goto';
import { hours } from '../ui/hours';
import { titleOf } from '../ui/reading';
import { slots } from '../ui/slots';
import { books as spans, dayAt, names, reach, seasons, threads, xOf, type Room } from './loom';
import './story.css';

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const BACK = icon('<path d="M7 5v14M19 5l-9 7 9 7z"/>'), ON = icon('<path d="M17 5v14M5 5l9 7-9 7z"/>'), UP = icon('<path d="M6 15l6-6 6 6"/>'), DOWN = icon('<path d="M6 9l6 6 6-6"/>'), LOCK = icon('<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>');
const OPENING = 'Tomorrow is Bel Tine, and by rights it ought to be spring, yet the winter won\u2019t let go. Rand and Tam are taking the cart to Emond\u2019s Field.';
const WIDE: Room = { gap: 20, push: 130, tail: 92, weight: 3 }, MIDDLE: Room = { gap: 22, push: 60, tail: 64, weight: 2 }, NARROW: Room = { gap: 18, push: 90, tail: 34, weight: 1 };

const kept = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* blocked: it is forgotten */ } };
/** Why the land is brown, for someone who has just arrived. Gone for good once it was pressed or waved away. */
const NOTE = 'wot-map:winter-note', FORM = 'wot-map:timeline';
function hear() { note.hidden = true; keep(NOTE, '1'); }
const note = h('div', { class: 'note', hidden: true, role: 'status' },
  h('button', { onclick: () => { hear(); fold(false); } }, 'The story begins in a winter that won\u2019t let go'),
  h('button', { class: 'icon', 'aria-label': 'Dismiss', onclick: hear }, '\u2715'));

let ctx: Ctx, offs: (() => void)[] = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 719px)');
/** Runs or rewinds the whole map to a date. */
export const travel = (when: When) => story.glide(when, calm.matches ? 0 : 3);

export const chapterName = (when: When) => { const ch = chapterAt(when); return ch === 0 ? 'Prologue' : ch > CHAPTERS[bookAt(when)] ? 'Epilogue' : `Chapter ${ch}`; };
/** The dates at which something happens or changes, as far as the books are open, with the opening. */
export const stepsUpTo = (limit: When) => [...new Set([START, ...told.map((t) => t.when).filter((w) => w <= limit), ...momentsUpTo(limit).map((m) => m.when)])].sort((a, b) => a - b);
/** What has changed last, by a date, if it is still so. All of one chapter belong together. */
export function latest(now: When): Told[] { const past = told.filter((t) => t.when <= now && t.until > now), last = past.at(-1)?.when; return past.filter((t) => t.when === last); }

// ---------- Its parts
/** A press lets go again, so that the keys go on flying the map. */
const key = (label: string, svg: string, press: () => void, name = '') => { const b = h('button', { class: `icon ${name}`, 'aria-label': label, title: label, onclick: (e: MouseEvent) => { if (e.detail) b.blur(); if (b.getAttribute('aria-disabled') !== 'true') press(); } }); b.innerHTML = svg; return b; };
const back = key('The moment before this', BACK, () => hop(-1)), on = key('The next moment', ON, () => hop(1)), folder = key('', UP, () => fold(!shut), 'fold');
const title = h('h2', {}), when = h('p', {}), news = h('div', { class: 'told', 'aria-live': 'polite' });
const slider = h('input', { type: 'range', min: '0', step: '1', 'aria-label': 'Time in the story', oninput: () => story.set(ALL[+slider.value]) });
slider.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // arrows move it by a chapter, not the camera
const above = h('div', { class: 'names' }), cloth = h('div', { class: 'cloth' }), pin = h('span', { class: 'pin', 'aria-hidden': 'true' }), below = h('div', { class: 'seasons', 'aria-hidden': 'true' });
const more = h('button', { class: 'more', onclick: () => books.show() });
const band = h('div', { class: 'band' }, cloth, slider, pin);
const loom = h('section', { class: 'loom', 'aria-label': 'Time in the story' },
  h('div', { class: 'date' }, title, when), h('div', { class: 'steps' }, back, on), news, h('div', { class: 'weft' }, above, band, below), more, hours.button, folder);

// ---------- Moving along it
const beside = (way: 1 | -1) => { const all = stepsUpTo(story.limit); return way > 0 ? all.find((w) => w > story.now) : all.filter((w) => w < story.now).at(-1); };
function hop(way: 1 | -1) { const to = beside(way); if (to !== undefined) travel(to); }
/** A finger on the band takes the date along, and never past the edge. */
function drag(e: PointerEvent) {
  if (!band.hasPointerCapture(e.pointerId)) return;
  const box = band.getBoundingClientRect();
  story.set(nearest(dayAt(e.clientX - box.left, box.width), story.limit));
}
band.addEventListener('pointerdown', (e) => {
  const box = band.getBoundingClientRect();
  if (e.button || e.clientX - box.left > reach(story.limit, box.width) + 14) return; // the bare warp answers nothing
  e.preventDefault(); // or the slider would take the keys
  band.setPointerCapture(e.pointerId);
  drag(e);
});
band.addEventListener('pointermove', drag);

let shut = true;
function fold(to: boolean) {
  shut = to;
  keep(FORM, shut ? 'folded' : 'open');
  form();
}
function form() {
  const says = shut ? 'Open the timeline' : 'Fold the timeline';
  loom.classList.toggle('folded', shut);
  folder.innerHTML = shut ? UP : DOWN;
  folder.setAttribute('aria-label', says);
  folder.title = says;
  folder.setAttribute('aria-expanded', String(!shut));
  weave();
  draw();
}

// ---------- Drawing it
let width = 0;
/** All that hangs on the open books and the room there is. */
function weave() {
  width = band.clientWidth;
  if (!width) return;
  const { limit } = story, height = band.clientHeight, open = reach(limit, width), all = limit === endOf('AMoL'), left = width - open;
  const [odd, even] = threads(limit, width, height);
  cloth.style.setProperty('--open', `${open}px`);
  cloth.classList.toggle('whole', all);
  cloth.innerHTML = `<svg aria-hidden="true"><path class="one" d="${odd}"/><path class="two" d="${even}"/></svg>`;
  if (!shut) cloth.append(...spans(limit, width).map((b) => { const el = h('span', { class: 'book', 'aria-hidden': 'true' }, b.wide > 15 && String(b.number)); el.style.left = `${b.x}px`; return el; }));
  const list = shut ? [] : names(limit, width, narrow.matches ? NARROW : width < 640 ? MIDDLE : WIDE);
  above.innerHTML = `<svg aria-hidden="true"><path d="${list.map((n) => `M${n.x} 16V10L${n.at} 0`).join('')}"/></svg>`;
  above.append(...list.map((n) => {
    const b = h('button', { 'aria-label': `${n.moment.name}: ${titleOf(bookAt(n.moment.when))}, ${chapterName(n.moment.when).toLowerCase()}`, onclick: (e: MouseEvent) => { if (e.detail) b.blur(); travel(n.moment.when); } }, n.moment.name);
    b.style.left = `${n.at}px`;
    b.dataset.when = String(n.moment.when);
    return b;
  }));
  below.replaceChildren(...(shut ? [] : seasons(width).map((s, i) => { const el = h('span', {}, s.wide > 56 && s.name, (i === 0 || s.name === 'Spring') && s.wide > (width < 640 ? 30 : 100) && h('strong', {}, `${s.year} NE`)); el.style.left = `${s.x}px`; return el; })));
  // Where the way on is shut: a sign on the bare warp if it has the room, or a lock alone. A narrow screen has it underneath.
  const next = TOLD[limit === START ? 0 : TOLD.indexOf(bookAt(limit)) + 1];
  more.hidden = shut || all;
  if (!next) return;
  const says = `Open ${titleOf(next)}\u2026`, roomy = narrow.matches || left > says.length * 7.5 + 50;
  more.replaceChildren(h('span', {}, roomy && says));
  more.insertAdjacentHTML('afterbegin', LOCK);
  more.title = `The story past here is hidden. ${says}`;
  more.setAttribute('aria-label', more.title);
  more.style.setProperty('--middle', `${Math.min(Math.max(open + left / 2, open + 24), width)}px`);
}
let said = '';
/** All that hangs on the date. */
function draw() {
  const { now, limit } = story, opening = now === START, day = dayOf(now), all = ALL.findIndex((w) => w === limit);
  title.textContent = opening ? 'Before the story' : titleOf(bookAt(now));
  when.textContent = `${opening ? 'The morning it begins' : chapterName(now)}, ${seasonAt(day).toLowerCase().replace(' ne', ' NE')}`;
  pin.style.left = `${xOf(day, width)}px`;
  slider.max = String(all);
  slider.value = String(ALL.indexOf(now));
  slider.setAttribute('aria-valuetext', `${title.textContent}, ${when.textContent}`);
  slider.hidden = back.hidden = on.hidden = limit === START;
  back.setAttribute('aria-disabled', String(beside(-1) === undefined));
  on.setAttribute('aria-disabled', String(beside(1) === undefined));
  for (const b of above.querySelectorAll('button')) { if (Number(b.dataset.when) === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
  if (shut) return;
  const list = latest(now), moment = momentsUpTo(limit).find((m) => m.when === now), key = `${list[0]?.when ?? START}|${opening}|${moment?.name}`;
  if (key === said) return;
  said = key;
  const see = (id: string | undefined) => { const f = id && featuresOf(ctx.world).find((x) => x.kind === 'place' && x.data.id === id); return !!f && h('button', { class: 'see', onclick: () => { void goTo(ctx, f); } }, 'Go and see'); };
  // At a great moment, only what else changes in that very chapter.
  const changes = moment ? list.filter((t) => t.when === now) : list;
  news.replaceChildren(
    ...(moment ? [h('p', {}, h('strong', {}, moment.name), h('br'), `${moment.what} `, see(moment.place))] : []),
    ...changes.map(({ place, turn }) => h('p', {}, `${turn.what} `, !!turn.why && h('span', { class: 'quiet' }, `${turn.why} `), see(place))),
    ...(moment || changes.length ? [] : [h('p', {}, OPENING)]));
  news.scrollTop = 0;
}

let limit = NaN;
const layer: Layer = {
  name: 'story',
  init(c) {
    ctx = c;
    slots.foot.append(loom);
    slots.strip.append(note);
    note.hidden = kept(NOTE) !== null || story.limit !== START;
    shut = kept(FORM) !== 'open';
    limit = story.limit;
    form();
    const change = () => { if (story.limit !== limit) { limit = story.limit; weave(); } draw(); };
    // What else stands at the bottom keeps above it.
    const sizes = new ResizeObserver(() => { document.documentElement.style.setProperty('--foot', `${loom.offsetHeight}px`); if (band.clientWidth && band.clientWidth !== width) { weave(); draw(); } });
    sizes.observe(loom);
    sizes.observe(band);
    offs = [story.on(change), () => sizes.disconnect(), () => document.documentElement.style.removeProperty('--foot')];
  },
  update({ dt }) { const days = story.step(dt); if (days) clock.turn(days); },
  restyle() {},
  dispose() { for (const off of offs) off(); loom.remove(); note.remove(); },
};
export default layer;
