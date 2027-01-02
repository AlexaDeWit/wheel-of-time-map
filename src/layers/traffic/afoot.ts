// Draws those who go on foot on the roads, in the dress of the land. timetable.ts says where each one is, and src/people what
// they look like. Nobody is kept who is out of sight: whoever comes into view is made anew, always the same.
import type { Ctx, Place, StylePack } from '../../contracts';
import { FEET_PER_MILE } from '../../contracts';
import { standingFt } from '../../core/ground';
import type { Crowd, Person } from '../../people/crowd';
import { dressed, type Dressed } from '../../people/dresser';
import type { Folk, Look } from '../../people/format';
import type { MoveName } from '../../people/moves';
import { shown } from '../../people/room';
import { folkOf, LATE, outAt } from '../townsfolk/who';
import { chance, ease, SORTS, type How, type Party } from './rounds';
import { cartOr, isFlock, LONG } from './rigs';
import { PACES, type Spot, type Timetable, type Trip } from './timetable';

/** Of all in view at once. Over it, people show only from nearer by. With those of the streets it makes 1,500 at the most. */
const MOST = { low: 120, mid: 300, high: 700 } as const;
/** Milliseconds a frame for making people, and seconds in which they come. */
const SLICE = 1, COME = 0.6;
const TALL = 6.3, WALKS: readonly MoveName[] = ['walk', 'carry', 'shoulder', 'staff'];
/** How many go together, one after another: most go alone. */
const ALONE = 0.42, PAIR = 0.8;
/** Feet from the middle of a cart to the driver who walks beside its oxen: ahead, and to the side away from other carts. */
/** Share of people who are out when the flocks are brought in. */
const DUSK = 0.5;
/** Feet that somebody keeps behind a flock. */
const HERDER = 5;
/** Feet that those on foot step aside, more or less. */
const GIVES = 9;
const DRIVER = { ahead: 5.5, side: 4.2 };
type Kit = typeof import('../townsfolk/wardrobe') & { placeOf: typeof import('../../people/moves').placeOf };
interface Walker { who: Person; behind: number; aside: number; walk: number; stand: number; pace: number; lift: number; seen: number; here: number }
/** `late`: they are out as long as more than this share of people are. */
interface Group { folk: Walker[]; seen: number; late: number }

export class Afoot {
  private kit: Kit | null = null; private crowd: Crowd | null = null;
  private sewn = new Map<string, Dressed>(); private asked = new Set<string>(); private ready = new Set<string>();
  private groups = new Map<string, Group>();
  private gone = false; private loading = false; private frame = 0; private until = 0; private out = 1; private dt = 0;
  private readonly spot = {} as Spot; private readonly ahead = {} as Spot; private readonly at = { x: 0, y: 0, z: 0 };
  private readonly lands: { place: Place; dress: string }[];
  private readonly dressOf = new Map<Timetable, [string | undefined, string | undefined]>();
  private readonly closets = new Map<string, { look: Look; moves: MoveName[]; to: number }[]>();
  constructor(private readonly ctx: Ctx) { this.lands = ctx.world.places.flatMap((place) => { const dress = folkOf(place); return dress && place.type !== 'stedding' ? [{ place, dress }] : []; }); }

  private load() {
    if (this.loading) return;
    this.loading = true;
    void Promise.all([import('../townsfolk/wardrobe'), import('../../people/moves')]).then(([a, { placeOf }]) => { if (!this.gone) this.kit = { ...a, placeOf }; });
  }
  private sew(dress: string) {
    this.asked.add(dress);
    void dressed(dress).then((d) => { if (this.gone) return; this.sewn.set(dress, d); void this.open(this.ctx.style); });
  }
  private async open(style: StylePack) {
    const bones = this.sewn.values().next().value?.bones, { kit, ctx } = this;
    if (!bones || !kit) return;
    if (!this.crowd) {
      const cloth = await kit.clothOf(style.id);
      if (this.gone || ctx.style !== style) return;
      this.crowd ??= new kit.Crowd(ctx, style, cloth, bones);
    }
    const mine = this.crowd;
    for (const [id, { models }] of this.sewn) if (!this.ready.has(id)) void Promise.all(models.map((m) => mine.model(m))).then(() => { if (this.crowd === mine) this.ready.add(id); });
  }
  /** The dress of the land at a place on the road: that of the nearest town. */
  private landAt(t: Timetable, s: number): string | undefined {
    const { road } = t.office, q = road.place(Math.min(road.length, Math.max(0, s))), lap = this.ctx.world.meta.xMax - this.ctx.world.meta.xMin;
    let best: string | undefined, least = Infinity;
    for (const { place: { pos: [x, y] }, dress } of this.lands) { const dx = x - q.x, far = Math.hypot(dx - Math.round(dx / lap) * lap, y - q.y); if (far < least) { least = far; best = dress; } }
    return best;
  }
  /** Miles from which anybody on foot shows. */
  get reach(): number { const { camera, renderer } = this.ctx; return (this.crowd ? this.crowd.reach(TALL) : (TALL * camera.projectionMatrix.elements[5] * renderer.domElement.height) / 5) / FEET_PER_MILE; }

  begin(dt: number) {
    this.frame++; this.dt = dt;
    this.until = performance.now() + (dt > 0.05 ? dt * 40 : SLICE);
    const to = this.ctx.style.uniforms.uWheelDir?.value as { y: number } | undefined;
    this.out = to ? outAt(to.y) : LATE + (1 - LATE);
  }
  /** One party of a timetable, or the driver of its cart. */
  show(t: Timetable, n: number, trip: Trip, how: How): void {
    const key = `${n} ${trip.slot} ${trip.turn}`, { crowd, kit, spot } = this;
    let g = this.groups.get(key);
    if (!g) {
      const seed = (((n * 7919 + trip.slot) * 31 + trip.turn) * 2654435761) >>> 0, drives = t.office.pace === PACES.carts;
      let dress = this.dressOf.get(t);
      if (!dress) this.dressOf.set(t, (dress = [this.landAt(t, t.office.gate), this.landAt(t, t.office.gate + (t.office.pace.turn ? 0 : t.office.way * t.office.room))]));
      const id = dress[chance(seed % 9973, 0.3) < 0.5 ? 0 : 1];
      if (!id) return;
      if (!this.asked.has(id)) { this.load(); this.sew(id); }
      if (!kit || !crowd || !this.ready.has(id) || performance.now() > this.until) { if (kit && !crowd) void this.open(this.ctx.style); return; }
      const folk = kit.allFolk.find((f) => f.id === id)!;
      g = { folk: [], seen: 0, late: drives ? -1 : chance(seed % 9973, 0.77) };
      const team = drives ? cartOr(trip, t.office) : undefined;
      if (team && isFlock(team)) { g.late = DUSK; g.folk.push(this.walker(folk, seed, LONG[team] / 2 + HERDER, 0, t.speed, team === 'sheep')); }
      else if (team === 'cart') g.folk.push(this.walker(folk, seed, -DRIVER.ahead, DRIVER.side * t.office.way, t.speed, true));
      else if (!team) {
        const k = chance(seed % 9973, 0.11), many = k < ALONE ? 1 : k < PAIR ? 2 : 3 + (seed % 2);
        for (let i = 0; i < many; i++) g.folk.push(this.walker(folk, seed + i * 104729, Math.floor(i / 2) * 5.5 + 2.2 * chance(i, seed % 97), many === 1 ? 0 : i % 2 ? 1.1 : -1.1, t.speed, i < 2));
      }
      this.groups.set(key, g);
    }
    this.place(g, g.late < this.out, (w) => {
      const s = t.at(trip, w.behind, w.aside, spot, how), turn = s.resting ? 0 : Math.atan((how.rate * GIVES) / t.speed) * (s.leg === 'back' ? -1 : 1) * t.office.way * Math.sign(t.office.pace.out), { dx, dy } = s;
      // Turned a little towards where they step aside.
      s.dx = dx * Math.cos(turn) - dy * Math.sin(turn); s.dy = dy * Math.cos(turn) + dx * Math.sin(turn);
      return s;
    });
  }
  /** How much of the day's flocks are still out: none by night. */
  get day(): number { return ease((this.out - DUSK) / 0.3 + 0.5); }
  private readonly people = new Map<Party, number>();
  /** Those who walk with a caravan of the Tuatha'an, `d` miles into its round. */
  follow(party: Party, d: number, pull: number, lift: number, near: (x: number, y: number) => boolean): void {
    const { crowd, kit, spot, ahead } = this;
    let n = this.people.get(party);
    if (n === undefined) this.people.set(party, (n = this.people.size));
    const folk = kit?.allFolk.find((f) => f.people === 'tuathaan');
    if (!kit) this.load();
    if (folk && !this.asked.has(folk.id)) this.sew(folk.id);
    if (!folk || !kit || !crowd || !this.ready.has(folk.id)) { if (kit && !crowd) void this.open(this.ctx.style); return; }
    const pace = (SORTS[party.sort].mph * FEET_PER_MILE) / 3600;
    party.foot!.forEach((f, i) => {
      const key = `c${n} ${i}`, at = (w: { behind: number; aside: number }) => {
        party.round.at(d - w.behind / FEET_PER_MILE, w.aside, spot); party.round.at(d - (w.behind - 2) / FEET_PER_MILE, w.aside, ahead);
        const run = Math.hypot(ahead.x - spot.x, ahead.y - spot.y) || 1;
        spot.dx = (ahead.x - spot.x) / run; spot.dy = (ahead.y - spot.y) / run; spot.resting = false;
        return spot;
      };
      let g = this.groups.get(key);
      if (!g) {
        const s = at(f);
        if (!near(s.x, s.y) || performance.now() > this.until) return;
        this.groups.set(key, (g = { folk: [this.walker(folk, f.seed, f.behind, f.aside, pace, i % 4 !== 3)], seen: 0, late: chance(f.seed % 9973, 0.77) }));
      } else { const s = at(f); if (!near(s.x, s.y)) return; }
      // At night most are in their beds on wheels.
      this.place(g, g.late < this.out, at, pull, lift);
    });
  }
  private place(g: Group, out: boolean, stand: (w: Walker) => Spot, pull = 0, lift = 0) {
    const { at, ctx: { space, terrain, camera } } = this;
    g.seen = this.frame;
    // By night most are at home. Carters have their lanterns.
    for (const w of g.folk) {
      const s = stand(w), deck = standingFt(terrain, [s.x, s.y]);
      space.toScene([s.x, s.y], deck, at);
      // On a bridge they come nearer to the eye, as the bridge and the wagons do.
      const over = pull ? Math.min(1, Math.max(0, (deck - Math.max(0, terrain.elevFt([s.x, s.y]))) / 8)) : 0, near = 1 - pull * over, x = at.x - camera.position.x, y = at.y - camera.position.y, z = at.z - camera.position.z;
      const p = w.who;
      w.here = Math.min(1, Math.max(0, w.here + (out ? this.dt : -this.dt) / COME)); p.here = w.here;
      p.x = x * near * FEET_PER_MILE; p.y = (y + (over ? lift * over * Math.hypot(x, y, z) : 0)) * near * FEET_PER_MILE + w.lift; p.z = z * near * FEET_PER_MILE;
      p.yaw = Math.atan2(s.dx, -s.dy);
      p.move = s.resting ? w.stand : w.walk; p.pace = s.resting ? 0.15 : w.pace;
    }
  }
  /** Somebody who walks, by how common their look is. Merchants' finery and children stay out of the front of a party. */
  private walker(folk: Folk, seed: number, behind: number, aside: number, speed: number, grown: boolean): Walker {
    const kit = this.kit!, key = `${folk.id}/${grown}`;
    let list = this.closets.get(key);
    if (!list) {
      let to = 0;
      list = folk.looks.flatMap((look) => { const moves = look.moves.filter((m) => WALKS.includes(m)); return moves.length && look.weight !== 0 && look.where !== 'city' && !(grown && look.build.frame === 'child') ? [{ look, moves, to: (to += look.weight ?? 1) }] : []; });
      if (!list.length) list = [{ look: folk.looks[0], moves: ['walk'], to: 1 }];
      this.closets.set(key, list);
    }
    const draw = ((seed * 0.618034) % 1) * list.at(-1)!.to, { look, moves } = list.find((l) => l.to > draw) ?? list[0], who = kit.somebody(folk, look, seed, moves[seed % moves.length]), pace = speed / kit.strideOf(look.build.frame, who.tall);
    return { who: this.crowd!.add({ ...who, pace, here: 0 }), behind, aside, walk: who.move, stand: kit.placeOf(look.build.frame, 'stand'), pace, lift: who.y, seen: 0, here: 0 };
  }
  end() {
    for (const [key, g] of this.groups) if (g.seen !== this.frame) { for (const w of g.folk) this.crowd?.remove(w.who); this.groups.delete(key); }
    const { crowd } = this, { camera, quality } = this.ctx;
    if (!crowd) return;
    crowd.at.copy(camera.position);
    crowd.update(camera, this.dt);
    // Slowly, so that nobody jumps in or out of sight.
    const { people } = crowd.stats, most = MOST[quality.tier];
    shown.roads = Math.min(people, most);
    if (people > most) crowd.sparse = Math.min(4, crowd.sparse * (1 + 0.3 * this.dt)); else if (people < most * 0.8) crowd.sparse = Math.max(1, crowd.sparse * (1 - 0.15 * this.dt));
  }
  get stats() { return { people: this.crowd?.stats.people ?? 0, groups: this.groups.size }; }
  restyle(style: StylePack) { this.groups.clear(); this.crowd?.dispose(); this.crowd = null; this.ready = new Set(); void this.open(style); }
  dispose() { this.gone = true; shown.roads = 0; this.groups.clear(); this.crowd?.dispose(); this.crowd = null; }
}
