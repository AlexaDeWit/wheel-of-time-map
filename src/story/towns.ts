// What the story does to towns: how much of one has burned, whether anybody is left, and whether it still smokes. When each of
// these begins is in changes.ts, under the id of the place. The towns, their streets and their cards ask here.
import type { Place, XY } from '../contracts';
import { stateOf } from './changes';
import type { State, When } from './when';

export interface Fate {
  /** The share of its houses that fire has taken. */
  burnt?: number;
  /** Where they are, if not all over: the town's southern half, or round its square. Counted in parts of the town's radius. */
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
  whitebridge: { scarred: { burnt: 1, where: 'square', walls: true } },
  salidar: { lived: { is: 'inhabited' } },
  malden: { taken: { burnt: 0.95, where: 'south', walls: true, is: 'ruined' } },
  maradon: { emptied: { is: 'abandoned' }, breached: { is: 'abandoned', breach: NORTH }, burning: { burnt: 0.6, walls: true, is: 'ruined', smoke: [3, 90], breach: NORTH }, ruined: { burnt: 0.6, walls: true, is: 'ruined', breach: NORTH } },
  'heeth-tower': { burning: { ...torched, smoke: [2, 50] }, burnt: gutted },
  caemlyn: { burning: { burnt: 0.15, walls: true, smoke: [3, 260] }, lost: { burnt: 0.6, walls: true, is: 'ruined', smoke: [3, 260], breach: NORTHWEST }, ruined: { burnt: 0.6, walls: true, is: 'ruined', breach: NORTHWEST } },
  chachin: { rubble: { burnt: 0.95, is: 'destroyed' } },
  'fal-dara': { burning: torched, burnt: gutted }, 'fal-moran': { burning: torched, burnt: gutted }, 'ankor-dail': { burning: torched, burnt: gutted },
  medo: { burning: { ...torched, smoke: [1, 40] }, burnt: gutted },
};
const WHOLE: Fate = {}, ASHES: Fate = { burnt: 1, is: 'destroyed' };
export function fateOf(place: string, now?: When): Fate {
  const is = stateOf(place, now);
  return FATES[place]?.[is] ?? (is === 'burnt' ? ASHES : WHOLE);
}
/** What a place is at a date: inhabited, abandoned and so on. */
export const statusOf = (p: Pick<Place, 'id' | 'status'>, now?: When): Place['status'] => fateOf(p.id, now).is ?? p.status;
/** How likely a house burns, by where it stands from the middle of town: x east and z south, in parts of the town's radius. */
export function burnsAt({ burnt = 0, where }: Fate, [x, z]: XY): number {
  if (where === 'south') return z > 0.02 + 0.1 * Math.sin(x * 7) ? burnt : 0;
  return where === 'square' && Math.hypot(x, z) > 0.2 ? 0 : burnt;
}
/** Great halls, keeps, walls and gates that outlast the fire, or of which no book says that they burned. */
const OUTLASTS = new Set(['fal-dara-keep', 'malden-fortress', 'heeth-tower', 'royal-palace-caemlyn', 'aesdaishar-palace', 'maradon-hill-fort', 'maradon-avenue']), STURDY = /gate|wall|bridge|dock/;
/** Has a named building burned with its town? `chance` is its own, 0 to 1. */
export const burnsWith = (building: string, place: string, now: When | undefined, chance: number): Fate | null => {
  const fate = fateOf(place, now);
  return !OUTLASTS.has(building) && !STURDY.test(building) && !fate.where && chance < (fate.burnt ?? 0) ? fate : null;
};
/** Places that have to be looked at for smoke. */
export const SMOKING = Object.keys(FATES).filter((id) => Object.values(FATES[id]).some((f) => f?.smoke));
/** Every state a place can be in here, for the tests. */
export const fates = FATES;
