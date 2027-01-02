// Every people's dress: a file in folk/. No three.js, so that a worker can read them.
import type { Folk } from './format';

const found = import.meta.glob<{ default: Folk }>('./folk/*.ts', { eager: true });
export const allFolk: readonly Folk[] = Object.values(found).map((m) => m.default).sort((a, b) => a.name.localeCompare(b.name));
