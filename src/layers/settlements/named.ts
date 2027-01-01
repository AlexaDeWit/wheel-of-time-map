// Named buildings from the kits (src/kits) inside towns that are laid out by the computer. Each takes its ground before
// any street or house does. To add one, write its seat into SEATS. Pure, like plan.ts.
//
// The books name the Court of the Nine Moons and never describe it, or say where in Seandar it stands. It is in the middle
// here, with four houses of the Blood beside it. That is a guess, and so are the two in every other city of Seanchan.
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { THICK, type P2 } from './basics';
import { dressOf, standing } from './dress';
import { PAVING, type Mark, type Mat } from './kits';
import { Use, type Builder } from './plan';
import type { Plot } from './plots';

export interface Seat {
  /** Of the building, as in its kit. */
  id: string;
  /** Its middle in feet from the town's, x east and z south, and its turn. Without it, it stands where `instead` would
   *  have, if that is known, or finds free dry ground near the middle. */
  at?: [x: number, z: number, turn: number];
  /** The town's own plain building that it takes the place of. */
  instead?: Mark;
  /** The ground that it keeps, in feet, if that is not the building's own. */
  keeps?: [w: number, d: number];
  /** A level foundation of stone, so that no slope pulls a wide building apart: how high it stands over the land, and how
   *  wide the stair up to its front is. Without one the building stands on the land as it lies. */
  plinth?: { up: number; stair: number; mat?: Mat };
}
export interface Seats {
  /** Feet from the middle to the first street, where a palace fills the middle. Trees grow on what it leaves. */
  heart?: number;
  seats: Seat[];
}
const COURT = 'court-of-the-nine-moons', BLOOD = 'house-of-the-blood', Q = Math.PI / 2;
const house = (at?: Seat['at']): Seat => ({ id: BLOOD, at, plinth: { up: 5, stair: 40 } });
const SEATS: Record<string, Seats> = {
  seandar: { heart: 1580, seats: [{ id: COURT, at: [0, 0, 0], instead: 'palace', plinth: { up: 12, stair: 150 } }, house([-1120, -262, Q]), house([-1120, 262, Q]), house([1120, -262, -Q]), house([1120, 262, -Q])] },
};

/** What stands in a town. */
export function seatsOf(place: Place): Seats {
  if (SEATS[place.id]) return SEATS[place.id];
  return place.type === 'city' && dressOf(place)?.kit === 'seanchan-home' ? { seats: [{ ...house(), instead: 'palace' }, house()] } : { seats: [] };
}

/** How far down a foundation goes, and how high one of its steps is. */
const FOOT = 30, STEP = 1.5;
/** The outline of a palace has thousands of parts. Those smaller than this, in feet, show once they are large enough to see. */
const SMALL = 60;
/** `spot` says where the town would have put a mark, in feet. What is seated goes into `plots`. */
export function* seatNamed(b: Builder, { seats, heart: round }: Seats, heart: number, R: number, spot: (mark: Mark) => P2 | undefined, plots: Plot[]): Generator<void, void> {
  const front: P2[] = [];
  for (const { id, at, instead, keeps, plinth } of seats) {
    const [w, d] = allKits.flatMap((k) => k.buildings).find((k) => k.id === id)!.ground, up = plinth?.up ?? 0, steps = Math.ceil(up / STEP), wide = (keeps?.[0] ?? w) + 20, deep = (keeps?.[1] ?? d) + steps * 8 + 20;
    const dry = ([x, z, turn]: [number, number, number]) => { // no corner in the water
      const c = Math.cos(turn), s = Math.sin(turn);
      return [-0.5, 0, 0.5].every((u) => [-0.5, 0, 0.5].every((v) => !b.set.blocked(x + u * wide * c - v * deep * s, z + u * wide * s + v * deep * c)));
    };
    const known = at ? undefined : instead && spot(instead), wish = at ?? (known && ([...known, 0] satisfies Seat['at']));
    let here = wish && dry(wish) ? wish : undefined;
    if (!wish) for (let i = 0; i < 60 && !here; i++) {
      const a = b.rng() * Math.PI * 2, r = heart + Math.max(wide, deep) * 0.75 + b.rng() * R * 0.3, it = [r * Math.cos(a), r * Math.sin(a), (Math.round(b.rng() * 4) * Math.PI) / 2] satisfies Seat['at'];
      if (dry(it) && b.ground.free(it[0], it[1], wide, deep, it[2])) here = it;
    }
    if (!here) continue;
    const [x, z, turn] = here, c = Math.cos(turn), s = Math.sin(turn), root = { x, z }, from = b.parts.length;
    b.ground.take(x, z, wide, deep, turn);
    plots.push({ id, x, z, w: wide, d: deep, turn }); // streets end at it
    if (!front.length) front.push([x, z + d / 2]);
    if (!plinth) b.build(standing(id), x, z, turn);
    else {
      const lay = (v: number, pw: number, h: number, pd: number, shade: number) => b.parts.push({ shape: 'block', mat: plinth.mat ?? PAVING, use: Use.Mark, x: x - v * s, z: z + v * c, turn, w: pw, h, d: pd, up: -FOOT, shade, order: 0, root });
      lay(0, w, FOOT + up, d, 0.92);
      for (let i = 1; i < steps; i++) lay(d / 2 + i * 2, plinth.stair, FOOT + up - (i * up) / steps, i * 4, 1); // each lies under the one before it
      // Its lawns and pools are as level as the foundation, and a strip would lean with the land.
      b.build(standing(id).map((p) => ({ ...p, up: p.up + up, shape: p.shape === 'strip' ? 'block' : p.shape })), x, z, turn);
    }
    for (const p of b.parts.slice(from)) { const big = Math.max(p.w, p.h, p.d); if (big < SMALL) p.seen = big; }
    yield;
  }
  if (!round) return;
  // Round a palace in the middle: a broad way from its front to the first street, and trees on its open ground.
  const [x0, z0] = front[0] ?? [0, 0];
  for (let z = z0; z < round; z += 50) b.add('strip', PAVING, Use.Ground, x0, z + 25, 0, 150, 1, 51, THICK, 1);
  b.ground.take(x0, (z0 + round) / 2, 170, round - z0, 0);
  for (let i = 0; i < 700; i++) {
    if (i % 60 === 0) yield;
    const a = b.rng() * Math.PI * 2, r = (round - 40) * Math.sqrt(b.rng()), x = r * Math.cos(a), z = r * Math.sin(a), wide = b.between(36, 58);
    if (b.set.blocked(x, z) || !b.ground.free(x, z, wide, wide, 0)) continue;
    b.ground.take(x, z, wide * 0.8, wide * 0.8, 0);
    b.tree(Use.Field, x, z, wide);
  }
}
