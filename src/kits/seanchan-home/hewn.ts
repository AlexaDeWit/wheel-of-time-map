// Masonry for the Towers of Midnight: blocks of black marble as tall as a man and taller, left as they were split. Walls lean
// inward, tops end in raw upright slabs, and nothing is carved. All sizes are feet.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const both = (size: V, stretch: Form['stretch'], f: (m: Model, size: V, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => f(m, size, true), plain: (m) => f(m, size, false) });
/** A point on a wall: u from -1 to 1 along it, y up, o out of it. */
type Wall = (u: number, y: number, o: number) => V;
/** Split blocks on a wall, no two standing out alike. */
function blocks(m: Model, at: Wall, H: number, rows: number, cols: number, out: number, { share = 0.8, seed = 0, keep = () => true }: { share?: number; seed?: number; keep?: (u0: number, u1: number, y0: number, y1: number) => boolean } = {}) {
  const one = H / rows;
  for (let j = 0; j < rows; j++) {
    const ends = [-1]; for (let i = 1; i < cols; i++) ends.push(-1 + (2 * (i + (j % 2 ? 0.28 : -0.18) + 0.3 * (chance(i + seed, j + 3) - 0.5))) / cols); ends.push(1);
    for (let i = 0; i < cols; i++) {
      const u0 = ends[i], u1 = ends[i + 1], y0 = j * one, y1 = y0 + one; if (chance(i + seed * 7, j + 11) > share || !keep(u0, u1, y0, y1)) continue;
      const c = (a: number, b: number) => chance(i * 5 + a + seed * 3, j * 9 + b), du = (u1 - u0) * 0.16, dy = one * 0.16, o = () => out * (0.35 + 0.65 * c(Math.round(m.pos.length % 97), 4));
      const A = at(u0 + du * 0.15, y0 + dy * 0.2, -0.3), B = at(u1 - du * 0.15, y0 + dy * 0.2, -0.3), C = at(u1 - du * 0.15, y1 - dy * 0.2, -0.3), D = at(u0 + du * 0.15, y1 - dy * 0.2, -0.3);
      const a = at(u0 + du * (0.6 + c(1, 1)), y0 + dy * (0.6 + c(2, 1)), o()), b = at(u1 - du * (0.6 + c(3, 1)), y0 + dy * (0.6 + c(4, 1)), o()), e = at(u1 - du * (0.6 + c(5, 1)), y1 - dy * (0.6 + c(6, 1)), o()), d = at(u0 + du * (0.6 + c(7, 1)), y1 - dy * (0.6 + c(8, 1)), o());
      const t = 0.85 + 0.5 * c(9, 2); m.at(t).quad(a, b, e, d).at(t * 1.35).quad(d, e, C, D).at(t * 0.62).quad(A, B, b, a).at(t * 0.9).quad(B, C, e, b).at(t * 1.05).quad(D, A, a, d);
    }
  }
}
const TAPER = 0.84;
/** A tower's storey, or a low house: four walls that lean in, and a lid. `slits` are heights to shoot from, as a share of H. */
function tier(m: Model, [W, H, D]: V, rich: boolean, { rows = 11, cols = 7, side = 7, out = 1.7, taper = TAPER, slits = [0.38, 0.74] as readonly number[] } = {}) {
  const turn = ([x, y, z]: V, k: number): V => (k === 0 ? [x, y, z] : k === 1 ? [z, y, -x] : k === 2 ? [-x, y, -z] : [-z, y, x]);
  for (let k = 0; k < 4; k++) {
    const wide = (k % 2 ? D : W) / 2, deep = (k % 2 ? W : D) / 2, lean = (1 - taper) * Math.min(W, D) / 2, at: Wall = (u, y, o) => turn([u * (wide - (lean * y) / H), y, deep - (lean * y) / H + o], k);
    m.at(rich ? 0.72 : 1.02).quad(at(-1, -8, 0), at(1, -8, 0), at(1, H, 0), at(-1, H, 0));
    if (rich) blocks(m, at, H, rows, k % 2 ? side : cols, out, { seed: k * 13 });
    for (const y of slits) for (const u of [-0.42, 0.36]) { const w = 0.9 / wide, h = H * 0.045, o = rich ? out + 0.15 : 0.3; m.at(0.12).quad(at(u - w, y * H - h, o), at(u + w, y * H - h, o), at(u + w, y * H + h, o), at(u - w, y * H + h, o)); if (rich) m.at(1.5).quad(at(u - 3 * w, y * H + h, o * 0.5), at(u + 3 * w, y * H + h, o * 0.5), at(u + 2.4 * w, y * H + h * 1.7, o + 0.9), at(u - 2.4 * w, y * H + h * 1.7, o + 0.9)).at(0.5).quad(at(u - 2.4 * w, y * H + h, 0.2), at(u + 2.4 * w, y * H + h, 0.2), at(u + 2.4 * w, y * H + h * 1.1, o + 0.9), at(u - 2.4 * w, y * H + h * 1.1, o + 0.9)); }
  }
  const lean = (1 - taper) * Math.min(W, D) / 2, x = W / 2 - lean, z = D / 2 - lean; m.at(1.15).quad([-x, H, z], [x, H, z], [x, H, -z], [-x, H, -z]);
}
/** One upright slab, split at the top, its foot at (x, y, z) and its face turned by `a`. */
function slab(m: Model, x: number, y: number, z: number, a: number, w: number, t: number, h0: number, h1: number, lean: number, tone: number) {
  const c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number, o: number): V => [x + u * c + o * s, y + v, z - u * s + o * c], top = (u: number) => (u < 0 ? h0 : h1), L = -w / 2, R = w / 2, o = (v: number) => (lean * v) / 20;
  const P = (u: number, hi: boolean, f: number): V => { const v = hi ? top(u) - (f < 0 ? 1.5 : 0) : 0; return p(hi ? u * 0.9 : u, v, (f * t) / 2 * (hi ? 0.8 : 1) + o(v)); };
  m.at(tone).quad(P(L, false, 1), P(R, false, 1), P(R, true, 1), P(L, true, 1)).at(tone * 0.8).quad(P(R, false, -1), P(L, false, -1), P(L, true, -1), P(R, true, -1)).at(tone * 0.9).quad(P(R, false, 1), P(R, false, -1), P(R, true, -1), P(R, true, 1)).quad(P(L, false, -1), P(L, false, 1), P(L, true, 1), P(L, true, -1)).at(tone * 1.45).quad(P(L, true, 1), P(R, true, 1), P(R, true, -1), P(L, true, -1));
}
/** The top of a tower: a floor, and round it a crown of raw slabs that lean out a little. */
function crown(m: Model, [W, H]: V, rich: boolean) {
  const r = W / 2 - 4.5, n = rich ? 5 : 2, each = (2 * r) / n;
  m.at(1).box(-W / 2 + 1, -1, -W / 2 + 1, W / 2 - 1, 5, W / 2 - 1);
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
    const a = (k * Math.PI) / 2, u = -r + (i + 0.5) * each, h = (j: number) => (H - 5) * (rich ? 0.34 + 0.66 * chance(i + k * 17, 5) + (j ? 0.06 : -0.06) : 0.68), x = u * Math.cos(a) + r * Math.sin(a), z = -u * Math.sin(a) + r * Math.cos(a);
    if (rich) slab(m, x, 5, z, a, each * (0.7 + 0.34 * chance(i, k)), 5, h(0), h(1), 2.2, 0.85 + 0.4 * chance(i + k * 5, 8));
    else { const c = Math.cos(a), s = Math.sin(a), p = (v: number, y: number, o: number): V => [x + v * c + o * s, y, z - v * s + o * c], w = each * 0.46, t = 5 + h(0); m.at(1.02).quad(p(-w, 5, 2), p(w, 5, 2), p(w, t, 3.4), p(-w, t, 3.4)).at(0.85).quad(p(w, 5, -2), p(-w, 5, -2), p(-w, t, -0.5), p(w, t, -0.5)).at(1.4).quad(p(-w, t, 3.4), p(w, t, 3.4), p(w, t, -0.5), p(-w, t, -0.5)); }
  }
}
/** A bay of the wall round a yard, rough on both faces, slabs standing along its top. */
function wall(m: Model, [W, H, D]: V, rich: boolean, broken = false) {
  const top = H - 9, foot = D / 2, head = D / 2 - 2.6, z = (y: number) => foot - ((foot - head) * Math.max(0, y)) / top;
  const high = (u: number) => (broken ? top * (0.52 + 0.3 * Math.sin(u * 2.4 + 0.8) + 0.16 * Math.sin(u * 7)) : top), n = broken ? (rich ? 8 : 5) : 1;
  for (const f of [1, -1]) {
    const at: Wall = (u, y, o) => [(f * u * W) / 2, y, f * (z(y) + o)];
    for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n; m.at(rich ? 0.74 : 1.02).quad(at(a, -8, 0), at(b, -8, 0), at(b, high(f * b), 0), at(a, high(f * a), 0)); if (f > 0) m.at(1.15).quad(at(a, high(a), 0), at(b, high(b), 0), [(b * W) / 2, high(b), -z(high(b))], [(a * W) / 2, high(a), -z(high(a))]); }
    if (rich) blocks(m, at, top, 7, 4, 1.4, { seed: f > 0 ? 3 : 29, keep: (u0, u1, _y0, y1) => y1 < Math.min(high(f * u0), high((f * (u0 + u1)) / 2), high(f * u1)) + 0.1 });
  }
  for (const s of [1, -1]) for (const f of [1, -1]) { const x = (s * W) / 2, y = high(s), a: V = [x, -8, f * z(-8)], b: V = [x, -8, 0], c: V = [x, y, 0], d: V = [x, y, f * z(y)]; m.at(0.8); if (s * f > 0) m.quad(a, b, c, d); else m.quad(b, a, d, c); }
  if (broken) return;
  const k = rich ? 4 : 2; for (let i = 0; i < k; i++) { const x = (-0.5 + (i + 0.5) / k) * W; slab(m, x, top, head - 2.4, 0, (W / k) * 0.82, 3.6, 6 + (rich ? 3 * chance(i, 40) : 1.5), 6 + (rich ? 3 * chance(i, 41) : 1.5), 0, 1); }
}
const OPEN = 8, LINTEL = 24;
/** The way in: an opening one can go through, narrower at the top, under a single stone. */
function gate(m: Model, [W, H, D]: V, rich: boolean) {
  const z = D / 2, x = (y: number) => OPEN - (2 * Math.max(0, y)) / LINTEL, big = 21, lid = LINTEL + 8;
  for (const f of [1, -1]) {
    const q = (...p: [number, number][]) => m.quad(...(p.map(([u, y]) => [f * u, y, f * z]) as unknown as [V, V, V, V]));
    m.at(rich ? 0.74 : 1); q([-W / 2, -8], [-OPEN, -8], [-x(LINTEL), LINTEL], [-W / 2, LINTEL]); q([OPEN, -8], [W / 2, -8], [W / 2, LINTEL], [x(LINTEL), LINTEL]); q([-W / 2, LINTEL], [W / 2, LINTEL], [W / 2, H], [-W / 2, H]);
    m.at(1.3).box(-big, LINTEL, f > 0 ? z : -z - 2.6, big, lid, f > 0 ? z + 2.6 : -z, f > 0 ? 'k' : 'f'); m.at(0.5).quad([-big, LINTEL, f > 0 ? z + 2.6 : -z], [-big, LINTEL, f > 0 ? z : -z - 2.6], [big, LINTEL, f > 0 ? z : -z - 2.6], [big, LINTEL, f > 0 ? z + 2.6 : -z]);
    if (rich) blocks(m, (u, y, o) => [(f * u * W) / 2, y, f * (z + o)], H, 9, 8, 1.5, { seed: f > 0 ? 5 : 41, keep: (u0, u1, y0, y1) => { const a = (u0 * W) / 2, b = (u1 * W) / 2; return y0 >= LINTEL - 1 && y1 <= lid + 2 ? b < -big || a > big : y0 > lid - 3 || b < -OPEN || a > OPEN; } });
  }
  for (const s of [-1, 1]) { const a: V = [s * OPEN, -8, z], b: V = [s * OPEN, -8, -z], c: V = [s * x(LINTEL), LINTEL, -z], d: V = [s * x(LINTEL), LINTEL, z]; m.at(0.6); if (s < 0) m.quad(a, b, c, d); else m.quad(b, a, d, c); m.at(0.95).box(s > 0 ? W / 2 : -W / 2, -8, -z, s > 0 ? W / 2 : -W / 2, H, z, s > 0 ? 'lbtfk' : 'rbtfk'); }
  m.at(0.4).quad([-x(LINTEL), LINTEL, -z], [x(LINTEL), LINTEL, -z], [x(LINTEL), LINTEL, z], [-x(LINTEL), LINTEL, z]).at(1.15).quad([-W / 2, H, z], [W / 2, H, z], [W / 2, H, -z], [-W / 2, H, -z]);
  for (let i = 0; i < (rich ? 5 : 2); i++) { const n = rich ? 5 : 2; slab(m, (-0.5 + (i + 0.5) / n) * W, H, z - 3, 0, (W / n) * 0.84, 4, 7 + 4 * chance(i, 51), 7 + 4 * chance(i, 52), 0, 1.05); }
}
/** The door of a keep: two slabs, a third across them, and iron between. */
function doorway(m: Model, [W, H, D]: V, rich: boolean) {
  for (const s of [-1, 1]) slab(m, s * (W / 2 - 3.4), -1, D / 2, 0, 6.4, D, H * 0.78, H * 0.78, 0, s > 0 ? 1.1 : 1);
  m.at(1.3).box(-W / 2, H * 0.72, 0, W / 2, H, D + 0.9, 'kb').at(0.5).quad([-W / 2, H * 0.72, 0], [W / 2, H * 0.72, 0], [W / 2, H * 0.72, D + 0.9], [-W / 2, H * 0.72, D + 0.9]);
  const w = W / 2 - 6; m.at(0.3).quad([-w - 0.6, -1, D * 0.5], [w + 0.6, -1, D * 0.5], [w + 0.6, H * 0.73, D * 0.5], [-w - 0.6, H * 0.73, D * 0.5]);
  if (rich) for (let i = 0; i < 6; i++) m.at(0.55).box(-w, 1 + i * H * 0.12, D * 0.5, w, 1.9 + i * H * 0.12, D * 0.5 + 0.35, 'k');
}
/** What the axe left. */
function stumps(m: Model, [W]: V, rich: boolean) {
  const n = 12; for (let i = 0; i < n; i++) { const x = (chance(i, 71) - 0.5) * (W - 4), z = (chance(i, 72) - 0.5) * (W - 4), r = 0.9 + 0.8 * chance(i, 73), h = 1.3 + 1.5 * chance(i, 74); if (rich) m.lathe([[r * 1.4, -0.4], [r, 0.6], [r * 0.92, h], [0, h + 0.1]], 8, [0.7, 0.85, 1.5], x, z); else m.at(0.95).lathe([[r * 1.1, 0], [0, h * 1.2]], 4, [1], x, z); }
}
export const hewn: Forms = {
  'hewn-tier': both([100, 96, 100], [3.2, 2.4, 3.2], (m, s, r) => tier(m, s, r)),
  'hewn-lodge-tier': both([70, 26, 32], [1.6, 1.5, 1.5], (m, s, r) => tier(m, s, r, { rows: 4, cols: 8, side: 4, out: 1, taper: 0.9, slits: [0.55] })),
  'hewn-crown': both([64, 32, 64], [2.6, 2, 2.6], crown),
  'hewn-wall': both([40, 52, 15], [1.4, 1.6, 1.4], (m, s, r) => wall(m, s, r)),
  'hewn-wall-broken': both([40, 52, 15], [1.4, 1.6, 1.4], (m, s, r) => wall(m, s, r, true)),
  'hewn-archway': both([58, 54, 24], [1.5, 1.5, 1.5], gate),
  'hewn-door': both([24, 30, 7], [1.5, 1.5, 1.6], doorway),
  stumps: both([70, 3, 70], 1.5, stumps),
};
