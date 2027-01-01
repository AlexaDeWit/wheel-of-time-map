import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain JavaScript tool
import { findPrivate, numberNotes, packTiles } from '../../tools/release/stage.mjs';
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

describe('the public site', () => {
  const world = (look: string) => ({ 'world/world.json': Buffer.from(JSON.stringify({ places: [{ look }] })) });
  it('lets the map through', () => {
    const text = 'White walls. Called "the City of a Thousand Lamps" by some. The Queen\'s men, the soldiers\' boots, and Perrin\'s and Mat\'s farms all stand close by here for a while.';
    expect(findPrivate({ ...world(text), 'index.html': Buffer.from('<p>'), 'assets/a-1.js': Buffer.from('1'), 'world/packs/0.ab.png': Buffer.from('x') })).toEqual([]);
  });
  it('stops book text, private traces and stray files', () => {
    const long = `it's ${'word '.repeat(11)}end`;
    for (const q of [`"${long}"`, `“${long}”`, `“${long}`, `‘it’s ${long}’`, `'${long}'`]) expect(findPrivate(world(`It says ${q}`)), q).not.toEqual([]);
    expect(findPrivate({ 'assets/a.js': Buffer.from('see https://claude.ai/code/x and /home/me') })).toHaveLength(2);
    expect(findPrivate({ 'docs/notes.md': Buffer.from(''), 'assets/a.js.map': Buffer.from(''), 'cover.jpg': Buffer.from('') })).toHaveLength(3);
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
