// What one reads and presses: the sheet where a journey is chosen, and the strip that tells the story on the way.
import type { Ctx } from '../../contracts';
import { h } from '../ui/dom';
import { capital } from '../ui/feature';
import { mayRead, NOVELS, readUpTo, setReadUpTo, titleOf } from '../ui/reading';
import { closeOthers, onOthersOpen, slots } from '../ui/slots';
import { loadBook, roadOf, traced, travellers, type Book, type By, type Road, type Stop } from './books';
import type { Ways } from './ways';

export interface Hands { open(r: Road): void; close(): void; play(): void; pause(): void; step(i: number): void; overview(): void }

const BY: Record<By, string> = {
  foot: 'on foot', horse: 'on horseback', cart: 'by cart', riverboat: 'by riverboat', ship: 'by ship', ways: 'through the Ways', gateway: 'through a gateway',
  'portal-stone': 'by Portal Stone', power: 'with the One Power',
};
const FEW = 8; // people to offer before the rest
const PATH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h8"/></svg>';
const ICONS = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14M19 5l-9 7 9 7z"/></svg>', on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5v14M5 5l9 7-9 7z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l12 8-12 8z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
};

/** How they came here, as the books put it. */
export const cameBy = ({ record: { by, after } }: Stop) => (by && after ? `${capital(BY[by])}: ${after}.` : by ? `${capital(BY[by])}.` : after ? `${capital(after)}.` : '');
export function chapters(stop: Stop): string {
  const ch = [...new Set(stop.record.src.map((s) => s.ch))].filter((c) => c != null), numbers = ch.filter((c) => typeof c === 'number').sort((a, b) => a - b), words = ch.filter((c) => typeof c === 'string');
  const all = [...numbers.map(String), ...words.map((w) => `the ${w}`)];
  return `${titleOf(stop.record.src[0].book)}, ${numbers.length ? `chapter${numbers.length > 1 ? 's' : ''} ` : ''}${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]}`;
}

export class Panel {
  private readonly button = h('button', { class: 'icon journey-button', 'aria-label': 'Journeys', title: 'Journeys', onclick: () => this.openSheet() });
  private readonly sheet = h('section', { class: 'news-panel journey-sheet', role: 'dialog', 'aria-label': 'Journeys', hidden: true });
  private readonly strip = h('section', { class: 'journey-strip', 'aria-label': 'Journey', hidden: true });
  private book: string | null = null;
  private asked = 0;
  private shown = '';
  private listOpen = false;
  private readonly offs: (() => void)[] = [];

  constructor(private readonly ctx: Ctx, private readonly ways: Ways, private readonly hands: Hands) {
    this.button.innerHTML = PATH;
    slots.bar.append(this.button);
    slots.root.append(this.sheet);
    slots.strip.append(this.strip);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') this.closeSheet(); };
    const press = (e: PointerEvent) => { if (e.target === ctx.renderer.domElement) this.closeSheet(); };
    addEventListener('keydown', key);
    addEventListener('pointerdown', press, true);
    this.offs.push(onOthersOpen(this.closeSheet), () => removeEventListener('keydown', key), () => removeEventListener('pointerdown', press, true));
  }
  dispose() { this.closeSheet(); for (const off of this.offs) off(); this.button.remove(); this.sheet.remove(); this.strip.remove(); }

  // ---------- Choosing
  private openSheet() {
    closeOthers(this.closeSheet);
    this.ctx.flight.enabled = false;
    this.sheet.hidden = false;
    slots.root.classList.add('reading');
    void this.drawSheet().then(() => this.sheet.querySelector('h2')?.focus());
  }
  private readonly closeSheet = () => {
    if (this.sheet.hidden) return;
    this.sheet.hidden = true;
    slots.root.classList.remove('reading');
    this.ctx.flight.enabled = true;
  };
  private async drawSheet() {
    const me = ++this.asked, upTo = readUpTo(), open = traced.filter((b) => mayRead(b, upTo));
    if (!this.book || !open.includes(this.book)) this.book = open.at(-1) ?? null;
    let book: Book | null = null, failed = false;
    try { if (this.book) book = await loadBook(this.book); } catch { failed = true; }
    if (me !== this.asked) return; // another choice came first
    const pick = (label: string, options: [value: string, text: string][], now: string, chosen: (v: string) => void) => {
      const select = h('select', { onchange: () => chosen(select.value), onkeydown: (e: KeyboardEvent) => { if (e.key !== 'Escape') e.stopPropagation(); } }, ...options.map(([value, text]) => h('option', { value, selected: value === now }, text)));
      return h('label', {}, h('span', {}, label), select);
    };
    const people = book ? travellers(book) : [];
    const person = (t: (typeof people)[number]) => h('li', {}, h('button', { onclick: () => this.choose(book!, t.name) }, h('strong', {}, t.name), h('span', { class: 'quiet' }, t.journeys.join(' \u00b7 '))));
    this.sheet.replaceChildren(
      h('header', {}, h('h2', { tabindex: '-1' }, 'Journeys'), h('button', { class: 'icon', 'aria-label': 'Close', onclick: this.closeSheet }, '\u2715')),
      h('div', { class: 'body' },
        h('p', {}, 'Follow someone\u2019s road through one book. Journeys give the story away, so you see only the books you have finished.'),
        pick('I have finished', [['', upTo ? 'No book yet' : 'Choose a book'], ...NOVELS.map((b): [string, string] => [b, titleOf(b)])], upTo ?? '', (v) => {
          setReadUpTo(v || null);
          this.book = null;
          this.hands.close(); // it may tell more than they want to know now
          void this.drawSheet();
        }),
        open.length > 0 && pick('Journeys in', open.map((b): [string, string] => [b, titleOf(b)]), this.book!, (v) => { this.book = v; void this.drawSheet(); }),
        failed && h('p', { role: 'alert' }, 'These journeys didn\u2019t load. Check the connection and choose the book again.'),
        people.length > 0 && h('ul', { class: 'people' }, ...people.slice(0, FEW).map(person)),
        people.length > FEW && h('details', {}, h('summary', {}, `${people.length - FEW} more`), h('ul', { class: 'people' }, ...people.slice(FEW).map(person))),
        upTo && NOVELS.some((b) => mayRead(b, upTo) && !traced.includes(b)) && h('p', { class: 'quiet' }, 'We haven\u2019t traced the journeys in every book yet.')),
    );
  }
  private choose(book: Book, person: string) {
    this.closeSheet();
    const road = roadOf(book, person, readUpTo(), this.ctx.world, this.ways);
    if (road.stops.length) this.hands.open(road);
  }

  // ---------- On the way
  /** While `under` way, the strip tells of the next stop. */
  tell(road: Road | null, at: number, under: boolean, playing: boolean) {
    slots.root.classList.toggle('has-journey', !!road);
    this.strip.hidden = !road;
    if (!road) { this.shown = ''; this.strip.replaceChildren(); return; }
    const key = [road.person, road.book, at, playing, under].join('|');
    if (key === this.shown) return;
    this.shown = key;
    this.draw(road, at, under, playing);
  }
  private draw(road: Road, at: number, under: boolean, playing: boolean) {
    const { stops, person, book } = road, { hands } = this, here: Stop | undefined = stops[at], next = under ? stops[at + 1] : undefined, held = this.strip.contains(document.activeElement) ? document.activeElement?.getAttribute('data-key') : null;
    const act = (key: string, label: string, icon: string, off: boolean, press: () => void) => {
      const b = h('button', { class: 'icon', 'data-key': key, 'aria-label': label, title: label, disabled: off, onclick: (e: MouseEvent) => { if (e.detail) b.blur(); press(); } });
      b.innerHTML = icon;
      return b;
    };
    const told: (Node | false)[] = next ? [h('h3', {}, `On the way: ${next.title}`), h('p', {}, cameBy(next))]
      : here ? [
        h('h3', {}, `${at + 1}. ${here.title}`),
        h('p', {}, here.record.what),
        here.record.basis === 'inferred' && !!here.record.why && h('p', { class: 'quiet' }, `Inferred from the books: ${here.record.why}`),
        !!here.record.near && h('p', { class: 'quiet' }, 'The books don\u2019t say exactly where, so the ring is our guess.'),
        h('p', { class: 'quiet' }, chapters(here)),
      ] : [
        h('p', {}, `${stops.length} stops. Between them the thread is our guess, by the map\u2019s roads, rivers and coasts. It breaks where they use the One Power or the Ways, or the books lose sight of them.`),
      ];
    let leg = '';
    const row = (s: Stop, i: number) => {
      const head = s.journey.id !== leg && h('li', { class: 'quiet leg' }, s.journey.name);
      leg = s.journey.id;
      return [...(head ? [head] : []), h('li', {}, h('button', { 'aria-current': i === at ? 'step' : undefined, onclick: () => hands.step(i) }, `${i + 1}. ${s.title}`))];
    };
    const list = h('details', { open: this.listOpen, ontoggle: () => { this.listOpen = list.open; } }, h('summary', {}, 'All stops'), h('ol', {}, ...stops.flatMap(row)));
    this.strip.replaceChildren(
      h('header', {}, h('h2', {}, person, h('span', { class: 'quiet' }, titleOf(book))), h('button', { class: 'icon', 'aria-label': 'Put this journey away', onclick: () => hands.close() }, '\u2715')),
      h('div', { class: 'told', 'aria-live': 'polite' }, ...told.filter((t) => t !== false)),
      h('div', { class: 'keys' },
        act('back', 'Stop before', ICONS.back, at <= 0, () => hands.step(at - 1)),
        act('play', playing ? 'Pause' : at === stops.length - 1 ? 'Fly along it again' : at < 0 ? 'Fly along it' : 'Fly on', playing ? ICONS.pause : ICONS.play, false, () => (playing ? hands.pause() : hands.play())),
        act('on', 'Next stop', ICONS.on, at >= stops.length - 1, () => hands.step(at + 1)),
        h('button', { class: 'whole', 'data-key': 'whole', onclick: () => hands.overview() }, 'Whole road')),
      list,
    );
    if (held) this.strip.querySelector<HTMLElement>(`[data-key=${held}]`)?.focus();
  }
}
