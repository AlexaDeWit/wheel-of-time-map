// Search along the top, the card for whatever is picked, and "what's new since your last visit".
import type { Ctx, Layer, Region } from '../../contracts';
import { books } from './books';
import { drawCard, drawScene } from './card';
import { h } from './dom';
import { featuresOf, inRing, subtitle, type Feature } from './feature';
import { entryOf, find, indexOf, type Entry, type Match } from './find';
import { allInside, sorted } from './inside';
import { goTo, goToTarget } from './goto';
import { hours } from './hours';
import { compareWith, lastSeen, markSeen, names, newsOf, type News } from './news';
import { onOpenOther, onOpenScene, openFeature } from './open';
import { closeOthers, onOthersOpen, slots, topButton } from './slots';
import { goneOf, isNamed, mayTell } from '../../story/changes';
import { story } from '../../story/date';
import { isTold, type Scene } from '../../story/scenes';
import './ui.css';

let ctx: Ctx;
let index: Entry[] = [];
let features: Feature[] = [];
let allNews: News[] = [];
/** What is new about a place that the story has yet to name would give it away. */
const newsNow = () => allNews.filter((n) => n.targets.every((t) => !t.placeId || mayTell(t.placeId, story.limit)));
let shownCard: Feature | null = null, shownScene: Scene | null = null;
const goneNow = (f: Feature) => (f.kind === 'place' ? goneOf(f.data.id, story.now) : null);
/** What the card says has become of its place. */
let shownGone: ReturnType<typeof goneNow> = null;
const named = (f: Feature) => f.kind !== 'place' || isNamed(f.data.id, story.now);
let since = 0;
let results: Match[] = [];
let active = -1;
let stop = () => {};
let untilWhere = 0;
let firstVisit = false;
let over: Region[] = [];

const { root } = slots;
const input = h('input', {
  type: 'text', inputmode: 'search', enterkeyhint: 'go', placeholder: 'Search for a place', 'aria-label': 'Search for a place', autocomplete: 'off',
  autocorrect: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'map-results', 'aria-autocomplete': 'list',
});
const clear = h('button', { class: 'icon', 'aria-label': 'Close search', hidden: true, onclick: () => endSearch() }, '\u2715');
const newsButton = topButton('What\u2019s new', '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>', () => openNews(), 'news-button');
const list = h('ul', { id: 'map-results', role: 'listbox', 'aria-label': 'Places', hidden: true });
const where = h('p', { class: 'where' });
const note = h('div', { class: 'note', hidden: true, role: 'status' });
const card = h('section', { class: 'place-card', 'aria-label': 'About this place', hidden: true });
const panel = h('section', { class: 'news-panel', role: 'dialog', 'aria-label': 'What\u2019s new', hidden: true });

function closeCard() { ctx.bus.emit('select', { placeId: null }); }
function fill(what: HTMLElement[] | null) {
  card.hidden = !what;
  root.classList.toggle('has-card', !!what);
  card.replaceChildren(...what ?? []);
  card.scrollTop = 0;
}
function showCard(f: Feature | null) {
  shownCard = f;
  shownScene = null;
  shownGone = f && goneNow(f);
  fill(f && drawCard(ctx, f, closeCard));
}
function showScene(s: Scene) { showCard(null); shownScene = s; fill(drawScene(ctx, s, closeCard)); }

// ---------- Search
function visit(f: Feature) {
  endSearch();
  openFeature(ctx, f);
  void goTo(ctx, f);
}
/** Somewhere to go in: straight there, and in by the door. A cave is left to the visitor's own feet. */
function pick({ feature, way }: Match) {
  if (!way) { visit(feature); return; }
  endSearch();
  closeCard();
  void ctx.flight.goInside(way.id);
}
/** How many ways in are listed before somebody asks for all of them. */
const SOME = 5;
let unfolded = false;
/** The White Tower, in White Tower. */
const sameName = ({ feature, way }: Match) => way?.name.replace(/^The /, '') === feature.data.name.replace(/^The /, '');
function drawResults() {
  const asked = input.value.trim();
  const inside = sorted(allInside(ctx), ctx).map(({ way, place: data }) => entryOf({ kind: 'place', data }, way));
  const begin: Match[] = asked ? [] : features.filter((f) => f.kind === 'place' && f.data.importance === 1).slice(0, 12).map((feature) => ({ feature }));
  const open: Match[] = asked ? [] : inside.slice(0, unfolded ? undefined : SOME).map(({ feature, way }) => ({ feature, way })), rest = asked ? 0 : inside.length - open.length;
  const matches = asked ? find([...index, ...inside], asked).filter((m) => named(m.feature)) : [...open, ...begin];
  results = matches;
  active = asked && results.length ? 0 : -1;
  const line = (m: Match, i: number) => h('li', { id: `map-result-${i}`, role: 'option', 'aria-selected': String(i === active), onclick: () => pick(m) },
    h('span', m.way ? { class: 'door' } : {}, m.way?.name ?? m.feature.data.name),
    h('span', { class: 'quiet' }, m.way && !sameName(m) ? m.feature.data.name : [m.alias && `also ${m.alias}`, subtitle(m.feature, ctx.world)].filter(Boolean).join(' \u00b7 ')));
  const heading = (text: string) => h('li', { class: 'quiet', role: 'presentation' }, text);
  list.replaceChildren(
    ...(open.length ? [heading('Doors that are open to you')] : []), ...matches.slice(0, open.length).map(line),
    ...(rest ? [h('li', { role: 'presentation' }, h('button', { class: 'more', onclick: () => { unfolded = true; drawResults(); input.focus(); } }, `Show all ${inside.length} doors`))] : []),
    ...(asked ? [] : [heading('Good places to begin')]), ...matches.slice(open.length).map((m, i) => line(m, i + open.length)),
    ...(asked && !results.length ? [heading('Nothing by that name. Try fewer letters.')] : []),
  );
  list.scrollTop = 0;
  mark();
}
function mark() {
  [...list.querySelectorAll('[role=option]')].forEach((li, i) => {
    li.setAttribute('aria-selected', String(i === active));
    if (i === active) li.scrollIntoView({ block: 'nearest' });
  });
  if (active < 0) input.removeAttribute('aria-activedescendant'); else input.setAttribute('aria-activedescendant', `map-result-${active}`);
}
function startSearch() {
  closeOthers(endSearch);
  ctx.flight.enabled = false;
  root.classList.add('searching');
  list.hidden = clear.hidden = false;
  unfolded = false;
  input.setAttribute('aria-expanded', 'true');
  drawResults();
}
function endSearch() {
  if (list.hidden) return;
  list.hidden = clear.hidden = true;
  root.classList.remove('searching');
  input.setAttribute('aria-expanded', 'false');
  input.value = '';
  input.blur();
  ctx.flight.enabled = true;
}
input.addEventListener('focus', () => { if (list.hidden) startSearch(); });
input.addEventListener('input', () => { if (list.hidden) startSearch(); else drawResults(); });
input.addEventListener('keydown', (e) => {
  e.stopPropagation(); // typing never flies the map
  if (e.key === 'Escape') endSearch();
  else if (e.key === 'Enter') { if (results[active]) pick(results[active]); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (results.length) active = (active + (e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + results.length) % results.length;
    mark();
  }
});

// ---------- What's new
function newsItem(n: News) {
  const [first] = n.targets, one = n.targets.length === 1;
  const about = names(n.targets), text = [about ? h('strong', {}, about) : null, h('span', {}, n.note)]; // no name: the whole map
  return h('li', {}, one ? h('button', { onclick: () => {
    closeNews();
    const f = first.placeId ? features.find((x) => x.data.id === first.placeId && x.kind === 'place') : undefined;
    if (f) visit(f); else void goToTarget(ctx, first);
  } }, ...text) : h('div', {}, ...text));
}
function openNews() {
  closeOthers(closeNews);
  // On a first visit nothing is "since", so the latest work leads.
  const news = newsNow();
  const line = firstVisit ? (news[0]?.release ?? 0) - 1 : since;
  const fresh = news.filter((n) => n.release > line), older = news.filter((n) => n.release <= line);
  panel.replaceChildren(
    h('header', {}, h('h2', { tabindex: '-1' }, fresh.length && !firstVisit ? 'New since you were last here' : 'What\u2019s new'), h('button', { class: 'icon', 'aria-label': 'Close', onclick: () => closeNews() }, '\u2715')),
    h('div', { class: 'body' },
      fresh.length > 0 ? h('ul', {}, ...fresh.map(newsItem)) : h('p', {}, firstVisit ? 'This is the very first version of the map.' : 'Nothing has changed since you were last here.'),
      older.length > 0 && h('details', {}, h('summary', {}, 'Older news'), h('ul', {}, ...older.map(newsItem))),
      h('h3', {}, 'How to read the map'),
      h('p', {}, 'Where you see a filled dot, we are fairly sure of the spot. A ring means that the place is somewhere about there.'),
      h('p', {}, h('span', { class: 'door' }, 'A little open door'), ' beside a name means that you can go inside. By the name of a town, it means that some building there is open to you.'),
      h('p', {}, 'The card for a place keeps four kinds of things apart. Some the books tell us, and some we worked out from what they tell. Others we imagined with the help of real history, and the rest we guessed.'),
      h('p', {}, 'The books seldom say what day it is. A few feasts have dates, and so the timeline is right about those. The days between them we reckoned from journeys and seasons, so take them as rough.'),
      h('p', {}, `You are looking at release ${ctx.world.meta.release} of the map.`)),
  );
  panel.hidden = false;
  root.classList.add('reading');
  ctx.flight.enabled = false;
  seen();
  panel.querySelector('h2')!.focus();
}
function closeNews() {
  if (panel.hidden) return;
  panel.hidden = true;
  root.classList.remove('reading');
  ctx.flight.enabled = true;
}
/** The news stays marked as new until it has been opened or waved away. */
function seen() {
  markSeen(ctx.world.meta.release);
  note.hidden = true;
  newsButton.classList.remove('fresh');
}
function announce() {
  const kept = lastSeen(), { release } = ctx.world.meta;
  firstVisit = kept === null;
  since = compareWith(kept, release);
  if (kept === null || kept > release) markSeen(release);
  const n = newsNow().filter((x) => x.release > since).length;
  if (!n) return;
  newsButton.classList.add('fresh');
  note.replaceChildren(
    h('button', { onclick: () => openNews() }, n === 1 ? 'One thing is new since you were last here' : `${n} things are new since you were last here`),
    h('button', { class: 'icon', 'aria-label': 'Dismiss', onclick: () => seen() }, '\u2715'));
  note.hidden = false;
}

/** A press on the map puts away whatever is open. It runs before the flight layer sees the press. */
const onPress = (e: PointerEvent) => {
  if (e.target !== ctx.renderer.domElement) return;
  endSearch();
  closeNews();
  books.close();
  hours.close();
};
const onEscape = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return;
  if (!list.hidden) endSearch(); else if (!panel.hidden) closeNews(); else if (books.shown) books.close(); else if (!hours.box.hidden) hours.close(); else if (!card.hidden) closeCard();
};

const ui: Layer = {
  name: 'ui',
  init(c) {
    ctx = c;
    features = featuresOf(c.world);
    index = indexOf(features);
    allNews = newsOf(c.world);
    over = c.world.regions.filter((r) => r.rings.length && r.type !== 'continent')
      .sort((a, b) => size(a.rings) - size(b.rings)); // the smallest one that holds the camera names the spot best
    root.replaceChildren(h('div', { class: 'top' }, h('div', { class: 'bar' }, h('div', { class: 'search' }, input, clear), slots.bar, newsButton), list, slots.strip, where, note), slots.foot, hours.box, card, panel, books.sheet);
    slots.bar.prepend(books.button);
    ctx.ui.append(root);
    const offs = [ctx.bus.on('select', ({ placeId }) => showCard(features.find((f) => f.kind === 'place' && f.data.id === placeId) ?? null))];
    offs.push(onOthersOpen(endSearch), onOthersOpen(closeNews), onOthersOpen(hours.close), onOthersOpen(books.close), books.start((on) => { ctx.flight.enabled = on; }));
    offs.push(story.on(() => { if ((shownCard && !named(shownCard)) || (shownScene && !isTold(shownScene, story.now))) closeCard(); else if (shownCard && shownGone !== goneNow(shownCard)) showCard(shownCard); }));
    onOpenOther(showCard);
    onOpenScene(showScene);
    addEventListener('keydown', onEscape);
    addEventListener('pointerdown', onPress, true);
    stop = () => { for (const o of offs) o(); onOpenOther(null); onOpenScene(null); removeEventListener('keydown', onEscape); removeEventListener('pointerdown', onPress, true); };
    announce();
  },
  update({ dt }) {
    if ((untilWhere -= dt) > 0) return;
    untilWhere = 0.5;
    hours.update();
    const [x, y] = ctx.flight.pos, lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    const here = over.find((r) => r.rings.some((ring) => inRing(x, y, ring, lap)));
    const text = here && ctx.flight.altitudeMiles < 600 ? `Over ${here.name.replace(/^The /, 'the ')}` : '';
    if (where.textContent !== text) where.textContent = text;
  },
  restyle() {},
  dispose() { endSearch(); closeNews(); books.close(); stop(); root.remove(); },
};
/** Size of the box round a region, to tell a wood from the nation it stands in. */
function size(rings: Region['rings']) {
  const all = rings.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
}
export default ui;
