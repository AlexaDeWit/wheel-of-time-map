// What holds a lantern up, as a shape. Without three.js, for the workers.
import type { Model } from '../../kits/model';

/** A crook for a lantern: up from a to b, and an arm from there to the hook, which the lantern's ring goes round. Without `rich` only the pole. */
export function crook(m: Model, a: readonly [number, number, number], b: readonly [number, number, number], hook: readonly [number, number, number], thick = 0.14, rich = true): Model {
  const way = (t: number) => [0, 1, 2].map((k) => b[k] + (hook[k] - b[k]) * t + (k === 1 ? Math.sin(t * Math.PI) * 0.12 : 0)) as unknown as readonly [number, number, number];
  m.at(0.75).beam(a, b, thick);
  if (rich) for (let i = 0; i < 3; i++) m.at(0.6).beam(way(i / 3), way((i + 1) / 3), thick * 0.45);
  return m;
}
