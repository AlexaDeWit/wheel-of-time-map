import { describe, expect, it } from 'vitest';
import type { Line, Place, Region, World } from '../../contracts';
import { basisOf, cite, positionNote, readThrough } from './facts';
import { inRing, lapDelta, type Feature } from './feature';
import { editsToPrefix, find, indexOf, plain } from './find';
import { hasStreets } from './goto';
import { compareWith, names, newsOf } from './news';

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
  it('says when the books were not read directly', () => {
    const own = { book: 'TGH', ch: 1 }, via = { ...own, via: 'https://a.org' };
    expect(readThrough([own])).toBe('');
    expect(readThrough([via])).toContain('not in the books');
    expect(readThrough([own, via])).toContain('Some of this');
  });
  it('says how rough a position is', () => {
    expect(positionNote(place('A', { posErr: 1 }))).toContain('about a mile.');
    expect(positionNote(place('A', { posErr: 254 }))).toContain('250 miles');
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
  it('treats a first visit and a rolled-back map as up to date', () => {
    expect([compareWith(null, 4), compareWith(6, 4), compareWith(2, 4)]).toEqual([4, 4, 2]);
  });
  it('shortens long lists', () => expect(names(['A', 'B', 'C', 'D'].map((name) => ({ name, pos: [0, 0], reach: 1 })))).toBe('A, B and 2 more'));
});

describe('going there', () => {
  it('offers the streets only where there are some', () => {
    expect(['city', 'stedding', 'farm', 'peak', 'waygate', 'inn'].map((type) => hasStreets(f(place('A', { type }))))).toEqual([true, true, true, false, false, false]);
  });
});

describe('geometry', () => {
  it('goes the short way round', () => expect(lapDelta(10900, -10900, 21900)).toBe(100));
  it('finds a point in a ring that crosses the seam', () => {
    const ring = [[10900, -50], [-10900, -50], [-10900, 50], [10900, 50]] as [number, number][];
    expect([inRing(10940, 0, ring, 21900), inRing(-10940, 0, ring, 21900), inRing(10800, 0, ring, 21900), inRing(0, 0, ring, 21900)]).toEqual([true, true, false, false]);
  });
});
