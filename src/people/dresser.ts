// Gives a people's shapes to any layer that has a `Crowd`. Each people is sewn once, in a worker where there is one.
import type { Bones, Model } from './crowd';
import type { Order, Sewn } from './sewn';

export interface Dressed { models: Model[]; /** The same for everybody. */ bones: Bones }
const asked = new Map<string, Promise<Dressed>>(), wait = new Map<string, (s: Sewn) => void>();
let worker: Worker | null = null, hired: Promise<void> | undefined, bones: Promise<Bones> | undefined;

const onPage = (order: Order) => { void import('./sewn').then((m) => { take(m.sewn(order)); }); };
const take = (s: Sewn) => { wait.get(s.folk)?.(s); wait.delete(s.folk); };
const hire = () => import('./dress.worker?worker&inline').then(({ default: DressWorker }) => {
  worker = new DressWorker();
  worker.onmessage = ({ data }: MessageEvent<Sewn>) => { take(data); };
  // What it still owed is sewn on the page.
  worker.onerror = () => { worker?.terminate(); worker = null; for (const folk of wait.keys()) onPage({ folk, bones: true }); };
}).catch(() => {});
function sew(order: Order): Promise<Sewn> {
  return new Promise((done) => { wait.set(order.folk, done); void (hired ??= hire()).then(() => { if (worker) worker.postMessage(order); else onPage(order); }); });
}
/** The shapes of a people of `allFolk`, for `Crowd.model`, and the bones that a `Crowd` is made with. */
export function dressed(folk: string): Promise<Dressed> {
  let got = asked.get(folk);
  if (!got) {
    const first = !bones, made = sew({ folk, bones: first });
    if (first) bones = made.then((s) => s.bones!);
    asked.set(folk, (got = Promise.all([made, bones!]).then(([{ models }, b]) => ({ models, bones: b }))));
  }
  return got;
}
