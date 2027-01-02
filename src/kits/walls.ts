// Parts for walls, towers and gates that no people would claim as their own look: squared stone, battlements, round
// towers, archways, iron gates. Part of common.ts, so any kit may use them by name. docs/KITS.md, "Walls and towers".
import type { Forms } from './format';
import { chance, type Model, type V } from './model';

const TAU = Math.PI * 2;
/** A point on a round tower: how far round (1 is once about), how high, and how far from its middle. */
const round = (t: number, y: number, r: number): V => [r * Math.cos(t * TAU), y, -r * Math.sin(t * TAU)];
/** A block that stands out of a round wall, from t0 to t1 round it. */
const proud = (m: Model, t0: number, t1: number, y0: number, y1: number, r: number, out: number) => {
  const a = (t: number, y: number, o: number) => round(t, y, r + o), tone = m.tone;
  m.quad(a(t0, y0, out), a(t1, y0, out), a(t1, y1, out), a(t0, y1, out));
  m.at(tone * 0.72).quad(a(t0, y0, -0.3), a(t1, y0, -0.3), a(t1, y0, out), a(t0, y0, out)).at(tone * 0.86).quad(a(t1, y0, out), a(t1, y0, -0.3), a(t1, y1, -0.3), a(t1, y1, out)).quad(a(t0, y0, -0.3), a(t0, y0, out), a(t0, y1, out), a(t0, y1, -0.3)).at(tone * 1.08).quad(a(t0, y1, out), a(t1, y1, out), a(t1, y1, -0.3), a(t0, y1, -0.3)).at(tone);
};

/** Squared blocks on a wall. Most lie flush, and the wall itself stands for those. */
const ashlar = (m: Model, w: number, h: number, high: number, wide: number, out: number, share = 0.42) => {
  const rows = Math.round(h / high), one = h / rows, n = Math.round(w / wide), each = w / n;
  for (let j = 0; j < rows; j++) {
    const shift = j % 2 ? 0.5 : 0;
    for (let i = 0; i < n - (shift ? 1 : 0); i++) {
      if (chance(i * 3 + 1, j + 60) > share) continue;
      const x = -w / 2 + (i + shift) * each, y = j * one, o = out * (0.45 + 0.55 * chance(i, j + 61));
      m.at(0.97 + 0.09 * chance(i + 5, j)).slab(x + 0.06, y + 0.06, 0, x + each - 0.06, y + one - 0.06, o);
    }
    if (j) m.at(0.72).quad([-w / 2, j * one - 0.05, 0.04], [w / 2, j * one - 0.05, 0.04], [w / 2, j * one + 0.05, 0.04], [-w / 2, j * one + 0.05, 0.04]);
  }
};

const BW = 30, MERLONS = 4;
/** Chest-high, with teeth to stand behind, and a row of slots below for the beams of a wooden gallery. */
const battlement = (m: Model, rich: boolean) => {
  const t = 1.1, each = BW / MERLONS, wide = each * 0.56;
  m.at(0.98).box(-BW / 2, -0.6, -t, BW / 2, 3.9, t, 'b');
  for (let i = 0; i < MERLONS; i++) {
    const x = -BW / 2 + (i + 0.5) * each, a = x - wide / 2, b = x + wide / 2;
    m.at(1).box(a, 3.9, -t, b, 7, t, 'b');
    if (!rich) continue;
    m.at(1.08).box(a - 0.15, 6.7, -t - 0.2, b + 0.15, 7.15, t + 0.2).box(x - each / 2, 3.9, -t - 0.15, a, 4.15, t + 0.15, 'lr').box(b, 3.9, -t - 0.15, x + each / 2, 4.15, t + 0.15, 'lr');
    m.at(0.2).quad([x - 0.16, 4.2, t + 0.04], [x + 0.16, 4.2, t + 0.04], [x + 0.16, 6.2, t + 0.04], [x - 0.16, 6.2, t + 0.04]);
    for (const k of [-0.5, 0.5]) m.at(0.25).quad([x + k * wide - 0.4, 0.5, t + 0.04], [x + k * wide + 0.4, 0.5, t + 0.04], [x + k * wide + 0.4, 1.4, t + 0.04], [x + k * wide - 0.4, 1.4, t + 0.04]);
    for (let j = 0; j < 2; j++) if (chance(i, j + 66) < 0.35) { const u = a + 0.5 + j * 1.6; m.at(1.03).slab(u, 1.9 + j * 0.9, t, u + 1.9, 2.75 + j * 0.9, t + 0.12); }
  }
  if (rich) m.at(1.05).box(-BW / 2, -0.6, t, BW / 2, -0.1, t + 0.3, 'klr');
};

const R = 16, DH = 50;
/** The shaft of a round tower, wider at its foot. */
const drum = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 12, course = 2.5;
  m.at(1).lathe([[0, -6], [R + 2, -6], [R + 2, 0], [R, 8], [R, DH], [0, DH]], n, [0.6, 0.9, 0.95, 1, 1.05]);
  if (!rich) return;
  for (let j = 0; j < (DH - 8) / course; j++) for (let i = 0; i < n; i++) {
    if (chance(i, j + 31) > 0.21) continue;
    const y = 8 + j * course, t = (i + (j % 2 ? 0 : 0.5)) / n;
    proud(m.at(0.97 + 0.09 * chance(i, j)), t + 0.002, t + 1 / n - 0.002, y + 0.08, y + course - 0.08, R * (j % 2 ? 1 : 0.995), 0.3);
  }
};
const TOP = 21, TEETH = 12;
/** The top of a round tower: a floor that juts out on brackets, with battlements round it. The shaft ends at y = 4. */
const crest = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 11, out = TOP - 1, inner = out - 2;
  m.at(1).lathe([[R, 0], [R + 0.6, 2], [out, 4.6], [out, 8.6], [inner, 8.6], [inner, 5], [0, 5]], n, [0.8, 0.62, 1, 1.08, 0.75, 0.92]);
  for (let i = 0; i < TEETH; i++) {
    const t0 = (i + 0.21) / TEETH, t1 = (i + 0.79) / TEETH, top = 11.8, a = (t: number, y: number, r: number) => round(t, y, r);
    m.at(1).quad(a(t0, 8.6, out), a(t1, 8.6, out), a(t1, top, out), a(t0, top, out));
    if (!rich) { m.at(0.85).quad(a(t1, 8.6, inner), a(t0, 8.6, inner), a(t0, top, out), a(t1, top, out)).tri(a(t1, 8.6, out), a(t1, 8.6, inner), a(t1, top, out)).tri(a(t0, 8.6, inner), a(t0, 8.6, out), a(t0, top, out)); continue; }
    m.at(0.8).quad(a(t1, 8.6, inner), a(t0, 8.6, inner), a(t0, top, inner), a(t1, top, inner));
    m.at(1.1).quad(a(t0, top, out), a(t1, top, out), a(t1, top, inner), a(t0, top, inner));
    m.at(0.85).quad(a(t1, 8.6, out), a(t1, 8.6, inner), a(t1, top, inner), a(t1, top, out)).quad(a(t0, 8.6, inner), a(t0, 8.6, out), a(t0, top, out), a(t0, top, inner));
    proud(m.at(1.08), t0 - 0.004, t1 + 0.004, top - 0.05, top + 0.4, out, 0.25);
    const c = (t0 + t1) / 2; m.at(0.2).quad(a(c - 0.0015, 8.8, out + 0.05), a(c + 0.0015, 8.8, out + 0.05), a(c + 0.0015, 11, out + 0.05), a(c - 0.0015, 11, out + 0.05));
  }
  if (!rich) return;
  for (let i = 0; i < 36; i++) { // brackets, in two steps
    const t = i / 36, w = 0.0062;
    proud(m.at(0.95), t - w, t + w, 1.2, 3, R + 0.3, 1.5); proud(m.at(1.02), t - w, t + w, 3, 4.7, R + 0.9, TOP - R - 1.2);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 24; i++) if (chance(i, j + 44) < 0.35) proud(m.at(1 + 0.06 * chance(i, j)), (i + j / 2 + 0.05) / 24, (i + j / 2 + 0.95) / 24, 4.9 + j * 1.8, 6.6 + j * 1.8, out * 0.995, 0.25);
};

const AW = 20, AH = 26, ARCH = 6, SPRING = 11;
/** The stones round an open way through a wall. Nothing closes it: leave room behind. */
const archway = (m: Model, rich: boolean) => {
  const n = rich ? 14 : 6, z = 2, p = (i: number, r: number): [number, number] => [-r * Math.cos((i / n) * Math.PI), SPRING + r * Math.sin((i / n) * Math.PI)];
  for (const s of [1, -1]) {
    const face = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y1, z], [x2, y2, z], [x3, y3, z]) : m.quad([x3, y3, 0], [x2, y2, 0], [x1, y1, 0], [x0, y0, 0]));
    m.at(s > 0 ? 1 : 0.8);
    face(-AW / 2, -1, -ARCH, -1, -ARCH, SPRING, -AW / 2, SPRING); face(ARCH, -1, AW / 2, -1, AW / 2, SPRING, ARCH, SPRING);
    face(-AW / 2, SPRING, -ARCH, SPRING, -ARCH, AH, -AW / 2, AH); face(ARCH, SPRING, AW / 2, SPRING, AW / 2, AH, ARCH, AH);
    for (let i = 0; i < n; i++) { const [ax, ay] = p(i, ARCH), [bx, by] = p(i + 1, ARCH); face(ax, ay, bx, by, bx, AH, ax, AH); }
  }
  m.at(0.6).quad([-ARCH, -1, z], [-ARCH, -1, 0], [-ARCH, SPRING, 0], [-ARCH, SPRING, z]).quad([ARCH, -1, 0], [ARCH, -1, z], [ARCH, SPRING, z], [ARCH, SPRING, 0]);
  for (let i = 0; i < n; i++) { const [ax, ay] = p(i, ARCH), [bx, by] = p(i + 1, ARCH); m.at(0.5).quad([bx, by, z], [ax, ay, z], [ax, ay, 0], [bx, by, 0]); }
  m.at(0.95).box(-AW / 2, -1, 0, AW / 2, AH, z, 'fkbt').at(1.05).quad([-AW / 2, AH, z], [AW / 2, AH, z], [AW / 2, AH, 0], [-AW / 2, AH, 0]);
  if (!rich) return;
  for (let i = 0; i < n; i++) { // wedges, the one at the top the largest
    const key = i === 6 || i === 7, o = key ? 0.75 : 0.45, far = ARCH + (key ? 3.6 : 2.6 + 0.3 * (i % 2)), g = 0.06;
    const at = (k: number, r: number, zz: number): V => { const a = ((i + k) / n) * Math.PI; return [-r * Math.cos(a), SPRING + r * Math.sin(a), zz]; };
    m.at(1.02 + 0.07 * (i % 2)).quad(at(g, far, z + o), at(g, ARCH, z + o), at(1 - g, ARCH, z + o), at(1 - g, far, z + o)).at(0.72);
    m.quad(at(g, ARCH, z), at(1 - g, ARCH, z), at(1 - g, ARCH, z + o), at(g, ARCH, z + o)).quad(at(g, far, z), at(g, ARCH, z), at(g, ARCH, z + o), at(g, far, z + o)).quad(at(1 - g, ARCH, z), at(1 - g, far, z), at(1 - g, far, z + o), at(1 - g, ARCH, z + o)).at(1.05).quad(at(1 - g, far, z), at(g, far, z), at(g, far, z + o), at(1 - g, far, z + o));
  }
  for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const long = j % 2 ? 2.2 : 3.2, a = s < 0 ? -ARCH - long : ARCH; m.at(1 + 0.06 * chance(j, 50 + s)).slab(a, j * 1.57 + 0.06, z, a + long, (j + 1) * 1.57 - 0.06, z + 0.3); }
};

/** A tower that has lost its top: a ring of wall, broken down further on one side. */
const stump = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 11, t = 3.2, H = 30, top = (i: number) => { const k = ((i % n) * 24) / n, a = (k / 24) * TAU; return H * (0.66 + 0.3 * Math.cos(a + 0.6)) + 1.6 * (chance(k, 92) - 0.5); };
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, ya = top(i), yb = top(i + 1);
    m.at(0.95).quad(round(a, -6, R + 2), round(b, -6, R + 2), round(b, 5, R), round(a, 5, R)).quad(round(a, 5, R), round(b, 5, R), round(b, yb, R), round(a, ya, R));
    m.at(0.7).quad(round(b, 0, R - t), round(a, 0, R - t), round(a, ya, R - t), round(b, yb, R - t)).at(1.08).quad(round(a, ya, R), round(b, yb, R), round(b, yb, R - t), round(a, ya, R - t));
    if (!rich) continue;
    for (let j = 0; j < 9; j++) { const y = 5 + j * 2.5; if (y + 2.5 < Math.min(ya, yb) && chance(i, j + 34) < 0.35) proud(m.at(0.95 + 0.14 * chance(i, j)), a + 0.002, b - 0.002, y + 0.08, y + 2.4, R * 0.995, 0.35); }
  }
};

export const walls: Forms = {
  /** A box that carries whatever stands on it, such as the ground inside a moat. A ruin keeps it. */
  terrace: { size: [1, 1, 1], stretch: Infinity, fine: (m) => m.box(-0.5, -0.2, -0.5, 0.5, 1, 0.5, 'b'), plain: (m) => m.box(-0.5, -0.2, -0.5, 0.5, 1, 0.5, 'b') },
  /** A face of squared stone, to lay on a plain wall: for houses, and for walls as high as a town's. */
  ashlar: { size: [16, 10, 0.3], stretch: [1.5, 1.5, 1.5], plain: 'bare', fine: (m) => ashlar(m, 16, 10, 1.25, 2.7, 0.28) },
  'ashlar-great': { size: [40, 32, 0.5], stretch: [1.6, 1.6, 1.5], plain: 'bare', fine: (m) => ashlar(m, 40, 32, 2.3, 5, 0.45, 0.33) },
  /** For a fortress, where one piece covers a whole side of a tower. */
  'ashlar-vast': { size: [76, 60, 0.6], stretch: [1.7, 2.2, 1.5], plain: 'bare', fine: (m) => ashlar(m, 76, 60, 3.2, 7.6, 0.55, 0.24) },
  /** The sloping foot of a great wall. */
  batter: {
    size: [30, 9, 4], stretch: [1.5, 1.6, 1.6],
    fine: (m) => { m.at(0.97).quad([-15, -1, 4], [15, -1, 4], [15, 9, 0], [-15, 9, 0]).tri([15, -1, 4], [15, -1, 0], [15, 9, 0]).tri([-15, -1, 0], [-15, -1, 4], [-15, 9, 0]); for (let j = 1; j < 5; j++) { const y = j * 1.9, z = 3.6 - y * 0.4; m.at(0.74).quad([-15, y - 0.06, z + 0.06], [15, y - 0.06, z + 0.06], [15, y + 0.06, z + 0.01], [-15, y + 0.06, z + 0.01]); } },
    plain: (m) => m.at(0.97).quad([-15, -1, 4], [15, -1, 4], [15, 9, 0], [-15, 9, 0]).tri([15, -1, 4], [15, -1, 0], [15, 9, 0]).tri([-15, -1, 0], [-15, -1, 4], [-15, 9, 0]),
  },
  /** A bay of battlements. y = 0 is the wall walk, and z = 0 the middle of the parapet, which is 2.2 thick. +z is outside. */
  battlement: { size: [BW, 7.15, 2.8], stretch: [1.5, 1.2, 1.2], fine: (m) => battlement(m, true), plain: (m) => battlement(m, false) },
  /** Stones that carry a parapet out over the foot of a square tower. y = 0 is their foot. Put the battlements 3 further out. */
  corbels: {
    size: [12, 5, 4.2], stretch: [1.5, 1.3, 1.3],
    fine: (m) => { for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; m.at(0.85).box(x - 0.7, 0, 0, x + 0.7, 1.7, 1.4, 'k').at(0.92).box(x - 0.7, 1.7, 0, x + 0.7, 3.4, 2.8, 'k').at(1).box(x - 0.7, 3.4, 0, x + 0.7, 4.2, 4, 'kt'); } m.at(1.02).box(-6, 4.2, 0, 6, 5, 4.2, 'klr'); },
    plain: (m) => { for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; m.at(0.92).quad([x - 0.7, 0, 0.5], [x + 0.7, 0, 0.5], [x + 0.7, 4.2, 4], [x - 0.7, 4.2, 4]).tri([x + 0.7, 0, 0.5], [x + 0.7, 4.2, 0], [x + 0.7, 4.2, 4]).tri([x - 0.7, 4.2, 0], [x - 0.7, 0, 0.5], [x - 0.7, 4.2, 4]); } m.at(1.02).box(-6, 4.2, 0, 6, 5, 4.2, 'klr'); },
  },
  /** A round tower's shaft, and its top. Stand the top 4 x its stretch below where the shaft ends, and as wide as 42 to 36. */
  drum: { size: [(R + 2) * 2, DH, (R + 2) * 2], stretch: [2, 2.6, 2], fine: (m) => drum(m, true), plain: (m) => drum(m, false) },
  'drum-top': { size: [TOP * 2, 12, TOP * 2], stretch: [2, 1.5, 2], fine: (m) => crest(m, true), plain: (m) => crest(m, false) },
  'broken-drum': { size: [(R + 2) * 2, 30, (R + 2) * 2], stretch: [2, 4, 2], fine: (m) => stump(m, true), plain: (m) => stump(m, false) },

  /** A slit to shoot through, in a frame of dressed stone. */
  arrowslit: {
    size: [2.2, 7, 0.4], stretch: 1.5,
    fine: (m) => { m.at(1.04).slab(-1.1, 0, -0.5, -0.45, 7, 0.3).slab(0.45, 0, -0.5, 1.1, 7, 0.3).slab(-1.1, 7 - 0.7, -0.5, 1.1, 7, 0.4).slab(-1.1, 0, -0.5, 1.1, 0.5, 0.4).at(0.16).quad([-0.45, 0.5, 0.08], [0.45, 0.5, 0.08], [0.45, 6.3, 0.08], [-0.45, 6.3, 0.08]); },
    plain: (m) => m.at(1).slab(-1.1, 0, -0.5, 1.1, 7, 0.1).at(0.16).quad([-0.45, 0.5, 0.15], [0.45, 0.5, 0.15], [0.45, 6.3, 0.15], [-0.45, 6.3, 0.15]),
  },
  /** Three such slits in a row, 22 apart, for long walls. */
  'arrowslit-row': {
    size: [66, 7, 0.4], stretch: [1.5, 1.5, 1.5],
    fine: (m) => { for (const x of [-22, 0, 22]) m.at(1.04).slab(x - 1.1, 0, -0.5, x - 0.45, 7, 0.3).slab(x + 0.45, 0, -0.5, x + 1.1, 7, 0.3).slab(x - 1.1, 6.3, -0.5, x + 1.1, 7, 0.4).slab(x - 1.1, 0, -0.5, x + 1.1, 0.5, 0.4).at(0.16).quad([x - 0.45, 0.5, 0.08], [x + 0.45, 0.5, 0.08], [x + 0.45, 6.3, 0.08], [x - 0.45, 6.3, 0.08]); },
    plain: (m) => { for (const x of [-22, 0, 22]) m.at(1).slab(x - 1.1, 0, -0.5, x + 1.1, 7, 0.1).at(0.16).quad([x - 0.45, 0.5, 0.15], [x + 0.45, 0.5, 0.15], [x + 0.45, 6.3, 0.15], [x - 0.45, 6.3, 0.15]); },
  },
  /** An arch 12 wide and 17 high at its crown, in a slab of wall 20 by 26 and 2 thick. */
  archway: { size: [AW, AH, 2.8], stretch: [1.6, 1.4, 1.5], fine: (m) => archway(m, true), plain: (m) => archway(m, false) },
  /** One leaf of a gate, covered with broad strips of iron. Hinged at x = -3. */
  'gate-leaf': {
    size: [6, 16, 0.9], stretch: [1.6, 1.5, 1.5],
    fine: (m) => {
      m.at(0.9).box(-3, 0.3, -0.3, 3, 16, 0.3).box(-3, -0.3, -0.25, -2.5, 0.3, 0.25, 't');
      for (const s of [1, -1]) {
        const q = (x0: number, y0: number, x1: number, y1: number, o: number) => (s > 0 ? m.box(x0, y0, 0.3, x1, y1, o, 'k') : m.box(x0, y0, -o, x1, y1, -0.3, 'f'));
        for (let i = 0; i < 5; i++) { m.at(1.05 + 0.12 * (i % 2)); q(-2.95 + i * 1.19, 0.35, -2.95 + i * 1.19 + 1.05, 15.9, 0.36); }
        for (let j = 0; j < 5; j++) { m.at(1.3); q(-3, 1 + j * 3.4, 3, 1.9 + j * 3.4, 0.43); for (let i = 0; i < 5; i++) { m.at(1.6); const x = -2.42 + i * 1.19, y = 1.45 + j * 3.4; q(x - 0.14, y - 0.14, x + 0.14, y + 0.14, 0.55); } }
      }
    },
    plain: (m) => { m.at(1.1).box(-3, 0.3, -0.36, 3, 16, 0.36).box(-3, -0.3, -0.25, -2.5, 0.3, 0.25, 't'); for (let j = 0; j < 5; j++) m.at(1.3).box(-3.02, 1 + j * 3.4, -0.43, 3, 1.9 + j * 3.4, 0.43, 'lrtb'); },
  },
  /** A grating of iron that drops in front of a gate. Its points are at y = 0. */
  portcullis: {
    size: [12.6, 13, 0.6], stretch: [1.5, 1.5, 1.5],
    fine: (m) => {
      for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5; m.at(1).box(x - 0.16, 1, -0.16, x + 0.16, 13, 0.16, 'b').lathe([[0, 0], [0.26, 1]], 4, undefined, x, 0); }
      for (let j = 0; j < 8; j++) { const y = 1.6 + j * 1.5; m.at(1.25).box(-6.3, y - 0.15, -0.28, 6.3, y + 0.15, 0.28); }
    },
    plain: (m) => { for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5; m.at(1).tri([x - 0.2, 13, 0.1], [x, 0, 0.1], [x + 0.2, 13, 0.1]).tri([x + 0.2, 13, -0.1], [x, 0, -0.1], [x - 0.2, 13, -0.1]); } for (let j = 0; j < 8; j++) { const y = 1.6 + j * 1.5; m.at(1.25).quad([-6.3, y - 0.15, 0.2], [6.3, y - 0.15, 0.2], [6.3, y + 0.15, 0.2], [-6.3, y + 0.15, 0.2]).quad([6.3, y - 0.15, -0.2], [-6.3, y - 0.15, -0.2], [-6.3, y + 0.15, -0.2], [6.3, y + 0.15, -0.2]); } },
  },
  /** A flight of stone steps along a wall, rising towards +x. Put a block under any but the lowest. */
  'wall-stair': {
    size: [16, 12, 5], stretch: [1.5, 1.5, 1.4],
    fine: (m) => { for (let i = 0; i < 16; i++) { const x = -8 + i, y = (i + 1) * 0.75; m.at(1.04).quad([x, y, 5], [x + 1, y, 5], [x + 1, y, 0], [x, y, 0]).at(0.68).quad([x, y - 0.75, 0], [x, y - 0.75, 5], [x, y, 5], [x, y, 0]).at(0.95).quad([x, -1, 5], [x + 1, -1, 5], [x + 1, y, 5], [x, y, 5]); } m.at(0.95).quad([8, -1, 5], [8, -1, 0], [8, 12, 0], [8, 12, 5]); for (let i = 0; i < 16; i++) { const x = -8 + i, y = (i + 1) * 0.75; m.at(0.85).quad([x + 1, -1, 0], [x, -1, 0], [x, y, 0], [x + 1, y, 0]); } },
    plain: (m) => m.at(0.95).quad([-8, 0.4, 5], [8, 12, 5], [8, 12, 0], [-8, 0.4, 0]).quad([-8, -1, 5], [8, -1, 5], [8, 12, 5], [-8, 0.4, 5]).quad([8, -1, 5], [8, -1, 0], [8, 12, 0], [8, 12, 5]).quad([-8, -1, 0], [-8, -1, 5], [-8, 0.4, 5], [-8, 0.4, 0]).at(0.85).quad([8, -1, 0], [-8, -1, 0], [-8, 0.4, 0], [8, 12, 0]),
  },
};
