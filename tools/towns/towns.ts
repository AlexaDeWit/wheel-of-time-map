// Lays out the towns of a baked world just as the map would, and keeps each in a file (settlements/file.ts), so that a city stands
// there as soon as somebody comes near. run.mjs beside this shares the towns out among a few processes, each of which is this.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { FEET_PER_MILE, type Biome, type Ctx, type World, type XY } from '../../src/contracts';
import { shapedIn } from '../../src/core/reshape/dated';
import { FORMS, lookOfShaped } from '../../src/core/reshape';
import { Draughtsman, type TownNumbers } from '../../src/layers/settlements/draft';
import { read, write } from '../../src/layers/settlements/file';
import { gistOf } from '../../src/layers/settlements/gist';
import type { Site } from '../../src/layers/settlements/site';
import { surveyOf, townsOf, type Settled } from '../../src/layers/settlements/who';
import { lookAt } from '../../src/story/towns';
import { ALL, type When } from '../../src/story/when';
import { Ground } from '../roads/ground';

/** Files of more bytes than this have a smaller one beside them, for the town as it is seen from far off. */
const LARGE = 60_000;
function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }

const root = process.argv[2], world = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World, { towns } = await townsOf(world);
/** The ground as the map has it, for each way in which the story leaves the land round a town. Mostly there is one. */
const grounds = new Map<string, Ground>();
function groundAt(now: When, { place: { pos }, R }: Settled): Ground {
  const forms = shapedIn(world, now).filter((f) => Math.hypot(f.x - pos[0], f.y - pos[1]) < (FORMS[f.place].reach + R * 6 + 20_000) / FEET_PER_MILE), look = lookOfShaped(forms);
  return grounds.get(look) ?? grounds.set(look, new Ground(root, world, forms)).get(look)!;
}
function save(name: string, bytes: Uint8Array): [hash: string, size: number] {
  const body = gzipSync(bytes, { level: 9 }), hash = createHash('sha256').update(body).digest('hex').slice(0, 10);
  writeFileSync(`${root}/towns/${name}.${hash}.bin`, body);
  return [hash, body.length];
}

/** One town in every state that the story leaves it in: the names of its files by its look. */
function lay(id: string): { id: string; files: Record<string, string>; bytes: number } {
  const town = towns.find((t) => t.place.id === id)!, { place } = town, files: Record<string, string> = {}, when = new Map<string, When>();
  for (const now of ALL) { const look = lookAt(place, now); if (!when.has(look)) when.set(look, now); }
  let bytes = 0;
  for (const [look, now] of when) {
    const ground = groundAt(now, town), terrain = { elevFt: (p: XY) => ground.ft(p), cover: (p: XY) => ({ biome: ground.biome(p) as Biome, trees: 0, tilled: 0, shore: 0 }), onRefine: () => () => {} };
    const { site: found, shift } = all<{ site: Site; shift: [number, number] }>(surveyOf({ world, terrain } as unknown as Ctx, town));
    // As it comes back out of the file, since the map draws the town up from that one again.
    const site = { ...JSON.parse(JSON.stringify({ ...found, ground: 0, trees: 0 })), ground: found.ground, trees: found.trees } as Site;
    const { walk: _, insides: __, shapes: ___, ...numbers } = all<TownNumbers>(new Draughtsman().town({ key: 0, place, site, now }));
    const whole = write({ site, shift, town: numbers, gist: gistOf(numbers.keys, numbers.districts) }), name = id.replaceAll('/', '_'), [hash, size] = save(name, whole);
    files[look] = hash; bytes += size;
    if (size > LARGE) { const [far, less] = save(name, write(read(whole, true))); files[look] += ` ${far}`; bytes += less; }
  }
  return { id, files, bytes };
}

process.on('message', (id: string | null) => {
  if (id === null) process.exit(0);
  process.send!(lay(id));
});
process.send!({ towns: towns.map(({ place, R }) => [place.id, R]) });
