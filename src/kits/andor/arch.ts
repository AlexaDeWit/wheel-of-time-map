// A slab of masonry with an open way through it under a vault, for gates of any size. Its name as a part should end in "arch".
import { chance, Model, type V } from '../model';

/** Width, height and depth, half the way through, how high its curve rises, and where that starts. */
export interface Arch { W: number; H: number; D: number; R: number; RISE: number; SPRING: number; /** How broad the ring of wedges is. */ ring?: number; /** How dark the inside is. */ deep?: number }
/** In one piece, for the vault runs right through it. `n` steps to the curve. */
export function arched(m: Model, n: number, rich: boolean, { W, H, D, R, RISE, SPRING, ring = 3.6, deep = 0.6 }: Arch) {
  const p = (k: number, r: number, z: number): V => { const a = (k / n) * Math.PI; return [-r * Math.cos(a), SPRING + (r - R + RISE) * Math.sin(a), z]; };
  for (const s of [1, -1]) {
    const z = (s * D) / 2, q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d));
    m.at(s > 0 ? 1 : 0.92);
    for (const k of [-1, 1]) { const [a, b] = k < 0 ? [-W / 2, -R] : [R, W / 2]; q([a, -1, z], [b, -1, z], [b, SPRING, z], [a, SPRING, z]); q([a, SPRING, z], [b, SPRING, z], [b, H, z], [a, H, z]); }
    for (let i = 0; i < n; i++) { const a = p(i, R, z), b = p(i + 1, R, z); q(a, b, [b[0], H, z], [a[0], H, z]); }
    if (!rich) continue;
    for (let i = 0; i < n; i++) { // the ring of wedges, and an outer moulding
      const key = i === (n - 1) / 2, far = R + ring, o = z + s * (key ? 1.4 : 0.9), g = 0.04;
      m.at(0.96 + 0.18 * (i % 2)); q(p(i + g, R, o), p(i + 1 - g, R, o), p(i + 1 - g, far, o), p(i + g, far, o));
      m.at(0.66); q(p(i + g, R, z), p(i + 1 - g, R, z), p(i + 1 - g, R, o), p(i + g, R, o)); m.at(0.72);
      q(p(i + g, far, z), p(i + g, R, z), p(i + g, R, o), p(i + g, far, o)); q(p(i + 1 - g, R, z), p(i + 1 - g, far, z), p(i + 1 - g, far, o), p(i + 1 - g, R, o));
      m.at(1.1); q(p(i + 1 - g, far, z), p(i + g, far, z), p(i + g, far, o), p(i + 1 - g, far, o));
    }
    const rows = Math.max(3, Math.round(SPRING / 2.6));
    for (const k of [-1, 1]) for (let j = 0; j < rows; j++) { const long = (j % 2 ? 0.83 : 1.22) * ring, a = k < 0 ? -R - long : R, y = (j * SPRING) / rows; m.at(1.02 + 0.06 * chance(j, 70 + k)); if (s > 0) m.slab(a, y + 0.1, z, a + long, y + SPRING / rows - 0.1, z + 0.9); else m.box(a, y + 0.1, z - 0.9, a + long, y + SPRING / rows - 0.1, z, 'k'); }
  }
  const ribs = rich ? 5 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < ribs; j++) { const a = -D / 2 + (j * D) / ribs, b = a + D / ribs; m.at(deep + (rich ? 0.05 * chance(i, j + 7) : 0)).quad(p(i + 1, R, b), p(i, R, b), p(i, R, a), p(i + 1, R, a)); }
  m.at(deep * 1.2).quad([-R, -1, D / 2], [-R, -1, -D / 2], [-R, SPRING, -D / 2], [-R, SPRING, D / 2]).quad([R, -1, -D / 2], [R, -1, D / 2], [R, SPRING, D / 2], [R, SPRING, -D / 2]);
  m.at(0.95).box(-W / 2, -1, -D / 2, W / 2, H, D / 2, 'fktb').at(1.06).quad([-W / 2, H, D / 2], [W / 2, H, D / 2], [W / 2, H, -D / 2], [-W / 2, H, -D / 2]);
}
/** What is carved on one face, drawn as on a wall with its back at z = 0, put on both faces of a slab `deep` thick. */
export function twice(m: Model, deep: number, draw: (on: Model) => void) {
  const on = new Model(); draw(on);
  for (const s of [1, -1]) for (let i = 0; i < on.pos.length; i += 3) { m.pos.push(s * on.pos[i], on.pos[i + 1], s * (on.pos[i + 2] + deep / 2)); m.shade.push(on.shade[i / 3]); }
}
