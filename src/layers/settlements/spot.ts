// Where people can stand in a town, and what they can't walk through. Pure, like plan.ts. Feet from the town's centre.
import { Use, walk, type Town } from './plan';

const CLEAR = 15, CELL = 220;
interface Solid { x: number; z: number; turn: number; w: number; d: number }
/** How far a point is from an upright box, seen from above. 0 inside it. */
function gap(x: number, z: number, b: Solid): number {
  const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = x - b.x, dz = z - b.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.w / 2), Math.max(0, Math.abs(dz * c - dx * s) - b.d / 2));
}

export class Walkable {
  private readonly cells = new Map<number, Solid[]>();
  private readonly open: { x: number; z: number; turn: number; main: boolean }[] = [];
  constructor(private readonly town: Town) {
    for (const h of town.homes) { // close.ts draws houses along the front of the plot, with yards behind
      const deep = Math.min(h.d, 34), v = (h.d - deep) / 2;
      this.put({ x: h.x - v * Math.sin(h.turn), z: h.z + v * Math.cos(h.turn), turn: h.turn, w: h.w, d: deep });
    }
    for (const s of town.solid ?? []) this.put(s);
    for (const p of town.parts) {
      if (p.up > 14 || p.home || p.h < 5 || p.use === Use.Ground || p.shape === 'field' || p.shape === 'strip' || p.shape === 'floor' || p.shape === 'bridge') continue;
      if (p.shape === 'crown' || p.shape === 'willow') this.put({ ...p, w: p.w * 0.3, d: p.d * 0.3 }); else this.put(p);
    }
    for (const st of town.streets) if (!st.canal) for (const [x, z, turn] of walk(st.pts, () => 40)) if (!town.blocked(x, z)) this.open.push({ x, z, turn, main: st.width > 30 });
  }
  private key(i: number, j: number) { return i * 65536 + j; }
  private put(s: Solid) {
    const r = Math.hypot(s.w, s.d) / 2 + CLEAR;
    for (let i = Math.floor((s.x - r) / CELL); i <= Math.floor((s.x + r) / CELL); i++) for (let j = Math.floor((s.z - r) / CELL); j <= Math.floor((s.z + r) / CELL); j++) {
      const k = this.key(i, j), list = this.cells.get(k);
      if (list) list.push(s); else this.cells.set(k, [s]);
    }
  }
  /** Is there something solid within `room` feet, at most 15? */
  solid(x: number, z: number, room = 0): boolean {
    return this.cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some((b) => gap(x, z, b) <= room) ?? false;
  }
  /** The open point of a street nearest to (x, z), and the direction to look in: 0 east, a quarter turn south. */
  spot(x: number, z: number): { x: number; z: number; look: number } | null {
    if (this.town.stand) { const [sx, sz] = this.town.stand; return { x: sx, z: sz, look: Math.atan2(-sz, -sx) }; }
    for (const reach of [400, 1600, 6000, Infinity]) {
      const near = this.open.map((o) => ({ o, far: Math.hypot(o.x - x, o.z - z) - (o.main ? 120 : 0) })).filter((n) => n.far < reach).sort((a, b) => a.far - b.far); // a main street is worth a few steps
      const hit = near.find(({ o }) => !this.solid(o.x, o.z, CLEAR - 0.01))?.o;
      if (hit) return { x: hit.x, z: hit.z, look: hit.x * Math.cos(hit.turn) + hit.z * Math.sin(hit.turn) > 0 ? hit.turn + Math.PI : hit.turn };
    }
    return null;
  }
}
