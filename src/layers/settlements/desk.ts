// Shares the drawing of towns out among a few workers. Where the browser refuses them, or one fails, the page does the same
// work a little at a time.
//
// Every worker can do any of it, and a plan comes out the same whoever makes it. What there is to do waits here, and a
// worker gets its next pieces only as it finishes the last, so that whatever matters most goes next. A district can be
// drawn up only where its town's plan is, so a second worker lays the town out for itself once the first can't keep up.
import type { CloseNumbers, CloseOrder, Draughtsman, Named, QuietNumbers, TownNumbers, TownOrder } from './draft';
import { carryOut, type Done, type DoorList, type FromWorker, type Order, type ToWorker } from './orders';
import { drawable } from '../../kits/geometry';
import type { RoomsDrawn } from '../../kits/rooms-drawn';
import type { Shaped } from '../../kits/shapes';
import { isBrought, namesIn } from './brought';
import { arrive } from './shapes';

export interface Job<T> { readonly n: number; done: T | null }
/** `wants` are the shapes that it still waits for, with its answer at hand, and `needs` all that the answer names. */
interface Open extends Job<unknown> { order: Order; /** Lower goes first. */ rank: Rank; steps: Generator<void, unknown> | null; by: Hand | null; answer: unknown; wants: Set<string> | null; needs: string[] }
/** A worker, what it was given, and the towns whose plans it has, with the time each took. */
interface Hand { worker: Worker; jobs: Set<Open>; plans: Map<number, number>; /** When it last had something to do. */ since: number }
/** What goes first: shapes that a street waits for, the street itself, the same for whole towns, then a copy of a town's plan. */
const enum Rank { Shapes, Near, TownShapes, Lead, Town, Copy }

/** Short pieces of work that a worker has at once, so that it never waits for the next. It gets one town at a time. */
const DEEP = 2;
/** Districts of a town that wait their turn before another worker lays that town out to help. */
const WAITING = 3;
/** Shapes that go together. */
const FEW = 3;
/** Milliseconds without work after which a worker is let go, with the memory it takes, unless it alone has a plan that took this long. */
const REST = 20_000, DEAR = 400;
/** Half the cores at most: the ground has workers of its own, and so have the shaders. */
const cores = () => Math.max(1, Math.floor((globalThis.navigator?.hardwareConcurrency ?? 2) / 2));
/** Each worker takes some 45 MB, and the plan of a great city 65 more, which a small machine can't spare three times over. */
const room = () => (((globalThis.navigator as { deviceMemory?: number } | undefined)?.deviceMemory ?? 8) < 8 ? 2 : Infinity);

export class Desk {
  private hands: Hand[] = [];
  private make: (() => Worker) | null = null;
  private self: Draughtsman | null = null;
  private gone = false;
  private readonly most: number;
  /** How many districts are worth asking for at once, so that no worker waits for the next. */
  readonly ahead: number;
  /** All that is asked for and not done, and what of it no worker has yet. */
  private readonly open = new Map<number, Open>();
  private queue: Open[] = [];
  /** Answers that are here, whose shapes nobody has claimed yet. */
  private readonly held = new Set<Open>();
  private readonly towns = new Map<number, TownOrder>();
  /** Shapes that are here, and those that are asked for. */
  private readonly here = new Set<string>();
  private readonly coming = new Set<string>();
  private count = 0;
  private lead = -1;
  private resting: ReturnType<typeof setInterval> | undefined;
  /** When the page can do the work itself, if that falls to it. The plans and kits are large, so only then are they fetched. */
  ready: Promise<void> | null = null;

  /** `make` is for the tests, which bring workers of their own. */
  constructor(most = 3, make?: () => Worker) {
    this.most = make ? most : Math.min(most, cores(), room());
    this.ahead = this.most * DEEP + WAITING;
    if (make) this.make = make;
    else if (typeof Worker === 'undefined') { this.fallBack(); return; }
    else import('./worker?worker&inline').then(({ default: DraftWorker }) => { if (this.gone) return; this.make = () => new DraftWorker(); this.share(); }).catch((e) => this.fallBack(String(e)));
    this.resting = setInterval(() => this.rest(), REST / 4);
  }

  town(town: TownOrder & { quiet: 'check' | 'plan' }): Job<QuietNumbers>;
  town(town: TownOrder): Job<TownNumbers>;
  town(town: TownOrder): Job<TownNumbers | QuietNumbers> {
    this.towns.set(town.key, town);
    const job = this.ask({ town }, Rank.Town);
    if (town.soon) while (this.copy(town.key)) { /* one for each worker */ }
    return job as Job<TownNumbers>;
  }
  close(close: CloseOrder): Job<CloseNumbers> { return this.ask({ close }, Rank.Near) as Job<CloseNumbers>; }
  /** What is inside a building of a kit. */
  rooms(id: string, now: number): Job<RoomsDrawn> { return this.ask({ rooms: id, now }, Rank.Near) as Job<RoomsDrawn>; }
  /** Which buildings one can walk into at a date. */
  doors(now: number): Job<DoorList> { return this.ask({ doors: now }, Rank.Near) as Job<DoorList>; }
  /** Done once all of these shapes have arrived. Names that no kit brings are left out. They stay until taken() is called with this job. */
  shapes(names: readonly string[]): Job<true> {
    const job = this.opened({ shapes: [] }, Rank.TownShapes);
    this.answered(job, true, names);
    return job as Job<true>;
  }
  private opened(order: Order, rank: Rank): Open {
    const job: Open = { n: this.count++, order, rank, done: null, steps: null, by: null, answer: null, wants: null, needs: [] };
    this.open.set(job.n, job);
    return job;
  }
  private ask(order: Order, rank: Rank): Job<unknown> {
    const job = this.opened(order, rank);
    if (this.ready) return job;
    this.queue.push(job);
    this.share();
    return job;
  }
  /** Does a little of a job if that falls to the page. True if there is nothing to do but wait. */
  waits(job: Job<unknown>): boolean {
    if (job.done) return false;
    if (!this.self) return true;
    const mine = job as Open, step = (mine.steps ??= this.alone(this.self, mine)).next();
    if (step.done) { mine.steps = null; mine.answer = step.value; this.finish(mine); }
    return false;
  }
  private *alone(self: Draughtsman, job: Open): Generator<void, unknown> {
    const { order } = job, done = order.shapes ? true : yield* carryOut(self, order, this.towns);
    if (!order.shapes) job.needs = [...named(done as Done)];
    for (const name of job.needs) if (!this.here.has(name)) this.unpack(yield* self.shapes([name]));
    return done;
  }
  /** Has this town drawn up before the others, also before one that is half done. */
  first({ n }: Job<unknown>) {
    const job = this.open.get(n);
    if (n === this.lead || !job) return;
    const last = this.open.get(this.lead);
    if (last?.rank === Rank.Lead) last.rank = Rank.Town;
    this.lead = n;
    job.rank = Rank.Lead;
    job.by?.worker.postMessage({ first: n } satisfies ToWorker);
    this.share();
  }
  cancel(it: Job<unknown>) {
    const { n } = it, job = this.open.get(n);
    this.held.delete(it as Open);
    if (!job) return;
    this.open.delete(n);
    if (job.by && !job.wants) { job.by.worker.postMessage({ cancel: n } satisfies ToWorker); job.by.jobs.delete(job); } else this.queue = this.queue.filter((o) => o !== job);
    this.share();
  }
  /** Says that the shapes an answer names are claimed. */
  taken(job: Job<unknown>) { this.held.delete(job as Open); }
  /** Lets go of shapes: a worker makes them again when they are named again. Gives those that no answer still needs. */
  forget(names: readonly string[]): string[] {
    const needed = new Set<string>(), free = () => names.filter((n) => !needed.has(n));
    for (const { needs } of [...this.open.values(), ...this.held]) for (const n of needs) needed.add(n);
    for (const n of free()) this.here.delete(n);
    return free();
  }
  /** Forgets a town. */
  drop(key: number) {
    this.towns.delete(key); this.self?.drop(key);
    for (const o of [...this.open.values()]) if (o.rank === Rank.Copy && o.order.town!.key === key) this.cancel(o);
    for (const h of this.hands) { h.plans.delete(key); h.worker.postMessage({ drop: key } satisfies ToWorker); }
  }

  /** Gives out what waits. */
  private share() {
    if (!this.make || this.gone || !this.queue.length) return;
    this.queue.sort((a, b) => a.rank - b.rank || a.n - b.n);
    for (const job of [...this.queue]) {
      const by = this.handFor(job);
      if (!by || !this.queue.includes(job)) continue;
      this.queue.splice(this.queue.indexOf(job), 1);
      this.give(by, job);
    }
  }
  private give(by: Hand, job: Open) {
    job.by = by;
    by.jobs.add(job);
    by.worker.postMessage({ n: job.n, order: job.order } satisfies ToWorker);
    if (job.rank === Rank.Lead) by.worker.postMessage({ first: job.n } satisfies ToWorker);
  }
  /** Who can begin with this now. */
  private handFor({ order: { town, close }, rank }: Open): Hand | undefined {
    const small = (h: Hand) => [...h.jobs].filter((o) => !o.order.town).length, large = (h: Hand) => h.jobs.size - small(h);
    const least = (list: Hand[], of: (h: Hand) => number) => list.reduce<Hand | undefined>((a, b) => (!a || of(b) < of(a) ? b : a), undefined);
    if (town) {
      const free = least(this.hands.filter((h) => !large(h)), small);
      return (free && !small(free) ? free : this.hire()) ?? free ?? (rank === Rank.Lead ? least(this.hands, (h) => h.jobs.size) : undefined);
    }
    const free = (h: Hand) => small(h) < DEEP, idle = (h: Hand) => !h.jobs.size;
    if (!close) return this.hands.find(idle) ?? this.hire() ?? least(this.hands.filter(free), small);
    const by = least(this.hands.filter((h) => free(h) && h.plans.has(close.key)), small);
    // Help from others is worth the time once districts wait, and needed if nobody has the plan any more.
    const { key } = close, queued = () => this.queue.filter((o) => o.order.close?.key === key).length, coming = () => [...this.open.values()].some((o) => o.order.town?.key === key);
    if (!by && (queued() >= WAITING || !this.hands.some((h) => h.plans.has(key))) && !coming()) this.copy(key);
    return by;
  }
  /** Has one more worker lay a town out. False if there is none for it. */
  private copy(key: number): boolean {
    const order = this.towns.get(key);
    if (!order || !this.make) return false;
    const has = (h: Hand) => h.plans.has(key) || [...h.jobs].some((o) => o.order.town?.key === key), free = (h: Hand) => !has(h) && ![...h.jobs].some((o) => o.order.town);
    const by = this.hands.find((h) => !h.jobs.size && !has(h)) ?? this.hire() ?? this.hands.find(free);
    if (by) this.give(by, this.opened({ town: { ...order, quiet: 'plan' } }, Rank.Copy));
    return !!by;
  }
  private hire(): Hand | undefined {
    if (!this.make || this.hands.length >= this.most) return undefined;
    try {
      const worker = this.make(), hand: Hand = { worker, jobs: new Set(), plans: new Map(), since: performance.now() };
      worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.hear(hand, data);
      worker.onmessageerror = () => this.fallBack('a message was lost');
      worker.onerror = (e) => this.fallBack(e.message);
      this.hands.push(hand);
      return hand;
    } catch (e) { this.fallBack(String(e)); return undefined; }
  }
  private hear(hand: Hand, data: FromWorker) {
    if (this.gone || this.self || this.ready) return;
    const job = this.open.get(data.n);
    hand.since = performance.now();
    if ('done' in data && data.done && typeof data.done === 'object' && 'shapes' in data.done) this.unpack(data.done.shapes as Record<string, Shaped>); // also when nobody waits any more: each comes once
    if (job) {
      if ('error' in data) { this.fallBack(data.error); return; }
      hand.jobs.delete(job);
      const { town } = job.order;
      if (town) hand.plans.set(town.key, data.ms);
      if (job.order.shapes || job.rank === Rank.Copy) this.open.delete(job.n); else this.answered(job, data.done, named(data.done as Done));
    }
    this.share();
  }
  /** Ends a job, or has its shapes made first. */
  private answered(job: Open, answer: unknown, names: Iterable<string>) {
    job.answer = answer;
    job.needs = [...names].filter(isBrought);
    job.wants = new Set(job.needs.filter((name) => !this.here.has(name)));
    if (!job.wants.size) { this.finish(job); return; }
    if (this.ready) return; // the page makes them
    const near = job.rank < Rank.TownShapes, rank = near ? Rank.Shapes : Rank.TownShapes, fresh = [...job.wants].filter((name) => !this.coming.has(name));
    if (near) for (const o of this.queue) if (o.order.shapes?.some((name) => job.wants!.has(name))) o.rank = rank;
    for (let i = 0; i < fresh.length; i += FEW) {
      const shapes = fresh.slice(i, i + FEW);
      for (const name of shapes) this.coming.add(name);
      this.queue.push(this.opened({ shapes }, rank));
    }
    this.share();
  }
  private finish(job: Open) { job.done = job.answer; job.answer = job.wants = null; this.open.delete(job.n); if (job.needs.length) this.held.add(job); }
  private unpack(shapes: Record<string, Shaped>) {
    for (const name in shapes) { arrive(name, drawable(shapes[name])); this.here.add(name); this.coming.delete(name); }
    for (const job of [...this.open.values()]) if (job.wants) { for (const name in shapes) job.wants.delete(name); if (!job.wants.size) this.finish(job); }
  }
  /** Lets go of workers that have had nothing to do for a while, but one. */
  private rest() {
    for (const hand of [...this.hands]) {
      const alone = [...hand.plans].some(([key, ms]) => ms > DEAR && !this.hands.some((h) => h !== hand && h.plans.has(key)));
      if (this.hands.length < 2 || hand.jobs.size || alone || performance.now() - hand.since < REST) continue;
      hand.worker.terminate();
      this.hands.splice(this.hands.indexOf(hand), 1);
    }
  }
  private fallBack(why?: string) {
    if (this.gone || this.ready) return;
    if (why) console.warn(`Towns are drawn up on the page from now on: ${why}`);
    this.stop();
    for (const job of [...this.open.values()]) if (job.order.shapes?.length || job.rank === Rank.Copy) this.open.delete(job.n); else job.by = null;
    this.ready = import('./draft').then((m) => { if (!this.gone) this.self = new m.Draughtsman(); });
  }
  private stop() { clearInterval(this.resting); for (const { worker } of this.hands) worker.terminate(); this.hands = []; this.queue = []; this.make = null; }
  dispose() { this.gone = true; this.stop(); this.self = null; this.open.clear(); this.held.clear(); this.towns.clear(); }
}
/** The shapes from kits that an answer names. */
const named = (done: Done): Set<string> => namesIn('keys' in done ? (done as Named).keys : []);
