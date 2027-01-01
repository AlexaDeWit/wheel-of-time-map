// Runs prepare() off the page's thread, or on it if the browser refuses a worker.
import type { Job, Prepared } from './prepare';
import { prepare } from './prepare';
import TileWorker from './worker?worker&inline';

interface Waiting { job: Job; yes(p: Prepared): void; no(e: Error): void }

export class Workshop {
  private readonly workers: { worker: Worker; busy: number }[] = [];
  private readonly waiting = new Map<number, Waiting>();
  private count = 0;

  constructor(size: number) {
    try {
      for (let i = 0; i < size; i++) {
        const slot = { worker: new TileWorker(), busy: 0 };
        slot.worker.onmessage = ({ data }: MessageEvent<{ n: number; done?: Prepared; error?: string }>) => {
          const w = this.waiting.get(data.n);
          slot.busy--;
          if (!w) return;
          this.waiting.delete(data.n);
          if (data.done) w.yes(data.done); else w.no(new Error(data.error));
        };
        slot.worker.onerror = () => this.fallBack();
        this.workers.push(slot);
      }
    } catch { this.fallBack(); }
  }

  get load() { return this.waiting.size; }

  run(job: Job): Promise<Prepared> {
    return new Promise((yes, no) => {
      const n = this.count++, w = { job, yes, no };
      this.waiting.set(n, w);
      const slot = this.workers.reduce<(typeof this.workers)[0] | null>((a, b) => (a && a.busy <= b.busy ? a : b), null);
      if (!slot) { this.onPage(n, w); return; }
      slot.busy++;
      slot.worker.postMessage({ n, job });
    });
  }

  private onPage(n: number, { job, yes, no }: Waiting) {
    setTimeout(() => {
      if (!this.waiting.delete(n)) return;
      try { yes(prepare(job)); } catch (e) { no(e as Error); }
    });
  }

  private fallBack() {
    for (const { worker } of this.workers) worker.terminate();
    this.workers.length = 0;
    for (const [n, w] of this.waiting) this.onPage(n, w);
  }

  dispose() {
    for (const { worker } of this.workers) worker.terminate();
    this.workers.length = 0;
    this.waiting.clear();
  }
}
