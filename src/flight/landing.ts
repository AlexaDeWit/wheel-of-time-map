// Going down to stand in a street, and up again.
import type { Ctx, Place, XY } from '../contracts';
import { footprints, isBlocked, standingSpot } from '../layers/settlements/footprint';
import { AFOOT, type Rig } from './rig';
import { clamp, RAD } from './view';

const TOWNS = new Set(['city', 'town', 'village', 'fortress', 'stedding']);
const HOVER = 0.9;    // miles above a town while its streets are laid out
const PATIENCE = 2.5; // seconds to wait for that

/** Great buildings, in miles: nobody lands `within` this of the middle, but stands `back` from it to the south. */
const STAND_BACK: Record<string, { within: number; back: number }> = { 'white-tower': { within: 0.22, back: 0.45 }, 'stone-of-tear': { within: 0.8, back: 1 } };

interface Goal { p: XY; /** Something to look at on arrival. */ facing?: XY; town: string | null }

export class Landing {
  private from = 1.2;   // height in miles to go back up to
  private wait: { goal: Goal; left: number; askIn: number; done: () => void } | null = null;
  private walking = false;

  constructor(private readonly ctx: Ctx, private readonly rig: Rig) {}

  /** Gives up on waiting for streets. */
  cancel() {
    this.wait?.done();
    this.wait = null;
  }

  /** Without a point: the chief town near the middle of the screen, else the ground there. */
  land(p?: XY): Promise<void> {
    const { rig } = this;
    this.cancel();
    if (rig.clear > 0.05) this.from = clamp(rig.clear, 0.3, 3);
    const goal = this.goalAt(p ?? this.aim()), spot = standingSpot(goal.p);
    if (spot || !goal.town || footprints.has(goal.town) && this.miles(rig.pos, goal.p) < 2) return this.down(goal, spot);
    // Its streets are laid out once it is near. Go there, and look at it meanwhile.
    return new Promise((done) => {
      void rig.flyTo(goal.p, { altitudeMiles: rig.groundAt(goal.p) + clamp(rig.clear, 0.3, HOVER), look: true }).then(() => {
        if (rig.cut) done(); else this.wait = { goal, left: PATIENCE, askIn: 0, done };
      });
    });
  }

  rise() {
    const { rig } = this;
    this.cancel();
    return rig.flyTo(rig.pos, { altitudeMiles: rig.y + this.from, look: true });
  }

  /** `idle` is true while no hand is on the controls. */
  update(dt: number, idle: boolean) {
    const { rig, wait } = this;
    if (wait) {
      wait.left -= dt;
      if ((wait.askIn -= dt) > 0) return;
      wait.askIn = 0.25;
      const spot = standingSpot(wait.goal.p);
      if (!spot && wait.left > 0) return;
      this.wait = null;
      void this.down(wait.goal, spot).then(wait.done);
      return;
    }
    // Someone who came down through a roof steps out into the street.
    if (rig.clear >= AFOOT) this.walking = false;
    else if (idle && !rig.travelling && !this.walking) {
      this.walking = true;
      const spot = isBlocked(rig.pos) ? standingSpot(rig.pos) : null;
      if (spot) void rig.flyTo(spot.pos, { land: spot.headingDeg, seconds: 0.8 });
    }
  }

  private down({ p, facing }: Goal, spot: ReturnType<typeof standingSpot>) {
    const at = spot?.pos ?? p;
    const towards = facing && Math.atan2(this.rig.lapDelta(at[0], facing[0]), facing[1] - at[1]) / RAD;
    return this.rig.flyTo(at, { land: towards ?? spot?.headingDeg ?? this.rig.heading });
  }
  private miles(a: XY, b: XY) { return Math.hypot(this.rig.lapDelta(a[0], b[0]), b[1] - a[1]); }

  private goalAt(p: XY): Goal {
    const { places } = this.ctx.world;
    const model = places.find((t) => this.miles(p, t.pos) < (STAND_BACK[t.landmark ?? t.id]?.within ?? 0));
    if (model) return { p: [model.pos[0], model.pos[1] - STAND_BACK[model.landmark ?? model.id].back], facing: model.pos, town: this.townNear(p, 1)?.id ?? null };
    const town = this.townNear(p, 1), moved = town && this.miles(p, town.pos) < 0.01 && footprints.get(town.id)?.pos;
    return { p: moved || p, town: town?.id ?? null }; // a town recorded in the water is drawn on the bank
  }
  private aim(): XY {
    const { rig } = this, aim = rig.isSky(0, 0) ? rig.pos : rig.grip(0, 0).p;
    return this.townNear(aim, clamp(rig.clear * 0.5, 1, 400))?.pos ?? aim;
  }
  private townNear(p: XY, miles: number): Place | null {
    let best: Place | null = null, rank = Infinity;
    for (const t of this.ctx.world.places) {
      if (!TOWNS.has(t.type)) continue;
      const far = this.miles(p, t.pos), r = t.importance * 1.5 + far / miles;
      if (far < miles && r < rank) { rank = r; best = t; }
    }
    return best;
  }
}
