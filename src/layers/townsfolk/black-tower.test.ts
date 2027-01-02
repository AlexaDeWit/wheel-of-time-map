import { describe, expect, it } from 'vitest';
import folk from '../../people/folk/black-tower';
import { at, type When } from '../../story/when';
import { CRAFT } from '../settlements/black-tower-ground';
import { planTown } from '../settlements/plan';
import { Walkable, walkSteps } from '../settlements/spot';
import { gatheringsAt } from './gatherings';
import { mixAt } from './who';

const DAYS = { farm: at('LoC', 3), named: at('LoC', 42), winter: at('WH', 0), founded: at('ToM', 46), watched: at('ToM', 53), walled: at('AMoL', 4) };
const place = { id: 'black-tower', name: '', type: 'fortress', culture: 'andoran', importance: 2, status: 'inhabited', region: null, pos: [0, 0] } as never;
const all = (now: When) => gatheringsAt('black-tower', now);
const drain = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };

describe('the people of the Black Tower', () => {
  it('are in looks that can do what they do there', () => {
    const DOES: Record<string, string> = { listen: 'listen', stand: 'stand', talk: 'talk', drill: 'drill', draw: 'draw', guard: 'guard', hold: 'hold', hammer: 'hammer' };
    for (const now of Object.values(DAYS)) for (const g of all(now)) for (const w of g.make(() => false, 3)) {
      const look = folk.looks.find((l) => l.id === w.as![1]);
      expect(look, w.as![1]).toBeDefined();
      expect([...look!.moves, ...(look!.moves.includes('proud') ? ['stand'] : [])], `${w.as![1]} ${w.does}`).toContain(DOES[w.does]);
    }
    for (const now of Object.values(DAYS)) for (const [x, z] of [[0, 0], CRAFT]) for (const look of Object.keys(mixAt('black-tower', now, x, z)!)) expect(folk.looks.some((l) => l.id === look), look).toBe(true);
  });
  it.each(Object.entries(DAYS))('have room where they stand (%s)', (_, now) => {
    const walk = new Walkable(drain(walkSteps(planTown(place, { roads: [], blocked: () => false, now }))));
    for (const g of all(now)) { if (g.up) continue; const free = g.make(() => false, 3), kept = g.make((x, z, room) => walk.solid(x, z, room), 3); expect(free.filter((w) => !kept.some((k) => k.seed === w.seed && k.loop.at[0] === w.loop.at[0])).map((w) => `${w.as![1]} at ${w.loop.at[0].toFixed(0)}, ${w.loop.at[1].toFixed(0)}`)).toEqual([]); }
  });
  it('keep watch on the wall from ToM 53, two to a post', () => {
    const wall = (now: When) => all(now).filter((g) => g.up);
    expect(wall(DAYS.founded)).toEqual([]);
    expect(wall(DAYS.watched).length).toBeGreaterThan(600);
    expect(wall(DAYS.walled)[0].up).toBeGreaterThan(wall(DAYS.watched)[0].up!);
    expect(wall(DAYS.walled)[0].make(() => true, 1)).toHaveLength(2);
  });
});
