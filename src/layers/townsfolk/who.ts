// Who lives in a place, and how full its streets are. The books tell of crowded and of quiet streets, but never count
// them, so every number here is our guess.
import type { Place } from '../../contracts';
import type { Look } from '../../people/format';
import { stateOf } from '../../story/changes';
import { statusOf } from '../../story/towns';
import { START, type State, type When } from '../../story/when';
import { cultureOf, type Culture } from '../settlements/kits';
import { CAMPS } from '../settlements/camps';

/** The dress of each people: the file in src/people/folk. Where nobody is dressed yet, the streets stay empty. */
const DRESS: Partial<Record<Culture, string>> = {
  'two-rivers': 'two-rivers', andoran: 'andor', cairhienin: 'cairhien', tairen: 'tear', shienaran: 'shienar', arafellin: 'arafel', kandori: 'kandor', saldaean: 'saldaea', aiel: 'aiel', seanchan: 'seanchan',
  illianer: 'illian', altaran: 'altara', domani: 'arad-doman', taraboner: 'tarabon', amadician: 'amadicia', ghealdanin: 'ghealdan', murandian: 'murandy', mayener: 'mayene', 'tar-valon': 'tar-valon', 'toman-head': 'toman-head', seafolk: 'sea-folk', ogier: 'ogier',
};
/** Cities whose dress is their own, also where the map doesn't say whether they are inhabited. */
const OWN: Record<string, string> = { 'ebou-dar': 'ebou-dar', 'far-madding': 'far-madding' };
const EMPTY = new Set<Place['status']>(['abandoned', 'ruined', 'destroyed']);
/** Ruins that people move into, by the subject in changes.ts that says when, and their dress. */
const SETTLED: Record<string, readonly [subject: string, dress: string]> = { rhuidean: ['rhuidean-folk', 'aiel'] };
/** Nobody walks where a whole place has burned, or where a camp has moved on. */
export const folkOf = (p: Pick<Place, 'id' | 'culture' | 'region' | 'type' | 'status'>, now: When = START): string | undefined => ['burnt', 'gone'].includes(stateOf(p.id, now)) ? undefined : p.id in CAMPS ? 'tuathaan' : p.id in SETTLED ? (stateOf(SETTLED[p.id][0], now) === 'gone' ? undefined : SETTLED[p.id][1]) : EMPTY.has(statusOf(p, now)) ? undefined : OWN[p.id] ?? (statusOf(p, now) === 'inhabited' ? DRESS[cultureOf(p)] : undefined);

export type Size = 'city' | 'town' | 'village';
export const sizeOf = (p: Pick<Place, 'type'>): Size => (p.type === 'city' ? 'city' : p.type === 'town' || p.type === 'fortress' ? 'town' : 'village');
const RANK = { village: 0, town: 1, city: 2 };
export const meets = (look: Look, size: Size): boolean => look.weight !== 0 && (!look.where || RANK[look.where] <= RANK[size]);

/** People out by day for each foot of a main street and of a lane, and at each door outside the towns. */
export const CROWD: Record<Size, { main: number; lane: number; door: number }> = {
  city: { main: 0.085, lane: 0.02, door: 0 }, town: { main: 0.05, lane: 0.017, door: 0 }, village: { main: 0.03, lane: 0.016, door: 0.4 },
};
/** The same round the fires of the Tuatha'an, whose whole life is out of doors. */
export const CAMPED = 0.06;
/** In a city far too large for the few who have moved in. */
export const FEW = 0.25;
/** Feet across from which a street is a main one. Wider ones hold more: see planOf() in index.ts. */
export const MAIN = 30;
/** The share of them still out in the dark. */
export const LATE = 0.12;
/** How many are out, 0 to 1, by how high the light stands: 0 at the horizon, 1 overhead. */
export const outAt = (high: number): number => { const t = Math.min(1, Math.max(0, (high + 0.14) / 0.24)); return LATE + (1 - LATE) * t * t * (3 - 2 * t); };

/** Strangers who hold a town: how many are out for each of its own people, how many of those still are, and whether they only stand and stare. */
export interface Held { folk: string; /** By look, and how common each is. */ looks: Readonly<Record<string, number>>; share: number; locals: number; still?: true; /** How full the streets are, where that isn't as usual. */ full?: number }
const SEANCHAN = { folk: 'seanchan', looks: { soldier: 0.82, suldam: 0.18 } };
// There are more Falmen than soldiers in the streets (TGH 29). On the last day the townsfolk are behind their shutters (TGH 46), and after it
// they stand about dazed (TGH 48).
const HELD: Held = { ...SEANCHAN, share: 0.16, locals: 1 }, FIGHT: Held = { ...SEANCHAN, share: 0.5, locals: 0.02 }, AFTER: Held = { ...SEANCHAN, share: 0, locals: 0.9, still: true };
// In Ebou Dar people run from the lancers (ACoS 39), and trade goes on soon after. When the Return lands its people fill every street, and perhaps
// one in five of them is a soldier (WH 16). Later most have gone on into the country (WH 18, CoT 1).
const SETTLERS = { settler: 0.3, settlerwoman: 0.3, child: 0.13, elder: 0.05, noble: 0.02, soldier: 0.17, suldam: 0.03 };
const EBOU_DAR: Partial<Record<State, Held>> = {
  battle: { ...SEANCHAN, share: 0.3, locals: 0.05 }, 'as-drawn': { ...SEANCHAN, share: 0.12, locals: 1 },
  return: { folk: 'seanchan', looks: SETTLERS, share: 1.6, locals: 1, full: 2 }, settled: { folk: 'seanchan', looks: SETTLERS, share: 0.25, locals: 1 },
};
export function heldAt(place: string, now: When = START): Held | undefined {
  if (place === 'ebou-dar') return EBOU_DAR[stateOf('ebou-dar-held', now)];
  if (place !== 'falme') return undefined;
  const day = stateOf('falme-day', now);
  return day === 'battle' || day === 'fog' ? FIGHT : day === 'flight' ? AFTER : stateOf('falme-held', now) === 'gone' ? undefined : HELD;
}
/** How full the streets of a place are, as a share of its like. */
export const fullness = (p: Pick<Place, 'id'>) => (p.id in SETTLED ? FEW : 1);
