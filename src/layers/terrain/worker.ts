import { buffersOfKept, work, type KeptJob } from './keep';

const port = self as unknown as { onmessage: (e: MessageEvent<{ n: number; job: KeptJob }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
port.onmessage = ({ data: { n, job } }) => {
  try {
    const done = work(job);
    port.postMessage({ n, done }, buffersOfKept(done));
  } catch (e) { port.postMessage({ n, error: String(e) }); }
};
