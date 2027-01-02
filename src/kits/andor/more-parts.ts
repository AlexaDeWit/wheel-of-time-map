// Parts of the Origan Gate, a pigeon loft, and the plank bridge at Carysford.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { arched, twice } from './arch';

const both = (size: Form['size'], stretch: Form['stretch'], make: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => make(m, true), plain: (m) => make(m, false) });

export const ORIGAN = { W: 76, H: 62, D: 26 };
const WAY = { ...ORIGAN, H: 50, R: 16, RISE: 16, SPRING: 22, ring: 3.2, deep: 0.74 };
type P = [number, number];
/** A sprig of origan, which is the herb oregano: leaves in pairs up a bent stem, and a loose head of small flowers. */
function sprig(m: Model, at: (t: number) => P, leaves: number) {
  const dir = (t: number): P => { const [a, b] = at(Math.max(0, t - 0.03)), [c, d] = at(t + 0.03), n = Math.hypot(c - a, d - b); return [(c - a) / n, (d - b) / n]; };
  for (let i = 0; i < 8; i++) { const [ax, ay] = at(i / 8), [bx, by] = at((i + 1) / 8); m.at(0.86).beam([ax, ay, 0.35], [bx, by, 0.35], 0.34, 0.5, false); }
  for (let i = 0; i < leaves; i++) for (const s of [-1, 1]) {
    const t = 0.04 + (0.72 * i) / leaves, [x, y] = at(t), [u, v] = dir(t), l = 3.1 * (1 - 0.3 * t), dx = 0.62 * u - s * 0.78 * v, dy = 0.62 * v + s * 0.78 * u, w = 0.36 * l;
    const a: V = [x, y, 0.3], b: V = [x + dx * l, y + dy * l, 0.35], mid: V = [x + dx * l * 0.5, y + dy * l * 0.5, 0.62], p: V = [x + dx * l * 0.48 - dy * w, y + dy * l * 0.48 + dx * w, 0.25], q: V = [x + dx * l * 0.48 + dy * w, y + dy * l * 0.48 - dx * w, 0.25];
    m.at(1.12).tri(a, mid, p).tri(mid, b, p).at(0.82).tri(a, q, mid).tri(mid, q, b);
  }
  for (let i = 0; i < 9; i++) { const t = 0.8 + 0.2 * (i / 8), [x, y] = at(t), a = i * 2.4, r = 1.5 * (1 - 0.3 * (i / 8)); m.at(0.95 + 0.2 * chance(i, 4)).stone(x + r * Math.cos(a), y + r * Math.sin(a), 0.62, 0.62, 0.6, 5); }
}
/** One great arch of marble between half columns, under a cornice and a high plain attic. */
function origan(m: Model, rich: boolean) {
  const { W, H, D } = ORIGAN, e = W / 2;
  arched(m, rich ? 21 : 6, rich, WAY);
  m.at(1.02).box(-e + 2, 50, -D / 2 + 1, e - 2, H - 1.4, D / 2 - 1, 'bt'); m.at(1.08).box(-e + 1, H - 1.4, -D / 2, e - 1, H, D / 2, rich ? '' : 'b');
  m.at(1.06).box(-e - 1, 47.6, -D / 2 - 1.6, e + 1, 50, D / 2 + 1.6, rich ? '' : 'b');
  twice(m, D, (on) => {
    for (const s of [-1, 1]) {
      const x = s * 32;
      on.at(0.98).slab(x - 3.6, -1, 0, x + 3.6, 4, 1.9);
      if (rich) { const n = 9, c = (i: number, r: number, y: number): V => { const a = (i / n) * Math.PI; return [x - r * Math.cos(a), y, r * 0.75 * Math.sin(a)]; }; for (let i = 0; i < n; i++) on.at(i % 2 ? 0.84 : 1.08).quad(c(i, 2.6, 4), c(i + 1, 2.6, 4), c(i + 1, 2.25, 43), c(i, 2.25, 43)); on.at(1.05).slab(x - 3, 4, 0, x + 3, 5, 2.3).slab(x - 2.7, 42.4, 0, x + 2.7, 43.4, 2.1).at(1.1).slab(x - 3.3, 45.6, 0, x + 3.3, 47.6, 2.5).at(0.92).slab(x - 2.9, 43.4, 0, x + 2.9, 45.6, 2.2); }
      else on.at(0.97).slab(x - 2.5, 4, 0, x + 2.5, 43.4, 1.9).at(1).slab(x - 3.1, 43.4, 0, x + 3.1, 47.6, 2.3);
    }
    if (!rich) return;
    on.at(0.8).slab(-e + 1, 46.9, 0, e - 1, 47.6, 0.9);
    for (let i = 0; i < 14; i++) { const x = -e + 2.6 + (i * (2 * e - 5.2)) / 13; on.at(0.9).slab(x - 1, 46.2, 0, x + 1, 47.6, 1.5); }
  });
}
/** Two sprigs of it, carved deep, that lean in over the arch and nearly meet. For either face. */
const sprigs = (m: Model, rich: boolean) => { for (const s of [-1, 1]) { const at = (t: number): P => { const a = 0.14 + t * 1.2, r = 22.6; return [s * r * Math.cos(a), r * Math.sin(a) * 0.99]; }; if (rich) sprig(m, at, 10); else for (let i = 0; i < 5; i++) { const [ax, ay] = at(i / 5), [bx, by] = at((i + 1) / 5); m.at(0.98).beam([ax, ay, 0.3], [bx, by, 0.3], 0.5, 3.2, false); } } };
const LEAF = WAY.R - 1, ROW = 7.2;
/** One leaf of the gates, of pale iron bars and plates, hinged at the left. Square at the top: the arch above it stays open. */
function leaf(m: Model, rich: boolean) {
  if (!rich) { m.at(0.92).box(0, 0.4, -0.35, LEAF, 22.5, 0.35); return; }
  for (const [x0, x1] of [[0, 1], [LEAF - 1, LEAF], [LEAF / 2 - 0.4, LEAF / 2 + 0.4]]) m.at(1.06).box(x0, 0.4, -0.45, x1, 22.5, 0.45);
  for (let j = 0; j < 4; j++) { const y = 0.4 + j * ROW; m.at(1.06).box(0, y, -0.45, LEAF, y + 0.9, 0.45); if (j < 3) for (let i = 0; i < 2; i++) { const a = 1.2 + i * (LEAF / 2), b = a + LEAF / 2 - 1.8; m.at(0.84).box(a, y + 0.9, -0.2, b, y + ROW, 0.2, 'tb'); for (const s of [1, -1]) { const q: V[] = [[(a + b) / 2, y + 2, s * 0.2], [b - 0.9, y + 4.1, s * 0.2], [(a + b) / 2, y + 6.3, s * 0.2], [a + 0.9, y + 4.1, s * 0.2]], c: V = [(a + b) / 2, y + 4.1, s * 0.6]; for (let k = 0; k < 4; k++) { m.at(k < 2 ? 1.15 : 0.95); if (s > 0) m.tri(c, q[k], q[(k + 1) % 4]); else m.tri(c, q[(k + 1) % 4], q[k]); } } } }
}

/** Ten feet of an old plank bridge, along x. The planks are worn, and some have slipped. y = 0 is the underside of its beams. */
function planks(m: Model, rich: boolean) {
  const e = 7, w = 8;
  for (const z of rich ? [-6.6, -2.2, 2.2, 6.6] : [-6.6, 6.6]) m.at(0.68).box(-e, 0, z - 0.6, e, 1.5, z + 0.6, rich ? 'lr' : 'lrt');
  if (!rich) { m.at(0.95).box(-e, 1.5, -w, e, 2, w, 'lrb'); return; }
  for (let i = 0; i < 12; i++) { const one = (2 * e) / 12, a = -e + i * one, slip = 1.3 * (chance(i, 5) - 0.5), up = 0.12 * chance(i, 6), skew = i === 0 || i === 11 ? 0 : 0.2 * (chance(i, 8) - 0.5); m.at(0.84 + 0.28 * chance(i, 7)).beam([a + one / 2 - skew, 1.77 + up, -w + slip], [a + one / 2 + skew, 1.77 + up * 0.3, w + slip], 0.5, one - 0.14); }
}
/** The stone end of that bridge, its face towards +z: big old blocks with their edges gone, and a low wall up each side. */
function abutment(m: Model, rich: boolean) {
  const W = 11, H = 7;
  m.at(0.72).box(-W, -2, -14, W, H, -0.3, 'bk'); m.at(1.02).quad([-W, H + 0.02, 0], [W, H + 0.02, 0], [W, H + 0.02, -14], [-W, H + 0.02, -14]);
  for (const s of [-1, 1]) for (let k = 0; k < (rich ? 4 : 1); k++) { const one = rich ? 3.5 : 14, a = -14 + k * one, t = rich ? 0.3 * chance(k, s + 9) : 0.15; m.at(0.95 + 0.1 * chance(k, s + 3)).box(s > 0 ? W - 1.9 : -W - 0.2, H, a + 0.04, s > 0 ? W + 0.2 : -W + 1.9, H + 2.1 - t, a + one - 0.04, 'b'); }
  if (!rich) { m.at(0.96).slab(-W, -2, -0.3, W, H, 0.2); return; }
  for (let j = 0; j < 5; j++) { const n = 6, y = -2 + j * 1.8, shift = j % 2 ? 0.5 : 0; for (let i = -1; i < n; i++) { const one = (2 * W) / n, a = Math.max(-W, -W + (i + shift) * one), b = Math.min(W, -W + (i + 1 + shift) * one); if (b - a < 0.5) continue; const o = 0.1 + 0.4 * chance(i + 2, j + 20), r = 0.2; m.at(0.88 + 0.22 * chance(i + 2, j)).plate([[a + 0.06 + r, y + 0.05], [b - 0.06 - r, y + 0.05], [b - 0.06, y + 0.05 + r], [b - 0.06, y + 1.75 - r], [b - 0.06 - r, y + 1.75], [a + 0.06 + r, y + 1.75], [a + 0.06, y + 1.75 - r], [a + 0.06, y + 0.05 + r]], -0.3, o); } }
}
/** Posts in the river, braced, that hold up the middle of a plank bridge. They stand across it, along z. */
const trestle = (m: Model, rich: boolean) => { for (const s of [-1, 0, 1]) m.at(0.75).beam([0, -2, s * 7.6], [0, 6.6, s * 6.4], 1, 1.1, false); m.at(0.85).box(-0.7, 6.3, -8, 0.7, 7.1, 8, rich ? '' : 'b'); if (rich) for (const s of [-1, 1]) m.at(0.66).beam([0.6, 0.4, -s * 6.8], [0.6, 5.8, s * 6], 0.5, 0.25, false); };
/** A pigeon loft on a post: a box with rows of holes and ledges, under a small roof. */
function dovecote(m: Model, rich: boolean) {
  const w = 3.2;
  m.at(0.72).box(-0.5, -1, -0.5, 0.5, 9, 0.5, 'bt'); if (rich) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.at(0.66).beam([x * 0.4, 6.8, z * 0.4], [x * 2.6, 9, z * 2.6], 0.4);
  m.at(1).box(-w, 9, -w, w, 15, w, 't').at(0.8).box(-w - 0.5, 8.8, -w - 0.5, w + 0.5, 9.2, w + 0.5);
  for (const s of [1, -1]) { m.at(0.62).quad([-w - 0.8, 14.6, s > 0 ? w + 0.8 : 0], [w + 0.8, 14.6, s > 0 ? w + 0.8 : 0], [w + 0.8, s > 0 ? 18 : 14.6, s > 0 ? 0 : -w - 0.8], [-w - 0.8, s > 0 ? 18 : 14.6, s > 0 ? 0 : -w - 0.8]); if (s < 0) { m.pos.length -= 18; m.shade.length -= 6; m.quad([w + 0.8, 14.6, -w - 0.8], [-w - 0.8, 14.6, -w - 0.8], [-w - 0.8, 18, 0], [w + 0.8, 18, 0]); } }
  { const e = w + 0.8; m.at(0.95).tri([e, 14.6, e], [e, 14.6, -e], [e, 18, 0]).tri([-e, 14.6, -e], [-e, 14.6, e], [-e, 18, 0]); }
  m.at(0.5).quad([-w - 0.8, 14.58, -w - 0.8], [w + 0.8, 14.58, -w - 0.8], [w + 0.8, 14.58, w + 0.8], [-w - 0.8, 14.58, w + 0.8]);
  if (rich) for (const [c, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (const y of [10, 12.3]) for (const u of [-1.9, 0, 1.9]) { const at = (x: number, h: number, o: number): V => [c * x + s * (w + o), h, c * (w + o) - s * x]; m.at(0.25).quad(at(u - 0.4, y, 0.04), at(u + 0.4, y, 0.04), at(u + 0.4, y + 0.9, 0.04), at(u - 0.4, y + 0.9, 0.04)).tri(at(u - 0.4, y + 0.9, 0.04), at(u + 0.4, y + 0.9, 0.04), at(u, y + 1.3, 0.04)).at(0.8).beam(at(u - 0.6, y - 0.15, 0.3), at(u + 0.6, y - 0.15, 0.3), 0.14, 0.6); }
}
export const moreParts: Forms = {
  /** Two doors that slope up to a wall, over a way down to a cellar. */
  'cellar-doors': both([8.6, 3.6, 7.4], 1.3, (m, rich) => {
    const y = (z: number) => 3.3 - (z / 7.2) * 2.3, leaf = (x0: number, x1: number, up: number, z0: number, z1: number) => { m.quad([x0, y(z1) + up, z1], [x1, y(z1) + up, z1], [x1, y(z0) + up, z0], [x0, y(z0) + up, z0]); };
    if (!rich) { m.at(0.8); leaf(-4, 4, 0.1, 0, 7.2); m.at(0.6).quad([-4, 0, 7.2], [4, 0, 7.2], [4, y(7.2) + 0.1, 7.2], [-4, y(7.2) + 0.1, 7.2]); return; }
    for (let i = 0; i < 10; i++) { m.at(0.76 + 0.12 * chance(i, 71)); leaf(-4 + i * 0.8, -3.24 + i * 0.8, 0.08, 0, 7.2); }
    m.at(0.4); leaf(-4, 4, 0.02, 0, 7.2); m.at(0.6).quad([-4, 0, 7.2], [4, 0, 7.2], [4, y(7.2) + 0.1, 7.2], [-4, y(7.2) + 0.1, 7.2]);
    for (const z of [1.2, 5.8]) for (const s of [-1, 1]) m.at(0.95).beam([s * 3.9, y(z) + 0.14, z], [s * 0.25, y(z) + 0.14, z], 0.14, 0.5);
    for (const s of [-1, 1]) m.at(0.3).beam([s * 0.7, y(3.9) + 0.3, 3.9], [s * 0.7, y(3.2) + 0.3, 3.2], 0.16); // iron rings for the hands, and the lock
    m.at(0.35).box(-0.45, y(4.6), 4.3, 0.45, y(4.6) + 0.42, 4.9);
  }),
  /** The low brick sides of such doors. */
  'cellar-curb': both([9.8, 3.6, 7.8], 1.3, (m, rich) => {
    for (const s of [-1, 1]) { const a = Math.min(s * 4, s * 4.9), b = a + 0.9, rows = rich ? 6 : 1; for (let i = 0; i < rows; i++) { const z = (i / rows) * 7.6, top = 3.55 - (z / 7.6) * (rich ? 2.5 : 1.6); m.at(0.9 + 0.1 * (i % 2)).box(a, -0.5, z, b, rich ? top : 2.6, z + 7.6 / rows); } }
    m.at(0.95).box(-4, -0.5, 7.2, 4, 0.75, 7.8);
  }),
  'origan-arch': both([ORIGAN.W + 2, ORIGAN.H, ORIGAN.D + 3.2], 1.15, origan), 'origan-sprigs': both([46, 24, 1], 1.2, sprigs), 'origan-leaf': both([LEAF, 22.5, 0.9], 1.2, leaf),
  'bridge-planks': both([14, 2.2, 17], 1.3, planks), 'terrace-abutment': both([22.4, 9.2, 14], 1.2, abutment), trestle: both([1.4, 7, 16], 1.3, trestle),
  dovecote: both([8, 18, 8], 1.3, dovecote),
};
