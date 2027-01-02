// What only Taim's palace has: marble walls without a window, the fist and lightning on its doors, the throne room, and the Stone.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { cast } from '../heraldry/banner';
import { mirrored } from '../heraldry/draw';
import { FIST_AND_LIGHTNING } from '../heraldry/things';
import { two } from './stone-parts';

type P = readonly [number, number];
const TAU = Math.PI * 2;
/** The throne room: a ring of this many flat sides. Feet from its middle: its walls, its columns, and the edge of the ring they carry, under the dome. */
export const SIDES = 24, WALL = 30, COLUMNS = 21, DOME = 22, /** How high its ceiling is. */ CEILING = 19;
const SIDE = 2 * WALL * Math.tan(Math.PI / SIDES);

/** One bay of a blind marble wall: a panel between flat piers. */
const marble = (m: Model, rich: boolean) => {
  m.at(1); for (const s of [-1, 1]) m.slab(s > 0 ? 5.1 : -6.25, 0, 0, s > 0 ? 6.25 : -5.1, 18, 0.8); m.at(1.06).slab(-6.25, 0, 0, 6.25, 1.8, 1.2).slab(-6.25, 16.4, 0, 6.25, 18, 1.2);
  if (!rich) return; m.at(0.8); for (const [x0, y0, x1, y1] of [[-4.2, 3, 4.2, 3.25], [-4.2, 15, 4.2, 15.25], [-4.2, 3, -3.95, 15.25], [3.95, 3, 4.2, 15.25]]) m.slab(x0, y0, 0, x1, y1, 0.25);
  for (const y of [7.1, 11.1]) m.at(0.82).quad([-3.9, y, 0.04], [3.9, y, 0.04], [3.9, y + 0.1, 0.04], [-3.9, y + 0.1, 0.04]); for (const s of [-1, 1]) m.at(1.08).slab(s * 5.7 - 0.7, 1.8, 0, s * 5.7 + 0.7, 2.7, 1).slab(s * 5.7 - 0.7, 15.5, 0, s * 5.7 + 0.7, 16.4, 1);
};
const column = (m: Model, rich: boolean) => { if (!rich) { m.lathe([[1.25, 0], [1, 1], [0.9, 15.6], [1.3, 17]], 7); return; } m.lathe([[1.35, 0], [1.35, 0.5], [1.15, 0.8], [1.2, 1.1], [1, 1.4], [1.02, 6], [0.88, 15.4], [1.02, 15.7], [1.3, 16.4], [1.3, 17]], 16, [0.95, 1.1, 0.9, 1.05, 1, 1, 0.8, 1, 1.05]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = (y: number, r: number, d: number): V => [r * Math.cos(a + d), y, r * Math.sin(a + d)]; m.at(0.72).quad(q(1.8, 1.05, 0.09), q(1.8, 1.05, -0.09), q(15, 0.93, -0.09), q(15, 0.93, 0.09)); } };
/** Cut in a spiral, three ropes of stone wound up from foot to head. */
const twist = (m: Model, rich: boolean) => {
  m.at(1.1).lathe([[1.9, 0], [1.9, 0.9], [1.5, 1.3], [0.7, 1.3]], rich ? 16 : 6).lathe([[0.7, 15.4], [1.5, 15.4], [2, 16.2], [2, 17]], rich ? 16 : 6); const n = rich ? 18 : 6, k = rich ? 26 : 1;
  const r = (i: number, j: number) => (rich ? 1.15 + 0.3 * Math.cos(3 * ((i / n) * TAU - (j / k) * 7)) : 1.25), p = (i: number, j: number): V => { const a = (i / n) * TAU; return [r(i, j) * Math.cos(a), 1.3 + (j / k) * 14.1, r(i, j) * Math.sin(a)]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) m.at(rich ? 0.3 + 1.05 * ((r(i + 0.5, j + 0.5) - 0.85) / 0.6) : 1).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1));
};
/** The mouldings of one wall panel, a side of the ring wide. */
const panel = (m: Model) => { const e = SIDE / 2; m.at(1.08).slab(-e, 0, 0, e, 1.4, 0.35).slab(-e, CEILING - 3, 0, e, CEILING - 2, 0.6).at(0.86); for (const [x0, y0, x1, y1] of [[-2.9, 3, 2.9, 3.2], [-2.9, 15, 2.9, 15.2], [-2.9, 3, -2.7, 15.2], [2.7, 3, 2.9, 15.2]]) m.slab(x0, y0, 0, x1, y1, 0.16); };
/** One bay of the ring that the columns carry: the ceiling over the walk behind them, and its edge under the dome. Its front looks to the middle of the room, `DOME` feet off. */
const ringBay = (m: Model) => { const t = Math.tan(Math.PI / SIDES), x0 = DOME * t, x1 = WALL * 1.02 * t, back = DOME - WALL * 1.02, q = (x: number, y: number, z: number): V => [x, y, z]; m.at(1).quad(q(-x1, 0, back), q(x1, 0, back), q(x0, 0, 0), q(-x0, 0, 0)).at(1.06).quad(q(-x0, 0, 0), q(x0, 0, 0), q(x0, 2.1, 0), q(-x0, 2.1, 0)).at(0.9).quad(q(-x0, 2.1, 0), q(x0, 2.1, 0), q(x1, 2.1, back), q(-x1, 2.1, back)); };
/** Broad stairs, going up towards the wall behind them. */
const flight = (m: Model, rich: boolean) => { const n = rich ? 26 : 5, H = 18, D = 30; for (let i = 0; i < n; i++) { const y = ((i + 1) * H) / n, z = D / 2 - (i * D) / n, d = D / n; m.at(0.84).quad([-22, y - H / n, z], [22, y - H / n, z], [22, y, z], [-22, y, z]).at(1.05).quad([-22, y, z], [22, y, z], [22, y, z - d], [-22, y, z - d]); } for (const s of [-1, 1]) { const q: V[] = [[s * 22, -1, D / 2], [s * 22, -1, -D / 2], [s * 22, H, -D / 2], [s * 22, 0.4, D / 2]]; m.at(0.95); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } };
/** The sloping wall at the side of the stairs. */
const cheek = (m: Model) => { const D = 15, x = 1.5, q = (s: number): V[] => [[s * x, -1, D], [s * x, -1, -D], [s * x, 21, -D], [s * x, 21, -D + 2], [s * x, 3, D - 1], [s * x, 3, D]]; for (const s of [1, -1]) { const p = q(s); m.at(1); for (let i = 1; i < p.length - 1; i++) if (s > 0) m.tri(p[0], p[i], p[i + 1]); else m.tri(p[0], p[i + 1], p[i]); } const a = q(-1), b = q(1); for (let i = 2; i < 5; i++) m.at(1.1).quad(a[i + 1], b[i + 1], b[i], a[i]); m.at(0.96).quad([-x, -1, D], [x, -1, D], [x, 3, D], [-x, 3, D]); };

/** A door's leaf and the mouldings on it. */
const RAILS = [[-2.9, 0.1, -2.4, 14.4], [2.4, 0.1, 2.9, 14.4], [-2.4, 0.1, 2.4, 0.8], [-2.4, 13.7, 2.4, 14.4], [-2.4, 2.9, 2.4, 3.3]] as const;
const leaf = (m: Model, rich: boolean) => { m.at(1).box(-3, 0, 0, 3, 14.5, 0.35); if (rich) for (const [x0, y0, x1, y1] of RAILS) m.at(1.2).slab(x0, y0, 0.35, x1, y1, 0.5).quad([x1, y0, -0.02], [x0, y0, -0.02], [x0, y1, -0.02], [x1, y1, -0.02]); };
/** The same as the building shows it: only faces that look outwards, or its edges would hang in the open doorway for somebody within. */
const shut = (m: Model, rich: boolean) => { const face = (x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); m.at(1); face(-3, 0, 3, 14.5, 0.35); if (rich) for (const [x0, y0, x1, y1] of RAILS) { m.at(1.2); face(x0, y0, x1, y1, 0.5); } };
/** The Stone: one black block, its faces like a mirror, with two steps cut in its back. */
const block = (m: Model) => { m.at(1).box(-4, -0.1, -1.4, 4, 4.6, 3, 'b').at(1.2).box(-1.6, -0.1, -2.6, 1.6, 3, -1.4, 'bf').box(-1.6, -0.1, -3.8, 1.6, 1.5, -2.6, 'bf').box(-4, -0.1, -3.8, -1.6, 4.6, -1.4, 'bf').box(1.6, -0.1, -3.8, 4, 4.6, -1.4, 'bf'); };
/** What light does on a face like that. */
const sheen = (m: Model) => { for (const [a, w] of [[-3.1, 1.1], [-1.5, 0.4], [1.3, 1.6]]) m.at(1).quad([a, 0.1, 0.02], [a + w, 0.1, 0.02], [a + w + 1, 4.5, 0.02], [a + 1, 4.5, 0.02]); };
/** A shallow niche of stone two feet deep, for the board where names are posted. */
const niche = (m: Model, rich: boolean) => { m.at(1).box(-5, -0.5, -1, -4.2, 7.4, 1, 'b').box(4.2, -0.5, -1, 5, 7.4, 1, 'b').box(-4.2, -0.5, -1, 4.2, 1.8, 1, 'blr').box(-4.2, 1.8, -1, 4.2, 7.4, -0.6, 'btlr').at(1.1).box(-5.4, 7.4, -1.3, 5.4, 8, 1.4); if (rich) m.at(1.15).box(-4.2, 1.8, 0.4, 4.2, 2, 1.1, 'lrb'); };
const papers = (m: Model, rich: boolean) => { const n = 11; for (let i = 0; i < n; i++) { const x = -3.4 + (i % 4) * 2 + 0.4 * chance(i, 2), y = 2.5 + Math.floor(i / 4) * 1.6 + 0.3 * chance(i, 3), t = 0.16 * (chance(i, 4) - 0.5); m.at(0.95 + 0.1 * chance(i, 5)).quad([x - 0.5, y - t, 0.02], [x + 0.5, y + t, 0.02], [x + 0.5 - t, y + 1.3 + t, 0.02], [x - 0.5 - t, y + 1.3 - t, 0.02]); if (rich) for (let k = 0; k < 4; k++) m.at(0.45).quad([x - 0.35, y + 0.25 + k * 0.25, 0.04], [x + 0.3, y + 0.25 + k * 0.25, 0.04], [x + 0.3, y + 0.32 + k * 0.25, 0.04], [x - 0.35, y + 0.32 + k * 0.25, 0.04]); } };

const throne = (m: Model, rich: boolean) => {
  m.at(0.95).box(-1.9, 0, -1.7, 1.9, 2, 1.7, 'b').at(1).box(-2.1, 2, -1.8, 2.1, 9, -1.1, 'b'); for (const s of [-1, 1]) m.at(1.05).box(s * 2.1 - 0.4, 0, -1.8, s * 2.1 + 0.4, 4.1, 1.9, 'b'); m.at(1.1).plate([[-2.1, 9], [2.1, 9], [1.1, 10.4], [0, 11.2], [-1.1, 10.4]], -1.8, -1.1);
  if (!rich) return;
  for (const s of [-1, 1]) { m.at(1.25).lathe([[0, 4], [0.55, 4.3], [0.55, 4.8], [0, 5.1]], 8, undefined, s * 2.1, 1.6).lathe([[0.3, 9], [0.45, 9.6], [0, 10.6]], 7, undefined, s * 1.95, -1.45); for (let j = 0; j < 3; j++) m.at(j % 2 ? 1.25 : 0.7).box(s * 2.1 - 0.42, 0.6 + j, -1.5 + j * 0.2, s * 2.1 + 0.42, 1.1 + j, 1.6 - j * 0.2); }
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a); m.at(i % 2 ? 1.3 : 0.75).quad([c * 0.5 - s * 0.14, 7 + s * 0.5 - c * 0.14, -1.05], [c * 0.5 + s * 0.14, 7 + s * 0.5 + c * 0.14, -1.05], [c * 1.6 + s * 0.14, 7 + s * 1.6 + c * 0.14, -1.05], [c * 1.6 - s * 0.14, 7 + s * 1.6 - c * 0.14, -1.05]).quad([c * 1.6 + s * 0.14, 7 + s * 1.6 + c * 0.14, -1.05], [c * 0.5 + s * 0.14, 7 + s * 0.5 + c * 0.14, -1.05], [c * 0.5 - s * 0.14, 7 + s * 0.5 - c * 0.14, -1.05], [c * 1.6 - s * 0.14, 7 + s * 1.6 - c * 0.14, -1.05]); }
};
const dais = (m: Model) => { for (let i = 0; i < 3; i++) m.at(0.94 + 0.05 * i).box(-7.4 + i, i, -3.4, 7.4 - i, i + 1, 3.4 - i, 'bk'); };
/** A tall stand with a round mirror behind its lamp. */
const stand = (m: Model, rich: boolean) => { m.at(1).lathe([[1, 0], [0.9, 0.2], [0.2, 0.5], [0.14, 5.6], [0.4, 5.9]], rich ? 10 : 4).plate(Array.from({ length: rich ? 18 : 7 }, (_, i): P => { const a = (i / (rich ? 18 : 7)) * TAU; return [1.15 * Math.cos(a), 6.9 + 1.15 * Math.sin(a)]; }), -0.5, -0.35); if (rich) m.at(1.5).plate(Array.from({ length: 18 }, (_, i): P => { const a = (i / 18) * TAU; return [0.95 * Math.cos(a), 6.9 + 0.95 * Math.sin(a)]; }), -0.34, -0.34); };
const lamp = (m: Model, rich: boolean) => m.at(1).lathe([[0, 0], [0.5, 0.3], [0.85, 1], [0.85, 1.2], [0.2, 1.9], [0, 2.1]], rich ? 10 : 5, [0.8, 1, 1.3, 1, 1.1]);
/** A battle on a wall hanging: two hosts and their lances. The cloth is a part of its own. */
const battle = (m: Model, rich: boolean) => {
  const n = rich ? 7 : 3; for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const x = -3 + (i * 6) / (n - 1), y = 2 + row * 3.4, k = (i < n / 2 ? 1 : -1) * 0.9, w = rich ? 0.34 : 0.7; m.at(row ? 0.8 : 1.05).plate([[x - w, y], [x + w, y], [x + w * 0.6, y + 1.7], [x - w * 0.6, y + 1.7]], 0.02, 0.02); if (rich) { m.plate(Array.from({ length: 6 }, (_, q): P => [x + 0.25 * Math.cos(q * 1.047), y + 2 + 0.28 * Math.sin(q * 1.047)]), 0.02, 0.02); m.at(1.25); const a: V = [x - k * 0.2, y + 0.9, 0.05], b: V = [x + k, y + 2.9, 0.05]; if (k > 0) m.quad(a, [a[0] + 0.12, a[1] - 0.05, 0.05], [b[0] + 0.12, b[1] - 0.05, 0.05], b); else m.quad([a[0] - 0.12, a[1] - 0.05, 0.05], a, b, [b[0] - 0.12, b[1] - 0.05, 0.05]); } }
};
const cloth = (m: Model, rich: boolean) => { const n = rich ? 9 : 1, z = (x: number) => 0.2 + (rich ? 0.05 * Math.sin(x * 2.2) : 0); for (let i = 0; i < n; i++) { const a = -3.8 + (7.6 * i) / n, b = a + 7.6 / n; m.at(1).quad([a, 0, z(a)], [b, 0, z(b)], [b, 10, z(b)], [a, 10, z(a)]); } if (rich) m.at(0.5).beam([-4.1, 10, 0.2], [4.1, 10, 0.2], 0.25); };

const FIST = [4.7, 9.4] as const;
export const palaceParts: Forms = {
  'marble-bay': { size: [12.5, 18, 1.2], stretch: 1.3, ...two(marble) }, 'walk-column': { size: [2.7, 17, 2.7], stretch: [1.4, 1.3, 1.4], ...two(column) },
  'twist-column': { size: [4, 17, 4], stretch: 1.3, ...two(twist) }, 'rotunda-panel': { size: [SIDE, CEILING - 2, 0.6], stretch: 1.3, plain: 'bare', fine: panel }, 'rotunda-ring': { size: [2 * WALL * 1.02 * Math.tan(Math.PI / SIDES), 2.1, 2 * (WALL * 1.02 - DOME)], stretch: 1.1, ...two(ringBay) },
  flight: { size: [44, 18, 30], stretch: [1.3, 1.3, 1.3], ...two(flight) }, 'flight-wall': { size: [3, 21, 30], stretch: 1.3, ...two(cheek) },
  'fist-door': { size: [6, 14.5, 0.5], stretch: 1.3, ...two(shut) }, 'fist-leaf': { size: [6, 14.5, 0.5], stretch: 1.3, ...two(leaf) },
  // Flat on the shut door, for the same reason, and with sides on the leaves that swing.
  'fist-lightning': cast(FIST_AND_LIGHTNING, FIST, { proud: 0.02, flat: true }), 'fist-lightning-left': cast(mirrored(FIST_AND_LIGHTNING, 0), FIST, { proud: 0.02, flat: true }), 'fist-relief': cast(FIST_AND_LIGHTNING, FIST), 'fist-relief-left': cast(mirrored(FIST_AND_LIGHTNING, 0), FIST),
  'pedestal-stone': { size: [8, 4.6, 6.8], stretch: 1.2, ...two(block) }, 'stone-sheen': { size: [8, 4.6, 0.1], stretch: 1.3, plain: 'bare', fine: sheen },
  'pedestal-niche': { size: [10.8, 8, 2.7], stretch: 1.2, ...two(niche) }, 'posted-names': { size: [8.4, 6, 0.1], stretch: 1.2, ...two(papers) },
  throne: { size: [5, 11.2, 3.7], stretch: 1.3, ...two(throne) }, 'steps-dais': { size: [14.8, 3, 6.8], stretch: 1.3, ...two(dais) }, 'stand-lamp': { size: [2.3, 8.1, 2], stretch: 1.2, ...two(stand) }, 'gilt-lamp': { size: [1.7, 2.1, 1.7], stretch: 1.4, ...two(lamp) },
  'battle-cloth': { size: [7.6, 10.2, 0.4], stretch: 1.3, ...two(cloth) }, 'battle-hosts': { size: [7.6, 9, 0.1], stretch: 1.3, keep: 1, ...two(battle) },
};
