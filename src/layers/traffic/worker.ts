// Makes the shapes of all vessels away from the page, once.
import { cutsOf } from './hulls';
import { KINDS } from './kinds';

const port = self as unknown as { postMessage(m: unknown, move?: Transferable[]): void };
for (const kind of KINDS) {
  const cuts = cutsOf(kind);
  port.postMessage(cuts, [...cuts.hull, ...(cuts.sails ?? [])].flatMap((c) => [c.at.buffer, c.normal.buffer, c.shade.buffer, c.dye.buffer, c.sweep.buffer, ...(c.yard ? [c.yard.buffer] : [])]));
}
port.postMessage(null);
