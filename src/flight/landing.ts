// Going down to stand on the ground, and up again.
import type { Ctx, Place, XY } from '../contracts';
import type { Rig } from './rig';
import { clamp } from './view';

const TOWNS = new Set(['city', 'town', 'village', 'fortress', 'stedding']);

export class Landing {
  private from = 1.2;   // height in miles to go back up to

  constructor(private readonly ctx: Ctx, private readonly rig: Rig) {}

  /** Without a point: the chief town near the middle of the screen, else the ground there. */
  land(p?: XY): Promise<void> {
    const { rig } = this;
    if (rig.clear > 0.05) this.from = clamp(rig.clear, 0.3, 3);
    let to = p;
    if (!to) {
      const aim = rig.isSky(0, 0) ? rig.pos : rig.grip(0, 0).p;
      to = this.townNear(aim, clamp(rig.clear * 0.5, 1, 400))?.pos ?? aim;
    }
    return rig.flyTo(to, { land: rig.heading });
  }

  rise() {
    const { rig } = this;
    return rig.flyTo(rig.pos, { altitudeMiles: rig.y + this.from, look: true });
  }

  private townNear(p: XY, miles: number): Place | null {
    let best: Place | null = null, rank = Infinity;
    for (const t of this.ctx.world.places) {
      if (!TOWNS.has(t.type)) continue;
      const far = Math.hypot(this.rig.lapDelta(p[0], t.pos[0]), t.pos[1] - p[1]), r = t.importance * 1.5 + far / miles;
      if (far < miles && r < rank) { rank = r; best = t; }
    }
    return best;
  }
}
