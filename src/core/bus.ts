import type { Bus, Events } from '../contracts';

export function createBus(): Bus {
  const all = new Map<keyof Events, Set<(e: never) => void>>();
  return {
    on(k, cb) {
      let set = all.get(k);
      if (!set) all.set(k, (set = new Set()));
      set.add(cb);
      return () => { set.delete(cb); };
    },
    emit(k, e) {
      for (const cb of all.get(k) ?? []) (cb as (v: typeof e) => void)(e);
    },
  };
}
