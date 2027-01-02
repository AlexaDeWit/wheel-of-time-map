// Hands the drawing of towns to a worker. Where the browser refuses one, or it fails, the page does the same work a
// little at a time.
import type { CloseNumbers, CloseOrder, Draughtsman, Named, TownNumbers, TownOrder } from './draft';
import { carryOut, type DoorList, type FromWorker, type Order, type ToWorker } from './orders';
import { drawable } from '../../kits/geometry';
import type { RoomsDrawn } from '../../kits/rooms-drawn';
import { namesIn } from './brought';
import { arrive } from './shapes';
import DraftWorker from './worker?worker&inline';

export interface Job<T> { readonly n: number; done: T | null }
interface Open extends Job<unknown> { order: Order; steps: Generator<void, unknown> | null }

export class Desk {
  private worker: Worker | null = null;
  private self: Draughtsman | null = null;
  private gone = false;
  private readonly open = new Map<number, Open>();
  /** Answers that are here, whose shapes nobody has claimed yet. */
  private readonly held = new Set<Job<unknown>>();
  /** Called with names that forget() was given, once no answer on its way can count on their shapes any more. */
  forgot: (names: string[]) => void = () => {};
  private readonly towns = new Map<number, TownOrder>();
  private count = 0;
  /** When the page can do the work itself, if that falls to it. The plans and kits are large, so only then are they fetched. */
  ready: Promise<void> | null = null;

  constructor() {
    try {
      this.worker = new DraftWorker();
      this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if ('forgot' in data) { this.leave(data.forgot); return; }
        if ('done' in data) this.unpack(data.done as Partial<Named>); // also when nobody waits any more: each shape comes once
        const job = this.open.get(data.n);
        if (!job) return;
        if ('error' in data) { this.fallBack(data.error); return; }
        this.came(job, data.done);
      };
      this.worker.onmessageerror = () => this.fallBack('a message was lost');
      this.worker.onerror = (e) => this.fallBack(e.message);
    } catch { this.fallBack(); }
  }

  town(town: TownOrder): Job<TownNumbers> { this.towns.set(town.key, town); return this.ask({ town }) as Job<TownNumbers>; }
  close(close: CloseOrder): Job<CloseNumbers> { return this.ask({ close }) as Job<CloseNumbers>; }
  /** What is inside a building of a kit. */
  rooms(id: string, now: number): Job<RoomsDrawn> { return this.ask({ rooms: id, now }) as Job<RoomsDrawn>; }
  /** Which buildings one can walk into at a date. */
  doors(now: number): Job<DoorList> { return this.ask({ doors: now }) as Job<DoorList>; }
  private ask(order: Order): Job<unknown> {
    const job: Open = { n: this.count++, order, done: null, steps: null };
    this.open.set(job.n, job);
    this.worker?.postMessage({ n: job.n, order } satisfies ToWorker);
    return job;
  }
  /** Does a little of a job if that falls to the page. True if there is nothing to do but wait. */
  waits(job: Job<unknown>): boolean {
    if (job.done) return false;
    if (this.worker || !this.self) return true;
    const mine = job as Open, step = (mine.steps ??= carryOut(this.self, mine.order, this.towns)).next();
    if (step.done) { this.unpack(step.value as Partial<Named>); mine.steps = null; this.came(mine, step.value); }
    return false;
  }
  /** Says that the shapes an answer names are claimed. */
  taken(job: Job<unknown>) { this.held.delete(job); }
  /** Has the worker forget that it handed over these shapes, so that it sends them again with the next answer that names them. */
  forget(names: string[]) {
    if (this.worker) this.worker.postMessage({ forget: names } satisfies ToWorker);
    else if (this.self) { this.self.forget(names); this.leave(names); }
  }
  /** Answers come in the order they were written. So all that came without these shapes are here, and only those not claimed yet still need them. */
  private leave(names: string[]) {
    const needed = new Set<string>();
    for (const { done } of this.held) { const { keys, stock, districts } = done as CloseNumbers & TownNumbers; for (const n of namesIn(keys, stock ? [stock] : districts.map((d) => d.far))) needed.add(n); }
    this.forgot(names.filter((n) => !needed.has(n)));
  }
  private came(job: Open, done: unknown) { job.done = done; this.open.delete(job.n); if (job.order.rooms === undefined) this.held.add(job); }
  cancel(job: Job<unknown>) { const { n } = job; this.held.delete(job); if (this.open.delete(n)) this.worker?.postMessage({ cancel: n } satisfies ToWorker); }
  /** Has this town drawn up before the others, also before one that is half done. */
  first({ n }: Job<unknown>) { if (n !== this.lead && this.open.has(n)) this.worker?.postMessage({ first: (this.lead = n) } satisfies ToWorker); }
  private lead = -1;
  /** Forgets a town. */
  drop(key: number) { this.towns.delete(key); this.self?.drop(key); this.worker?.postMessage({ drop: key } satisfies ToWorker); }

  private unpack({ shapes }: Partial<Named>) { for (const name in shapes) arrive(name, drawable(shapes[name])); }
  private fallBack(why?: string) {
    if (why) console.warn(`Towns are drawn up on the page from now on: ${why}`);
    this.worker?.terminate();
    this.worker = null;
    this.ready ??= import('./draft').then((m) => { if (!this.gone) this.self = new m.Draughtsman(); });
  }
  dispose() { this.gone = true; this.worker?.terminate(); this.worker = null; this.self = null; this.open.clear(); this.held.clear(); this.towns.clear(); }
}
