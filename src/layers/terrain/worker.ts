import type { Farmed } from '../../farmland/tilth';
import { settle } from './prepare';
import { buffersOfKept, work, type KeptJob } from './keep';

const port = self as unknown as { onmessage: (e: MessageEvent<{ n: number; job: KeptJob } | { farmed: Farmed }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
port.onmessage = ({ data }) => {
  if ('farmed' in data) { settle(data.farmed); return; }
  const { n, job } = data;
  try {
    const done = work(job);
    port.postMessage({ n, done }, buffersOfKept(done));
  } catch (e) { port.postMessage({ n, error: String(e) }); }
};
