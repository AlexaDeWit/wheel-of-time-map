// Takes the files of towns apart, away from the page: see filed.ts.
import { open } from './file';
import { inOne } from './orders';

const port = self as unknown as { onmessage: (e: MessageEvent<{ n: number; body: ArrayBuffer; distant: boolean }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
port.onmessage = ({ data: { n, body, distant } }) => {
  open(body, distant).then((filed) => { const [done, numbers] = inOne(filed); port.postMessage({ n, done }, [numbers]); }, (e) => port.postMessage({ n, error: String(e) }));
};
