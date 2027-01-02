import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StoryDate } from './date';
import { keepDate } from './kept';
import { at, START } from './when';

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
});
afterEach(() => { vi.unstubAllGlobals(); });
const visit = (upTo: string | null) => { const s = new StoryDate(() => upTo); keepDate(s); return s; };

it('opens at the date of the last visit', () => {
  const s = visit('CoT');
  expect(s.now).toBe(START);
  for (const when of [at('EotW', 52), at('TGH', 'prologue'), at('CoT', 'epilogue')]) {
    s.set(when);
    expect(visit('CoT').now).toBe(when);
  }
});
it('keeps where time was sent, and not what it passes on the way', () => {
  const s = visit('TGH');
  s.glide(at('TGH', 9), 1);
  s.step(0.5);
  expect(visit('TGH').now).toBe(START);
  while (!s.settled) s.step(0.1);
  expect(visit('TGH').now).toBe(at('TGH', 9));
});
it('never opens past the last opened book', () => {
  visit('TGH').set(at('TGH', 9));
  expect(visit('EotW').now).toBe(at('EotW', 53));
  expect(visit(null).now).toBe(START);
});
it('opens at the beginning if what was kept makes no sense, or storage is blocked', () => {
  for (const v of ['', 'TGH', 'TGH x', 'NS 3', 'TGH 999']) { kept.set('wot-map:story-date', v); expect(visit('AMoL').now, v).toBe(START); }
  const no = () => { throw new Error('blocked'); };
  vi.stubGlobal('localStorage', { getItem: no, setItem: no });
  const s = visit('TGH');
  s.set(at('TGH', 9));
  expect(s.now).toBe(at('TGH', 9));
});
