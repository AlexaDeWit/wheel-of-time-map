import type { World } from '../contracts';

export interface LoadedWorld { world: World; asset(path: string): string }

async function tryLoad(folder: string): Promise<LoadedWorld | null> {
  const asset = (path: string) => new URL(`${folder}/${path}`, document.baseURI).href;
  const res = await fetch(asset('world.json'), { cache: 'no-cache' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`world.json: HTTP ${res.status}`);
  const world = await res.json() as World;
  if (world.meta?.format !== 1) throw new Error(`${folder}/world.json is not format 1`);
  return { world, asset };
}

/** Loads the baked world, or the invented test world where nothing is baked yet. `?world=test-world` forces it. */
export async function loadWorld(forced: string | null): Promise<LoadedWorld> {
  const found = forced === 'test-world' ? null : await tryLoad('world');
  const loaded = found ?? await tryLoad('test-world');
  if (!loaded) throw new Error('No world found. Run "npm run testworld".');
  return loaded;
}
