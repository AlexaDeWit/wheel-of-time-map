// The great parts of Far Madding: fluted columns, a wall carved with women in diadems, a blue dome, the statue of Savion
// Amhara, and the spans of its long bridges.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = [number, number];
const TAU = Math.PI * 2;
const two = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

/** The Hall has this many sides, and its lowest wall stands so far from the middle. */
export const SIDES = 32, WALL = 124;
/** How wide one side is at a distance from the middle. */
export const side = (r: number) => 2 * r * Math.tan(Math.PI / SIDES);

const column = (m: Model, rich: boolean) => {
  const H = 23, n = rich ? 36 : 6, y = [1.6, 9, H - 2.2], r = [2.3, 2.25, 1.95];
  m.at(1).box(-2.9, 0, -2.9, 2.9, 0.6, 2.9, 'b').box(-2.9, H - 0.8, -2.9, 2.9, H, 2.9);
  if (rich) m.lathe([[2.75, 0.6], [2.8, 1.1], [2.35, 1.6]], 18, [1.02, 1.08]).lathe([[1.95, H - 2.2], [2.15, H - 2], [2.05, H - 1.8], [2.8, H - 0.8]], 18, [1.05, 0.85, 0.9]); else m.at(1).lathe([[2.8, 0.6], [2.3, 1.6]], 6).at(0.92).lathe([[1.95, H - 2.2], [2.8, H - 0.8]], 6);
  const at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, q = r[k] * (rich && i % 2 ? 0.88 : 1); return [q * Math.cos(a), y[k], q * Math.sin(a)]; };
  for (let k = 1; k < 3; k++) for (let i = 0; i < n; i++) m.at(rich ? (i % 2 ? 0.9 : 1.02) : 0.96).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1));
};
const broken = (m: Model, rich: boolean) => { const n = rich ? 18 : 7, top = (i: number) => 8 + 2.5 * Math.sin(((i % n) / n) * TAU), at = (i: number, y: number): V => { const a = ((i % n) / n) * TAU, q = 2.3 * (rich && i % 2 ? 0.92 : 1); return [q * Math.cos(a), y, q * Math.sin(a)]; };
  m.at(0.95).box(-2.9, 0, -2.9, 2.9, 0.6, 2.9, 'b'); for (let i = 0; i < n; i++) m.at(i % 2 ? 0.9 : 1).quad(at(i + 1, 0.6), at(i, 0.6), at(i, top(i)), at(i + 1, top(i + 1))).at(1.08).tri([0, 8, 0], at(i + 1, top(i + 1)), at(i, top(i))); };
/** What lies across the columns. Its bays have square ends, and a turn in the wall leaves a narrow gap that a post hides. */
const entablature = (m: Model, rich: boolean) => {
  const e = 11.6; m.at(0.97).box(-e, 0, -2.2, e, 2.4, 2.2, 't').at(1.06).box(-e, 2.4, -2.9, e, 3.1, 2.9, rich ? '' : 'b').at(1.02).box(-e, 3.1, -2.5, e, 4, 2.5, 'b');
  if (rich) { m.at(0.8).box(-e, 1.1, 2.2, e, 1.25, 2.3, 'klr'); for (let i = 0; i < 18; i++) { const x = -e + ((i + 0.5) * 2 * e) / 18; m.at(0.92).box(x - 0.32, 1.7, 2.2, x + 0.32, 2.4, 2.8, 'k'); } }
};
/** Two tall glazed doors under a pediment, onto a colonnade. */
const glazed = (m: Model, rich: boolean) => {
  m.at(0.24); pane(m, -2.6, 0.2, 2.6, 13, 0.06); m.at(1.02).slab(-3.5, 0, 0, -2.6, 13.6, 0.5).slab(2.6, 0, 0, 3.5, 13.6, 0.5).slab(-3.5, 13, 0, 3.5, 14, 0.55).at(1.08).slab(-4, 14, 0, 4, 14.6, 1.2);
  m.at(1).plate([[-4, 14.6], [4, 14.6], [0, 16.6]], 0, 0.8).at(0.85).slab(-0.18, 0.2, 0, 0.18, 13, 0.24);
  if (rich) { for (const x of [-1.4, 1.4]) pane(m, x - 0.07, 0.2, x + 0.07, 13, 0.14); for (let j = 1; j < 7; j++) pane(m, -2.6, j * 1.86 - 0.07, 2.6, j * 1.86 + 0.07, 0.14); m.at(0.95).slab(-2.6, 0.2, 0, 2.6, 1.7, 0.2); }
};

/** A woman in a diadem, more than twice life size, who stands half out of the wall. */
const woman = (m: Model, x: number, y: number, rich: boolean, k: number) => {
  const n = rich ? 14 : 4, line: P[] = [[2, 0], [1.75, 2], [1.45, 5], [1.05, 7.6], [1.3, 9.4], [1.35, 10.3], [0.8, 11], [0.4, 11.4]], at = (j: number, i: number): V => { const a = (i / n) * Math.PI, r = line[j][0] * (rich && j < 4 ? 1 + 0.08 * Math.cos(i * 3.1) : 1); return [x + r * Math.cos(a), y + line[j][1], 0.15 + r * 0.9 * Math.sin(a)]; };
  for (let j = 1; j < line.length; j++) { if (!rich && ![3, 5, 7].includes(j)) continue; const p = rich ? j - 1 : [0, 0, 0, 0, 0, 3, 0, 5][j]; for (let i = 0; i < n; i++) m.at(1 + 0.07 * (i % 2)).quad(at(p, i + 1), at(p, i), at(j, i), at(j, i + 1)); }
  m.at(1.06).lathe((rich ? [[0, 11], [0.4, 11.2], [0.75, 12.1], [0.72, 13], [0.35, 13.6], [0, 13.7]] as P[] : [[0, 11], [0.75, 12.4], [0, 13.7]] as P[]).map(([r, v]): P => [r, v + y]), rich ? 10 : 5, undefined, x, 0.9);
  if (rich) { m.at(1.15).lathe([[0.78, y + 12.75], [0.86, y + 12.9], [0.8, y + 13.15]], 10, undefined, x, 0.9).plate([[x - 0.35, y + 13], [x + 0.35, y + 13], [x, y + 14.1]], 1.3, 1.7); }
  for (const s of [-1, 1]) m.at(1.03).beam([x + s * 1.2, y + 10, 0.7], [x + s * 2, y + 8 + s * k * 0.8, 1.3], 0.75, 0.75, false).beam([x + s * 2, y + 8 + s * k * 0.8, 1.3], [x + s * (2.6 + 0.3 * k), y + 8.6 - s * k * 1.6, 1.9], 0.55, 0.55, rich);
};
/** One of the small figures in the band beneath, `h` high. */
const small = (m: Model, x: number, h: number, lean = 0) => m.at(1.06).plate([[x - h * 0.16, 0.9], [x + h * 0.16, 0.9], [x + lean + h * 0.14, 0.9 + h * 0.72], [x + lean - h * 0.14, 0.9 + h * 0.72]], 0.1, 0.5).plate(Array.from({ length: 7 }, (_, i): P => [x + lean * 1.2 + h * 0.12 * Math.cos((i / 7) * TAU), 0.9 + h * 0.86 + h * 0.14 * Math.sin((i / 7) * TAU)]), 0.1, 0.55).beam([x + lean, 0.9 + h * 0.6, 0.5], [x + h * 0.42, 0.9 + h * 0.5, 0.55], 0.28, 0.25, false);
const round = (x: number, y: number, r: number, n: number): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
type Goods = 'grain' | 'cloth' | 'ingots' | 'sacks';
const BAY = side(WALL), HIGH = 30;
/** One side of the lowest storey: the woman, her goods to left and right, and people at work under her feet. */
const relief = (goods: Goods) => (m: Model, rich: boolean) => {
  const e = BAY / 2, y = 8; m.at(0.94); pane(m, -e, 0, e, HIGH, 0.06); m.at(1.04).slab(-e, 0, 0, e, 0.9, 0.9).slab(-e, 6.4, 0, e, 7.1, 0.7).at(1.06).slab(-e, 7.1, 0, e, 7.9, 1.9).at(1.1).slab(-e, 28.4, 0, e, HIGH, 2.4);
  if (rich) m.at(1.06).slab(-e, 26.6, 0, e, 27.6, 1.1);
  if (rich) for (let i = 0; i < 16; i++) { const x = -e + ((i + 0.5) * 2 * e) / 16; m.at(0.9).box(x - 0.4, 27.6, 0.06, x + 0.4, 28.4, 1.7, 'kbt'); }
  woman(m, 0, y, rich, goods === 'cloth' || goods === 'sacks' ? 1 : -1);
  for (const s of [-1, 1]) {
    const c = s * 7.6;
    if (!rich) { m.at(0.98);
      if (goods === 'grain') m.plate([[c - 1.7, y], [c + 1.7, y], [c + 0.9, y + 5], [c - 0.9, y + 5]], 0.9, 0.9).plate([[c - 0.9, y + 5], [c + 0.9, y + 5], [c + 4, y + 12], [c - 4, y + 12]], 0.9, 0.9);
      if (goods === 'cloth') m.slab(c - 3, y, 0, c + 3, y + 5.2, 1.6).at(0.95).plate([[c - s * 2, y + 5.5], [c + 2.4 * s, y + 9.5], [c + 2.4 * s, y + 13], [c - s * 2, y + 9]].sort((a, b) => Math.atan2(a[1] - y - 9, a[0] - c) - Math.atan2(b[1] - y - 9, b[0] - c)) as P[], 1, 1);
      if (goods === 'ingots') m.plate([[c - 3.6, y], [c + 3.6, y], [c + 0.6, y + 7.4], [c - 0.6, y + 7.4]], 0, 1.5);
      if (goods === 'sacks') { m.slab(c - 3, y, 0, c + 3, y + 1, 1.9); for (const u of [-1.6, 1.6]) m.plate([[c + u - 1.5, y + 0.5], [c + u + 1.5, y + 0.5], [c + u + 1.1, y + 4.8], [c + u - 1.1, y + 4.8]], 0.2, 1.6); }
      continue;
    }
    if (goods === 'grain') { const n = rich ? 9 : 3; for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * 2, w = rich ? 0.34 : 0.9; m.at(0.98 + 0.1 * (i % 2)).beam([c + t * 1.5, y, 0.5], [c + t * 0.7, y + 5, 0.9], w, w, false).beam([c + t * 0.7, y + 5, 0.9], [c + t * 3, y + 9.6, 0.8], w, w, false).beam([c + t * 2.9, y + 9.4, 0.8], [c + t * 3.9, y + 12.2, 0.8], w * 2, w * 1.6, rich); } m.at(0.86).slab(c - 1.5, y + 4.5, 0, c + 1.5, y + 5.5, 1.5); }
    if (goods === 'cloth') for (let k = 0; k < 3; k++) { const yy = y + 0.9 + k * 1.75; m.at(1.02 - 0.05 * k).slab(c - 3, yy - 0.85, 0, c + 3, yy + 0.8, 1.9 - k * 0.3); if (rich) m.plate(round(c - s * 2.6, yy, 0.55, 9), 1.9 - k * 0.3, 2.1 - k * 0.3); if (k) continue;
      const n = rich ? 11 : 4, q = (i: number, v: number): V => { const t = i / n; return [c + s * (-2 + 5.6 * t), y + 5.4 + 5.5 * t + v * 3 + 0.8 * Math.sin(t * 8), 0.9 + 0.22 * Math.sin(t * 9 + v)]; }; for (let i = 0; i < n; i++) { m.at(0.92 + 0.14 * (i % 2)); if (s > 0) m.quad(q(i, 0), q(i + 1, 0), q(i + 1, 1), q(i, 1)); else m.quad(q(i + 1, 0), q(i, 0), q(i, 1), q(i + 1, 1)); } }
    if (goods === 'ingots') for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j; i++) { const x = c + (i - (4 - j) / 2) * 1.45, yy = y + j * 1.5; m.at(0.96 + 0.12 * chance(i, j)).plate([[x - 0.7, yy], [x + 0.7, yy], [x + 0.5, yy + 1.35], [x - 0.5, yy + 1.35]], 0, rich ? 1.7 - j * 0.15 : 1.5); }
    if (goods === 'sacks') { for (const [dx, h, r] of [[-1.6, 4.4, 1.7], [1.6, 5.2, 1.8]]) m.at(1).lathe([[r * 0.8, y], [r, y + h * 0.4], [r * 0.8, y + h * 0.8], [r * 0.35, y + h * 0.9], [r * 0.7, y + h]], rich ? 10 : 5, [0.95, 1.02, 0.9, 1.1], c + dx, 0.3); const n = rich ? 22 : 4; for (let i = 0; i < n; i++) { const t = chance(i, 7), x = c + (t - 0.5) * 6.4, yy = y + 0.25 + 0.9 * chance(i, 8) * (1 - Math.abs(t - 0.5)); m.at(1.1).plate(round(x, yy, rich ? 0.38 : 0.8, rich ? 6 : 4), 0.9, 1.9 + 0.3 * chance(i, 9)); } }
  }
  if (!rich) { m.at(1); pane(m, -e + 1, 1.4, e - 1, 4.9, 0.26); return; }
  if (goods === 'grain' || goods === 'sacks') { // a wagon, its driver, and an ox
    for (const x of [-4.5, 0.6]) m.at(1).plate(round(x, 1.95, 1.05, 10), 0.1, 0.5).at(0.7).plate(round(x, 1.95, 0.4, 7), 0.5, 0.6);
    m.at(1.04).slab(-6, 2.8, 0.1, 2, 4.2, 0.7).plate([[4, 2.2], [8.2, 2.2], [8.6, 3.9], [4.2, 4]], 0.1, 0.6).plate([[8.2, 3.3], [9.9, 3], [9.8, 4], [8.5, 4.5]], 0.1, 0.7).beam([2, 3, 0.5], [4.2, 3, 0.5], 0.2, 0.2, false); for (const x of [4.5, 5.2, 7.3, 7.9]) m.slab(x - 0.2, 0.9, 0.1, x + 0.2, 2.3, 0.45); small(m, -9.6, 3.9, 0.3); small(m, 2.7, 4.2);
  } else if (goods === 'ingots') { m.at(1).plate([[-3, 0.9], [-0.6, 0.9], [-1, 2.2], [-0.4, 3], [-3.2, 3], [-2.6, 2.2]], 0.1, 0.7).slab(6, 0.9, 0.1, 10, 5.2, 0.6).at(0.6).slab(7, 1.6, 0.6, 9, 3.4, 0.65); small(m, -5.2, 4.5, 0.4); small(m, 1.6, 4.4, -0.3); small(m, 4.4, 4.2, 0.3); small(m, -9.4, 4.3); }
  else { for (const x of [-7, 5]) { m.at(1).slab(x - 2, 0.9, 0.1, x - 1.7, 5.6, 0.6).slab(x + 1.7, 0.9, 0.1, x + 2, 5.6, 0.6).slab(x - 2, 5.3, 0.1, x + 2, 5.7, 0.6).slab(x - 2, 1.9, 0.1, x + 2, 2.3, 0.6); for (let i = 0; i < 8; i++) m.at(0.85).slab(x - 1.5 + i * 0.4, 2.3, 0.1, x - 1.34 + i * 0.4, 5.3, 0.3); small(m, x - 3.4, 4.3, 0.3); } small(m, 0.4, 4.4); small(m, 9.8, 4.2); }
};
const turn = (n: number, profile: P[], tones: number[]) => (m: Model) => { m.lathe(profile, n, tones); };
const dome = (m: Model, rich: boolean) => { const n = rich ? 64 : 24, k = rich ? 18 : 6, at = (i: number): P => { const a = (i / k) * (Math.PI / 2); return [i === k ? 0 : Math.cos(a) * 106, 106 * Math.sin(a)]; }; m.at(1).lathe(Array.from({ length: k + 1 }, (_, i) => at(i)), n, Array.from({ length: k }, (_, i) => (rich ? 0.96 + 0.08 * (i % 2) : 1))); };

const ALONG = 50, WIDE = 32;
/** Height of the roadway over the water. */
export const DECK = 11;
/** One arch of the bridge with half a pier at each end. x runs along it, and y = 0 is the water. */
const arch = (m: Model, rich: boolean) => {
  const e = ALONG / 2, w = WIDE / 2, n = rich ? 16 : 6, o = 20.5, spring = 1.5, rise = 6, p = (i: number): P => { const t = -1 + (2 * i) / n; return [t * o, spring + rise * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) - rise * 0.2]; };
  for (const s of [1, -1]) {
    const f = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d)), z = s * w;
    m.at(0.96); f([-e, -6, z], [-o, -6, z], [-o, DECK, z], [-e, DECK, z]); f([o, -6, z], [e, -6, z], [e, DECK, z], [o, DECK, z]);
    for (let i = 0; i < n; i++) { const [ax, ay] = p(i), [bx, by] = p(i + 1); m.at(0.96); f([ax, ay, z], [bx, by, z], [bx, DECK, z], [ax, DECK, z]); if (rich) { m.at(1.02 + 0.08 * (i % 2)); f([ax + 0.06, ay, z + s * 0.25], [bx - 0.06, by, z + s * 0.25], [bx - 0.06 + 0.05 * bx, by + 1.6, z + s * 0.25], [ax + 0.06 + 0.05 * ax, ay + 1.6, z + s * 0.25]); } }
    // the pointed feet of the piers, half on each bay
    for (const k of [1, -1]) { const q = (u: number, y: number, d: number): V => [k * (e - u), y, z + s * d]; m.at(1.02); const g = (a: V, b: V, c: V, d: V) => (s * k > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d)); g(q(4.5, -6, 0), q(0, -6, 5), q(0, 3.6, 5), q(4.5, 3.6, 0)); m.at(1.1); if (s * k > 0) m.tri(q(4.5, 3.6, 0), q(0, 3.6, 5), q(0, 6.4, 0)); else m.tri(q(0, 3.6, 5), q(4.5, 3.6, 0), q(0, 6.4, 0)); }
    m.at(1.05).box(-e, DECK - 0.9, s > 0 ? w : -w - 0.5, e, DECK - 0.2, s > 0 ? w + 0.5 : -w, rich ? '' : 'b');
    if (rich) for (let i = 0; i < 9; i++) { const a = -e + (i * ALONG) / 9; m.at(1 + 0.08 * chance(i, s + 7)).box(a + 0.04, DECK, s > 0 ? w - 1.6 : -w, a + ALONG / 9 - 0.04, DECK + 1.9, s > 0 ? w : -w + 1.6, 'b'); } else m.at(1.03).box(-e, DECK, s > 0 ? w - 1.6 : -w, e, DECK + 1.9, s > 0 ? w : -w + 1.6, 'b');
    for (let j = 0; rich && j < 4; j++) { m.at(0.72); f([-e, j * 2.6 + 0.4, z + s * 0.03], [-o, j * 2.6 + 0.4, z + s * 0.03], [-o, j * 2.6 + 0.52, z + s * 0.03], [-e, j * 2.6 + 0.52, z + s * 0.03]); f([o, j * 2.6 + 0.4, z + s * 0.03], [e, j * 2.6 + 0.4, z + s * 0.03], [e, j * 2.6 + 0.52, z + s * 0.03], [o, j * 2.6 + 0.52, z + s * 0.03]); }
  }
  m.at(0.5); for (let i = 0; i < n; i++) { const [ax, ay] = p(i), [bx, by] = p(i + 1); m.quad([bx, by, w], [ax, ay, w], [ax, ay, -w], [bx, by, -w]); } const y0 = p(0)[1]; m.quad([-o, -6, w], [-o, -6, -w], [-o, y0, -w], [-o, y0, w]).quad([o, -6, -w], [o, -6, w], [o, y0, w], [o, y0, -w]);
  m.at(0.9).quad([-e, DECK, w], [e, DECK, w], [e, DECK, -w], [-e, DECK, -w]).at(0.85).box(-e, -6, -w, e, DECK, w, 'fktb'); // its ends, where the bridge stops
  for (const k of [1, -1]) for (const s of [1, -1]) { const q = (y: number, d: number): V => [k * e, y, s * (w + d)]; if (s * k > 0) m.quad(q(-6, 5), q(-6, 0), q(3.6, 0), q(3.6, 5)).tri(q(3.6, 5), q(3.6, 0), q(6.4, 0)); else m.quad(q(-6, 0), q(-6, 5), q(3.6, 5), q(3.6, 0)).tri(q(3.6, 0), q(3.6, 5), q(6.4, 0)); }
};
/** Savion Amhara in marble, twice as high as a man: fur-trimmed robes, chains of office and a diadem. Her right hand holds a
 *  sword whose point rests between her feet, and her left points far off. She looks along +z. */
const savion = (m: Model, rich: boolean) => {
  const n = rich ? 20 : 7, line: P[] = [[1.95, 0], [1.9, 0.5], [1.6, 2.5], [1.3, 5], [1.05, 6.7], [1.15, 7.8], [1.32, 8.7], [1.2, 9.3], [0.55, 9.75], [0.34, 10.2]], rows = rich ? line : [0, 3, 4, 6, 9].map((i) => line[i]);
  const at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, [r, y] = rows[k], q = r * (rich && y < 6 ? 1 + 0.07 * Math.sin((i % n) * 2.5) * (1 - y / 7) : 1); return [q * Math.cos(a), y, q * Math.sin(a) * 0.8]; };
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.95 + 0.09 * (((i * 7) % 3) / 2) : 0.98).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1));
  if (!rich) m.at(1.05).lathe([[0, 9.9], [0.6, 11], [0, 12]], 5, undefined, 0, 0.08); else m.at(1.03).lathe([[0, 9.9], [0.36, 10.1], [0.58, 10.8], [0.54, 11.4], [0.3, 11.75], [0, 11.8]], 12, undefined, 0, 0.08).at(1.1).lathe([[0.56, 11.1], [0.64, 11.2], [0.62, 11.45], [0.5, 11.5]], 12, undefined, 0, 0.08).plate([[-0.3, 11.4], [0.3, 11.4], [0, 12]], 0.55, 0.75).at(0.9).lathe([[0, 11.5], [0.28, 11.6], [0.26, 11.9], [0, 12]], 8, undefined, 0, -0.3);
  const limb = (a: V, b: V, t: number) => m.at(1).beam(a, b, t, t * 1.1, rich);
  limb([1.1, 9, 0], [2, 9.7, 0.8], 0.62); limb([2, 9.7, 0.8], [3, 10.6, 1.8], 0.45); if (rich) m.at(1.05).beam([3, 10.6, 1.8], [3.4, 10.95, 2.2], 0.13, 0.13); // the finger
  limb([-1.1, 9, 0.1], [-1.5, 7.2, 0.8], 0.62); limb([-1.5, 7.2, 0.8], [-0.1, 6.2, 1.6], 0.46);
  if (!rich) { m.at(1.08).box(-0.14, 0.1, 1.52, 0.14, 6.8, 1.64, 'ktb'); return; }
  m.at(1.08).box(-0.14, 0.1, 1.52, 0.14, 5.6, 1.64).box(-0.75, 5.6, 1.45, 0.75, 5.85, 1.72).box(-0.1, 5.85, 1.48, 0.1, 6.8, 1.68).lathe([[0, 6.75], [0.2, 6.9], [0, 7.1]], 6, undefined, 0, 1.58);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const t = i / 14; m.at(0.92 + 0.2 * chance(i, s + 30)).stone(0, 0, 0.3, 0.34, 0.2, 5); for (let k = m.pos.length - 5 * 27; k < m.pos.length; k += 3) { m.pos[k] += s * (0.5 + 0.5 * (1 - t)); m.pos[k + 1] += 0.3 + t * 8.4; m.pos[k + 2] += 1.5 - 0.62 * Math.min(1, t * 1.3) + (t > 0.7 ? 0.1 : 0); } } // fur down the edges of her robe
  for (const [w, d] of [[0.55, 1.3], [0.8, 2.1]]) for (let i = 0; i < 11; i++) { const a = -1 + i / 5.5, b = a + 1 / 5.5, q = (t: number): V => [w * t, 9.3 - d * (1 - t * t), 1.02 + 0.12 * (1 - t * t)]; m.at(i % 2 ? 1.15 : 0.95).beam(q(a), q(b), 0.16, 0.14, false); }
};

export const civic: Forms = {
  column: { size: [5.8, 23, 5.8], stretch: 1.5, ...two(column) }, 'column-broken': { size: [5.8, 10.5, 5.8], stretch: 1.5, ...two(broken) },
  entablature: { size: [23.2, 4, 5.8], stretch: 1.9, ...two(entablature) },
  'glazed-doors': { size: [8, 16.6, 1.2], stretch: 1.3, ...two(glazed) },
  'relief-grain': { size: [BAY, HIGH, 2.9], stretch: 1.1, ...two(relief('grain')) }, 'relief-cloth': { size: [BAY, HIGH, 2.9], stretch: 1.1, ...two(relief('cloth')) },
  'relief-ingots': { size: [BAY, HIGH, 2.9], stretch: 1.1, ...two(relief('ingots')) }, 'relief-sacks': { size: [BAY, HIGH, 2.9], stretch: 1.1, ...two(relief('sacks')) },
  /** Floors, roofs and upper walls of the Hall, all round it at once. Turn them by half a side to fit the sides. */
  'hall-deck': { size: [256, 3, 256], stretch: 1.1, fine: turn(SIDES, [[98, 0], [127, 0], [128, 1], [128, 3], [98, 3]], [0.6, 0.9, 1.05, 0.97]), plain: turn(11, [[98, 0], [127, 0], [128, 3], [98, 3]], [0.6, 1, 0.97]) },
  'hall-storey': { size: [212, 26, 212], stretch: 1.1, fine: turn(SIDES, [[106, 0], [106, 26]], [0.97]), plain: turn(SIDES, [[106, 0], [106, 26]], [0.97]) },
  'hall-rim': { size: [218, 8, 218], stretch: 1.1, fine: turn(64, [[107, 0], [107, 4.5], [109, 5.5], [109, 7], [107, 8], [100, 8]], [0.97, 0.9, 1.06, 1.04, 1]), plain: turn(14, [[107, 0], [109, 7], [100, 8]], [0.97, 1.04]) },
  'great-dome': { size: [212, 106, 212], stretch: 1.1, ...two(dome) },
  /** White stone in rings, for a square that is round. */
  plaza: { size: [392, 0.14, 392], stretch: 1.5, fine: (m) => { const r = [0, 130, 142, 154, 166, 178, 187, 196]; for (let k = r.length - 1; k > 0; k--) m.at(k % 2 ? 1 : 0.9).lathe([[r[k], 0.14], [r[k - 1], 0.14]], 64); }, plain: (m) => m.at(0.95).lathe([[196, 0.14], [0, 0.14]], 40) },
  /** Broad steps from the square to the second level. The top is at z = 0, and there is a landing behind it. */
  flight: { size: [64, 30, 64], stretch: 1.3, ...two((m, rich) => { const n = rich ? 40 : 1; if (rich) for (let i = 0; i < n; i++) { const y = 30 - (i * 30) / n, z = (i * 50) / n; m.at(1.03).quad([-28, y, z + 1.25], [28, y, z + 1.25], [28, y, z], [-28, y, z]).at(0.76).quad([-28, y - 0.75, z + 1.25], [28, y - 0.75, z + 1.25], [28, y, z + 1.25], [-28, y, z + 1.25]); } else m.at(0.93).quad([-28, 0, 50], [28, 0, 50], [28, 30, 0], [-28, 30, 0]);
    m.at(1).box(-32, -1, -14, 32, 30, 0, 'bkf'); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z0 = (k * 50) / 3; m.at(1).box(s > 0 ? 28 : -32, -1, z0, s > 0 ? 32 : -28, 32.5 - k * 10, z0 + 50 / 3, 'bk'); } }) },
  span: { size: [ALONG, DECK + 1.9, WIDE + 10], stretch: 1.25, ...two(arch) },
  savion: { size: [4.6, 12, 4], stretch: 2, ...two(savion) },
  /** A round drum of marble with mouldings, for a statue. */
  pedestal: { size: [10, 8, 10], stretch: 1.6, fine: (m) => m.at(1).lathe([[5, -1], [5, 0.9], [4.4, 1.4], [4, 1.7], [3.9, 6.6], [4.3, 7], [4.6, 7.2], [4.6, 8], [0, 8]], 28, [1, 1.06, 0.9, 0.98, 0.85, 0.95, 1.06, 1]), plain: (m) => m.at(0.98).lathe([[4.9, -1], [4.6, 1.3], [3.95, 1.8], [4, 6.8], [4.6, 8], [0, 8]], 10) },
  /** One leaf of a tall gate, in panels. Hinged at x = -3. */
  'bronze-leaf': { size: [6, 17, 0.8], stretch: 1.4, ...two((m, rich) => { m.at(0.92).box(-3, 0.2, -0.25, 3, 17, 0.25); for (const s of [1, -1]) { const q = (x0: number, y0: number, x1: number, y1: number, o: number) => (s > 0 ? m.box(x0, y0, 0.25, x1, y1, o, 'k') : m.box(x0, y0, -o, x1, y1, -0.25, 'f')); if (rich) for (let j = 0; j < 4; j++) for (const x of [-2.7, 0.15]) { m.at(1.12); q(x, 0.6 + j * 4.1, x + 2.55, 4.3 + j * 4.1, 0.32); m.at(0.72); q(x + 0.3, 0.9 + j * 4.1, x + 2.25, 4 + j * 4.1, 0.34); m.at(1.2); q(x + 0.75, 1.5 + j * 4.1, x + 1.8, 3.4 + j * 4.1, 0.4); } } }) },
  /** One leaf of an arched gate, hinged at x = -3, with panels on both faces. */
  'arched-leaf': { size: [6, 16, 0.8], stretch: 1.4, ...two((m, rich) => {
    const n = rich ? 8 : 4, top = (x: number) => 10 + 6 * Math.sqrt(Math.max(0, 1 - ((3 - x) / 6) ** 2));
    for (const s of [1, -1]) { const z = s * 0.25, q = (x0: number, x1: number, y0: number, a: number, b: number, o: number) => (s > 0 ? m.quad([x0, y0, o], [x1, y0, o], [x1, b, o], [x0, a, o]) : m.quad([x1, y0, -o], [x0, y0, -o], [x0, a, -o], [x1, b, -o]));
      for (let i = 0; i < n; i++) { const a = -3 + (i * 6) / n, b = a + 6 / n; m.at(0.92); q(a, b, 0.2, top(a), top(b), 0.25); if (rich) { m.at(1.25); q(a, b, Math.max(0.2, top(a) - 1), top(a) - 0.3, top(b) - 0.3, 0.34); } }
      if (rich) for (let j = 0; j < 4; j++) for (const x of [-2.6, 0.2]) { const y = 0.7 + j * 2.35; for (const [d, o, t] of [[0, 0.3, 1.25], [0.28, 0.33, 0.62], [0.7, 0.42, 1.15]]) { m.at(t); q(x + d, x + 2.4 - d, y + d, y + 2.05 - d, y + 2.05 - d, o); } }
      if (rich) m.at(1.3).lathe([[0, 5], [0.3, 5.3], [0, 5.6]], 6, undefined, 2.5, z * 1.9);
    }
    m.at(0.8).quad([3, 0.2, 0.25], [3, 0.2, -0.25], [3, 16, -0.25], [3, 16, 0.25]).quad([-3, 0.2, -0.25], [-3, 0.2, 0.25], [-3, 10, 0.25], [-3, 10, -0.25]);
  }) },
  /** A rail of turned stone. It stands by itself. */
  balustrade: { size: [12, 3.6, 1.2], stretch: 1.4, ...two((m, rich) => { m.at(1).box(-6, 0, -0.5, 6, 0.5, 0.5, 'b').at(1.06).box(-6, 3, -0.6, 6, 3.6, 0.6); for (const x of [-5.5, 5.5]) m.at(1).box(x - 0.5, 0.5, -0.45, x + 0.5, 3, 0.45, 'bt'); const n = rich ? 11 : 5; for (let i = 0; i < n; i++) { const x = -4.6 + (i * 9.2) / (n - 1); if (rich) m.at(0.98).lathe([[0.2, 0.5], [0.33, 1.2], [0.14, 2.1], [0.24, 3]], 6, undefined, x, 0); else m.at(0.96).quad([x - 0.35, 0.5, 0], [x + 0.35, 0.5, 0], [x + 0.35, 3, 0], [x - 0.35, 3, 0]).quad([x + 0.35, 0.5, 0], [x - 0.35, 0.5, 0], [x - 0.35, 3, 0], [x + 0.35, 3, 0]); } }) },
  'steps-broad': { size: [30, 2, 5], stretch: 1.4, ...two((m) => { for (let j = 0; j < 3; j++) m.at(1.02).slab(-15, j ? (j * 2) / 3 : -0.5, 0, 15, ((j + 1) * 2) / 3, 5 - j * 1.6); }) },
  /** A forked pole to hold a man by his neck or his leg, leaned on a wall behind it at x = -1. */
  catchpole: { size: [1.6, 9, 0.8], stretch: 1.3, ...two((m, rich) => { m.at(0.9).beam([0.7, 0, 0], [-0.5, 7.6, 0], 0.16, 0.16, false).at(0.5); if (rich) for (const t of [0.15, 0.4, 0.65, 0.9]) m.beam([0.7 - 1.2 * t - 0.02, 7.6 * t, 0], [0.7 - 1.2 * t - 0.06, 7.6 * t + 0.25, 0], 0.24, 0.24); for (const s of [-1, 1]) m.at(0.7).beam([-0.5, 7.5, 0], [-0.58, 8.1, s * 0.38], 0.13, 0.13, false).beam([-0.58, 8.1, s * 0.38], [-0.7, 9, s * 0.3], 0.12, 0.12, false); }) },
};
