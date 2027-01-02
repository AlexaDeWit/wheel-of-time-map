import { describe, expect, it } from 'vitest';
import { Biome, type Ctx, type Place } from '../../contracts';
import { slide, Soup, type Put, type V } from '../../core/solids';
import { allKits } from '../../kits/all';
import { raiseBuilding } from '../../kits/plots';
import { Draughtsman } from './draft';
import { Use, type Part } from './plan';
import { survey } from './site';
import { letsThrough, skinOf, solidOf, solidsIn } from './solid';
import { Names, numberSteps, type Numbers } from './stock';
import { WATER } from './kits';
import { WORKS } from './works';
import { worksOf } from './port';

function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }
const skins = (keys: string[]) => (k: number) => skinOf(solidOf(keys[k]));
const around = (ft: number, reach: number, x = 0, z = 0) => ({ a: { p: [0, 0] as [number, number], ft, reach }, mid: [-x, -z] as const });
const boxes = new WeakMap<object, number[]>();
/** The box round some triangles, worked out once: a kit uses the same few hundred shapes thousands of times. */
function boxOf(t: ArrayLike<number>): number[] {
  const known = boxes.get(t), b = known ?? [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  if (!known) { for (let i = 0; i < t.length; i++) { const k = (i % 3) * 2; b[k] = Math.min(b[k], t[i]); b[k + 1] = Math.max(b[k + 1], t[i]); } boxes.set(t, b); }
  return b;
}
/** How far what is solid reaches, and how far all that is not soft does: west, east, down, up, north, south. */
function reaches(parts: Part[]): [number[], number[]] {
  const keys = new Names(), stock = all(numberSteps(parts, keys, new Names())), { a, mid } = around(0, 1e5), got = [0, 0, 0, 0, 0, 0].map((_, i) => (i % 2 ? -Infinity : Infinity)), want = [...got];
  const grow = (o: number[], k: number, low: number, high: number) => { o[k * 2] = Math.min(o[k * 2], low); o[k * 2 + 1] = Math.max(o[k * 2 + 1], high); };
  solidsIn(stock, mid, a, (t, x, y, z, at) => {
    const b = boxOf(t);
    for (let k = 0; k < 3; k++) {
      const u = [b[0] * x[k], b[1] * x[k]], v = [b[2] * y[k], b[3] * y[k]], w = [b[4] * z[k], b[5] * z[k]];
      grow(got, k, at[k] + Math.min(...u) + Math.min(...v) + Math.min(...w), at[k] + Math.max(...u) + Math.max(...v) + Math.max(...w));
    }
  }, skins(keys.list));
  for (const p of parts) {
    if (p.shape.startsWith('tree-') || letsThrough(p.shape, p.mat) || Math.min(p.w, p.d) < 2 || p.h < 2) continue;
    const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)), x = (p.w * c + p.d * s) * 0.3, z = (p.w * s + p.d * c) * 0.3; // well within its box, which a shape need not fill
    grow(want, 0, p.x - x, p.x + x); grow(want, 1, p.up + p.h * 0.3, p.up + p.h * 0.6); grow(want, 2, p.z - z, p.z + z);
  }
  return [got, want];
}
const isSolidAllOver = (id: string, parts: Part[]) => { const [got, want] = reaches(parts); got.forEach((v, i) => { if (i % 2) expect(v, `${id}, side ${i}`).toBeGreaterThan(want[i] - 1); else expect(v, `${id}, side ${i}`).toBeLessThan(want[i] + 1); }); };

// A town draws its parts from one pool, and what is solid is read from the same numbers. So these two stand for every kit, also for those to come.
describe('what is solid in a town', () => {
  it.each(['tear', 'black-tower'])('every building of %s', (id) => {
    const kit = allKits.find((k) => k.id === id)!;
    for (const b of kit.buildings) isSolidAllOver(b.id, [...raiseBuilding(kit, b)].map((p) => ({ seed: 0.5, ...p, use: Use.Mark }) as unknown as Part));
  }, 30_000);
  it('every dock, bridge and fort by the water', () => { for (const id of Object.keys(WORKS)) isSolidAllOver(id, worksOf(WORKS[id].ferry === undefined ? [id, 0, 0, 0] : [id, 0, 0, 0, 700]) as Part[]); }, 30_000);
  it('not leaves, light and water, nor what lies flat', () => {
    expect(['strip/road', 'field/leaf', 'floor/stone', 'block/glow', 'block/leaf|3', `block/${WATER}`].map(solidOf)).toEqual(Array(6).fill(null));
    for (const key of ['block/stone', 'block/sail|2', 'dome/metal', 'tree-oak/leaf', 'block/crystal']) expect(solidOf(key), key).not.toBeNull();
  });
});

describe('a walk through a town', () => {
  const city = { id: 'baerlon', name: 'Baerlon', type: 'town', region: null, pos: [0, 0], importance: 1, status: 'inhabited', culture: 'andoran' } as unknown as Place;
  const ctx = { world: { lines: [], meta: { xMin: -100, xMax: 100 } }, terrain: { elevFt: () => 100, cover: () => ({ biome: Biome.Grassland, trees: 0, shore: 0 }) } } as unknown as Ctx;
  const by = new Draughtsman(), town = all(by.town({ key: 1, place: city, site: all(survey(ctx, [0, 0], 1500, [], true)).site }));
  const at = town.districts.reduce((m, d, i) => (d.houses > town.districts[m].houses ? i : m), 0), d = town.districts[at], close = all(by.close({ key: 1, district: at }));
  const soup = (x: number, z: number, reach: number, near = true) => {
    const s = new Soup(), { a, mid } = around(100, reach, x, z), put: Put = s.put(reach);
    const lay = ({ n, data }: Numbers, keys: string[], closely = false) => solidsIn({ n, data }, mid, a, put, skins(keys), closely);
    lay(d.far, town.keys, near); if (near) lay(close.stock, close.keys);
    return s;
  };
  /** Does this step go through the front of anything? */
  const pierces = ({ data, n }: Soup, p: V, q: V) => {
    for (let i = 0; i < n; i++) {
      const o = i * 12, side = (v: V) => (v[0] - data[o]) * data[o + 9] + (v[1] * (1.5 / 1.3) - data[o + 1]) * data[o + 10] + (v[2] - data[o + 2]) * data[o + 11], s0 = side(p), s1 = side(q);
      if (s0 <= 0 || s1 >= 0) continue;
      const t = s0 / (s0 - s1), h: V = [p[0] + (q[0] - p[0]) * t, (p[1] + (q[1] - p[1]) * t) * (1.5 / 1.3), p[2] + (q[2] - p[2]) * t], c = (k: number): V => [data[o + k] - h[0], data[o + k + 1] - h[1], data[o + k + 2] - h[2]], [a, b, e] = [c(0), c(3), c(6)];
      const cross = (u: V, v: V): V => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u: V, v: V) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], m = cross(a, b);
      if (dot(m, cross(b, e)) > 1e-9 && dot(m, cross(e, a)) > 1e-9) return true;
    }
    return false;
  };
  it('goes past every wall, through none, and never sticks for good', () => {
    let seed = 11, far = 0, tries = 0;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let run = 0; run < 6; run++) {
      const x = d.x + (dice() - 0.5) * d.half, z = d.z + (dice() - 0.5) * d.half, s = soup(x, z, 150);
      expect(s.n).toBeGreaterThan(50);
      let p: V = [0, 90, 0]; // from above the roofs, down to the street or onto a roof
      for (let k = 0; k < 9; k++) {
        const turn = dice() * 6.28, v = 8 + dice() * 25, fall = k < 5 ? -35 : (dice() - 0.5) * 12, from = p;
        for (let i = 0; i < 30; i++) {
          const q = slide(s, p, [(Math.cos(turn) * v) / 30, Math.max(5.5 - p[1], fall / 30), (Math.sin(turn) * v) / 30], 1 / 30);
          expect(pierces(s, p, q), `run ${run}, leg ${k}`).toBe(false);
          p = [q[0], Math.max(5.5, q[1]), q[2]];
        }
        far += Math.hypot(p[0] - from[0], p[2] - from[2]) / v; tries++;
      }
    }
    expect(far / tries).toBeGreaterThan(0.5); // more than half the way that an empty field would allow
  });
});
