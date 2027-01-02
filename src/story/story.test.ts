import { expect, it } from 'vitest';
import { allKits } from '../kits/found';
import { raiseBuilding } from '../kits/plots';
import { burnt } from '../kits/burnt';
import places from '../../world/skeleton/places.json';
import eotw from '../../research/journeys/eye-of-the-world.json';
import { datesOf } from '../layers/journeys/books';
import { isNamed, lookOf, mayTell, stateOf, SUBJECTS, told } from './changes';
import { limitFor, placeOf, StoryDate } from './date';
import { ALL, at, CHAPTERS, dateOf, START, TOLD } from './when';

it('puts every chapter in one row', () => {
  expect(ALL[0]).toBe(START);
  expect([...ALL]).toEqual([...new Set(ALL)].sort((a, b) => a - b));
  expect(dateOf('NS', 3)).toBeNull();
  for (const [b, ch] of [['TSR', 'glossary'], ['TSR', 'prologue'], ['EotW', 'epilogue'], ['EotW', 54]] as const) expect(dateOf(b, ch)).toBeNull();
});
it('dates changes in order, at chapters that exist, on places of the map', () => {
  const ids = new Set((places as { id: string }[]).map((p) => p.id));
  for (const [id, s] of Object.entries(SUBJECTS)) {
    expect(ids, id).toContain(s.place);
    s.turns.forEach((t, i) => {
      expect(ALL, id).toContain(t.from);
      if (i) expect(t.from, id).toBeGreaterThan(s.turns[i - 1].from);
      if (t.basis === 'guess') expect(t.why, id).toBeTruthy(); else expect(t.src.length, id).toBeGreaterThan(0);
      for (const { book, ch } of t.src) expect(dateOf(book, ch), id).not.toBeNull();
      // Nobody may learn of it before the book that tells it.
      for (const { book } of t.src) expect(TOLD.indexOf(book as never), id).toBeLessThanOrEqual(Math.floor(t.from / 1000));
    });
  }
  expect(Object.keys(CHAPTERS)).toEqual([...TOLD]);
});
it('opens without the Fang, and lets it come and go', () => {
  const fang = (w: number) => stateOf('fang-winespring', w);
  expect([START, at('EotW', 6), at('EotW', 7), at('EotW', 13), at('EotW', 14)].map(fang)).toEqual(['gone', 'gone', 'as-drawn', 'as-drawn', 'gone']);
  expect(lookOf('emonds-field', START)).not.toBe(lookOf('emonds-field', at('EotW', 7)));
  expect(lookOf('tear-city', START)).toBe('');
});
it('says nothing of the Black Tower before its day', () => {
  expect(isNamed('black-tower', START)).toBe(false);
  expect(isNamed('black-tower', at('LoC', 42))).toBe(true);
  expect([at('LoC', 42), at('ToM', 57), at('AMoL', 49)].map((w) => mayTell('black-tower', w))).toEqual([false, false, true]);
  expect(mayTell('falme', START)).toBe(true);
  for (const t of told) if (t.when < at('LoC', 42)) expect(t.turn.what).not.toMatch(/Black Tower/);
});
it('never goes past the last opened book', () => {
  let open: string | null = null;
  const s = new StoryDate(() => open);
  s.set(at('AMoL', 5));
  expect(s.now).toBe(START);
  open = 'EotW';
  s.glide(at('TGH', 9), 1);
  let turned = 0;
  while (!s.settled) turned += s.step(0.1);
  expect(s.now).toBe(at('EotW', 53));
  expect(turned).toBeCloseTo(2);
  open = null;
  s.recheck();
  expect(s.now).toBe(START);
  expect(limitFor('NS')).toBe(at('CoT', 'epilogue')); // it goes back in time
});
it('moves between two dates with a traveller, also back', () => {
  const s = new StoryDate(() => 'AMoL'), seen: number[] = [];
  s.on((now) => seen.push(now));
  for (let t = 0; t <= 1; t += 0.05) s.between(at('EotW', 50), at('TGH', 3), t);
  s.between(at('EotW', 50), at('TGH', 3), 1);
  expect(seen).toEqual(ALL.slice(placeOf(at('EotW', 50)), placeOf(at('TGH', 3)) + 1));
  s.glide(START, 1);
  let turned = 0;
  while (!s.settled) turned += s.step(0.05);
  expect(s.now).toBe(START);
  expect(turned).toBeCloseTo(-2);
});
it('brings the sky back to its hour when a trip is cut short', () => {
  const cut: ((s: StoryDate) => void)[] = [(s) => s.set(START), (s) => s.glide(at('TGH', 5), 1), (s) => s.between(at('EotW', 50), at('TGH', 3), 0.5), (s) => s.recheck()];
  for (const end of cut) {
    const s = new StoryDate(() => 'AMoL');
    s.glide(at('TSR', 29), 1);
    let turned = 0;
    for (let i = 0; i < 4; i++) turned += s.step(0.1);
    expect(Math.abs(turned - Math.round(turned))).toBeGreaterThan(0.1);
    end(s);
    for (let i = 0; i < 40; i++) turned += s.step(0.1);
    expect(turned).toBeCloseTo(Math.round(turned));
    expect(s.step(0.1)).toBe(0);
  }
});
it('says at the opening nothing of what comes later', () => {
  for (const p of places as { id: string; look?: string }[]) expect(p.look ?? '', p.id).not.toMatch(/Seanchan (field|army|hold)|army holds|\b(TGH|TDR|TSR|TFoH|LoC|ACoS|TPoD|WH|CoT|KoD|TGS|ToM|AMoL)\b/);
});
it('leaves chimneys and low walls of a burned building', () => {
  for (const [id, s] of Object.entries(SUBJECTS)) if (s.turns.some((t) => t.is === 'burnt')) for (const kit of allKits) for (const b of kit.buildings) if (b.id === id) {
    const parts = burnt(raiseBuilding(kit, b));
    expect(parts.length, id).toBeGreaterThan(3);
    expect(parts.every((p) => [p.x, p.z, p.w, p.h, p.d, p.up, p.shade].every(Number.isFinite) && Math.min(p.w, p.h, p.d) > 0), id).toBe(true);
    expect(parts.filter((p) => !/chimney|tower/.test(p.shape) && p.up > 12 + Math.max(0, ...parts.filter((q) => q.shape.endsWith(':terrace')).map((q) => q.h))).map((p) => p.shape), id).toEqual([]);
  }
});
it('lets time pass along a road, and never run back', () => {
  for (const j of eotw.journeys) {
    const dates = datesOf(j.stops as never[]).flatMap((d) => d ?? []);
    expect(dates, j.id).toEqual([...dates].sort((a, b) => a - b));
  }
  const src = (...chs: number[]) => ({ src: chs.map((ch) => ({ book: 'EotW', ch })) });
  // The second stop is also recalled in chapter 40, and the third is told only by someone who looks back.
  expect(datesOf([src(1, 5), src(7, 40), src(2), src(12)])).toEqual([[1, 5], [7, 7], [7, 7], [12, 12]]);
  expect(datesOf([{ src: [{ book: 'NS', ch: 3 }] }])).toEqual([null]);
});
