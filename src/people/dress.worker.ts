// Sews a people's clothes away from the page: a few hundred milliseconds for each people.
import { sewn, type Order, type Sewn } from './sewn';

const port = self as unknown as { onmessage: (e: MessageEvent<Order>) => void; postMessage(m: Sewn, move: Transferable[]): void };
port.onmessage = ({ data }) => {
  const all = sewn(data), models = all.models.flatMap((m) => m.levels.flatMap((l) => Object.values(l).map((a) => a.buffer as ArrayBuffer)));
  port.postMessage(all, [...new Set(all.bones ? [...models, all.bones.table.buffer as ArrayBuffer] : models)]);
};
