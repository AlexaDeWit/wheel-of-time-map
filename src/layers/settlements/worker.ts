// Draws up towns away from the page: see draft.ts.
import { Draughtsman, type Named } from './draft';
import { carryOut, packed, type FromWorker, type Order, type ToWorker } from './orders';

const port = self as unknown as { onmessage: (e: MessageEvent<ToWorker>) => void; postMessage(m: FromWorker, move?: Transferable[]): void };
const by = new Draughtsman(), todo = new Map<number, { order: Order; steps: Generator<void, unknown> }>(), turn = new MessageChannel();
let awake = false, lead = -1;

port.onmessage = ({ data }) => {
  if ('drop' in data) { by.drop(data.drop); return; }
  if ('forget' in data) { by.forget(data.forget); port.postMessage({ forgot: data.forget }); return; }
  if ('first' in data) { lead = data.first; return; }
  if ('cancel' in data) { todo.delete(data.cancel); return; }
  todo.set(data.n, { order: data.order, steps: carryOut(by, data.order) });
  if (!awake) { awake = true; turn.port2.postMessage(0); }
};
/** Works for a few milliseconds, then looks for messages. The street in front of someone comes before a whole town, and the
 *  town that they are going to before any other. */
turn.port1.onmessage = () => {
  const [n, job] = [...todo].find(([, { order }]) => order.close || order.rooms || 'doors' in order) ?? [...todo].find(([k]) => k === lead) ?? [...todo][0] ?? [];
  if (n === undefined || !job) { awake = false; return; }
  try {
    for (const until = performance.now() + 8; performance.now() < until;) {
      const step = job.steps.next();
      if (!step.done) continue;
      todo.delete(n);
      const [done, buffers] = packed(step.value as Named);
      port.postMessage({ n, done }, buffers);
      break;
    }
  } catch (e) { todo.delete(n); port.postMessage({ n, error: String(e) }); }
  turn.port2.postMessage(0);
};
