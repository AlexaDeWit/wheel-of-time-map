import { afterAll, expect, it } from 'vitest';
import { allKits } from './all';
import { common } from './common';
import { Raise, type Placed } from './format';
import { afloat } from './held';
import { KNOWN } from './held-known';
import { lane, plotFor, quartersOf, raiseBuilding, raiseHouse } from './plots';
import { WAYS } from './streets/people';
import { THINGS } from './streets/things';
import { behind } from './yards/behind';
import { waysOf } from './yards/who';
import { TRADES } from './yards/work';

// The roof of a farm well once hung in the air above its posts. Every part has to stand on the ground or touch something that is
// held up, near by and in the simple form that is seen from afar.
/** Flowers, fruit and leaves: they hang on stalks too thin to draw. They aren't measured at all, which also saves the time. */
const SOFT = /wild-(?!hill)|leaf-|meadow|bush|bramble|creeper|-leaves|flowers|roses|-bloom|blossoms|grass|weeds|fruit-|crop-|zemai-ears|iris-heads|lilies/;
/** What may float, each for its own reason. */
const MAY: readonly RegExp[] = [
  /:(embers|flame|fire|smoke)/, // sparks and smoke rise
  /:(mashadar-)/, // a fog
  /:beast-(pigeon|gull|raven|lake)/, // birds on the wing, and a beast that swims
  /^war:light-globe$/, // the One Power holds them up
  /^power:callandor$/, // it hung in the air in the Heart of the Stone (TDR 55)
  /:(veins|long-surf)$/, // colours laid on a face
];
/** What holds up the rest though nothing is under it: the islands of the Ways hang in the dark. */
const FIRM = /^ogier:ways-island$/;
/** A page of flags with no staffs, to compare them on. */
const SHEET = 'heraldry/banner-all';
const found = new Set<string>();
function look(where: string, parts: readonly Placed[]): string[] {
  const solid = parts.filter((p) => !SOFT.test(p.shape)), bad = new Map<string, string>();
  for (const plain of [false, true]) for (const f of afloat(solid, plain, FIRM)) {
    const { shape } = solid[f.part];
    if (MAY.some((r) => r.test(shape))) continue;
    found.add(shape);
    if (!KNOWN.has(shape) && !bad.has(shape)) bad.set(shape, `${shape} in ${where}${plain ? ', from afar' : ''}: near x ${f.box[0].toFixed(1)}, y ${f.box[1].toFixed(1)}, z ${f.box[2].toFixed(1)}, ${f.gap < 1 ? `${f.gap.toFixed(2)} feet off` : 'nothing near it'}`);
  }
  return [...bad.values()];
}

// In four turns, so that none takes long.
const TURNS = 4;
let turns = 0;
it.each(Array.from({ length: TURNS }, (_, i) => [i]))('holds up every part of every building, turn %i', (turn) => {
  turns++;
  expect(allKits.flatMap((kit, i) => (i % TURNS === turn ? [
    ...kit.buildings.filter((b) => `${kit.id}/${b.id}` !== SHEET).flatMap((b) => look(`${kit.id}/${b.id}`, raiseBuilding(kit, b))),
    ...quartersOf(kit).flatMap((q) => look(`a lane of ${kit.id}, ${q}`, lane(kit, 200, 7, q))),
  ] : []))).toEqual([]);
}, 120_000);
const formsOf = (id: string) => allKits.find((k) => k.id === id)!.parts;
it('holds up every part of every ordinary house', () => {
  expect(allKits.flatMap((kit) => kit.houses.flatMap((h) => look(`${kit.id}/${h.id}`, raiseHouse(kit, h, plotFor(h, 1), 1))))).toEqual([]);
}, 60_000);
it('holds up everything that stands in a street', () => {
  const ways = [WAYS.andoran, WAYS.domani], put = (name: keyof typeof THINGS, i: number) => { const b = Raise.from('streets', formsOf('streets'), common, i + 1); THINGS[name].put(b, ways[i]); return b.parts; };
  expect((Object.keys(THINGS) as (keyof typeof THINGS)[]).flatMap((name) => ways.flatMap((_, i) => look(`street:${name}`, put(name, i))))).toEqual([]);
}, 60_000);
it('holds up everything in the yards behind the houses, for every trade', () => {
  const yard = (kit: string, seed: number, trade?: (typeof TRADES)[number]) => {
    const b = Raise.from('yards', formsOf('yards'), common, seed);
    behind(b, { w: 30 + 3 * (seed % 4), deep: 40, ways: waysOf(kit), grows: (['grass', 'beds', 'earth'] as const)[seed % 3], body: 'stone', roof: 'roof', sides: { left: true, right: true, back: true }, taken: [], trade });
    expect(b.parts.length, kit).toBeGreaterThan(0);
    return look(`a yard of ${kit}, ${trade ?? 'no trade'}`, b.parts);
  };
  expect(['two-rivers', 'shienar', 'altaran', 'tear'].flatMap((kit, k) => [...[1, 2, 3, 4, 5, 6].flatMap((s) => yard(kit, s)), ...TRADES.flatMap((t) => yard(kit, k + 1, t))])).toEqual([]);
}, 60_000);
afterAll(() => {
  // Only said, not failed: somebody may mend one while another pull request waits.
  const mended = [...KNOWN].filter((name) => !found.has(name));
  if (turns === TURNS && mended.length) process.stdout.write(`Mended, so take them out of held-known.ts: ${mended.join(' ')}\n`);
});
