// Makes the shapes of wagons, carts and riders away from the page, once.
import { TEAMS } from './rigs';
import { teamsOf } from './teams';

const port = self as unknown as { postMessage(m: unknown, move?: Transferable[]): void };
for (const kind of TEAMS) {
  const forms = teamsOf(kind);
  port.postMessage({ kind, forms }, forms.flatMap((c) => [c.at.buffer, c.normal.buffer, c.shade.buffer, c.dye.buffer, c.sweep.buffer, c.move.buffer]));
}
port.postMessage(null);
