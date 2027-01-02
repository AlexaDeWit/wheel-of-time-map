// Every yarn on the loom. Each ground has two dyes that the weave alternates between.
import { Biome, type Dye, type Role, type StylePack } from '../../contracts';
import type { Herb } from '../../trees/herbs';
import type { Species } from '../../trees/species';

type Dyes = readonly [light: string, dark: string];

export const ground: Record<Biome, Dyes> = {
  [Biome.Ocean]: ['#26597f', '#1b3f69'], [Biome.Shallows]: ['#34788f', '#265f82'], [Biome.Lake]: ['#2f6a8e', '#234f79'],
  [Biome.Beach]: ['#e8b95c', '#d8a24c'], [Biome.Farmland]: ['#d3a146', '#7d8a40'], [Biome.Grassland]: ['#74843f', '#5a7038'],
  [Biome.Forest]: ['#2b5a45', '#1d4439'], [Biome.Conifer]: ['#2a5250', '#1b3b42'], [Biome.Jungle]: ['#2f6b3a', '#1f4c33'],
  [Biome.Swamp]: ['#5f6a3c', '#3c5344'], [Biome.Hills]: ['#8f7a43', '#746a3c'], [Biome.Rock]: ['#9a5f50', '#623647'],
  [Biome.Snow]: ['#f2e4c5', '#cdc7cd'], [Biome.Desert]: ['#dc9a55', '#c67d46'], [Biome.Steppe]: ['#bd9a51', '#a08443'],
  [Biome.Blight]: ['#76692f', '#51432f'], [Biome.BlastedLands]: ['#5d5358', '#3b333d'], [Biome.Drowned]: ['#45695a', '#2f4d50'],
  [Biome.City]: ['#c79e70', '#ae8359'], [Biome.Ice]: ['#dfe3e0', '#b4c0d0'],
};

/** Buildings, trees and landmarks. An instance without a tint wears the second dye `share` of the time. */
export const roles: Record<Role, { dyes: Dyes; share: number }> = {
  wall: { dyes: ['#f5e6c4', '#e0bf8c'], share: 0.35 }, roof: { dyes: ['#b32e2b', '#295975'], share: 0.35 },
  stone: { dyes: ['#c9ad8d', '#b0957f'], share: 0.4 }, whitestone: { dyes: ['#fff5db', '#f6e6c8'], share: 0.3 },
  wood: { dyes: ['#7d4632', '#5f3329'], share: 0.4 }, metal: { dyes: ['#dfa941', '#b98a45'], share: 0.3 },
  glow: { dyes: ['#ffcf6b', '#ff9b45'], share: 0.3 }, trunk: { dyes: ['#5a2c24', '#4a2a2b'], share: 0.4 },
  leaf: { dyes: ['#265c45', '#668038'], share: 0.4 }, road: { dyes: ['#e6c280', '#d3a868'], share: 0.4 },
  sail: { dyes: ['#fff0d2', '#e8b95c'], share: 0.25 }, blighted: { dyes: ['#5a4030', '#40283a'], share: 0.4 },
  crystal: { dyes: ['#ffffff', '#ffffff'], share: 0 }, // it takes its colours from `through`
};

/** Banners: the strongest yarn on the loom, so that they show over a whole city. */
export const banners: Record<Dye, string> = {
  red: '#b8201f', blue: '#2b5aa6', navy: '#1d3270', sky: '#5b9bcf', green: '#17603a', pale: '#a9c98c', gold: '#f0b429', white: '#fff3dc', silver: '#d5dee8', black: '#1d1822',
};

/** Trees: most of a kind, some of it, and its bark. The woods seen from above wear ground[Forest] and ground[Conifer], so these keep close to them. */
export const trees: Record<Species, readonly [leaves: string, others: string, bark: string]> = {
  oak: ['#4f8444', '#6f8f3e', '#644d3e'], leatherleaf: ['#2f7350', '#3f8048', '#6e5141'], pine: ['#3f7d58', '#568846', '#875e49'], fir: ['#2f6a58', '#3d785c', '#564137'],
  ash: ['#6f9646', '#8a9f42', '#7e6f5d'], paperbark: ['#9cac4c', '#b9ad4c', '#f5e8cc'], sourgum: ['#668a42', '#b5783c', '#5a4439'], willow: ['#9db05a', '#869f54', '#634f40'],
  olive: ['#8f9d6c', '#7c8e62', '#716153'], cypress: ['#5f8a5a', '#75904f', '#786353'], fruit: ['#70994a', '#8ba648', '#634c3d'], jungle: ['#3a8748', '#5a9640', '#8a7a62'],
  scrub: ['#9a944c', '#b29a50', '#624c3e'], blighted: ['#a3963c', '#8a7a3a', '#4a3b30'], clawing: ['#8f2f35', '#77693a', '#3d3130'], 'ancient-oak': ['#4f8444', '#4f8444', '#6b5241'],
};

/** What grows round the trees. Close to the ground it stands on, so that it ends in the distance without a line. */
export const herbs: Record<Herb, readonly [blades: string, others: string, accent: string]> = {
  grass: ['#7f9144', '#6b823c', '#c9a94e'], tallgrass: ['#a79a4c', '#c0a552', '#dcc06a'], flowers: ['#7a8f42', '#6f873e', '#f3e3b4'], fern: ['#4f8a4a', '#6d9644', '#5a4a34'],
  bramble: ['#3c6a42', '#55763c', '#5c3038'], bush: ['#4f7f40', '#7a8a3c', '#5a4439'], reeds: ['#8f9a50', '#a89a52', '#7a5230'], leaves: ['#6a5638', '#54603a', '#8a5a34'],
  corn: ['#cba248', '#bd9f54', '#e2bd66'], tabac: ['#55823f', '#476f3a', '#d9a3a0'], greens: ['#6b9048', '#577a3f', '#a4b45c'],
  peppers: ['#5c7f3e', '#6d8a42', '#c0432f'], vine: ['#64863c', '#7c8c40', '#6b4a34'], flax: ['#7f9458', '#6f8a58', '#7f9ccb'],
};
/** The Blight's sickness: blotches of yellow and black, streaked livid red like blood poisoning, and pale things that swell (EotW 48). */
export const pox = { yellow: '#b9a03a', black: '#211820', livid: '#a3343a', bruise: '#5d3a56', wax: '#d3c7a0', crown: '#857a35', under: '#4c3137', reek: '#9a8f52' } as const;
export const blight = { blade: '#8d8a45', sawleaf: '#7c5a35', leaf: '#6f7434', yellow: '#c4a93c', black: '#2a1f28', bloom: '#d9cda6', heart: '#a3404a', vine: '#5b3f38', light: '#a9d957', blue: '#9fc0e8', red: '#e07a62', stone: '#857c82', gleam: '#3a8a80' } as const;
/** The Blasted Lands: bare gray rock, with dust over it and cracks through it (AMoL 34, 35 and 37). */
export const blasted = { dust: '#7b7073', crack: '#191219' } as const;
/** Inside Shayol Ghul: its rock from the dark to where its own light is palest, the lake from crust to white heat, and the streaks of its sky. */
export const pit = {
  rock: ['#231b22', '#3d3138', '#5d4e52', '#85746f', '#b3a08f'], seam: '#8a5a3c', heat: '#e06a34',
  lake: ['#1c1013', '#4a1716', '#96291b', '#d4552a', '#f29a3e', '#ffdc84'],
  sky: ['#120b12', '#8f1f1c', '#d8a02c', '#c4411f', '#2a141a', '#e9c25a'], dark: '#040306', thread: '#a9977f',
} as const;
/** Under the Green Man's hill: white walls with flecks of many colours, a floor like oiled slate, living rock, and crystals in a light like a late afternoon's. The pool goes from its shore to its depths. */
export const cavern = {
  wall: ['#a9a097', '#d3cabb', '#f4eddd'], flecks: ['#c2563f', '#d99a35', '#4f8f63', '#3f78a8', '#7a5499', '#c8688a', '#e8d27a', '#3f9a97'], slate: '#4b525c', sheen: '#c9cdd0',
  rock: ['#2b211d', '#4d3c31', '#7b6048', '#b08a5f', '#dfb97f'],
  crystal: [['#8d6c48', '#f2cf8a', '#fff4d2'], ['#8a5a4c', '#efab84', '#ffe6cf'], ['#68727f', '#b9cfdc', '#f3fbff'], ['#6b3a26', '#b9683a', '#f5b45c']], dull: '#6f665e',
  pool: ['#b6d3cd', '#6fa6ad', '#3d7288', '#234a66', '#122a45', '#081327'], glint: '#ffe9b8',
} as const;
/** The sky over Shayol Ghul, from the horizon up: gray cloud on cloud, and what its light does to every dye. */
export const storm = { sheets: ['#7b6a68', '#554b56', '#6c6270', '#3f3743', '#574d5c', '#2b2530'], light: '#a19aaa', cloud: '#443c49' } as const;

export const sky = ['#edc278', '#d98047', '#ad4545', '#702b4f', '#3b2454', '#21173d'] as const; // horizon to zenith, at dawn and dusk and from orbit
export const noonSky = ['#f4dfae', '#e3bd86', '#b9ab95', '#7596a0', '#477590', '#305879'] as const;
export const nightSky = ['#6a5a8c', '#54487c', '#40366a', '#302756', '#231c47', '#1a1538'] as const;
/** What the hour does to every dye: multipliers, not colours to see. */
export const hours = { night: '#8a93c8', low: '#ffb78c' } as const;
/** In a room: what comes in by the windows, and the light of fires and lamps. */
export const rooms = { day: '#fff6ea', lamp: '#ffc684' } as const;
/** The moon: the white Flame and the black Fang. */
export const moon = { flame: '#f6ecd6', fang: '#120d1f', rim: '#a79bb8' } as const;
/** Banks of fog. Rhuidean's has gray billows outside, and a pale, sharp blue within that is the only light there. `white` is for Falme's. `light` is what it does to every dye. */
export const fog = { billows: ['#bdb8ba', '#b1adb3', '#c8c2bf', '#a7a4ad'], under: '#9b98a4', white: '#f2eee6', edge: '#dcd4c8', shade: '#b4b0c0', glow: ['#a6cbee', '#b6d8f4', '#96bfe8', '#c6e2f8'], over: '#86b0e2', rim: '#e4f3fb', light: '#b9d0f2', gray: '#a5a2ab' } as const;
export const thread = {
  gold: '#e6b354', linen: '#e2cfa6', haze: '#cc7a4f', star: '#f2dba6',
  shade: '#75618f', // what shadow does to a dye: a multiplier, not a colour to see
  foam: '#94b8b8', plum: ['#8a5480', '#4b2f5a'], ember: '#f2732b', smoke: ['#99859c', '#705c7a'],
} as const;

/** What is seen in clear crystal, from straight down to straight up: the ground, the bright edge of the world and the sky. Then its
 *  sparks, and the heart of a piece that holds the One Power. */
export const through = ['#74869b', '#a2b6bf', '#f3e2bd', '#dcebe8', '#9cc6d0', '#5f97b8'] as const, sparks = { glint: '#fffaf0', heart: '#fff3cf', rim: '#f7d98a' } as const;

/** What grows in a field: two dyes for its strips. */
export const crops: StylePack['crops'] = {
  wheat: ['#d9a441', '#c48f38'], barley: ['#cbb45a', '#b39d4c'], oats: ['#c2b36c', '#a59a58'], fallow: ['#9d6844', '#84543a'], roots: ['#648647', '#516f3d'], hay: ['#9aa54a', '#84923f'], pasture: ['#7c9142', '#6b803b'],
  tabac: ['#4f7a3c', '#3d6236'], orchard: ['#75863f', '#627637'], olives: ['#a39a5c', '#8a8450'], vines: ['#8a6a45', '#5f7a3c'], peppers: ['#a8503a', '#5c7a3e'], flax: ['#6f86a8', '#6d8a5c'],
};
/** What stands in and round them. */
export const stock: StylePack['stock'] = {
  hedge: ['#49693a', '#5c7539', '#5a4439'], wall: ['#9c9384', '#a89a80', '#6f6a62'], rail: ['#8a6a48', '#7a5a3e', '#5f4733'], haycock: ['#cda64e', '#bd9a4c', '#a07f3e'],
};
/** What stands or runs between fields. */
export const between = { balk: '#7f9346', hedge: '#3f5a30', wall: '#9c9384', rail: '#7a5a3e', lane: '#a97f54' } as const;
