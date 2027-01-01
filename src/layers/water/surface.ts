// Where the water of a river stands at a point, for whoever walks there. Looked up on a grid of cells.
import type { XY } from '../../contracts';
import type { Course } from './course';

export class RiverSurface {
  private readonly cells = new Map<number, { c: Course; from: number; to: number }[]>();
  private readonly columns: number;
  /** Side of a cell in miles: about 2, and a whole number to a lap. */
  private readonly cell: number;

  constructor(rivers: readonly Course[], private readonly lap: number) {
    this.columns = Math.round(lap / 2);
    const cell = (this.cell = lap / this.columns);
    for (const c of rivers) for (const { from, to, minX, minY, maxX, maxY } of c.pieces()) {
      const piece = { c, from, to }; // one for all its cells, as there are tens of thousands
      const wide = Math.max(c.place(from).halfWidth, c.place(to).halfWidth);
      for (let i = Math.floor((minX - wide) / cell); i <= Math.floor((maxX + wide) / cell); i++) {
        for (let j = Math.floor((minY - wide) / cell); j <= Math.floor((maxY + wide) / cell); j++) {
          const key = this.key(i, j), list = this.cells.get(key);
          if (list) list.push(piece); else this.cells.set(key, [piece]);
        }
      }
    }
  }

  private key(column: number, row: number) {
    return row * this.columns + (((column % this.columns) + this.columns) % this.columns);
  }

  /** Feet above sea level of the highest river surface at a point, or null on dry land. */
  feetAt([x, y]: XY): number | null {
    let best: number | null = null;
    for (const { c, from, to } of this.cells.get(this.key(Math.floor(x / this.cell), Math.floor(y / this.cell))) ?? []) {
      // Step along the curve to the point abreast of (x, y). On a sharp bend the steps can overshoot, so they
      // shrink when they turn back, and the nearest point seen counts.
      let s = (from + to) / 2, near = s, off = Infinity, wide = 0, last = 0, gain = 1;
      for (let i = 0; i < 16; i++) {
        const p = c.place(s);
        let ex = x - p.x;
        ex -= Math.round(ex / this.lap) * this.lap;
        const ey = y - p.y, d = Math.hypot(ex, ey), step = ex * p.ny - ey * p.nx;
        if (d < off) { off = d; near = s; wide = p.halfWidth; }
        if (step * last < 0) gain /= 2;
        last = step;
        const next = Math.min(to, Math.max(from, s + step * gain));
        if (Math.abs(next - s) < 1e-5) break;
        s = next;
      }
      if (off <= wide) best = Math.max(best ?? 0, c.waterFt(near));
    }
    return best;
  }
}
