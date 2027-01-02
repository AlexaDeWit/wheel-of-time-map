// Opens the files that the bake keeps of its towns (file.ts). The page fetches them, as a copy of the map that is opened from disk
// has its own way to (tools/release/one-page.mjs), and a worker takes them apart, or the page where the browser refuses one.
import type { Ctx } from '../../contracts';
import type { Filed } from './file';

/** `failed`: there is no such file after all, or it is no good. */
export interface Opening { done: Filed | null; failed: boolean }

async function unpacked(body: ArrayBuffer, distant: boolean): Promise<Filed> {
  const { open } = await import('./file');
  return open(body, distant);
}

export class Files {
  private worker: Promise<Worker | null> | null = null;
  private readonly open = new Map<number, { body: ArrayBuffer; distant: boolean; yes(f: Filed): void; no(e: unknown): void }>();
  private count = 0;
  /** Files that could not be had, such as those of an older release in a page left open. Their towns are laid out here. */
  private readonly lost = new Set<string>();

  constructor(private readonly ctx: Pick<Ctx, 'asset' | 'world'>) {}

  /** Is there one for a town as the story has left it? */
  has(id: string, look: string): boolean { return this.ctx.world.meta.towns?.[id]?.[look] !== undefined && !this.lost.has(`${id} ${look}`); }

  get(id: string, look: string, distant: boolean): Opening {
    const out: Opening = { done: null, failed: false }, [whole, small] = this.ctx.world.meta.towns![id][look].split(' ');
    this.load(`towns/${id.replaceAll('/', '_')}.${(distant && small) || whole}.bin`, distant).then((f) => { out.done = f; }, (e) => { out.failed = true; this.lost.add(`${id} ${look}`); console.warn(`${id} is laid out here instead: ${e}`); });
    return out;
  }
  private async load(path: string, distant: boolean): Promise<Filed> {
    const res = await fetch(this.ctx.asset(path));
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    const body = await res.arrayBuffer();
    const worker = await (this.worker ??= this.hired());
    if (!worker) return unpacked(body, distant);
    return new Promise((yes, no) => {
      const n = this.count++;
      this.open.set(n, { body, distant, yes, no });
      worker.postMessage({ n, body, distant }); // a copy, should the worker fail
    });
  }
  /** Null where the browser refuses one. */
  private async hired(): Promise<Worker | null> {
    try {
      if (typeof Worker === 'undefined') return null;
      const { default: FileWorker } = await import('./filed.worker?worker&inline'), w = new FileWorker();
      w.onmessage = ({ data: { n, done, error } }: MessageEvent<{ n: number; done?: Filed; error?: string }>) => {
        const job = this.open.get(n);
        if (!job) return;
        this.open.delete(n);
        if (done) job.yes(done); else job.no(error);
      };
      w.onerror = () => { const left = [...this.open.values()]; this.open.clear(); this.worker = Promise.resolve(null); for (const { body, distant, yes, no } of left) unpacked(body, distant).then(yes, no); };
      return w;
    } catch { return null; }
  }
  dispose() { void this.worker?.then((w) => w?.terminate()); this.worker = null; this.open.clear(); }
}
