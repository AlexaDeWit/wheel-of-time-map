// The palaces that nobody in the story stops at. A whole city of them stands between the few that it tells of, so each is
// one shape here: a hollow building with its windows, its broken walls and the heap that fell inside.
import { Raise, type Form, type Forms, type Placed } from '../format';
import { common } from '../common';
import { chance, type Model, type V } from '../model';
import { domed, fell, rubbleHill, snag, spill, tower, walk, WHOLE, type Top } from './build';
import { BAY, STOREY } from './shell';
import { BRICK, DEAD, DULL, MARBLE, PALE, PAVING } from './stuffs';

interface Husk { nx: number; nz: number; floors: number; /** How much of it stands, 0 to 1. Without it, all. */ left?: number; seed?: number; /** An arch in every bay of the ground floor. */ open?: boolean }
const T = 1.8, LOW = -12; // half the thickness of a wall, and how far it goes into the ground, for slopes

function husk(m: Model, rich: boolean, { nx, nz, floors, left, seed = 1, open }: Husk) {
  const w = nx * BAY, d = nz * BAY, full = floors * STOREY, fate = left === undefined ? WHOLE : fell(full, left, seed), ragged = rich && left !== undefined;
  for (const [dx, dz, turn, n] of [[0, d / 2 - T, 0, nx], [0, -d / 2 + T, Math.PI, nx], [-w / 2 + T, 0, Math.PI / 2, nz], [w / 2 - T, 0, -Math.PI / 2, nz]] as const) {
    const c = Math.cos(turn), s = Math.sin(turn), at = (x: number, y: number, z: number): V => [dx + x * c - z * s, y, dz + x * s + z * c];
    const top = (k: number) => { const x = (k / 2 - n / 2) * BAY; return Math.max(3, Math.min(full, fate(dx + x * c, dz + x * s) + (ragged ? 5 * (chance(k, seed + n) - 0.5) : 0))); };
    /** Both faces of a piece of wall: its foot and its top at either end. */
    const face = (x0: number, a0: number, b0: number, x1: number, a1: number, b1: number, tone: number) => {
      if (b0 <= a0 + 0.01 && b1 <= a1 + 0.01) return;
      m.at(tone).quad(at(x0, a0, T), at(x1, a1, T), at(x1, Math.max(a1, b1), T), at(x0, Math.max(a0, b0), T));
      m.at(tone * 0.8).quad(at(x1, a1, -T), at(x0, a0, -T), at(x0, Math.max(a0, b0), -T), at(x1, Math.max(a1, b1), -T));
    };
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * BAY, l = x - BAY / 2, r = x + BAY / 2, tl = top(2 * i), tm = top(2 * i + 1), tr = top(2 * i + 2);
      if (!rich) {
        face(l, LOW, tl, r, LOW, tr, 0.97); if (floors > 1) m.at(1.05).quad(at(l, tl, T), at(r, tr, T), at(r, tr, -T), at(l, tl, -T));
        for (let f = 0; f < floors; f++) { const y = f * STOREY, hi = y + (open && !f ? 20 : 18.5), lo = open && !f ? LOW : y + 5; if (Math.min(tl, tr) > hi) m.at(0.42).quad(at(x - 4.2, lo, T + 0.15), at(x + 4.2, lo, T + 0.15), at(x + 4.2, hi, T + 0.15), at(x - 4.2, hi, T + 0.15)); }
        continue;
      }
      const a = 4.5, on = (u: number) => (u < x ? tl + ((tm - tl) * (u - l)) / (BAY / 2) : tm + ((tr - tm) * (u - x)) / (BAY / 2));
      for (let f = 0; f < floors; f++) {
        const y = f * STOREY, up = y + STOREY, arch = open && !f, sill = arch ? LOW : y + 5, spring = y + 14.5, tip = y + 20, foot = f ? y : LOW, tone = (v: number) => 0.9 + 0.16 * chance(i * 7 + f * 3 + v, seed + n), cap = (u: number) => Math.min(up, on(u));
        if (Math.max(tl, tm, tr) <= y + 0.5) break;
        face(l, foot, cap(l), x - a, foot, cap(x - a), tone(0)); face(x + a, foot, cap(x + a), r, foot, cap(r), tone(1));
        if (!arch) { face(x - a, foot, Math.min(sill, cap(x - a)), x + a, foot, Math.min(sill, cap(x + a)), tone(2)); if (on(x) > sill) m.at(1.1).quad(at(x - a, sill, T), at(x + a, sill, T), at(x + a, sill, -T), at(x - a, sill, -T)); }
        // The sides of the opening, and the arch where the wall still goes over it.
        for (const u of [-1, 1]) { const q = Math.min(spring, cap(x + u * a)); if (q > sill) { const p = [at(x + u * a, sill, T), at(x + u * a, sill, -T), at(x + u * a, q, -T), at(x + u * a, q, T)] as const; m.at(0.62); if (u < 0) m.quad(p[0], p[1], p[2], p[3]); else m.quad(p[1], p[0], p[3], p[2]); } }
        if (on(x) > tip + 1) {
          for (const u of [-1, 1]) { // in two straight pieces a side, for a round head
            const q = [[a, spring], [a * 0.72, spring + 3.9], [0, tip]] as const;
            for (let k = 1; k < 3; k++) { const [p0, y0] = q[k - 1], [p1, y1] = q[k], [g0, h0, g1, h1] = u < 0 ? [x - p0, y0, x - p1, y1] : [x + p1, y1, x + p0, y0]; if (Math.min(on(g0) - h0, on(g1) - h1) > 0) { face(g0, h0, cap(g0), g1, h1, cap(g1), tone(3)); m.at(0.55).quad(at(g1, h1, T), at(g0, h0, T), at(g0, h0, -T), at(g1, h1, -T)); } }
          }
          m.at(1.14).quad(at(x - a - 1.6, sill < y ? y : sill - 1.2, T + 0.5), at(x - a, sill < y ? y : sill - 1.2, T + 0.5), at(x - a, spring, T + 0.5), at(x - a - 1.6, spring, T + 0.5)).quad(at(x + a, sill < y ? y : sill - 1.2, T + 0.5), at(x + a + 1.6, sill < y ? y : sill - 1.2, T + 0.5), at(x + a + 1.6, spring, T + 0.5), at(x + a, spring, T + 0.5));
        }
        if (Math.min(tl, tm, tr) > up - 0.5) { m.at(1.12).quad(at(l, up - 2.6, T + 1.1), at(r, up - 2.6, T + 1.1), at(r, up, T + 1.1), at(l, up, T + 1.1)); m.at(1.2).quad(at(l, up, T + 1.1), at(r, up, T + 1.1), at(r, up, T), at(l, up, T)); m.at(0.5).quad(at(l, up - 2.6, T), at(r, up - 2.6, T), at(r, up - 2.6, T + 1.1), at(l, up - 2.6, T + 1.1)); }
      }
      m.at(1.08).quad(at(l, tl, T), at(x, tm, T), at(x, tm, -T), at(l, tl, -T)).quad(at(x, tm, T), at(r, tr, T), at(r, tr, -T), at(x, tm, -T));
    }
  }
  // What came down inside, and the ground. A whole one has a floor above instead.
  if (left === undefined) { m.at(0.8).quad([-w / 2 + T, full, d / 2 - T], [w / 2 - T, full, d / 2 - T], [w / 2 - T, full, -d / 2 + T], [-w / 2 + T, full, -d / 2 + T]); return; }
  const gx = rich ? nx * 2 : 2, gz = rich ? nz * 2 : 2, iw = w - 4 * T, id = d - 4 * T, h = (i: number, j: number): V => [(i / gx - 0.5) * iw, 0.6 + (rich ? 7 * chance(i, j + seed) ** 2 : 1.6) * (i && j && i < gx && j < gz ? 1 : 0.7), (j / gz - 0.5) * id];
  for (let i = 0; i < gx; i++) for (let j = 0; j < gz; j++) m.at(rich ? 0.56 + 0.2 * chance(i + 9, j + seed) : 0.64).quad(h(i, j + 1), h(i + 1, j + 1), h(i + 1, j), h(i, j));
}
const form = (h: Husk): Form => ({ size: [h.nx * BAY, h.floors * STOREY, h.nz * BAY], stretch: 2, keep: 2, fine: (m) => husk(m, true, h), plain: (m) => husk(m, false, h) });
const HUSKS: Record<string, Husk> = {
  'husk-long': { nx: 6, nz: 4, floors: 2, left: 0.78, seed: 5 }, 'husk-palace': { nx: 7, nz: 4, floors: 3, left: 0.72, seed: 11 }, 'husk-small': { nx: 5, nz: 3, floors: 2, left: 0.84, seed: 3 },
  'husk-low': { nx: 5, nz: 5, floors: 1, left: 0.8, seed: 8 }, 'husk-tall': { nx: 4, nz: 3, floors: 4, left: 0.7, seed: 14 }, 'husk-core': { nx: 3, nz: 3, floors: 2, open: true },
};
/** Bare vines over a stretch of wall, in hanging layers with ragged edges. From afar it is one dark ragged sheet. */
function vines(m: Model, rich: boolean) {
  const n = rich ? 12 : 4, rows = rich ? 7 : 1, w = 40, up = (i: number) => 36 * [0.5, 0.84, 1, 0.62, 0.4][(i / n) * 4] || 36 * (i % 3 === 1 ? [0.66, 0.84, 0.94, 0.5] : [0.7, 0.98, 0.72, 0.56])[Math.floor((i / n) * 4)];
  for (let j = rows - 1; j >= 0; j--) for (let i = 0; i < n; i++) {
    const l = (i / n - 0.5) * w, r = ((i + 1) / n - 0.5) * w, a0 = (up(i) * j) / rows, a1 = (up(i + 1) * j) / rows, b0 = (up(i) * (j + 1)) / rows, b1 = (up(i + 1) * (j + 1)) / rows;
    if (rich && j > 1 && chance(i * 13 + j, 77) < 0.16) continue;
    const z = rich ? 0.7 + 0.9 * chance(i, j + 50) : 0.9, drop = rich ? 1.6 * chance(i, j + 60) : 0;
    m.at(rich ? 0.72 + 0.5 * chance(i * 3, j + 90) : 0.95).quad([l, Math.max(0, a0 - drop), z], [r, Math.max(0, a1 - drop * 0.4), z], [r, b1, rich ? 0.25 : z], [l, b0, rich ? 0.25 : z]);
  }
}
export const husks: Forms = { ...Object.fromEntries(Object.entries(HUSKS).map(([id, h]) => [id, form(h)])), vines: { size: [40, 36, 1.6], stretch: 2, keep: 2, fine: (m) => vines(m, true), plain: (m) => vines(m, false) } };

export type Nameless = 'long' | 'palace' | 'small' | 'low' | 'tall' | 'domed' | 'tower' | 'hill';
/** Feet of ground that each takes. */
export const GROUND: Record<Nameless, readonly [number, number]> = { long: [160, 112], palace: [184, 112], small: [136, 88], low: [136, 136], tall: [112, 88], domed: [320, 190], tower: [150, 96], hill: [170, 130] };
const TOPS: readonly (readonly [Top, '' | '-hacked' | '-half' | '-shard'])[] = [['round', '-hacked'], ['onion', '-hacked'], ['tall', '-hacked'], ['round', '-half'], ['onion', '-half'], ['melon', '-half'], ['round', '-shard'], ['round', '-hacked'], ['onion', '-half'], ['tall', '-hacked'], ['tall', ''], ['onion', ''], ['melon', '']];

/** One of them, as it lies there. `parts` are the kit's. What is small shows only near by. */
export function nameless(parts: Forms, what: Nameless, seed: number): Placed[] {
  const b = Raise.from('aridhol', parts, common, seed), mat = b.rng() < 0.84 ? MARBLE : BRICK, shade = b.between(0.72, 0.92) * (mat === BRICK ? 0.95 : 1);
  const shell = (at: Raise, name: string, k = 1) => { const [w, h, d] = at.sizeOf(name); at.put(name, mat, 0, 0, 0, { size: [w, h * k, d], turn: at.rng() < 0.5 ? 0 : Math.PI, shade }); for (const s of ['front', 'back', 'left', 'right'] as const) if (at.rng() < 0.4) { const side = at.walls(w, d)[s], run = s === 'front' || s === 'back' ? w : d; side.put('vines', side.rng() < 0.8 ? DEAD : 'leaf', side.between(-0.3, 0.3) * (run - 34), -1, 0.1, { size: [side.between(22, 38), Math.min(h * k * 0.62, side.between(18, 40)), undefined], shade: side.between(0.5, 0.78) }); } for (let i = 0; i < 4; i++) { const s = at.rng() * 4 | 0, side = at.walls(w, d)[(['front', 'back', 'left', 'right'] as const)[s]]; spill(side, side.between(-0.4, 0.4) * (s < 2 ? w : d), 2, side.between(0.7, 1.3)); } };
  /** A dome over a square core of arches. */
  const crown = (at: Raise, across: number, high: number) => { const [top, state] = at.pick(TOPS), k = across / 67; at.put('husk-core', MARBLE, 0, 0, 0, { size: [72 * k, high, 72 * k], shade: DULL }); domed(at, 0, high, 0, top, across, state, { turn: at.rng() * 6, ring: across < 110 || at.rng() < 0.5 }); };
  switch (what) {
    case 'palace': shell(b, 'husk-palace', b.between(0.85, 1.1)); if (b.rng() < 0.8) crown(b.from(b.pick([-42, 0, 42]), 0, 0), b.between(58, 70), b.between(64, 84)); if (b.rng() < 0.5) walk(b.from(0, 0, 54), 13, 0.45, { rows: 1 }); break;
    case 'domed': { const across = b.between(96, 168); crown(b, across, b.between(52, 74)); for (const s of [-1, 1]) if (b.rng() < 0.75) shell(b.from(s * (across * 0.54 + 46), 0, b.between(-12, 12), Math.PI / 2), 'husk-small', b.between(0.6, 1)); break; }
    case 'tower': { const whole = b.rng() < 0.16; tower(b, -46, 0, 1 + Math.floor(b.rng() * b.rng() * 5) + (whole ? 2 : 0), b.between(30, 46), whole, { left: b.between(0.5, 1) }); shell(b.from(28, 0, 0), 'husk-tall', b.between(0.4, 0.9)); break; }
    case 'hill': rubbleHill(b, b.between(110, 165), b.between(18, 44), b.between(90, 125), 2); break;
    case 'low': shell(b, 'husk-low'); if (b.rng() < 0.6) walk(b.from(0, 0, 44), 8, 0.5, { rows: 1 }); if (b.rng() < 0.6) walk(b.from(0, 0, -44), 8, 0.4, { rows: 1 }); snag(b, b.between(-20, 20), b.between(-20, 20)); break;
    default: shell(b, `husk-${what}`, what === 'tall' ? b.between(0.7, 1.15) : b.between(0.85, 1.1)); if (what === 'long' && b.rng() < 0.45) crown(b.from(b.pick([-34, 34]), 0, 0), b.between(50, 62), b.between(50, 62));
  }
  return b.parts.map((p) => ({ ...p, seen: Math.sqrt(Math.max(p.w, p.d) * Math.max(Math.min(p.w, p.d), p.h)) }));
}
/** What stands at a crossing: a dry fountain of bronze, a spire, or a statue on its pedestal, and most of them have come down (EotW 19, ACoS 41). */
export function crossing(parts: Forms, seed: number): Placed[] {
  const b = Raise.from('aridhol', parts, common, seed), v = b.rng();
  if (v < 0.3) b.put('basin', MARBLE, 0, 0, 0, { size: [34, 3.2, 34], shade: DULL }); else if (v < 0.5) b.put(v < 0.36 ? 'needle' : 'needle-stump', MARBLE, 0, 0, 0, { shade: PALE }); else b.put('pedestal', MARBLE, 0, 0, 0, { size: [12, 9, 12], shade: DULL });
  if (v > 0.5) { const s = b.pick(['statue-legs', 'statue-legs', 'statue-headless', 'statue-fallen', 'statue']), [w, h, d] = b.sizeOf(s); b.put(s, MARBLE, s === 'statue-fallen' ? 15 : 0, s === 'statue-fallen' ? 0 : 9, 0, { size: [w * 1.5, h * 1.5, d * 1.5], turn: b.rng() * 6, shade: DULL }); }
  return b.parts;
}
/** Old paving at a point of a street, with weeds in its cracks. */
export function paving(parts: Forms, seed: number): Placed[] {
  const b = Raise.from('aridhol', parts, common, seed);
  b.put('cracked', PAVING, 0, 0.9, 0, { seen: 5, shade: b.between(0.72, 0.84) }); if (b.rng() < 0.55) b.put('weeds', DEAD, b.between(-13, 13), 0.9, b.between(-13, 13), { shade: b.between(0.7, 1) });
  if (b.rng() < 0.12) snag(b, b.between(-13, 13), b.between(-13, 13));
  return b.parts;
}
/** A stretch of the city's wall along x, 40 ft long and as high as a gate's: whole, or broken down with what fell in front of it. */
export function rampart(parts: Forms, torn: boolean, seed: number): Placed[] {
  const b = Raise.from('aridhol', parts, common, seed);
  const [, h, d] = b.sizeOf(torn ? 'rampart-torn' : 'rampart');
  b.put(torn ? 'rampart-torn' : 'rampart', MARBLE, 0, torn ? -5 * b.rng() : 0, 0, { size: [40.5, h, d], turn: b.rng() < 0.5 ? 0 : Math.PI, seen: 0, shade: 0.7 });
  if (torn) for (const t of [0, Math.PI]) b.from(0, 0, 0, t).put('spill-stone', MARBLE, 0, 0, 5, { size: [34, 11, 24], seen: 20, shade: 0.7 });
  for (const t of [0, Math.PI]) { const s = b.from(0, 0, 0, t); if (b.rng() < 0.85) s.put('vines', DEAD, 0, -1, 5.5, { size: [b.between(34, 42), Math.min(h, b.between(20, torn ? 26 : 48)), undefined], seen: 30, shade: b.between(0.5, 0.75) }); for (let i = 0; i < 3; i++) if (b.rng() < 0.7) s.put('creeper', b.rng() < 0.6 ? DEAD : 'leaf', -14 + i * 14, 0, 6, { size: [13, b.between(9, 20), undefined], shade: b.between(0.6, 0.9) }); }
  return b.parts;
}
/** One of the towers along the wall, broken off on top. */
export function wallTower(parts: Forms, seed: number): Placed[] {
  const b = Raise.from('aridhol', parts, common, seed);
  b.put('tower-shaft', MARBLE, 0, -6, 0, { size: [40, 56, 40], seen: 0, shade: 0.72 }).put('tower-snapped', MARBLE, 0, 50, 0, { size: [37, b.between(16, 44), 37], turn: b.rng() * 6, seen: 0, shade: 0.72 });
  return b.parts;
}
