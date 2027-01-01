// The streets and houses of Tar Valon. Its landmark model brings the island, the walls, the Tower, the tall
// buildings and the bridges, and white-tower/plan.ts says where the avenues, the Grove and the Tower grounds
// lie. This file fills what is between them.
// From the books: a city of white stone and slender towers, laid out by Ogier, with broad avenues and crowded
// side streets, busy with trade from the harbours. That the lanes follow the shore, and every house here, is ours.
import { east, GROUNDS, inGrounds, inGrove, NORTH, onStreet, SHELLS, SOUTH, TOWERS, west } from '../../landmarks/white-tower/plan';
import { type Kit } from './kits';
import { house, type Builder, type P2, type Street } from './plan';

const MILE = 6000;
/** Feet: how deep a terrace is with its yards, a lane's width, the strip along the wall, half an avenue. */
const DEEP = 96, LANE = 26, QUAY = 300, AVENUE = 62;
/** Feet between the lanes that cross the others. */
const CROSS = 1100;

/** Is this inside the walls and outside the Grove and the Tower grounds? */
export function built(x: number, z: number): boolean {
  const X = x / MILE, Z = z / MILE, off = QUAY / MILE;
  return Z > NORTH + 0.06 && Z < SOUTH - 0.05 && X < east(Z) - off && X > west(Z) + off && !inGrounds(X, Z, 0.012) && !inGrove(X, Z, 1.03);
}
/** The landmark's own buildings, as boxes in feet. */
const GREAT = [...TOWERS.map((t) => ({ x: t.x * MILE, z: t.z * MILE, turn: 0, w: t.w * 2.5, d: t.w * 2.5 })), ...SHELLS.map((s) => ({ x: s.x * MILE, z: s.z * MILE, turn: 0, w: 400, d: 400 }))];
const clear = (x: number, z: number, more: number) => built(x, z) && GREAT.every((g) => Math.hypot(g.x - x, g.z - z) > g.w / 2 + more) && !onStreet(x / MILE, z / MILE, (AVENUE + more) / MILE);

export function* tarValon(b: Builder, kit: Kit): Generator<void, { streets: Street[]; floored: typeof built; solid: typeof GREAT }> {
  const streets: Street[] = [], from = NORTH * MILE, to = SOUTH * MILE, step = 2 * DEEP + LANE + 8;
  for (let z = from + CROSS; z < to; z += CROSS) {
    let pts: P2[] = [];
    const end = () => { if (pts.length > 1) streets.push({ pts, width: LANE, canal: false }); pts = []; };
    for (let x = west(z / MILE) * MILE + QUAY; x < east(z / MILE) * MILE - QUAY; x += 125) if (built(x, z)) pts.push([x, z]); else end();
    end();
  }
  for (const side of [-1, 1]) for (let k = 0; ; k++) {
    // A lane at the same distance from the shore all the way, and a row of houses on either side.
    const off = QUAY + DEEP + LANE / 2 + 6 + k * step, edge = side > 0 ? east : west;
    const line = (z: number) => edge(z / MILE) * MILE - side * off, mid = (z: number) => ((east(z / MILE) + west(z / MILE)) / 2) * MILE;
    let run: P2[] = [], any = false;
    const end = () => { if (run.length > 1) streets.push({ pts: run, width: LANE, canal: false }); run = []; };
    for (let z = from; z < to; z += 130) {
      const x = line(z);
      if (side * (x - mid(z)) > step / 2 && built(x, z)) { run.push([x, z]); any = true; } else end();
    }
    end();
    if (!any) break;
    for (const row of [-1, 1]) {
      yield;
      for (let z = from + 60; z < to;) {
        const w = b.between(150, 260), at = z + w / 2, turnBack = (line(at + 60) - line(at - 60)) / 120, s = 1 / Math.hypot(1, turnBack), along: P2 = [turnBack * s, s];
        z += w * s + b.between(0, 12);
        const cross = ((at - from) % CROSS + CROSS) % CROSS, gap = Math.min(cross, CROSS - cross);
        if (gap < (w * s) / 2 + LANE / 2) { // ends at the crossing lane
          if (cross < CROSS / 2) z += LANE / 2;
          const room = gap - LANE / 2 - 4;
          if (room < 30) continue;
        }
        const wide = Math.min(w, gap < w / 2 + LANE / 2 ? 2 * (gap - LANE / 2 - 4) : w), x = line(at) + row * (LANE / 2 + DEEP / 2 + 3) * s, y = at - row * (LANE / 2 + DEEP / 2 + 3) * turnBack * s;
        if (side * (x - mid(y)) < DEEP * 0.52) continue;
        for (const [part, u] of fits(x, y, along, wide)) {
          const hx = x + along[0] * u, hz = y + along[1] * u, middle = Math.hypot(hx, hz - GROUNDS.z * MILE) / MILE, tall = Math.max(2, Math.min(4, Math.round(4.4 - middle * 0.7 + b.between(-0.9, 0.7))));
          // The front looks at the lane.
          house(b, kit, kit, hx, hz, Math.atan2(along[1], along[0]) + (row > 0 ? 0 : Math.PI), part, DEEP, tall);
        }
      }
    }
  }
  return { streets, floored: built, solid: GREAT };
}

/** The pieces of a terrace that stand clear of avenues, walls and gardens: how wide, and how far from its middle. */
function fits(x: number, z: number, [ax, az]: P2, w: number): [number, number][] {
  const ok = (u: number) => clear(x + ax * u, z + az * u, DEEP * 0.55);
  if (ok(0) && ok(-w / 2) && ok(w / 2)) return [[w, 0]];
  if (w < 120) return [];
  return [-1, 1].flatMap((h): [number, number][] => (ok(h * 6) && ok((h * w) / 2) ? [[w / 2 - 6, h * (w / 4 + 3)]] : []));
}
