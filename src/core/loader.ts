import type { World } from '../contracts';
import { opened } from '../opening';
import { packsNear } from './packs';
import { fetchTile } from './tiles';

export interface LoadedWorld { world: World; asset(path: string): string }

async function tryLoad(folder: string): Promise<LoadedWorld | null> {
  const asset = (path: string) => new URL(`${folder}/${path}`, document.baseURI).href;
  const early = folder === 'world' ? window.__world : undefined; // index.html has asked already
  delete window.__world;
  const res = await (early ?? fetch(asset('world.json'), { cache: 'no-cache' }));
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`world.json: HTTP ${res.status}`);
  const world = JSON.parse(await text(res)) as World;
  if (world.meta?.format !== 1) throw new Error(`${folder}/world.json is not format 1`);
  return { world, asset };
}

/** About how many letters the published world has, for the bar. Nothing else goes by it. */
const LETTERS = 4_000_000;
/** What an answer holds, filling the bar as it comes. */
async function text(res: Response): Promise<string> {
  if (!res.body || typeof TextDecoderStream === 'undefined') return res.text();
  const read = res.body.pipeThrough(new TextDecoderStream()).getReader(), parts: string[] = [];
  for (let n = 0; ;) {
    const { done, value } = await read.read();
    if (done) return parts.join('');
    parts.push(value);
    opened('world', (n += value.length) / LETTERS);
  }
}

/** Loads the baked world, or the invented test world where nothing is baked yet. `?world=test-world` forces it. */
export async function loadWorld(forced: string | null): Promise<LoadedWorld> {
  const found = forced === 'test-world' ? null : await tryLoad('world');
  const loaded = found ?? await tryLoad('test-world');
  if (!loaded) throw new Error('No world found. Run "npm run testworld".');
  return loaded;
}

/** Asks for the ground of the opening view while the rest still starts. The ground layer then finds it on its way or in the browser's store. */
export function fetchFirst(loaded: LoadedWorld): LoadedWorld {
  const { world: { meta }, asset } = loaded, { tiles } = meta, broad = Object.fromEntries(Object.entries(tiles).filter(([k, v]) => /^[01]\//.test(k) && v.includes('@')));
  for (const pack of packsNear(broad, meta.start.pos)) void fetchTile(asset(pack)).catch(() => {}); // the layer asks again, and says what went wrong
  return loaded;
}
