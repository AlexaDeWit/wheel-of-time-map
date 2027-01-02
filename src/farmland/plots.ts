// Where one field ends and the next begins, everywhere in the world, as a pure function of place. The ground's shader
// works out the very same fields (shader.ts), so a hedge stands exactly on the line between two crops. Change both together.
//
// Each square mile is cut in two seven times over, always across its longer side and never quite in the middle. That
// gives 128 fields of some 6 acres each, as in the enclosed country of England. The first three cuts are lanes with a hedge on either hand.
// The whole pattern is bent by slow waves, so that no line runs straight for long or due north.
//
// Places here are in "pattern" miles, x east and y north: space.patternOrigin plus the place in the scene.

/** Cuts from a square mile down to a field, and down to a parcel, with lanes round it. */
export const FIELD = 7, PARCEL = 3;
/** Miles between crests, and how far each wave shifts things. All lengths divide 1,024, where the pattern starts again. */
export const WAVES = [[128, 7], [16, 0.9], [1, 0.011]] as const;
/** Half the width of a lane between its hedges, in feet. */
export const LANE = 10;

const TAU = Math.PI * 2;
/** An even number from 0 to 1 for a whole one. Whole numbers of 32 bits, so that a graphics card agrees to the last bit. */
export function hash(k: number): number {
  k = Math.imul(k ^ (k >>> 15), 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39);
  return Math.fround((k ^ (k >>> 15)) >>> 0) / 4294967296;
}
/** A number for each square mile, by its place in the pattern. */
export const seedOf = (i: number, j: number): number => Math.imul(mod(i, 1024) + 1, 0x9e3779b1) ^ Math.imul(mod(j, 1024) + 1, 0x85ebca77);
/** One of several even numbers that belong to a field, or to the piece of land it was cut from. */
export const lot = (seed: number, node: number, salt: number): number => hash((seed + Math.imul(node, 0xc2b2ae3d) + Math.imul(salt, 0x27d4eb2f)) | 0);
const mod = (v: number, n: number) => ((v % n) + n) % n;

// Every plant and every sample of the ground asks for these, so the page reads them from a table: how far the waves shift a
// place and how steeply, at STEPS points a mile over the longest wave, with a cubic between. That is right to a thousandth of an inch.
const LAP = WAVES[0][0], STEPS = 64, POINTS = LAP * STEPS;
const table = new Float64Array((POINTS + 1) * 2); // at each point: the shift, and its steepness over one step
for (let n = 0; n <= POINTS; n++) for (const [long, far] of WAVES) {
  const a = (mod(n / STEPS, long) / long) * TAU;
  table[n * 2] += far * Math.sin(a); table[n * 2 + 1] += ((far * TAU) / long / STEPS) * Math.cos(a);
}
function wave(v: number): number {
  const a = (v - Math.floor(v / LAP) * LAP) * STEPS, n = Math.min(POINTS - 1, Math.floor(a)), t = a - n, k = n * 2, rise = table[k + 2] - table[k], m = table[k + 1];
  return table[k] + t * (m + t * (3 * rise - 2 * m - table[k + 3] + t * (m + table[k + 3] - 2 * rise)));
}
function steep(v: number): number {
  const a = (v - Math.floor(v / LAP) * LAP) * STEPS, n = Math.min(POINTS - 1, Math.floor(a)), t = a - n, k = n * 2, rise = table[k + 2] - table[k], m = table[k + 1];
  return (m + t * (2 * (3 * rise - 2 * m - table[k + 3]) + 3 * t * (m + table[k + 3] - 2 * rise))) * STEPS;
}
/** From a place on the ground to the place in the straight pattern, and back. */
export const bend = (x: number, y: number): [number, number] => [x + wave(y), y + wave(x)];
export function unbend(u: number, v: number): [number, number] {
  let x = u - wave(v), y = v - wave(u);
  for (let i = 0; i < 12; i++) { // Newton's way: the waves are gentle, so it always gets there
    const a = steep(y), b = steep(x), ex = x + wave(y) - u, ey = y + wave(x) - v, d = 1 - a * b, dx = (ex - a * ey) / d, dy = (ey - b * ex) / d;
    x -= dx; y -= dy;
    if (Math.abs(dx) + Math.abs(dy) < 1e-9) break;
  }
  return [x, y];
}

/** A field: where it lies within its square mile, 0 to 1, and the cut that made each side: 0 for the square's own edge. */
export interface Plot { seed: number; node: number; parcel: number; x0: number; y0: number; w: number; h: number; west: number; east: number; south: number; north: number }
const WHOLE = { node: 1, parcel: 1, x0: 0, y0: 0, w: 1, h: 1, west: 0, east: 0, south: 0, north: 0 };
function cut(p: Plot): [low: Plot, high: Plot] {
  const at = 0.36 + 0.28 * lot(p.seed, p.node, 0), node = p.node * 2, next = (n: number, rest: Partial<Plot>): Plot => ({ ...p, ...rest, node: n, parcel: n < 2 << PARCEL ? n : p.parcel });
  return p.w >= p.h
    ? [next(node, { w: p.w * at, east: p.node }), next(node + 1, { x0: p.x0 + p.w * at, w: p.w * (1 - at), west: p.node })]
    : [next(node, { h: p.h * at, north: p.node }), next(node + 1, { y0: p.y0 + p.h * at, h: p.h * (1 - at), south: p.node })];
}
/** All the fields of a square mile. */
export function plotsOf(i: number, j: number): Plot[] {
  let all: Plot[] = [{ seed: seedOf(i, j), ...WHOLE }];
  for (let k = 0; k < FIELD; k++) all = all.flatMap(cut);
  return all;
}
/** What walkTo() found last. One for all, as it is asked for thousands of times a frame. */
const found = { i: 0, j: 0, u: 0, v: 0, ...WHOLE, seed: 0 };
/** Finds the field at a place by the same cuts as cut(), and makes nothing new on the way. */
function walkTo(x: number, y: number): typeof found {
  const bx = x + wave(y), by = y + wave(x), i = Math.floor(bx), j = Math.floor(by), u = bx - i, v = by - j, seed = seedOf(i, j);
  let node = 1, parcel = 1, x0 = 0, y0 = 0, w = 1, h = 1, west = 0, east = 0, south = 0, north = 0;
  for (let k = 0; k < FIELD; k++) {
    const at = 0.36 + 0.28 * lot(seed, node, 0), by = node;
    node *= 2;
    if (w >= h) { const mid = x0 + w * at; if (u < mid) { w *= at; east = by; } else { x0 = mid; w *= 1 - at; west = by; node++; } } else { const mid = y0 + h * at; if (v < mid) { h *= at; north = by; } else { y0 = mid; h *= 1 - at; south = by; node++; } }
    if (k < PARCEL) parcel = node;
  }
  found.i = i; found.j = j; found.u = u; found.v = v; found.seed = seed; found.node = node; found.parcel = parcel; found.x0 = x0; found.y0 = y0; found.w = w; found.h = h;
  found.west = west; found.east = east; found.south = south; found.north = north;
  return found;
}
/** The field at a place, and its square mile. */
export function plotAt(x: number, y: number): { i: number; j: number; plot: Plot; u: number; v: number } {
  const { i, j, u, v, seed, node, parcel, x0, y0, w, h, west, east, south, north } = walkTo(x, y);
  return { i, j, plot: { seed, node, parcel, x0, y0, w, h, west, east, south, north }, u, v };
}
/** Is a line between fields a lane? */
export const isLane = (by: number) => by < 1 << PARCEL;

/** How much of the ground has to be tilled before this field is. Fields of a parcel go under the plough together. */
export const threshold = ({ seed, node, parcel }: Plot) => 0.03 + 0.94 * even(0.55 * lot(seed, parcel, 1) + 0.45 * lot(seed, node, 1));
/** Makes such a sum even again, so that of ground tilled to a third, a third of the fields are worked. */
const even = (n: number) => (n < 0.45 ? (n * n) / 0.495 : n < 0.55 ? (n - 0.225) / 0.55 : 1 - ((1 - n) * (1 - n)) / 0.495);
/** The number that says what grows here, by the shares of its land. Neighbours often share it. */
export const sown = ({ seed, node, parcel }: Plot) => (lot(seed, node, 2) < 0.4 ? lot(seed, parcel, 3) : lot(seed, node, 3));
/** The number that says what stands on a line between fields. */
export const fenced = (seed: number, by: number) => (by ? lot(seed, by, 4) : 0.05);
/** How far off its own place a square mile looks up its land, in miles, so that two lands run into each other. */
export const stray = (seed: number): [number, number] => [(lot(seed, 1, 5) - 0.5) * 24, (lot(seed, 1, 6) - 0.5) * 24];

/** Is the field at a place worked, where so much of the ground round there is? */
export const isWorked = (x: number, y: number, tilled: number): boolean => tilled > 0.03 && (tilled > 0.97 || tilled > threshold(walkTo(x, y)));
/** The middle of the field, or of the parcel, at a place, in the bent pattern. As plotAt, but quick enough for every sample of a tile. */
export function middleAt(x: number, y: number, out: { u: number; v: number }, cuts = FIELD) {
  const bx = x + wave(y), by = y + wave(x), i = Math.floor(bx), j = Math.floor(by), u = bx - i, v = by - j, seed = seedOf(i, j);
  let x0 = 0, y0 = 0, w = 1, h = 1, node = 1;
  for (let k = 0; k < cuts; k++) {
    const at = 0.36 + 0.28 * lot(seed, node, 0);
    node *= 2;
    if (w >= h) { if (u < x0 + w * at) w *= at; else { x0 += w * at; w *= 1 - at; node++; } } else if (v < y0 + h * at) h *= at; else { y0 += h * at; h *= 1 - at; node++; }
  }
  out.u = i + x0 + w / 2; out.v = j + y0 + h / 2;
}
