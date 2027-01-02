import { afterEach, expect, it, vi } from 'vitest';
import { pageIsOld } from './fresh';

const here = 'https://x.test/map/', old = [`${here}assets/index-old.js`], page = 'assets/index-new.js';
function serve(html: string) {
  const kept = new Map<string, string>(), get = vi.fn(async () => new Response(html));
  vi.stubGlobal('fetch', get);
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return get;
}
afterEach(() => vi.unstubAllGlobals());

it('loads an old page again once', async () => {
  const get = serve(`<script src="./${page}">`);
  expect(await pageIsOld(page, old, here)).toBe(true);
  expect(get).toHaveBeenCalledWith(here, { cache: 'reload' });
  expect(await pageIsOld(page, old, here)).toBe(false);
});
it('asks for nothing when the page is the right one, or the world names none', async () => {
  const get = serve('');
  expect(await pageIsOld(page, [here + page], here)).toBe(false);
  expect(await pageIsOld(undefined, old, here)).toBe(false);
  expect(await pageIsOld(page, [], here)).toBe(false);
  expect(get).not.toHaveBeenCalled();
});
it('carries on while the server still has the old page', async () => {
  serve('<script src="./assets/index-old.js">');
  expect(await pageIsOld(page, old, here)).toBe(false);
});
