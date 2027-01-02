import { describe, expect, it } from 'vitest';
import type { HistorySource, Line, Place, Region, Source, World } from '../../contracts';
import { basisOf, cite, positionNote, readThrough } from './facts';
import { inRing, lapDelta, type Feature } from './feature';
import { editsToPrefix, find, indexOf, plain } from './find';
import { hasStreets } from './goto';
import { compareWith, names, newsOf } from './news';
import { peoples, peoplesOf, sorted, titleOf, TOPICS } from './peoples';
import { openOnly } from './reading';
import { offer, ticked } from './shelf';

const place = (name: string, more: Partial<Place> = {}): Place => ({
  id: plain(name).replace(/ /g, '-'), name, aliases: [], type: 'town', region: null, pos: [0, 0], posErr: 5, elevFt: 0, area: 'a', importance: 3,
  status: 'inhabited', culture: 'generic', look: '', terrain: '', confidence: 'high', stated: true, src: [], fills: [], ...more,
});
const f = (data: Place): Feature => ({ kind: 'place', data });

describe('search', () => {
  const index = indexOf([
    place('Caemlyn', { importance: 2 }), place('Cairhien', { importance: 2 }), place("Emond's Field"), place('Tar Valon', { importance: 1 }),
    place('Tarwin\u2019s Gap', { type: 'pass' }), place('Shadar Logoth', { aliases: ['Aridhol'] }), place('Stedding Tsofu', { type: 'stedding' }), place('Tear', { importance: 2 }), place('Erinin Road'), place('River Erinin'),
  ].map(f));
  const top = (q: string) => find(index, q)[0]?.feature.data.name;
  it.each([['tar', 'Tar Valon'], ['emonds field', "Emond's Field"], ['field', "Emond's Field"], ['camelyn', 'Caemlyn'], ['carhien', 'Cairhien'],
    ['aridhol', 'Shadar Logoth'], ['shadarlogoth', 'Shadar Logoth'], ['tarwins', 'Tarwin\u2019s Gap'], ['the tear', 'Tear'], ['stedding', 'Stedding Tsofu'], ['erinin', 'River Erinin']])('%s finds %s', (q, name) => {
    expect(top(q)).toBe(name);
  });
  it('says which alias matched', () => expect(find(index, 'aridhol')[0].alias).toBe('Aridhol'));
  it('gives nothing for nonsense or an empty box', () => {
    expect(find(index, 'zzzzzz')).toEqual([]);
    expect(find(index, " '")).toEqual([]);
  });
  it('counts a swap as one edit', () => expect(editsToPrefix('camelyn', 'caemlyn')).toBe(1));
});

describe('cards', () => {
  it('never puts a guess under the books', () => {
    expect(basisOf(f(place('A')))).toBe('book');
    expect(basisOf(f(place('A', { stated: false, confidence: 'medium' })))).toBe('inferred');
    expect(basisOf(f(place('A', { stated: false, confidence: 'low' })))).toBe('guess');
    expect(basisOf(f(place('A', { stated: true, confidence: 'low' })))).toBeNull(); // named in a source, so not our guess either
    expect(basisOf({ kind: 'region', data: { confidence: 'low' } as Region })).toBe('guess');
    expect(basisOf({ kind: 'region', data: { confidence: 'high' } as Region })).toBeNull();
    expect(basisOf({ kind: 'line', data: { confidence: 'high', stated: false } as Line })).toBe('inferred');
  });
  it('joins sources by chapter, keeps every page, and puts those without a book last', () => {
    const c = cite([
      { book: null as unknown as string, note: 'secondary source gives no book or chapter', via: 'https://www.a.org/1' },
      { book: 'TGH', ch: 47, note: 'battle', via: 'https://a.org/x' }, { book: 'TGH', ch: 47, via: 'https://b.org/y' }, { book: 'EotW', via: 'recall' }, { book: 'unknown', via: 'https://www.a.org/1' },
      { book: 'TSR', ch: 'glossary', via: 'javascript:alert(1)' },
    ]);
    expect(c.map((x) => x.title)).toEqual(['The Great Hunt, chapter 47', 'The Eye of the World', 'The Shadow Rising, glossary', 'No book or chapter given']);
    expect(c[0]).toMatchObject({ notes: ['battle'], links: [{ label: 'a.org' }, { label: 'b.org' }] });
    expect(c[1].recalled).toBe(true);
    expect(c[2].links).toEqual([]);
    expect(c[3]).toMatchObject({ notes: [], links: [{ label: 'a.org' }] });
  });
  it('names no chapter of a novel that is still shut', () => {
    const src: (Source | HistorySource)[] = [{ book: 'TGH', ch: 47 }, { book: 'AMoL', ch: 5 }, { book: 'NS', ch: 2 }, { book: 'Companion' }, { work: 'A history of bridges', note: '' }];
    const left = (upTo: string | null) => openOnly(src, upTo).map((s) => ('book' in s ? s.book : s.work));
    expect(left(null)).toEqual(['Companion', 'A history of bridges']);
    expect(left('TSR')).toEqual(['TGH', 'Companion', 'A history of bridges']);
    expect(left('AMoL')).toHaveLength(5);
  });
  it('says when the books were not read directly', () => {
    const own = { book: 'TGH', ch: 1 }, via = { ...own, via: 'https://a.org' };
    expect(readThrough([own])).toBe('');
    expect(readThrough([via])).toContain('not from the books');
    expect(readThrough([own, via])).toContain('Some of this');
  });
  it('says how rough a position is', () => {
    expect(positionNote(place('A', { posErr: 1 }))).toContain('about a mile.');
    expect(positionNote(place('A', { posErr: 254 }))).toContain('250 miles');
  });
});

describe('ways of life', () => {
  const ids = (x: Feature) => peoplesOf(x).map((p) => p.id);
  it('finds the people of a place by culture, then by region', () => {
    expect(ids(f(place('Chachin', { type: 'city', culture: 'kandori', region: 'saldaea' })))).toEqual(['kandori']);
    expect(ids(f(place('A', { region: 'tear' })))).toEqual(['tairen']);
    expect(ids(f(place('Far Madding', { type: 'city' })))).toEqual(['far-madding']);
    expect(ids(f(place('Tremalking', { type: 'island', culture: 'seafolk' })))).toEqual(['amayar', 'seafolk']);
    expect(ids({ kind: 'region', data: { id: 'westlands' } as Region })).toEqual(['westlands']);
  });
  it('says nothing where nobody lives, or where others live', () => {
    for (const p of [{ type: 'pass', status: 'unknown' }, { type: 'ruin', status: 'ruined' }, { type: 'stedding', status: 'abandoned' }])
      expect(ids(f(place('A', { ...p, culture: 'andoran' })))).toEqual([]);
    expect(ids(f(place('Black Tower', { type: 'fortress', culture: 'andoran' })))).toEqual([]);
    expect(ids(f(place('A', { culture: 'shadow', region: 'tear' })))).toEqual([]);
  });
  it('shows every detail once, under its own basis', () => {
    for (const p of peoples) {
      const shown = (['book', 'inferred', 'history', 'guess'] as const).flatMap((b) => sorted(p, b).flatMap((g) => g.details));
      expect(shown.length, p.id).toBe(p.details.length);
      expect(new Set(shown)).toEqual(new Set(p.details));
    }
    expect(Object.keys(TOPICS)).toHaveLength(11);
  });
  it('has a heading that reads well', () => {
    expect(peoples.map(titleOf)).toEqual(expect.arrayContaining(['How the Aiel live', 'How Kandori live', 'How the Sea Folk live', 'Ways shared across the Westlands']));
  });
});

describe('what is new', () => {
  const spot = { area: 'a', radiusMiles: 3, level: 4 as const, maxZoom: 9 };
  const area = { ring: [], level: 0 as const, maxZoom: 4 };
  const world = { places: [place('Tear', { pos: [10900, 0] }), place('Falme', { pos: [-10900, 100], area: 'a' })], regions: [], lines: [], meta: {
    xMin: -10950, xMax: 10950, spots: [{ ...spot, placeId: 'tear', improved: [{ release: 3, note: 'Docks.' }] }],
    areas: [{ ...area, id: 'a', name: 'A', improved: [{ release: 1, note: 'First.' }] }, { ...area, id: 'b', name: 'B', ring: [[0, 0], [10, 10]], improved: [{ release: 1, note: 'First.' }] }],
  } } as unknown as World;
  it('goes newest first and joins areas that share a note', () => {
    const n = newsOf(world);
    expect(n.map((x) => [x.release, names(x.targets)])).toEqual([[3, 'Tear'], [1, 'A and B']]);
    expect(n[1].targets[0].pos).toEqual([10950, 50]); // the short way over the seam
  });
  it('takes the notes of a release, about places, areas or the whole map', () => {
    const meta = { ...world.meta, news: [{ release: 4, note: 'Sea.', at: [] }, { release: 4, note: 'Hills.', at: ['tear', 'b'] }] };
    expect(newsOf({ ...world, meta }).slice(0, 2).map((x) => [x.note, x.targets.map((t) => t.placeId ?? t.name)])).toEqual([['Sea.', []], ['Hills.', ['tear', 'B']]]);
  });
  it('treats a first visit and a rolled-back map as up to date', () => {
    expect([compareWith(null, 4), compareWith(6, 4), compareWith(2, 4)]).toEqual([4, 4, 2]);
  });
  it('shortens long lists', () => expect(names(['A', 'B', 'C', 'D'].map((name) => ({ name, pos: [0, 0], reach: 1 })))).toBe('A, B and 2 more'));
});

describe('going there', () => {
  it('offers the streets only where there are some', () => {
    expect(['city', 'stedding', 'farm', 'peak', 'waygate', 'inn'].map((type) => hasStreets(f(place('A', { type }))))).toEqual([true, true, true, false, false, false]);
    expect(hasStreets(f(place('Shayol Ghul', { type: 'peak' })))).toBe(true);
  });
});

describe('geometry', () => {
  it('goes the short way round', () => expect(lapDelta(10900, -10900, 21900)).toBe(100));
  it('finds a point in a ring that crosses the seam', () => {
    const ring = [[10900, -50], [-10900, -50], [-10900, 50], [10900, 50]] as [number, number][];
    expect([inRing(10940, 0, ring, 21900), inRing(-10940, 0, ring, 21900), inRing(10800, 0, ring, 21900), inRing(0, 0, ring, 21900)]).toEqual([true, true, false, false]);
  });
});

describe('the list of books', () => {
  it('ticks those before the one that is pressed, and unticks those after', () => {
    expect([ticked(0, 0), ticked(5, 0), ticked(5, 2), ticked(2, 6), ticked(5, 6)]).toEqual([1, 6, 6, 2, 5]);
  });
  it('only offers what is ticked and still shut, and calls one book by its name', () => {
    const title = (i: number) => `Book ${i + 1}`;
    expect(offer(3, 3, title)).toBeNull();
    expect(offer(1, 3, title)).toBeNull();
    expect(offer(3, 2, title)?.press).toBe('Open Book 3');
    expect(offer(15, 2, title)?.press).toBe('Open these 13 books');
  });
});
