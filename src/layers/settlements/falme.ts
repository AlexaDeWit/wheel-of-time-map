// Falme under the Seanchan: who stands guard there, as in Ebou Dar later, and what the last day leaves in its streets. Holes blown in the cobbles, and here and there a house without its roof. The
// book has two holes in one street, a ring of blackened cobbles, and roofs that burst by the docks and all over the town
// (TGH 46 and 47). How many there are, and where, is ours.
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import type { Plot } from './plots';
import type { Builder, P2, Street } from './plan';
import { SOOT } from '../../kits/burnt';
import { Use } from './basics';
import { seeded } from './random';
import { Guard } from './acts';

/** The share of houses that lose their roofs. */
export const ROOFLESS = 0.05;
const HOLES = 9;

/** Blows holes in a town's streets, some way apart. */
export function holed(b: Builder, streets: readonly Street[]) {
  // A chance of its own, so that nothing else about the town changes with them.
  const rng = seeded(4647), between = (a: number, b: number) => a + (b - a) * rng(), made: P2[] = [], wide = streets.filter((s) => s.width >= 20 && !s.canal);
  for (let tries = 0; tries < 400 && made.length < HOLES && wide.length; tries++) {
    const { pts, width } = wide[Math.floor(rng() * wide.length)], i = Math.floor(rng() * (pts.length - 1)), t = rng(), at = (k: 0 | 1) => pts[i][k] + (pts[i + 1][k] - pts[i][k]) * t + between(-0.2, 0.2) * width, x = at(0), z = at(1);
    if (b.set.blocked(x, z) || made.some(([u, v]) => Math.hypot(x - u, z - v) < 160)) continue;
    made.push([x, z]);
    const r = between(6.5, Math.min(12, width * 0.4));
    b.pits.push({ a: [x - 1, z], b: [x + 1, z], half: r, bare: true });
    // Cobbles and earth thrown up all round it, black with soot. Each heap stands on its own ground, as streets slope here.
    for (let k = 0, n = Math.round(r * 1.5), a = rng() * 6.28; k < n; k++, a += 6.28 / n) {
      const far = r * between(0.8, 1.25), w = between(3, 6.5);
      b.parts.push({ shape: 'common:rubble', mat: SOOT, use: Use.Mark, order: 0, x: x + far * Math.cos(a), z: z + far * Math.sin(a), up: 0, turn: rng() * 6.28, w, h: between(0.7, 1.9), d: w * between(0.6, 1), shade: between(0.2, 0.55) });
    }
  }
}

/** Leaves out those who came to watch and would stand in a wagon or a rope. */
export const inTheOpen = (posts: Float32Array, solid: (x: number, z: number) => boolean) => new Float32Array([...posts].flatMap((kind, i) => (i % 4 || kind === Guard.Act && solid(posts[i + 1], posts[i + 2]) ? [] : [...posts.subarray(i, i + 4)])));

/** In Ebou Dar sul'dam stand at the gate to look at all who come in (WH 16), and soldiers before the palace. How many, and where each stands, is ours. */
function ebouDar(named: readonly Plot[], now: When | undefined, solid: (x: number, z: number) => boolean): Float32Array<ArrayBuffer> | undefined {
  if (['gone', 'battle'].includes(stateOf('ebou-dar-held', now))) return undefined;
  const out: number[] = [], at = (id: string, all: readonly (readonly [kind: number, u: number, v: number, turn?: number])[]) => {
    const p = named.find((o) => o.id === id);
    if (!p) return;
    const c = Math.cos(p.turn), s = Math.sin(p.turn);
    for (const [kind, u, v, turn = 0] of all) { const x = p.x + u * c - v * s, z = p.z + u * s + v * c; if (!solid(x, z)) out.push(kind, x, z, turn - p.turn); }
  };
  at('moldine-gate', [-1, 1].flatMap((k) => [[Guard.Suldam, k * 9, 46], [Guard.Suldam, k * 9, -46, Math.PI], [Guard.Soldier, k * 15, 42], [Guard.Soldier, k * 15, -42, Math.PI]] as const));
  at('tarasin-palace', [-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => [Guard.Soldier, k * (38 + i * 7), 176] as const)));
  return new Float32Array(out);
}

/** Before the High Lord's door are about twenty soldiers and two grolm, each with a handler (TGH 29, 34 and 45). On the last day a
 *  company is drawn up in the street there (TGH 46). In what order they stand is ours. */
export function posted(place: string, named: readonly Plot[] = [], now?: When, solid: (x: number, z: number) => boolean = () => false): Float32Array<ArrayBuffer> | undefined {
  if (place === 'ebou-dar') return ebouDar(named, now, solid);
  const house = place === 'falme' && stateOf('falme-held', now) === 'as-drawn' ? named.find((p) => p.id === 'turaks-house') : undefined, out: number[] = [];
  if (!house) return undefined;
  const c = Math.cos(house.turn), s = Math.sin(house.turn), put = (kind: number, u: number, v: number, turn = 0) => { const x = house.x + u * c - v * s, z = house.z + u * s + v * c; if (!solid(x, z)) out.push(kind, x, z, turn - house.turn); };
  for (const k of [-1, 1]) {
    put(Guard.Beast, k * 9, 79); put(Guard.Soldier, k * 12.5, 78); put(Guard.Soldier, k * 5.5, 75);
    for (let i = 0; i < 8; i++) put(Guard.Soldier, k * (17 + i * 3.4), 81);
  }
  if (stateOf('falme-day', now) !== 'gone') for (let row = 0; row < 20; row++) for (let file = 0; file < 5; file++) put(Guard.Soldier, 40 - row * 4.2, 90 + file * 3, Math.PI / 2);
  return new Float32Array(out);
}
