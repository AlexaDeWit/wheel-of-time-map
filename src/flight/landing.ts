// Going down to stand in a street, and up again.
import type { Ctx, Place, XY } from '../contracts';
import { footprints, isBlocked, standingSpot, type Spot } from '../layers/settlements/footprint';
import { CAMPS } from '../layers/settlements/camps';
import { LONE } from '../layers/settlements/lone-places';
import { isTown } from '../layers/settlements/size';
import { isNamed } from '../story/changes';
import { story } from '../story/date';
import { AFOOT, type Rig } from './rig';
import { clamp, RAD } from './view';

const TOWNS = new Set(['city', 'town', 'village', 'farm', 'fortress', 'stedding']);
const HOVER = 0.9;    // miles above a town while its streets are laid out
const PATIENCE = 2.5; // seconds to wait for that
const ASIDE = 0.1;    // miles that someone may be set down from the point they picked

interface Back { within: number; at: XY; facing?: XY }
/** Great buildings, in miles: nobody lands `within` this of the middle, but stands `at` a place so far east and north of it, and looks at `facing`, or else at the middle.
 *  The White Tower looks south-east, over the Great Square. At the Stone of Tear it is the terrace before the great door. */
export const STAND_BACK: Record<string, Back & { /** For a point further out, where another place may have been meant: the city of Tear has its middle at the foot of the Stone. */ round?: Back }> = {
  'shayol-ghul': { within: 0.5, at: [4.216, 0.5024], facing: [4.1, 0.5024] }, // on the flat place before the cave
  'white-tower': { within: 0.14, at: [0.17, -0.17] }, 'stone-of-tear': { within: 0.25, at: [0.0199, 0.0021], facing: [-0.0398, -0.0042], round: { within: 0.8, at: [0, -1] } }, 'al-thor-farm': { within: 0.01, at: [0, 0] } };

interface Goal { p: XY; /** Something to look at on arrival. */ facing?: XY; /** Set if a town was asked for and not a certain point. */ town: Place | null }

export class Landing {
  private from = 1.2;   // height in miles to go back up to
  private wait: { asked: XY; left: number; askIn: number; done: () => void } | null = null;
  private walking = false;

  constructor(private readonly ctx: Ctx, private readonly rig: Rig) {}

  /** Gives up on waiting for streets. */
  cancel() {
    this.wait?.done();
    this.wait = null;
  }

  /** Without a point: the chief town near the middle of the screen, else the ground there. With a heading: right there, in no street. */
  land(p?: XY, heading?: number): Promise<void> {
    const { rig } = this;
    this.cancel();
    if (rig.clear > 0.05) this.from = clamp(rig.clear, 0.3, 3);
    if (p && heading !== undefined) return rig.flyTo(p, { land: heading });
    const asked = p ?? this.aim(), goal = this.goalAt(asked), spot = this.spotFor(goal), { town } = goal;
    const here = this.miles(rig.pos, goal.p) < 2 && rig.clear < 3; // towns far away forget their streets, but not where they stood
    if (spot || !town || !isTown(town) || (here && footprints.has(town.id))) return this.down(goal, spot);
    // Its streets are laid out once it is near. Go there if need be, and look at it meanwhile.
    return new Promise((done) => {
      const wait = () => { this.wait = { asked, left: PATIENCE, askIn: 0, done }; };
      if (here) { wait(); return; }
      void rig.flyTo(goal.p, { altitudeMiles: rig.groundAt(goal.p) + clamp(rig.clear, 0.3, HOVER), look: true }).then(() => {
        if (rig.cut) done(); else wait();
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
    if (wait && !idle) this.cancel();
    else if (wait) {
      wait.left -= dt;
      if ((wait.askIn -= dt) > 0) return;
      wait.askIn = 0.25;
      const goal = this.goalAt(wait.asked), spot = this.spotFor(goal); // the town may have moved to the bank meanwhile
      if (!spot && wait.left > 0) return;
      this.wait = null;
      void this.down(goal, spot).then(wait.done);
      return;
    }
    // Someone who came down through a roof steps out into the street.
    if (rig.clear >= AFOOT) this.walking = false;
    else if (idle && !rig.travelling && !this.walking && !rig.within) {
      this.walking = true;
      const out = isBlocked(rig.pos) ? rig.openNear(rig.pos, ASIDE / 2) : null;
      if (out) void rig.flyTo(out, { land: rig.outlook(out, rig.heading), seconds: 0.8 });
    }
  }

  /** A point that someone picked is kept to, unless an open street is close by. */
  private spotFor({ p, facing, town }: Goal): Spot | null {
    const spot = standingSpot(p);
    return spot && (town || facing || this.miles(spot.pos, p) < ASIDE) ? spot : null;
  }
  private down({ p, facing }: Goal, spot: Spot | null) {
    const at = spot?.pos ?? this.rig.openNear(p, ASIDE) ?? p;
    const towards = facing && Math.atan2(this.rig.lapDelta(at[0], facing[0]), facing[1] - at[1]) / RAD;
    return this.rig.flyTo(at, { land: towards ?? this.rig.outlook(at, spot?.headingDeg ?? this.rig.heading) });
  }
  private miles(a: XY, b: XY) { return Math.hypot(this.rig.lapDelta(a[0], b[0]), b[1] - a[1]); }

  private goalAt(p: XY): Goal {
    const { places } = this.ctx.world;
    const backs = (t: Place) => { const back = STAND_BACK[t.landmark ?? t.id]; return back ? [back, back.round].find((o) => o && this.miles(p, t.pos) < o.within) : undefined; };
    const model = places.find(backs), stand = model && backs(model), from = ([x, y]: XY): XY => [model!.pos[0] + x, model!.pos[1] + y];
    if (stand) return { p: from(stand.at), facing: from(stand.facing ?? [0, 0]), town: this.townNear(p, 1, isTown) };
    const town = this.townNear(p, 0.01);
    return { p: (town && footprints.get(town.id)?.pos) || p, town }; // a town recorded in the water is drawn on the bank
  }
  private aim(): XY {
    const { rig } = this, aim = rig.isSky(0, 0) ? rig.pos : rig.grip(0, 0).p;
    return this.townNear(aim, clamp(rig.clear * 0.5, 1, 400))?.pos ?? aim;
  }
  private townNear(p: XY, miles: number, fits: (t: Place) => boolean = (t) => TOWNS.has(t.type) || (t.id in CAMPS && isNamed(t.id, story.now)) || !!LONE[t.id]?.visit): Place | null {
    let best: Place | null = null, rank = Infinity;
    for (const t of this.ctx.world.places) {
      if (!fits(t)) continue;
      const far = this.miles(p, t.pos), r = t.importance * 1.5 + far / miles;
      if (far < miles && r < rank) { rank = r; best = t; }
    }
    return best;
  }
}
