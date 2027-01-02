// The list of books that one has read. Everything else on the page asks reading.ts how far that is.
import { h } from './dom';
import { NOVELS, onReading, readUpTo, setReadUpTo, titleOf } from './reading';
import { offer, ticked } from './shelf';
import { closeOthers, slots, topButton } from './slots';

const BOOK = '<path d="M12 6.5C10 5 7 4.5 3.5 4.8v13.4C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.8V4.8C17 4.5 14 5 12 6.5zM12 6.5V20"/>';
const open = () => NOVELS.indexOf(readUpTo() ?? '') + 1;
/** New Spring goes back twenty years, and has no number of its own. */
const numbers = NOVELS.map((b, i) => (b === 'NS' ? '' : String(i + 1 - Number(i > NOVELS.indexOf('NS')))));

let ticks = 0, before: Element | null = null, free: (on: boolean) => void = () => {};
const count = h('span', { class: 'quiet' });
const button = topButton('Books', BOOK, () => (sheet.hidden ? show() : close()), 'books-button');
button.append(count);
button.setAttribute('aria-expanded', 'false');
const boxes = NOVELS.map((_, i) => h('input', { type: 'checkbox', onchange: () => tick(i) }));
const rows = NOVELS.map((b, i) => h('li', {}, h('label', {}, boxes[i], h('span', { class: 'quiet', 'aria-hidden': 'true' }, numbers[i]), h('span', {}, titleOf(b)))));
const foot = h('div', { class: 'offer', 'aria-live': 'polite', hidden: true });
const sheet = h('section', { class: 'news-panel books-panel', role: 'dialog', 'aria-label': 'Books', hidden: true },
  h('header', {}, h('div', {}, h('h2', { tabindex: '-1' }, 'Which books have you read?'), h('p', { class: 'quiet' }, 'The map keeps quiet about the rest. Ticking one ticks those before it.')),
    h('button', { class: 'icon', 'aria-label': 'Close', onclick: () => close() }, '\u2715')),
  h('ul', {}, ...rows), foot);

function tick(i: number) {
  ticks = ticked(i, ticks);
  if (ticks < open()) setReadUpTo(NOVELS[ticks - 1] ?? null); // shutting gives nothing away, so it happens at once
  draw();
}
function draw() {
  const now = open(), more = offer(ticks, now, (i) => titleOf(NOVELS[i]));
  count.textContent = now ? `${now} of ${NOVELS.length}` : 'None yet';
  boxes.forEach((b, i) => { b.checked = i < ticks; rows[i].classList.toggle('open', i < now); });
  foot.hidden = !more;
  foot.replaceChildren(...(more ? [h('button', { class: 'main', onclick: () => { setReadUpTo(NOVELS[ticks - 1]); close(); } }, more.press), h('p', { class: 'quiet' }, more.says)] : []));
}
function show() {
  closeOthers(close);
  ticks = open();
  before = document.activeElement;
  sheet.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  slots.root.classList.add('reading');
  free(false);
  draw();
  sheet.querySelector('h2')!.focus();
  rows[Math.min(ticks, rows.length - 1)].scrollIntoView({ block: 'nearest' });
}
function close() {
  if (sheet.hidden) return;
  sheet.hidden = true;
  button.setAttribute('aria-expanded', 'false');
  slots.root.classList.remove('reading');
  free(true);
  if (before instanceof HTMLElement && before !== document.body && before.isConnected) before.focus();
}
export const books = {
  button, sheet, show, close,
  get shown() { return !sheet.hidden; },
  /** `flying` lets the keys fly the map, or keeps them to the list. */
  start(flying: (on: boolean) => void) { free = flying; draw(); return onReading(() => { ticks = open(); draw(); }); },
};
