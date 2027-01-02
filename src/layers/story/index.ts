// Moving through the story: a strip with the map's date, what has just changed, and a line of all the books. Each stays shut
// until someone opens it. Nothing here may hint at what an unopened book holds: no names, no counts, no marks on the slider.
// Its title shows once it is the next one, or when someone presses it.
import type { Ctx, Layer } from '../../contracts';
import { told, type Told } from '../../story/changes';
import { story } from '../../story/date';
import { ALL, bookAt, chapterAt, CHAPTERS, START, TOLD, type Told as Novel, type When } from '../../story/when';
import { clock } from '../sky/heavens';
import { h } from '../ui/dom';
import { featuresOf } from '../ui/feature';
import { goTo } from '../ui/goto';
import { onReading, setReadUpTo, titleOf } from '../ui/reading';
import { closeOthers, slots } from '../ui/slots';
import { LONG, offer, startOf, valueOf, whenAt } from './line';
import './story.css';

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const GLASS = icon('<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>'), BACK = icon('<path d="M7 5v14M19 5l-9 7 9 7z"/>'), ON = icon('<path d="M17 5v14M5 5l9 7-9 7z"/>');
const OPENING = 'Tomorrow is Bel Tine, and by rights it ought to be spring, yet the winter won\u2019t let go. Rand and Tam are taking the cart to Emond\u2019s Field.';

/** Why the land is brown, for someone who has just arrived. Gone for good once it was pressed or waved away. */
const KEY = 'wot-map:winter-note';
const heard = () => { try { return localStorage.getItem(KEY) !== null; } catch { return false; } };
function hear() { note.hidden = true; try { localStorage.setItem(KEY, '1'); } catch { /* blocked: it comes back next time */ } }
const note = h('div', { class: 'note', hidden: true, role: 'status' },
  h('button', { onclick: () => show(true) }, 'The story begins in a winter that won\u2019t let go'),
  h('button', { class: 'icon', 'aria-label': 'Dismiss', onclick: hear }, '\u2715'));

let ctx: Ctx, offs: (() => void)[] = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Runs or rewinds the whole map to a date. */
export const travel = (when: When) => story.glide(when, calm.matches ? 0 : 3);

export const chapterName = (when: When) => { const ch = chapterAt(when); return ch === 0 ? 'Prologue' : ch > CHAPTERS[bookAt(when)] ? 'Epilogue' : `Chapter ${ch}`; };
/** The dates at which something changes, as far as the books are open, with the opening. */
export const stepsUpTo = (limit: When) => [...new Set([START, ...told.map((t) => t.when).filter((w) => w <= limit)])];
/** What has changed last, by a date, if it is still so. All of one chapter belong together. */
export function latest(now: When): Told[] { const past = told.filter((t) => t.when <= now && t.until > now), last = past.at(-1)?.when; return past.filter((t) => t.when === last); }
/** How many books are open. */
export const openAt = (limit: When) => (limit === START ? 0 : TOLD.indexOf(bookAt(limit)) + 1);

const button = h('button', { class: 'icon story-button', 'aria-label': 'Time in the story', title: 'Time in the story', 'aria-expanded': 'false', onclick: () => show(!!strip.hidden) });
button.innerHTML = GLASS;
const title = h('h2', {}), news = h('div', { class: 'told', 'aria-live': 'polite' }), shelf = h('div', { class: 'shelf' });
const key = (label: string, svg: string, press: () => void) => { const b = h('button', { class: 'icon', 'aria-label': label, title: label, onclick: () => { if (b.getAttribute('aria-disabled') !== 'true') press(); } }); b.innerHTML = svg; return b; };
const back = key('The change before this', BACK, () => hop(-1)), on = key('The next change', ON, () => hop(1));
const slider = h('input', { type: 'range', min: '0', step: '1', 'aria-label': 'Time in the story', oninput: () => { picked = null; story.set(whenAt(+slider.value)); } });
slider.addEventListener('keydown', (e) => { // arrows move the slider by a chapter, not the camera
  if (e.key !== 'Escape') e.stopPropagation();
  const way = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 0, to = way && ALL[ALL.indexOf(story.now) + way];
  if (!way) return;
  e.preventDefault();
  picked = null;
  if (to) story.set(to);
});
slider.addEventListener('pointerup', () => slider.blur());
/** The book that was pressed on the line. Otherwise it is the one in which the map stands. */
let picked: Novel | null = null;
const LOCK = icon('<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>');
const row = TOLD.map((book, i) => { const b = h('button', { onclick: () => pick(book) }, h('span', {}, String(i + 1))); b.insertAdjacentHTML('beforeend', LOCK); return b; });
const line = h('div', { class: 'line' }, slider, h('div', { class: 'row', role: 'group', 'aria-label': 'Books' }, ...row));
/** Lets go of the pressed book once the date has come to rest in another, as when a journey moves it. */
let rested: When = START;
function moved(now: When, settled: boolean) {
  if (settled && now !== rested) { rested = now; if (picked && bookAt(now) !== picked) picked = null; }
  draw();
}
function pick(book: Novel) {
  picked = book;
  if (TOLD.indexOf(book) < openAt(story.limit) && (!story.settled || bookAt(story.now) !== book)) travel(startOf(book));
  draw();
}
const strip = h('section', { class: 'journey-strip story-strip', 'aria-label': 'Time in the story', hidden: true },
  h('header', {}, title, h('div', { class: 'keys' }, back, on), h('button', { class: 'icon', 'aria-label': 'Close', onclick: () => show(false) }, '\u2715')), news, line, shelf);

const beside = (way: 1 | -1) => { const all = stepsUpTo(story.limit); return way > 0 ? all.find((w) => w > story.now) : all.filter((w) => w < story.now).at(-1); };
function hop(way: 1 | -1) { const to = beside(way); if (to === undefined) return; picked = null; travel(to); }

function show(open: boolean) {
  if (!open && strip.contains(document.activeElement)) button.focus();
  if (open) closeOthers(() => {});
  strip.hidden = !open;
  picked = null;
  button.setAttribute('aria-expanded', String(open));
  slots.root.classList.toggle('has-story', open);
  if (open) { hear(); draw(); }
}
let said = '';
function draw() {
  if (strip.hidden) return;
  const { now, limit, settled } = story, open = openAt(limit);
  title.replaceChildren(now === START ? 'Before the story' : titleOf(bookAt(now)), h('span', { class: 'quiet' }, now === START ? 'The morning it begins' : chapterName(now)));
  const list = latest(now), key = `${list[0]?.when ?? START}|${now === START}`;
  if (key !== said) {
    said = key;
    news.replaceChildren(...(list.length ? list.map(({ place, turn }) => {
      const f = featuresOf(ctx.world).find((x) => x.kind === 'place' && x.data.id === place);
      return h('p', {}, `${turn.what} `, !!turn.why && h('span', { class: 'quiet' }, `${turn.why} `), !!f && h('button', { class: 'see', onclick: () => { void goTo(ctx, f); } }, 'Go and see'));
    }) : [h('p', {}, OPENING)]));
  }
  slider.hidden = back.hidden = on.hidden = !open;
  slider.max = String(open * LONG);
  line.style.setProperty('--open', String(open / TOLD.length));
  if (whenAt(+slider.value) !== now) slider.value = String(valueOf(now)); // a hand that drags it isn't corrected
  slider.setAttribute('aria-valuetext', now === START ? 'Before the story' : `${titleOf(bookAt(now))}, ${chapterName(now)}`);
  back.setAttribute('aria-disabled', String(beside(-1) === undefined));
  on.setAttribute('aria-disabled', String(beside(1) === undefined));
  const book = picked ?? bookAt(now), at = TOLD.indexOf(book);
  row.forEach((b, i) => {
    const name = i <= open || i === at ? titleOf(TOLD[i]) : `Book ${i + 1}`, label = i < open ? name : `${name}, shut`;
    b.classList.toggle('shut', i >= open);
    b.setAttribute('aria-pressed', String(i === at));
    b.setAttribute('aria-label', label);
    b.title = label;
  });
  shelf.querySelector('button')?.setAttribute('aria-disabled', String(!settled));
  if (!settled) return; // the button below must not change under a finger while time runs past the books
  line.style.setProperty('--at', String((at + 0.5) / TOLD.length));
  const { says, press, then } = offer(book, open, titleOf(book)), words = `${says}|${press}`;
  if (words === offered) return;
  offered = words;
  const held = shelf.contains(document.activeElement);
  shelf.replaceChildren(h('p', { class: 'quiet' }, says), h('button', { class: 'open', onclick: () => { if (!story.settled) return; setReadUpTo(then ? TOLD[then - 1] : null); picked = book; draw(); } }, press));
  if (held) shelf.querySelector('button')!.focus();
}
let offered = '';

const layer: Layer = {
  name: 'story',
  init(c) {
    ctx = c;
    slots.bar.append(button);
    slots.strip.append(strip, note);
    note.hidden = heard() || story.limit !== START;
    rested = story.now;
    offs = [story.on(moved), onReading(draw)];
  },
  update({ dt }) { const days = story.step(dt); if (days) clock.turn(days); },
  restyle() {},
  dispose() { for (const off of offs) off(); button.remove(); strip.remove(); note.remove(); },
};
export default layer;
