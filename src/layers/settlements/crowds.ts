// The rows of people who look on at something in the named buildings of a town, such as a race.
import { allKits } from '../../kits/found';
import type { Plot } from './plots';

const crowds = new Map(allKits.flatMap((k) => k.buildings).flatMap((b) => (b.crowd?.length ? [[b.id, b.crowd] as const] : [])));

/** As Walk in spot.ts has them. */
export const crowdsOf = (named: readonly Plot[] = []) => new Float32Array(named.flatMap((p) => (crowds.get(p.id) ?? []).flatMap(([x, z, up, turn, long]) => {
  const c = Math.cos(p.turn), s = Math.sin(p.turn);
  return [p.x + x * c - z * s, p.z + x * s + z * c, p.turn + turn, up, long];
})));
