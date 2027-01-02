// Looks at a finished shape from all sides and finds where its inside shows: where the first thing an eye meets is the back
// of a face. Nothing is drawn there on the map, so one looks straight through it. Plain sums on a small grid, no graphics card.
import { shape } from '../layers/settlements/shapes';
import type { Form, Placed } from './format';
import { formOf, modelled } from './shapes';

/** Triangles in feet, nine numbers each, and for each triangle the number of the part it belongs to. */
export interface Faces { pos: ArrayLike<number>; of?: ArrayLike<number> }
export interface Hole { /** Square feet that show the inside, in the view that shows the most. */ area: number; turn: number; up: number; /** Parts whose backs one sees there, the worst first. */ parts: [number, number][]; /** One such spot. */ at: [number, number, number] }

const unit = new Map<string, ArrayLike<number>>();
/** The corners of a part, one unit across. */
function unitOf(name: string, plain: boolean): ArrayLike<number> {
  const key = `${name}|${plain}`;
  let it = unit.get(key);
  if (it) return it;
  if (!name.includes(':')) { const g = shape(name as Parameters<typeof shape>[0]); it = g.getAttribute('position').array; }
  else {
    const form: Form = formOf(name), make = plain ? form.plain : form.fine;
    it = make === 'bare' ? [] : modelled(make).pos.map((v, i) => v / form.size[i % 3]);
  }
  unit.set(key, it);
  return it;
}
/** All the faces of a building. Whole trees are left out: their leaves are open on purpose. */
export function facesOf(parts: readonly Placed[], plain = false): { pos: Float32Array; of: Int32Array } {
  const own = parts.map((p) => (p.shape.startsWith('tree-') ? [] : unitOf(p.shape, plain)));
  const pos = new Float32Array(own.reduce((n, o) => n + o.length, 0)), of = new Int32Array(pos.length / 9);
  let i = 0;
  parts.forEach((p, k) => {
    const c = Math.cos(p.turn), s = Math.sin(p.turn), o = own[k];
    of.fill(k, i / 9, (i + o.length) / 9);
    for (let j = 0; j < o.length; j += 3, i += 3) { const x = o[j] * p.w, z = o[j + 2] * p.d; pos[i] = p.x + x * c - z * s; pos[i + 1] = (p.up ?? 0) + o[j + 1] * p.h; pos[i + 2] = p.z + x * s + z * c; }
  });
  return { pos, of };
}

/** What lies lower is ground to somebody in the street. */
const STREET = 1.6;
/** What stands above somebody's knees, seen from above: a street is where nothing does. */
function roofOver({ pos }: Faces, above: number): (x: number, z: number) => boolean {
  if (!pos.length) return () => false;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.length; i += 3) { x0 = Math.min(x0, pos[i]); x1 = Math.max(x1, pos[i]); z0 = Math.min(z0, pos[i + 2]); z1 = Math.max(z1, pos[i + 2]); }
  const one = Math.max(1, (x1 - x0) / 500, (z1 - z0) / 500), W = Math.ceil((x1 - x0) / one) + 1, map = new Uint8Array(W * (Math.ceil((z1 - z0) / one) + 1));
  for (let t = 0; t < pos.length; t += 9) {
    if (Math.max(pos[t + 1], pos[t + 4], pos[t + 7]) < above) continue;
    const [ax, az, bx, bz, cx, cz] = [0, 2, 3, 5, 6, 8].map((k) => (pos[t + k] - (k % 3 ? z0 : x0)) / one), area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    for (let j = Math.floor(Math.min(az, bz, cz)); j <= Math.max(az, bz, cz); j++) for (let i = Math.floor(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) {
      const x = i + 0.5, z = j + 0.5, g = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area, f = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / area;
      if (g >= 0 && f >= 0 && g + f <= 1) for (const q of [0, -1, 1, -W, W]) map[j * W + i + q] = 1; // and a step round it, for walls that lean
    }
  }
  return (x, z) => { const i = Math.floor((x - x0) / one), j = Math.floor((z - z0) / one); return i >= 0 && i < W && j >= 0 && map[j * W + i] === 1; };
}
/** From the street, looking up at the eaves and along the gables. */
export const BELOW: readonly (readonly [turn: number, up: number])[] = [0.35, 1.2, 1.95, 2.8, 3.5, 4.35, 5.1, 5.95].map((turn) => [turn, -0.35] as const);

/** From all round: eight sides at eye height, and four from roof height and above. */
export const ROUND: readonly (readonly [turn: number, up: number])[] = [...Array.from({ length: 8 }, (_, i) => [((i + 0.21) / 8) * 2 * Math.PI, 0.05] as const), [0.5, 0.5], [2.07, 0.9], [3.64, 0.5], [5.21, 0.9]];

/** The view that shows most of the inside. `ground` is the height of the ground, which hides what is below it. Two faces
 *  less than `thin` feet apart count as one sheet. */
export function hollow({ pos, of }: Faces, { cells = 400, step = 0, views = ROUND, ground = 0, thin = 0.12 }: { cells?: number; step?: number; views?: typeof ROUND; ground?: number | null; thin?: number } = {}): Hole {
  let worst: Hole = { area: 0, turn: 0, up: 0, parts: [], at: [0, 0, 0] };
  const n = pos.length / 3, px = new Float32Array(n), py = new Float32Array(n), pd = new Float32Array(n);
  const over = views.some(([, up]) => up < 0) ? roofOver({ pos }, STREET) : null;
  for (const [turn, up] of views) {
    // `to` points at the eye, `r` right and `u` up in its view
    const to = [Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn)], r = [Math.cos(turn), 0, -Math.sin(turn)], u = [-Math.sin(up) * Math.sin(turn), Math.cos(up), -Math.sin(up) * Math.cos(turn)];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      px[i] = x * r[0] + z * r[2]; py[i] = x * u[0] + y * u[1] + z * u[2]; pd[i] = x * to[0] + y * to[1] + z * to[2];
      if (px[i] < x0) x0 = px[i]; if (px[i] > x1) x1 = px[i]; if (py[i] < y0) y0 = py[i]; if (py[i] > y1) y1 = py[i];
    }
    const one = step || Math.max(x1 - x0, y1 - y0) / cells, W = Math.ceil((x1 - x0) / one) + 1, H = Math.ceil((y1 - y0) / one) + 1;
    const front = new Float32Array(W * H).fill(-Infinity), back = new Float32Array(W * H).fill(-Infinity), who = new Int32Array(W * H);
    if (ground !== null && up > 0) for (let j = 0; j < H; j++) { const v = y0 + (j + 0.5) * one; front.fill((ground - v * u[1]) / to[1], j * W, j * W + W); } // y = v * u.y + d * to.y
    for (let t = 0; t < n; t += 3) {
      const ax = px[t], ay = py[t], bx = px[t + 1], by = py[t + 1], cx = px[t + 2], cy = py[t + 2], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-9) continue;
      const near = area > 0 ? front : back, i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / one - 0.5)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - x0) / one - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / one - 0.5)), j1 = Math.min(H - 1, Math.floor((Math.max(ay, by, cy) - y0) / one - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * one, y = y0 + (j + 0.5) * one, g = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area, f = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
        if (g < 0 || f < 0 || g + f > 1) continue;
        const d = pd[t] + f * (pd[t + 1] - pd[t]) + g * (pd[t + 2] - pd[t]), k = j * W + i;
        if (up < 0 && y * u[1] + d * to[1] < STREET) continue; // under the earth, or lying on it
        if (d > near[k]) { near[k] = d; if (near === back) who[k] = t / 3; }
      }
    }
    let seen = 0, at = -1; const by = new Map<number, number>();
    for (let k = 0; k < W * H; k++) if (back[k] > front[k] + thin) {
      // a single cell is the seam between two faces
      const i = k % W, open = (q: number) => back[q] > front[q] + thin;
      if (i === 0 || i === W - 1 || k < W || k >= W * (H - 1) || !open(k - 1) || !open(k + 1) || !open(k - W) || !open(k + W)) continue;
      if (up < 0) { const x = x0 + (i + 0.5) * one, y = y0 + (Math.floor(k / W) + 0.5) * one, d = (STREET - y * u[1]) / to[1]; if (over!(x * r[0] + y * u[0] + d * to[0], x * r[2] + y * u[2] + d * to[2])) continue; } // nobody looks up into a house out of the earth
      seen++; const p = of ? of[who[k]] : 0; by.set(p, (by.get(p) ?? 0) + 1); if (at < 0) at = k;
    }
    if (seen * one * one > worst.area) {
      const x = x0 + ((at % W) + 0.5) * one, y = y0 + (Math.floor(at / W) + 0.5) * one, d = back[at];
      worst = { area: seen * one * one, turn, up, parts: [...by].map(([p, c]): [number, number] => [p, c * one * one]).sort((a, b) => b[1] - a[1]), at: [0, 1, 2].map((q) => x * r[q] + y * u[q] + d * to[q]) as [number, number, number] };
    }
  }
  return worst;
}
