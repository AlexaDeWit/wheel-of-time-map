// Where people can stand in a town, and what they can't walk through. Pure, like plan.ts. Feet from the town's centre.
import type { XY } from '../../contracts';
import { Use, walk } from './basics';
import { deckIn } from './decks';
import { rounded, thinned, Way } from '../../core/ways';
import type { Town } from './plan';
import { BOLE, treeOf } from './trees';

const CLEAR = 15, CELL = 220;
interface Solid { x: number; z: number; turn: number; w: number; d: number }
/** How far a point is from the upright box at `o`, seen from above. 0 inside it. */
function gap(x: number, z: number, b: Float32Array, o: number): number {
  const c = b[o + 2], s = b[o + 3], dx = x - b[o], dz = z - b[o + 1];
  return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b[o + 4] / 2), Math.max(0, Math.abs(dz * c - dx * s) - b[o + 5] / 2));
}

/** All of that in plain numbers, as draft.ts works it out away from the page. */
export interface Walk {
  /** Six for each solid thing: x, z, the cosine and sine of its turn, width and depth. */
  solid: Float32Array<ArrayBuffer>;
  /** A grid of cells: its first column and row, and how many there are. `from` says where each cell starts in `held`, which lists what stands in it. */
  grid: [i: number, j: number, wide: number, deep: number]; from: Uint32Array<ArrayBuffer>; held: Uint32Array<ArrayBuffer>;
  /** Four for each open point of a street: x, z, its direction, and 1 if the street is a main one. */
  open: Float32Array<ArrayBuffer>;
  stand?: readonly [number, number];
  /** Five for each stretch of its streets and paths: both ends, and the width. One that begins where the last one ends goes on from it. */
  ways: Float32Array<ArrayBuffer>;
  /** For each of those, 1 where laying.ts lays stones, on which people stand a little higher. */
  stony: Uint8Array<ArrayBuffer>;
  /** Outside towns, three for each house: the middle of its front wall, and the way that looks. */
  doors: Float32Array<ArrayBuffer>;
  /** Five for each thing that somebody sells from: x, z, the way its front looks, the feet it stands above the ground, and its depth. */
  stalls?: Float32Array<ArrayBuffer>;
  /** Four for each bench: x, z, the way its front looks, and the feet it stands above the ground. */
  benches?: Float32Array<ArrayBuffer>;
  /** Five for each row of onlookers: x, z, the way their front looks, the feet they stand above the ground, and how long it is. */
  crowds?: Float32Array<ArrayBuffer>;
  /** Two for each ring of dancers: the middle of it. */
  dances?: Float32Array<ArrayBuffer>;
  /** Four for each soldier or beast on guard, and each guest at a gathering: what it is (see Guard in acts.ts), x, z, and the way it looks. */
  posts?: Float32Array<ArrayBuffer>;
}
/** The ground that a shape covers within its box, as shares of it from its middle. */
export type Outline = { x: number; z: number; w: number; d: number }[];
/** `outline` gives that of a shape, or null for one that fills its box: see outline.ts, which needs all the kits and so stays off the page. */
type OutlineOf = (shape: string) => Outline | null;
export function walkOf(town: Town, outline?: OutlineOf): Walk {
  for (const steps = walkSteps(town, outline); ;) { const s = steps.next(); if (s.done) return s.value; }
}
/** The same, a little at a time. */
export function* walkSteps(town: Town, outline: OutlineOf = () => null): Generator<void, Walk> {
  const list: Solid[] = [], open: number[] = [], asked = new Set<string>();
  for (const h of town.homes) { // close.ts draws houses along the front of the plot, with yards behind
    const { deep } = h, v = (h.d - deep) / 2;
    list.push({ x: h.x - v * Math.sin(h.turn), z: h.z + v * Math.cos(h.turn), turn: h.turn, w: h.w, d: deep });
  }
  for (const s of town.solid ?? []) list.push(s);
  const deck = deckIn(town.parts);
  for (const p of town.parts) {
    if (/:(ramp|street-stair|wild-great-root)$/.test(p.shape)) continue; // paths go over a Great Tree's roots, and up stairs
    // On a hill of its own a garden has walls and trunks too, and one walks under its boughs and arbours.
    const lift = deck ? deck.ft(p.x, p.z) : 0;
    if (lift && (/:(terrace|terrace-hill|climb-limbs|climb-leaves|crown-bloom|hoops|hoop-leaves|hoop-roses)$/.test(p.shape) || p.up + p.h < lift + 5)) continue;
    if (p.up > lift + 14 || p.up + p.h < 1 || p.home || p.h < 5 || p.use === Use.Ground || p.shape === 'field' || p.shape === 'strip' || p.shape === 'floor' || p.shape === 'bridge') continue;
    if (treeOf(p.shape)) list.push({ ...p, w: p.w * BOLE, d: p.d * BOLE }); else {
      const own = outline(p.shape), c = Math.cos(p.turn), s = Math.sin(p.turn);
      if (!own) list.push(p); else for (const o of own) { const u = o.x * p.w, v = o.z * p.d; list.push({ x: p.x + u * c - v * s, z: p.z + u * s + v * c, turn: p.turn, w: o.w * p.w, d: o.d * p.d }); }
      if (!asked.has(p.shape)) { asked.add(p.shape); yield; } // the first of its shape has to be modelled
    }
  }
  let n = 0;
  const step = town.radius > 7000 ? 90 : 40; // a great city has thousands of streets
  for (const st of town.streets) { if (++n % 12 === 0) yield; if (!st.canal) for (const [x, z, turn] of walk(st.pts, () => step)) if (!town.blocked(x, z)) open.push(x, z, turn, +(st.width > 30)); }
  yield;
  const solid = new Float32Array(list.length * 6), over = (s: Solid) => {
    const r = Math.hypot(s.w, s.d) / 2 + CLEAR;
    return [s.x - r, s.z - r, s.x + r, s.z + r].map((v) => Math.floor(v / CELL));
  };
  let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity;
  list.forEach((s, n) => {
    solid.set([s.x, s.z, Math.cos(s.turn), Math.sin(s.turn), s.w, s.d], n * 6);
    const [a, b, c, d] = over(s);
    i0 = Math.min(i0, a); j0 = Math.min(j0, b); i1 = Math.max(i1, c); j1 = Math.max(j1, d);
  });
  yield;
  const wide = list.length ? i1 - i0 + 1 : 0, deep = list.length ? j1 - j0 + 1 : 0, from = new Uint32Array(wide * deep + 1);
  const each = (visit: (cell: number, n: number) => void) => list.forEach((s, n) => { const [a, b, c, d] = over(s); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) visit((j - j0) * wide + i - i0, n); });
  each((cell) => { from[cell + 1]++; });
  yield;
  for (let c = 0; c < wide * deep; c++) from[c + 1] += from[c];
  const next = from.slice(), held = new Uint32Array(from[wide * deep]);
  each((cell, n) => { held[next[cell]++] = n; });
  yield;
  // The same curves that paint.ts draws.
  const ways: number[] = [], stony: number[] = [], doors: number[] = [];
  // Nobody walks on a stream or a pond, nor along the bare bank that is drawn beneath it.
  const wet = new Set(town.lanes.filter((l) => l.way === Way.Water).map((l) => String(l.pts)));
  for (const st of [...town.streets.filter((s) => !s.canal), ...town.lanes.filter((l) => l.way !== Way.Grass && l.way !== Way.Plots && !l.ash && !l.lonely && !wet.has(String(l.pts)))]) {
    if (++n % 20 === 0) yield;
    let run: XY[] = [];
    const end = () => { const out: number[] = []; if (run.length > 1) thinned(run, st.width, 0, out, town.radius > 3000 ? st.width * 0.1 : undefined); for (let i = 0; i < out.length; i += 6) { ways.push(out[i], out[i + 1], out[i + 2], out[i + 3], st.width); stony.push('stone' in st && st.stone !== undefined ? 1 : 0); } run = []; };
    for (const p of rounded(st.pts)) if (town.blocked(p[0], p[1]) || town.floored?.(p[0], p[1]) === false) end(); else run.push(p);
    end();
  }
  if (!town.urban) for (const h of town.homes) if (!h.was) doors.push(h.x - (h.d / 2) * Math.sin(h.turn), h.z + (h.d / 2) * Math.cos(h.turn), h.turn);
  return { solid, grid: [i0, j0, wide, deep], from, held, open: new Float32Array(open), stand: town.stand, ways: new Float32Array(ways), stony: new Uint8Array(stony), doors: new Float32Array(doors) };
}

export class Walkable {
  readonly walk: Walk;
  constructor(of: Town | Walk) { this.walk = 'held' in of ? of : walkOf(of); }
  /** Is there something solid within `room` feet, at most 15? */
  solid(x: number, z: number, room = 0): boolean {
    const { solid: s, grid: [i0, j0, wide, deep], from, held } = this.walk, i = Math.floor(x / CELL) - i0, j = Math.floor(z / CELL) - j0;
    if (!(i >= 0 && j >= 0 && i < wide && j < deep)) return false;
    for (let k = from[j * wide + i]; k < from[j * wide + i + 1]; k++) if (gap(x, z, s, held[k] * 6) <= room) return true;
    return false;
  }
  /** The open point of a street nearest to (x, z), and the direction to look in: 0 east, a quarter turn south. */
  spot(x: number, z: number, wet = (_x: number, _z: number) => false): { x: number; z: number; look: number } | null {
    const { open, stand } = this.walk;
    if (stand) { const [sx, sz] = stand; return { x: sx, z: sz, look: Math.atan2(-sz, -sx) }; }
    const all: { x: number; z: number; turn: number; far: number }[] = [];
    for (let o = 0; o < open.length; o += 4) all.push({ x: open[o], z: open[o + 1], turn: open[o + 2], far: Math.hypot(open[o] - x, open[o + 1] - z) - open[o + 3] * 120 }); // a main street is worth a few steps
    for (const reach of [400, 1600, 6000, Infinity]) {
      const hit = all.filter((o) => o.far < reach).sort((a, b) => a.far - b.far).find((o) => !this.solid(o.x, o.z, CLEAR - 0.01) && !wet(o.x, o.z));
      if (hit) return { x: hit.x, z: hit.z, look: hit.x * Math.cos(hit.turn) + hit.z * Math.sin(hit.turn) > 0 ? hit.turn + Math.PI : hit.turn };
    }
    return null;
  }
}
