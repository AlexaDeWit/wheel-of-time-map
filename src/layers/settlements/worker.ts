// Draws up towns away from the page: see draft.ts. desk.ts keeps a few of these and shares the work out among them.
import { Draughtsman } from './draft';
import { carryOut, packed, type FromWorker, type Order, type ToWorker } from './orders';

const port = self as unknown as { onmessage: (e: MessageEvent<ToWorker>) => void; postMessage(m: FromWorker, move?: Transferable[]): void };
interface Task { order: Order; steps: Generator<void, unknown>; ms: number }
const by = new Draughtsman(), todo = new Map<number, Task>(), turn = new MessageChannel();
let awake = false, lead = -1;

port.onmessage = ({ data }) => {
  if ('drop' in data) { by.drop(data.drop); return; }
  if ('first' in data) { lead = data.first; return; }
  if ('cancel' in data) { todo.delete(data.cancel); return; }
  todo.set(data.n, { order: data.order, steps: carryOut(by, data.order), ms: 0 });
  if (!awake) { awake = true; turn.port2.postMessage(0); }
};
/** What takes a moment comes before a whole town, and the town that somebody is going to before any other. */
function next(): [number, Task] | undefined {
  let town: [number, Task] | undefined;
  for (const it of todo) { if (!it[1].order.town) return it; if (!town || it[0] === lead) town = it; }
  return town;
}
/** Works for a few milliseconds, then looks for messages. */
turn.port1.onmessage = () => {
  const [n, task] = next() ?? [];
  if (n === undefined || !task) { awake = false; return; }
  const start = performance.now();
  try {
    while (performance.now() < start + 8) {
      const step = task.steps.next();
      if (!step.done) continue;
      todo.delete(n);
      const [done, buffers] = packed(step.value);
      port.postMessage({ n, done, ms: task.ms + performance.now() - start }, buffers);
      break;
    }
  } catch (e) { todo.delete(n); port.postMessage({ n, error: String(e) }); }
  task.ms += performance.now() - start;
  turn.port2.postMessage(0);
};
