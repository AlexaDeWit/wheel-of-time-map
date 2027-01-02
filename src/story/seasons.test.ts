import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { snowLineFt, SUMMER, uHere, uHereToo, weatherOver, type Patch } from '../core/season';
import { SUBJECTS } from './changes';
import { patchesOn, weatherOn } from './seasons';
import { ALL, at, START } from './when';

const posOf = (id: string) => (places as unknown as { id: string; pos: [number, number] }[]).find((p) => p.id === id)!.pos;
const over = (id: string, when: number) => weatherOver(weatherOn(when), posOf(id), patchesOn(when).map((p): Patch => ({ ...p, pos: posOf(p.place) })));

it('is summer where nobody sets a season, as in the gallery', () => {
  for (const u of [uHere, uHereToo]) expect(u.value.toArray()).toEqual([0, 0, 0, 0]);
});
it('opens in winter, and spring breaks at the end of the first book', () => {
  for (const id of ['emonds-field', 'baerlon', 'caemlyn', 'fal-dara']) expect(over(id, START).dead, id).toBeGreaterThan(0.99);
  expect(over('caemlyn', at('EotW', 52)).bare).toBeGreaterThan(0.99);
  expect(over('tear-city', START).dead).toBeLessThan(0.3);
  expect(weatherOn(at('EotW', 53))).toEqual(SUMMER);
});
it('goes dry, then snows in the north while it rains in the south', () => {
  const heat = at('LoC', 20), cold = at('WH', 7);
  for (const id of ['caemlyn', 'ebou-dar', 'cairhien-city', 'tanchico']) { expect(over(id, heat).dry, id).toBeGreaterThan(0.9); expect(over(id, heat).snow).toBe(0); }
  for (const id of ['caemlyn', 'tar-valon', 'cairhien-city', 'malden', 'so-habor']) expect(over(id, cold).snow, id).toBeGreaterThan(0.8);
  for (const id of ['ebou-dar', 'illian-city', 'tear-city', 'jurador']) expect(over(id, cold).snow, id).toBeLessThan(0.05);
  for (const id of ['caemlyn', 'illian-city']) { expect(over(id, cold).fall, id).toBeGreaterThan(0.9); expect(over(id, heat).fall, id).toBe(0); expect(over(id, START).fall, id).toBe(0); }
  expect(over('caemlyn', cold).dry).toBe(0);
  expect(over('caemlyn', at('KoD', 20))).toMatchObject({ dead: 0, snow: 0 });
});
it('brings snow far down the mountains in the long winter, and melts it back in the drought', () => {
  expect(over('manetheren-city', START).caps).toBeGreaterThan(0.5);
  expect(over('manetheren-city', at('EotW', 53)).caps).toBe(0);
  expect(over('manetheren-city', at('TDR', 2)).caps).toBeGreaterThan(0.4); // the heights hold their winter longer (TDR 1)
  expect(over('manetheren-city', at('LoC', 20))).toMatchObject({ caps: 0, snow: 0 });
  expect(over('manetheren-city', at('WH', 7)).caps).toBeGreaterThan(0.9);
  // The shader's two straight lines keep to the heights that the bake draws snow from.
  const baked = [...readFileSync('tools/bake/field.py', 'utf8').match(/^SNOWLINE = (.*)$/m)![1].matchAll(/\((\d+), (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  for (const [north, ft] of baked) if (north >= 15 && north <= 70) expect(Math.abs(snowLineFt(north * 60.9 - 3040) - ft), `${north}`).toBeLessThan(450);
});
it('clouds over before the Last Battle, but for the sky over Caemlyn and the grass at Merrilor', () => {
  expect(over('tar-valon', at('ToM', 40)).gloom).toBeGreaterThan(0.8);
  expect(over('caemlyn', at('ToM', 40)).gloom).toBe(0);
  expect(over('field-of-merrilor', at('AMoL', 10)).dead).toBe(0);
  expect(over('caemlyn', at('AMoL', 10)).dead).toBe(1);
  expect(over('tar-valon', at('AMoL', 49))).toMatchObject({ gloom: 0, dead: 1 });
});
it('thunders where the books have storms, and with the last clouds even where no rain falls', () => {
  const winter = at('WH', 15);
  for (const id of ['ebou-dar', 'illian-city', 'tear-city']) expect(over(id, winter), id).toMatchObject({ gale: 1, thunder: 1 });
  for (const id of ['caemlyn', 'tar-valon']) expect(over(id, winter), id).toMatchObject({ gale: 0, thunder: 0 });
  expect(over('tear-city', at('KoD', 2)).gale).toBe(0);
  expect(over('caemlyn', at('KoD', 35)).thunder).toBeGreaterThan(0.3);
  expect(over('tar-valon', at('ToM', 10))).toMatchObject({ fall: 0, thunder: 0.55 });
  expect(over('caemlyn', at('ToM', 40)).thunder).toBe(0);
  for (const [id, when, away] of [['four-kings', at('EotW', 32), 'tar-valon'], ['illian-city', at('TDR', 43), 'tear-city'], ['tear-city', at('TDR', 49), 'illian-city'], ['emonds-field', at('TSR', 40), 'caemlyn']] as const) {
    expect(over(id, when), id).toMatchObject({ fall: 1, thunder: 1 }); expect(over(away, when).thunder, away).toBe(0);
  }
});
it('leaves the fields idle where people go hungry', () => {
  expect(over('cairhien-city', at('TSR', 10)).fields).toBe(1);
  expect(over('caemlyn', at('TSR', 10)).fields).toBe(0);
});
it('leaves lands alone whose weather no book gives, and knows every state of the weather', () => {
  for (const when of ALL) for (const id of ['rhuidean', 'seandar']) expect(over(id, when).dead, id).toBeLessThan(0.3);
  // Each thing that weather subjects can stand like does something, or is ordinary weather.
  for (const [id, s] of Object.entries(SUBJECTS)) if (s.weather) for (const t of s.turns) if (t.is !== 'gone') {
    const calm = JSON.stringify(weatherOn(t.from)) === JSON.stringify(SUMMER) && !patchesOn(t.from).length;
    expect(calm, `${id} ${t.is}`).toBe(false);
  }
  for (const { place } of ALL.flatMap(patchesOn)) expect(posOf(place), place).toBeDefined();
});
it('keeps the Queen’s garden green through the first winter, and only that one', () => {
  const kept = (when: number) => patchesOn(when).filter((p) => p.kind === 'tended').map((p) => p.place);
  expect(kept(at('EotW', 40))).toEqual(['caemlyn']); expect(kept(at('EotW', 53))).toEqual([]); expect(kept(at('LoC', 9))).toEqual([]);
  expect(over('caemlyn', at('EotW', 40)).dead).toBeGreaterThan(0.3); // the city round it is as brown as ever
});
