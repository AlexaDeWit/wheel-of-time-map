// What one can go into, as the card of a place and the search list it. The list itself is core/doors.ts.
import { FEET_PER_MILE, type Ctx, type Place } from '../../contracts';
import { onDoors, waysIn, waysInAt, type WayIn } from '../../core/doors';
import { isNamed } from '../../story/changes';
import { story } from '../../story/date';
import { isTown, radiusFt } from '../settlements/size';
import { h } from './dom';
import { lapDelta } from './feature';
import { visitOf } from './goto';

/** All of them that the story has come to, with their places. */
export const allInside = ({ world: { places } }: Ctx): { way: WayIn; place: Place }[] => waysIn().flatMap((way) => {
  const place = places.find((p) => p.id === way.place);
  return place && isNamed(place.id, story.now) ? [{ way, place }] : [];
});
/** With the best known first as seen from high up, one door of each place before the second of any, and the nearest first to somebody who has come down. */
export function sorted<T extends { place: Place }>(list: readonly T[], { flight, world: { meta } }: Pick<Ctx, 'flight' | 'world'>): T[] {
  const [x, y] = flight.pos, lap = meta.xMax - meta.xMin, far = (p: Place) => Math.hypot(lapDelta(x, p.pos[0], lap), p.pos[1] - y), high = flight.altitudeMiles > 60;
  const by = [...list].sort((a, b) => (high ? a.place.importance - b.place.importance : 0) || far(a.place) - far(b.place));
  if (!high) return by;
  const seen = new Map<Place, number>(), turn = new Map(by.map((it) => { const n = seen.get(it.place) ?? 0; seen.set(it.place, n + 1); return [it, n]; }));
  return by.sort((a, b) => turn.get(a)! - turn.get(b)!);
}
export function insideAt({ world: { places, meta } }: Pick<Ctx, 'world'>, place: Place): WayIn[] {
  const lap = meta.xMax - meta.xMin;
  return waysInAt(place, places, isTown(place) ? radiusFt(place) / FEET_PER_MILE : 0, (a, b) => Math.hypot(lapDelta(a[0], b[0], lap), b[1] - a[1]))
    .filter((w) => w.place === place.id || isNamed(w.place, story.now));
}

/** Few enough names to read at a glance, and how many more there are. */
const FEW = 4;
export function roomsOf({ rooms: all }: Pick<WayIn, 'rooms'>): string {
  const rooms = all.map((name, i) => (i ? name.replace(/^(The|A|An) /, (the) => the.toLowerCase()) : name));
  if (!rooms.length) return '';
  const more = rooms.length - FEW;
  return more > 1 ? `${rooms.slice(0, FEW).join(', ')} and ${more} more rooms` : rooms.join(', ');
}

/** The part of a card that says what one can go into. It fills itself, as the list may come in later than the card. */
export function stepInside(ctx: Ctx, place: Place, close: () => void): HTMLElement {
  const box = h('div', { class: 'inside' });
  const fill = () => {
    const ways = insideAt(ctx, place);
    box.hidden = !ways.length;
    box.replaceChildren(h('h3', {}, 'Step inside'), h('ul', {}, ...ways.map((w) => h('li', {},
      h('span', { class: 'door' }, w.name), h('span', { class: 'quiet' }, roomsOf(w)),
      // The card's own button goes to the mouth of a cave already.
      (w.fronts.length > 0 || !visitOf(place.id)) && h('button', { class: 'main', 'aria-label': `Go inside: ${w.name}`, onclick: () => { close(); void ctx.flight.goInside(w.id); } }, 'Go inside')))));
  };
  fill();
  const off = onDoors(() => { if (box.isConnected) fill(); else off(); });
  return box;
}
