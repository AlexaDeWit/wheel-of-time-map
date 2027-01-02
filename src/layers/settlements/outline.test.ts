import { expect, it } from 'vitest';
import { allKits } from '../../kits/found';
import { raiseBuilding } from '../../kits/plots';
import { formOf, modelled } from '../../kits/shapes';
import { OUTLINE } from '../../kits/andor/palace-hill';
import { outlineOf } from './outline';
import type { Part, Town } from './plan';
import { Walkable, walkOf } from './spot';

const alone = (parts: unknown[]) => walkOf({ homes: [], parts: parts as Part[], streets: [], lanes: [], radius: 1000, blocked: () => false } as unknown as Town, outlineOf);
const built = (id: string) => { for (const kit of allKits) for (const b of kit.buildings) if (b.id === id) return raiseBuilding(kit, b); throw new Error(id); };

it("leaves the lawns beside the Royal Palace's hill open, and the plaza before its gates", () => {
  const parts = built('royal-palace-caemlyn'), hill = parts.find((p) => p.shape === 'andor:terrace-hill')!, on = new Walkable(alone(parts));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) expect(on.solid(hill.x + x * 0.46 * hill.w, hill.z + z * 0.46 * hill.d), `corner ${x}, ${z}`).toBe(false);
  for (const x of [-150, 150]) expect(on.solid(hill.x + x, hill.z + 480), `plaza at ${x}`).toBe(false);
  // The hill is ground to stand on (decks.ts), so what stops people is the palace on it, and the wall all the way round but for its gates.
  for (const [x, z] of [[0, 0], [0, -100]]) expect(on.solid(hill.x + x, hill.z + z), `palace at ${x}, ${z}`).toBe(true);
  const open = OUTLINE.flatMap(([ax, az, kind], i) => { const [bx, bz] = OUTLINE[(i + 1) % OUTLINE.length]; return (kind === 'wall' || kind === 'rough') && [0.2, 0.4, 0.6, 0.8].some((t) => !on.solid(hill.x + ax + (bx - ax) * t, hill.z + az + (bz - az) * t, 3)) ? [`${i}: ${kind}`] : []; });
  expect(open).toEqual([]);
});

/** Feet between an edge that stops people and the nearest thing that is drawn there. A round tower in its box comes to 20. */
const NEAR = 30, CELL = 10;
it('stops nobody where nothing is drawn, at any building', () => {
  const unseen: string[] = [];
  for (const kit of allKits) for (const b of kit.buildings) {
    const parts = raiseBuilding(kit, b), { solid } = alone(parts);
    let wide = false;
    for (let o = 0; o < solid.length; o += 6) wide ||= Math.min(solid[o + 4], solid[o + 5]) > NEAR;
    if (!wide) continue;
    const drawn = new Set<string>(), reach = Math.ceil(NEAR / CELL);
    for (const p of parts) if (p.up < 14) {
      const f = p.shape.includes(':') ? formOf(p.shape) : null, c = Math.cos(p.turn), s = Math.sin(p.turn), mark = (u: number, v: number) => drawn.add(`${Math.round((p.x + u * c - v * s) / CELL)}/${Math.round((p.z + u * s + v * c) / CELL)}`);
      const line = (au: number, av: number, bu: number, bv: number) => { const n = Math.ceil(Math.hypot(bu - au, bv - av) / CELL); for (let i = 0; i <= n; i++) mark(au + ((bu - au) * i) / (n || 1), av + ((bv - av) * i) / (n || 1)); };
      if (!f) { for (const e of [-0.5, 0.5]) { line(-p.w / 2, e * p.d, p.w / 2, e * p.d); line(e * p.w, -p.d / 2, e * p.w, p.d / 2); } continue; }
      const { pos } = modelled(f.plain === 'bare' ? f.fine : f.plain), u = p.w / f.size[0], v = p.d / f.size[2];
      for (let t = 0; t < pos.length; t += 9) for (let k = 0; k < 9; k += 3) { const q = t + ((k + 3) % 9); line(pos[t + k] * u, pos[t + k + 2] * v, pos[q] * u, pos[q + 2] * v); }
    }
    const seen = (x: number, z: number) => { const i = Math.round(x / CELL), j = Math.round(z / CELL); for (let a = -reach; a <= reach; a++) for (let e = -reach; e <= reach; e++) if (drawn.has(`${i + a}/${j + e}`)) return true; return false; };
    let n = 0, at = '';
    for (let o = 0; o < solid.length; o += 6) {
      const [x, z, c, s, w, d] = solid.subarray(o, o + 6);
      if (Math.min(w, d) <= NEAR) continue;
      for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = x + (u * w * c - v * d * s) / 2, pz = z + (u * w * s + v * d * c) / 2; if (!seen(px, pz)) { n++; at ||= `${px.toFixed(0)}, ${pz.toFixed(0)}`; } }
    }
    if (n) unseen.push(`${kit.id}/${b.id}: ${n}, first at ${at}`);
  }
  expect(unseen).toEqual([]);
}, 60_000);
