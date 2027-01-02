// The Green Man's garden. Feet from the middle of its clearing, x east and z south.
//
// The scenes in src/kits/green-man are the clearing itself, before and after the fight (EotW 50 to 53). Here it gets its hill, whose
// slope is full of wildrose and ends in a sheer drop (EotW 51). The land is shaped by src/core/reshape/eye-of-the-world.ts, and the wild
// trees, the grass and the flowers between all this come from the map's own woods and meadows.
import { CREST_FT, EDGE, gardenFt } from '../../core/reshape/eye-of-the-world';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import kit from '../../kits/green-man';
import { apple, arch, burnt, KEEPER, keeper, litter, meadow, oak, OAK, patch, taken, wildrose } from '../../kits/green-man/scenes';
import { BELL, CRAG, CRIMSON, ROSE, RUSSET, STAR, TURF } from '../../kits/green-man/stuffs';
import { stateOf } from '../../story/changes';
import type { Found } from './lone';
import type { Builder } from './plan';

const raise = (seed: number) => Raise.from(kit.id, kit.parts, common, seed);

export function* greenMansGarden(b: Builder): Generator<void, Found> {
  const is = stateOf('green-mans-garden', b.set.now), live = is === 'as-drawn' || is === 'oak' || is === 'shedding', lost = is === 'lost', put = (r: Raise) => b.build(r.parts.filter((p) => p.shape !== (`${kit.id}:eye-way` as string)), 0, 0, 0); // behind the arch the way goes on for real: src/landmarks/eye-of-the-world
  const heart = raise(7);
  arch(heart, live ? 'whole' : lost ? 'lost' : 'bare');
  if (is === 'as-drawn') keeper(heart, KEEPER[0], KEEPER[1], -0.55); else { oak(heart, live ? 'new' : 'sung'); burnt(heart); }
  put(heart);
  // The hole that the way goes down through, and the one that fire made.
  b.pits.push({ a: [0, -130], b: [6, -190], half: 11.5, square: true });
  if (is !== 'as-drawn') b.pits.push({ a: [91, -62], b: [93, -62], half: 17 });
  yield;
  cliff(b, lost);
  yield;
  if (!lost) {
    const round = raise(13), under = (x: number, z: number) => is !== 'as-drawn' && Math.hypot(x - KEEPER[0], z - KEEPER[1]) < OAK.green;
    meadow(round, live ? 'whole' : 'bare');
    b.build(round.parts.filter((p) => !under(p.foot?.x ?? p.x, p.foot?.z ?? p.z)), 0, 0, 0); // what the oak has grown over
    yield;
    slope(b, live);
    yield;
    if (is === 'shedding') { const r = raise(31); litter(r, 70, 190, (x, z) => !taken(x, z)); put(r); } // the first to come down (EotW 52)
    if (!live) { const r = raise(29); litter(r, 420, 430, (x, z) => !taken(x, z) && !under(x, z) && z > -210); put(r); }
  }
  // Wild trees keep off the clearing, and off the hilltop as far as the drop. Grass and flowers don't.
  const clear = [{ x: 0, z: -4, r: lost ? 112 : 172, grassy: true }, { x: 0, z: -165, r: 100, grassy: true }, { x: 2, z: -152, r: 28 }, { x: 7, z: -184, r: 27 }, ...[-290, -145, 0, 145, 290].map((x) => ({ x, z: EDGE + 34, r: 92, grassy: true })), ...(is === 'as-drawn' ? [] : [{ x: 92, z: -62, r: 30 }, { x: KEEPER[0], z: KEEPER[1], r: 17 }])];
  return { stand: [26, 118], clear };
}

/** The drop behind the hilltop: one wall of rock, with the sod hanging over its edge. */
function cliff(b: Builder, lost: boolean) {
  const r = raise(17);
  for (let i = -5; i <= 5; i++) {
    const x = i * 64, ground = gardenFt(x, EDGE + 6), at = r.apart(x, EDGE + 6, Math.PI).from(0, 0, 14 + 3 * Math.sin(i * 1.7)), low = -111 - 2 * Math.abs(Math.sin(i)) + (CREST_FT - ground) * 0.2;
    at.put('cliff-sheer', CRAG, 0, low, 0, { size: [67, -low - 0.6 + 4, 50], seen: 0, shade: r.between(0.9, 1.02) }).put('cliff-sod', lost ? RUSSET : TURF, 0, -0.6, 0, { seen: 0 });
  }
  b.build(r.parts, 0, 0, 0);
}

/** What Rand runs up through: wildrose and other flowers, which get fewer where it is steep. */
function slope(b: Builder, live: boolean) {
  const r = raise(19);
  for (let i = 0; i < 110; i++) {
    const t = r.rng() ** 1.3, z = -215 - t * 560, x = r.between(-1, 1) * (150 + 130 * t), k = r.between(0.75, 1.35);
    if (i % 3 === 0) { if (live) patch(r, x, z, r.pick([BELL, STAR, ROSE]), k * 1.3); } else wildrose(r, x, z, i % 3 === 1 ? ROSE : CRIMSON, k, live);
  }
  // Fruit trees among the others, out in the wood.
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, d = 190 + 620 * Math.sqrt((i + 0.5) / 46), x = d * Math.cos(a), z = d * Math.sin(a); if (z > -200) apple(r, x, z, r.between(18, 27), { rose: i % 3 === 0, bloom: live }); }
  b.build(r.parts, 0, 0, 0);
}
