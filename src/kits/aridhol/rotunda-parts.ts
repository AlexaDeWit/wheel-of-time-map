// The one round dome as big as a hill (EotW 19), cut into 24 slices so that each has detail enough for somebody at its foot.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';

const R = 150, SLICES = 24, HALF = Math.PI / SLICES, EYE = 0.13;
/** Its height at t of the way up, and how far in from the foot. */
const curve = (t: number): [r: number, y: number] => [R * Math.cos(t), 24 + 122 * Math.sin(t)];
const LAST = Math.acos(EYE);
/** `top` is where the open eye begins. */
export const ARCH = { top: 24 + 122 * Math.sin(LAST) };
/** A point at s (-1 to 1) across the slice, r out from the middle of the dome. The slice's foot is at z = 0. */
const at = (s: number, r: number, y: number): V => [r * Math.sin(s * HALF), y, r * Math.cos(s * HALF) - R];
function gore(m: Model, rich: boolean, door: boolean) {
  const cols = rich ? 6 : 1, rows = rich ? 16 : 5, thick = (t: number) => 9 - 6 * (t / LAST), W = door ? 0.56 : 0;
  // The low wall at the foot, with a way in under an arch.
  const head = (s: number) => 9 + 9 * Math.sqrt(Math.max(0, 1 - (s / W) ** 2)), xs = door ? (rich ? [-1, -0.8, -0.56, -0.5, -0.36, -0.18, 0, 0.18, 0.36, 0.5, 0.56, 0.8, 1] : [-1, -0.56, 0, 0.56, 1]) : rich ? [-1, -0.67, -0.33, 0, 0.33, 0.67, 1] : [-1, 1];
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], open = door && Math.abs(a + b) / 2 < W, lo = (s: number) => (open ? head(s) : -1), k = rich && !open ? 8 : rich ? 2 : 1;
    for (let j = 0; j < k; j++) { const y = (s: number, u: number) => lo(s) + (24 - lo(s)) * u, u = j / k, v = (j + 1) / k, tone = rich ? 0.94 + 0.12 * chance(i * 5 + j, 3) : 0.98; m.at(tone).quad(at(a, R, y(a, u)), at(b, R, y(b, u)), at(b, R, y(b, v)), at(a, R, y(a, v))).at(tone * 0.76).quad(at(b, R - 9, y(b, u)), at(a, R - 9, y(a, u)), at(a, R - 9, y(a, v)), at(b, R - 9, y(b, v))); }
    if (open) m.at(0.6).quad(at(b, R, lo(b)), at(a, R, lo(a)), at(a, R - 9, lo(a)), at(b, R - 9, lo(b)));
  }
  if (door) for (const s of [-1, 1]) { const q = [at(s * W, R, -1), at(s * W, R - 9, -1), at(s * W, R - 9, 9), at(s * W, R, 9)]; m.at(0.7); if (s < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  // The shell. Inside it has coffers, each a step back from its frame.
  for (let j = 0; j < rows; j++) {
    const t = (LAST * j) / rows, u = (LAST * (j + 1)) / rows, [r0, y0] = curve(t), [r1, y1] = curve(u), i0 = r0 - thick(t) * Math.cos(t), i1 = r1 - thick(u) * Math.cos(u), h0 = y0 - thick(t) * Math.sin(t) * 0.9, h1 = y1 - thick(u) * Math.sin(u) * 0.9;
    for (let i = 0; i < cols; i++) { const a = -1 + (2 * i) / cols, b = -1 + (2 * (i + 1)) / cols; m.at(rich ? 0.92 + 0.13 * chance(i, j + 7) - (chance(j, i + 30) < 0.07 ? 0.14 : 0) : 0.98).quad(at(a, r0, y0), at(b, r0, y0), at(b, r1, y1), at(a, r1, y1)); if (!rich) m.at(0.66).quad(at(b, i0, h0), at(a, i0, h0), at(a, i1, h1), at(b, i1, h1)); }
    if (!rich) continue;
    for (let i = 0; i < 2; i++) { // coffers
      const a = -1 + i, b = i, f = 0.13, e = 2.4 * (1 - j / rows) + 0.6, p = (s: number, v: number, back: number): V => at(s, i0 + (i1 - i0) * v + back * Math.cos(t), h0 + (h1 - h0) * v + back * Math.sin(t)), O = [[a, 0], [b, 0], [b, 1], [a, 1]] as const, I = [[a + f, 0.16], [b - f, 0.16], [b - f, 0.84], [a + f, 0.84]] as const;
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; m.at(0.76).quad(p(O[n][0], O[n][1], 0), p(O[k][0], O[k][1], 0), p(I[k][0], I[k][1], 0), p(I[n][0], I[n][1], 0)).at([0.5, 0.56, 0.68, 0.56][k]).quad(p(I[n][0], I[n][1], 0), p(I[k][0], I[k][1], 0), p(I[k][0], I[k][1], e), p(I[n][0], I[n][1], e)); }
      m.at(0.6).quad(p(I[1][0], I[1][1], e), p(I[0][0], I[0][1], e), p(I[3][0], I[3][1], e), p(I[2][0], I[2][1], e));
    }
  }
  // Three steps in the shell above the foot, as weight against its thrust.
  for (const [r, y] of [[R + 3.2, 24], [R + 1.2, 30]] as const) { const q = r - 7; for (let i = 0; i < cols; i++) { const a = -1 + (2 * i) / cols, b = -1 + (2 * (i + 1)) / cols; m.at(1.04).quad(at(a, r, y - 4), at(b, r, y - 4), at(b, r, y), at(a, r, y)).at(1.1).quad(at(a, r, y), at(b, r, y), at(b, q, y), at(a, q, y)).at(0.66).quad(at(b, r, y - 4), at(a, r, y - 4), at(a, q, y - 4), at(b, q, y - 4)); } }
}
const eye = (m: Model, rich: boolean) => { const r = R * EYE; m.at(1).lathe([[r - 3, -2.6], [r + 1.4, -2.6], [r + 1.4, 1.6], [r - 3, 1.6], [r - 3, -2.6]], rich ? 48 : 11, [0.66, 1.02, 1.1, 0.6]); };
export const rotunda: Forms = {
  gore: { size: [39.2, 146, 131], stretch: 1.3, fine: (m) => gore(m, true, false), plain: (m) => gore(m, false, false) },
  'gore-door': { size: [39.2, 146, 131], stretch: 1.3, fine: (m) => gore(m, true, true), plain: (m) => gore(m, false, true) },
  'gore-eye': { size: [42, 4.2, 42], stretch: 1.3, fine: (m) => eye(m, true), plain: (m) => eye(m, false) },
  'terrace-disc': { size: [100, 3, 100], stretch: 7, fine: (m) => m.at(1).lathe([[50, -1], [50, 3], [0, 3]], 64, [0.9, 1]), plain: (m) => m.at(1).lathe([[50, -1], [50, 3], [0, 3]], 24, [0.9, 1]) },
};
