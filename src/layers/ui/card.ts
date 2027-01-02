// The card for one place, region or river. Each kind of detail has its own heading and its own edge.
import type { Basis, Ctx, Fill, HistorySource, Source } from '../../contracts';
import { h } from './dom';
import { basisOf, cite, evidence, HEADINGS, positionNote, readThrough, webLink } from './facts';
import { capital, subtitle, type Feature } from './feature';
import { goTo, hasStreets, visitOf } from './goto';
import { CAMPS } from '../settlements/camps';
import { newsOf } from './news';
import { stepInside } from './inside';
import { goneOf, mayTell } from '../../story/changes';
import { story } from '../../story/date';
import { statusOf } from '../../story/towns';
import { heldOf } from '../../story/held';
import { mayRead, NOVELS, openOnly, readUpTo } from './reading';
import type { People } from './peoples';
import { openScene } from './open';
import { headingOf, onMap, scenesAt, type Scene } from '../../story/scenes';

const block = (basis: Basis | 'unsorted', heading: string, ...body: (Node | string | null | false)[]) =>
  h('section', { class: `basis ${basis}` }, h('h3', {}, heading), ...body);

const link = (url: string, label: string) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, label);

const isShut = (book: string) => NOVELS.includes(book) && !mayRead(book, readUpTo());
/** The first novel that tells of a place, if it is still shut: why we put the place there can give its story away. */
const startsShut = (src: Source[]) => { const first = NOVELS.find((b) => src.some((s) => s.book === b)); return !!first && isShut(first); };
const LATER = 'from books you haven\u2019t opened yet. You can see which once you have.';
function sources(src: Source[]) {
  const open = openOnly(src), list = cite(open), more = open.length < src.length;
  if (!list.length) return more ? h('p', { class: 'quiet' }, `We have this ${LATER}`) : null;
  return h('details', { class: 'sources' }, h('summary', {}, list.length === 1 ? '1 source' : `${list.length} sources`),
    h('ul', {}, ...list.map((c) => h('li', {}, c.title, c.notes.length > 0 && h('span', { class: 'quiet' }, `: ${c.notes.join('; ')}`),
      c.links.length > 0 && h('span', { class: 'via' }, 'via ', ...c.links.flatMap((l, i) => [i ? ', ' : '', link(l.url, l.label)])),
      c.recalled && h('span', { class: 'via' }, 'from memory, not checked'))), more && h('li', { class: 'quiet' }, `The rest is ${LATER}`)));
}

const fillList = (fills: Fill[]) => h('ul', {}, ...fills.map((f) => h('li', {}, f.what, ' ', h('span', { class: 'quiet' }, f.why),
  f.basis === 'inferred' ? sources(f.src) : null, ...(f.basis === 'inferred' ? [] : f.src).map((s) => {
    const name = `${s.author ? `${s.author}, ` : ''}${s.work}`, url = webLink(s.url);
    return h('span', { class: 'via' }, 'after ', url ? link(url, name) : name, s.note ? `: ${s.note}` : '');
  }))));

/** Book and chapter in a few words, or the real work that a detail is modelled on. */
const origin = (src: (Source | HistorySource)[]) => [...cite(openOnly(src).filter((s): s is Source => 'book' in s)).map((c) => c.title),
  ...src.filter((s): s is HistorySource => 'work' in s).map((s) => `after ${s.author ? `${s.author}, ` : ''}${s.work}`)].join('; ');

/** Empty and out of the way until the records are in. Without them the card is still whole. */
function waysOfLife(f: Feature): HTMLElement {
  const box = h('div', { class: 'ways', hidden: true });
  void import('./peoples').then(({ peoplesOf, sorted, titleOf }) => {
    const draw = (p: People) => h('details', { open: f.kind === 'region' }, h('summary', {}, titleOf(p)),
      h('p', { class: 'quiet' }, 'This is how things were around the time the story begins. Not all of it holds for every town.'),
      ...(['book', 'inferred', 'history', 'guess'] as Basis[]).map((b) => {
        const groups = sorted(p, b);
        return groups.length > 0 && block(b, HEADINGS[b], h('dl', {}, ...groups.flatMap((g) => [h('dt', {}, g.topic),
          ...g.details.map((d) => h('dd', {}, d.what, d.why ? h('span', { class: 'quiet' }, ` ${d.why}`) : null, origin(d.src) && h('span', { class: 'via' }, origin(d.src))))])));
      }));
    box.append(...peoplesOf(f).map(draw));
    box.hidden = !box.childElementCount;
  }).catch((e) => console.warn('Ways of life did not load', e));
  return box;
}

export function drawCard(ctx: Ctx, f: Feature, close: () => void): HTMLElement[] {
  const place = f.kind === 'place' ? f.data : null, basis = basisOf(f);
  const src = f.data.src ?? [], look = (place && heldOf(place.id, story.limit)) ?? f.data.look ?? '', second = readThrough(src);
  const fills = (f.kind === 'line' ? null : f.data.fills) ?? [], history = fills.filter((x) => x.basis === 'history'), guesses = fills.filter((x) => x.basis === 'guess');
  const shut = place && startsShut(src), why = (f: Fill): Fill => (shut && f.what === 'Its exact spot' ? { ...f, why: 'Our reasons would give away some of the story. They will be here once you have read further.' } : f);
  const inferred = fills.filter((x) => x.basis === 'inferred' && x.src.length > 0); // what we know of its position stands at the end
  const now = place && statusOf(place, story.now), state = now && !['inhabited', 'unknown'].includes(now) ? now : '';
  const news = place && mayTell(place.id, story.limit) ? newsOf(ctx.world).filter((n) => n.targets.some((t) => t.placeId === place.id)) : [];
  const gone = place && goneOf(place.id, story.now), scenes = place ? scenesAt(place.id, story.now) : [];
  return [
    h('header', {},
      h('div', {}, h('h2', { tabindex: '-1' }, f.data.name), h('p', { class: 'quiet' }, [subtitle(f, ctx.world), state].filter(Boolean).join(', '))),
      h('button', { class: 'icon', 'aria-label': 'Close', onclick: close }, '\u2715')),
    h('div', { class: 'body' },
      h('div', { class: 'actions' },
        h('button', { class: 'main', onclick: () => { void goTo(ctx, f); } }, 'Fly there'),
        // The card goes, so that it doesn't hide the street.
        place && !gone && hasStreets(f) && h('button', { class: 'main', onclick: () => { close(); void ctx.flight.land(place.pos); } },
          place.type === 'stedding' ? 'Stand among the trees' : place.type === 'farm' ? 'Stand in the farmyard' : place.id in CAMPS ? 'Stand by the fires' : visitOf(place.id) ?? 'Stand in the streets')),
      place && !gone && stepInside(ctx, place, close),
      place && place.aliases.length > 0 && h('p', { class: 'quiet' }, `Also called ${place.aliases.join(', ')}.`),
      gone && block(gone.basis, HEADINGS[gone.basis], h('p', {}, gone.what!), !!gone.why && h('p', { class: 'quiet' }, gone.why), sources(gone.src)),
      block(basis ?? 'unsorted', `${gone ? 'Before that. ' : ''}${basis ? HEADINGS[basis] : 'What we know'}`,
        look ? h('p', {}, look) : h('p', { class: 'quiet' }, 'We haven\u2019t found a description of it yet.'),
        place && place.terrain ? h('p', {}, /[.!?]$/.test(place.terrain) ? capital(place.terrain) : `${capital(place.terrain)}.`) : null,
        h('p', { class: 'quiet' }, evidence(f.data.confidence, basis)),
        second && h('p', { class: 'quiet' }, second),
        sources(src)),
      inferred.length > 0 && block('inferred', HEADINGS.inferred,
        h('p', { class: 'quiet' }, 'No book says this in so many words. We pieced it together from what they do say.'), fillList(inferred.map(why))),
      history.length > 0 && block('history', HEADINGS.history,
        h('p', { class: 'quiet' }, 'The books are silent here, so we made something up that fits, and took real places for a model.'), fillList(history)),
      guesses.length > 0 && block('guess', guesses.length > 1 ? 'Our own guesses' : HEADINGS.guess,
        h('p', { class: 'quiet' }, 'The books are silent here, and this is only what seems likely to us.'), fillList(guesses.map(why))),
      scenes.length > 0 && h('div', {}, h('h3', {}, 'Scenes from the story'), h('ul', {}, ...scenes.map((s) => h('li', {}, h('button', { class: 'scene', onclick: () => openScene(ctx, s) }, s.name))))),
      waysOfLife(f),
      place && h('p', { class: 'quiet' }, positionNote(place)),
      news.length > 0 && h('div', {}, h('h3', {}, 'What we have done here'), h('ul', {}, ...news.map((n) => h('li', {}, n.note))))),
  ];
}

/** The card of a scene that has a mark on the map. */
export function drawScene(ctx: Ctx, s: Scene, close: () => void): HTMLElement[] {
  const place = ctx.world.places.find((p) => p.id === s.place)!;
  return [
    h('header', {}, h('div', {}, h('h2', { tabindex: '-1' }, s.name), h('p', { class: 'quiet' }, place.name)),
      h('button', { class: 'icon', 'aria-label': 'Close', onclick: close }, '\u2715')),
    h('div', { class: 'body' },
      h('div', { class: 'actions' }, h('button', { class: 'main', onclick: () => { close(); void ctx.flight.land(onMap(place.pos, s.stand), headingOf(s)); } }, s.visit)),
      block('book', HEADINGS.book, h('p', {}, s.what), sources(s.src)),
      block('guess', HEADINGS.guess, h('p', {}, s.ours))),
  ];
}
