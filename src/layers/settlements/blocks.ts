// What stands for many houses from so far off that nobody can make out its shape. A house keeps its own walls and roof, in its
// own place, for as long as it can be seen at all. Only where a piece of town comes to about a pixel do its houses give way to
// one plain block that covers as much ground as they do. A block never stands nearer than that, not even while the houses are
// still on their way, as it would look like no house in town. Pure, like plan.ts.
import { Use } from './basics';
import type { Home, Part } from './plan';

/** Pieces along a district's side. */
const PIECES = 2;
type Blocked = (x: number, z: number) => boolean;

/** One block for some houses: their ground, their mean height, and the roof that most of it has. */
function block(homes: Home[]): Part {
  const big = homes.reduce((a, b) => (b.w * b.deep > a.w * a.deep ? b : a)), c = Math.cos(big.turn), s = Math.sin(big.turn);
  let area = 0, high = 0, rise = 0, x = 0, z = 0, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, tone = 0;
  for (const h of homes) {
    const a = h.w * h.deep, back = (h.d - h.deep) / 2, hc = Math.cos(h.turn), hs = Math.sin(h.turn), hx = h.x - back * hs, hz = h.z + back * hc; // the house stands at the front of its plot
    area += a; high += h.h * a; rise += h.rise * a; tone += h.tone * a; x += hx * a; z += hz * a;
    const du = (Math.abs(hc * c + hs * s) * h.w + Math.abs(hs * c - hc * s) * h.deep) / 2, dv = (Math.abs(hs * c - hc * s) * h.w + Math.abs(hc * c + hs * s) * h.deep) / 2, u = hx * c + hz * s, v = hz * c - hx * s;
    u0 = Math.min(u0, u - du); u1 = Math.max(u1, u + du); v0 = Math.min(v0, v - dv); v1 = Math.max(v1, v + dv);
  }
  x /= area; z /= area; high /= area; rise /= area; tone /= area;
  // As long and as deep as what it stands for, drawn in evenly until it covers the same ground.
  const long = u1 - u0, deep = v1 - v0, less = Math.min(1, Math.sqrt(area / (long * deep)));
  // Kept inside the ground its houses take, so that it can't reach over water beside them.
  const w = long * less, d = deep * less, hold = (at: number, lo: number, hi: number, half: number) => Math.min(hi - half, Math.max(lo + half, at));
  const u = hold(x * c + z * s, u0, u1, w / 2), v = hold(z * c - x * s, v0, v1, d / 2);
  x = u * c - v * s; z = u * s + v * c;
  const turn = d > w ? big.turn + Math.PI / 2 : big.turn, wide = Math.max(w, d), narrow = Math.min(w, d); // the ridge runs along it
  return { shape: 'block', mat: big.roof, use: Use.Ward, x, z, turn, w: wide, h: high + rise * 0.5, d: narrow, up: 0, shade: tone, order: 0, seed: big.seed, late: 0.5 }; // in front of a house of its very size
}

/** The houses that plan.ts did not build as homes, such as cottages drawn by hand, mounds and ruins. Each is what
 *  stands on the ground, under the roof right above it. */
export function loose(parts: Part[]): Home[] {
  const own = parts.filter((p) => p.use === Use.House && !p.home && p.h > 4), roofs = new Map<string, Part>(), key = (p: Part) => `${p.x}/${p.z}`;
  for (const p of own) if (p.up > 4) roofs.set(key(p), p);
  return own.filter((p) => p.up <= 4).map((p): Home => {
    const roof = roofs.get(key(p));
    return { x: p.x, z: p.z, turn: p.turn, w: p.w, d: p.d, h: p.up + p.h, storeys: 1, kind: roof ? 'gable' : 'flat', body: p.mat, roof: (roof ?? p).mat, pitch: 1, shade: p.shade, count: 1, deep: p.d, rise: roof?.h ?? 0, seed: p.seed ?? (Math.abs(p.x * 0.37 + p.z * 0.61) % 1), yard: 1, tone: (roof ?? p).shade };
  });
}

/** Does a block reach over water, though its houses don't? */
function wades(p: Part, homes: Home[], blocked: Blocked): boolean {
  const nu = Math.ceil(p.w / 50), nv = Math.ceil(p.d / 50), c = Math.cos(p.turn), s = Math.sin(p.turn);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = (i / nu - 0.5) * p.w, v = (j / nv - 0.5) * p.d;
    if (blocked(p.x + u * c - v * s, p.z + u * s + v * c)) return !homes.some((h) => blocked(h.x, h.z));
  }
  return false;
}
/** One block for these houses, or one for each half of them while it would lie across a river. */
function dry(homes: Home[], blocked: Blocked): Part[] {
  const whole = block(homes);
  if (homes.length < 2 || !wades(whole, homes, blocked)) return [whole];
  const wide = (of: (h: Home) => number) => Math.max(...homes.map(of)) - Math.min(...homes.map(of)), of = wide((h) => h.x) > wide((h) => h.z) ? (h: Home) => h.x : (h: Home) => h.z;
  const list = [...homes].sort((a, b) => of(a) - of(b)), half = list.length >> 1;
  return [...dry(list.slice(0, half), blocked), ...dry(list.slice(half), blocked)];
}

/** The blocks that stand for a district's houses from far off. */
export function* blocks(homes: Home[], x0: number, z0: number, size: number, blocked: Blocked): Generator<void, Part[]> {
  const out: Part[] = [], by = new Map<number, Home[]>(), step = size / PIECES;
  for (const h of homes) {
    const key = Math.floor((h.x - x0) / step) * 64 + Math.floor((h.z - z0) / step), list = by.get(key);
    if (list) list.push(h); else by.set(key, [h]);
  }
  for (const list of by.values()) { yield; out.push(...dry(list, blocked)); }
  return out;
}
