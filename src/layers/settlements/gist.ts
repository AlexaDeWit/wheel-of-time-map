// One number for a town as it is laid out, to tell whether a file from the bake (file.ts) holds the same town as the worker
// has just drawn up. Browsers may differ in the last digit of a sine, so it goes by what can be seen: names, and inches.
import type { DistrictNumbers } from './draft';
import { hashText } from './random';
import { AT, kindIn, PART, useIn } from './stock';

const PER_MILE = 6000 * 8;
/** `keys` are what the districts' kinds are numbered by. */
export function gistOf(keys: readonly string[], districts: readonly Pick<DistrictNumbers, 'x' | 'z' | 'far'>[]): number {
  const names = keys.map(hashText);
  let h = districts.length;
  const add = (v: number) => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 15; };
  for (const { x, z, far: { n, data } } of districts) {
    add(Math.round(x)); add(Math.round(z)); add(n);
    for (let o = 0; o < n * PART; o += PART) { add(names[kindIn(data[o + AT.what])] + useIn(data[o + AT.what])); add(Math.round(data[o + AT.x] * PER_MILE)); add(Math.round(data[o + AT.z] * PER_MILE)); add(Math.round(data[o + AT.tall] * PER_MILE)); }
  }
  return h >>> 0;
}
