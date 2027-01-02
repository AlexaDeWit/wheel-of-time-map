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
  foot: 'on foot', horse: 'on horseback', cart: 'by cart', riverboat: 'by riverboat', ship: 'by ship', ways: 'through the Ways', gateway: 'through a gateway', dream: 'through the World of Dreams',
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
    const { activeElement } = document, held = [...this.sheet.querySelectorAll('select')].findIndex((s) => s === activeElement);
    const people = book ? travellers(book) : [];
    const person = (t: (typeof people)[number]) => h('li', {}, h('button', { onclick: () => this.choose(book!, t.name) }, h('strong', {}, t.name), h('span', { class: 'quiet' }, t.journeys.join(' \u00b7 '))));
    this.sheet.replaceChildren(
      h('header', {}, h('h2', { tabindex: '-1' }, 'Journeys'), h('button', { class: 'icon', 'aria-label': 'Close', onclick: this.closeSheet }, '\u2715')),
      h('div', { class: 'body' },
        h('p', {}, 'Choose somebody from one of the books and go where they went, while the world changes around them. A journey gives the story away, so you will find only the books you have finished here, or have opened in the story\u2019s time.'),
        pick('I have finished', [['', upTo ? 'No book yet' : 'Choose a book'], ...NOVELS.map((b): [string, string] => [b, titleOf(b)])], upTo ?? '', (v) => {
          setReadUpTo(v || null);
          this.book = null;
          this.hands.close(); // it may tell more than they want to know now
          void this.drawSheet();
        }),
        open.length > 0 && pick('Journeys in', open.map((b): [string, string] => [b, titleOf(b)]), this.book!, (v) => { this.book = v; void this.drawSheet(); }),
        failed && h('p', { role: 'alert' }, 'These journeys didn\u2019t arrive. Check your connection, then choose the book again.'),
        people.length > 0 && h('ul', { class: 'people' }, ...people.slice(0, FEW).map(person)),
        people.length > FEW && h('details', {}, h('summary', {}, `${people.length - FEW} more`), h('ul', { class: 'people' }, ...people.slice(FEW).map(person))),
        upTo && NOVELS.some((b) => mayRead(b, upTo) && !traced.includes(b)) && h('p', { class: 'quiet' }, 'There are books whose journeys we haven\u2019t traced yet.')),
    );
    if (held >= 0) this.sheet.querySelectorAll('select')[held]?.focus();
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
    if (!road) { this.shown = ''; this.parts = null; this.strip.replaceChildren(); return; }
    const key = [road.person, road.book, at, playing, under].join('|');
    if (key === this.shown) return;
    this.shown = key;
    this.draw(road, at, under, playing);
  }
  /** What stays while a journey shows, so that focus, scrolling and screen readers keep their place. */
  private parts: { road: Road; told: HTMLElement; keys: Record<'back' | 'play' | 'on', HTMLButtonElement>; rows: HTMLElement[] } | null = null;
  private lay(road: Road, at: () => number): NonNullable<Panel['parts']> {
    const { hands } = this, { stops } = road;
    const act = (press: () => void) => { const b = h('button', { class: 'icon', onclick: (e: MouseEvent) => { if (e.detail) b.blur(); if (b.getAttribute('aria-disabled') !== 'true') press(); } }); return b; };
    const keys = { back: act(() => hands.step(at() - 1)), play: act(() => (this.playing ? hands.pause() : hands.play())), on: act(() => hands.step(at() + 1)) };
    keys.play.dataset.key = 'play';
    const told = h('div', { class: 'told', 'aria-live': 'polite' }), rows = stops.map((s, i) => h('button', { onclick: () => hands.step(i) }, `${i + 1}. ${s.title}`));
    this.strip.replaceChildren(
      h('header', {}, h('h2', {}, road.person, h('span', { class: 'quiet' }, titleOf(road.book))), h('button', { class: 'icon', 'aria-label': 'Put this journey away', onclick: () => hands.close() }, '\u2715')),
      told,
      h('div', { class: 'keys' }, keys.back, keys.play, keys.on, h('button', { class: 'whole', onclick: () => hands.overview() }, 'See the whole road')),
      h('details', {}, h('summary', {}, 'Every stop on the way'), h('ol', {}, ...stops.flatMap((s, i) => [
        ...(s.journey !== stops[i - 1]?.journey ? [h('li', { class: 'quiet leg' }, s.journey.name)] : []), h('li', {}, rows[i])]))),
    );
    return { road, told, keys, rows };
  }
  private at = -1;
  private playing = false;
  private draw(road: Road, at: number, under: boolean, playing: boolean) {
    const fresh = this.parts?.road !== road, { told, keys, rows } = fresh ? (this.parts = this.lay(road, () => this.at)) : this.parts!;
    Object.assign(this, { at, playing });
    const { stops } = road, here: Stop | undefined = stops[at], next = under ? stops[at + 1] : undefined;
    const words: (Node | false)[] = next ? [h('h3', {}, `On the way: ${next.title}`), h('p', {}, cameBy(next))]
      : here ? [
        h('h3', {}, `${at + 1}. ${here.title}`),
        h('p', {}, here.record.what),
        here.record.basis === 'inferred' && !!here.record.why && h('p', { class: 'quiet' }, `The book doesn\u2019t say this outright. ${here.record.why}`),
        !!here.record.near && h('p', { class: 'quiet' }, 'The book doesn\u2019t say exactly where this was, so we drew a ring around our best guess.'),
        h('p', { class: 'quiet' }, chapters(here)),
      ] : [
        h('p', {}, `There are ${stops.length} stops on this road. From one to the next the thread keeps to roads, rivers and coasts, and that part is our guess. Where it breaks off they went by the One Power, the Ways or something like it, or else the book lost sight of them.`),
      ];
    told.replaceChildren(...words.filter((t) => t !== false));
    const set = (b: HTMLButtonElement, label: string, icon: string, off = false) => { b.innerHTML = icon; b.setAttribute('aria-label', label); b.title = label; b.setAttribute('aria-disabled', String(off)); };
    set(keys.back, 'The stop before this', ICONS.back, at <= 0);
    set(keys.play, playing ? 'Pause' : at === stops.length - 1 ? 'Fly along it again' : at < 0 ? 'Fly along it' : 'Fly on', playing ? ICONS.pause : ICONS.play);
    set(keys.on, 'The next stop', ICONS.on, at >= stops.length - 1);
    rows.forEach((r, i) => { if (i === at) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current'); });
    if (fresh) { this.strip.scrollTop = 0; keys.play.focus({ preventScroll: true }); }
  }
}
