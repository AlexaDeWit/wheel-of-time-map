// The weather of the story's date. Each subject in changes.ts that is about the weather stands some way at a date, and this says
// what that does to the land. What the novels say about it is under "The seasons" in docs/TIME.md.
import { SUMMER, type Patch, type Weather } from '../core/season';
import { stateOf, SUBJECTS } from './changes';
import { at, type State, type When } from './when';

const FULL = { dead: 1, bare: 1, fields: 1 };
/** By subject and how it stands. Where several hold, the worst of each counts. */
const LAND: Record<string, Partial<Record<State, Partial<Weather>>>> = {
  winter: { deep: { ...FULL, snow: 0.12, caps: 0.85, mild: 1 } },
  autumn: { late: { dead: 0.35, bare: 0.6, fields: 0.75, caps: 0.3, gold: 1, mild: 1 }, winter: { ...FULL, snow: 0.16, caps: 0.8, mild: 1 } },
  drought: {
    begun: { dead: 0.6, bare: 0.15, fields: 0.35, parch: 0.55, dry: 0.6 }, deep: { ...FULL, bare: 0.9, parch: 1, dry: 1 },
    broken: { ...FULL, bare: 0.9, parch: 0.3, dry: 0.25, fall: 0.5 },
  },
  snow: { deep: { ...FULL, snow: 1, caps: 1, fall: 1 }, melting: { dead: 0.65, bare: 0.45, fields: 0.8, snow: 0.12, caps: 0.6, fall: 0.35 } },
  cemaros: { storm: { gale: 1 } },
  'spring-rain': { wet: { fall: 0.85, thunder: 0.4 } },
  'failed-spring': {
    brown: { dead: 0.9, bare: 0.85, fields: 0.92, gloom: 0.65, thunder: 0.25 }, sickly: { dead: 0.8, bare: 0.25, fields: 0.8, parch: 0.6, gloom: 0.9, thunder: 0.55 },
    dead: { ...FULL, parch: 0.6, gloom: 1, thunder: 0.75 }, clear: { ...FULL, parch: 0.6 },
  },
};
export function weatherOn(now: When): Weather {
  const out = { ...SUMMER };
  for (const [id, by] of Object.entries(LAND)) for (const [k, v] of Object.entries(by[stateOf(id, now)] ?? {}) as [keyof Weather, number][]) out[k] = Math.max(out[k], v);
  return out;
}

/** Places that go their own way, and how far round them. The distances are ours. */
const ROUND: Record<string, { is: State | readonly State[]; kind: Patch['kind']; miles: number; /** The subject, if it isn't called the same. */ of?: string; /** Miles east and north from the place to its middle. */ by?: readonly [number, number] }> = {
  'hunger-cairhien': { is: 'idle', kind: 'idle', miles: 170 }, 'hunger-so-habor': { is: 'idle', kind: 'idle', miles: 26 },
  'farms-shaido': { is: 'burnt', kind: 'idle', miles: 110 }, 'farms-shienar': { is: 'burnt', kind: 'idle', miles: 100 },
  'merrilor-green': { is: 'green', kind: 'green', miles: 6 }, 'caemlyn-sky': { is: 'open', kind: 'open', miles: 24 }, 'falme-sky': { is: 'gray', kind: 'gray', miles: 30 },
  'storm-four-kings': { is: 'storm', kind: 'storm', miles: 40 }, 'storm-toman-head': { is: 'storm', kind: 'storm', miles: 120 }, 'storm-illian': { is: 'storm', kind: 'storm', miles: 45 },
  'storm-tear': { is: 'storm', kind: 'storm', miles: 60 }, 'storm-two-rivers': { is: 'storm', kind: 'storm', miles: 45 },
  // It is never winter there while the Green Man lives. The leaves begin to fall on the afternoon after (EotW 52), and by the next morning they are down, in the middle of everybody else's spring.
  'garden-green': { of: 'green-mans-garden', is: ['as-drawn', 'oak', 'shedding'], kind: 'green', miles: 5 }, 'garden-fallen': { of: 'green-mans-garden', is: 'fallen', kind: 'fallen', miles: 5 },
  // The Mora for some miles up from the ford. The Erinin below it runs as ever.
  'mora-dammed': { is: 'dry', kind: 'drained', miles: 9.05, by: [4.6, 5.5] },
  'thakandar-war': { is: 'bloom', kind: 'green', miles: 11 },
};
/** Gardens that somebody keeps green. An Aes Sedai has made the Queen's bloom in the winter of the opening (EotW 40). In the drought nobody does (LoC 9). Only what stands on the palace's hill is hers, so `over` is how many feet above the town it begins. */
const TENDED = [{ place: 'caemlyn', kind: 'tended', miles: 0.1, over: 17, until: at('EotW', 53) }] as const;
export const patchesOn = (now: When): { place: string; kind: Patch['kind']; miles: number; by?: readonly [number, number]; over?: number }[] =>
  [...TENDED.filter((t) => now < t.until).map(({ until: _, ...t }) => t), ...Object.entries(ROUND).filter(([id, { is, of = id }]) => [is].flat().includes(stateOf(of, now))).map(([id, { kind, miles, by, of = id }]) => ({ place: SUBJECTS[of].place, kind, miles, ...(by && { by }) }))];
