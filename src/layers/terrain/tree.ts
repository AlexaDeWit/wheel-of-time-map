// Which tiles to load and which to draw. Knows nothing of three.js or the network, so it can be tested alone.
//
// A tile of depth z is drawn out to `reach * tileSize(z)` miles from the camera and turns into its parent's
// shape over the last part of that, in the shader. Distance is measured flat, with the camera's height above
// ground added, so two tiles always agree about a point they share.
import type { Space, WorldMeta, XY } from '../../contracts';
import { parseTileKey, tileKey, tileSize, type TileId } from '../../core/tiles';
import type { Kept, KeptTile } from './keep';
import { NEIGHBOURS } from './prepare';

export type State = 'empty' | 'fetching' | 'fetched' | 'preparing' | 'prepared' | 'ready' | 'failed';
export interface Node {
  tree: TileTree;
  id: TileId; key: string; size: number; parent: Node | null; kids: (Node | null)[];
  /** Has its own PNG. Others are grown from their parent. */
  baked: boolean;
  open: number;
  state: State;
  png: Uint8Array | null; prepared: KeptTile | null;
  /** Set while ready. */
  data: Kept | null; layer: number; readyAt: number;
  range: Float32Array; baseFt: number; land: number;
  /** Frame it was last needed for the picture, and last wanted at all. */
  used: number; wanted: number;
  /** Frame it was last found to lie where the camera is heading. */
  ahead: number;
  distance: number; tries: number; retryAt: number;
  /** Which date of the land it was made for (`era` in index.ts), and whether it is being made again for a later one. */
  era: number; again: boolean;
  /** While it turns from an older shape of the land into that of the date: the older one's texture layer and base, and since when. */
  was: { layer: number; baseFt: number; since: number } | null;
}
export interface Patch { node: Node; quarter: number; x0: number; z0: number; size: number; clip0: number; clip1: number; distance: number }

export interface View {
  frame: number; space: Space;
  eyeX: number; eyeZ: number;
  /** Camera height above the ground below it, in scene units. */
  eyeUp: number;
  /** Where the camera will be in a moment, for loading ahead. The same as above when it stands still. */
  soon: { x: number; z: number; up: number };
  /** Miles a tile is drawn to, per mile of its size. */
  reach: number;
  sees(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean;
}

export class TileTree {
  readonly roots: Node[] = [];
  readonly patches: Patch[] = [];
  /** Tiles to get: those in view first, then those the camera is heading for, then the coarsest, then the nearest. */
  readonly wants: Node[] = [];
  /** Tiles wanted all round, whichever way the camera looks or flies; those in view that are not loaded; and loaded ones. */
  around = 0; missing = 0; held = 0;
  private readonly lap: number;
  private patchCount = 0;
  private readonly spare: Patch[] = [];
  private readonly at = { x: 0, y: 0, z: 0 };

  finer: ((id: TileId) => boolean) | null = null;
  /** `growTo` is the depth down to which land without baked tiles is grown from its parent. */
  constructor(private readonly meta: WorldMeta, public growTo: number) {
    this.lap = meta.xMax - meta.xMin;
    for (const key of Object.keys(meta.tiles)) {
      const id = parseTileKey(key);
      if (id.z === 0) this.roots.push(this.node(id, null));
    }
  }

  private node(id: TileId, parent: Node | null): Node {
    const key = tileKey(id), baked = key in this.meta.tiles;
    let open = 0;
    if (baked && parent) NEIGHBOURS.forEach(([dx, dy], k) => {
      const n = { z: id.z, tx: id.tx + dx, ty: id.ty + dy }, s = tileSize(id.z), { xMin, xMax, yMin, yMax } = this.meta;
      const offMap = (n.tx + 1) * s <= xMin || n.tx * s >= xMax || (n.ty + 1) * s <= yMin || n.ty * s >= yMax;
      if (!offMap && !(tileKey(n) in this.meta.tiles)) open |= 1 << k;
    });
    return {
      tree: this, id, key, size: tileSize(id.z), parent, kids: [null, null, null, null], baked, open, state: 'empty', png: null, prepared: null,
      data: null, layer: -1, readyAt: 0, range: new Float32Array([0, 0, 0, 0, 0, 0, 0, 0]), baseFt: 0, land: 0,
      used: -1, wanted: -1, ahead: -1, distance: 0, tries: 0, retryAt: 0, era: 0, again: false, was: null,
    };
  }

  private kid(n: Node, q: number): Node | null {
    const known = n.kids[q];
    if (known) return known;
    const id = { z: n.id.z + 1, tx: n.id.tx * 2 + (q & 1), ty: n.id.ty * 2 + (q >> 1) };
    if (!(tileKey(id) in this.meta.tiles) && !(n.state === 'ready' && n.land & (1 << q) && this.grows(id))) return null;
    return (n.kids[q] = this.node(id, n));
  }

  /** Past growTo, only where a form asks for it (core/reshape), or beside a baked tile, whose edge fades into the grown one. */
  private grows(id: TileId) {
    return id.z <= this.growTo || this.finer?.(id) || NEIGHBOURS.some(([dx, dy]) => tileKey({ z: id.z, tx: id.tx + dx, ty: id.ty + dy }) in this.meta.tiles);
  }

  /** Fills `patches` and `wants` for this frame. */
  select(v: View) {
    this.wants.length = 0;
    this.patchCount = 0;
    this.around = this.missing = this.held = 0;
    for (const r of this.roots) this.visit(r, v, true, true);
    this.spare.push(...this.patches.splice(this.patchCount));
    this.patches.sort((a, b) => a.distance - b.distance);
    this.wants.sort((a, b) => Number(b.used === v.frame) - Number(a.used === v.frame) || Number(b.ahead === v.frame) - Number(a.ahead === v.frame) || a.id.z - b.id.z || a.distance - b.distance);
  }

  /** `here` is false for a tile wanted only for where the camera is heading. */
  private visit(n: Node, v: View, inView: boolean, here: boolean) {
    n.wanted = v.frame;
    if (here) this.around++;
    if (inView) n.used = v.frame;
    if (n.state === 'ready') this.held++;
    else { this.wants.push(n); if (inView) this.missing++; }
    const { xMin, xMax } = this.meta, size = tileSize(n.id.z), half = size / 2, reach = v.reach * half;
    // Before its own heights arrive, a tile borrows its parent's.
    const known = n.state === 'ready', from = known ? n : n.parent, fall = this.quarterOf(n);
    for (let q = 0; q < 4; q++) {
      const west = n.id.tx * size + (q & 1) * half, north = n.id.ty * size + (q >> 1) * half + half;
      const c0 = Math.max(west, xMin), c1 = Math.min(west + half, xMax);
      if (c0 >= c1) continue; // past the seam, where the far side's tiles take over
      const mid = (c0 + c1) / 2, at = v.space.toScene([mid, north], 0, this.at);
      const x0 = at.x - (mid - west), z0 = at.z, clip0 = at.x - (mid - c0), clip1 = at.x + (c1 - mid);
      const dx = Math.max(0, clip0 - v.eyeX, v.eyeX - clip1), dz = Math.max(0, z0 - v.eyeZ, v.eyeZ - z0 - half);
      const distance = Math.hypot(dx, dz, v.eyeUp), { x: sx, z: sz, up: sup } = v.soon;
      const soon = Math.hypot(Math.max(0, clip0 - sx, sx - clip1), Math.max(0, z0 - sz, sz - z0 - half), sup);

      let lo = -36_000, hi = 45_000;
      if (from) {
        const k = known ? q : fall, r = from.range;
        lo = r[k * 2]; hi = r[k * 2 + 1];
        if (known && n.parent) { lo = Math.min(lo, n.parent.range[fall * 2]); hi = Math.max(hi, n.parent.range[fall * 2 + 1]); }
      }
      const up = v.space.exaggeration / 6000;
      const seen = inView && v.sees(clip0, lo * up - half * SKIRT, z0, clip1, hi * up, z0 + half);

      const near = distance < reach * LEAD, kid = near || soon < reach ? this.kid(n, q) : null;
      if (kid) {
        const due = distance < reach;
        kid.distance = Math.min(distance, soon);
        if (soon < reach) kid.ahead = v.frame;
        this.visit(kid, v, seen && due, here && near);
        if (due && kid.state === 'ready') continue;
      }
      if (seen && known) this.patch(n, q, x0, z0, half, clip0, clip1, distance);
    }
  }

  private patch(node: Node, quarter: number, x0: number, z0: number, size: number, clip0: number, clip1: number, distance: number) {
    const p = this.patches[this.patchCount] ?? this.spare.pop() ?? {} as Patch;
    this.patches[this.patchCount++] = Object.assign(p, { node, quarter, x0, z0, size, clip0, clip1, distance });
  }

  /** Which quarter of its parent a tile fills. */
  quarterOf(n: Node) { return (n.id.tx & 1) + (n.id.ty & 1) * 2; }

  /** The finest ready tile holding a point, whatever lap x is on. Leaves the wrapped x in `wrappedX`.
   *  Asked thousands of times a frame, mostly about neighbouring points, so it starts from its last answer. That
   *  one's ancestors stay ready as long as it does, since only tiles without ready kids are let go. */
  finest(p: XY): Node | null {
    const { xMin } = this.meta, y = p[1], x = p[0] - Math.floor((p[0] - xMin) / this.lap) * this.lap;
    this.wrappedX = x;
    let at: Node | null = this.last;
    while (at && (at.state !== 'ready' || !holds(at, x, y))) at = at.parent;
    at ??= this.roots.find((r) => holds(r, x, y)) ?? null;
    if (at?.state !== 'ready') return null;
    for (let n: Node = at; ;) {
      const { id: { tx, ty }, size }: Node = n;
      const k: Node | null = n.kids[(x >= (tx + 0.5) * size ? 1 : 0) + (y >= (ty + 0.5) * size ? 2 : 0)];
      if (k?.state !== 'ready') return (this.last = n);
      n = k;
    }
  }
  private last: Node | null = null;
  wrappedX = 0;

  /** The loaded tile that has gone unneeded the longest, or null if all are in use. `keepWanted` also spares
   *  tiles that are only wanted out of view. */
  oldest(frame: number, keepWanted: boolean): Node | null {
    let best: Node | null = null;
    const look = (n: Node) => {
      let leaf = true;
      for (const k of n.kids) if (k?.state === 'ready') { leaf = false; look(k); }
      if (!leaf || !n.parent || n.used === frame || (keepWanted && n.wanted === frame)) return;
      if (!best || Math.max(n.used, n.wanted) < Math.max(best.used, best.wanted)) best = n;
    };
    for (const r of this.roots) look(r);
    return best;
  }

  /** Forgets downloads that nothing has wanted since a frame, and empty branches. */
  sweep(since: number) {
    const look = (n: Node) => {
      for (const k of n.kids) if (k) look(k);
      if (n.parent && n.wanted < since && (n.state === 'fetched' || n.state === 'empty' || n.state === 'failed')) this.drop(n);
    };
    this.roots.forEach(look);
  }

  /** Forgets a tile's contents. */
  drop(n: Node) {
    Object.assign(n, { state: 'empty', png: null, prepared: null, data: null, layer: -1, was: null });
    const q = this.quarterOf(n);
    // A late tile may have been replaced meanwhile. Its successor stays.
    if (n.parent?.kids[q] === n && n.kids.every((k) => !k)) n.parent.kids[q] = null;
  }
}

/** Tiles load this much further out than they are drawn. By then they have their parent's shape, so nobody sees them come in. */
const LEAD = 1.08;
const holds = ({ id: { tx, ty }, size }: Node, x: number, y: number) =>
  x >= tx * size && x < (tx + 1) * size && y >= ty * size && y < (ty + 1) * size;

/** How far the hidden flap round each patch hangs down, per mile of patch. It covers gaps while tiles load. */
export const SKIRT = 0.04;
