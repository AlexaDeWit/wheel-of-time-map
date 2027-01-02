// The rows of people who look on at something in the named buildings of a town, such as a race.
import { allKits } from '../../kits/found';
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import type { Plot } from './plots';

const crowds = new Map(allKits.flatMap((k) => k.buildings).flatMap((b) => (b.crowd?.length ? [[b.id, b.crowd] as const] : [])));

/** Where nobody looks on once the races are over for the year: see `ebou-dar-races` in story/changes.ts. */
const RACES = new Set(['silver-circuit', 'circuit-of-heaven', 'circuit-of-the-sun']);
/** As Walk in spot.ts has them. */
export const crowdsOf = (named: readonly Plot[] = [], now?: When) => new Float32Array(named.flatMap((p) => (RACES.has(p.id) && stateOf('ebou-dar-races', now) === 'gone' ? [] : crowds.get(p.id) ?? []).flatMap(([x, z, up, turn, long]) => {
  const c = Math.cos(p.turn), s = Math.sin(p.turn);
  return [p.x + x * c - z * s, p.z + x * s + z * c, p.turn + turn, up, long];
})));
