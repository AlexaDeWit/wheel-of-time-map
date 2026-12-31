import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain JavaScript tool
import { compareServed, MAX_FILES, packTiles, planPublish } from '../../tools/release/stage.mjs';
import { fetchTile, parseTileKey, tileSource } from './tiles';

const f = (sha256: string, size = 10) => ({ sha256, size });

describe('packs', () => {
  it('gives every tile back through tileSource and fetchTile, one request for siblings', async () => {
    const tiles = { '0/-1/0': 'a', '2/0/0': 'b', '4/-1/-1': 'c', '4/-2/-2': 'dd', '4/0/0': 'e' };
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

describe('publishing', () => {
  it('sends only changes, the world last, and removes what is gone', () => {
    const live = { 'index.html': f('1'), 'a.js': f('1'), 'old.js': f('1'), 'world/world.json': f('1') };
    const next = { 'index.html': f('2'), 'a.js': f('1'), 'z.js': f('1'), 'world/world.json': f('2') };
    expect(planPublish(live, next)).toEqual({ calls: [['z.js', 'index.html', 'world/world.json']], remove: ['old.js'] });
  });
  it('splits a big first release, with the page in the first call and the world in the last', () => {
    const next: Record<string, unknown> = { 'index.html': f('1'), 'world/world.json': f('1') };
    for (let i = 0; i < 600; i++) next[`t${i}`] = f('1');
    const { calls } = planPublish({}, next);
    expect(calls.length).toBe(3);
    expect(calls[0]).toContain('index.html');
    expect(calls.at(-1).at(-1)).toBe('world/world.json');
    expect(Math.max(...calls.map((c: string[]) => c.length))).toBeLessThanOrEqual(MAX_FILES + 1);
    expect(new Set(calls.flat()).size).toBe(602);
  });
  it('notices a live map that differs', () => {
    expect(compareServed({ a: '1', c: '3' }, { a: f('2'), b: f('2') })).toEqual(['different: a', 'missing: b', 'left over: c']);
  });
});
