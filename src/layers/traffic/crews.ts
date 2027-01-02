// The people in the fishing boats, in the dress of the nearest land: one or two at the nets, one on a thwart who rests or
// minds the boat. Like afoot.ts, nobody is kept who is out of sight, and whoever comes into view is always the same.
import type { Ctx, Place, StylePack } from '../../contracts';
import { FEET_PER_MILE } from '../../contracts';
import type { Crowd, Person } from '../../people/crowd';
import { dressed, type Dressed } from '../../people/dresser';
import type { MoveName } from '../../people/moves';
import { shown } from '../../people/room';
import { folkOf } from '../townsfolk/who';
import { chance, ease } from './rounds';

type Kit = typeof import('../townsfolk/wardrobe') & { placeOf: typeof import('../../people/moves').placeOf };
/** Of all in view at once. Over it, they show only from nearer by. */
const MOST = { low: 40, mid: 90, high: 160 } as const;
const TALL = 6.3, SLICE = 0.7;
/** Feet above the water: the boards of the boat amidships, and the top of a thwart. See the fisher in src/kits/ships/vessels.ts. */
const BOARDS = 0.62, THWART = 2.05;
/** Where they are in the boat: feet ahead of its middle and to its right, and the way they face, in turns to the left from the bow. */
const SEATS = [{ x: 0.6, z: -0.5, turn: 0.25, does: 'hoe' }, { x: -4.1, z: 0, turn: 0, does: 'sit' }, { x: -0.9, z: 0.6, turn: -0.25, does: 'hoe' }] as const satisfies readonly { x: number; z: number; turn: number; does: MoveName }[];
/** Looks that come with a tool in their hands have no business in a boat. */
const TOOLED: readonly MoveName[] = ['hoe', 'staff', 'guard', 'hammer', 'ride', 'pipe', 'draw'];
interface Hand { who: Person; seat: (typeof SEATS)[number]; lift: number; turn: number }

/** Where a boat is, in feet from the eye, its bow, and the two ways it leans. */
export interface Deck { x: number; y: number; z: number; fore: readonly number[]; mast: readonly number[]; side: readonly number[] }

export class Crews {
  private kit: Kit | null = null; private crowd: Crowd | null = null; private loading = false; private gone = false;
  private readonly sewn = new Map<string, Dressed>(); private readonly asked = new Set<string>(); private ready = new Set<string>();
  private readonly boats = new Map<string, { hands: Hand[]; seen: number }>(); private readonly lands: { place: Place; dress: string }[];
  private frame = 0; private until = 0; private dt = 0;
  constructor(private readonly ctx: Ctx) { this.lands = ctx.world.places.flatMap((place) => { const dress = folkOf(place); return dress && dress !== 'tuathaan' && place.type !== 'stedding' ? [{ place, dress }] : []; }); }
  private async open(style: StylePack) {
    const bones = this.sewn.values().next().value?.bones, { kit, ctx } = this;
    if (!bones || !kit) return;
    if (!this.crowd) { const cloth = await kit.clothOf(style.id); if (this.gone || ctx.style !== style) return; this.crowd ??= new kit.Crowd(ctx, style, cloth, bones); }
    const mine = this.crowd;
    for (const [id, { models }] of this.sewn) if (!this.ready.has(id)) void Promise.all(models.map((m) => mine.model(m))).then(() => { if (this.crowd === mine) this.ready.add(id); });
  }
  private landAt(x: number, y: number): string | undefined {
    const lap = this.ctx.world.meta.xMax - this.ctx.world.meta.xMin;
    let best: string | undefined, least = Infinity;
    for (const { place: { pos }, dress } of this.lands) { const dx = pos[0] - x, far = Math.hypot(dx - Math.round(dx / lap) * lap, pos[1] - y); if (far < least) { least = far; best = dress; } }
    return best;
  }
  /** Miles from which anybody in a boat shows. */
  get reach(): number { const { camera, renderer } = this.ctx; return (this.crowd ? this.crowd.reach(TALL) : (TALL * camera.projectionMatrix.elements[5] * renderer.domElement.height) / 5) / FEET_PER_MILE; }
  begin(dt: number) { this.frame++; this.dt = dt; this.until = performance.now() + SLICE; }
  /** Those of one boat. `here` is how much of them there is, 0 to 1. */
  show(key: string, [x, y]: readonly [number, number], seed: number, deck: Deck, here: number): void {
    const { kit, crowd } = this;
    let b = this.boats.get(key);
    if (!b) {
      if (here <= 0) return;
      const id = this.landAt(x, y);
      if (!id) return;
      if (!this.loading) { this.loading = true; void Promise.all([import('../townsfolk/wardrobe'), import('../../people/moves')]).then(([a, { placeOf }]) => { if (!this.gone) this.kit = { ...a, placeOf }; }); }
      if (!this.asked.has(id)) { this.asked.add(id); void dressed(id).then((d) => { if (!this.gone) { this.sewn.set(id, d); void this.open(this.ctx.style); } }); }
      if (!kit || !crowd || !this.ready.has(id) || performance.now() > this.until) { if (kit && !crowd) void this.open(this.ctx.style); return; }
      const folk = kit.allFolk.find((f) => f.id === id)!, grown = folk.looks.filter((l) => l.build.frame === 'man' || l.build.frame === 'woman'), plain = grown.filter((l) => l.weight !== 0 && l.where !== 'city' && !l.moves.some((m) => TOOLED.includes(m))), looks = plain.length ? plain : grown.slice(0, 1);
      if (!looks.length) return;
      const many = chance(seed * 97, 0.2) < 0.25 ? 3 : 2, n = Math.floor(seed * 1e6);
      b = { seen: 0, hands: SEATS.slice(0, many).map((seat, i): Hand => {
        const look = looks.find((l) => l.id.startsWith('fisher')) && i === 0 ? looks.find((l) => l.id.startsWith('fisher'))! : looks[Math.floor(chance(i, seed) * looks.length)], who = kit.somebody(folk, look, n + i * 104729, seat.does), sits = seat.does === 'sit';
        return { who: crowd.add({ ...who, here: 0 }), seat, lift: who.y + (sits ? THWART - kit.seatOf(look.build.frame, 'sit') * who.tall : BOARDS), turn: (chance(i, seed + 0.3) - 0.5) * (sits ? 1.4 : 0.4) };
      }) };
      this.boats.set(key, b);
    }
    b.seen = this.frame;
    const { fore, mast, side } = deck, bow = Math.atan2(fore[0], fore[2]);
    for (const { who, seat, lift, turn } of b.hands) {
      // Somebody who sits has the feet in front of the seat.
      const X = seat.x + (seat.does === 'sit' ? 0.85 : 0), at = (k: number) => fore[k] * X + mast[k] * lift + side[k] * seat.z;
      who.x = deck.x + at(0); who.y = deck.y + at(1); who.z = deck.z + at(2);
      who.yaw = bow + seat.turn * 2 * Math.PI + turn; who.here = ease(here);
    }
  }
  end() {
    const { crowd, ctx: { camera, quality } } = this;
    for (const [key, b] of this.boats) if (b.seen !== this.frame) { for (const h of b.hands) crowd?.remove(h.who); this.boats.delete(key); }
    if (!crowd) return;
    crowd.at.copy(camera.position); crowd.update(camera, this.dt);
    const { people } = crowd.stats, most = MOST[quality.tier];
    shown.boats = Math.min(people, most);
    if (people > most) crowd.sparse = Math.min(4, crowd.sparse * (1 + 0.3 * this.dt)); else if (people < most * 0.8) crowd.sparse = Math.max(1, crowd.sparse * (1 - 0.15 * this.dt));
  }
  restyle(style: StylePack) { this.boats.clear(); this.crowd?.dispose(); this.crowd = null; this.ready = new Set(); void this.open(style); }
  dispose() { this.gone = true; shown.boats = 0; this.boats.clear(); this.crowd?.dispose(); this.crowd = null; }
}
