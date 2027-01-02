// A palace of Aridhol, whole and as it lies in Shadar Logoth; the round white dome; and the broken one of Demandred's street.
import type { Building, Raise } from '../format';
import { BAY, SAYS, STOREY, WHOLE, domed, fell, hall, snag, spill, statue, street, tower, walk, type Fate } from './build';
import { ARCH } from './rotunda-parts';
import { BRIGHT, DEAD, DULL, FLOOR, MARBLE, PALE, PAVING, TREES, WATER, src } from './stuffs';

const E19 = src(['EotW', 19]);
/** Three bays by three, left open under each dome. */
const under = (i: number, j: number) => [0, 1, 2].flatMap((a) => [0, 1, 2].map((c) => [i + a, j + c] as const));
/** A great palace: a middle block under the largest dome, two wings with a dome at each end, and a walk of columns to a tower. */
export function palace(b: Raise, whole: boolean) {
  const at = (dx: number, dz: number, f: Fate): Fate => (x, z) => f(x + dx, z + dz), fate = whole ? WHOLE : fell(3 * STOREY, 0.86, 2), low = whole ? WHOLE : fell(2 * STOREY, 0.74, 5), shade = whole ? BRIGHT : DULL;
  // The middle, and its dome on a storey of its own.
  const mid = b.from(0, 0, -20); hall(mid, 5, 5, 3, whole ? WHOLE : (x, z) => (Math.hypot(x, z) < 66 && x < 20 ? 90 : fate(x, z)), { shade, open: under(1, 1), doors: [1, 2, 3], inner: false });
  for (const [x, z, t] of [[0, 36, 0], [0, -36, Math.PI], [-36, 0, Math.PI / 2], [36, 0, -Math.PI / 2]] as const) for (const i of [-1, 0, 1]) { const w = mid.from(x, 0, z, t); for (const y of whole ? [3] : [0, 1, 2, 3]) w.put(y ? 'wall' : 'wall-door', MARBLE, i * BAY, y * STOREY, -1.8, { seen: 0, shade }); }
  domed(mid, 0, 4 * STOREY, 0, 'onion', 67, whole ? '' : '-hacked', { shade: whole ? BRIGHT : PALE, turn: 1 });
  for (const s of [-1, 1]) {
    const wing = b.from(s * 132, 0, -32); hall(wing, 6, 4, 2, whole ? WHOLE : at(s * 132, -32, low), { shade, open: under(s < 0 ? 0 : 3, 0), doors: [2, 3] });
    const c = wing.from(s * 36, 0, -12), state = s < 0 ? '-half' : '-shard';
    if (!whole) for (const [x, z, t] of [[0, 36, 0], [-s * 36, 0, (s * Math.PI) / 2]] as const) for (const i of [-1, 0, 1]) c.from(x, 0, z, t).put(i ? 'wall' : 'wall-door', MARBLE, i * BAY, 0, -1.8, { seen: 0, shade });
    if (whole) domed(c, 0, 2 * STOREY, 0, s < 0 ? 'melon' : 'round', 62, '', { shade: BRIGHT });
    else if (s < 0) { for (const [x, z, t] of [[0, 36, 0], [0, -36, Math.PI], [-36, 0, Math.PI / 2], [36, 0, -Math.PI / 2]] as const) for (const i of [-1, 0, 1]) for (const y of [0, 1]) c.from(x, 0, z, t).put('wall', MARBLE, i * BAY, y * STOREY, -1.8, { seen: 0, shade }); domed(c, 0, 2 * STOREY, 0, 'melon', 62, state, { turn: 2.2 }); }
    else { c.from(0, 0, 0, 0.7).put('dome-round-shard', MARBLE, 4, -3, 0, { size: [58, 29, 58], seen: 0, shade: PALE }); for (let i = 0; i < 4; i++) spill(c.from(0, 0, 0, i * 1.6), 0, 22, 0.9); }
  }
  // The front: steps, a porch of columns, and the walk to the tower.
  const porch = b.from(0, 0, 62); porch.put('block', FLOOR, 0, 0, 0, { size: [132, 9, 44], seen: 0, shade: shade * 0.9 }).put('steps-vast', FLOOR, 0, 0, 31, { size: [132, 9, 18], seen: 0, shade: shade * 0.95 }); walk(porch.from(0, 9, 4), 10, whole ? 1 : 0.55, { across: 26, gap: 13 });
  if (whole) domed(b.from(0, 0, 0), 0, 9 + 36.5, 64, 'tall', 34, '', { shade: BRIGHT, ring: false });
  walk(b.from(-158, 0, 62), 11, whole ? 1 : 0.5, { across: 24 }); walk(b.from(158, 0, 62), 11, whole ? 1 : 0.42, { across: 24 });
  tower(b, -246, 62, whole ? 7 : 5, 42, whole); tower(b, 246, 62, whole ? 7 : 2, 42, whole);
}
const GROUND = [600, 380] as const;
export const standing: Building = {
  id: 'aridhol-palace', name: 'A palace of Aridhol, before the fall', place: 'shadar-logoth', ground: GROUND, sign: null,
  says: [
    SAYS.domes, SAYS.onion, { what: 'Long walks lined with columns run to towers that seem to reach the sky.', basis: 'book', src: E19 },
    { what: 'Aridhol was one of the Ten Nations and its capital, an ally of Manetheren.', basis: 'book', src: src(['EotW', 19], ['LoC', 21]) },
    { what: 'This is the ruined palace in this gallery, put back together: walls, roofs, domes and towers.', basis: 'inferred', src: E19, why: 'No scene shows the city alive. What stood is worked out from what lies there.' },
    { what: 'The garden, the pools and the gilded points on the domes.', basis: 'guess', why: 'Nothing is told of them.' }, SAYS.plan,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [GROUND[0], 0.1, GROUND[1]], seen: 0, shade: 0.95 }); palace(b, true);
    for (const s of [-1, 1]) { b.put('strip', TREES, s * 140, 0.14, 122, { size: [150, 0.1, 62], seen: 0 }).put('box', MARBLE, s * 140, 0, 122, { size: [84, 1.6, 24], seen: 0 }).put('strip', WATER, s * 140, 1.64, 122, { size: [80, 0.1, 20], seen: 0 }); for (const x of [-60, -20, 20, 60]) b.tree(s * 140 + x, 144, 26, { kind: 'cypress' }); statue(b, s * 76, 102, 'statue', { k: 1.4, mat: 'metal' }); }
  },
};
export const fallen: Building = {
  id: 'shadar-logoth-palace', name: 'A palace in Shadar Logoth', place: 'shadar-logoth', ground: GROUND, sign: null,
  says: [
    SAYS.domes, SAYS.shells, SAYS.onion, { what: 'Some of the towers are as tall as any that Cairhien dreamed of. Others end in jagged stone.', basis: 'book', src: src(['LoC', 21]) }, SAYS.brick, SAYS.hollow, SAYS.weeds,
    { what: 'Trollocs camped in this city once, and nothing of their army was found but words smeared on walls in blood.', basis: 'book', src: src(['LoC', 21]) }, SAYS.gone, SAYS.plan,
  ],
  build(b) { street(b, ...GROUND, { clear: (x, z) => z > 84 || Math.abs(x) > 215 }); palace(b, false); for (const [x, z] of [[-110, 132], [96, 118], [188, 140]] as const) snag(b, x, z); statue(b, -76, 102, 'statue-legs', { k: 1.4 }); statue(b, 76, 102, 'statue-fallen', { k: 1.4 }); },
};

/** The dome that is a building by itself, in 24 gores. */
const R = 150;
export const roundDome: Building = {
  id: 'shadar-logoth-round-dome', name: 'The round white dome', place: 'shadar-logoth', ground: [400, 400], sign: null,
  says: [
    { what: 'The dome is round, white and as big as a hill. Inside is one monstrous room, and nobody can say what it was for.', basis: 'book', src: E19 },
    { what: 'Rand thinks that everybody in the Two Rivers could stand under it.', basis: 'book', src: E19 },
    { what: 'Three hundred feet across.', basis: 'inferred', src: E19, why: 'That gives every one of some seven thousand people a good yard and a half of floor to stand on.' },
    { what: 'The coffers inside and the open eye at the top.', basis: 'history', why: 'A dome this wide needs to be light, and a room this deep needs light.', read: [{ work: 'The Pantheon: From Antiquity to the Present', author: 'Tod A. Marder and Mark Wilson Jones (eds.)', note: 'Coffers thin the shell of the dome in Rome, and an open eye is its only window.' }] },
    { what: 'Twelve doors under arches, and the low ring of columns round its foot.', basis: 'guess', why: 'How one got in is not told.' }, SAYS.weeds, SAYS.gone,
  ],
  build(b) {
    street(b, 400, 400, { clear: (x, z) => Math.hypot(x, z) > 168, weeds: 0.7 }); b.put('terrace-disc', FLOOR, 0, 0, 0, { size: [336, 3, 336], seen: 0, shade: 0.8 }); const up = b.from(0, 3, 0);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28319; up.from(-R * Math.sin(a), 0, R * Math.cos(a), a).put(i % 2 ? 'gore' : 'gore-door', MARBLE, 0, 0, 0, { seen: 0, shade: 0.95 }); }
    up.put('gore-eye', MARBLE, 0, ARCH.top, 0, { seen: 0, shade: 0.95 });
    for (let i = 0; i < 60; i++) { const a = ((i + 0.5) / 60) * 6.28319, x = -162 * Math.sin(a), z = 162 * Math.cos(a), v = b.rng(), up2 = v < 0.56; if (i % 5 === 2) continue; up.put(up2 ? 'column' : 'column-broken', MARBLE, x, 0, z, { size: [4.4, up2 ? 22 : 22 * b.between(0.3, 0.6), 4.4], turn: a, seen: 0, shade: DULL }); }
    for (let i = 0; i < 9; i++) { const a = b.rng() * 6.28, r = b.between(20, 125), k = b.between(0.6, 1.1); up.put('rubble', MARBLE, r * Math.sin(a), 0, r * Math.cos(a), { size: [14 * k, 4 * k, 12 * k], turn: a, seen: 0, shade: 0.7 }); }
    for (const [x, z] of [[178, 120], [-170, 150], [-184, -110]] as const) snag(b, x, z); for (let i = 0; i < 14; i++) { const a = b.rng() * 6.28; b.put('weeds', DEAD, 176 * Math.sin(a), 0, 176 * Math.cos(a), { shade: 0.9 }); }
  },
};
export const halfDome: Building = {
  id: 'shadar-logoth-half-dome', name: 'The half dome', place: 'shadar-logoth', ground: [300, 300], sign: null,
  says: [
    { what: 'Over a street full of rubble rises half of a pale dome, its broken edge at least two hundred feet up.', basis: 'book', src: src(['WH', 35]) },
    { what: 'Above the broken rim the sky holds the light of morning. Below it the air is dark, as if night were falling.', basis: 'book', src: src(['WH', 35]) },
    { what: 'This is the street that Demandred steps into, and leaves at once, on the day that the taint is cleansed.', basis: 'book', src: src(['WH', 35]) }, SAYS.shells, SAYS.brick, SAYS.gone, SAYS.plan,
  ],
  build(b) {
    street(b, 300, 300, { clear: (x, z) => z > 76 }); const c = b.from(0, 0, -44), f = fell(4 * STOREY, 0.95, 9);
    hall(c, 6, 6, 4, (x, z) => (z < 10 || x < -20 ? 200 : f(x, z) * 0.7), { doors: [1, 4], roof: false, inner: false, open: [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1, 2, 3, 4, 5].filter((j) => i > 0 && i < 5 && j > 0 && j < 5).map((j) => [i, j] as const)) });
    domed(c, 0, 4 * STOREY, 0, 'onion', 124, '-half', { turn: 2.1, ring: false });
    for (let i = 0; i < 9; i++) spill(b.from(b.between(-90, 110), 0, b.between(18, 76), b.between(-0.5, 0.5)), 0, 0, b.between(1, 1.9)); for (const [x, z] of [[-120, 110], [124, 84]] as const) snag(b, x, z);
  },
};
