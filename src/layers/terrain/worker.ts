import { buffersOf, prepare, type Job } from './prepare';

const port = self as unknown as { onmessage: (e: MessageEvent<{ n: number; job: Job }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
port.onmessage = ({ data: { n, job } }) => {
  try {
    const done = prepare(job);
    port.postMessage({ n, done }, buffersOf(done));
  } catch (e) { port.postMessage({ n, error: String(e) }); }
};
