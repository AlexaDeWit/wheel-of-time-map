// Who lives in a place, and how full its streets are. The books tell of crowded and of quiet streets, but never count
// them, so every number here is our guess.
import type { Place } from '../../contracts';
import type { Look } from '../../people/format';
import { stateOf } from '../../story/changes';
import { statusOf } from '../../story/towns';
import { START, type State, type When } from '../../story/when';
import { cultureOf, type Culture } from '../settlements/kits';
import { CAMPS } from '../settlements/camps';
import { inCraft } from '../settlements/black-tower-ground';

/** The dress of each people: the file in src/people/folk. Where nobody is dressed yet, the streets stay empty. */
const DRESS: Partial<Record<Culture, string>> = {
  'two-rivers': 'two-rivers', andoran: 'andor', cairhienin: 'cairhien', tairen: 'tear', shienaran: 'shienar', arafellin: 'arafel', kandori: 'kandor', saldaean: 'saldaea', aiel: 'aiel', seanchan: 'seanchan',
  illianer: 'illian', altaran: 'altara', domani: 'arad-doman', taraboner: 'tarabon', amadician: 'amadicia', ghealdanin: 'ghealdan', murandian: 'murandy', mayener: 'mayene', 'tar-valon': 'tar-valon', 'toman-head': 'toman-head', seafolk: 'sea-folk', ogier: 'ogier',
};
/** Cities whose dress is their own, also where the map doesn't say whether they are inhabited. */
const OWN: Record<string, string> = { 'ebou-dar': 'ebou-dar', 'far-madding': 'far-madding', 'black-tower': 'black-tower' };
const EMPTY = new Set<Place['status']>(['abandoned', 'ruined', 'destroyed']);
/** Ruins that people move into, by the subject in changes.ts that says when, and their dress. */
const SETTLED: Record<string, readonly [subject: string, dress: string]> = {
  rhuidean: ['rhuidean-folk', 'aiel'],
  salidar: ['salidar-folk', 'tar-valon'],
  'alcair-dal': ['alcair-dal-fair', 'aiel'],
};
/** Nobody walks where a whole place has burned, or where a camp has moved on. */
export const folkOf = (p: Pick<Place, 'id' | 'culture' | 'region' | 'type' | 'status'>, now: When = START): string | undefined => p.id.startsWith('malden') && atMalden(p.id, now) ? atMalden(p.id, now)!.folk : p.id === 'malden-camp' || ['burnt', 'gone', 'left'].includes(stateOf(p.id, now)) ? undefined : p.id in CAMPS ? 'tuathaan' : p.id in SHOWS ? SHOWS[p.id].dress : p.id in CAMPERS ? (p.id === 'rebel-lake' && stateOf(p.id, now) !== 'met' ? undefined : CAMPERS[p.id].folk) : p.id in SETTLED ? (stateOf(SETTLED[p.id][0], now) === 'gone' ? undefined : SETTLED[p.id][1]) : EMPTY.has(statusOf(p, now)) ? undefined : OWN[p.id] ?? (statusOf(p, now) === 'inhabited' ? DRESS[cultureOf(p)] : undefined);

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
/** Where some hundreds live on streets meant for many more, and most of them are in class or at work by day. */
export const HUNDREDS = 0.3;
/** In a village that has to hold hundreds of sisters, with their servants and their soldiers. */
export const CROWDED = 3;
/** Feet across from which a street is a main one. Wider ones hold more: see planOf() in index.ts. */
export const MAIN = 30;
/** The share of them still out in the dark. */
export const LATE = 0.12;
/** How many are out, 0 to 1, by how high the light stands: 0 at the horizon, 1 overhead. */
export const outAt = (high: number): number => { const t = Math.min(1, Math.max(0, (high + 0.14) / 0.24)); return LATE + (1 - LATE) * t * t * (3 - 2 * t); };

/** Strangers who hold a town: how many are out for each of its own people, how many of those still are, and whether they only stand and stare. */
export interface Held { folk: string; /** By look, and how common each is. */ looks: Readonly<Record<string, number>>; share: number; locals: number; still?: true; /** How full the streets are, where that isn't as usual. */ full?: number }
const SEANCHAN = { folk: 'seanchan', looks: { soldier: 0.82, suldam: 0.18 } };
// How many hold Amador is a guess (ACoS 26).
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
/** In a camp nobody is a townsman. In those of the sisters novices far outnumber the rest before Tar Valon (CoT 17, TGS 8). In the snow too there are
 *  more novices than sisters, with soldiers all round them (TPoD 16, 19), and near Salidar there are hardly any but soldiers. */
const CAMPERS: Record<string, Held> = {
  'rebel-siege-camp': { folk: 'tar-valon', looks: { novice: 0.55, sister: 0.14, accepted: 0.03, townswoman: 0.1, townsman: 0.08, warder: 0.1 }, share: 1, locals: 0 },
  'rebel-snow-camp': { folk: 'tar-valon', looks: { soldier: 0.38, novice: 0.24, sister: 0.16, accepted: 0.02, warder: 0.1, townswoman: 0.1 }, share: 1, locals: 0 },
  'rebel-lake': { folk: 'tar-valon', looks: { sister: 0.5, warder: 0.5 }, share: 1, locals: 0 },
  'salidar-camp': { folk: 'tar-valon', looks: { soldier: 0.94, warder: 0.03, sister: 0.03 }, share: 1, locals: 0 },
  // Some twenty Shienarans, and a few others the map leaves out (TDR 1 and 2).
  'mist-camp': { folk: 'shienar', looks: { soldier: 1 }, share: 1, locals: 0 },
  // Nine hundred Mayeners, three hundred from the Two Rivers, servants and a few Aiel (TPoD 8). Then as many Ghealdanin again (WH 2).
  'bethal-camp': { folk: 'perrins-camp', looks: { guardsman: 0.48, bowman: 0.3, servant: 0.12, maiden: 0.05, gaishain: 0.05 }, share: 1, locals: 0 },
  'abila-camp': { folk: 'perrins-camp', looks: { guardsman: 0.34, lancer: 0.34, bowman: 0.18, servant: 0.06, maiden: 0.04, gaishain: 0.04 }, share: 1, locals: 0 },
  'brytan-camp': { folk: 'perrins-camp', looks: { guardsman: 0.27, lancer: 0.27, bowman: 0.28, servant: 0.14, maiden: 0.02, gaishain: 0.02 }, share: 1, locals: 0 },
  // Far more now are people who were prisoners in Malden than are soldiers (TGS 17, ToM 29).
  'jehannah-road-camp': { folk: 'perrins-camp', looks: { refugee: 0.34, woman: 0.3, bowman: 0.09, guardsman: 0.07, lancer: 0.07, servant: 0.06, maiden: 0.05, child: 0.01, grandmother: 0.01 }, share: 1, locals: 0 },
  // As many captives in white as Shaido, and it is those in white who are out and busy (KoD 5).
  'malden-camp': { folk: 'aiel', looks: { gaishain: 0.58, woman: 0.13, warrior: 0.09, maiden: 0.08, craftsman: 0.04, elder: 0.03, girl: 0.03, boy: 0.02 }, share: 1, locals: 0 },
  'sword-arm-camp': { folk: 'perrins-camp', looks: { refugee: 0.38, woman: 0.25, bowman: 0.1, guardsman: 0.08, lancer: 0.07, servant: 0.05, maiden: 0.05, child: 0.01, grandmother: 0.01 }, share: 1, locals: 0 },
};
/** Those who go to Malden's pumps all day long are captives, and nobody else walks its streets (CoT 9, KoD 28). When the Shaido have fled it is
 *  Perrin's people who pack what is left, and the freed captives, who are far more (TGS 9). */
const CARRIERS: Held = { folk: 'aiel', looks: { gaishain: 1 }, share: 1, locals: 0 }, LEAVING: Held = { folk: 'perrins-camp', looks: { refugee: 0.46, woman: 0.36, bowman: 0.09, lancer: 0.04, guardsman: 0.03, maiden: 0.02 }, share: 1, locals: 0 };
function atMalden(place: string, now: When): Held | undefined {
  const camp = stateOf('malden-camp', now), held = camp === 'as-drawn' || camp === 'mud';
  return place === 'malden' ? (held && stateOf('malden', now) === 'taken' ? CARRIERS : undefined) : place !== 'malden-camp' ? undefined : held ? CAMPERS[place] : camp === 'left' ? LEAVING : undefined;
}
/** Once the army has moved up round the sisters. */
const RINGED: Held = { folk: 'tar-valon', looks: { novice: 0.45, soldier: 0.2, sister: 0.12, accepted: 0.03, townswoman: 0.07, townsman: 0.05, warder: 0.08 }, share: 1, locals: 0 };
/** Salidar while the sisters are there. Nobody else lives in it (TFoH 50, LoC prologue, 8). Most soldiers keep to their camps in the woods. */
const SISTERS: Held = { folk: 'tar-valon', looks: { sister: 0.2, novice: 0.14, accepted: 0.06, warder: 0.14, soldier: 0.18, townswoman: 0.16, townsman: 0.12 }, share: 1, locals: 0 };
const showing = (locals: number): Held => ({ folk: 'showfolk', looks: { handler: 0.4, tumbler: 0.08, ropewalker: 0.06, contortionist: 0.08, spangled: 0.22, child: 0.16 }, share: 0.3, locals });
/** Valan Luca's show: who comes to see it, and how many do. By the road near Sienda nobody does, and the showfolk are alone (TFoH 17). Few come out of
 *  Ebou Dar in the winter (WH 15, CoT 2), and nearly everybody does in Samara and Jurador (TFoH 38, CoT 29). */
export const SHOWS: Readonly<Record<string, { dress: string; held: Held }>> = {
  'show-sienda': { dress: 'showfolk', held: showing(1) }, 'show-samara': { dress: 'ghealdan', held: showing(1) }, 'show-ebou-dar': { dress: 'ebou-dar', held: showing(0.12) },
  'show-jurador': { dress: 'altara', held: showing(1) }, 'show-runnien-crossing': { dress: 'altara', held: showing(0.5) }, 'show-maderin': { dress: 'altara', held: showing(1) },
};
/** Who is out in a part of a town, by look and how common each is, in place of what the dress of its people says. */
export type Mix = Readonly<Record<string, number>>;
/** Most of the Asha'man's village are men in black. In the first winter fifty-one captive sisters live at its edge (WH prologue). By the end only few are about. */
const VILLAGE: Mix = { soldier: 5, dedicated: 1.6, ashaman: 0.5, 'old-soldier': 0.5, wife: 1.6, carrier: 1, child: 1.6 }, CAPTIVES: Mix = { ...VILLAGE, captive: 0.5 };
/** Masons, carpenters and their families a mile away (WH prologue). Hardly anybody in black lives there. */
const CRAFTSFOLK: Mix = { mason: 2.5, workman: 2.5, wife: 2, carrier: 1, child: 2, dedicated: 0.2 };
export function mixAt(place: string, now: When, x: number, z: number): Mix | undefined {
  if (place !== 'black-tower') return undefined;
  const is = stateOf(place, now);
  if (is === 'farm' || is === 'named') return is === 'farm' ? { pupil: 3, wife: 1, child: 1.5 } : { soldier: 4, pupil: 1, wife: 1, carrier: 0.5, child: 1 }; // farm coats at first (LoC 3), and black ones weeks later (LoC 42)
  return inCraft(x, z) ? CRAFTSFOLK : is === 'village' || is === 'gated' ? CAPTIVES : VILLAGE;
}
/** People to a foot of the show's streets. */
export const THRONG = { main: 0.06, lane: 0.03, door: 0 };
export function heldAt(place: string, now: When = START): Held | undefined {
  if (place === 'salidar') return stateOf('salidar-folk', now) === 'gone' ? undefined : SISTERS;
  if (place in SHOWS) return SHOWS[place].held;
  if (place === 'amador') return stateOf('amador-held', now) === 'gone' ? undefined : HELD;
  if (place.startsWith('malden')) return atMalden(place, now);
  if (place in CAMPERS) return stateOf(place, now) === 'ringed' ? RINGED : CAMPERS[place];
  if (place === 'ebou-dar') return EBOU_DAR[stateOf('ebou-dar-held', now)];
  if (place !== 'falme') return undefined;
  const day = stateOf('falme-day', now);
  return day === 'battle' || day === 'fog' ? FIGHT : day === 'flight' ? AFTER : stateOf('falme-held', now) === 'gone' ? undefined : HELD;
}
/** How full the streets of a place are, as a share of its like. */
export const fullness = (p: Pick<Place, 'id'>) => (p.id === 'black-tower' ? HUNDREDS : p.id === 'salidar' ? CROWDED : p.id in SETTLED ? FEW : 1);
