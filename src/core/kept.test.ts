import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { packsNear } from './packs';
import { tileSize } from './tiles';

describe('the worker that keeps files', () => {
  const site = 'https://a.test/map/', code = readFileSync('public/sw.js', 'utf8');
  let kept: Map<string, string>, net: ReturnType<typeof vi.fn>, heard: Record<string, (e: unknown) => void>;
  beforeEach(() => {
    kept = new Map(); heard = {};
    net = vi.fn(async (r: { url: string }) => ({ status: r.url.includes('gone') ? 404 : 200, body: r.url, clone() { return this; } }));
    const store = { match: async (u: string) => kept.get(u), put: async (u: string, a: { body: string }) => { kept.set(u, a.body); } };
    const self = { registration: { scope: site }, addEventListener: (n: string, f: (e: unknown) => void) => { heard[n] = f; } };
    class Request { url: string; cache?: string; constructor(r: { url: string }, o: { cache: string }) { this.url = r.url; this.cache = o.cache; } }
    new Function('self', 'caches', 'fetch', 'Request', code)(self, { open: async () => store }, net, Request);
  });
  /** What the worker answers, or null where it leaves the file to the browser. */
  const ask = async (path: string, mode = 'cors') => {
    let answer: Promise<unknown> | null = null;
    const more: Promise<unknown>[] = [];
    heard.fetch({ request: { method: 'GET', mode, url: path.startsWith('http') ? path : site + path }, respondWith: (a: Promise<unknown>) => { answer = a; }, waitUntil: (p: Promise<unknown>) => more.push(p) });
    const got = await answer;
    await Promise.all(more);
    return got;
  };
  it('asks only once for code and ground, whose names change with them', async () => {
    for (const f of ['assets/index-BnnSshoD.js', 'assets/almendra-CcSzIg09.woff2', 'assets/a-Xb_c-d12.css', 'world/packs/1_-1_0.fa42622343.png']) {
      await ask(f);
      net.mockClear();
      expect(await ask(f), f).toBe(site + f);
      expect(net, f).not.toHaveBeenCalled();
    }
  });
  it('asks for the page anew each time, so that a release arrives at once', async () => {
    await ask('', 'navigate');
    await ask('', 'navigate');
    expect(net).toHaveBeenCalledTimes(2);
    expect(net.mock.calls[0][0]).toMatchObject({ url: site, cache: 'no-cache' });
    expect(kept.size).toBe(0);
  });
  it('leaves all else alone: the list of files, pictures, previews and other sites', async () => {
    for (const f of ['world/world.json', 'sw.js', 'still.jpg', 'next/assets/index-BnnSshoD.js', 'https://b.test/map/assets/index-BnnSshoD.js']) expect(await ask(f), f).toBeNull();
  });
  it('never keeps a file that was missing', async () => {
    await ask('world/packs/gone.fa42622343.png');
    expect(kept.size).toBe(0);
  });
});

it('finds the ground round a spot, the coarse first', () => {
  const tiles = Object.fromEntries(['0/0/0', '4/0/0', '4/1/0', '4/9/9'].map((k) => [k, `${k[0]}_${k.slice(2).replace('/', '_')}.0123456789@0-1`]));
  const found = packsNear(tiles, [1, 1], 0);
  expect(found[0]).toMatch(/0_0_0/);
  expect(found).toHaveLength(2);
  expect(packsNear(tiles, [tileSize(4) * 0.9, 1]).length).toBe(3); // a neighbour less than half its size away
});
