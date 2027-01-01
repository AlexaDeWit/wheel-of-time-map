// Ways to put up what travelers live in. See wagon.ts, tents.ts and camp.ts. Not a kit: the peoples who travel spread these parts
// into their own and call these helpers.
import type { HistorySource } from '../../contracts';
import type { Raise, Say } from '../format';
import { ASH, GROUND, HEMP, HORSES, IRON, OAK, PINK, SOOT, STONE, TIN, type Paint } from './stuffs';

/** Puts a part in a paint. */
export const lay = (b: Raise, part: string, [mat, tone]: Paint, x: number, y: number, z: number, { shade = 1, ...how }: NonNullable<Parameters<Raise['put']>[5]> = {}) => b.put(part, mat, x, y, z, { ...how, shade: tone * shade });

const VARDO: HistorySource = { work: 'Vardo (Romani wagon), Wikipedia', url: 'https://en.wikipedia.org/wiki/Vardo_(Romani_wagon)', note: 'Read for how living wagons were built: sides that lean outwards over wheels set outside the body, arched roofs carried out over brackets, a stove whose chimney goes through the roof to one side, carved and painted trim.' };
export const WAGON_SAYS = {
  body: { what: 'Sides that lean out over the wheels, an arched roof on carved brackets, and lozenges and scallops in a second paint.', basis: 'history', read: [VARDO], why: 'The books say small houses on wheels, tall and boxy. Real living wagons were built so, for room above and large wheels below.' },
} satisfies Record<string, Say>;

export interface Coat { box: Paint; trim: Paint; roof: Paint; rims: Paint; spokes: Paint; /** Every second spoke. */ other?: Paint; door?: Paint; gear?: Paint }
export interface Fittings { size?: number; long?: number; windows?: boolean; shafts?: 'up' | 'down'; steps?: boolean; stove?: Paint | null; trunks?: readonly Paint[] }
/** A house on wheels: its front looks along +x, its steps come down at -x. */
export function houseWagon(b: Raise, coat: Coat, { size = 1, long = 1, windows = true, shafts = 'down', steps = true, stove = TIN, trunks = [] }: Fittings = {}) {
  const [w, h, d] = [24 * size * long, 15 * size, 10.4 * size], how = (seen: number) => ({ size: [w, h, d] as const, seen });
  lay(b, 'wagon-box', coat.box, 0, 0, 0, how(0)); lay(b, windows ? 'wagon-trim' : 'wagon-trim-blind', coat.trim, 0, 0, 0, how(4)); lay(b, 'wagon-roof', coat.roof, 0, 0, 0, how(0));
  lay(b, 'wagon-door', coat.door ?? coat.trim, 0, 0, 0, how(3)); if (windows) lay(b, 'wagon-curtains', PINK, 0, 0, 0, how(2));
  rolling(b, coat, size, long);
  lay(b, shafts === 'up' ? 'wagon-shafts-up' : 'wagon-shafts', coat.gear ?? OAK, 0, 0, 0, how(3));
  if (steps) lay(b, 'wagon-steps', ASH, 0, 0, 0, how(2.5));
  if (stove) lay(b, 'wagon-stove', stove, 0, 0, 0, how(2));
  trunks.forEach((p, i) => { const s = i % 2 ? -1 : 1; lay(b, 'wagon-trunk', p, 0.1 * w * (i > 1 ? -1 : 0), 3.4 * size, s * 3.3 * size, { turn: s > 0 ? 0 : Math.PI, seen: 2 }); });
}
/** Wheels, axles and the driver's seat. */
export function rolling(b: Raise, coat: Pick<Coat, 'rims' | 'spokes' | 'other' | 'gear'>, size = 1, long = 1) {
  const how = (seen: number) => ({ size: [24 * size * long, 15 * size, 10.4 * size] as const, seen });
  lay(b, 'wagon-rims', coat.rims, 0, 0, 0, how(3)); lay(b, 'wagon-spokes', coat.spokes, 0, 0, 0, how(2)); lay(b, 'wagon-spokes-b', coat.other ?? coat.spokes, 0, 0, 0, how(2)); lay(b, 'wagon-gear', coat.gear ?? OAK, 0, 0, 0, how(3));
}
/** A cook fire in its ring, with a kettle over it and logs to sit on. */
export function fire(b: Raise, { logs = 3, kettle = true, lit = true } = {}) {
  b.put('yard', GROUND, 0, 0.02, 0, { size: [17, 0.1, 16], seen: 3 });
  lay(b, 'yard', SOOT, 0, 0.1, 0, { size: [4, 0.1, 4], seen: 2 });
  lay(b, 'fire-ring', STONE, 0, 0, 0, { seen: 2 }); lay(b, 'faggots', OAK, 0, 0.1, 0, { seen: 1.5 }); if (lit) b.put('embers', 'glow', 0, 0.15, 0, { seen: 1.5 });
  if (kettle) lay(b, 'tripod', IRON, 0, 0, 0, { seen: 1.5 });
  for (let i = 0; i < logs; i++) { const a = (i / 3) * Math.PI * 2 + 0.9; lay(b.from(6 * Math.cos(a), 0, 6 * Math.sin(a), a + Math.PI / 2), 'log-seat', OAK, 0, 0, 0, { size: [b.between(5.4, 8), undefined, undefined], seen: 2 }); }
}
/** Washing between two poles. */
export function washing(b: Raise, one: Paint, two: Paint) { lay(b, 'wash-line', HEMP, 0, 0, 0, { seen: 1.5 }); lay(b, 'washing', one, 0, 0, 0, { seen: 3 }); lay(b, 'washing-b', two, 0, 0, 0, { seen: 3 }); }
/** Horses along a rope, along x, their heads to it from one side or both. */
export function horseLine(b: Raise, length: number, each = 5.4, sides: readonly number[] = [1], full = 0.85) {
  const n = Math.max(1, Math.round(length / 24)), one = length / n;
  for (let i = 0; i < n; i++) lay(b, 'horse-line', HEMP, (i + 0.5) * one - length / 2, 0, 0, { size: [one, undefined, undefined], seen: 1.5 });
  lay(b, 'box', HEMP, length / 2, -0.5, 0, { size: [0.4, 4.4, 0.4], seen: 1.5 });
  for (const s of sides) for (let x = -length / 2 + each / 2; x < length / 2; x += each) {
    if (b.rng() > full) continue;
    const k = b.between(0.92, 1.06), eats = b.rng() < 0.4;
    lay(b, eats ? 'beast-horse-grazing' : 'beast-horse', b.pick(HORSES), x + b.between(-0.4, 0.4), 0, s * 5.4 * k, { size: [8 * k, 8 * k, 2 * k], turn: -s * Math.PI / 2 + b.between(-0.13, 0.13), seen: 0 });
  }
}
/** A broad tree, by its height and width. */
export function oak(b: Raise, x: number, z: number, high: number, wide: number) {
  const how = { size: [wide, high, wide] as const, turn: b.between(0, 6.28), seen: 0 };
  b.put('oak-trunk', 'trunk', x, 0, z, how); b.put('oak-crown', 'leaf', x, 0, z, { ...how, shade: b.between(0.9, 1.1) });
}
/** Keeps what is scattered by chance from standing in each other. */
export class Room {
  private readonly taken: [number, number, number][] = [];
  /** Takes a circle of ground if it is free. */
  take(x: number, z: number, r: number): boolean { if (this.taken.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + r)) return false; this.taken.push([x, z, r]); return true; }
  /** Takes it in any case. */
  hold(x: number, z: number, r: number): this { this.taken.push([x, z, r]); return this; }
}
