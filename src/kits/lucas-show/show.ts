// Valan Luca's show as it stands outside a town, between one evening's crowd and the next.
import type { Building, Raise } from '../format';
import { Room, WAGON_SAYS, fire, horseLine, houseWagon, lay, rolling, washing, type Coat, type Fittings } from '../travelers/build';
import { ASH, BLACK, BLUE, CANVAS, EARTH, FADED, GOLD, GREEN, GROUND, HEMP, HIDE, LIME, LION, MANE, OAK, ORANGE, PURPLE, RED, ROSE, SILVER, SKY, STRAW, TAN, TEAL, WHITE, YELLOW, settle, type Paint } from '../travelers/stuffs';

/** A showground's canvas wall: a square with its corners rounded off, `a` and `b` out from its middle at z = `mid`. Its way in is at +z. */
export interface Oval { a: number; b: number; mid: number }
const GRAND: Oval = { a: 336, b: 262, mid: -14 };
/** Where the wall stands at an angle, `k` of the way out from the middle. */
export const edge = (a: number, k = 1, o = GRAND): readonly [number, number] => { const c = Math.cos(a), s = Math.sin(a), r = k / (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (1 / 3.2); return [o.a * c * r, o.mid + o.b * s * r]; };
const within = (x: number, z: number, o = GRAND) => ((Math.abs(x) / o.a) ** 3.2 + (Math.abs(z - o.mid) / o.b) ** 3.2) ** (1 / 3.2);
/** The middle of the main street at a depth. It bends round Luca's own wagon. */
export const street = (z: number) => 66 * Math.exp(-(((z + 8) / 74) ** 2)) + 17 * Math.sin((248 - z) / 52);
/** A part whose front looks towards the street, from one side of it. */
const facing = (b: Raise, z: number, side: number, off: number) => b.from(street(z) + side * off, 0, z, (side * Math.PI) / 2);

/** Who belongs where in a scene, for the map to put there: a beast, or a look of src/people/folk/showfolk.ts. Somebody with no name came to see it. */
export interface Post { who?: string; /** Feet above the ground. */ up: number; x: number; z: number; /** As a part's: its front is +z. */ turn: number }
export class Cast {
  readonly posts: Post[] = [];
  add(b: Raise, who: string | undefined, x = 0, z = 0, turn = 0, up = 0): this { this.posts.push({ who, up, ...b.spot(x, z, turn) }); return this; }
  /** Four acrobats on one another's shoulders. */
  tower(b: Raise): this { for (let k = 0; k < 4; k++) this.add(b, 'tumbler', 0, 0, 0, k * SHOULDERS); return this; }
  /** People in rows round something at 0, 0, looking at it. They leave a gap where `from` and `to` don't reach: 0 is right before it. */
  crowd(b: Raise, r: number, n: number, from = -1.1, to = 1.1, rows = 2): this {
    for (let i = 0; i < n; i++) { const a = from + ((to - from) * (i + b.between(0.2, 0.8))) / n, q = r + (i % rows) * 3.4 + b.between(-0.6, 0.6); this.add(b, undefined, q * Math.sin(a), q * Math.cos(a), Math.PI - a + b.between(-0.15, 0.15)); }
    return this;
  }
  /** People in twos along a line, all looking the way that it goes. */
  queue(b: Raise, pts: readonly (readonly [number, number])[], pace = 4.2): this {
    let left = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z, long = Math.hypot(dx, dz), turn = Math.atan2(-dx, dz);
      for (; left < long; left += pace) for (const s of [-1.3, 1.3]) { if (b.rng() < 0.12) continue; const u = left + b.between(-0.7, 0.7), v = s + b.between(-0.3, 0.3); this.add(b, undefined, x + (dx * u - dz * v) / long, z + (dz * u + dx * v) / long, turn + b.between(-0.3, 0.3)); }
      left -= long;
    }
    return this;
  }
}
/** Feet from the soles of an acrobat to those of the next: the same as in layers/settlements/acts.ts. */
export const SHOULDERS = 4.52;

const COATS: readonly Paint[] = [RED, BLUE, GREEN, YELLOW, SKY, TEAL, ORANGE, ROSE, PURPLE, LIME];
/** One color all over, as most of the show's wagons are, with little to set it off. */
export const plain = (b: Raise, p: Paint = b.pick(COATS)): Coat => ({ box: p, trim: [p[0], p[1] * 0.78], roof: [p[0], p[1] * 0.9], rims: b.rng() < 0.5 ? OAK : p, spokes: OAK, door: [p[0], p[1] * 0.7] });
export const home = (b: Raise, more: Fittings = {}, coat = plain(b)) => houseWagon(b, coat, { shafts: 'up', windows: b.rng() < 0.25, size: b.between(0.94, 1.08), ...more });
export function tent(b: Raise, big = b.between(0.95, 1.3)) {
  const dye = b.pick([BLUE, GREEN, RED, CANVAS, TAN]), size = [15 * big, 12 * big, 19 * big] as const;
  lay(b, 'tent-walled', dye, 0, 0, 0, { size, seen: 0 }); if (b.rng() < 0.4) lay(b, 'tent-walled-stripes', dye === CANVAS || dye === TAN ? b.pick([RED, BLUE, GREEN]) : WHITE, 0, 0, 0, { size, seen: 0 });
}
export function freight(b: Raise) { lay(b, 'wagon', OAK, 0, 0, 0, { seen: 0 }); lay(b, 'wagon-canvas', CANVAS, 0, 7, 0, { seen: 0 }); }
export type Beast = 'lion' | 'lioness' | 'leopard' | 'bear' | 'empty';
export function cage(b: Raise, who: Beast, dye: Paint) {
  const how = { size: [24, 15, 10.4] as const };
  lay(b, 'cage-bed', dye, 0, 0, 0, { ...how, seen: 0 }); lay(b, 'cage-bars', BLACK, 0, 0, 0, { ...how, seen: 2 }); rolling(b, { rims: dye, spokes: OAK }); lay(b, 'wagon-shafts', OAK, 0, 0, 0, { ...how, seen: 3 });
  const floor = b.from(0, 3.86, 0); lay(floor, 'straw', STRAW, 0, 0, 0, { seen: 3 });
  if (who === 'bear') for (const s of [-1, 1]) lay(floor.from(s * 3.4, 0, 0, s * 0.9 + 0.8), 'beast-bear', MANE, 0, 0, 0, { seen: 0 });
  else if (who !== 'empty') { lay(floor.from(0.6, 0, 0, b.between(-0.15, 0.15)), `beast-${who}`, LION, 0, 0, 0, { seen: 0, shade: who === 'leopard' ? 1.2 : 1 }); }
}
export function platform(b: Raise, one: Paint, two: Paint) { lay(b, 'stage', ASH, 0, 0, 0, { seen: 0 }); lay(b, 'bunting', one, 0, 0, 0, { seen: 3 }); lay(b, 'bunting-b', two, 0, 0, 0, { seen: 3 }); }

/** The canvas wall, and a gap in it for the way in. */
export function fence(b: Raise, o: Oval, dye: Paint = CANVAS) {
  const pts: (readonly [number, number])[] = [], fine = 2400; let run = 0, last = edge(Math.PI / 2, 1, o);
  for (let i = 1; i <= fine; i++) { const p = edge(Math.PI / 2 + (i / fine) * Math.PI * 2, 1, o); run += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; }
  const gap = 23, n = Math.round((run - 2 * gap) / 24), one = (run - 2 * gap) / n; let gone = 0, want = gap; last = edge(Math.PI / 2, 1, o);
  for (let i = 1; i <= fine; i++) { const p = edge(Math.PI / 2 + (i / fine) * Math.PI * 2, 1, o); gone += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; if (gone >= want && pts.length <= n) { pts.push(p); want += one; } }
  if (pts.length === n) pts.push([-pts[0][0], pts[0][1]]);
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), at = b.from((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    lay(at, 'canvas-side', dye, 0, 0, 0, { size: [long, undefined, undefined], seen: 0, shade: b.between(0.94, 1.03) }); lay(at, 'canvas-stays', ASH, 0, 0, 0, { size: [long, undefined, undefined], seen: 3 });
  }
}
function wall(b: Raise, cast?: Cast) {
  fence(b, GRAND);
  const way = b.from(0, 0, GRAND.mid + GRAND.b);
  lay(way, 'show-gate', CANVAS, 0, 0, 0, { seen: 0, shade: 1.05 }); lay(way, 'show-gate-trim', RED, 0, 0, 0, { seen: 0 });
  const front = b.from(0, 0, 281); // the banner, before the way in
  for (const s of [-1, 1]) { lay(front, 'mast', ASH, s * 42.4, 0, 0, { size: [1.1, 37, 1.1], seen: 0 }); lay(front, 'pennant', s < 0 ? RED : YELLOW, s * 42.4, 34, 0, { seen: 0 }); }
  const cloth = { size: [84, 13, 1.8] as const, seen: 0 }; lay(front, 'show-banner', BLUE, 0, 22, 0, cloth); lay(front, 'show-letters', RED, 0, 22, 0, { ...cloth, shade: 1.25 });
  for (const s of [-1, 1]) { for (const x of [4.5, 13.5]) for (let i = 0; i < 4; i++) lay(b.from(s * x, 0, 258 + i * 9.6, Math.PI / 2), 'crowd-rope', HEMP, 0, 0, 0, { size: [9.6, undefined, undefined], seen: 2 }); for (let i = 0; i < 3; i++) lay(b.from(s * (17.5 + i * 7.6), 0, 290 - 1 * i, s * -0.15), 'crowd-rope', HEMP, 0, 0, 0, { size: [8, undefined, undefined], seen: 2 }); }
  for (const s of [-1, 1]) cast?.add(b, 'handler', s * 11, 262, 0).add(b, 'handler', s * 7.5, 252, s * 0.5);
}

/** The three boar-horses in their yard, near one another as they like to be. */
export function boars(herd: Raise, cast: Cast) { cast.add(herd, 'sredit', -16, 6, 0.4).add(herd, 'sredit-cow', 14, -8, 0.1).add(herd, 'sredit-calf', 21, 9, 0.3).add(herd, 'handler', 2, 16, 0.2); }
/** Who performs on a stage, and those who have stopped before it. Every fourth one is empty. */
function onStage(on: Raise, cast: Cast, k: number) {
  const who = ['juggler', 'contortionist', 'spangled', undefined][Math.round(k) % 4]; if (!who) return;
  cast.add(on, who, 2, 1, 0, 4); if (who === 'contortionist') cast.add(on, who, -5, 0, 0.2, 4);
  cast.crowd(on, 14, 11, -0.9, 0.9);
}

export const show: Building = {
  id: 'lucas-show', name: 'Valan Luca’s Grand Traveling Show', place: null, ground: [720, 620],
  sign: { what: 'A wide blue banner hangs between two tall poles, and gives the name of the show in red, each letter a pace high.', basis: 'book', src: [{ book: 'WH', ch: 15 }, { book: 'CoT', ch: 2 }] },
  says: [
    { what: 'A good-sized village would fit inside the canvas wall, which is ten feet high and pegged tight.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'Thick ropes on posts steer the crowd to a wide, arched way in, right behind the banner.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'The main street, nearly thirty paces wide, winds among little houses on wheels and walled tents, some of them striped. The wagons’ shafts are lifted against the drivers’ seats.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'Wooden platforms with colored bunting line the street, for the performers.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'Luca’s wagon, in the very middle, is red and blue, with golden stars and comets all over it. The moon’s phases run round it in silver, below the roofline, and its tin chimney has red and blue rings.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'Cages and horselines are along the canvas walls, far from the middle and its noses.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'Each cage takes up the back of a wagon. In them are a lion with a black mane, two lionesses, black bears with white faces, and leopards.', basis: 'book', src: [{ book: 'TFoH', ch: 13 }, { book: 'KoD', ch: 7 }] },
    { what: 'Near the way in are two great gray boar-horses, which their trainer calls s’redit, and their calf.', basis: 'book', src: [{ book: 'TFoH', ch: 38 }] },
    { what: 'Two poles ten paces high carry the highwalkers’ rope over thirty paces of ground.', basis: 'book', src: [{ book: 'TFoH', ch: 17 }] },
    { what: 'An egg-shaped wheel a good twenty feet long turns under a running man, and a woman swings on a slack rope.', basis: 'book', src: [{ book: 'WH', ch: 15 }] },
    { what: 'The side streets are where people live, with washing on lines and wooden toys on the ground.', basis: 'book', src: [{ book: 'CoT', ch: 2 }] },
    { what: 'A faded purple wagon without windows is by the horselines, among storage wagons with canvas tops.', basis: 'book', src: [{ book: 'CoT', ch: 3 }] },
    { what: 'This is the show at its largest, with things in it from several years and towns.', basis: 'inferred', src: [{ book: 'WH', ch: 15 }], why: 'It was many times smaller when the lions and boar-horses are described. What had left it since is not always told.' },
    WAGON_SAYS.body,
    { what: 'The plan of the side streets, the color of each wagon, and the bars and roofs of the cages.', basis: 'guess', why: 'Only the main street and a few wagons are described.' },
  ],
  build: (b) => { grand(b); settle(b.parts); },
};

/** The show at its largest. On the map the animals live and the show is on, so that `cast` takes those who stand still here. */
export function grand(b: Raise, cast?: Cast) {
    wall(b, cast);
    if (!cast) for (let z = 236; z > -226; z -= 27) b.put('yard', EARTH[0], street(z), 0.02 + (z % 2) * 0.01, z, { size: [94, 0.1, 62], turn: b.between(-0.2, 0.2), seen: 0 });
    if (!cast) b.put('yard', EARTH[0], 0, 0.01, 270, { size: [90, 0.1, 60], seen: 0 });
    const room = new Room();
    // Luca's own, and the few others the novels know.
    const mid = b.from(-8, 0, -8, Math.PI / 2 + 0.06), big: Fittings = { size: 1.3, long: 1.15, windows: false, shafts: 'up', stove: RED }, all = { size: [24 * 1.3 * 1.15, 15 * 1.3, 10.4 * 1.3] as const };
    houseWagon(mid, { box: RED, trim: BLUE, roof: BLUE, rims: RED, spokes: BLUE, other: RED, door: BLUE }, big);
    lay(mid, 'gold-stars', GOLD, 0, 0, 0, { ...all, seen: 2 }); lay(mid, 'silver-moons', SILVER, 0, 0, 0, { ...all, seen: 1.5 }); lay(mid, 'stove-rings', BLUE, 0, 0, 0, { ...all, seen: 1 });
    room.hold(-8, -8, 30);
    const aludra = b.from(-62, 0, -58, 0.3); home(aludra, { windows: false, size: 1 }, plain(b, BLUE)); lay(aludra, 'flap-table', ASH, 0, 0, 0, { seen: 2 }); room.hold(-62, -58, 19);
    const [px, pz] = edge(4.35, 0.8); home(b.from(px, 0, pz, 0.1), { windows: false, size: 1 }, plain(b, FADED)); room.hold(px, pz, 16);
    for (const [dx, dz, t] of [[-36, 4, 1.5], [-20, 26, 0.1], [24, 24, 3], [36, -2, 1.7]] as const) { freight(b.from(px + dx, 0, pz + dz, t)); room.hold(px + dx, pz + dz, 15); }
    // Acrobats, in a place of their own by the street.
    const ring = facing(b, 138, 1, 64); { const { x, z } = ring.spot(0, 0); room.hold(x, z, 21); } cast?.tower(ring).add(ring, 'tumbler', -7, 3).crowd(ring, 15, 18);
    // Gear that needs space.
    lay(b.from(-142, 0, 176, 0.04), 'highwalk', ASH, 0, 0, 0, { seen: 0 }); for (const x of [-196, -170, -142, -114, -88]) room.hold(x, 176, 14);
    cast?.add(b.from(-142, 0, 176, 0.04), 'ropewalker', 0, 0, -Math.PI / 2, 30.2).crowd(b.from(-142, 0, 150, 0.04), 44, 20, -0.7, 0.7);
    lay(b.from(100, 0, 104, 0.5), 'egg-wheel', ASH, 0, 0, 0, { seen: 0 }); room.hold(100, 104, 19);
    lay(b.from(-118, 0, 122, -0.15), 'slack-rope', ASH, 0, 0, 0, { seen: 0 }); room.hold(-130, 122, 16).hold(-104, 122, 16);
    const herd = b.from(150, 0, 192); if (!cast) herd.put('yard', GROUND, 0, 0.02, 0, { size: [96, 0.1, 66], seen: 0 }); for (const x of [-34, 0, 34]) room.hold(150 + x, 192, 32);
    if (cast) { boars(herd, cast); cast.crowd(b.from(150, 0, 192, Math.PI / 2), 45, 16, -0.6, 0.6); } else { lay(herd.from(-16, 0, 6, 2.7), 'beast-boar-horse', HIDE, 0, 0, 0, { seen: 0 }); lay(herd.from(14, 0, -8, 2.1), 'beast-boar-horse-cow', HIDE, 0, 0, 0, { seen: 0, shade: 1.1 }); lay(herd.from(21, 0, 9, 2.6), 'beast-boar-horse-calf', HIDE, 0, 0, 0, { seen: 0, shade: 1.2 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) lay(herd, 'crowd-rope', HEMP, -40 + i * 11, 0, s * 27, { size: [11, undefined, undefined], seen: 3 }); lay(herd.from(-38, 0, -14), 'hay', STRAW, 0, 0, 0, { seen: 0 }); lay(herd.from(38, 0, -16), 'trough', OAK, 0, 0, 0, { seen: 3 });
    // Along the street: stages, and between them wagons and tents.
    let turn = 0;
    for (let z = 214; z > -214; z -= 33) for (const s of [-1, 1]) {
      const k = turn++, x = street(z) + s * 61; if (within(x, z) > 0.8 || !room.take(x, z, 15.5)) continue;
      if (k % 3 === 0) { const c = COATS[k % COATS.length], on = facing(b, z, s, 58); platform(on, c, COATS[(k + 3) % COATS.length]); if (cast) onStage(on, cast, k / 3); lay(on.from(-7, 4, -4), 'target', k % 2 ? ASH : YELLOW, 0, 0, 0, { seen: 2 }); }
      else if (k % 3 === 1) home(b.from(x, 0, z, (s > 0 ? 0 : Math.PI) + b.between(-0.12, 0.12)));
      else tent(facing(b, z, s, 61), b.between(1.1, 1.35));
    }
    // Along the canvas: cages on the right, horses on the left and behind.
    const who: Beast[] = ['lion', 'lioness', 'lioness', 'bear', 'leopard', 'bear', 'empty', 'leopard', 'empty'];
    who.forEach((w, i) => { const a = 0.36 - i * 0.135, [x, z] = edge(a, 0.915), [u, v] = edge(a - 0.02, 0.915); cage(b.from(x, 0, z, Math.atan2(v - z, u - x)), w, COATS[(i * 3) % COATS.length]); room.hold(x, z, 17); });
    for (let i = 0; i < 13; i++) { const a = 2.62 + i * 0.205; if (Math.abs(a - 4.35) < 0.02) continue; const [x, z] = edge(a, 0.925), [u, v] = edge(a + 0.02, 0.925); horseLine(b.from(x, 0, z, Math.atan2(v - z, u - x)), 46, 5.6, [1], 0.85); room.hold(x, z, 20); }
    // The side streets.
    for (let r = 0; r < 14; r++) for (let c = 0; c < 19; c++) {
      const z = 216 - r * 32.5 + b.between(-3, 3), x = -312 + c * 34.5 + (r % 2) * 14 + b.between(-4, 4), far = Math.abs(x - street(z));
      if (within(x, z) > 0.83 || far < 86 || !room.take(x, z, 14.2)) continue;
      const k = b.rng(), way = (r % 2 ? 0 : Math.PI) + b.between(-0.15, 0.15);
      if (k < 0.58) { home(b.from(x, 0, z, way)); if (b.rng() < 0.45) lay(b.from(x + b.between(-8, 8), 0, z + 11, b.between(0, 6)), 'toys', b.pick([RED, YELLOW, BLUE]), 0, 0, 0, { seen: 1.5 }); }
      else if (k < 0.8) tent(b.from(x, 0, z, (r % 2 ? 0 : Math.PI) + b.between(-0.1, 0.1)));
      else if (k < 0.92) { washing(b.from(x, 0, z - 6, b.between(-0.3, 0.3)), b.pick(COATS), WHITE); fire(b.from(x, 0, z + 7), { logs: 2 }); }
      else { lay(b.from(x - 5, 0, z, 0.2), 'crates', ASH, 0, 0, 0, { seen: 0 }); lay(b.from(x + 7, 0, z + 2), 'hay', STRAW, 0, 0, 0, { seen: 0 }); }
    }
}
