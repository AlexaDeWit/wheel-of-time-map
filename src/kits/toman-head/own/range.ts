// More of the houses that Falme would have. None is described in the books. They keep to what is told: dark stone under slate, squat and
// broad by the harbour, with shutters that close tight. What a fishing town needs for its catch and its boats, we take from the stone ports
// of Fife and Cornwall, which this kit has followed from the start.
import type { House, Plot, Raise, Say } from '../../format';
import { entry, open, pane, SAYS, shell, spread } from '../build';
import { SHARED } from '../houses';
import { BLUE, DRIFT, SLATE, SLATED, WOOD } from '../mats';

const MADE = (what: string, why: string): Say[] => [SAYS.stone, SAYS.gables, { what, basis: 'guess', why }, SAYS.small];
const box = (p: Plot, stacks: number) => ({ body: p.body, roof: p.roof, place: p.place, plot: true, stacks });

/** Nets are mended below and kept above. They hang out to dry under the upper door. */
function netLoft(b: Raise, p: Plot) {
  const s = shell(b, p, box(p, 1)), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, wood = b.pick([DRIFT, BLUE, WOOD]), x = side * p.w * 0.2, top = (p.storeys - 1) * floor;
  s.front.put('barn-door', wood, x, 0.1, 0.75, { size: [9.4, Math.max(7.5, Math.min(9, floor - 1.4)), undefined] }).put('hoist', DRIFT, -side * p.w * 0.16, top - 0.6, 0.2, { size: [undefined, Math.max(8.5, Math.min(9.6, floor)), undefined] }).put('net-rail', DRIFT, -side * p.w * 0.16, top - 8, 0.6, { size: [Math.min(13, p.w * 0.42), 7, undefined], shade: 1.15 });
  entry(s.back, side * p.w * 0.2, wood, { foot: 0.5, high: Math.min(7, floor - 2.2), wide: 4.4, frame: false });
  for (let k = 0; k < p.storeys; k++) for (const e of [-0.3, 0]) pane(s.back, side * e * p.w, k * floor + 2.6, 8, wood, { stone: false });
  for (const [k, wide] of open(p.place, p).slice(2)) pane(s[k], 0.18 * wide, 2.6, 7, wood, { stone: false });
  s.front.put('creels', WOOD, -side * (p.w / 2 - 3), 0, 2, { shade: 1.1 });
}
/** No chimney and hardly a window. The smoke goes out along the ridge. */
function smokehouse(b: Raise, p: Plot) {
  const s = shell(b, p, box(p, 0)), side = b.rng() < 0.5 ? -1 : 1;
  const n = Math.max(1, Math.round((p.w * 0.6) / 14)), long = (p.w * 0.6) / n;
  for (let i = 0; i < n; i++) b.put('louvre', SLATE, (i - (n - 1) / 2) * long, p.h + p.rise - 1.2, 0, { size: [long, undefined, undefined], shade: SLATED * 1.1 });
  s.front.put('barn-door', DRIFT, side * p.w * 0.24, 0.1, 0.75, { size: [8.4, Math.max(7.4, Math.min(8.4, p.h - 1.8)), undefined], shade: 0.8 });
  entry(s.front, -side * p.w * 0.3, DRIFT, { foot: 0.4, high: Math.min(6.9, p.h - 3), wide: 4.4, frame: false });
  for (const x of spread(3, p.w * 0.9)) s.back.put('window-small', DRIFT, x, 4.4, 0.3, { shade: 0.8 });
  s.front.put('fish-rack', DRIFT, -side * p.w * 0.02, 0, 7, { shade: 1.1 }).put('barrel', WOOD, side * (p.w / 2 - 2), 0, 2);
}
/** A boat hauled up to its own door for the winter. */
function boatHouse(b: Raise, p: Plot) {
  const s = shell(b, p, box(p, 1)), side = b.rng() < 0.5 ? -1 : 1, wood = b.pick([DRIFT, BLUE]), x = side * p.w * 0.22, floor = p.h / p.storeys;
  s.front.put('barn-door', wood, x, 0.1, 0.75, { size: [11, Math.max(7.5, Math.min(9, floor - 1.4)), undefined] });
  entry(s.front, -side * p.w * 0.3, wood, { foot: 0.6, high: Math.min(7, floor - 2.4), wide: 4.4 });
  pane(s.front, -side * p.w * 0.1, 3, 7, wood, { high: 0.9 });
  for (const t of spread(3, p.w * 0.9)) pane(s.back, t, 3, 8, wood, { stone: false, high: 0.9 });
  s.front.put('fisher-hull', WOOD, x - side, 1, 4.8, { shade: 1.1 });
  for (const u of [-6, 6]) s.front.put('box', DRIFT, x - side + u, 0, 4.8, { size: [0.7, 0.9, 6] });
}

const by = { ...SHARED, quarter: ['outer', 'city'] } as const;
export const range: House[] = [
  { id: 'falme-net-loft', name: 'Net loft', weight: 1.6, ...by, w: [32, 44], deep: [22, 28], storeys: [2, 2], build: netLoft, says: MADE('Nets hang from a rail under the upper door.', 'Nets rot if they are put away wet.') },
  { id: 'falme-smokehouse', name: 'Smokehouse', weight: 0.8, ...by, quarter: ['outer'], w: [36, 50], deep: [20, 26], storeys: [1, 1], build: smokehouse, says: MADE('It has no chimney. The smoke of the fires goes out through slats along the ridge.', 'Fish that is to travel has to be smoked or salted.') },
  { id: 'falme-boat-house', name: 'House with a boat store', weight: 1.1, ...by, quarter: ['outer'], w: [38, 52], deep: [22, 28], storeys: [1, 1], build: boatHouse, says: MADE('A boat lies hauled up before its own doors.', 'The winters are rough on this coast, and a small boat is not left in the water.') },
];
