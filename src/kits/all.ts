// Every culture's kit: a folder here with an index.ts.
import type { CultureKit } from './format';
import { bringKit } from './geometry';

const found = import.meta.glob<{ default: CultureKit }>('./*/index.ts', { eager: true });
export const allKits: CultureKit[] = Object.values(found).map((m) => m.default).sort((a, b) => a.name.localeCompare(b.name));
for (const k of allKits) bringKit(k.id, k.parts);
