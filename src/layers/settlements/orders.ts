// What the page and the worker that draws up towns say to each other.
import type { WayIn } from '../../core/doors';
import type { RoomsDrawn } from '../../kits/rooms-drawn';
import type { Shaped } from '../../kits/shapes';
import type { CloseNumbers, CloseOrder, Draughtsman, QuietNumbers, TownNumbers, TownOrder } from './draft';

type Only<K extends string> = { [O in Exclude<'town' | 'close' | 'rooms' | 'shapes' | 'doors', K>]?: undefined };
/** `rooms` is the id of a building in a kit, for what is inside it, and `now` the story's date. `shapes` are names of parts from kits. `doors` is a date too, and asks which buildings one can walk into then. */
export type Order = ({ town: TownOrder } & Only<'town'>) | ({ close: CloseOrder } & Only<'close'>) | ({ rooms: string; now: number } & Only<'rooms'>) | ({ shapes: string[] } & Only<'shapes'>) | ({ doors: number } & Only<'doors'>);
export interface DoorList { doors: WayIn[] }
export type ToWorker = { n: number; order: Order } | { cancel: number } | { first: number } | { drop: number };
export type FromWorker = { n: number; done: unknown; /** How long it took. */ ms: number } | { n: number; error: string };

/** What came of an order, and the shapes of one that asked for them. */
export type Done = TownNumbers | QuietNumbers | CloseNumbers | RoomsDrawn | DoorList | { shapes: Record<string, Shaped> };
/** The steps of an order. A town that this draughtsman doesn't know, because another one laid it out, comes first. */
export function* carryOut(by: Draughtsman, order: Order, known?: Map<number, TownOrder>): Generator<void, Done> {
  if (order.shapes) return { shapes: yield* by.shapes(order.shapes) };
  if (order.rooms !== undefined) return yield* by.rooms(order.rooms, order.now);
  if (order.doors !== undefined) return { doors: yield* by.doors(order.doors) };
  const { town, close } = order;
  if (town) return yield* by.town(town);
  const again = by.has(close.key) ? undefined : known?.get(close.key);
  if (again) yield* by.town({ ...again, quiet: 'plan' });
  return yield* by.close(close);
}

/** An answer as it goes over: its numbers in one piece of memory, but each shape in its own. The page lets go of those one by
 *  one, and in one piece they would all keep each other. */
export function packed(done: unknown): [unknown, ArrayBuffer[]] {
  const shapes = (done as { shapes?: Record<string, Shaped> }).shapes;
  if (!shapes) { const [all, buffer] = inOne(done); return [all, [buffer]]; }
  const apart = Object.entries(shapes).map(([name, s]) => [name, ...inOne(s)] as const);
  return [{ shapes: Object.fromEntries(apart.map(([name, s]) => [name, s])) }, apart.map(([, , b]) => b)];
}
/** A copy of a message with all its arrays in one piece of memory, which goes over in no time however many they are. */
export function inOne<T>(message: T): [T, ArrayBuffer] {
  type Numeric = Float32Array | Int8Array | Uint32Array | Int32Array | Int16Array | Uint8Array;
  const wide = (a: Numeric) => Math.ceil(a.byteLength / 8) * 8;
  let bytes = 0, at = 0;
  const walk = (v: unknown, visit: (a: Numeric) => unknown): unknown => {
    if (ArrayBuffer.isView(v)) return visit(v as Numeric);
    if (Array.isArray(v)) return v.map((o) => walk(o, visit));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, o]) => [k, walk(o, visit)]));
    return v;
  };
  walk(message, (a) => { bytes += wide(a); return null; });
  const buffer = new ArrayBuffer(bytes);
  const copy = walk(message, (a) => {
    const out = new (a.constructor as new (b: ArrayBuffer, from: number, n: number) => Numeric)(buffer, at, a.length);
    out.set(a);
    at += wide(a);
    return out;
  });
  return [copy as T, buffer];
}
