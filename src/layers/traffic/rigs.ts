// What the page has to know of each thing that rolls or rides, without its shape: see teams.ts.
import type { Dye } from '../../people/dyes';

/** The wagons of the Tuatha'an, each in paints of its own. The Mahdi's is the first. */
export const HOMES = ['home-a', 'home-b', 'home-c', 'home-d', 'home-e', 'home-f', 'home-g'] as const;
export const TEAMS = ['wagon', 'cart', 'rider', ...HOMES] as const;
export type Team = (typeof TEAMS)[number];
/** Feet: from end to end, and where the lantern hangs. */
const homes = <T>(v: T) => Object.fromEntries(HOMES.map((h) => [h, v])) as Record<(typeof HOMES)[number], T>;
export const LONG: Record<Team, number> = { wagon: 52, cart: 24, rider: 9, ...homes(29) };
export const LAMP: Record<Team, readonly [number, number]> = { wagon: [-5.6, 11.9], cart: [-0.1, 8.1], rider: [1.05, 8.4], ...homes([3.7, 9.3] as const) };
/** Feet from the hub of a wagon's wheel to its rim. A cart's is half as high again. All legs and wheels move by one angle, that
 *  of the wagon's wheel: see `moved` in wayfarers.ts. */
export const WHEEL = 2.2, CART = WHEEL * 1.5;
/** Paints that no land has, by the names of what people wear. They stand in a `Cut` after all the biomes. */
export const INKS = ['red', 'yellow', 'green', 'blue', 'sky', 'purple', 'rust', 'teal', 'rose', 'white'] as const satisfies readonly Dye[], INK = 200;
