// How Aridhol's buildings go together, and how they came apart. One plan serves for both: `Fate` says how high the walls
// still stand at any point, and every bay, floor and dome asks it. With `WHOLE` the same palace is as it was built.
import type { Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { BAY, STOREY, THICK } from './shell';
import { ARENA } from './stone-parts';
import { BRICK, BARE, DEAD, DULL, EARTH, FLOOR, MARBLE, PALE, PATINA, PAVING, SNAG, VINE, src } from './stuffs';

/** How high the walls stand at a point, in feet. */
export type Fate = (x: number, z: number) => number;
export const WHOLE: Fate = () => 1e4;
/** A building of height `high` that has come down: `left` is how much of it stands, 0 to 1. Smooth, so that a breach runs on round a corner. */
export const fell = (high: number, left: number, seed: number): Fate => (x, z) => {
  const s = seed * 1.7, v = 0.5 + 0.34 * Math.sin(x * 0.031 + s) * Math.cos(z * 0.037 + s * 1.3) + 0.26 * Math.sin(x * 0.067 + z * 0.052 + s * 2.1);
  return high * Math.max(0, Math.min(1.25, left + (v - 0.5) * 1.5));
};
export interface Look { mat?: Mat; shade?: number }

/** One straight wall of a building along x, `n` bays long and `floors` high, with its outside towards +z and its middle at z = 0. */
export function range(b: Raise, n: number, floors: number, fate: Fate, { mat = MARBLE, shade = DULL, doors = [], wide = BAY, spills = true }: Look & { doors?: readonly number[]; wide?: number; spills?: boolean } = {}) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * wide, l = fate(x - wide / 2, 0), r = fate(x + wide / 2, 0), door = doors.includes(i);
    for (let f = 0; f < floors; f++) {
      const a = (l - f * STOREY) / STOREY, c = (r - f * STOREY) / STOREY, y = f * STOREY, put = (part: string, size?: [number, number | undefined, undefined]) => b.put(part, mat, x, y, 0, { size: size ?? [wide, undefined, undefined], seen: 0, shade });
      if (Math.min(a, c) > 0.97) { put(f === 0 && door ? 'wall-door' : 'wall'); continue; }
      const most = Math.max(a, c), way = a - c;
      if (most < 0.1) { if (f === 0 && spills && i % 2) spill(b, x, 2, 0.8); break; }
      if (way > 0.35) put('wall-falls'); else if (way < -0.35) put('wall-rises'); else if (a + c > 0.9) put('wall-torn'); else put('wall-stub', [wide, 7 + 5 * b.rng(), undefined]);
      if (spills && f === 0 && b.rng() < 0.5) spill(b, x, 2, b.between(0.6, 1)); else if (spills && f > 0 && b.rng() < 0.35) spill(b, x, 2, b.between(0.7, 1.1));
      break;
    }
  }
}
/** What came down in front of a wall at z. */
export function spill(b: Raise, x: number, z: number, k: number) { const part = b.rng() < 0.5 ? 'spill-stone' : 'spill-brick', brick = b.rng() > 0.6; b.put(part, brick ? BRICK : MARBLE, x, 0, z, { size: [32 * k, 8.5 * k * b.between(0.7, 1), 21 * k], seen: 0, shade: b.between(0.62, 0.8) * (brick ? 0.85 : 1) }); }

/** A hollow building of nx by nz bays. Walls all round, posts on the corners, and as much of its floors and roof as its walls would carry. */
export function hall(b: Raise, nx: number, nz: number, floors: number, fate: Fate, { mat = MARBLE, shade = DULL, doors = [Math.floor(nx / 2)], roof = true, open = [] as readonly (readonly [number, number])[], inner = true, spills = true, within = true }: Look & { doors?: readonly number[]; roof?: boolean; /** Cells with no floors over them, for a dome. */ open?: readonly (readonly [number, number])[]; inner?: boolean; spills?: boolean; within?: boolean } = {}) {
  const w = nx * BAY, d = nz * BAY, whole = fate === WHOLE, h = THICK / 2, at = (dx: number, dz: number, turn: number): [Raise, Fate] => { const c = Math.cos(turn), s = Math.sin(turn); return [b.from(dx, 0, dz, turn), (x, z) => fate(dx + x * c - z * s, dz + x * s + z * c)]; };
  for (const [dx, dz, turn, n, ds] of [[0, d / 2 - h, 0, nx, doors], [0, -d / 2 + h, Math.PI, nx, []], [-w / 2 + h, 0, Math.PI / 2, nz, []], [w / 2 - h, 0, -Math.PI / 2, nz, []]] as const) { const [side, f] = at(dx, dz, turn), side2 = n === nz && turn % Math.PI !== 0; range(side, n, floors, f, { mat, shade, doors: ds, wide: side2 ? (d - 2 * THICK) / n : BAY, spills: spills && !whole }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (w / 2 - h), z = sz * (d / 2 - h), y = fate(x, z); for (let f = 0; f < floors; f++) { const left = y - f * STOREY; if (left > STOREY * 0.97) b.put('post', mat, x, f * STOREY, z, { seen: 0, shade }); else { if (left > 5) b.put('post-torn', mat, x, f * STOREY, z, { size: [undefined, Math.max(9, Math.min(21, left)), undefined], seen: 0, shade }); break; } } }
  b.put('strip', FLOOR, 0, 0.12, 0, { size: [w - 4, 0.1, d - 4], seen: 0, shade: 0.72 });
  const closed = (i: number, j: number) => !open.some(([a, c]) => a === i && c === j);
  for (let f = 1; f <= floors; f++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (!closed(i, j) || (f === floors && !roof)) continue;
    const x = (i - (nx - 1) / 2) * BAY, z = (j - (nz - 1) / 2) * BAY, y = f * STOREY, need = y + (f === floors ? 2 : 4), e = BAY / 2, c = [fate(x - e, z - e), fate(x + e, z - e), fate(x + e, z + e), fate(x - e, z + e)].map((v) => v > need), all = c.filter(Boolean).length;
    if (whole) { b.put('box', mat, x, y - 2, z, { size: [BAY, 2, BAY], seen: 0, shade: shade * 0.95 }); continue; }
    if (i && j && i < nx - 1 && j < nz - 1) continue; // only the cells along a wall still hang from it
    if (all === 4) { if (b.rng() < (f === floors ? 0.5 : 0.75)) b.put('box', mat, x, y - 2, z, { size: [BAY, 2, BAY], seen: 0, shade: shade * 0.85 }); continue; }
    const side = !i && c[0] && c[3] ? 0 : i === nx - 1 && c[1] && c[2] ? Math.PI : !j && c[0] && c[1] ? Math.PI / 2 : j === nz - 1 && c[2] && c[3] ? -Math.PI / 2 : null; // it hangs from an outer wall, or not at all
    if (side !== null) b.put('slab-torn', mat, x, y - 2, z, { turn: side, seen: 0, shade: shade * 0.85 });
  }
  if (whole || !within) return;
  if (inner) for (let i = 2; i < nx; i += 2) { const x = (i - nx / 2) * BAY; if (open.some(([a]) => a === i || a === i - 1)) continue; const [side, f] = at(x, 0, Math.PI / 2); range(side, nz, Math.max(1, floors - 1), (p, q) => f(p, q) * 0.72, { mat, shade: shade * 0.9, doors: [Math.floor(nz / 2)], wide: (d - 2 * THICK) / nz, spills: false }); }
  for (let i = 0; i < nx * nz * 0.45; i++) { const x = b.between(-0.38, 0.38) * w, z = b.between(-0.36, 0.36) * d, k = b.between(0.7, 1.5); b.put('rubble', b.rng() < 0.6 ? MARBLE : BRICK, x, 0, z, { size: [14 * k, 4.4 * k, 12 * k], turn: b.rng() * 6, seen: 0, shade: b.between(0.58, 0.78) }); if (b.rng() < 0.4) b.put('weeds', DEAD, x + 8, 0, z + 6, { shade: b.between(0.7, 1) }); }
}
export type Top = 'round' | 'onion' | 'tall' | 'melon';
/** A dome on its ring of windows, `across` wide, over walls that end at y. `state` is the part that is left of it. */
export function domed(b: Raise, x: number, y: number, z: number, top: Top, across: number, state: '' | '-hacked' | '-half' | '-shard' = '', { shade = PALE, turn = 0, ring = true, mat = MARBLE }: Look & { turn?: number; ring?: boolean } = {}) {
  const k = across / 67, name = `dome-${top}${state}`, [w, h, d] = b.sizeOf(name);
  b.put('dome-collar', mat, x, y - 2 * k, z, { size: [72 * k, 2 * k, 72 * k], seen: 0, shade: DULL });
  if (ring) b.put('dome-ring', mat, x, y, z, { size: [67 * k, 14 * k, 67 * k], seen: 0, shade: DULL }); const foot = y + (ring ? 13.4 * k : 0);
  b.put(name, mat, x, foot, z, { size: [w * k, h * k, d * k], turn, seen: 0, shade });
  if (!state) b.put('spire', 'metal', x, foot + h * k - 1.2, z, { size: [2.6 * k ** 0.5, 15 * k ** 0.5, 2.6 * k ** 0.5], seen: 3, shade: 0.9 });
}
/** A walk lined with columns, n of them on each side, along x. `left` is the share that still stands. */
export function walk(b: Raise, n: number, left = 1, { rows = 2, gap = 12, across = 22, high = 30, roof = left === 1 } = {}) {
  for (let r = 0; r < rows; r++) {
    const z = (r - (rows - 1) / 2) * across, up: boolean[] = [];
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap, v = b.rng(); up.push(v < left); if (v < left) b.put('column', MARBLE, x, 0, z, { size: [high * 0.2, high, high * 0.2], seen: 0, shade: PALE }); else if (v < left + (1 - left) * 0.72) b.put('column-broken', MARBLE, x, 0, z, { size: [high * 0.2, high * b.between(0.24, 0.7), high * 0.2], turn: b.rng() * 6, seen: 0, shade: DULL }); if (v >= left && b.rng() < 0.34) b.put('column-fallen', MARBLE, x, 0, z + b.pick([-1, 1]) * 9, { size: [high, high * 0.14, high * 0.23], turn: b.between(0.6, 2.4), seen: 0, shade: DULL }); }
    for (let i = 1; i < n; i++) if (up[i] && up[i - 1]) b.put('entablature', MARBLE, (i - n / 2) * gap, high, z, { size: [gap, 5.4 * (high / 30), 6.2 * (high / 30)], seen: 0, shade: PALE });
  }
  if (roof) b.put('box', MARBLE, 0, high * 1.17, 0, { size: [n * gap, 1.6, across * (rows - 1) + 9], seen: 0, shade: DULL });
}
/** A round tower on its own foot, `tiers` storeys of fifty feet, `across` at the ground. Broken off on top, or with its walk and lantern. */
export function tower(b: Raise, x: number, z: number, tiers: number, across: number, whole: boolean, { lantern = true, left = 1 } = {}) {
  let y = 0, w = across; const turn = b.rng() * 6;
  for (let i = 0; i < tiers; i++) { b.put('tower-shaft', MARBLE, x, y, z, { size: [w * 1.06, 50, w * 1.06], seen: 0, shade: PALE }); y += 50; w *= 0.94; }
  if (!whole) { b.put('tower-snapped', MARBLE, x, y, z, { size: [w, 46 * left, w], turn, seen: 0, shade: PALE }); return y; }
  const k = w / 30; b.put('tower-walk', MARBLE, x, y - 1, z, { size: [37 * k, 11 * k, 37 * k], seen: 0, shade: PALE });
  if (lantern) { b.put('tower-lantern', MARBLE, x, y + 7 * k - 1, z, { size: [20 * k, 25.5 * k, 20 * k], seen: 0, shade: PALE }); b.put('spire', 'metal', x, y + 32 * k - 2, z, { size: [1.6, 11, 1.6], seen: 3 }); }
  return y + 7 * k;
}

/** A hill that was a palace once, with a few trees on it. */
export function rubbleHill(b: Raise, w: number, h: number, d: number, trees = 3) {
  const size: [number, number, number] = [w, h, d]; b.put('terrace-rubble', EARTH, 0, 0, 0, { size, seen: 0, shade: 0.95 }).put('hill-bricks', BRICK, 0, 0, 0, { size, seen: 3, shade: BARE }).put('hill-stones', MARBLE, 0, 0, 0, { size, seen: 4, shade: PALE }).put('hill-stones', MARBLE, 0, -h * 0.03, 0, { size: [w * 0.92, h, d * 0.92], turn: Math.PI, seen: 4, shade: DULL });
  for (let i = 0; i < trees; i++) { const a = b.rng() * 6.28, q = b.between(0.3, 0.62); snag(b, (w / 2) * q * Math.cos(a), (d / 2) * q * Math.sin(a), h * 0.86 * (1 - q ** 1.7) * 0.94 - 1); }
  for (let i = 0; i < trees * 3; i++) { const a = b.rng() * 6.28, q = b.between(0.2, 0.8); b.put('weeds', DEAD, (w / 2) * q * Math.cos(a), h * 0.86 * (1 - q ** 1.7) * 0.92 - 0.4, (d / 2) * q * Math.sin(a), { shade: b.between(0.7, 1) }); }
}
export const snag = (b: Raise, x: number, z: number, y = 0, k = b.between(0.8, 1.4)) => b.put('wild-snag', SNAG, x, y, z, { size: [17 * k, 19 * k, 17 * k], turn: b.rng() * 6, seen: 0, shade: b.between(0.9, 1.25) });
/** Streets: bare earth with the old paving on it, cracked, and weeds in the cracks. */
export function street(b: Raise, w: number, d: number, { weeds = 0.5, clear = () => true as boolean }: { weeds?: number; clear?: (x: number, z: number) => boolean } = {}) {
  b.put('strip', PAVING, 0, 0, 0, { size: [w, 0.1, d], seen: 0, shade: 0.66 });
  const nx = Math.floor(w / 30), nz = Math.floor(d / 30);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (i - (nx - 1) / 2) * 30, z = (j - (nz - 1) / 2) * 30; if (!clear(x, z)) continue; b.put('cracked', PAVING, x, 0, z, { turn: (Math.floor(b.rng() * 4) * Math.PI) / 2, seen: 5, shade: b.between(0.72, 0.84) }); if (b.rng() < weeds) b.put('weeds', DEAD, x + b.between(-13, 13), 0, z + b.between(-13, 13), { shade: b.between(0.7, 1.05) }); }
}
/** Vines over a wall at z = 0, n of them along w feet. */
export function vines(wall: Raise, w: number, n: number, high: number, z = 0) { for (let i = 0; i < n; i++) { const k = wall.between(1, 1.55), h = Math.min(16, high * wall.between(0.5, 1)); wall.put('creeper', wall.rng() < 0.6 ? DEAD : VINE, ((i + 0.5) / n - 0.5) * w + wall.between(-3, 3), 0, z, { size: [8 * k, h, undefined], seen: 0, shade: wall.between(0.62, 0.95) }); } }
/** A statue on its pedestal, or what the years have left of it. */
export function statue(b: Raise, x: number, z: number, state: 'statue' | 'statue-headless' | 'statue-legs' | 'statue-fallen', { k = 1.5, turn = 0, mat = MARBLE as Mat } = {}) {
  const at = b.from(x, 0, z, turn), [w, h, d] = b.sizeOf(state); at.put('pedestal', MARBLE, 0, 0, 0, { seen: 0, shade: DULL });
  if (state === 'statue-fallen') at.put(state, mat, 3, 0, 12, { size: [w * k, h * k, d * k], turn: 0.3, seen: 0, shade: PALE }); else at.put(state, mat, 0, 7, 0, { size: [w * k, h * k, d * k], seen: 0, shade: PALE });
}
/** A dry fountain of bronze at a crossing. */
export function fountain(b: Raise, x: number, z: number, across = 40, bronze: Mat = PATINA) { const k = across / 84; b.put('basin', MARBLE, x, 0, z, { size: [across, 8 * k, across], seen: 0, shade: DULL }).put('bronze-bowls', bronze, x, 7.6 * k, z, { size: [13 * k * 2, 18 * k * 1.7, 13 * k * 2], seen: 0, shade: 1.05 }); }

// ---------- What the books say, for more than one of them ----------
const E19 = src(['EotW', 19]);
export const SAYS = {
  domes: { what: 'Pale marble palaces under huge domes. Every building seems to have at least one, and some have four or five, each of another shape.', basis: 'book', src: E19 },
  shells: { what: 'For every dome that still stands whole, ten are broken eggshells, with the top hacked off or one side gone.', basis: 'book', src: src(['ACoS', 41]) },
  onion: { what: 'Some of the white domes are shaped like onions, big enough to shelter a village.', basis: 'book', src: src(['WH', 35]) },
  brick: { what: 'Fallen walls lie in fans of brick and stone across the broken paving.', basis: 'book', src: src(['EotW', 19], ['LoC', 21]) },
  weeds: { what: 'Old, dead weeds stand in the cracks of walls and paving. Nothing else lives here, not a bird and not a rat.', basis: 'book', src: src(['EotW', 19], ['LoC', 21]) },
  hollow: { what: 'The windows are empty, like the sockets of eyes.', basis: 'book', src: src(['EotW', 20], ['LoC', 21]) },
  gone: { what: 'All of it is gone later. When the taint was cleansed, a round hole about three miles across was left in place of the city.', basis: 'book', src: src(['WH', 35], ['CoT', 19]) },
  plan: { what: 'The plan, the arches and mouldings, and which walls still stand.', basis: 'guess', why: 'The books give domes, columns, towers and materials, and no plan of any one building.' },
} satisfies Record<string, Say>;
export { ARENA, STOREY, BAY };
