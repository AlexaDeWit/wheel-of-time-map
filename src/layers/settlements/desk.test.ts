import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ctx, Place } from '../../contracts';
import { Biome } from '../../contracts';
import { Desk, type Job } from './desk';
import type { TownOrder } from './draft';
import type { ToWorker } from './orders';
import { survey } from './site';

const place = (id: string, type = 'village') => ({ id, name: id, type, region: null, pos: [0, 0], importance: 1, status: 'inhabited', culture: 'andoran' }) as unknown as Place;
const ctx = { world: { lines: [], meta: { xMin: -100, xMax: 100 } }, terrain: { elevFt: () => 100, cover: () => ({ biome: Biome.Grassland, trees: 0, shore: 0 }) } } as unknown as Ctx;
function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }
const site = all(survey(ctx, [0, 0], 700, [], true)).site, order = (key: number): TownOrder => ({ key, place: place(`town-${key}`), site });

/** A worker that answers when the test says so, and what it was told. */
class Slow {
  static all: Slow[] = [];
  told: ToWorker[] = []; open: { n: number; order: any }[] = []; ended = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor() { Slow.all.push(this); }
  postMessage(m: ToWorker) { this.told.push(m); if ('order' in m) this.open.push(m); if ('cancel' in m) this.open = this.open.filter((o) => o.n !== m.cancel); }
  terminate() { this.ended = true; }
  /** Answers one order, the first unless told which. */
  answer(like: (o: any) => boolean = () => true, ms = 1) {
    const at = this.open.findIndex((o) => like(o.order)), [{ n, order }] = this.open.splice(at, 1), none = { at: new Float32Array(9), out: new Float32Array(9), shade: new Float32Array(3) };
    const done = order.shapes ? { shapes: Object.fromEntries(order.shapes.map((s: string) => [s, { fine: none, plain: null, apart: [1, 0, 0] }])) } : order.town ? (order.town.quiet ? {} : { keys: KEYS[order.town.key] ?? [], districts: [] }) : { keys: [], stock: order.close };
    this.onmessage!({ data: { n, done, ms } });
  }
}
let KEYS: Record<number, string[]> = {};
const desk = (most: number) => { Slow.all = []; KEYS = {}; return new Desk(most, () => new Slow() as unknown as Worker); };
const towns = (w: Slow) => w.open.filter((o) => o.order.town), count = (kind: 'town' | 'close' | 'shapes') => Slow.all.map((w) => w.open.filter((o) => o.order[kind]).length);
afterEach(() => vi.useRealTimers());

describe('the desk', () => {
  it('gives each worker a town, and no more workers than it may have', () => {
    const d = desk(2);
    for (let k = 1; k <= 4; k++) d.town(order(k));
    expect(count('town')).toEqual([1, 1]);
    Slow.all[0].answer();
    expect(count('town')).toEqual([1, 1]);
    expect(towns(Slow.all[0])[0].order.town.key).toBe(3);
  });
  it('sends the town that somebody is going to ahead of the rest', () => {
    const d = desk(1);
    d.town(order(1)); d.town(order(2));
    const last = d.town(order(3));
    d.first(last);
    expect(Slow.all[0].told.at(-1)).toEqual({ first: last.n });
    expect(towns(Slow.all[0]).map((o) => o.order.town.key)).toEqual([1, 3]);
  });
  it('asks for a district only where its town is, and has others lay the town out once districts wait', () => {
    const d = desk(3);
    d.town(order(1)); Slow.all[0].answer();
    const ask = (n: number) => Array.from({ length: n }, (_, district) => d.close({ key: 1, district }));
    const jobs: Job<unknown>[] = ask(4);
    expect(Slow.all.length).toBe(1);
    jobs.push(...ask(4));
    expect(Slow.all.length).toBe(2);
    expect(count('close')).toEqual([2, 0]);
    expect(towns(Slow.all[1])[0].order.town.quiet).toBe('plan');
    Slow.all[1].answer();
    expect(count('close').slice(0, 2)).toEqual([2, 2]);
    for (let i = 0; jobs.some((j) => !j.done); i++) { expect(i).toBeLessThan(50); for (const w of Slow.all) if (w.open.length) w.answer(); }
    expect(jobs.map((j) => (j.done as any).stock.district)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
  });
  it('has every worker lay out a town whose streets are wanted soon', () => {
    const d = desk(3);
    d.town({ ...order(1), soon: true });
    expect(Slow.all.map((w) => towns(w).map((o) => o.order.town.quiet))).toEqual([[undefined], ['plan'], ['plan']]);
  });
  it('calls a town done when its shapes are there, and has each made once', () => {
    const d = desk(2);
    KEYS = { 1: ['andor:door/wood', 'body/stone', 'andor:window/wood'], 2: ['andor:door/brick'] };
    const a = d.town(order(1)), b = d.town(order(2));
    for (const w of Slow.all) w.answer((o) => o.town);
    expect([a.done, b.done]).toEqual([null, null]);
    expect(Slow.all.flatMap((w) => w.open.flatMap((o) => o.order.shapes ?? [])).sort()).toEqual(['andor:door', 'andor:window']);
    for (const w of Slow.all) while (w.open.length) w.answer();
    expect([!!a.done, !!b.done, d.shapes(['andor:door']).done]).toEqual([true, true, true]);
  });
  it('keeps a shape while an answer that names it waits to be claimed, and has one that went made again', () => {
    const d = desk(1), w = () => Slow.all[0], done = () => { while (w().open.length) w().answer(); }, asked = () => w().open.flatMap((o) => o.order.shapes ?? []);
    KEYS = { 1: ['andor:door/wood'], 2: ['andor:door/wood', 'andor:roof/thatch'] };
    const a = d.town(order(1));
    done();
    expect(d.forget(['andor:door'])).toEqual([]);
    d.taken(a);
    const b = d.town(order(2));
    w().answer((o) => o.town);
    expect(asked()).toEqual(['andor:roof']);
    expect(d.forget(['andor:door'])).toEqual([]); // the town that waits for its roofs counts on the door
    done();
    d.cancel(b);
    expect(d.forget(['andor:door'])).toEqual(['andor:door']);
    d.town(order(1));
    w().answer((o) => o.town);
    expect(asked()).toEqual(['andor:door']);
  });
  it('tells every worker to forget a town, and stops copies of it', () => {
    const d = desk(2);
    d.town(order(1)); Slow.all[0].answer();
    for (let district = 0; district < 6; district++) d.close({ key: 1, district });
    expect(count('town')).toEqual([0, 1]);
    d.drop(1);
    expect(count('town')).toEqual([0, 0]);
    for (const w of Slow.all) expect(w.told.at(-1)).toEqual({ drop: 1 });
  });
  it('lets idle workers go, unless one alone has a plan that took long', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    const d = desk(3);
    for (let k = 1; k <= 3; k++) d.town(order(k));
    Slow.all[0].answer(); Slow.all[1].answer(); Slow.all[2].answer(undefined, 5000);
    vi.advanceTimersByTime(60_000);
    expect(Slow.all.map((w) => w.ended)).toEqual([true, true, false]);
    d.close({ key: 1, district: 0 }); // its plan went with the worker
    expect(towns(Slow.all[2]).concat(Slow.all[3] ? towns(Slow.all[3]) : []).map((o) => o.order.town.key)).toEqual([1]);
    d.dispose();
  });
  it('does the work on the page when a worker fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), d = desk(2), job = d.town(order(1));
    (Slow.all[0] as unknown as Worker).onerror!({ message: 'no memory' } as ErrorEvent);
    await d.ready;
    for (let i = 0; !job.done; i++) { expect(i).toBeLessThan(1e6); d.waits(job); }
    expect(job.done.districts.length).toBeGreaterThan(0);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
