import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain JavaScript tool
import { findPrivate, numberNotes, packTiles, readNews } from '../../tools/release/stage.mjs';
import { fetchTile, parseTileKey, tileSource } from './tiles';

describe('packs', () => {
  it('gives every tile back through tileSource and fetchTile, one request for siblings', async () => {
    const tiles = { '0/-1/0': 'a', '0/0/0': 'b', '4/-1/-1': 'c', '4/-2/-2': 'dd', '4/0/0': 'e' };
    const packed = packTiles(tiles, (k: string) => Buffer.from(`<${k}>`));
    expect(packed.files.size).toBe(3);
    const get = vi.fn(async (path: string) => new Response(packed.files.get(path)));
    vi.stubGlobal('fetch', get);
    await Promise.all(Object.entries(packed.tiles as Record<string, string>).map(async ([k, v]) => {
      const s = tileSource(parseTileKey(k), v);
      expect(new TextDecoder().decode(await fetchTile(s.path, s))).toBe(`<${k}>`);
    }));
    expect(get).toHaveBeenCalledTimes(3);
    vi.unstubAllGlobals();
  });
  it('leaves an unpacked tile alone', () => {
    expect(tileSource({ z: 3, tx: -1, ty: 2 }, 'abc')).toEqual({ path: 'tiles/3/-1_2.abc.png' });
  });
});

describe('notes', () => {
  it('keeps the release of a note that is out and numbers a new one now', () => {
    const meta = (...improved: { release: number; note: string }[]) => ({ areas: [{ id: 'a', improved }], spots: [{ placeId: 'p', improved: [] }] });
    const next = meta({ release: 0, note: 'new' }, { release: 0, note: 'old' });
    numberNotes(next, { meta: meta({ release: 3, note: 'old' }) }, 7);
    expect(next.areas[0].improved.map((n) => n.release)).toEqual([7, 3]);
  });
});

describe('the notes in news/', () => {
  const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
  const news = () => readNews(Object.fromEntries(readdirSync('news').map((f) => [f, readFileSync(`news/${f}`, 'utf8')]))) as { release?: number; note: string; at: string[] }[];
  it('are numbered: an earlier release if one is named, else this one, and then for good', () => {
    const meta = (...news: object[]) => ({ areas: [], spots: [], news }), next = meta({ note: 'a' }, { note: 'b', release: 3 }, { note: 'c' }, { note: 'd', release: 99 });
    numberNotes(next, { meta: meta({ note: 'c', release: 5 }) }, 7);
    expect(next.news).toMatchObject([{ release: 7 }, { release: 3 }, { release: 5 }, { release: 7 }]);
  });
  it('are short, fit to publish, and name real places', () => {
    const known = new Set([...json('world/skeleton/places.json'), ...json('world/skeleton/meta.json').areas].map((x: { id: string }) => x.id)), all = news();
    expect(all.length).toBeGreaterThan(0);
    for (const n of all) { expect(n.note.length, n.note).toBeLessThan(260); for (const id of n.at) expect(known, n.note).toContain(id); }
    expect(new Set(all.map((n) => n.note)).size).toBe(all.length);
    expect(findPrivate({ 'world/world.json': Buffer.from(JSON.stringify(all)) })).toEqual([]);
  });
});

describe('the data that the world is made from', () => {
  it('holds nothing private and no long passage of a book', () => {
    const files = [...readdirSync('world', { recursive: true, encoding: 'utf8' }).map((f) => `world/${f}`), ...readdirSync('research/peoples').map((f) => `research/peoples/${f}`)].filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) expect(findPrivate({ 'world/world.json': readFileSync(f) }), f).toEqual([]);
  });
});

describe('the public site', () => {
  const world = (look: string) => ({ 'world/world.json': Buffer.from(JSON.stringify({ places: [{ look }] })) });
  it('lets the map through', () => {
    const text = 'White walls. Called "the City of a Thousand Lamps" by some. The Queen\'s men, the soldiers\' boots, and Perrin\'s and Mat\'s farms all stand close by here for a while.';
    expect(findPrivate({ ...world(text), 'index.html': Buffer.from('<p>'), 'assets/a-1.js': Buffer.from('1'), 'world/packs/0.ab.png': Buffer.from('x'), 'world/towns/harbour_tear-city.0ab12.bin': Buffer.from('x') })).toEqual([]);
  });
  it('stops book text, private traces and stray files', () => {
    const long = `it's ${'word '.repeat(11)}end`;
    for (const q of [`"${long}"`, `“${long}”`, `“${long}`, `‘it’s ${long}’`, `'${long}'`]) expect(findPrivate(world(`It says ${q}`)), q).not.toEqual([]);
    expect(findPrivate({ 'assets/a.js': Buffer.from('see https://claude.ai/code/x and /home/me') })).toHaveLength(2);
    expect(findPrivate({ 'docs/notes.md': Buffer.from(''), 'assets/a.js.map': Buffer.from(''), 'cover.jpg': Buffer.from('') })).toHaveLength(3);
  });
  it('tells a folder on a computer from a web address', () => {
    const found = (text: string) => findPrivate({ 'assets/a.js': Buffer.from(text) });
    for (const t of ['"/home/me/map"', 'at /root/x', 'file:///home/me/a.ts', 'C:/Users/me', '(/mnt/project/a)', '`/Users/me`', 'path=/home/me']) expect(found(t), t).toHaveLength(1);
    for (const t of ['https://example.edu/home/houses.htm', 'https://example.edu/china/home/3houses.htm', 'https://example.edu/~art/root/x']) expect(found(t), t).toEqual([]);
  });
  it('lets a shared link name the map and its picture, and no other page of the account', () => {
    const page = (path: string) => ({ 'index.html': Buffer.from(`<meta content="https://alexadewit.github.io/${path}">`), 'social-card.jpg': Buffer.from('') });
    expect(findPrivate(page('wheel-of-time-map/social-card.jpg'))).toEqual([]);
    expect(findPrivate(page('other/'))).toHaveLength(1);
  });
  it('lets the page name its own repository, and no other', () => {
    const code = (path: string) => ({ 'assets/a.js': Buffer.from(`<a href="https://github.com/AlexaDeWit/${path}">`), 'still.jpg': Buffer.from('') });
    expect(findPrivate(code('wheel-of-time-map'))).toEqual([]);
    for (const p of ['other', 'wheel-of-time-map-2', 'wheel-of-time-map.private', 'wheel-of-time-map/pull/1']) expect(findPrivate(code(p)), p).toHaveLength(1);
  });
});
