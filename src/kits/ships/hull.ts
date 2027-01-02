// Draws any hull from a few numbers: whole, or half built, or a wreck. The bow is at +x and the water at y = 0. `rig.ts` has the masts and sails.
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** Feet. */
export interface Hull {
  /** At the rail, without what the ends lean out. */
  long: number; beam: number;
  /** From the water to the rail amidships, and down to the keel. */
  deep: number; draft: number;
  /** How blunt the bow is: 1.5 is a knife and 6 is round. */
  bluff: number;
  /** How wide the flat stern is, as a share of the beam. 0 for a boat that is sharp at both ends. */
  stern: number;
  /** How far the rail climbs towards the bow and the stern. */
  sheer: readonly [bow: number, stern: number];
  /** How far the two ends lean out over the water. */
  rake: readonly [bow: number, stern: number];
  /** From the rail down to the deck, or to the floor of an open boat. */
  well: number;
  /** Raised decks: between which shares of the length (-1 the stern, 1 the bow), and how high above the rail. Later ones go on top of earlier ones. */
  decks?: readonly (readonly [from: number, to: number, high: number])[];
  /** What stands on the deck, in feet from amidships. */
  gear?: readonly (readonly [what: 'hatch' | 'boat' | 'capstan' | 'wheel' | 'tiller' | 'thwart' | 'cabin', x: number, size?: number])[];
  /** Windows across the stern, rows of them, and balconies. */
  windows?: number; balconies?: number;
  /** Brightness of the planks above the water, row by row from below. */
  strakes?: readonly number[];
}
export const lift = (h: Hull, t: number) => Math.max(0, ...(h.decks ?? []).filter(([a, b]) => t >= a && t <= b).map((d) => d[2]));
export const railAt = (h: Hull, t: number) => h.deep + h.sheer[t > 0 ? 0 : 1] * Math.abs(t) ** 2.4;
const half = (h: Hull, t: number) => (h.beam / 2) * (t > 0 ? Math.max(0, 1 - t ** h.bluff) ** (h.bluff > 3 ? 0.6 : 0.85) : h.stern ? 1 - (1 - h.stern) * (-t) ** 2.6 : Math.max(0, 1 - (-t) ** h.bluff) ** 0.85);
/** A point of the skin: t along, y up, s the side. `up` is the raised deck there. */
const skin = (h: Hull, t: number, y: number, s: number): V => {
  const end = Math.max(0, (Math.abs(t) - 0.6) / 0.4), low = -h.draft * (1 - (t > 0 || !h.stern ? 0.75 : 0.45) * end ** 2), rail = railAt(h, t), u = Math.max(0, Math.min(1, (y - low) / (rail - low)));
  const w = half(h, t) * u ** (0.2 + (h.bluff > 3 ? 0.5 : 0.85) * Math.abs(t) ** 3) * (y > rail ? 1 - 0.006 * (y - rail) : 1);
  return [t * (h.long / 2) + h.rake[t > 0 ? 0 : 1] * Math.sign(t) * end * Math.max(0, (y + h.draft) / (h.deep + h.draft)), y, s * Math.max(0.12, w)];
};
const keelAt = (h: Hull, t: number) => -h.draft * (1 - (t > 0 || !h.stern ? 0.75 : 0.45) * Math.max(0, (Math.abs(t) - 0.6) / 0.4) ** 2);
/** Where a rope may be made fast: on the rail, t along. */
export const railPoint = (h: Hull, t: number, s: number): V => skin(h, t, railAt(h, t) + lift(h, t), s);
const facing = (m: Model, s: number, a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d));
/** Cuts along the hull: closer at the ends, and one on each side of a step in the deck. */
const cuts = (h: Hull, n: number) => [...new Set([...Array.from({ length: n + 1 }, (_, i) => -Math.cos((i / n) * Math.PI) * 0.35 + 0.65 * (-1 + (2 * i) / n)), ...(h.decks ?? []).flatMap(([a, b]) => [a, b])].map((t) => Math.round(t * 1e4) / 1e4))].sort((a, b) => a - b).filter((t, i, l) => i === 0 || i === l.length - 1 || t - l[i - 1] > 0.004);

const box = (m: Model, x: number, y: number, z: number, w: number, hi: number, d: number, tone: number, top = tone * 1.15) => m.at(tone).box(x - w / 2, y, z - d / 2, x + w / 2, y + hi, z + d / 2, 'bt').at(top).quad([x - w / 2, y + hi, z + d / 2], [x + w / 2, y + hi, z + d / 2], [x + w / 2, y + hi, z - d / 2], [x - w / 2, y + hi, z - d / 2]);
const gear = (m: Model, h: Hull, rich: boolean) => {
  for (const [what, x, size = 1] of h.gear ?? []) {
    const t = x / (h.long / 2), y = railAt(h, t) + lift(h, t) - h.well, wide = half(h, t);
    if (what === 'hatch') { box(m, x, y, 0, 9 * size, 1.3, 7 * size, 0.85, 0.7); if (rich) for (let i = -3; i <= 3; i++) m.at(1.05).box(x + i * 1.25 * size - 0.12, y + 1.3, -3.4 * size, x + i * 1.25 * size + 0.12, y + 1.45, 3.4 * size, 'b'); }
    else if (what === 'cabin') { const d = Math.min(wide * 1.5, 22 * size), tall = 6.5 * Math.min(1, size); box(m, x, y, 0, 11 * size, tall, d, 1, 1.05); box(m, x, y + tall, 0, 12 * size, 0.4, d + 1, 0.75, 1.1); { const a = 6 * size, e = d / 2 + 0.5; m.at(0.5).quad([x - a, y + tall, -e], [x + a, y + tall, -e], [x + a, y + tall, e], [x - a, y + tall, e]); }  if (rich && size < 1) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const X = x + (k - 3) * 1.45 * size, z = s * (d / 2 + 0.06), w = 0.42 * size; m.at(0.22); facing(m, s, [X - w, y + tall * 0.74, z], [X + w, y + tall * 0.74, z], [X + w, y + tall * 0.9, z], [X - w, y + tall * 0.9, z]); } else if (rich) for (const s of [-1, 1]) for (const k of [-0.28, 0.28]) { const X = x + k * 11 * size, z = s * (d / 2 + 0.06); m.at(0.22); facing(m, s, [X - 0.9, y + tall * 0.4, z], [X + 0.9, y + tall * 0.4, z], [X + 0.9, y + tall * 0.7, z], [X - 0.9, y + tall * 0.7, z]); } if (rich) m.at(0.3).quad([x + 5.56 * size, y, 1.3], [x + 5.56 * size, y, -1.3], [x + 5.56 * size, y + tall * 0.83, -1.3], [x + 5.56 * size, y + tall * 0.83, 1.3]); }
    else if (!rich) continue;
    else if (what === 'thwart') { const reach = skin(h, t, y + 1.2, 1)[2] * 0.97; m.at(1.1).box(x - 0.45, y + 1.1, -reach, x + 0.45, y + 1.3, reach); } // from side to side
    else if (what === 'boat') { for (const k of [-4, 4]) m.at(0.8).box(x + k * size - 0.4, y, -2.6 * size, x + k * size + 0.4, y + 1.05, 2.6 * size, 'b'); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = -1 + i / 3, b = a + 1 / 3, p = (k: number, v: number): V => [x + k * 9 * size, y + 1 + 2.6 * size * v, s * 2.7 * size * Math.sqrt(1 - k * k * 0.98) * (1 - v) ** 0.6]; m.at(1.1); facing(m, s, p(a, 0), p(b, 0), p(b, 0.6), p(a, 0.6)); m.at(1); facing(m, s, p(a, 0.6), p(b, 0.6), p(b, 1), p(a, 1)); } } // on two blocks
    else if (what === 'capstan') { m.at(0.9).lathe([[1.5, y], [0.8, y + 1.2], [0.9, y + 2.8], [1.5, y + 3], [1.5, y + 3.8], [0, y + 3.9]], 9, [0.8, 1, 0.9, 1.1, 1.1], x); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; m.at(1.1).beam([x - 4.5 * Math.cos(a), y + 3.4, -4.5 * Math.sin(a)], [x + 4.5 * Math.cos(a), y + 3.4, 4.5 * Math.sin(a)], 0.22); } }
    else if (what === 'wheel') { box(m, x - 1, y, 0, 1, 3.6, 1.4, 0.8); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = ((i + 1) / 8) * TAU, p = (k: number, r: number): V => [x - 0.2, y + 3.4 + r * Math.cos(k), r * Math.sin(k)]; m.at(1.15).beam(p(a, 0), p(a, 2.9), 0.16, 0.16, false).beam(p(a, 2.2), p(b, 2.2), 0.26, 0.26, false); } }
    else if (rich) m.at(1.1).beam([x, y + 3 * size, 0], [x - 9 * size, y + 2.2 * size, 0], 0.4 * size).at(0.9).beam([x - 9 * size, y - 0.3, 0], [x - 9 * size, y + 2.6 * size, 0], 0.6 * size); // a tiller, and the head of the rudder it turns
  }
};

/** The whole hull, with its decks and rails. */
export const hull = (h: Hull, n = 22) => (m: Model, rich: boolean) => {
  const open = h.long < 60, thin = rich || !open ? 0.95 : 1,  at = cuts(h, rich ? n : open ? 3 : 5), rows = rich ? [-1, -0.4, 0.06, 0.36, 0.62, 0.84, 1] : open ? [-1, 1] : [-1, 0, 1], tones = h.strakes ?? [0.92, 1.04, 0.9, 1.1];
  for (let i = 1; i < at.length; i++) {
    const a = at[i - 1], b = at[i], up = lift(h, (a + b) / 2), was = i > 1 ? lift(h, (at[i - 2] + a) / 2) : up, rail = (t: number) => railAt(h, t) + up;
    // Rows below the water, then up to the rail of the main deck, then the side of a raised deck.
    const ys = (t: number) => [...rows.map((r) => (r < 0 ? -r * keelAt(h, t) : r * railAt(h, t))), ...(up ? (rich ? [0.12, 1] : [1]).map((k) => railAt(h, t) + k * up) : [])], A = ys(a), B = ys(b);
    /** A point on the inside of the planks as they are drawn here, so high up. */
    const within = (t: number, y: number, s: number): V => { const Y = t === a ? A : B, j = Math.max(1, Y.findIndex((v, i) => i > 0 && v >= y - 1e-6)), lo = skin(h, t, Y[j - 1], s), hi = skin(h, t, Y[j], s), f = (y - Y[j - 1]) / (Y[j] - Y[j - 1] || 1); return [lo[0] + (hi[0] - lo[0]) * f, y, (lo[2] + (hi[2] - lo[2]) * f) * thin]; };
    for (const s of [1, -1]) {
      for (let j = 1; j < A.length; j++) { const above = j - (rich ? 3 : open ? 1 : 2); m.at(above < 0 ? 0.7 : j >= rows.length ? (above % 2 ? 1.02 : 1.16) : rich ? tones[above % tones.length] + 0.05 * (chance(i * 0.5 | 0, j) - 0.5) : 0.99); facing(m, s, skin(h, a, A[j - 1], s), skin(h, b, B[j - 1], s), skin(h, b, B[j], s), skin(h, a, A[j], s)); }
      const inner = (t: number, y: number): V => within(t, y, s);
      m.at(0.62);
      // Row by row, as the planks outside go. One flat wall would come out through them where they bend most, near the ends.
      if (rich) for (let j = 1, la = rail(a) - h.well, lb = rail(b) - h.well; j < A.length; j++) { if (A[j] > la + 0.01 || B[j] > lb + 0.01) facing(m, s, inner(a, Math.max(la, A[j - 1])), inner(a, Math.max(la, A[j])), inner(b, Math.max(lb, B[j])), inner(b, Math.max(lb, B[j - 1]))); }
      else for (let j = 1; j < A.length; j++) if (A[j] > rail(a) - h.well || B[j] > rail(b) - h.well) facing(m, -s, skin(h, a, A[j - 1], s), skin(h, b, B[j - 1], s), skin(h, b, B[j], s), skin(h, a, A[j], s)); // the outside turned round, as so few faces can't follow it any closer
      if (rich || !open) m.at(1.24), facing(m, s, skin(h, a, rail(a), s), skin(h, b, rail(b), s), inner(b, rail(b)), inner(a, rail(a)));
    }
    const d = (t: number, s: number): V => { return within(t, rail(t) - h.well, s); };
    m.at(1.1 + (rich ? 0.06 * (i % 2) : 0)).quad(d(a, 1), d(b, 1), d(b, -1), d(a, -1));
    if (up !== was) { // the wall at a step, with its door
      const x = skin(h, a, railAt(h, a), 1)[0], on = (y: number, side: number): V => { const p = skin(h, a, y, 1); return [p[0] + s * 0.02, y, side * p[2]]; }, lo = railAt(h, a) + Math.min(up, was) - h.well, hi = railAt(h, a) + Math.max(up, was), w = skin(h, a, railAt(h, a), 1)[2], s = up > was ? -1 : 1; // it faces the lower side
      const high = Math.max(up, was), R = railAt(h, a), ys = [lo, ...rows.filter((r) => r > 0).map((r) => r * R), ...(rich ? [R + 0.12 * high] : []), hi].filter((y, i, l) => y >= lo && (i === 0 || y > Math.max(lo, l[i - 1]) + 0.01)); // as the planks at its ends bend
      m.at(0.95); for (let j = 1; j < ys.length; j++) facing(m, s, on(ys[j - 1], 1), on(ys[j - 1], -1), on(ys[j], -1), on(ys[j], 1)); facing(m, -s, on(hi - h.well, 1), on(hi - h.well, -1), on(hi, -1), on(hi, 1)); // and the back of its rail
      if (rich && hi - lo > 5.8) for (const z of w > 7 ? [-w * 0.45, w * 0.45] : [0]) { const X = Math.max(s * x, s * on(lo + 5.6, 1)[0]) * s; m.at(0.25); facing(m, s, [X + s * 0.08, lo, z + 1.4], [X + s * 0.08, lo, z - 1.4], [X + s * 0.08, lo + 5.6, z - 1.4], [X + s * 0.08, lo + 5.6, z + 1.4]); }
      if (rich && hi - lo > 5) for (let k = 0; k < 7; k++) m.at(1.05).box(x + s * (4.2 - k * 0.6) - 0.4, lo, -1.6, x + s * (4.2 - k * 0.6) + 0.4, lo + ((hi - lo - h.well * 0.6) * (k + 1)) / 7, 1.6, 'b');
    }
  }
  // The stem, and the sternpost of a boat that is sharp at both ends: the planks end on them. Without them one looks in between.
  for (const t of h.stern ? [1] : [1, -1]) { const post = Math.max(0.34, h.beam / 45), y = railAt(h, t) + lift(h, t), a = skin(h, t, keelAt(h, t), 1), b = skin(h, t, y, 1); m.at(0.86).beam([a[0], a[1], 0], [b[0], y + 0.12, 0], post, post); }
  // The flat stern, its windows, and the rudder.
  if (h.stern) {
    const top = railAt(h, -1) + lift(h, -1), ys = [...rows.map((r) => (r < 0 ? -r * keelAt(h, -1) : r * railAt(h, -1))), ...(rich ? [railAt(h, -1) + 0.12 * lift(h, -1)] : []), top].filter((y, i, l) => i === 0 || y > l[i - 1] + 0.01);
    for (let j = 1; j < ys.length; j++) m.at(0.92 + 0.07 * (j % 2)).quad(skin(h, -1, ys[j - 1], -1), skin(h, -1, ys[j - 1], 1), skin(h, -1, ys[j], 1), skin(h, -1, ys[j], -1));
    const sill = skin(h, -1, top - h.well, 1), edge = skin(h, -1, top, 1); m.at(0.62).quad(sill, skin(h, -1, top - h.well, -1), skin(h, -1, top, -1), edge).at(1.2).box(edge[0] - 0.05, top - 0.3, -edge[2], edge[0] + 0.3, top, edge[2], 'b'); // seen from on board
    const spot = (y: number, z: number, out: number): V => { const p = skin(h, -1, y, 1); return [p[0] - out, y, z]; };
    const floors = h.windows ?? 0;
    for (let f = 0; f < floors; f++) {
      const y0 = top - 1.5 - (f + 1) * 8, w = skin(h, -1, y0 + 3, 1)[2] - 1, many = rich ? Math.max(2, Math.round(w / 1.9)) : 1, one = (2 * w) / many;
      for (let k = 0; k < many; k++) { const z = -w + k * one + one * 0.16, e = z + one * (rich ? 0.68 : 0.8), y = y0 + 1.6, t = y0 + 6.2; if (rich) m.at(1.3).quad(spot(y - 0.5, z - 0.4, 0.1), spot(y - 0.5, e + 0.4, 0.1), spot(t + 0.5, e + 0.4, 0.1), spot(t + 0.5, z - 0.4, 0.1)); m.at(0.2).quad(spot(y, z, 0.2), spot(y, e, 0.2), spot(t, e, 0.2), spot(t, z, 0.2)); }
      if (f < (h.balconies ?? 0)) { const p = spot(y0, 0, 0)[0]; m.at(1).box(p - 5, y0 - 0.6, -w - 1, p + 1, y0, w + 1); if (rich) { for (let k = 0; k <= 12; k++) m.at(1.1).box(p - 5, y0, -w - 0.9 + (k * (2 * w + 1.5)) / 12, p - 4.7, y0 + 3, -w - 0.6 + (k * (2 * w + 1.5)) / 12, 'b'); } m.at(1.2).box(p - 5.1, rich ? y0 + 3 : y0, -w - 1, p - 4.6, y0 + 3.4, w + 1); }
    }
    const foot = skin(h, -1, 0, 1)[0]; if (h.long > 40) m.at(0.8).box(foot - 0.06 * h.draft - 2, keelAt(h, -1), -0.35, foot + 0.5, h.deep * 0.75, 0.35);
  }
  if (rich) for (const s of [1, -1]) for (const [a, b, up] of (h.decks ?? []).filter((d) => d[2] >= 7)) { // small ports in the side of a raised deck
    const many = Math.floor(((b - a) * h.long) / 2 / 8); for (let k = 0; k < many; k++) { const t = a + ((b - a) * (k + 0.5)) / many, d = 2.4 / h.long, y = railAt(h, t) + up - 5.8, q = (u: number, v: number): V => { const p = skin(h, u, v, s); return [p[0], v, p[2] + s * 0.1]; }; if (Math.abs(t) > 0.94) continue; m.at(0.24); facing(m, s, q(t - d, y), q(t + d, y), q(t + d, y + 2.6), q(t - d, y + 2.6)); }
  }
  gear(m, h, rich);
};

/** Painted shutters, folded back beside the windows in the stern. */
export const shuttersOf = (h: Hull) => (m: Model, rich: boolean) => { const top = railAt(h, -1) + lift(h, -1), y0 = top - 9.5, w = skin(h, -1, y0 + 3, 1)[2] - 1, many = Math.max(2, Math.round(w / 1.9)), one = (2 * w) / many; for (let k = 0; k < many; k++) for (const z of [-w + k * one - one * 0.02, -w + k * one + one * 0.84]) { const x = skin(h, -1, y0 + 4, 1)[0] - 0.9; m.at(1).box(x, y0 + 1.3, z, x + 0.9, y0 + 6.5, z + one * 0.17, 'r'); if (rich) for (let j = 0; j < 5; j++) m.at(0.7).box(x - 0.06, y0 + 1.8 + j, z, x, y0 + 2 + j, z + one * 0.17, 'r'); } };
/** A painted strake, between two shares of the height from the water to the rail. */
export const bandOf = (h: Hull, from: number, to: number) => (M: Model, rich: boolean) => M.lined((m) => { const n = rich ? 26 : 8; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = a + 2 / n, q = (t: number, k: number): V => { const p = skin(h, t, k * railAt(h, t), s); return [p[0], p[1], p[2] + s * (0.1 + h.beam / 400)]; }; m.at(1); facing(m, s, q(a, from), q(b, from), q(b, to), q(a, to)); } });
/** Long oars over both sides, `many` on a side, as they enter the water. */
export const oarsOf = (h: Hull, many: number, [from, to]: readonly [number, number], long: number) => (m: Model, rich: boolean) => { for (const s of [1, -1]) for (let i = 0; i < many; i++) { const t = many > 1 ? from + ((to - from) * i) / (many - 1) : from, p = railPoint(h, t, s), out = long * 0.72, down = Math.min(0.9, (p[1] + 0.2) / out), a: V = [p[0] + 0.28 * long * 0.3, p[1] + 0.28 * long * down, p[2] - s * 0.28 * long * 0.9], b: V = [p[0] - out * 0.3, p[1] - out * down, p[2] + s * out * 0.9]; if (!rich) { const w: V = [b[0] + long / 20, b[1], b[2]]; m.at(1.04).tri(a, b, w).tri(w, b, a); continue; } m.at(1).beam(a, b, long / 90, long / 90, false); const c: V = [b[0] + (p[0] - b[0]) * 0.26, b[1] + (p[1] - b[1]) * 0.26, b[2] + (p[2] - b[2]) * 0.26]; m.at(1.15).beam(c, b, long / 22, long / 120); } };

/** A hull in the yard. Planks reach the share `planked` of the way from the keel to the rail; above that the ribs are bare. */
export const planksOf = (h: Hull, planked: number) => (m: Model, rich: boolean) => {
  const at = cuts({ ...h, decks: [] }, rich ? 22 : 5), rows = rich ? 7 : 2, y = (t: number, k: number) => keelAt(h, t) + (railAt(h, t) - keelAt(h, t)) * planked * (k / rows);
  for (let i = 1; i < at.length; i++) for (const s of [1, -1]) for (let k = 0; k < rows; k++) {
    const [a, b] = [at[i - 1], at[i]], q = [skin(h, a, y(a, k), s), skin(h, b, y(b, k), s), skin(h, b, y(b, k + 1), s), skin(h, a, y(a, k + 1), s)] as const;
    m.at(rich ? 0.9 + 0.2 * chance(i >> 1, k + 9 * s) : 1); facing(m, s, ...q); m.at(0.6); facing(m, -s, ...q);
  }
  if (h.stern) m.at(0.95).quad(skin(h, -1, y(-1, 0), -1), skin(h, -1, y(-1, 0), 1), skin(h, -1, y(-1, rows), 1), skin(h, -1, y(-1, rows), -1)).at(0.6).quad(skin(h, -1, y(-1, 0), 1), skin(h, -1, y(-1, 0), -1), skin(h, -1, y(-1, rows), -1), skin(h, -1, y(-1, rows), 1));
};
/** Keel, stem, sternpost and ribs. `stand` says how much of a rib is there, for a wreck. */
export const ribsOf = (h: Hull, many: number, from = 0, stand: (i: number, s: number) => number = () => 1) => (m: Model, rich: boolean) => {
  const n = rich ? many : many > 28 ? 6 : 4, thick = Math.max(0.35, h.beam / 34) * (rich ? 1 : 1.6), steps = rich ? 4 : 2;
  for (let i = 0; i <= n; i++) { const t = rich ? -0.96 + (1.9 * i) / n : -0.88 + (1.76 * i) / n; for (const s of [1, -1]) { const high = from + (1 - from) * stand(Math.round((i * many) / n), s); for (let k = 0; k < steps; k++) { const y = (j: number) => keelAt(h, t) + (railAt(h, t) - keelAt(h, t)) * (from + ((high - from) * j) / steps); m.at(1 + 0.14 * (chance(i, 3) - 0.5)).beam(skin(h, t, y(k), s), skin(h, t, y(k + 1), s), rich ? thick * 0.8 : thick * 0.5, rich ? thick * 0.8 : thick, false); } } }
  const p = (t: number, y: number): V => { const q = skin(h, t, y, 1); return [q[0], y, 0]; }, k = rich ? 10 : 2, big = Math.max(0.5, h.beam / 24);
  if (from < 0.3) for (let i = 0; i < k; i++) m.at(0.85).beam(p(-1 + (2 * i) / k, keelAt(h, -1 + (2 * i) / k)), p(-1 + (2 * (i + 1)) / k, keelAt(h, -1 + (2 * (i + 1)) / k)), big, big, false);
  m.at(0.9).beam(p(1, keelAt(h, 1)), p(1, railAt(h, 1) + 1), big, big).beam(p(-1, keelAt(h, -1)), p(-1, railAt(h, -1)), big, big);
};
/** What a beach keeps of a ship: some ribs, and the lowest planks. */
export const wreckOf = (h: Hull) => (m: Model, rich: boolean) => {
  const low: Hull = { ...h, draft: 0.5, deep: Math.min(h.deep + h.draft, h.beam * 0.6), well: 1, decks: [] }, many = Math.min(18, Math.max(9, Math.round(h.long / 8)));
  if (rich) { ribsOf(low, many, 0, (i, s) => 0.25 + 0.7 * chance(i, 5 + s) ** 1.4 * (1 - 0.3 * Math.abs(i / many - 0.4)))(m, true); planksOf(low, 0.3)(m, true); return; }
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = -1 + i * 0.4, b = a + 0.4, y = (t: number, k: number) => keelAt(low, t) + (railAt(low, t) - keelAt(low, t)) * k, q = [skin(low, a, y(a, 0), s), skin(low, b, y(b, 0), s), skin(low, b, y(b, 0.52), s), skin(low, a, y(a, 0.52), s)] as const; m.at(0.95); facing(m, s, ...q); m.at(0.7); facing(m, -s, ...q); }
  const top = (t: number): V => { const p = skin(low, t, railAt(low, t), 1); return [p[0], p[1], 0]; }; m.at(0.9).beam([top(1)[0] - h.rake[0], 0, 0], top(1), 0.8).beam([top(-1)[0], 0, 0], top(-1), 0.8);
};
export { skin };
