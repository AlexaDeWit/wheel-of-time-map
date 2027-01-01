// Finds each landmark's `pad.ts` by folder name, like the models themselves.
import type { World } from '../contracts';
import type { MakePad, Pad } from './pad';

const found = import.meta.glob<{ default: MakePad }>('../landmarks/*/pad.ts', { eager: true });
const known = new WeakMap<World, Map<string, Pad>>();

/** Pads by landmark id. */
export function padsOf(world: World): Map<string, Pad> {
  let all = known.get(world);
  if (!all) {
    known.set(world, all = new Map());
    for (const [path, { default: make }] of Object.entries(found)) {
      const pad = make(world);
      if (pad) all.set(path.split('/').at(-2)!, pad);
    }
  }
  return all;
}
