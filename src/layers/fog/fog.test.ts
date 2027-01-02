import { expect, it } from 'vitest';
import { at } from '../../story/when';
import { BANKS, billowFt, topFt, within } from '.';

it('is a cliff of fog that only the towers look out of, and hollow', () => {
  expect(topFt(0)).toBeGreaterThan(400);
  expect(topFt(9000)).toBeGreaterThan(400);
  expect(topFt(10_200)).toBe(-Infinity);
  expect(within(0, 6, 0, 3)).toEqual({ blind: 0, lit: 1 });
  expect(within(0, 700, 0, 3)).toEqual({ blind: 0, lit: 0 });
  expect(within(0, 6, 11_000, 3)).toEqual({ blind: 0, lit: 0 });
});
it('blinds whoever walks in for some paces, and then lights up', () => {
  for (const time of [0, 7, 40]) {
    const way = Array.from({ length: 800 }, (_, i) => within(0, 6, 10_400 - i, time)), thick = way.filter((w) => w.blind > 0.9).length;
    expect(thick).toBeGreaterThan(40);
    expect(thick).toBeLessThan(260);
    for (let i = 1; i < way.length; i++) expect(way[i].lit).toBeGreaterThanOrEqual(way[i - 1].lit - 1e-9);
    expect(way.at(-1)).toEqual({ blind: 0, lit: 1 });
  }
});
it('boils without moving on', () => {
  for (let i = 0; i < 300; i++) { const ft = billowFt(i * 331, i * 7 % 400, -i * 173, i * 3.7); expect(ft).toBeGreaterThanOrEqual(0); expect(ft).toBeLessThan(110); }
});
it('covers Falme and its harbour while the Horn sounds, and leaves the shadow of a house to be seen', () => {
  const falme = BANKS.find((b) => b.place === 'falme')!;
  for (const [x, up, z] of [[0, 6, 0], [3000, 200, -2000], [-8000, 6, 0]] as const) { const w = within(x, up, z, 5, falme); expect(w.lit).toBe(0); expect(w.blind).toBeGreaterThan(0.7); expect(w.blind).toBeLessThan(1); }
  expect(within(0, 700, 0, 5, falme).blind).toBe(0);
  expect(BANKS.filter((b) => b.there(at('TGH', 47))).map((b) => b.place)).toEqual(['rhuidean', 'falme']);
  for (const now of [at('TGH', 46), at('TGH', 48)]) expect(falme.there(now)).toBe(false);
});
