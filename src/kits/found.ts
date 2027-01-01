// Every culture's kit: a folder here with an index.ts. No three.js, so that the towns' worker can read them.
import type { CultureKit } from './format';

const found = import.meta.glob<{ default: CultureKit }>('./*/index.ts', { eager: true });
export const allKits: CultureKit[] = Object.values(found).map((m) => m.default).sort((a, b) => a.name.localeCompare(b.name));
const by = new Map(allKits.map((k) => [k.id, k]));
export const kitOf = (id: string): CultureKit | undefined => by.get(id);
