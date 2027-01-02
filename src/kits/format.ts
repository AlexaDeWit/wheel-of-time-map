// The format of the building kits: parts, and the recipes that put them together. docs/KITS.md explains how to use
// it. Pure, like layers/settlements/plan.ts: the same seed gives the same building, and a worker can run all of it.
import type { Basis, HistorySource, Source } from '../contracts';
import { DARK, type Mat } from '../layers/settlements/kits';
import { EAVES, Use } from '../layers/settlements/basics';
import type { Part } from '../layers/settlements/plan';
import { seeded, type Rng } from '../layers/settlements/random';
import type { Shape } from '../layers/settlements/shapes';
import { sizeOf as treeSize, type Species } from '../trees/species';
import { lateness } from './late';
import type { Model } from './model';
import type { Inside } from './rooms';
import { treesOf } from './trees';

/** One shared part. All sizes are feet. It stands on y = 0 with x = 0 in its middle. A part for a wall has its back at
 *  z = 0 and comes out towards +z. Anything else has z = 0 in its middle too. */
export interface Form {
  /** Width, height and depth as modelled. A recipe may ask for other sizes, within `stretch`. */
  size: readonly [number, number, number];
  /** How many times larger or smaller each way may get before it looks wrong. 1.35 if not given; Infinity for a plain beam. */
  stretch?: number | readonly [number, number, number];
  /** The rich form, for an eye a few steps away. */
  fine(m: Model): void;
  /** The simple form, with the same outline, size and broad tones. Or `bare`: nothing at all, for what only
   *  roughens a wall that stands without it. */
  plain: ((m: Model) => void) | 'bare';
  /** The kit it is borrowed from, if that has it under the same name. Then the two are drawn as one kind. */
  of?: string;
  /** Feet. The card draws the simple form once the two differ by less than a pixel. It measures that from the shapes.
   *  Say more here if something in the rich form stands out by its colour, such as a dark beam on a white wall: how wide it is. */
  keep?: number;
  /** Feet, in place of what is measured: for paving, whose two forms differ most under the ground, where nobody sees it. */
  differs?: number;
}
export type Forms = Readonly<Record<string, Form>>;

/** Shapes from the towns that a recipe may use as they are. `body` and `block` go on below the ground, for slopes. */
const PLAIN = ['body', 'block', 'gable', 'hip', 'cone', 'tower', 'crown', 'trunk', 'willow', 'strip', 'mound'] as const;
type Plain = (typeof PLAIN)[number];
/** How big a part looks, in feet, by its two longer sides. */
export const bigness = (w: number, h: number, d: number): number => Math.sqrt(w <= h && w <= d ? h * d : h <= d ? w * d : w * h);
const ONE = [1, 1, 1] as const;
const isPlain = (name: string): name is Plain => (PLAIN as readonly string[]).includes(name);

/** A part that a recipe has placed. */
export type Placed = Part & {
  /** On an ordinary house: it takes the place of this piece of the plain house seen from afar. */
  as?: 'walls' | 'roof';
  /** Where the thing it belongs to meets the ground, in feet, if it stands apart from the rest: see `Raise.apart`. */
  foot?: { x: number; z: number };
  /** There only for a while in the books: as the subject of this name in src/story/changes.ts says. With a "!" before it, only while that isn't so. The gallery shows the first and never the second. */
  when?: string;
  /** Nothing to see: here stands the building of this id, whose rooms one can walk into. See rooms.ts. */
  rooms?: string;
  /** In a room: it turns about its own middle, once in so many seconds. */
  turns?: number;
};
export interface How {
  /** Width, height, depth. Leave out, or undefined, for the size it is modelled at. */
  size?: readonly [w?: number, h?: number, d?: number];
  turn?: number; shade?: number;
  /** How big it looks, in feet: it grows in once that comes to a few pixels. Worked out from its size if not given. 0 is always there. */
  seen?: number;
  as?: Placed['as'];
  /** Only there for a while, and always turning: see `Placed`. */
  when?: string; turns?: number;
}

/** A tree, as in the woods round it. */
export interface Tree {
  /** One of those that grow in the kit's country if not given. */
  kind?: Species;
  /** Where its foot is, above the ground. */
  y?: number;
  /** How wide its crown is, in feet. As wide as its kind grows at that height if not given. */
  wide?: number;
  shade?: number;
  /** What it bears in flower or in fruit: then it is a fruit tree. The kit needs the part `crown-bloom`. */
  bloom?: Mat | readonly [Mat, shade: number];
}

interface Roof { w: number; deep: number; rise: number; up: number; as?: 'roof'; shade?: number; /** In a row of houses, only the outer ends have an edge. */ place?: Plot['place'] }

/** Puts parts in place. Feet, in a frame of its own: x along the front, y up, z out towards the street. */
export class Raise {
  private constructor(readonly parts: Placed[], readonly rng: Rng, private readonly seed: number, private readonly kit: string, private readonly forms: Forms, private readonly shared: Forms,
    private readonly x: number, private readonly y: number, private readonly z: number, private readonly turned: number, private readonly late: ReturnType<typeof lateness>, private readonly foot?: Placed['foot']) {}
  static from(kit: string, forms: Forms, shared: Forms, seed: number): Raise { const rng = seeded(seed); return new Raise([], rng, rng(), kit, forms, shared, 0, 0, 0, 0, lateness()); }

  /** The same building, seen from another point and turned. A quarter turn takes what faced the street to face -x. */
  from(x: number, y: number, z: number, turn = 0): Raise {
    const c = Math.cos(this.turned), s = Math.sin(this.turned);
    return new Raise(this.parts, this.rng, this.seed, this.kit, this.forms, this.shared, this.x + x * c - z * s, this.y + y, this.z + x * s + z * c, this.turned + turn, this.late, this.foot);
  }
  /** The same for something that stands by itself, such as a barn across a yard. On the map it follows the ground under its
   *  own middle, where all else stands on that under the middle of the building. */
  apart(x: number, z: number, turn = 0): Raise {
    const at = this.from(x, 0, z, turn);
    return new Raise(this.parts, this.rng, this.seed, this.kit, this.forms, this.shared, at.x, at.y, at.z, at.turned, this.late, { x: at.x, z: at.z });
  }
  /** Where a point of it is in the whole building, and how it is turned there. */
  spot(x: number, z: number, turn = 0): { x: number; z: number; turn: number } { const at = this.from(x, 0, z, turn); return { x: at.x, z: at.z, turn: at.turned }; }
  /** The four walls of a box w by d: x along each wall as one faces it, z out of it. */
  walls(w: number, d: number): Record<'front' | 'back' | 'left' | 'right', Raise> {
    return { front: this.from(0, 0, d / 2), back: this.from(0, 0, -d / 2, Math.PI), left: this.from(-w / 2, 0, 0, Math.PI / 2), right: this.from(w / 2, 0, 0, -Math.PI / 2) };
  }
  between(a: number, b: number): number { return a + (b - a) * this.rng(); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)]; }

  /** A part of this kit, or else of `common`. Where both have one of that name, `common:mug` asks for the common one. */
  private find(name: string): [form: Form | undefined, shape: string] { const own = this.forms[name]; if (own) return [own, `${own.of ?? this.kit}:${name}`]; const at = name.startsWith('common:') ? name.slice(7) : name; return [this.shared[at], `common:${at}`]; }
  sizeOf(name: string): readonly [number, number, number] { const [f] = this.find(name); if (!f) throw new Error(`No part "${name}" in ${this.kit} or common`); return f.size; }
  put(name: string, mat: Mat, x: number, y: number, z: number, { size, turn = 0, shade = 1, seen, as, when, turns }: How = {}): this {
    const [form, full] = this.find(name), plain = !form && isPlain(name);
    const own = plain ? ONE : this.sizeOf(name), w = size?.[0] ?? own[0], h = size?.[1] ?? own[1], d = size?.[2] ?? own[2];
    const c = Math.cos(this.turned), s = Math.sin(this.turned);
    const shape = (plain ? name : full) as Shape;
    this.parts.push({
      shape, mat, use: Use.Wall, as, order: 0,
      x: this.x + x * c - z * s, z: this.z + x * s + z * c, up: this.y + y, turn: this.turned + turn, w, h, d, shade, late: this.late(`${shape} ${mat}`, w, h, d),
      seen: as ? 0 : seen ?? bigness(w, h, d),
      ...(this.foot && { foot: this.foot }), ...(when && { when }), ...(turns && { turns }),
      seed: this.seed, // one for the whole building: a style picks a dye by it, and the bays of a wall must match
    });
    return this;
  }
  /** A whole tree `high` feet tall. It looks after its own detail, so it needs no `seen`. */
  tree(x: number, z: number, high: number, { kind, y = 0, wide, shade = 1, bloom }: Tree = {}): this {
    const c = Math.cos(this.turned), s = Math.sin(this.turned), at = { x: this.x + x * c - z * s, z: this.z + x * s + z * c };
    // Chance of its own, from where it stands, so that one tree more changes nothing else in the building.
    const own = seeded(Math.round(at.x * 8) * 7919 + Math.round(at.z * 8) * 104729 + this.seed * 1000), kinds = treesOf(this.kit), is = bloom ? 'fruit' : kind ?? kinds[Math.floor(own() * kinds.length)], [w, h] = treeSize(is), d = wide ?? (w * high) / h, turn = own() * 6.283;
    this.parts.push({ shape: `tree-${is}`, mat: 'tree', use: Use.Wall, order: 0, ...at, up: this.y + y, turn: this.turned + turn, w: d, h: high, d, shade, seen: 0, ...(this.foot && { foot: this.foot }), seed: this.seed });
    if (!bloom) return this;
    const [dye, tone] = typeof bloom === 'string' ? [bloom, 1] : bloom;
    return this.put('crown-bloom', dye, x, y, z, { size: [d, high, d], turn, seen: 6, shade: tone });
  }
  /** As many bays side by side as fill a length, each a little stretched to fit. Returns where the middles are. */
  bays(name: string, mat: Mat, length: number, y: number, { size, ...how }: How & { z?: number } = {}): number[] {
    const wide = this.sizeOf(name)[0], n = Math.max(1, Math.round(length / wide)), one = length / n, out: number[] = [];
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * one - length / 2; out.push(x); this.put(name, mat, x, y, how.z ?? 0, { ...how, size: [one, size?.[1], size?.[2]] }); }
    return out;
  }
  /** A pitched roof along x over walls w by deep, out of bays: `name`, with `name-end` at both ends. In the simple form it
   *  covers exactly what the town's plain `gable` covers, so that it can take its place. */
  roof(name: string, mat: Mat, { w, deep, rise, up, as, shade, place = 'alone' }: Roof): this {
    const wide = this.sizeOf(name)[0], n = Math.max(2, Math.round(w / wide)), one = w / n;
    for (let i = 0; i < n; i++) {
      const end = (i === 0 && (place === 'alone' || place === 'left')) || (i === n - 1 && (place === 'alone' || place === 'right'));
      this.put(end ? `${name}-end` : name, mat, (i + 0.5) * one - w / 2, up - SAG * rise, 0, { size: [one, rise * (1 + SAG), deep * EAVE], turn: i === 0 ? Math.PI : 0, as, seen: 0, shade });
    }
    return this;
  }
  /** A hip roof over walls w by deep, out of two halves made by hipped() in roofs.ts. In the simple form it covers exactly what
   *  the town's plain `hip` covers. */
  hip(name: string, mat: Mat, { w, deep, rise, up, as, shade }: Omit<Roof, 'place'>): this {
    for (const turn of [0, Math.PI]) this.put(name, mat, 0, up, 0, { size: [w * EAVES, rise, deep], turn, as, seen: 0, shade });
    return this;
  }
  /** The ends of such a pitched roof, in the material of the walls. On an ordinary house they start out as roof from afar. */
  gables(mat: Mat, { w, deep, rise, up, as, shade }: Roof): this {
    const { left, right } = this.walls(w, deep);
    for (const end of [left, right]) end.put('gable-wall', mat, 0, up, 0, { size: [deep, rise, 1], as, seen: 0, shade });
    return this;
  }
}
/** The town's plain roof reaches this much of the depth over both walls, and starts this much of its rise below their top. */
export const EAVE = 1.2, SAG = 0.06;

/** One fact or choice about a building, as on a place card. Anything but `book` says why, and `history` names what was read. */
export interface Say { what: string; basis: Basis; src?: Source[]; read?: HistorySource[]; why?: string }

/** What an ordinary house has to fill. It must cover exactly the plain house that stands there from afar. */
export interface Plot {
  /** Its front and depth, the height of its walls, and the rise of its roof, in feet. */
  w: number; deep: number; h: number; rise: number; storeys: number;
  /** Its place in a row under one roof. */
  place: 'alone' | 'left' | 'middle' | 'right';
  /** Its main materials, which the far house has too. */
  body: Mat; roof: Mat;
}
/** Where in a country a house stands: in a village or on a farm, in the outer town round a city, in the city, or in its
 *  finest part. */
export type Quarter = 'village' | 'outer' | 'city' | 'inner';
/** An ordinary house, of which a town has thousands. One that puts up a `walls` box of the plot's size and a `roof` over it. */
export interface House {
  id: string; name: string;
  /** How common it is among its people's houses. */
  weight: number;
  /** Where it is found. Everywhere, if not given. */
  quarter?: readonly Quarter[];
  /** The far house's shape, as in the towns' kits. `gable` if not given. `flat` and `stack` have no roof of their own. */
  shape?: 'gable' | 'hip' | 'cone' | 'flat' | 'stack';
  /** Rise of the roof against the depth of the house. 0.72 to 0.88 if not given. */
  pitch?: readonly [number, number];
  bodies: readonly Mat[]; roofs: readonly Mat[];
  /** Fronts and depths it suits, and how many storeys. */
  w: readonly [number, number]; deep: readonly [number, number]; storeys: readonly [number, number];
  says: readonly Say[];
  build(b: Raise, plot: Plot): void;
}
/** A building with a name. Shared parts, and the few pieces that only it has. */
export interface Building {
  /** The same as its record in research/structures. */
  id: string; name: string;
  /** Its place on the map, or the place it stands in. Null if the map has none yet. */
  place: string | null;
  /** The ground it covers, x by z, in feet. Nothing may stand further out. */
  ground: readonly [number, number];
  /** What it really covers of that, if a town should come closer than its corners: outlines in feet, which may lie over each other. */
  covers?: readonly (readonly (readonly [x: number, z: number])[])[];
  /** What its sign shows, or null if it has none. */
  sign: Say | null;
  says: readonly Say[];
  /** A gate with a moat before it. In the gallery the moat's bed is at 0 and the ground on both sides is raised. On the map
   *  the moat is dug, so the whole goes down by `deep`. Along its z: the moat's two sides, and the middle of the town's wall. `water` is its depth.
   *  What lies behind `back` stays out of the town, which has walls and houses of its own there. */
  moat?: { deep: number; near: number; far: number; wall: number; water?: number; back?: number };
  /** Rows of people who stand there and look on: the middle, the feet above the ground, the way they look (as `turn` has it, 0 is +z) and the row's length.
   *  They come and go by the hour like everybody else. */
  crowd?: readonly (readonly [x: number, z: number, up: number, turn: number, long: number])[];
  build(b: Raise): void;
  /** Its rooms, for visitors who go in by the door. See docs/ROOMS.md. */
  inside?: Inside;
}
/** What comes in when a building is left alone: trees and creepers, or sand, scrub and wind, or what the Blight grows. See ruin.ts. */
export type Land = 'forest' | 'dry' | 'blight';
/** All that one culture builds with. `id` is its folder. */
export interface CultureKit {
  id: string; name: string;
  /** Its record in research/peoples. */
  people: string;
  /** What outlives its roof when a building is left alone. Anything else rots. See ruin.ts. */
  lasts: readonly Mat[];
  /** `forest` if not given. */
  land?: Land;
  parts: Forms; houses: readonly House[]; buildings: readonly Building[];
  /** Its buildings only show in the gallery how its parts go together. They stand for no one place, so they have no record
   *  in research/structures. */
  samples?: true;
  /** They hold houses out of other kits, which ruin() can't see into, so they are always shown whole. */
  borrows?: true;
}

/** Puts a finished building on its spot in a town: feet from the town's centre. */
export function stand(parts: readonly Placed[], x: number, z: number, turn: number): Placed[] {
  const c = Math.cos(turn), s = Math.sin(turn);
  return parts.map((p) => ({ ...p, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + turn, ...(p.foot && { foot: { x: x + p.foot.x * c - p.foot.z * s, z: z + p.foot.x * s + p.foot.z * c } }) }));
}

/** Hangs a sign on a wall, its foot at (x, y), and puts what it shows on both faces of its board: parts with their back at
 *  z = 0, up to 2.6 wide and 2.2 high, each with its material and brightness. */
export function signs(wall: Raise, x: number, y: number, shows: readonly (readonly [part: string, mat: Mat, shade?: number])[], board: Mat = 'whitestone') {
  wall.put('sign', board, x, y, 0, { shade: 0.95 }).put('sign-arm', DARK, x, y, 0, { shade: 0.9 });
  for (const s of [-1, 1]) for (const [part, mat, shade] of shows) wall.from(x + s * 0.07, y + 0.6, 2.6, -s * (Math.PI / 2)).put(part, mat, 0, 0, 0, { shade, seen: 3 });
}
