// What the story does to towns: how much of one has burned, whether anybody is left, and whether it still smokes. When each of
// these begins is in changes.ts, under the id of the place. The towns, their streets and their cards ask here.
import type { Place, XY } from '../contracts';
import { hasFallen, isSignalTower } from '../layers/settlements/signal-places';
import { lookOf, stateOf } from './changes';
import type { State, When } from './when';

export interface Fate {
  /** The share of its houses that fire has taken. */
  burnt?: number;
  /** Where they are, if not all over: the town's southern half, or round its chief square. */
  where?: 'south' | 'square';
  /** Houses of stone stand on without roofs, black with soot. Without this, little more than hearths is left. */
  walls?: boolean;
  /** What the place is meanwhile. Nobody walks the streets of an abandoned, ruined or destroyed town. */
  is?: Place['status'];
  /** A hole in the town wall: in which direction from the middle, as an angle from east towards south, and how wide in feet. */
  breach?: { at: number; feet: number };
  /** Columns of smoke: how many, and how wide each is at its foot, in feet. */
  smoke?: readonly [count: number, feet: number];
}
const gutted: Fate = { burnt: 1, walls: true, is: 'destroyed' }, torched: Fate = { ...gutted, smoke: [3, 80] };
/** Maradon's went in the north, beside the gate (ToM 28). Caemlyn's is the one that is seen from a hill outside, which the records put in the north-west (AMoL 1, 8). Their widths are ours. */
const NORTH = { at: -1.22, feet: 130 }, NORTHWEST = { at: -2.3, feet: 60 };
/** By place and how it stands. `burnt` without a line here is burnt to the ground, and nobody is left. The numbers are ours. */
const FATES: Record<string, Partial<Record<State, Fate>>> = {
  taien: { burnt: gutted }, selean: { burnt: gutted },
  eianrod: { 'as-drawn': { is: 'inhabited' }, shells: { burnt: 0.6, walls: true, is: 'abandoned' } },
  samara: { burning: { burnt: 0.3, walls: true, smoke: [3, 45] }, scarred: { burnt: 0.3, walls: true } },
  // Half a dozen buildings round the square are heaps of black timber (EotW 28).
  whitebridge: { scarred: { burnt: 0.14, where: 'square' } },
  salidar: { mending: { is: 'inhabited' }, lived: { is: 'inhabited' }, emptied: { is: 'abandoned' } },
  'star-juggler-village': { emptied: { is: 'abandoned' } }, // three of its houses are rubble: src/kits/toman-head/village-inn.ts
  'ebou-dar': { struck: { burnt: 0.004, walls: true, smoke: [6, 45] } }, // smoke in a dozen places, as Mat counts them (ACoS 39)
  malden: { taken: { burnt: 0.95, where: 'south', walls: true, is: 'ruined' } },
  maradon: { emptied: { is: 'abandoned' }, breached: { is: 'abandoned', breach: NORTH }, burning: { burnt: 0.6, walls: true, is: 'ruined', smoke: [3, 90], breach: NORTH }, ruined: { burnt: 0.6, walls: true, is: 'ruined', breach: NORTH } },
  'heeth-tower': { burning: { ...torched, smoke: [2, 50] }, burnt: gutted },
  caemlyn: { burning: { burnt: 0.15, walls: true, smoke: [3, 260] }, lost: { burnt: 0.6, walls: true, is: 'ruined', smoke: [3, 260], breach: NORTHWEST }, ruined: { burnt: 0.6, walls: true, is: 'ruined', breach: NORTHWEST } },
  'natrins-barrow': { gone: { is: 'destroyed' } },
  chachin: { rubble: { burnt: 0.95, is: 'destroyed' } },
  'fal-dara': { burning: torched, burnt: gutted }, 'fal-moran': { burning: torched, burnt: gutted }, 'ankor-dail': { burning: torched, burnt: gutted },
  'al-seen-farm': { empty: { is: 'abandoned' } },
  medo: { burning: { ...torched, smoke: [1, 40] }, burnt: gutted },
};
/** Country that an army has burned its way through, along a line from one place to another: how many miles to either side, and the
 *  share of its farms and villages that went. Both are ours, and so are the lines. */
export const RAVAGED: readonly { id: string; line: readonly [from: string, to: string]; from: XY; to: XY; miles: number; fate: Fate }[] = [
  { id: 'farms-shaido', line: ['selean', 'cairhien-city'], from: [683, -136.1], to: [246.9, -303.1], miles: 45, fate: { ...gutted, burnt: 0.65 } },
  { id: 'farms-shienar', line: ['fal-dara', 'fal-moran'], from: [595.9, 665.8], to: [536.3, 575], miles: 55, fate: { ...gutted, burnt: 0.85 } },
];
function fromLine([x, y]: XY, [ax, ay]: XY, [bx, by]: XY): number {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(ax + dx * t - x, ay + dy * t - y);
}
/** What has become of the farms and villages at a point, if an army came through. Fewer burned towards the edges of its way. */
export function ravagedAt(at: XY, now?: When): Fate | null {
  for (const { id, from, to, miles, fate } of RAVAGED) {
    if (stateOf(id, now) !== 'burnt') continue;
    const far = fromLine(at, from, to) / miles;
    if (far < 1) return { ...fate, burnt: fate.burnt! * Math.min(1, 2 * (1 - far)) };
  }
  return null;
}
/** What the story has made of a place, or of a square of open country, in one word: it is laid out anew when this changes. */
export const lookAt = ({ id, type, pos }: Pick<Place, 'id' | 'type' | 'pos'>, now: When): string => (isSignalTower(id) ? (hasFallen(id, now) ? 'fallen' : '') : type === 'country' ? (ravagedAt(pos, now) ? 'burnt' : '') : lookOf(id, now));
const WHOLE: Fate = {}, ASHES: Fate = { burnt: 1, is: 'destroyed' };
export function fateOf(place: string, now?: When): Fate {
  const is = stateOf(place, now);
  return FATES[place]?.[is] ?? (is === 'burnt' ? ASHES : WHOLE);
}
/** What a place is at a date: inhabited, abandoned and so on. */
export const statusOf = (p: Pick<Place, 'id' | 'status'>, now?: When): Place['status'] => fateOf(p.id, now).is ?? p.status;
/** How likely a house burns, by where it stands from the middle of town: x east and z south, in parts of the town's radius. `off`: how far from its chief square. */
export function burnsAt({ burnt = 0, where }: Fate, [x, z]: XY, off = Infinity): number {
  if (where === 'south') return z > 0.02 + 0.1 * Math.sin(x * 7) ? burnt : 0;
  return where === 'square' && off > 0.04 ? 0 : burnt;
}
/** Great halls, keeps, walls and gates that outlast the fire, or of which no book says that they burned. */
const OUTLASTS = new Set(['fal-dara-keep', 'malden-fortress', 'heeth-tower', 'royal-palace-caemlyn', 'aesdaishar-palace', 'maradon-hill-fort', 'maradon-avenue']), STURDY = /gate|wall|bridge|dock|signal-tower/;
/** Has a named building burned with its town? `chance` is its own, 0 to 1. */
export const burnsWith = (building: string, place: string, now: When | undefined, chance: number): Fate | null => {
  const fate = fateOf(place, now);
  return !OUTLASTS.has(building) && !STURDY.test(building) && !fate.where && chance < (fate.burnt ?? 0) ? fate : null;
};
/** Places that have to be looked at for smoke. */
export const SMOKING = Object.keys(FATES).filter((id) => Object.values(FATES[id]).some((f) => f?.smoke));
/** Every state a place can be in here, for the tests. */
export const fates = FATES;
