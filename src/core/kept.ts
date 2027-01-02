// What the browser keeps of the map between visits, and what it fetches before anybody asks. public/sw.js does the keeping;
// this starts it, hands it what came before it was there, clears out what an older release left, and looks ahead.
import type { Ctx } from '../contracts';
import { late } from './motion';
import { warmth } from './shader';
import { packsNear } from './packs';
import { parseTileKey, tileSource } from './tiles';

/** What tools/opening.mjs writes into the page: its files by name, with their sizes. */
interface Files { first: Record<string, number>; later: Record<string, number>; /** Of the gallery and the people's page alone. */ others: string[] }
const files = (): Files | null => { const list = document.getElementById('files'); return list && JSON.parse(list.textContent!) as Files; };

/** Bytes to fetch on one visit without being asked. The ground of a place whose card is opened comes on top. GitHub Pages asks a site to stay under some 100 GB a month, so this can't be the whole world. */
const AHEAD = 16e6;

/** Called once the map has opened. Nothing here may hold anything up, and where the browser refuses, all goes on as before. */
export async function keepFiles({ world, asset, bus, quality }: Ctx): Promise<void> {
  const mine = files();
  if (!mine || !('serviceWorker' in navigator) || !Object.values(world.meta.tiles).some((t) => t.includes('@'))) return; // only what is published has packs
  try {
    const site = new URL('.', document.baseURI).href, { tiles } = world.meta;
    await navigator.serviceWorker.register(`${site}sw.js`);
    if (!navigator.serviceWorker.controller) await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
    const packs = new Set(Object.entries(tiles).map(([k, v]) => asset(tileSource(parseTileKey(k), v).path)));
    const own = new Set([...[...Object.keys({ ...mine.first, ...mine.later }), ...mine.others].map((f) => site + f), ...packs]);
    const store = await caches.open(`map-files ${new URL(site).pathname}`), has = new Set((await store.keys()).map((r) => r.url));
    for (const url of has) if (!own.has(url)) void store.delete(url);

    let spent = 0;
    /** Goes through the worker, which keeps it. What this visit has loaded already comes out of the browser's own ten-minute store. */
    const get = async (url: string) => {
      if (has.has(url)) return;
      has.add(url);
      const body = await (await fetch(url, { priority: 'low' })).arrayBuffer();
      if (!loaded.has(url)) spent += body.byteLength;
    };
    const loaded = new Set(performance.getEntriesByType('resource').map((e) => e.name));
    for (const url of loaded) if (own.has(url)) await get(url).catch(() => has.delete(url));

    // On a phone, or where somebody has asked to save data, only what is asked for.
    const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (quality.tier === 'low' || line?.saveData || (line?.effectiveType && line.effectiveType !== '4g')) return;
    const calm = async () => { while (late.ground || warmth.waiting || document.hidden) await new Promise((r) => setTimeout(r, 500)); };
    const asked: string[] = [], spare: string[] = [];
    // Whoever opens the card of a place may well fly there next.
    bus.on('select', ({ placeId }) => { const p = placeId && world.places.find((q) => q.id === placeId); if (p) asked.unshift(...packsNear(tiles, p.pos).map(asset)); });
    spare.push(...Object.keys(mine.later).map((f) => site + f));
    for (const p of world.places.filter((q) => q.importance === 1)) spare.push(...packsNear(tiles, p.pos).map(asset));
    for (;;) {
      const url = asked.shift() ?? (spent < AHEAD ? spare.shift() : undefined);
      if (url === undefined) { await new Promise((r) => setTimeout(r, 500)); continue; }
      await calm();
      await get(url).catch(() => has.delete(url));
    }
  } catch (e) { console.warn('The browser keeps no files of the map', e); }
}
