// What the page has to know of each thing that rolls or rides, without its shape: see teams.ts.
import trade from '../../../world/trade.json';
import { DYES } from '../../people/dyes';
import { chance } from './rounds';
import type { Office, Trip } from './timetable';

/** The wagons of the Tuatha'an, each in paints of its own. The Mahdi's is the first. */
export const HOMES = ['home-a', 'home-b', 'home-c', 'home-d', 'home-e', 'home-f', 'home-g'] as const;
/** Riders by what they wear. Of the first two, each carries a lantern on a pole, as people do who ride through the Ways (TSR 27). */
export const RIDERS = ['rider', 'rider-b', 'rider-c', 'rider-d'] as const, BEARERS = 2;
export const TEAMS = ['wagon', 'cart', ...RIDERS, 'sheep', 'geese', 'peddler', ...HOMES] as const;
export type Team = (typeof TEAMS)[number];
/** What a rider looks like: always the same for the same seed. */
export const riderOf = (seed: number): Team => RIDERS[Math.min(RIDERS.length - 1, Math.floor(seed * RIDERS.length))];
const all = <K extends string, T>(names: readonly K[], v: T) => Object.fromEntries(names.map((h) => [h, v])) as Record<K, T>;
/** Feet from end to end. */
export const LONG: Record<Team, number> = { wagon: 52, cart: 24, ...all(RIDERS, 9), sheep: 24, geese: 15, peddler: 37, ...all(HOMES, 29) };
/** The hook that a lantern hangs from: feet forward, up and to the right. */
export const LAMP: Partial<Record<Team, readonly [number, number, number]>> = { wagon: [-5, 12.3, 0], cart: [0.5, 8.6, 0], rider: [2, 9.5, 0.72], 'rider-b': [2, 9.5, 0.72], peddler: [-1.6, 10.9, 0], ...all(HOMES, [3.7, 10, 0] as const) };
/** Feet from the hub of a wagon's wheel to its rim. A cart's is half as high again. All legs and wheels move by one angle, that
 *  of the wagon's wheel: see `moved` in wayfarers.ts. */
export const WHEEL = 2.2, CART = WHEEL * 1.5;
/** Paints that no land has, by the names of what people wear. They stand in a `Cut` after all the biomes. The first ten are those of the
 *  Tuatha'an's wagons. */
const BRIGHT = ['red', 'yellow', 'green', 'blue', 'sky', 'purple', 'rust', 'teal', 'rose', 'white'] as const;
export const INKS = [...BRIGHT, ...DYES.filter((d) => !(BRIGHT as readonly string[]).includes(d))], INK = 190;
/** Flocks on their way to market or pasture, with somebody behind them. They are at home by night. */
export const isFlock = (team: Team) => team === 'sheep' || team === 'geese';
/** What goes in a slot of the carts' timetable: mostly an ox-cart. */
export function cartOr({ slot, turn }: Trip, { seed }: Office): Team {
  const { sheep, geese, peddlers } = trade.busy.among, v = chance(slot * 3 + turn * 977, seed + 0.41);
  return v < sheep ? 'sheep' : v < sheep + geese ? 'geese' : v < sheep + geese + peddlers ? 'peddler' : 'cart';
}
