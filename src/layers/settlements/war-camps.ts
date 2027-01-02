// Pitches the camps of an army round a battlefield, by date: a list of them, each with the states of the story it stands in.
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { settle } from '../../kits/travelers/stuffs';
import war from '../../kits/war';
import { sizeOf, tents, type Camp } from '../../kits/war/merrilor';
import type { P2 } from './basics';
import type { Builder } from './plan';

/** Who camped where, and in which states of its subject. `turn` is the way their rows run. */
export interface Ground extends Camp { at: P2; turn?: number; on: readonly string[] }
export type Camps = Readonly<Record<string, Ground>>;

/** `east` and `south`: feet from the place to what its plan calls the middle. */
export function* pitch(b: Builder, camps: Camps, is: string, [east, south]: P2): Generator<void> {
  const lane = (pts: readonly P2[], wide: number, way: Way) => b.lane(pts.map(([x, z]): P2 => [x - east, z - south]), wide, way);
  for (const [k, c] of Object.values(camps).entries()) {
    if (!c.on.includes(is)) continue;
    const r = Raise.from(war.id, war.parts, common, 100 + k), at = r.apart(...c.at, c.turn ?? 0), [w, d] = sizeOf(c), s = Math.sin(c.turn ?? 0), q = Math.cos(c.turn ?? 0);
    yield* tents(at, c);
    settle(r.parts);
    for (const p of r.parts) if (p.shape.includes(':beast-horse')) p.seen = 5;
    b.build(r.parts, -east, -south, 0);
    const on = (u: number, v: number): P2 => [c.at[0] + u * q - v * s, c.at[1] + u * s + v * q];
    // Bare earth under the rows, in bands, so that it ends where the tents do.
    if (c.manner && c.manner !== 'rows' && w > d - 120) { const wide = (d - 120) * 0.9, u = Math.max(0, w * 0.47 - wide / 2); lane([on(-u, 70), on(u, 70)], wide, Way.Trodden); }
    else if (c.manner && c.manner !== 'rows') lane([on(0, -d * 0.32), on(0, d * 0.36)], w * 0.5, Way.Trodden);
    else { const bands = Math.ceil(c.rows / 2), deep = (d - 130) / bands, half = w / 2 - deep * 0.5 - 14; for (let i = 0; i < bands; i++) { const v = -d / 2 + 105 + (i + 0.5) * deep, u = half + (i % 2 ? 12 : -12); lane([on(-u, v), on(u, v)], deep + 14, Way.Trodden); } lane([on(-60, -d / 2 + 60), on(60, -d / 2 + 60)], 110, Way.Trodden); }
    lane([on(0, -d / 2), on(0, d / 2 + 60)], 26, Way.Dirt);
    yield;
  }
}
/** Where woods and fields keep away: under every camp, whether it stands that day or not. */
export const roomFor = (camps: Camps, [east, south]: P2) => Object.values(camps).map((c) => ({ x: c.at[0] - east, z: c.at[1] - south, r: Math.hypot(...sizeOf(c)) / 2 + 60 }));
