import { expect, it } from 'vitest';
import { Biome, type Ctx } from '../../contracts';
import { SUMMER, type Weather } from '../../core/season';
import { at } from '../../story/when';
import { beastOf } from '../../kits/beasts/list';
import { living } from '../../kits/beasts/living';
import { seeded } from '../settlements/random';
import { birdOf, wingAt, type Way } from './air';
import { beside } from './fields';
import { gather, live } from './mind';
import { CELL, dwellers, WILD, type Site } from './wild';

const wood: Site = { biome: Biome.Forest, trees: 0.7, ft: 600, sea: false, pos: [-1200, -500], now: at('TGH', 5), weather: SUMMER, dark: false }, share = (beast: string, s: Partial<Site> = {}) => WILD.filter((w) => w.beast === beast).reduce((n, w) => n + w.share({ ...wood, ...s }), 0);
it('knows each animal and all that it is to do', () => {
  for (const w of WILD) { const gaits = beastOf(w.beast).gaits.map((g) => g.id); for (const g of [...Object.keys({ ...w.day, ...w.night }), ...(w.shy ? [w.shy[1]] : []), ...(w.air ? ['fly', 'glide'] : [])]) if (g !== 'stand') expect(gaits, w.beast).toContain(g); }
});
it('follows the story: a silent first winter with wolves, and no wolves in the last book', () => {
  const winter: Partial<Site> = { now: at('EotW', 1), weather: { ...SUMMER, dead: 1, bare: 1 } as Weather };
  for (const b of ['hind', 'hare', 'fox', 'hawk']) expect(share(b, winter), b).toBeLessThan(share(b) * 0.3);
  for (const b of ['wolf', 'raven', 'bear']) expect(share(b, winter), b).toBeGreaterThan(share(b) * 1.5);
  expect(share('wolf', { now: at('AMoL', 1) })).toBe(0);
  expect(share('wild-goat')).toBe(0); expect(share('wild-goat', { biome: Biome.Desert, pos: [1200, 0] })).toBeGreaterThan(0);
  expect(share('owl')).toBe(0); expect(share('owl', { dark: true })).toBeGreaterThan(0);
  expect(share('gull')).toBe(0); expect(share('gull', { sea: true })).toBeGreaterThan(0.2);
});
const land = (over: object = {}) => ({ terrain: { elevFt: () => 600, cover: () => ({ biome: Biome.Forest, trees: 0.6, tilled: 0, shore: 8, ...over }) }, world: { places: [], lines: [], meta: { xMin: -11000, xMax: 11000 } } }) as unknown as Ctx;
it('leaves most squares empty, has the same animals there every time, and none on fields', () => {
  const ctx = land(), count = (c: Ctx) => { let n = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) if (dwellers(c, i, j, at('TGH', 5), false)!.some((l) => !l.home.air)) n++; return n / 1600; };
  expect(count(ctx)).toBeGreaterThan(0.12); expect(count(ctx)).toBeLessThan(0.45);
  expect(count(land({ tilled: 0.5 }))).toBe(0);
  const plain = (l: ReturnType<typeof dwellers>) => l!.map(({ pos, seed, home }) => [pos, seed, home.beast, home.many]);
  for (let i = 0; i < 30; i++) { const a = dwellers(ctx, i, 3, at('TGH', 5), false); expect(plain(a)).toEqual(plain(dwellers(ctx, i, 3, at('TGH', 5), false))); for (const l of a!) { expect(l.pos[0]).toBeGreaterThan(i * CELL); expect(l.pos[0]).toBeLessThan((i + 1) * CELL); } }
  expect(dwellers({ ...ctx, terrain: { elevFt: () => 0, cover: () => null } } as unknown as Ctx, 0, 0, at('TGH', 5), false)).toBeNull();
});
it('makes deer run from somebody who comes close, and settle again', () => {
  const w = WILD.find((q) => q.beast === 'hind')!, { acts } = living(beastOf('hind'), [...Object.keys({ ...w.day, ...w.night }), w.shy![1]]), rng = seeded(4), patch = { spot: (r: () => number) => [r() * 60 - 30, r() * 60 - 30] as const, free: (x: number, z: number) => Math.hypot(x, z) < 700 };
  const h = gather(5, { patch, gap: w.gap!, habits: w.day!, night: w.night!, acts, rng, shy: w.shy }), eye = { x: 0, z: 60, up: 6 }, fastest = (acts.gallop.round.stride / acts.gallop.round.seconds) * 1.1;
  for (let s = 0; s < 100; s++) live(h, 0.05);
  for (const a of h.animals) expect(a.bolt).toBeFalsy();
  for (let s = 0; s < 40 * 20; s++) { const was = h.animals.map((a) => [a.x, a.z]); live(h, 0.05, false, eye); h.animals.forEach((a, i) => expect(Math.hypot(a.x - was[i][0], a.z - was[i][1])).toBeLessThan(fastest * 0.05)); }
  for (const a of h.animals) { expect(Math.hypot(a.x - eye.x, a.z - eye.z)).toBeGreaterThan(w.shy![0]); expect(a.bolt).toBeFalsy(); }
});
it.each<[Way, string]>([['soar', 'hawk'], ['wheel', 'gull'], ['flock', 'raven']])('has birds that %s fly on without a jump, the way they look', (way, beast) => {
  const { acts: { fly, glide } } = living(beastOf(beast), ['fly', 'glide']), rng = seeded(8);
  for (let n = 0; n < 6; n++) { const b = birdOf(rng); let was = wingAt({ way, up: [60, 90] }, b, 0, fly.round, glide.round); for (let t = 0.05; t < 60; t += 0.05) { const w = wingAt({ way, up: [60, 90] }, b, t, fly.round, glide.round), dx = w.x - was.x, dz = w.z - was.z; expect(Math.hypot(dx, dz)).toBeLessThan(3.5); expect(Math.hypot(dx, dz)).toBeGreaterThan(0.2); expect(Math.cos(Math.atan2(dx, dz) - w.yaw)).toBeGreaterThan(0.8); expect(w.up).toBeGreaterThan(40); expect(w.beat).toBeLessThan(1); was = w; } }
});
it('has lambs with the ewes in spring, and now and then a dog', () => {
  const flock = (seed: number) => Array.from({ length: 10 }, (_, i) => ({ kind: 'sheep' as const, x: 7.5 + (i * 6) / 6000, y: 7.5, ft: 300, turn: 0, size: 1, seed: seed + i / 100 })), kinds = (s: number, now: number) => beside(flock(s), now).map((l) => l.home.beast);
  const spring = [0.11, 0.23, 0.37, 0.52, 0.68, 0.83].map((s) => kinds(s, at('EotW', 53))), winter = [0.11, 0.23, 0.37, 0.52, 0.68, 0.83].map((s) => kinds(s, at('EotW', 1)));
  for (const k of spring) expect(k).toContain('lamb'); for (const k of winter) expect(k).not.toContain('lamb');
  const dogs = winter.filter((k) => k.includes('sheepdog')).length; expect(dogs).toBeGreaterThan(0); expect(dogs).toBeLessThan(6);
  expect(beside(flock(0.2).map((g) => ({ ...g, kind: 'cow' as const })), at('EotW', 53))).toEqual([]);
});
