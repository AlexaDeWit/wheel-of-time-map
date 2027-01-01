// Mayene's own parts. The books tell of a palace of stone on the rocks by the sea, with gold and bronze at its windows and
// a ceiling inlaid with mother-of-pearl. They tell of oil, ships, fine glass and gold work, and never of a street. So the
// look is ours: a town of shipwrights and glassblowers, with glazed galleries, scallop shells, and rooms on the roof to watch the sea from.
import type { Form, Forms } from '../format';
import { Model, chance, type V } from '../model';
import { PANTILE, hipped, pitched, pitchedSize } from '../roofs';
import { parts as andor } from '../andor/parts';
import { parts as illianer } from '../illianer/parts';
import { parts as tairen } from '../tear/parts';
import { parts as rivers } from '../two-rivers/parts';
import { shipParts } from './ship-parts';

const TAU = Math.PI * 2;
const two = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** Draws one side four times round a square post. u is along the side, o out from the middle. */
const four = (draw: (at: (u: number, v: number, o: number) => V, side: number) => void) => { for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; draw((u, v, o) => [u * c + o * s, v, -u * s + o * c], q); } };

// ---------- The scallop ----------
/** A fan of ribs from (x, y), r wide each way and `high`, `out` proud of z. */
const scallop = (m: Model, x: number, y: number, r: number, high: number, z: number, out: number, rich: boolean) => {
  const n = rich ? 18 : 6, p = (i: number, k: number, o: number): V => { const a = Math.PI * (i / n), edge = rich && i % 2 ? 1.04 : 0.96; return [x + r * k * edge * Math.cos(a), y + high * k * edge * Math.sin(a), z + o]; };
  for (let i = 0; i < n; i++) { const a = rich ? (i % 2 ? out : out * 0.35) : out * 0.7, b = rich ? (i % 2 ? out * 0.35 : out) : out * 0.7; m.at(rich ? (i % 2 ? 1.1 : 0.84) : 0.97).tri([x, y, z + out * 0.6], p(i, 1, a), p(i + 1, 1, b)).at(0.75).quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 1, b), p(i, 1, a)); }
  if (rich) m.at(1.08).stone(x, y + high * 0.1, r * 0.16, high * 0.14, out * 1.25, 8);
};

// ---------- Glazed galleries ----------
const GW = 9, GH = 10, GD = 3.4, LIGHTS = 3, ROWS = 4, SILL = 2.7, HEAD = 9.2;
/** One bay of a gallery: a skin of small panes in painted wood, as on the stern of a ship. Bays meet at their posts. Its glass is apart. */
const gallery = (m: Model, rich: boolean) => {
  const w = GW / 2, z = GD, side = (s: number, draw: (u0: number, y0: number, u1: number, y1: number, tone: number) => void) => { void s; draw(0, 0, z, SILL, 0.94); draw(0, HEAD, z, GH, 1); draw(z - 0.35, SILL, z, HEAD, 1); draw(0, SILL, 0.3, HEAD, 1); if (rich) for (let j = 1; j < ROWS; j++) { const y = SILL + (j * (HEAD - SILL)) / ROWS; draw(0.3, y - 0.07, z - 0.35, y + 0.07, 1); } draw(z / 2 - 0.1, SILL, z / 2 + 0.1, HEAD, 1); };
  m.at(0.96); pane(m, -w, 0, w, SILL - 0.25, z - 0.12); m.at(1.06).box(-w, SILL - 0.25, z - 0.2, w, SILL, z + 0.18, 'klr').at(1).box(-w, HEAD, z - 0.25, w, GH, z + 0.1, 'klr');
  for (const s of [-1, 1]) m.at(1.05).box(s > 0 ? w - 0.28 : -w, 0, z - 0.2, s > 0 ? w : -w + 0.28, HEAD, z + 0.1, 'kbt');
  for (let i = 1; i < LIGHTS; i++) { const x = -w + (i * GW) / LIGHTS; m.at(1.02); if (rich) m.box(x - 0.14, SILL, z - 0.2, x + 0.14, HEAD, z + 0.02, 'kbt'); else pane(m, x - 0.14, SILL, x + 0.14, HEAD, z + 0.02); }
  if (rich) {
    for (let j = 1; j < ROWS; j++) { const y = SILL + (j * (HEAD - SILL)) / ROWS; m.at(1); pane(m, -w + 0.28, y - 0.07, w - 0.28, y + 0.07, z - 0.02); }
    for (let i = 0; i < LIGHTS; i++) { const x = -w + ((i + 0.5) * GW) / LIGHTS; m.at(1); pane(m, x - 0.06, SILL, x + 0.06, HEAD, z - 0.03); m.at(1.05).slab(x - 1.2, 0.35, z - 0.12, x + 1.2, 2.15, z - 0.02); m.at(0.85); pane(m, x - 0.95, 0.6, x + 0.95, 1.9, z + 0.0); } // panels under the sill
  }
  for (const s of [-1, 1]) side(s, (a, y0, b, y1, t) => { m.at(t * 0.95); if (s > 0) m.quad([w, y0, b], [w, y0, a], [w, y1, a], [w, y1, b]); else m.quad([-w, y0, a], [-w, y0, b], [-w, y1, b], [-w, y1, a]); });
  m.at(0.8).quad([-w, GH, z + 0.1], [w, GH, z + 0.1], [w, GH, 0], [-w, GH, 0]);
};
/** Panes that each catch the sky a little differently. */
const galleryGlass = (m: Model, rich: boolean) => {
  const w = GW / 2, z = GD - 0.14, n = rich ? LIGHTS * 2 : 1, k = rich ? ROWS : 1;
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const x0 = -w + 0.2 + (i * (GW - 0.4)) / n, y0 = SILL + (j * (HEAD - SILL)) / k; m.at(rich ? 0.6 + 0.55 * chance(i, j + 12) + 0.07 * j : 0.95); pane(m, x0, y0, x0 + (GW - 0.4) / n, y0 + (HEAD - SILL) / k, z); }
  for (const s of [-1, 1]) { const x = s * (w - 0.08); m.at(0.75); if (s > 0) m.quad([x, SILL, z], [x, SILL, 0], [x, HEAD, 0], [x, HEAD, z]); else m.quad([x, SILL, 0], [x, SILL, z], [x, HEAD, z], [x, HEAD, 0]); }
};
/** The curved underside that carries a gallery, ribbed like a ship's quarter. Its top is at y = 3. */
const galleryFoot = (m: Model, rich: boolean) => {
  const w = GW / 2, n = rich ? 6 : 2, c = (t: number): readonly [number, number] => [3 * t, GD * Math.sin((t * Math.PI) / 2) ** 0.8];
  for (let i = 0; i < n; i++) { const [y0, z0] = c(i / n), [y1, z1] = c((i + 1) / n); m.at(0.72 + 0.1 * (i % 2)).quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]); for (const s of [-1, 1]) { m.at(0.82); if (s > 0) m.quad([w, y0, 0], [w, y1, 0], [w, y1, z1], [w, y0, z0]); else m.quad([-w, y0, z0], [-w, y1, z1], [-w, y1, 0], [-w, y0, 0]); } }
  if (rich) for (const x of [-3, 0, 3]) for (let i = 0; i < n; i++) { const [y0, z0] = c(i / n), [y1, z1] = c((i + 1) / n); m.at(1.05).quad([x - 0.3, y0, z0 + 0.3], [x + 0.3, y0, z0 + 0.3], [x + 0.3, y1 - 0.15, z1 + 0.2], [x - 0.3, y1 - 0.15, z1 + 0.2]).at(0.7).quad([x + 0.3, y0, z0 + 0.3], [x + 0.3, y0, z0], [x + 0.3, y1, z1], [x + 0.3, y1 - 0.15, z1 + 0.2]).quad([x - 0.3, y0, z0], [x - 0.3, y0, z0 + 0.3], [x - 0.3, y1 - 0.15, z1 + 0.2], [x - 0.3, y1, z1]); }
  m.at(1.06).box(-w, 2.75, 0, w, 3.05, GD + 0.2, 'klr');
};
/** A lean-to of tiles over a gallery. */
const galleryRoof = (m: Model, rich: boolean) => {
  const w = GW / 2, D = GD + 0.8, H = 2, n = 6, on = (x: number, t: number, l: number): V => [x, H * (1 - t) + l, 0.05 + (D - 0.05) * t];
  if (rich) for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = k / 2, b = (k + 1) / 2, x = -w + (i * GW) / n, c = x + 0.9, e = x + GW / n; m.at(0.97 + 0.12 * (chance(i, k) - 0.5)).quad(on(x, b, 0.16), on(c, b, 0.34), on(c, a, 0.1), on(x, a, 0)).at(0.82).quad(on(c, b, 0.34), on(e, b, 0.16), on(e, a, 0), on(c, a, 0.1)).at(0.5).quad(on(x, b, -0.05), on(e, b, -0.05), on(e, b, 0.16), on(x, b, 0.16)); }
  else m.at(0.92).quad(on(-w, 1, 0.12), on(w, 1, 0.12), on(w, 0, 0), on(-w, 0, 0));
  m.at(0.5).quad(on(-w, 1, -0.05), [-w, -0.05, 0], [w, -0.05, 0], on(w, 1, -0.05));
  for (const s of [-1, 1]) { m.at(0.7); const a: V = [s * w, 0, D], b: V = [s * w, 0, 0], c: V = [s * w, H, 0]; if (s > 0) m.tri(a, b, c); else m.tri(a, c, b); }
};

// ---------- The hawk ----------
/** A hawk in flight, wings up, seen from the front: 16 wide, 10 high, its back at z = 0. */
const hawk = (m: Model, rich: boolean) => {
  const n = rich ? 11 : 4;
  for (const s of [1, -1]) {
    const q = (x: number, y: number, z: number): V => [s * x, y, z], face = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a));
    for (let i = 0; i < n; i++) { // long feathers, from the body out to the tip, each over the next
      const t = i / (n - 1), a = 0.02 + 1.02 * t, l = 4.2 + 3.1 * Math.sin(t * 1.9), x = 0.5 + 2.9 * t, y = 4.6 + 2.1 * Math.sin(t * 1.7), w = rich ? 0.62 : 1.35, z = 0.12 + 0.3 * (rich ? (i % 2) * 0.5 + 0.3 : 0.5), c = Math.cos(a - 0.25), d = Math.sin(a - 0.25);
      m.at(rich ? 0.86 + 0.14 * (i % 2) + 0.12 * t : 0.97); face(q(x + d * w, y - c * w, z), q(x + c * l + d * w * 0.3, y + d * l - c * w * 0.3, z), q(x + c * l - d * w * 0.3, y + d * l + c * w * 0.3, z), q(x - d * w, y + c * w, z));
    }
    if (rich) for (let i = 0; i < 7; i++) { const t = i / 6, x = 0.5 + 3 * t, y = 4.9 + 2.3 * Math.sin(t * 1.7), a = 0.1 + 0.9 * t, c = Math.cos(a), d = Math.sin(a), w = 0.5, l = 1.9; m.at(1.08 - 0.1 * (i % 2)); face(q(x + d * w, y - c * w, 0.55), q(x + c * l, y + d * l, 0.5), q(x + c * l - d * w, y + d * l + c * w, 0.5), q(x - d * w, y + c * w, 0.6)); }
  }
  for (let i = rich ? -3 : -1; i <= (rich ? 3 : 1); i += rich ? 1 : 2) { const a = i * (rich ? 0.15 : 0.4), w = rich ? 0.36 : 0.6, x = 3 * Math.sin(a), y = 2.9 - 2.9 * Math.cos(a); m.at(0.9 + 0.12 * Math.abs(i % 2)).quad([x - w, y, 0.3], [x + w, y, 0.3], [0.3, 3.2, 0.4], [-0.3, 3.2, 0.4]); } // the tail
  m.at(1.05).stone(0, 4.5, 1.05, 2.4, rich ? 1 : 0.6, rich ? 12 : 4, Math.PI / 2).stone(0.15, 7, 0.72, 0.85, rich ? 1.2 : 0.7, rich ? 9 : 4); if (rich) m.at(0.75).tri([0.6, 7.4, 0.9], [0.6, 6.75, 0.9], [1.5, 6.85, 0.8]);
  if (rich) for (const s of [1, -1]) m.at(0.8).slab(s * 0.6 - 0.14, 1.8, 0.3, s * 0.6 + 0.14, 2.9, 0.7).slab(s * 0.6 - 0.4, 1.6, 0.3, s * 0.6 + 0.4, 1.9, 0.9);
};
const wave = (x: number) => 0.55 * Math.sin(x * 0.55) * Math.min(1, x / 5);
const FW = 18, FH = 11;
const flag = (m: Model, rich: boolean) => { const n = rich ? 12 : 4; for (let i = 0; i < n; i++) { const a = (FW * i) / n, b = (FW * (i + 1)) / n; m.at(0.96 + 0.06 * Math.cos(a * 0.55)).quad([a, 0, wave(a) + 0.05], [b, 0, wave(b) + 0.05], [b, FH, wave(b) + 0.05], [a, FH, wave(a) + 0.05]).quad([b, 0, wave(b) - 0.05], [a, 0, wave(a) - 0.05], [a, FH, wave(a) - 0.05], [b, FH, wave(b) - 0.05]); } };
const fringe = (m: Model, rich: boolean) => {
  const n = rich ? 36 : 4, strip = (a: number, b: number, y0: number, y1: number) => m.quad([a, y0, wave(a) + 0.09], [b, y0, wave(b) + 0.09], [b, y1, wave(b) + 0.09], [a, y1, wave(a) + 0.09]).quad([b, y0, wave(b) - 0.09], [a, y0, wave(a) - 0.09], [a, y1, wave(a) - 0.09], [b, y1, wave(b) - 0.09]);
  for (let i = 0; i < n; i++) { const a = (FW * i) / n, b = (FW * (i + 1)) / n; m.at(rich ? 0.85 + 0.25 * (i % 2) : 0.97); strip(a, rich ? b - 0.08 : b, -0.9, 0.3); strip(a, rich ? b - 0.08 : b, FH - 0.3, FH + 0.3); }
  m.at(0.97); strip(FW - 0.3, FW + 0.7, 0, FH);
};
/** The hawk on a flag, bent as the cloth is. Lies over `flag`, and reads from both sides. */
const flagHawk = (m: Model, rich: boolean) => {
  const from = m.pos.length / 3, was = m.shade.length; hawk(m, rich);
  const pos = m.pos.splice(from * 3), shade = m.shade.splice(was);
  for (const s of [1, -1]) for (let t = 0; t < pos.length; t += 9) { const c: V[] = [0, 1, 2].map((k) => { const x = s * pos[t + k * 3] * 0.9 + FW / 2; return [x, pos[t + k * 3 + 1] * 0.9 + 1, wave(x) + s * (0.32 + 0.1 * pos[t + k * 3 + 2])] as V; }); m.at(shade[t / 3]).tri(c[0], c[1], c[2]); }
};

// ---------- Rooms on the roof ----------
/** A watcher's room above the roof: an opening to every side. Its floor is at y = 0, and it goes on below, through the tiles. */
const lookout = (m: Model, rich: boolean) => {
  m.at(1).box(-5, -9, -5, 5, 9.6, 5, 'bt').at(1.05).box(-5.5, 9.6, -5.5, 5.5, 10.6, 5.5);
  four((at) => {
    const q = (x0: number, y0: number, x1: number, y1: number, o: number) => m.quad(at(x0, y0, o), at(x1, y0, o), at(x1, y1, o), at(x0, y1, o));
    for (const x of [-2.1, 2.1]) { m.at(0.24); q(x - 1.15, 2.2, x + 1.15, 7.4, 5.06); if (!rich) continue; m.at(1.08); q(x - 1.55, 2, x - 1.15, 7.7, 5.2); q(x + 1.15, 2, x + 1.55, 7.7, 5.2); q(x - 1.55, 7.4, x + 1.55, 8, 5.25); q(x - 1.7, 1.6, x + 1.7, 2.2, 5.35); m.at(0.9); q(x - 0.07, 2.2, x + 0.07, 7.4, 5.12); q(x - 1.15, 4.8, x + 1.15, 4.95, 5.12); }
    if (rich) { m.at(1.06); q(-5, 0.2, 5, 0.9, 5.15); q(-5.05, 0, -4.2, 9.6, 5.12); q(4.2, 0, 5.05, 9.6, 5.12); }
  });
};
/** The top of one: a walled terrace, with a sentry's box in a corner. y = 0 is its floor. */
const lookoutTop = (m: Model, rich: boolean) => {
  four((at) => { m.at(1).quad(at(-5.4, 0, 5.4), at(5.4, 0, 5.4), at(5.4, 3, 5.4), at(-5.4, 3, 5.4)).at(0.8).quad(at(5.4, 0, 4.7), at(-5.4, 0, 4.7), at(-5.4, 3, 4.7), at(5.4, 3, 4.7)).at(1.08).quad(at(-5.6, 3, 5.6), at(5.6, 3, 5.6), at(4.5, 3.25, 4.5), at(-4.5, 3.25, 4.5)); if (rich) for (const u of [-5, 5]) { const a = (x: number, y: number) => at(u * 1 + x, y, 5.5); m.at(1.05).quad(a(-0.5, 0), a(0.5, 0), a(0.5, 3), a(-0.5, 3)); } });
  if (!rich) { m.at(0.97).lathe([[1.9, 0], [1.9, 8.2], [2.3, 9], [1.2, 11], [0, 12.9]], 6, [0.97, 0.9, 1.02, 1.02], -2.9, -2.9); return; }
  m.at(1).lathe([[1.9, 0], [1.9, 8.2], [2.3, 8.6], [2.3, 9.1], [1.8, 10.4], [0.8, 11.3], [0.25, 11.6], [0.35, 12.1], [0, 12.9]], 12, [0.97, 0.85, 1.07, 1, 1.03, 1.05, 0.9, 1.1], -2.9, -2.9);
  for (let i = 0; i < 4; i++) { const a = i * (Math.PI / 2) + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): V => [-2.9 + 1.95 * c + u * s, v, -2.9 + 1.95 * s - u * c]; m.at(0.25).quad(at(-0.5, 4.4), at(0.5, 4.4), at(0.5, 7.2), at(-0.5, 7.2)); }
};

// ---------- The palace ----------
const WW = 7, WH = 13;
/** The bars of a tall window with a round head, in gilded bronze. Nothing is behind them. */
const sash = (m: Model, rich: boolean) => {
  const w = WW / 2, spring = WH - w, z = 0.35, n = rich ? 8 : 4, A = (i: number, r: number, o: number): V => [r * Math.cos((i / n) * Math.PI), spring + r * Math.sin((i / n) * Math.PI), o], both = (x0: number, y0: number, x1: number, y1: number) => (rich ? m.box(x0, y0, -0.1, x1, y1, z, 'bt') : (pane(m, x0, y0, x1, y1, z), m.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z])));
  m.at(1.08); for (const s of [-1, 1]) both(s > 0 ? w - 0.35 : -w, 0, s > 0 ? w : -w + 0.35, spring); both(-w, 0, w, 0.4); both(-w, spring - 0.18, w, spring + 0.18); both(-0.16, 0.4, 0.16, spring);
  for (let i = 0; i < n; i++) { const a = A(i, w, z), b = A(i + 1, w, z), c = A(i + 1, w - 0.35, z), d = A(i, w - 0.35, z); m.at(1.08).quad(a, b, c, d).quad(d, c, b, a); }
  if (!rich) return;
  m.at(0.95); for (const x of [-w / 2, w / 2]) both(x - 0.07, 0.4, x + 0.07, spring); for (let j = 1; j < 5; j++) both(-w, 0.4 + (j * (spring - 0.4)) / 5 - 0.06, w, 0.4 + (j * (spring - 0.4)) / 5 + 0.06);
  for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; m.beam([0.5 * Math.cos(a), spring + 0.5 * Math.sin(a), 0.12], [(w - 0.3) * Math.cos(a), spring + (w - 0.3) * Math.sin(a), 0.12], 0.13, 0.13, false); }
};
/** Dark glass for a window in a wall that has no room behind it. */
const sashPane = (m: Model, rich: boolean) => {
  const w = WW / 2, spring = WH - w, n = rich ? 8 : 4, nx = rich ? 4 : 1, ny = rich ? 5 : 1;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { m.at(rich ? 0.6 + 0.5 * chance(i, j + 40) : 0.85); pane(m, -w + (i * WW) / nx, (j * spring) / ny, -w + ((i + 1) * WW) / nx, ((j + 1) * spring) / ny, 0.06); }
  for (let i = 0; i < n; i++) m.at(rich ? 0.65 + 0.4 * chance(i, 44) : 0.85).tri([0, spring, 0.06], [w * Math.cos((i / n) * Math.PI), spring + w * Math.sin((i / n) * Math.PI), 0.06], [w * Math.cos(((i + 1) / n) * Math.PI), spring + w * Math.sin(((i + 1) / n) * Math.PI), 0.06]);
};
/** Cut stone round such a window, with a great scallop over it. The opening is 7 by 13, its foot 1.2 above y = 0. */
const shellFrame = (blind: boolean) => (m: Model, rich: boolean) => {
  const w = WW / 2, y0 = 1.2, spring = y0 + WH - w, n = rich ? 10 : 4, top = y0 + WH + 1;
  for (const s of [-1, 1]) { const a = s > 0 ? w : -w - 1.5, b = a + 1.5; m.at(1).slab(a, 0, 0, b, spring + 0.2, 0.7); if (rich) m.at(1.08).slab(a - 0.2, spring - 0.3, 0, b + 0.2, spring + 0.5, 0.95).slab(a - 0.2, 0, 0, b + 0.2, 0.9, 0.9).at(0.88).slab(a + 0.45, 1.6, 0.7, b - 0.45, spring - 1, 0.78); }
  m.at(1.06).slab(-w - 2, y0 - 0.7, 0, w + 2, y0, 1.1);
  for (let i = 0; i < n; i++) { const p = (k: number, r: number): V => [r * Math.cos((k / n) * Math.PI), spring + r * Math.sin((k / n) * Math.PI), 0.65], q = (k: number): V => { const c = Math.cos((k / n) * Math.PI), d = Math.sin((k / n) * Math.PI), e = Math.min((w + 1.5) / Math.max(0.001, Math.abs(c)), (top - spring) / Math.max(0.001, d)); return [e * c, spring + e * d, 0.65]; }; m.at(1).quad(p(i, w), q(i), q(i + 1), p(i + 1, w)).at(0.72).quad(p(i + 1, w), [p(i + 1, w)[0], p(i + 1, w)[1], 0], [p(i, w)[0], p(i, w)[1], 0], p(i, w)); }
  if (blind) { m.at(0.17); pane(m, -w, y0, w, spring, 0.05); for (let i = 0; i < n; i++) m.tri([0, spring, 0.05], [w * Math.cos((i / n) * Math.PI), spring + w * Math.sin((i / n) * Math.PI), 0.05], [w * Math.cos(((i + 1) / n) * Math.PI), spring + w * Math.sin(((i + 1) / n) * Math.PI), 0.05]); }
  m.at(1.08).slab(-w - 2, top, 0, w + 2, top + 0.6, 1.2); scallop(m, 0, top + 0.6, w + 0.4, 3.4, 0, 0.75, rich);
};
/** Ornamental iron over a window: scrolls that swell outward, and a shell of bars at the head. */
const scrolls = (m: Model, rich: boolean) => {
  const w = 3.9, H = 12.4, z = (y: number) => 0.7 + 0.9 * Math.sin(Math.PI * Math.min(1, y / 6));
  for (let i = -3; i <= 3; i++) { const x = (i * w) / 3, k = rich ? 6 : 2; for (let j = 0; j < k; j++) m.at(0.95).beam([x, (H * j) / k, z((H * j) / k)], [x, (H * (j + 1)) / k, z((H * (j + 1)) / k)], 0.17, 0.17, false); }
  for (const y of [0.3, 4.2, 8.2, 12.2]) m.at(1.1).beam([-w, y, z(y) + 0.06], [w, y, z(y) + 0.06], 0.22, 0.14);
  if (!rich) return;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) for (const s of [1, -1]) { // paired curls between the bars
    const cx = -w + ((i + 0.5) * w) / 3, cy = 2.3 + j * 4 + s * 0.9; let p: V | null = null;
    for (let k = 0; k <= 7; k++) { const a = (k / 7) * 4.6 * s + (i % 2 ? Math.PI : 0), r = 0.58 * (1 - k / 10), q: V = [cx + r * Math.cos(a), cy + r * 1.3 * Math.sin(a), z(cy) + 0.04]; if (p) m.at(1.05).beam(p, q, 0.11, 0.09, false); p = q; }
  }
};
/** A flat pillar laid on a wall, as high as two floors. */
const pilaster = (m: Model, rich: boolean) => { m.at(1).slab(-1.5, 0, 0, 1.5, 36, 0.8); if (rich) { m.at(1.06).slab(-1.9, 0, 0, 1.9, 2.2, 1.15).slab(-1.7, 2.2, 0, 1.7, 2.8, 1).at(1.08).slab(-1.8, 34.9, 0, 1.8, 36, 1.3); for (const x of [-0.8, 0, 0.8]) m.at(0.76).slab(x - 0.16, 4, 0.8, x + 0.16, 31, 0.84); scallop(m, 0, 32.2, 1.6, 2.5, 0.75, 0.5, true); } else m.at(1.05).slab(-1.9, 0, 0, 1.9, 2.4, 1).slab(-1.8, 33, 0, 1.8, 36, 1.1); };
/** One bay of the feast hall's ceiling: planks on ribs, like a ship's hull upside down. Seen from below. y = 0 is where it starts from the walls. */
const HALL = 44, RISE = 16, BAY = 12;
const vault = (m: Model, rich: boolean) => {
  const n = rich ? 20 : 8, p = (i: number): readonly [number, number] => { const a = Math.PI * (i / n); return [-(HALL / 2) * Math.cos(a), RISE * Math.sin(a) ** 0.78]; }, w = BAY / 2;
  for (let i = 0; i < n; i++) { const [z0, y0] = p(i), [z1, y1] = p(i + 1); m.at(rich ? 0.88 + 0.16 * chance(i, 51) : 0.96).quad([w, y0, z0], [w, y1, z1], [-w, y1, z1], [-w, y0, z0]); }
  const k = rich ? 12 : 4, r = (i: number, d: number): readonly [number, number] => { const a = Math.PI * (i / k); return [-(HALL / 2 - d) * Math.cos(a), (RISE - d) * Math.max(0, Math.sin(a)) ** 0.78]; };
  for (let i = 0; i < k; i++) { const [z0, y0] = r(i, 1.3), [z1, y1] = r(i + 1, 1.3), [Z0, Y0] = r(i, 0), [Z1, Y1] = r(i + 1, 0); m.at(1.12).quad([-0.6, y0, z0], [-0.6, y1, z1], [0.6, y1, z1], [0.6, y0, z0]).at(0.8).quad([0.6, y0, z0], [0.6, y1, z1], [0.6, Y1, Z1], [0.6, Y0, Z0]).quad([-0.6, y1, z1], [-0.6, y0, z0], [-0.6, Y0, Z0], [-0.6, Y1, Z1]); }
  m.at(1.05).box(-w, RISE - 1.5, -0.7, w, RISE - 0.2, 0.7, 'tlr');
};
const HEARTH = 24;
/** A hearth that a dozen men could stand in, under a hood carved as a shell. Its back is at z = 0. */
const hearth = (m: Model, rich: boolean) => {
  const w = HEARTH / 2;
  m.at(0.16); pane(m, -w + 3, 0, w - 3, 9, 0.1);
  for (const s of [-1, 1]) { const a = s > 0 ? w - 3 : -w, b = a + 3; m.at(1).slab(a, 0, 0, b, 9, 5); if (rich) m.at(1.07).slab(a - 0.25, 0, 0, b + 0.25, 1.1, 5.4).slab(a - 0.25, 8, 0, b + 0.25, 9, 5.5).at(0.85).slab(a + 0.6, 2, 5, b - 0.6, 7.2, 5.12); }
  m.at(1.05).box(-w - 0.5, 9, 0, w + 0.5, 11, 5.8, 'k').at(0.95).quad([-w, 11, 5], [w, 11, 5], [w - 4, 19, 1.2], [-w + 4, 19, 1.2]).at(0.82).tri([w, 11, 5], [w, 11, 0], [w - 4, 19, 1.2]).tri([-w, 11, 0], [-w, 11, 5], [-w + 4, 19, 1.2]).tri([w, 11, 0], [w - 4, 19, 0], [w - 4, 19, 1.2]).tri([-w, 11, 0], [-w + 4, 19, 1.2], [-w + 4, 19, 0]);
  if (!rich) return;
  const n = 14; for (let i = 0; i < n; i++) { const a = Math.PI * (i / n), b = Math.PI * ((i + 1) / n), on = (c: number, o: number): V => { const y = 11.3 + 6.4 * Math.sin(c); return [7 * Math.cos(c), y, 5 - ((y - 11) * 3.8) / 8 + o]; }; m.at(i % 2 ? 1.12 : 0.86).tri([0, 11.3, 5.15], on(a, i % 2 ? 0.7 : 0.2), on(b, i % 2 ? 0.2 : 0.7)); }
  for (let i = 0; i < 5; i++) m.at(0.45).box(-7 + i * 3.1, 0.1, 1.2, -5 + i * 3.1, 1, 3.9, 'b');
  for (let i = 0; i < 12; i++) m.at(0.3 + 0.1 * chance(i, 55)).slab(-8.8 + (i % 6) * 2.95, 1 + Math.floor(i / 6) * 3.6, 0.1, -6.2 + (i % 6) * 2.95, 4.2 + Math.floor(i / 6) * 3.6, 0.3);
};
/** The stack that such a hearth needs, from the ground, as one sees it outside. */
const greatStack = (m: Model, rich: boolean) => {
  m.at(1).box(-9, -1, -3.5, 9, 30, 3.5, 'bt').at(0.97).quad([-9, 30, 3.5], [9, 30, 3.5], [5.5, 38, 3], [-5.5, 38, 3]).quad([9, 30, -3.5], [-9, 30, -3.5], [-5.5, 38, -3], [5.5, 38, -3]).quad([9, 30, 3.5], [9, 30, -3.5], [5.5, 38, -3], [5.5, 38, 3]).quad([-9, 30, -3.5], [-9, 30, 3.5], [-5.5, 38, 3], [-5.5, 38, -3]);
  m.at(1).box(-5.5, 38, -3, 5.5, 62, 3, 'bt').at(1.07).box(-6.3, 60, -3.8, 6.3, 62, 3.8).at(0.3).box(-4.6, 62, -2, 4.6, 62.1, 2, 'b');
  if (rich) { m.at(1.06).box(-9.5, 28.8, -4, 9.5, 30, 4).box(-5.9, 38, -3.4, 5.9, 39, 3.4); for (const x of [-3.6, 0, 3.6]) m.at(0.95).lathe([[1.1, 62], [0.9, 65.5], [1.15, 65.7], [1.1, 66], [0.8, 66]], 9, [1, 0.9, 1.1, 0.4], x, 0); for (const s of [1, -1]) m.at(0.82).quad([-3.6, 42, s * 3.05], [s > 0 ? 3.6 : -3.6, s > 0 ? 42 : 57, s * 3.05], [3.6, 57, s * 3.05], [s > 0 ? -3.6 : 3.6, s > 0 ? 57 : 42, s * 3.05]); } else m.at(0.85).box(-4.6, 62, -1, 4.6, 65.6, 1, 'b');
};
/** The room at the top of the sea tower where the lamp burns: bars and a cap of bronze. y = 0 is its floor. */
const beacon = (m: Model, rich: boolean) => {
  const n = rich ? 16 : 6, R = 5.6; m.lathe([[7.4, -0.5], [7.4, 0.3], [0, 0.3]], n, [1, 0.8]);
  for (let i = 0; i < 8; i += rich ? 1 : 2) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a), b = ((i + 1) / 8) * TAU; m.at(1).beam([R * c, 0, R * s], [R * c, 11, R * s], 0.5, 0.5, false); if (rich) for (const y of [3.6, 7.2]) m.at(0.95).beam([R * c, y, R * s], [R * Math.cos(b), y, R * Math.sin(b)], 0.18, 0.18, false); if (rich) m.at(0.95).beam([7.1 * c, 3, 7.1 * s], [7.1 * Math.cos(b), 3, 7.1 * Math.sin(b)], 0.25, 0.25, false); if (rich) m.beam([7.1 * c, 0, 7.1 * s], [7.1 * c, 3, 7.1 * s], 0.2, 0.2, false); }
  if (!rich) { m.lathe([[0, 10.9], [6.6, 11.3], [3.6, 16.2], [0, 19.8]], 7, [0.6, 1, 1.05]); return; }
  m.lathe([[0, 10.9], [6.3, 10.9], [6.7, 11.6], [6, 12], [5.5, 14], [3.6, 16.2], [1.3, 17.4], [0.7, 18.4], [1, 19], [0, 19.8]], n, [0.5, 1.08, 0.9, 1, 1.05, 1.08, 0.9, 1.1, 1.1]);
};

// ---------- Inside ----------
const CW = 12;
/** Coffers of a ceiling, seen from below. What is inlaid in them is apart, one part for each colour of the shell. */
const coffer = (m: Model) => { const w = CW / 2, down = (x0: number, z0: number, x1: number, z1: number, y: number) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); m.at(0.8); down(-w, -w, w, w, 0.5); m.at(1.05); const t = 0.55; for (const [a, b] of [[-w, -w + t], [-t / 2, t / 2], [w - t, w]] as const) m.box(a, 0, -w, b, 0.5, w, 'tfk').box(-w, 0.01, a, w, 0.5, b, 'tlr'); };
const cofferFar = (m: Model) => { const w = CW * 1.5, down = (x0: number, z0: number, x1: number, z1: number, y: number) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); m.at(0.8); down(-w, -w, w, w, 0.5); m.at(1.02); for (let i = 0; i <= 6; i++) { const c = -w + i * 6, a = Math.max(-w, c - 0.45), b = Math.min(w, c + 0.45); down(a, -w, b, w, 0); down(-w, a, w, b, 0.01); } };
const inlay = (kind: number) => (m: Model) => {
  for (const cx of [-3, 3]) for (const cz of [-3, 3]) { const n = 20; for (let i = 0; i < n; i++) { if (kind < 2 && i % 2 !== kind) continue; const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, r0 = kind === 2 ? 0 : 0.75, r1 = kind === 2 ? 0.7 : 2.15, p = (r: number, c: number): V => [cx + r * Math.cos(c), 0.45 - 0.05 * kind, cz + r * Math.sin(c)]; m.at(0.9 + 0.3 * chance(i, kind + 60)); if (kind === 2) { m.tri(p(0, 0), p(r1, a), p(r1, b)); continue; } m.quad(p(r0, a), p(r1, a), p(r1, b), p(r0, b)); } }
};
/** Cloth looped along the top of a wall. */
const drape = (m: Model, rich: boolean) => {
  const w = CW / 2, n = rich ? 16 : 4, k = rich ? 6 : 1, p = (i: number, j: number): V => { const x = -w + (CW * i) / n, sag = Math.sin(((i % (n / 2)) / (n / 2)) * Math.PI), t = j / k; return [x, 5.4 - t * (1.5 + 3.2 * sag), 0.25 + (rich ? 0.5 * Math.sin(t * Math.PI * 2.5) ** 2 * (0.3 + sag) : 0.3 * t)]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) m.at(rich ? 0.9 + 0.2 * ((j + 1) % 2) : 1).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j));
};
const bedstead = (m: Model, rich: boolean) => { for (const x of [-3.6, 3.6]) for (const z of [-4.4, 4.4]) m.at(1.05).lathe(rich ? [[0.35, 0], [0.35, 2], [0.2, 2.4], [0.28, 4.5], [0.18, 8], [0.4, 8.5], [0, 9.3]] : [[0.3, 0], [0.22, 8], [0, 9.3]], rich ? 10 : 3, undefined, x, z); for (const z of [-4.4, 4.4]) m.at(0.9).box(-3.6, 1, z - 0.15, 3.6, z < 0 ? 5 : 2.4, z + 0.15, 'b'); for (const x of [-3.6, 3.6]) m.box(x - 0.12, 1, -4.4, x + 0.12, 1.7, 4.4); };
const bedding = (m: Model, rich: boolean) => { m.at(1).box(-3.5, 1.3, -4.2, 3.5, 2.7, 4.2, 'b'); if (rich) { m.at(1.08).box(-3.55, 2.7, -1.6, 3.55, 2.95, 4.25, 'b'); for (const x of [-1.7, 1.7]) m.at(1.15).box(x - 1.45, 2.7, -4, x + 1.45, 3.5, -2.1, 'b'); } };
const rug = (m: Model, rich: boolean) => { m.at(0.9).box(-6, 0, -4, 6, 0.08, 4, 'b'); if (!rich) return; const lay = (x0: number, z0: number, x1: number, z1: number, y: number) => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]); m.at(1.25); lay(-5.5, -3.5, 5.5, 3.5, 0.1); m.at(0.75); lay(-5, -3, 5, 3, 0.12); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) m.at((i + j) % 2 ? 1.4 : 1.1).quad([i * 1.9 - 0.85, 0.14, j * 1.9], [i * 1.9, 0.14, j * 1.9 + 0.85], [i * 1.9 + 0.85, 0.14, j * 1.9], [i * 1.9, 0.14, j * 1.9 - 0.85]); };
const lampRing = (m: Model, rich: boolean) => { const n = rich ? 24 : 6; m.lathe([[3.6, 0], [4, 0], [4, 0.5], [3.6, 0.5], [3.6, 0]], n, [0.7, 1.1, 1.05, 0.9]); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.at(0.8).beam([3.8 * Math.cos(a), 0.5, 3.8 * Math.sin(a)], [0, 7, 0], 0.13, 0.13, false); } m.beam([0, 6.9, 0], [0, 10, 0], 0.16); if (rich) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.at(1.05).lathe([[0.1, 0.5], [0.45, 0.8], [0.5, 1.05], [0, 1]], 6, undefined, 3.8 * Math.cos(a), 3.8 * Math.sin(a)); } };
const lampFlames = (m: Model, rich: boolean) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.at(1.1).lathe([[0.2, 1], [0.24, 1.35], [0, 1.95]], rich ? 6 : 3, undefined, 3.8 * Math.cos(a), 3.8 * Math.sin(a)); } };
/** Vases, flasks and bowls blown in one window's worth of shelves. */
const glassware = (m: Model, rich: boolean) => { for (let i = 0; i < 9; i++) { const x = -3.2 + (i % 5) * 1.6 + (i > 4 ? 0.8 : 0), y = i > 4 ? 2.3 : 0, h = 0.9 + 0.7 * chance(i, 70), r = 0.28 + 0.2 * chance(i, 71); m.at(0.85 + 0.5 * chance(i, 72)).lathe(rich ? [[r * 0.6, y], [r, y + h * 0.35], [r * 0.35, y + h * 0.75], [r * 0.55, y + h], [0, y + h * 0.9]] : [[r, y], [r * 0.6, y + h], [0, y + h]], rich ? 10 : 3, undefined, x, 0.7); } };

// ---------- Rock and sea ----------
/** A stretch of the headland's side: blocks that step down and out into the water. Solid behind. */
const crag = (m: Model, n: number, rows: number) => {
  const p = (i: number, j: number): V => { const t = j / rows, u = i / n, end = i === 0 || i === n ? 0 : 1, k = Math.floor(u * 7), step = chance(k, 3) * 5 + chance(Math.floor(u * 15), 4) * 2.2; return [-15 + 30 * u + end * 0.7 * (chance(i, j + 7) - 0.5), 20 * t - 1.5, Math.max(0, (1 - t ** 1.7) * (6.5 + step * end) + end * 1.3 * (chance(i, Math.floor(j / 2) * 2 + 9) - 0.5))]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); m.at((rows > 4 ? 0.84 + 0.26 * chance(Math.floor(i / 2), j) : 0.97) * (j === 0 ? 0.85 : 1)); m.tri(a, b, c).tri(a, c, d); }
  for (let i = 0; i < n; i++) m.at(1.05).quad(p(i, rows), p(i + 1, rows), [p(i + 1, rows)[0], 18.5, -2], [p(i, rows)[0], 18.5, -2]);
};
/** Broken water along the foot of the rocks. */
const surf = (m: Model, rich: boolean) => { const n = rich ? 26 : 8; for (let k = 0; k < 3; k += rich ? 1 : 2) for (let i = 0; i < n; i++) { if (rich && chance(i, k + 80) < 0.22 * k) continue; const x = (t: number) => -15 + (30 * t) / n, z = (t: number, o: number) => 1.5 + k * 2.6 + o + 1.1 * Math.sin(t * 0.9 + k * 2) + 0.5 * Math.sin(t * 2.3 + k), w = (t: number) => (rich ? 0.35 + 0.8 * chance(t, k + 81) : 1.1); m.at(1.05).quad([x(i), 0.12, z(i, w(i))], [x(i + 1), 0.12, z(i + 1, w(i + 1))], [x(i + 1), 0.3, z(i + 1, -w(i + 1) * 0.6)], [x(i), 0.3, z(i, -w(i) * 0.6)]); } };

const pick = (from: Forms, ...names: string[]): Forms => Object.fromEntries(names.map((n) => { if (!from[n]) throw new Error(`no ${n}`); return [n, from[n]]; }));
/** The same part several times over, for walls so long that single bays would be too many to draw. */
const copies = (m: Model, draw: (m: Model) => void, at: readonly (readonly [number, number])[]) => { const one = new Model(); draw(one); for (const [x, z] of at) { m.pos.push(...one.pos.map((v, i) => v + (i % 3 === 0 ? x : i % 3 === 2 ? z : 0))); m.shade.push(...one.shade); } };
const run = ({ size, stretch, fine, plain, keep }: Form, n: number): Form => { const at = Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * size[0], 0] as const); return { size: [size[0] * n, size[1], size[2]], stretch, keep, fine: (m) => copies(m, fine, at), plain: plain === 'bare' ? plain : (m) => copies(m, plain, at) }; };
const NINE = [-CW, 0, CW].flatMap((x) => [-CW, 0, CW].map((z) => [x, z] as const));
/** A whole ceiling of three coffers by three. */
const nine = (draw: (m: Model) => void, plain: (m: Model) => void): Form => ({ size: [CW * 3, 0.5, CW * 3], stretch: 1.3, keep: 0.6, fine: (m) => copies(m, draw, NINE), plain });
/** From afar each rosette is a square patch, of the area that its colour has. */
const patches = (kind: number) => (m: Model) => { const r = [1.2, 1.2, 0.55][kind], y = 0.45 - 0.05 * kind; m.at(1.05); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = -15 + i * 6, z = -15 + j * 6; m.quad([x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]); } };
/** A long table with a bench on either side, laid for a feast. */
const board = (m: Model, rich: boolean) => {
  m.at(1).box(-5, 2.6, -1.9, 5, 2.85, 1.9); for (const x of [-4, 4]) m.at(0.8).box(x - 0.2, 0, -1.5, x + 0.2, 2.6, 1.5, 'bt'); for (const s of [-1, 1]) { m.at(0.95).box(-4.7, 1.45, s * 3.3 - 0.5, 4.7, 1.65, s * 3.3 + 0.5); if (rich) for (const x of [-3.8, 3.8]) m.at(0.75).box(x - 0.15, 0, s * 3.3 - 0.4, x + 0.15, 1.45, s * 3.3 + 0.4, 'bt'); }
  if (rich) for (let i = 0; i < 8; i++) { const x = -4.3 + i * 1.23; for (const s of [-1, 1]) m.at(1.35).lathe([[0.42, 2.86], [0.46, 2.95], [0, 2.9]], 8, [1.1, 0.8], x, s * 1.3).at(0.7).lathe([[0.14, 2.86], [0.18, 3.3], [0, 3.1]], 6, undefined, x + 0.55, s * 0.95); if (i % 3 === 1) m.at(1.2).lathe([[0.5, 2.86], [0.8, 3.2], [0.4, 3.5], [0, 3.6]], 8, undefined, x, 0); }
};
const tile = pitched(PANTILE, pitchedSize(9, 30, 11)), hallTile = pitched(PANTILE, pitchedSize(15, 52, 18)), low = pitched(PANTILE, pitchedSize(9, 20, 7));
export const parts: Forms = {
  ...pick(illianer, 'course', 'cornice', 'quoins', 'balustrade', 'flight', 'quay', 'mooring', 'shaft', 'shaft-broken', 'tower-ring', 'pole', 'jar', 'hoist', 'barn-door'),
  ...pick(tairen, 'fieldstone', 'footing'), ...pick(rivers, 'window-small'),
  ...pick(andor, 'leafy-crown', 'basin', 'water', 'fountain-bowls', 'fountain-falls', 'hedge'),
  ...shipParts,

  // ---------- Roofs ----------
  'hip-tile': hipped(PANTILE, [40, 13, 32]), 'hip-wide': hipped(PANTILE, [70, 15, 42]), 'hip-great': hipped(PANTILE, [130, 17, 50]),
  tile: tile.bay, 'tile-end': tile.end, 'hall-tile': hallTile.bay, 'hall-tile-end': hallTile.end, low: low.bay, 'low-end': low.end,
  /** A stack with a little pitched hood, so that wind off the sea does not blow down it. */
  chimney: { size: [3.6, 10, 3], stretch: [1.4, 2.4, 1.4], ...two((m, rich) => { m.at(1).box(-1.5, 0, -1.2, 1.5, 8, 1.2, 'bt').at(1.06).box(-1.8, 7.3, -1.5, 1.8, 7.9, 1.5); m.at(0.3).box(-1.2, 7.9, -0.9, 1.2, 9, 0.9, 'bt'); if (rich) for (const x of [-1.3, 1.3]) for (const z of [-1, 1]) m.at(1).box(x - 0.2, 7.9, z - 0.2, x + 0.2, 9, z + 0.2, 'bt'); for (const s of [1, -1]) { m.at(1.02); const a: V = [-1.8, 9, s * 1.5], b: V = [1.8, 9, s * 1.5], c: V = [1.8, 10, 0], d: V = [-1.8, 10, 0]; if (s > 0) m.quad(a, b, c, d); else m.quad(b, a, d, c); } m.at(0.9).tri([1.8, 9, 1.5], [1.8, 9, -1.5], [1.8, 10, 0]).tri([-1.8, 9, -1.5], [-1.8, 9, 1.5], [-1.8, 10, 0]); }) },
  lookout: { size: [11, 19.6, 11], stretch: 1.4, keep: 0.6, ...two(lookout) }, 'lookout-top': { size: [11.2, 12.9, 11.2], stretch: 1.4, ...two(lookoutTop) },

  // ---------- Fronts ----------
  gallery: { size: [GW, GH, GD], stretch: [1.4, 1.3, 1.35], keep: 0.35, ...two(gallery) }, 'gallery-glass': { size: [GW, GH, GD], stretch: [1.4, 1.3, 1.35], keep: 0.35, ...two(galleryGlass) },
  'gallery-foot': { size: [GW, 3, GD], stretch: [1.4, 1.4, 1.35], ...two(galleryFoot) }, 'gallery-roof': { size: [GW, 2, GD + 0.8], stretch: [1.4, 1.5, 1.35], ...two(galleryRoof) },
  /** A scallop cut in stone, to go over a door. */
  shell: { size: [6, 3.2, 0.8], stretch: 1.6, ...two((m, rich) => { m.at(1.06).slab(-3, 0, 0, 3, 0.4, 0.8); scallop(m, 0, 0.4, 2.6, 2.8, 0, 0.7, rich); }) },
  /** A window of small panes, its frame and plain boarded shutters in one paint. y = 0 is the underside of the sill. */
  window: {
    size: [6.4, 6.4, 0.6], stretch: [1.4, 1.5, 1.4],
    fine: (m) => { m.at(0.2); pane(m, -1.4, 0.4, 1.4, 6, 0.06); m.at(1.08).slab(-1.75, 0, 0, 1.75, 0.4, 0.6).slab(-1.65, 0.4, 0, -1.4, 6.4, 0.35).slab(1.4, 0.4, 0, 1.65, 6.4, 0.35).slab(-1.4, 6, 0, 1.4, 6.4, 0.35).slab(-0.1, 0.4, 0, 0.1, 6, 0.24); for (const x of [-0.72, 0.72]) pane(m, x - 0.05, 0.4, x + 0.05, 6, 0.16); for (let j = 1; j < 5; j++) pane(m, -1.4, 0.4 + j * 1.12 - 0.05, 1.4, 0.4 + j * 1.12 + 0.05, 0.16); for (const s of [-1, 1]) { const a = s > 0 ? 1.72 : -3.1, b = a + 1.38; for (let i = 0; i < 3; i++) m.at(0.9 + 0.08 * (i % 2)).slab(a + i * 0.46, 0.5, 0, a + i * 0.46 + 0.43, 6.2, 0.16); for (const y of [1.2, 5]) m.at(1.05).slab(a, y, 0.1, b, y + 0.35, 0.26); m.at(0.25).stone((a + b) / 2, 3.5, 0.28, 0.28, 0.2, 8); } },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.95).slab(s > 0 ? 1.72 : -3.1, 0.5, 0, s > 0 ? 3.1 : -1.72, 6.2, 0.16); m.at(1).slab(-1.7, 0, 0, 1.7, 6.4, 0.16).at(0.42); pane(m, -1.4, 0.4, 1.4, 6, 0.24); },
  },
  doorway: { size: [7, 9.8, 1], stretch: [1.4, 1.35, 1.4], ...two((m, rich) => { m.at(0.2); pane(m, -2.3, 0, 2.3, 8.6, 0.05); for (const s of [-1, 1]) { const a = s > 0 ? 2.3 : -3.3; m.at(1).slab(a, 0, 0, a + 1, 8.6, 0.7); if (rich) m.at(1.07).slab(a - 0.12, 0, 0, a + 1.12, 1, 0.9).slab(a - 0.12, 7.9, 0, a + 1.12, 8.6, 0.9); } m.at(1.05).slab(-3.5, 8.6, 0, 3.5, 9.8, 1); }) },
  /** A pair of panelled doors with panes above them. */
  door: { size: [4.6, 8.6, 0.5], stretch: [1.5, 1.4, 1.4], ...two((m, rich) => { m.at(0.92).slab(-2.3, 0, 0, 2.3, 6.7, 0.16).at(0.3); pane(m, -2.3, 6.7, 2.3, 8.6, 0.14); m.at(1.05).slab(-2.3, 6.5, 0, 2.3, 6.9, 0.4); if (!rich) return; for (const s of [-1, 1]) for (const [y0, y1] of [[0.5, 2.4], [2.9, 6]] as const) m.at(1.06).slab(s > 0 ? 0.35 : -1.95, y0, 0.16, s > 0 ? 1.95 : -0.35, y1, 0.3).at(0.8).slab(s > 0 ? 0.65 : -1.65, y0 + 0.3, 0.3, s > 0 ? 1.65 : -0.65, y1 - 0.3, 0.34); m.at(0.45).slab(-0.06, 0, 0.16, 0.06, 6.5, 0.2); for (const x of [-1.15, 0, 1.15]) m.at(1).slab(x - 0.07, 6.9, 0.1, x + 0.07, 8.6, 0.28); }) },
  /** A shop's wide window, with its counter and shelves. Glass goes in it: `glassware`. */
  shopfront: { size: [11, 8.4, 1.6], stretch: [1.5, 1.25, 1.3], ...two((m, rich) => { m.at(0.16); pane(m, -5.1, 2.4, 5.1, 7.5, 0.06); m.at(0.95).slab(-5.5, 0, 0, 5.5, 2.1, 0.9).at(1.07).slab(-5.5, 2.1, 0, 5.5, 2.45, 1.6).slab(-5.5, 7.5, 0, 5.5, 8.4, 1.1); for (const x of [-5.5, 5.05]) m.at(1).slab(x, 2.4, 0, x + 0.45, 7.5, 0.9); if (!rich) return; m.at(0.7).slab(-5.05, 4.55, 0.06, 5.05, 4.72, 1); for (let i = 1; i < 6; i++) m.at(1).slab(-5.1 + i * 1.7 - 0.07, 2.45, 0.85, -5.1 + i * 1.7 + 0.07, 7.5, 0.98); for (let i = 0; i < 4; i++) m.at(1.06).slab(-5.1 + i * 2.6, 0.4, 0.9, -2.8 + i * 2.6, 1.7, 1); }) },
  glassware: { size: [7.4, 4, 1.4], stretch: 1.5, ...two(glassware) },

  // ---------- The hawk ----------
  hawk: { size: [16, 10.4, 1.3], stretch: 2.4, keep: 0.5, ...two(hawk) },
  flag: { size: [FW, FH, 1.2], stretch: 1.6, ...two(flag) }, 'flag-hawk': { size: [FW, FH, 1.4], stretch: 1.6, keep: 0.5, ...two(flagHawk) }, 'flag-fringe': { size: [FW + 1, FH + 1, 1.3], stretch: 1.6, keep: 0.5, ...two(fringe) },

  // ---------- The palace ----------
  sash: { size: [WW, WH, 0.5], stretch: 1.5, keep: 0.4, ...two(sash) }, 'sash-pane': { size: [WW, WH, 0.1], stretch: 1.5, keep: 0.4, ...two(sashPane) },
  'shell-frame': { size: [11, 19, 1.3], stretch: 1.5, ...two(shellFrame(false)) }, 'shell-frame-blind': { size: [11, 19, 1.3], stretch: 1.5, ...two(shellFrame(true)) }, scrolls: { size: [8, 12.4, 1.8], stretch: 1.4, keep: 0.25, ...two(scrolls) },
  pilaster: { size: [3.8, 36, 1.3], stretch: [1.4, 2, 1.4], ...two(pilaster) },
  'chimney-great': { size: [19, 66, 8], stretch: [1.4, 3.4, 1.4], ...two(greatStack) },
  beacon: { size: [14.8, 20, 14.8], stretch: 1.3, keep: 0.5, ...two(beacon) }, 'beacon-flame': { size: [5, 7, 5], stretch: 1.4, ...two((m, rich) => m.at(1.05).lathe([[2.3, 0], [2.4, 4.6], [1.2, 6.2], [0, 6.8]], rich ? 12 : 6)) },
  vault: { size: [BAY, RISE, HALL], stretch: 1.3, keep: 0.5, ...two(vault) }, hearth: { size: [HEARTH + 1, 19, 5.8], stretch: 1.3, ...two(hearth) },
  coffer: nine(coffer, cofferFar), 'inlay-a': nine(inlay(0), patches(0)), 'inlay-b': nine(inlay(1), patches(1)), 'inlay-c': nine(inlay(2), patches(2)), board: { size: [10, 3.6, 7.6], stretch: 1.3, ...two(board) },
  'garden-bed': { size: [12, 2.2, 9], stretch: 1.5, ...two((m, rich) => { m.at(0.6).box(-6, -0.3, -4.5, 6, 0.35, 4.5, 'b'); const n = rich ? 9 : 3, k = rich ? 5 : 2; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const r = (rich ? 0.52 : 1.3) * (0.8 + 0.4 * chance(i, j + 90)); m.at(0.85 + 0.35 * chance(j, 91)).lathe([[r * 0.7, 0.3], [r, 0.9], [0, 1.1 + 0.9 * chance(j, 92)]], rich ? 6 : 4, [0.8, 1.1], -5.3 + (10.6 * i) / (n - 1), -3.6 + (7.2 * j) / (k - 1)); } }) },
  'long-course': run(illianer.course, 3), 'long-cornice': run(illianer.cornice, 3), 'long-footing': run(tairen.footing, 4), 'long-balustrade': run(illianer.balustrade, 2), 'long-surf': run({ size: [30, 0.3, 9], stretch: 1.6, ...two(surf) }, 2),
  drape: { size: [CW, 5.4, 0.9], stretch: 1.4, ...two(drape) }, bedstead: { size: [8, 9.3, 9.6], stretch: 1.3, ...two(bedstead) }, bedding: { size: [7.1, 3.5, 8.5], stretch: 1.3, ...two(bedding) },
  rug: { size: [12, 0.14, 8], stretch: 2, ...two(rug) }, 'lamp-ring': { size: [8, 10, 8], stretch: 1.5, ...two(lampRing) }, 'lamp-flames': { size: [8, 2, 8], stretch: 1.5, ...two(lampFlames) },
  'terrace-crag': { size: [30, 20, 15], stretch: [1.5, 1.6, 1.6], fine: (m) => crag(m, 30, 12), plain: (m) => crag(m, 8, 5) },
  boulder: { size: [12, 6, 9], stretch: 3, fine: (m) => boulder(m, 14, 5), plain: (m) => boulder(m, 7, 3) },
  surf: { size: [30, 0.3, 9], stretch: 1.6, ...two(surf) },
};
function boulder(m: Model, n: number, rows: number) { const p = (i: number, j: number): V => { const a = ((i % n) / n) * TAU, t = (j / rows) * (Math.PI / 2), r = Math.cos(t) ** 0.6 * (0.86 + 0.14 * Math.sin(a * 3 + 1) * Math.cos(a * 2)); return [6 * r * Math.cos(a), j === 0 ? -1 : 6 * Math.sin(t) * (0.9 + 0.1 * Math.sin(a * 2)), 4.5 * r * Math.sin(a)]; }; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { m.at(n > 9 ? 0.85 + 0.25 * chance(Math.floor(i / 2), j) : 0.97).tri(p(i + 1, j), p(i, j), p(i, j + 1)); if (j < rows - 1) m.tri(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)); } }
