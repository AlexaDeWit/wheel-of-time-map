// What the page and the worker that draws up towns say to each other.
import type { RoomsDrawn } from '../../kits/rooms-drawn';
import type { Backing, CloseNumbers, CloseOrder, Draughtsman, Named, TownNumbers, TownOrder } from './draft';

/** `rooms` is the id of a building in a kit, for what is inside it, and `now` the story's date. */
export type Order = { town: TownOrder; close?: undefined; rooms?: undefined } | { close: CloseOrder; town?: undefined; rooms?: undefined } | { rooms: string; now: number; town?: undefined; close?: undefined } | { shapes: string[]; rooms?: undefined; town?: undefined; close?: undefined };
export type ToWorker = { n: number; order: Order } | { cancel: number } | { first: number } | { drop: number };
export type FromWorker = { n: number; done: unknown } | { n: number; error: string };

/** The steps of an order. A town that this draughtsman doesn't know, because another one laid it out, comes first. */
export function* carryOut(by: Draughtsman, order: Order, known?: Map<number, TownOrder>): Generator<void, TownNumbers | Backing | CloseNumbers | RoomsDrawn | { shapes: Named['shapes'] }> {
  if (order.rooms !== undefined) return yield* by.rooms(order.rooms, order.now);
  if ('shapes' in order) return yield* by.shapes(order.shapes);
  const { town, close } = order;
  if (town) return yield* (town.quiet ? by.back(town) : by.town(town));
  const again = by.has(close.key) ? undefined : known?.get(close.key);
  if (again) yield* by.town(again);
  return yield* by.close(close);
}

/** An answer as it goes over: its numbers in one piece of memory, and the shapes it brings in another. The page keeps those
 *  for good, and they would keep the numbers of a whole city with them. */
export function packed<T extends Partial<Named>>({ shapes, ...rest }: T): [T, ArrayBuffer[]] {
  const [mine, numbers] = inOne(rest);
  if (!shapes || !Object.keys(shapes).length) return [{ ...mine, shapes } as T, [numbers]];
  const [theirs, forms] = inOne(shapes);
  return [{ ...mine, shapes: theirs } as T, [numbers, forms]];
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
