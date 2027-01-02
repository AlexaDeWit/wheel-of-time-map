// Who has a place of their own at the Black Tower, and in which chapters: at the farm, at drill, on the wall, and at work in the Craft Town.
// How many there are is ours, unless the book counts them.
import { at, type When } from '../../story/when';
import { guardPosts, HIGH, on, WALK } from '../settlements/black-tower-ground';
import { seeded } from '../settlements/random';
import type { Gathering } from './gatherings';
import { spot, type Does, type Walker } from './rounds';

const HERE = 'black-tower', Q = Math.PI / 2;
type One = readonly [look: string, does: Does, x: number, z: number, /** The turn of what they face, as buildings have it: 0 looks south. */ turn: number];
/** So many people, each at a spot, all in sight at once. */
function group(from: When, until: When, all: readonly One[], up = 0): Gathering {
  const x = all.reduce((s, o) => s + o[2], 0) / all.length, z = all.reduce((s, o) => s + o[3], 0) / all.length;
  return { x, z, from, until, up, make(solid, seed) {
    const rng = seeded(seed);
    return all.map(([look, does, px, pz, turn]): Walker => ({ loop: spot(px, pz), from: 0, go: 0, yaw: -turn + (rng() - 0.5) * 0.12, does, order: up ? 0 : 0.14 + 0.5 * rng(), seed: Math.floor(rng() * 1e6), as: [HERE, look] }))
      .filter(({ loop: { at: [px, pz] } }) => up || !solid(px, pz, 0.9));
  } };
}
/** In ranks: `files` abreast, `ranks` deep, so many feet apart, in front of (u, v) of a building and all facing `turn` of it. */
function ranks(from: When, until: When, id: string, n: number, [u, v]: readonly [number, number], files: number, deep: number, apart: number, turn: number, who: (i: number, rank: number) => readonly [look: string, does: Does]): Gathering {
  const to = on(id, n), c = Math.cos(turn), s = Math.sin(turn);
  return group(from, until, Array.from({ length: files * deep }, (_, k): One => { const i = (k % files) - (files - 1) / 2, j = Math.floor(k / files) * apart; return [...who(k, Math.floor(k / files)), ...to(u + i * apart * c + j * s, v + i * apart * s - j * c), to.turn + turn]; }));
}
/** Those who stand here and there by a building, in its own feet. */
const by = (from: When, until: When, id: string, all: readonly (readonly [look: string, does: Does, u: number, v: number, turn: number])[]): Gathering => { const to = on(id); return group(from, until, all.map(([look, does, u, v, turn]): One => [look, does, ...to(u, v), to.turn + turn])); };

const FARM = at('LoC', 3), NAMED = at('LoC', 42), WINTER = at('WH', 0), GATED = at('KoD', 'epilogue'), FOUNDED = at('ToM', 46), WATCHED = at('ToM', 53), UNDER = at('AMoL', 4), OVER = at('AMoL', 15), END = Infinity;
const GROUNDS = 'black-tower-training';

export const blackTower: readonly Gathering[] = [
  // Twenty-seven men, six women and about a dozen children are on the farm when it begins (LoC 3). Some of them are indoors.
  group(FARM, NAMED, Array.from({ length: 19 }, (_, i): One => ['pupil', i % 5 ? 'listen' : 'stand', 58 + (i % 7) * 5.2 + (i % 3), 92 + Math.floor(i / 7) * 5.5, Math.PI + (i % 7 - 3) * 0.08])),
  group(FARM, NAMED, [['wife', 'talk', 10, 10, -Q], ['wife', 'listen', 13.5, 10.4, Q], ['carrier', 'hold', -24, 2, 0.6], ['wife', 'stand', -52, 2, 2.6], ['child', 'stand', 24, 30, 2], ['child', 'stand', 17, 31, 4.6], ['child', 'stand', 22, 35, 5.6], ['child', 'stand', -38, 20, 1], ['child', 'stand', -41, 23, 3.6], ['child', 'stand', -8, 48, 0.4]]),
  // Weeks later there are over a hundred, most of them in black. They learn the sword in a line, and stand before the stone to hear their names (LoC 42).
  group(NAMED, WINTER, Array.from({ length: 56 }, (_, i): One => [i % 9 === 4 ? 'pupil' : i % 14 === 6 ? 'old-soldier' : 'soldier', i % 4 ? 'stand' : 'listen', (i % 14 - 6.5) * 4.6, 82 - Math.floor(i / 14) * 5, 0])),
  group(NAMED, WINTER, [...Array.from({ length: 14 }, (_, i): One => ['swordsman', 'drill', -62 + i * 9, -92, 0]), ['old-soldier', 'stand', -4, -78, Math.PI]]),
  group(NAMED, WINTER, [['wife', 'talk', -96, 6, Q], ['wife', 'listen', -100, 6.6, -Q], ['carrier', 'hold', -76, 10, 0.4], ['wife', 'stand', -130, 20, 3], ['child', 'stand', -84, 34, 1], ['child', 'stand', -87, 37, 3.6], ['child', 'stand', -81, 38, 5], ['child', 'stand', -110, 42, 2]]),

  // From the first winter on a company is drawn up before its barracks, and others are at drill (WH prologue).
  ranks(WINTER, END, 'black-tower-barracks', 2, [-72, 4], 12, 4, 4.4, Math.PI, (i) => [i % 17 === 8 ? 'old-soldier' : 'soldier', 'stand']), by(WINTER, END, 'black-tower-barracks', [['ashaman', 'listen', -72, -44, 0]]),
  ...[-290, -130].flatMap((x, k) => [ranks(WINTER, END, GROUNDS, 0, [x, 96], 6, 3, 15, 0, () => ['swordsman', 'drill']), by(WINTER, END, GROUNDS, [['dedicated', 'stand', x + (k ? 22 : -14), 116, Math.PI], ['old-soldier', 'listen', x + 30, 124, Math.PI - 0.3]])]),
  by(WINTER, END, GROUNDS, [...Array.from({ length: 7 }, (_, i) => ['archer', 'draw', 150 + i * 24, 46, Math.PI] as const), ['dedicated', 'stand', 196, 62, Math.PI], ...Array.from({ length: 14 }, (_, i) => ['soldier', i % 3 ? 'listen' : 'stand', 20 + 51 * Math.sin(i * 0.33 - 2.1), 60 + 51 * Math.cos(i * 0.33 - 2.1), -(i * 0.33 - 2.1) + Math.PI] as const)]),
  // Men who belong to Logain wait outside his house, and sisters keep to their own door (WH prologue).
  by(WINTER, GATED, 'logains-house', [['ashaman', 'talk', -14, 26, -0.9], ['dedicated', 'listen', -17, 29, 2.2], ['dedicated', 'stand', -8, 27, 0], ['soldier', 'stand', 12, 27, 0.2], ['ashaman', 'stand', 18, 31, 1.2], ['dedicated', 'listen', 22, 29, -1.8], ['soldier', 'stand', 5, 30, 0], ['dedicated', 'stand', -24, 34, 0.4]]),
  by(WINTER, FOUNDED, 'black-tower-dormitory', [['captive', 'stand', -22, 24, 0.4], ['captive', 'listen', -25, 27, 2.4], ['captive', 'stand', 30, 30, 0], ['soldier', 'stand', 9, 20, 0], ['soldier', 'stand', -6, 20, 0]]),
  by(WINTER, END, 'black-tower-storehouse', [['carrier', 'hold', 18, 34, 2.8], ['wife', 'talk', 22, 36, 0.6], ['dedicated', 'stand', -20, 20, 0]]),
  // Masons, smiths, sawyers and carters at work.
  by(WINTER, END, 'craft-town-masons', [['mason', 'hammer', 0, 13, Math.PI], ['mason', 'hammer', 18, 25, Math.PI], ['mason', 'hammer', -18, 27, Math.PI], ['mason', 'stand', 50, 14, Q], ['dedicated', 'stand', 54, 24, 0.8], ['mason', 'talk', -44, 2, Q], ['mason', 'listen', -40, 2.4, -Q]]),
  by(WINTER, END, 'craft-town-smithy', [['mason', 'hammer', 21, -4, Math.PI], ['mason', 'hammer', 31, -2.6, Math.PI]]),
  by(WINTER, END, 'craft-town-carpenters', [['mason', 'stand', 0, 16, 0.2], ['mason', 'hammer', 42, -40, Math.PI], ['mason', 'talk', 20, 22, 0.8], ['mason', 'listen', 23, 24, -2.2]]),
  by(WINTER, END, 'craft-town-shops', [['wife', 'talk', -25, 15, 0.3], ['dedicated', 'listen', -24, 18.5, Math.PI]]),
  by(WINTER, END, 'craft-town-fountain', [['wife', 'talk', 14, 12, 0.6], ['carrier', 'hold', 17, 15, 2.6], ['child', 'stand', -12, 15, 0.3], ['child', 'stand', -15, 18, 2.9], ['child', 'stand', -10, 19, 4.4]]),
  // Two on every guard post of the wall, all day and all night (ToM 53).
  ...guardPosts().flatMap(({ x, z, turn }) => [WATCHED, at('AMoL', 3)].map((from, k) => group(from, k ? END : at('AMoL', 3), [-2, 2].map((u): One => ['dedicated', 'guard', x + u * Math.cos(turn), z + u * Math.sin(turn), turn + Math.PI]), (k ? HIGH.walled : HIGH.founded) * WALK))),
  // Guards at the foundations, by night above all (AMoL 4).
  by(UNDER, OVER, 'black-tower-foundations', [['dedicated', 'stand', -12, 126, 0], ['dedicated', 'talk', -48, 138, 0.9], ['ashaman', 'listen', -44.6, 140, -2.2]]),
];
