// Going down to stand on the ground, and up again.
import type { Ctx, Place, XY } from '../contracts';
import { footprints } from '../layers/settlements/footprint';
import type { Rig } from './rig';
import { clamp } from './view';

const TOWNS = new Set(['city', 'town', 'village', 'fortress', 'stedding']);

/** Great buildings, in miles: nobody lands `within` this of the middle, but stands `back` from it to the south. */
const STAND_BACK: Record<string, { within: number; back: number }> = { 'white-tower': { within: 0.22, back: 0.45 }, 'stone-of-tear': { within: 0.8, back: 1 } };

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
    const near = (q: XY) => Math.hypot(rig.lapDelta(q[0], to![0]), to![1] - q[1]);
    const town = this.ctx.world.places.find((t) => TOWNS.has(t.type) && near(t.pos) < 0.01), moved = town && footprints.get(town.id)?.pos;
    if (moved) to = moved; // a town recorded in the water is drawn on the bank
    // Not inside a great building, but back from it, where it can be seen whole.
    const model = this.ctx.world.places.find((t) => near(t.pos) < (STAND_BACK[t.landmark ?? t.id]?.within ?? 0));
    if (model) return rig.flyTo([model.pos[0], model.pos[1] - STAND_BACK[model.landmark ?? model.id].back], { land: 0 });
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
