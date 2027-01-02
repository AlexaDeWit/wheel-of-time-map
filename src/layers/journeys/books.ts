// The travellers' journeys as the research records them, put together into one person's road through one book.
import type { Basis, Source, World, XY } from '../../contracts';
import { plain } from '../ui/find';
import { lapDelta, sureOfPosition } from '../ui/feature';
import { dateOf, type When } from '../../story/when';
import { mayRead, NOVELS, titleOf } from '../ui/reading';
import type { Ways } from './ways';

/** As in research/journeys: see docs/FORMAT.md. */
export type By = 'foot' | 'horse' | 'cart' | 'riverboat' | 'ship' | 'ways' | 'gateway' | 'portal-stone' | 'power' | 'dream';
export interface StopRecord {
  at?: string; near?: string[]; by?: By; days?: [number, number]; after?: string; what: string;
  basis: Extract<Basis, 'book' | 'inferred'>; why?: string; reckoned?: string; who?: string[]; spoils?: string; src: Source[];
}
export interface Journey { id: string; name: string; book: string; order: number; from?: string; who: string[]; stops: StopRecord[] }
export interface Book { book: string; title: string; spoils: string; journeys: Journey[] }

/** One stop on a road. */
export interface Stop {
  title: string; pos: XY;
  /** The books say where it is, and the map knows the place well. */
  sure: boolean;
  record: StopRecord; journey: Journey;
  /** From coming here to leaving, on the map's date. Null in a book without dates. */
  when: [from: When, to: When] | null;
  /** The way here from the stop before. None at the start, where the books lose sight of them, and where they
   *  crossed no ground. */
  way: XY[] | null;
}
export interface Road { person: string; book: string; stops: Stop[] }

const files = import.meta.glob<Book>('../../../research/journeys/*.json', { import: 'default' });
const slug = (title: string) => plain(title).replace(/^the /, '').replace(/ /g, '-');
const nameOf = (path: string) => path.split('/').at(-1)!.replace(/\.json$/, '').replace(/^the-/, '');
/** The novels whose journeys are traced, in reading order. */
export const traced = NOVELS.filter((b) => Object.keys(files).some((f) => nameOf(f) === slug(titleOf(b))));
export const strays = Object.keys(files).filter((f) => !NOVELS.some((b) => nameOf(f) === slug(titleOf(b))));
/** Fetched only once someone may see it. */
export async function loadBook(book: string): Promise<Book> {
  const path = Object.keys(files).find((f) => nameOf(f) === slug(titleOf(book)));
  if (!path) throw new Error(`No journeys for ${book}`);
  return files[path]();
}

// ---------- People
/** Peoples and companies, whom nobody would pick. */
const GROUPS = /^(Maidens|Red Shields|Shaido|Aes Sedai|Younglings|Asha.man|Darkfriends|Trollocs|Aiel|Whitecloaks|Children|Two Rivers|Brotherless|Seanchan|Tairen|Illian|Tear|Cairhien|Winged Guards|Windfinders)\b/;
/** Someone who travels under another name in a book that also gives the one readers know. */
const SAME: Record<string, string> = { Zarine: 'Faile' };
const NAME = /^(?:\p{Lu}[\p{L}\u2019']*)(?: (?:din )?\p{Lu}[\p{L}\u2019']*)*/u;
/** The people named in a `who` list. "Nynaeve, from Baerlon" is Nynaeve, and "his drivers" is nobody. */
export function peopleIn(who: string[]): string[] {
  const all = who.flatMap((w) => w.split(/, | and /)).map((part) => NAME.exec(part.trim())?.[0] ?? '')
    .filter((n) => n && !GROUPS.test(n) && !/[\u2019']s$/.test(n)).map((n) => SAME[n] ?? n);
  return [...new Set(all)];
}
const inBook = (b: Book) => b.journeys.flatMap((j) => [...j.who, ...j.stops.flatMap((s) => s.who ?? [])]);
/** "Juilin Sandar" and "Juilin" are one man, and so are "Eben Hopwil" and "Hopwil": the short name wins where a book uses both. */
function shorter(b: Book) {
  const names = new Set(peopleIn(inBook(b)));
  const last = (n: string) => n.split(' ').at(-1)!, lasts = [...names].filter((n) => n.includes(' ')).map(last);
  return (n: string) => { const first = n.split(' ')[0], l = last(n); return names.has(first) ? first : names.has(l) && lasts.filter((x) => x === l).length === 1 ? l : n; };
}
/** The stops of a journey that one person made. Some join a journey for a single stop and are named only there. */
function theirs(j: Journey, short: (n: string) => string, person: string): StopRecord[] {
  const has = (who: string[]) => peopleIn(who).map(short).includes(person), all = has(j.who);
  return j.stops.filter((s) => (s.who ? has(s.who) : all));
}
/** Whom most readers look for first. */
const CHIEF = ['Rand', 'Mat', 'Perrin', 'Egwene', 'Nynaeve', 'Elayne'];
const rank = (n: string) => (CHIEF.includes(n) ? CHIEF.indexOf(n) : CHIEF.length);
/** Everyone whose journeys a book follows: the chief six, then the most travelled, then as the book's record names them. */
export function travellers(b: Book): { name: string; stops: number; journeys: string[] }[] {
  const short = shorter(b), all = new Map<string, { name: string; stops: number; journeys: string[] }>();
  for (const j of b.journeys) for (const name of new Set(peopleIn([...j.who, ...j.stops.flatMap((s) => s.who ?? [])]).map(short))) {
    const { length } = theirs(j, short, name);
    if (!length) continue;
    const t = all.get(name) ?? { name, stops: 0, journeys: [] };
    t.stops += length;
    t.journeys.push(j.name);
    all.set(name, t);
  }
  return [...all.values()].filter((t) => t.stops > 1).sort((a, z) => rank(a.name) - rank(z.name) || z.stops - a.stops);
}

// ---------- Roads
/** The chapters that tell of each stop of a road, as dates, turned into the time from coming to leaving. Chapters also look back
 *  or ahead, so the stops that fit into the longest run forward set the date, and the others keep that of the stop before. */
export function datesOf(records: Pick<StopRecord, 'src'>[]): ([from: When, to: When] | null)[] {
  const told = records.map((r) => r.src.flatMap((s) => dateOf(s.book, s.ch) ?? []).sort((a, b) => a - b));
  const run = told.map(() => 0), prev = told.map(() => -1);
  let end = -1;
  told.forEach((t, i) => {
    if (!t.length) return;
    run[i] = 1;
    for (let k = 0; k < i; k++) if (run[k] && told[k][0] <= t[0] && run[k] + 1 > run[i]) { run[i] = run[k] + 1; prev[i] = k; }
    if (end < 0 || run[i] > run[end]) end = i;
  });
  if (end < 0) return told.map(() => null);
  const sets = new Set<number>();
  for (let i = end; i >= 0; i = prev[i]) sets.add(i);
  let now = told[Math.min(...sets)][0];
  const from = told.map((t, i) => (sets.has(i) ? (now = t[0]) : now));
  return from.map((f, i) => [f, told[i].filter((w) => w >= f && w <= (from[i + 1] ?? f)).at(-1) ?? f]);
}

/** By these one comes to a place without crossing the ground between. */
const LEAPS = new Set<By | undefined>(['gateway', 'ways', 'portal-stone', 'power', 'dream']);
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);

/** Everything the book tells of one person's travels that this reader may know, as one chain of stops. */
export function roadOf(b: Book, person: string, upTo: string | null, world: World, ways: Ways): Road {
  const road: Road = { person, book: b.book, stops: [] };
  if (!mayRead(b.spoils, upTo)) return road;
  const lap = world.meta.xMax - world.meta.xMin, short = shorter(b);
  const places = new Map(world.places.map((p) => [p.id, p])), lines = new Map(world.lines.map((l) => [l.id, l])), regions = new Map(world.regions.map((r) => [r.id, r]));
  const spot = (id: string): { name: string; pos: XY; sure: boolean } | null => {
    const p = places.get(id), l = lines.get(id);
    if (p) return { name: p.name, pos: p.pos, sure: sureOfPosition(p) };
    if (!l) { const r = regions.get(id); return r ? { name: r.name, pos: r.labelAt, sure: false } : null; } // somewhere in it
    const m = l.points[l.points.length >> 1];
    return { name: l.name, pos: [m[0], m[1]], sure: false };
  };
  const far = (a: XY, c: XY) => Math.hypot(lapDelta(a[0], c[0], lap), a[1] - c[1]);

  for (const journey of [...b.journeys].sort((a, z) => a.order - z.order)) {
    const records = theirs(journey, short, person).filter((s) => !s.spoils || mayRead(s.spoils, upTo));
    const all = peopleIn(journey.who).map(short).includes(person); // else they only joined, and between such stops nobody knows
    records.forEach((record, i) => {
      const ids = record.near ?? [record.at!], spots = ids.map(spot).filter((s) => s !== null), before = road.stops.at(-1);
      if (spots.length !== ids.length) return; // not on this map
      const names = spots.map((s) => s.name);
      let { pos } = spots[0], title = names[0];
      if (record.near && names.length === 1) title = places.has(ids[0]) ? `Near ${names[0]}` : lines.has(ids[0]) ? `On the ${names[0].replace(/^The /, '')}` : `In or near ${names[0]}`;
      if (names.length > 1) {
        // Several stops in a row between the same two places are spread out over the way from one to the other.
        title = `Between ${list(names)}`;
        const same = (k: number) => records[k]?.near?.length === ids.length && ids.every((id) => records[k].near!.includes(id));
        let first = i, last = i;
        while (same(first - 1)) first--;
        while (same(last + 1)) last++;
        const start = first > 0 && first === i && before ? before.pos : first > 0 ? road.stops[road.stops.length - 1 - (i - first)]?.pos : undefined;
        const from = spots[0].pos, to = spots.at(-1)!.pos, back = start && far(start, to) < far(start, from);
        pos = along(ways.way(record.by, back ? to : from, back ? from : to), (i - first + 1) / (last - first + 2));
      }
      const on = before?.journey === journey && (all || journey.stops[journey.stops.indexOf(record) - 1] === before.record), moved = !!before && far(before.pos, pos) > 0.05;
      road.stops.push({ title, pos, sure: !record.near && spots[0].sure, record, journey, way: on && moved && !LEAPS.has(record.by) ? ways.way(record.by, before.pos, pos) : null, when: null });
    });
  }
  const dates = datesOf(road.stops.map((s) => s.record));
  road.stops.forEach((s, i) => { s.when = dates[i]; });
  return road;
}

/** The point a share of the way along. */
export function along(way: readonly XY[], share: number): XY {
  let total = 0;
  for (let i = 1; i < way.length; i++) total += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
  let left = total * share;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= d) { const t = d ? left / d : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    left -= d;
  }
  return way.at(-1)!;
}
