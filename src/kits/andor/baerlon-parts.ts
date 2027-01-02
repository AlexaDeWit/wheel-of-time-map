// Parts for Baerlon and its wall of logs, and for the weathered boards of Four Kings. The books tell the wall, the gates and
// the baths. How logs and boards go together is common old carpentry.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { villageParts } from '../two-rivers/village-parts';
import { pitched, SLATES } from '../roofs';
import { bar, cut, type P, type Piece } from './emblems';
import { LION } from '../heraldry/beasts';
import { mirrored } from '../heraldry/draw';
import { board } from '../heraldry/banner';

const both = (size: readonly [number, number, number], stretch: Form['stretch'], draw: (m: Model, rich: boolean) => void): Form => ({ size, stretch, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });

/** Logs set upright side by side, their tops cut off flat. */
function palisade(m: Model, rich: boolean) {
  const n = rich ? 10 : 5, one = 12 / n;
  for (let i = 0; i < n; i++) { const x = -6 + (i + 0.5) * one, h = 19.5 - 0.5 * chance(i, 3), r = one * (rich ? 0.52 : 0.54); m.at(0.75 + 0.7 * chance(i, 4)).lathe([[r * 1.04, -2], [r, h], [0, h]], rich ? 8 : 4, [1, 1.25], x, rich ? 0.12 * (chance(i, 5) - 0.5) : 0); }
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = Math.max(-5.95, Math.min(5.95, -6 + i * one)), w = rich ? 0.1 : 0.2, z = s * one * (rich ? 0.2 : 0.34); m.at(0.25); if (s > 0) m.quad([x - w, -1, z], [x + w, -1, z], [x + w, 18.9, z], [x - w, 18.9, z]); else m.quad([x + w, -1, z], [x - w, -1, z], [x - w, 18.9, z], [x + w, 18.9, z]); } // dark between the logs
  if (rich) for (const y of [5, 14]) m.at(0.72).box(-6, y, -1.05, 6, y + 0.7, -0.45, 'lr');
}
/** A wooden tower that looks over the wall. */
function watchtower(m: Model, rich: boolean) {
  const P = 5.4, F = 23.5, EAVE = 31;
  for (const x of [-P, P]) for (const z of [-P, P]) m.at(0.92).box(x - 0.55, -2, z - 0.55, x + 0.55, EAVE, z + 0.55, rich ? 'b' : 'bt');
  const faces: [V, V][] = [[[-P, 0, P], [P, 0, P]], [[P, 0, P], [P, 0, -P]], [[P, 0, -P], [-P, 0, -P]], [[-P, 0, -P], [-P, 0, P]]];
  if (rich) for (const [a, b] of faces) for (const [y0, y1] of [[1, 11.5], [12, 22.5]]) { m.at(0.84).beam([a[0], y0, a[2]], [b[0], y1, b[2]], 0.5, 0.35, false).beam([b[0], y0, b[2]], [a[0], y1, a[2]], 0.5, 0.35, false); m.at(0.9).beam([a[0], y1, a[2]], [b[0], y1, b[2]], 0.6, 0.5, false); }
  else for (const [a, b] of faces.slice(0, 2)) m.at(0.84).beam([a[0], 1, a[2]], [b[0], 22, b[2]], 0.6, 0.4, false);
  m.at(1).box(-7.2, F, -7.2, 7.2, F + 0.6, 7.2);
  for (const [a, b] of faces) { const k = 7 / P, n = rich ? 9 : 1; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = (t: number, y: number, o: number): V => [(a[0] + (b[0] - a[0]) * t) * k * o, y, (a[2] + (b[2] - a[2]) * t) * k * o]; m.at(0.88 + 0.25 * chance(i, 7)).quad(p(t0, F, 1), p(t1, F, 1), p(t1, F + 4, 1), p(t0, F + 4, 1)).at(0.6).quad(p(t1, F, 0.97), p(t0, F, 0.97), p(t0, F + 4, 0.97), p(t1, F + 4, 0.97)); } }
  // Shingles, in courses.
  const rows = rich ? 6 : 1;
  for (let j = 0; j < rows; j++) { const r0 = 8.6 * (1 - j / rows), r1 = 8.6 * (1 - (j + 1) / rows), y0 = EAVE - 0.6 + (7 * j) / rows, y1 = EAVE - 0.6 + (7 * (j + 1)) / rows + (rich ? 0.45 : 0), up = rich ? 0.25 : 0; for (const [s, t] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p = (r: number, k: number, y: number): V => [s * r + t * r * k, y, t * r - s * r * k]; m.at(0.8 + 0.06 * (j % 2)).quad(p(r0, -1, y0 + up), p(r0, 1, y0 + up), p(r1, 1, y1), p(r1, -1, y1)); } }
  m.at(0.45).quad([-8.6, EAVE - 0.6, -8.6], [8.6, EAVE - 0.6, -8.6], [8.6, EAVE - 0.6, 8.6], [-8.6, EAVE - 0.6, 8.6]);
}
/** A heavy leaf of a gate. Its hinge is at x = 0 and it reaches towards +x. */
const LEAF_W = 8, LEAF_H = 14.6;
const leaf = (m: Model, rich: boolean) => {
  const n = rich ? 8 : 1;
  for (let i = 0; i < n; i++) m.at(rich ? 0.9 + 0.2 * chance(i, 9) : 1).box((i * LEAF_W) / n + (rich ? 0.03 : 0), 0.25, -0.35, ((i + 1) * LEAF_W) / n - (rich ? 0.03 : 0), LEAF_H, 0.35, rich ? '' : 'b');
  if (rich) { for (const y of [1.8, 7, 12.2]) m.at(0.8).box(0.1, y, -0.75, LEAF_W - 0.1, y + 0.9, -0.35); m.at(0.76).beam([0.6, 2.6, -0.55], [LEAF_W - 0.6, 12, -0.55], 0.7, 0.35); }
};
const straps = (m: Model, rich: boolean) => { for (const y of [1.7, 6.9, 12.1]) { m.at(1).slab(0, y, 0.35, LEAF_W - 0.25, y + 1.15, 0.52); if (rich) for (let i = 0; i < 9; i++) m.at(1.5).slab(0.5 + i * 0.85, y + 0.45, 0.52, 0.75 + i * 0.85, y + 0.7, 0.62); } };
/** The posts and the great beam that hold a gate 16 ft wide, and logs over it up to the height of the wall. */
const gateFrame = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) m.at(0.95).lathe([[1.15, -2], [1.05, 20.4], [0, 20.7]], rich ? 10 : 5, [1, 1.2], s * 9, 0);
  m.at(0.9).box(-9, 15, -0.8, 9, 16.3, 0.8, rich ? '' : 'lr');
  if (rich) for (let i = 0; i < 14; i++) { const x = -8 + (i + 0.5) * (16 / 14); m.at(0.88 + 0.22 * chance(i, 11)).lathe([[0.58, 16.2], [0.56, 19.3 - 0.4 * chance(i, 12)], [0, 19.1]], 6, [1, 1.25], x, 0); } else m.at(1).box(-8, 16.3, -0.55, 8, 19.2, 0.55, 'b');
};
/** Where the Watch walks behind the wall. The wall is at z = 0 and this stands towards +z. */
const wallWalk = (m: Model, rich: boolean) => {
  for (const x of [-5.4, 5.4]) m.at(0.85).box(x - 0.3, -1, 4.2, x + 0.3, 17.6, 4.8, 'b');
  for (let i = 0; i < (rich ? 4 : 1); i++) m.at(0.95 + 0.14 * chance(i, 14)).box(-6, 14, 0.7 + (rich ? i * 1.06 : 0), 6, 14.3, rich ? 1.72 + i * 1.06 : 4.9, 'lr');
  for (const y of [15.9, 17.3]) m.at(0.9).box(-6, y, 4.35, 6, y + 0.3, 4.65, 'lr');
  if (rich) for (const x of [-5.4, 5.4]) m.at(0.75).beam([x, 12.6, 4.5], [x, 14, 1], 0.35, 0.35, false);
};
/** A fence as high as a head, its boards set close. Both faces, with the rails at the back. */
const fence = (m: Model, rich: boolean) => {
  const n = rich ? 15 : 1;
  for (let i = 0; i < n; i++) m.at(rich ? 0.86 + 0.3 * chance(i, 16) : 1).box(-6 + (i * 12) / n + (rich ? 0.025 : 0), 0.1, -0.1, -6 + ((i + 1) * 12) / n - (rich ? 0.025 : 0), rich ? 5.85 + 0.25 * chance(i, 17) : 6, 0.1, rich ? 'b' : 'blr');
  if (rich) { for (const y of [1.1, 4.5]) m.at(0.75).box(-6, y, -0.35, 6, y + 0.35, -0.1, 'klr'); for (const x of [-5.8, 0, 5.8]) m.at(0.7).box(x - 0.22, -0.8, -0.55, x + 0.22, 5.6, -0.1, 'b'); }
};
/** A wheel that two men lean on to lift the bar, on its stand. It turns on the z axis. */
const barWheel = (m: Model, rich: boolean) => {
  const n = rich ? 14 : 5, Y = 3.9, p = (i: number, r: number, z: number): V => { const a = (i / n) * Math.PI * 2; return [r * Math.cos(a), Y + r * Math.sin(a), z]; };
  for (let i = 0; i < n; i++) m.at(0.95 + 0.1 * (i % 2)).beam(p(i, 2.5, 0.9), p(i + 1, 2.5, 0.9), 0.35, 0.4, false);
  for (let i = 0; i < (rich ? 8 : 3); i++) { const k = (i * n) / (rich ? 8 : 3); m.at(1.1).beam(p(k, 0.2, 0.9), p(k, rich ? 3.1 : 2.6, 0.9), 0.22, 0.22, false); }
  m.at(0.8).beam([0, Y, -0.5], [0, Y, 1.3], 0.7, 0.7, rich); for (const x of [-1, 1]) m.at(0.78).beam([x * 1.4, -0.3, 0], [0, Y + 0.3, 0], 0.5, 0.5, rich);
};
/** A drum with a crank and a toothed ring, which pulls the leaves by a chain. */
const winch = (m: Model, rich: boolean) => {
  for (const x of [-1.5, 1.5]) m.at(0.85).box(x - 0.2, -0.3, -0.7, x + 0.2, 3.3, 0.7, 'b');
  m.at(1).beam([-1.4, 2.6, 0], [1.4, 2.6, 0], 0.9, 0.9, false).at(0.9).beam([1.4, 2.6, 0], [2.1, 2.6, 0], 0.22, 0.22).beam([2.1, 2.6, 0], [2.1, 3.7, 0.5], 0.22, 0.22).beam([2.1, 3.7, 0.5], [2.8, 3.7, 0.5], 0.25, 0.25);
  if (rich) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; m.at(1.2).beam([-1.1, 2.6 + 0.5 * Math.sin(a), 0.5 * Math.cos(a)], [-1.1, 2.6 + 0.95 * Math.sin(a), 0.95 * Math.cos(a)], 0.22, 0.25); }
};

const tub: Form = both([4, 3.7, 4], 1.25, (m, rich) => { m.lathe([[1.55, 0], [1.9, 3.5], [1.98, 3.7], [1.78, 3.7], [1.68, 2.9], [0, 2.9]], rich ? 16 : 7, [0.85, 1.25, 1.4, 0.7, 0.5]); if (rich) for (const y of [0.35, 2.1]) m.at(1.3).lathe([[1.6 + y * 0.1, y], [1.72 + y * 0.1, y + 0.1], [1.6 + y * 0.11, y + 0.24]], 16); });
const cauldron: Form = both([3.8, 4.6, 3.8], 1.25, (m, rich) => { m.lathe([[0, 1.3], [1, 1.35], [1.7, 2.3], [1.6, 3.6], [1.8, 3.9], [1.5, 3.9], [1.3, 3.1], [0, 3]], rich ? 14 : 5, [0.5, 0.8, 1, 1.2, 1.3, 0.5, 0.35]); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; m.at(0.9).beam([1.5 * Math.cos(a), 0, 1.5 * Math.sin(a)], [1.2 * Math.cos(a), 1.9, 1.2 * Math.sin(a)], 0.25, 0.25, false); } });
/** Tiles that fall a little from every side to a drain in the middle. */
const drain = (m: Model, rich: boolean) => {
  const X = rich ? 15 : 3, Z = rich ? 13 : 3, y = (x: number, z: number) => 0.15 + 0.5 * Math.max(Math.abs(x) / 17, Math.abs(z) / 14);
  for (let i = 0; i < X; i++) for (let j = 0; j < Z; j++) { const a = -17 + (34 * i) / X, b = -17 + (34 * (i + 1)) / X, c = -14 + (28 * j) / Z, d = -14 + (28 * (j + 1)) / Z, mid = rich && i === (X - 1) / 2 && j === (Z - 1) / 2; m.at(mid ? 0.12 : rich ? 0.9 + 0.2 * ((i + j) % 2) : 1).quad([a, y(a, d), d], [b, y(b, d), d], [b, y(b, c), c], [a, y(a, c), c]); }
};
/** Heavy shutters that nobody has opened for years, over a small window. Rust has run down from the hinges. */
const shut = (m: Model, rich: boolean) => {
  m.at(0.72).slab(-2.3, -0.3, 0, 2.3, 0, 0.45).slab(-2.3, 4.4, 0, 2.3, 4.75, 0.4);
  for (const s of [-1, 1]) { const n = rich ? 3 : 1; for (let i = 0; i < n; i++) { const a = s < 0 ? -2 : 0.04, w = 1.96 / n; m.at(0.92 + 0.2 * chance(i, 20 + s)).slab(a + i * w + 0.02, 0, 0, a + (i + 1) * w - 0.02, 4.4, 0.24); } if (rich) for (const y of [0.7, 3.3]) m.at(0.55).slab(s < 0 ? -2 : 0.1, y, 0.24, s < 0 ? -0.1 : 2, y + 0.4, 0.34).at(0.35).slab(s * 2.05 - 0.2, y - 0.1, 0.1, s * 2.05 + 0.2, y + 0.5, 0.5); }
};
/** The timbers of a framed wall, without the plaster between them: two panels, each with a post and two braces. */
const frameWall: Form = both([15, 10, 0.5], [1.5, 1.3, 1.4], (m, rich) => {
  for (const [y, h] of [[0, 0.8], [9.3, 0.7]]) m.at(0.95).slab(-7.5, y, 0, 7.5, y + h, 0.3);
  for (const x of [-7.3, 0, 7.3]) m.at(1).slab(x - 0.22, 0.8, 0, x + 0.22, 9.3, 0.26);
  for (const x of [-7.3, 0]) { if (rich) for (const [a, b] of [[0.3, 2.1], [7, 5.2]]) m.at(0.9).plate(a < b ? [[x + a, 2.9], [x + b, 0.8], [x + b + 0.45, 0.8], [x + a, 3.5]] : [[x + a, 2.9], [x + a, 3.5], [x + b - 0.45, 0.8], [x + b, 0.8]], 0, 0.2); }
});
const moved = (list: readonly Piece[], k: number, dx: number, dy: number, flip = 1): Piece[] => list.map(([t, p, o]) => { const q = p.map(([x, y]): P => [x * k * flip + dx, y * k + dy]); return [t, flip < 0 ? q.reverse() : q, o]; });
const STAG: Piece[] = [[1, [[-0.5, 0.55], [0.05, 0.5], [0.35, 1.2], [0.1, 1.5], [-0.2, 1.3]]], [1.05, bar([0.12, 1.2], [0.42, 1.75], 0.34, 0.2)], [1.1, [[0.3, 1.66], [0.8, 1.55], [0.82, 1.68], [0.42, 1.9]], 0.13], [1, bar([0.25, 1.2], [0.8, 1.35], 0.15, 0.09)], [0.85, bar([0.2, 1.05], [0.72, 0.92], 0.15, 0.09)], [1, bar([-0.35, 0.65], [-0.15, 0.08], 0.24, 0.1)], [0.85, bar([0, 0.65], [0.42, 0.15], 0.22, 0.1)]];
const HORNS: Piece[] = [[1, bar([0.38, 1.85], [0.05, 2.5], 0.1, 0.05), 0.14], [1, bar([0.25, 2.1], [0.42, 2.45], 0.08, 0.04), 0.14], [1, bar([0.16, 2.28], [-0.2, 2.35], 0.07, 0.04), 0.14], [1, bar([0.46, 1.85], [0.62, 2.45], 0.1, 0.05), 0.14], [1, bar([0.54, 2.15], [0.85, 2.3], 0.07, 0.04), 0.14]];

const small = pitched(SLATES, [8, 12, 21]);
export const baerlonParts: Forms = {
  'slates-small': small.bay, 'slates-small-end': small.end,
  palisade: both([12, 19.5, 2], [1.35, 1.2, 1.4], palisade), watchtower: both([17.2, 39, 17.2], 1.2, watchtower),
  'log-leaf': { ...both([8, 14.7, 1.3], 1.25, leaf) }, 'log-straps': both([8, 14.7, 1.3], 1.25, straps), /** For the other leaf, which is the same one turned about. */ 'log-straps-back': both([8, 14.7, 1.3], 1.25, (m, rich) => { const t = m; for (const y of [1.7, 6.9, 12.1]) { t.at(1).box(0, y, -0.52, LEAF_W - 0.25, y + 1.15, -0.35); if (rich) for (let i = 0; i < 9; i++) t.at(1.5).box(0.5 + i * 0.85, y + 0.45, -0.62, 0.75 + i * 0.85, y + 0.7, -0.52); } }), 'log-gate': both([20.4, 20.7, 2.4], 1.25, gateFrame),
  'wall-walk': both([12, 17.7, 5], [1.35, 1.2, 1.3], wallWalk), 'yard-fence': both([12, 6, 0.9], [1.4, 1.3, 1.4], fence),
  'bar-wheel': both([6.4, 7, 2], 1.25, barWheel), winch: both([5, 4.2, 2], 1.25, winch),
  /** A rope that has frayed where hands take it, from a bracket on the wall. */
  'bell-rope': both([1.4, 15, 1.6], 1.25, (m, rich) => { m.at(0.8).beam([0, 14.5, 0], [0, 14.5, 1.4], 0.4, 0.4).at(1).beam([0, 3.6, 1.2], [0, 14.4, 1.2], 0.2, 0.2, false); if (rich) for (const [x, z] of [[-0.25, 1.1], [0.2, 1.35], [0.05, 0.95], [-0.05, 1.45]]) m.at(1.15).beam([0, 3.9, 1.2], [x, 2.9, z], 0.09, 0.09, false); }),
  'watch-bell': both([2, 2.6, 2], 1.25, (m, rich) => { m.lathe([[0.9, 0.2], [0.95, 0.35], [0.6, 1.1], [0.45, 1.8], [0, 2.05]], rich ? 12 : 5, [0.8, 1, 1.1, 1.2]); m.at(0.6).beam([0, 1.9, 0], [0, 2.6, 0], 0.2, 0.2, false); }),
  'bath-tub': tub, cauldron, 'drain-floor': both([34, 0.7, 28], [1.3, 1.2, 1.3], drain),
  'bath-stool': both([1.7, 1.6, 1.7], 1.3, (m, rich) => { m.at(1.05).lathe([[0.8, 1.35], [0.8, 1.6], [0, 1.6]], rich ? 9 : 4, [0.9, 1.15]); for (let i = 0; i < 3; i++) { const a = i * 2.1; m.at(0.85).beam([0.75 * Math.cos(a), 0, 0.75 * Math.sin(a)], [0.5 * Math.cos(a), 1.4, 0.5 * Math.sin(a)], 0.16, 0.16, false); } }),
  /** Logs laid flat on each other, for a wall: the faces of them, and clay between. */
  'log-wall': { size: [14, 10, 0.7], stretch: [1.5, 1.4, 1.4], plain: 'bare', keep: 1.1, fine: (m) => { const n = 9, h = 10 / n; m.at(0.9).box(-7, 0, 0, 7, 10, 0.1, 'bfk'); for (let j = 0; j < n; j++) { const y = j * h, t = 0.98 + 0.16 * (chance(j, 24) - 0.5), at: [number, number, number][] = [[0.04, 0.1, 0.62], [0.28, 0.5, 0.85], [0.62, 0.66, 1], [0.95, 0.3, 1.12]]; for (let k = 0; k < 3; k++) m.at(t * at[k + 1][2]).quad([-7, y + at[k][0] * h, at[k][1]], [7, y + at[k][0] * h, at[k][1]], [7, y + at[k + 1][0] * h, at[k + 1][1]], [-7, y + at[k + 1][0] * h, at[k + 1][1]]); } } },
  'log-ends': both([3.4, 10, 3.4], [1.3, 1.4, 1.3], (m, rich) => { if (!rich) { m.at(0.94).box(-1.7, 0, -0.45, 1.7, 9.9, 0.45, 'b').box(-0.45, 0, -1.7, 0.45, 9.9, 1.7, 'b'); return; } for (let j = 0; j < 9; j++) { const y = (j + 0.5) * (10 / 9), l = 1.5 + 0.2 * chance(j, 26); m.at(0.98 + 0.12 * (chance(j, 27) - 0.5)); if (j % 2) m.beam([-l, y, 0], [l, y, 0], 0.95, 0.9); else m.beam([0, y, -l], [0, y, l], 0.95, 0.9); } }),
  'shut-window': both([4.7, 5.1, 0.55], 1.3, shut),
  'frame-wall': frameWall, embers: villageParts.embers, 'ore-wheel': { ...villageParts['cart-wheel'], stretch: 1.5 },
  'stag-rears': cut(...moved(STAG, 0.82, 0.72, 0, -1)), 'stag-horns': cut(...moved(HORNS, 0.82, 0.72, 0, -1)), 'lion-rears': board(mirrored(LION), 1.75, -0.66, 0.1),
  mug: cut([1, [[0.05, 0.1], [0.95, 0.1], [1, 1.25], [0, 1.25]]], [1.3, [[-0.05, 1.2], [1.05, 1.2], [0.9, 1.5], [0.5, 1.6], [0.1, 1.48]], 0.13], [0.85, bar([0.95, 1], [1.25, 0.95], 0.12)], [0.85, bar([1.25, 1], [1.2, 0.4], 0.12)], [0.85, bar([1.22, 0.42], [0.95, 0.38], 0.12)]),
  pick: cut([0.8, bar([-1.05, 0.1], [-0.35, 1.75], 0.13), 0.13], [0.8, bar([-0.1, 0.1], [-0.75, 1.5], 0.13), 0.16]), 'pick-head': cut([1.1, bar([-1, 1.55], [-0.4, 1.8], 0.1, 0.24), 0.16], [1.1, bar([-0.4, 1.8], [0.25, 1.7], 0.24, 0.08), 0.16], [0.9, bar([-1.1, 1.3], [-0.42, 1.62], 0.38), 0.18]),
};
