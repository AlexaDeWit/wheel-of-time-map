// The room in High Lord Turak's house where the Horn stands, by itself with its near wall and its ceiling taken off.
import type { Building, Form, Forms } from '../format';
import type { Model, V } from '../model';
import { lay, screen } from '../seanchan-home/build';
import { GILT, GOLD, INDIGO, OAK, PALE as PINE, PAPER, RED, ROSE, SILK, SILVER } from '../seanchan-home/stuffs';
import { parts as home } from '../seanchan-home/parts';
import { CUT, DRIFT, PALE, STONE, WHITE } from './mats';

const TAU = Math.PI * 2;
/** The line of the Horn from its mouthpiece, once round and out to the bell, and how thick it is there. */
const curl = (t: number): { at: V; r: number } => { const a = -1.5 + t * 7.5, out = 0.42 + 0.34 * t; return { at: [out * Math.cos(a), 0.95 + out * Math.sin(a) * 0.86, 0.34 * (t - 0.5)], r: 0.035 + 0.1 * t + 0.19 * Math.max(0, (t - 0.72) / 0.28) ** 2 }; };
const ringAt = (t: number, sides: number, grow = 0): V[] => {
  const { at, r } = curl(t), p = curl(Math.max(0, t - 0.01)).at, q = curl(Math.min(1, t + 0.01)).at, l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: V = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l, 0];
  return Array.from({ length: sides + 1 }, (_, i) => { const a = (i / sides) * TAU, c = (r + grow) * Math.cos(a), s = (r + grow) * Math.sin(a); return [at[0] + u[0] * c, at[1] + u[1] * c, at[2] + s] as const; });
};
function tube(m: Model, from: number, to: number, rows: number, sides: number, grow = 0, inside = false) {
  for (let k = 0; k < rows; k++) { const a = ringAt(from + ((to - from) * k) / rows, sides, grow), b = ringAt(from + ((to - from) * (k + 1)) / rows, sides, grow); for (let i = 0; i < sides; i++) { const f = [a[i], a[i + 1], b[i + 1], b[i]] as [V, V, V, V]; if (inside) m.quad(f[3], f[2], f[1], f[0]); else m.quad(...f); } }
}
function horn(m: Model, rich: boolean) { const sides = rich ? 14 : 6; tube(m.at(1), 0, 1, rich ? 44 : 14, sides); tube(m.at(0.55), 0.8, 1, rich ? 8 : 2, sides, -0.012, true); const mouth = ringAt(0, sides), mid = curl(0).at; for (let i = 0; i < sides; i++) m.tri(mid, mouth[i + 1], mouth[i]); }
/** Curved legs under a round top, with a cradle on it for the Horn. */
function hornTable(m: Model, rich: boolean) {
  m.at(1).lathe([[0, 2.3], [1.5, 2.3], [1.62, 2.42], [1.55, 2.52], [0, 2.52]], rich ? 24 : 7);
  const n = rich ? 8 : 1; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, p = (t: number): V => { const r = 1.25 + 0.3 * Math.sin(t * Math.PI * 2); return [r * Math.cos(a), 2.35 * t, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(0.9).beam(p(i / n), p((i + 1) / n), 0.16); }
  for (const s of [-1, 1]) { const p = (t: number): V => [s * (0.62 - 0.28 * Math.sin(t * Math.PI)), 2.5 + 0.62 * t, 0]; for (let i = 0; i < n; i++) m.at(0.8).beam(p(i / n), p((i + 1) / n), 0.09, 0.3); }
}
/** One bird with its wings spread, lying flat, its head towards +z. */
const bird = (m: Model, x: number, z: number, k: number, turn: number, y: number) => { const c = Math.cos(turn) * k, s = Math.sin(turn) * k, p = (u: number, v: number): V => [x + u * c + v * s, y, z - u * s + v * c]; m.quad(p(-0.16, -0.5), p(-0.1, 0.5), p(0.1, 0.5), p(0.16, -0.5)).tri(p(-0.1, 0.5), p(0, 0.78), p(0.1, 0.5)); for (const w of [-1, 1]) { const f = [p(0, 0.3), p(w * 0.75, 0.42), p(w * 1.15, -0.05), p(0, -0.15)] as const; if (w < 0) m.quad(f[0], f[3], f[2], f[1]); else m.quad(...f); } m.tri(p(0, -0.35), p(0.3, -0.95), p(-0.3, -0.95)); };
const flower = (m: Model, x: number, z: number, r: number, y: number, rich: boolean) => { if (!rich) { const k = r * 0.7; m.quad([x - k, y, z - k], [x - k, y, z + k], [x + k, y, z + k], [x + k, y, z - k]); return; } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, q = (t: number, d: number): V => [x + d * Math.cos(t), y, z + d * Math.sin(t)]; m.quad([x, y, z], q(a + 0.45, r * 0.7), q(a, r), q(a - 0.45, r * 0.7)); } };
const both = (size: readonly [number, number, number], draw: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch: 1.4, keep, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });

export const rooms: Forms = {
  ...Object.fromEntries(['screen', 'screen-birds', 'screen-blooms', 'cabinet', 'curved-chair'].map((k) => [k, home[k]])),
  'golden-horn': both([1.8, 1.9, 0.9], horn),
  /** Silver writing round the bell. No letter of it can be read. */
  'horn-script': both([1.8, 1.9, 0.9], (m, rich) => { if (!rich) { tube(m.at(1), 0.9, 0.93, 1, 6, 0.008); return; } for (const t of [0.885, 0.915]) { const a = ringAt(t, 42, 0.008), b = ringAt(t + 0.016, 42, 0.008); for (let i = 0; i < 42; i++) if (i % 7 !== 6) m.at(1).quad(a[i], a[i + 1].map((v, k) => (v * 2 + a[i][k]) / 3) as unknown as V, b[i + (i % 3 ? 0 : 1)], b[i]); } }),
  'horn-table': both([3.3, 3.2, 3.3], hornTable),
  /** A curved dagger in its sheath, lying down, and the ruby in the end of its hilt. */
  dagger: both([1.5, 0.14, 0.4], (m, rich) => { const n = rich ? 8 : 2, p = (t: number): V => [-0.25 + 0.95 * t, 0.06, 0.16 * t * t]; for (let i = 0; i < n; i++) m.at(0.9).beam(p(i / n), p((i + 1) / n), 0.09, 0.15 - 0.09 * (i / n)); m.at(1.1).beam([-0.25, 0.06, -0.16], [-0.25, 0.06, 0.16], 0.1).at(1).beam([-0.25, 0.06, 0], [-0.66, 0.06, 0], 0.08, 0.1); }),
  ruby: both([0.16, 0.16, 0.16], (m, rich) => { m.at(1.1).lathe([[0, 0], [0.08, 0.06], [0.05, 0.13], [0, 0.14]], rich ? 8 : 4); }),
  'silk-carpet': both([12, 0.1, 12], (m) => { m.at(1).box(-6, 0, -6, 6, 0.1, 6, 'b'); }),
  'carpet-birds': both([12, 0.14, 12], (m, rich) => { for (const [x, z, k, t] of [[-3.1, 2.6, 1.3, 0.6], [2.8, 3.3, 1.2, -0.8], [3.4, -2.3, 1.3, 2.5], [-2.7, -3.3, 1.25, -2.4], [0, 0.2, 1.5, 0.1]] as const) bird(m.at(1), x, z, rich ? k : k * 0.95, t, 0.13); }, 0.6),
  'carpet-flowers': both([12, 0.14, 12], (m, rich) => { for (let i = 0; i < 28; i++) { const s = Math.floor(i / 7), u = -4.8 + (i % 7) * 1.6, [x, z] = s === 0 ? [u, 5.3] : s === 1 ? [5.3, -u] : s === 2 ? [-u, -5.3] : [-5.3, u]; flower(m.at(0.9 + 0.2 * (i % 2)), x, z, 0.48, 0.13, rich); } for (const [x, z] of [[0, 3.7], [0, -3.1], [-4, 0], [3.9, 0.5]] as const) flower(m.at(1.05), x, z, 0.62, 0.13, rich); }, 0.5),
  /** A pair of doors that slide, with nothing on them but a hollow carved for the hand. */
  'sliding-doors': both([10, 9, 0.5], (m, rich) => { m.at(0.8).slab(-5, 8.5, 0, 5, 9, 0.5).slab(-5, 0, 0, 5, 0.12, 0.5); for (const s of [-1, 1]) { const a = s < 0 ? -4.9 : 0.03, b = s < 0 ? -0.03 : 4.9; m.at(s < 0 ? 1 : 1.06).slab(a, 0.12, 0, b, 8.5, 0.3); if (!rich) continue; for (let i = 1; i < 4; i++) { const x = a + ((b - a) * i) / 4; m.at(0.8).quad([x - 0.02, 0.12, 0.31], [x + 0.02, 0.12, 0.31], [x + 0.02, 8.5, 0.31], [x - 0.02, 8.5, 0.31]); } const o = (r: number, z: number) => Array.from({ length: 13 }, (_, i): V => [s * 0.75 + r * 0.62 * Math.cos((i / 12) * TAU), 4.2 + r * Math.sin((i / 12) * TAU), z]); const c: V = [s * 0.75, 4.2, 0.33], w = o(0.6, 0.33), q = o(0.46, 0.35); for (let i = 0; i < 12; i++) { m.at(1.25).tri(c, w[i], w[i + 1]); m.at(0.4).tri([c[0], c[1], 0.35], q[i], q[i + 1]); } } }),
};

const src = (...from: [string, number][]) => from.map(([book, ch]) => ({ book, ch })) as NonNullable<Building['says'][number]['src']>;
const W = 46, D = 25, H = 11;
export const hornRoom: Building = {
  id: 'turaks-rooms', name: 'The room with the Horn in Turak’s house', place: 'falme', ground: [52, 32], sign: null,
  says: [
    { what: 'Upstairs in the High Lord’s house the Horn of Valere stands on a small table, with a dagger below it that has a ruby in its hilt. One chair is turned to look at them, and it is the only one in the room.', basis: 'book', src: src(['TGH', 45]) },
    { what: 'Folding screens hide the walls, the windows and every door but the one you come in by, which slides. At the far end from the Horn stands a tall round cabinet.', basis: 'book', src: src(['TGH', 45]) },
    { what: 'Birds and flowers are woven into the silk under the chair, and nowhere in the furniture is there a straight line. Turak seems to have brought it all with him.', basis: 'book', src: src(['TGH', 29], ['TGH', 45]) },
    { what: 'The Horn is gold and curled, and silver writing runs round its bell.', basis: 'book', src: src(['EotW', 52], ['TGH', 45]) },
    { what: 'Which birds and flowers are on the screens, the colors, and how big the room is.', basis: 'guess', why: 'The book paints strange birds and stops there. It calls the room big.' },
    { what: 'The ceiling and the wall to the street are left off, so that you can look in.', basis: 'guess', why: 'Behind screens on that side are the windows, which look down on the street.' },
  ],
  build(b) {
    b.put('box', STONE, 0, 0, 0, { size: [W + 3, 0.7, D + 3], seen: 0 }); lay(b, 'box', OAK, 0, 0.7, 0, { size: [W, 0.2, D], seen: 0 });
    const at = b.from(0, 0.9, 0), s = at.walls(W, D);
    for (const [wall, long] of [[s.back, W + 3], [s.left, D], [s.right, D]] as const) { wall.put('box', PALE, 0, -0.2, 0.75, { size: [long, H, 1.5], seen: 0, shade: CUT * 1.25 }); }
    // The walls stand outside the floor, so what hangs on them looks inwards.
    const back = at.from(0, 0, -D / 2), left = at.from(-W / 2, 0, 0, Math.PI / 2);
    back.put('sliding-doors', DRIFT, 0, 0, 0, { seen: 1, shade: 1.1 }); left.put('sliding-doors', DRIFT, 5, 0, 0, { size: [7.6, 8.4, undefined], seen: 1, shade: 1 });
    screen(at, -14, -D / 2 + 1.6, 0, PAPER, 'birds', INDIGO, 1); screen(at, 14, -D / 2 + 1.6, 0, SILK, 'blooms', ROSE, 1);
    screen(at, -W / 2 + 1.9, -3.5, Math.PI / 2, SILK, 'blooms', ROSE, 0.95); screen(at, W / 2 - 1.9, 0, -Math.PI / 2, PAPER, 'birds', INDIGO, 1.15);
    lay(at, 'cabinet', PINE, -W / 2 + 7.5, 0, -1, { turn: Math.PI / 2, seen: 0 });
    const rug = at.from(10, 0, 0); rug.put('silk-carpet', WHITE, 0, 0, 0, { seen: 0, shade: 0.72 }); lay(rug, 'carpet-birds', INDIGO, 0, 0, 0, { seen: 0.6 }); lay(rug, 'carpet-flowers', ROSE, 0, 0, 0, { seen: 0.5 });
    lay(rug, 'curved-chair', PINE, -2.6, 0.1, 0, { turn: Math.PI / 2, seen: 0 });
    const table = rug.from(8, 0, 0, -Math.PI / 2);
    lay(table, 'horn-table', OAK, 0, 0, 0, { seen: 0 }); lay(table, 'golden-horn', GOLD, 0, 2.95, -0.1, { seen: 0 }); lay(table, 'horn-script', SILVER, 0, 2.95, -0.1, { seen: 0.1 });
    lay(table, 'dagger', GILT, 0, 2.5, 0.95, { seen: 0.2 }); lay(table, 'ruby', RED, -0.7, 2.48, 0.95, { seen: 0.1 });
  },
};
