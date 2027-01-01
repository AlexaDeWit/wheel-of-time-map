// Every animal there is.
import type { Beast } from './beast';
import { birds } from './birds';
import { farm } from './farm';
import { horses } from './horses';
import { wild } from './wild';

export const beasts: readonly Beast[] = [...horses, ...farm, ...wild, ...birds];
export const beastOf = (id: string): Beast => { const b = beasts.find((q) => q.id === id); if (!b) throw new Error(`No beast ${id}`); return b; };
