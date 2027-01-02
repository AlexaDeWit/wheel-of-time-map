// Where each piece of the Ways goes: a few shapes, laid out some nine hundred times. Pure, in the feet of net.ts.
import { BRIDGE, CAUSEWAY, LANE, LEVEL, R, RISE } from '../../kits/ogier/ways';
import { chance } from '../../kits/model';
import { BRIDGES, GATE_AT, GATES, island, ISLANDS, RAMPS, SIGNS } from './net';

/** One piece. `turn` is as for Raise.from. `reach` is how far from its middle it goes. */
export interface Piece { part: string; x: number; y: number; z: number; turn: number; reach: number; size?: readonly [number, number, number] }
const TAU = Math.PI * 2, apart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Where the rail of an island opens: to each side of a direction, in radians. */
function openings(id: string): { a: number; back: number; on: number }[] {
  const { gate } = island(id), toward = (to: string) => Math.atan2(island(to).z - island(id).z, island(to).x - island(id).x), wide = (w: number) => ({ back: w / R, on: w / R });
  return [
    ...(gate ? [{ a: gate.a, ...wide(LANE + 2.4) }] : []), ...BRIDGES.flatMap((b) => (b.from === id ? [b.to] : b.to === id ? [b.from] : [])).map((to) => ({ a: toward(to), ...wide(9.6) })),
    ...RAMPS.flatMap((r) => [...(r.from === id ? [{ a: r.a, back: 0.16, on: 0.56 }] : []), ...(r.to === id ? [{ a: r.a, back: 0.56, on: 0.16 }] : [])]),
  ];
}
export function spread(): Piece[] {
  const out: Piece[] = [], put = (part: string, x: number, y: number, z: number, turn: number, reach: number, size?: Piece['size']) => { out.push({ part, x, y, z, turn, reach, size }); };
  ISLANDS.forEach((i, n) => {
    put('ways-island', i.x, i.y, i.z, n * 1.3, R);
    const face = i.gate?.a ?? 0.6; // each Guiding looks at whoever comes in by its gate
    for (const part of ['ways-guiding', 'ways-guiding-script']) put(part, i.x, i.y, i.z, face - Math.PI / 2, 15);
    for (let k = 0; k < 6; k++) { const a = n + k * 2.4, q = 14 + 38 * chance(k, n); put('ways-flakes', i.x + q * Math.cos(a), i.y, i.z + q * Math.sin(a), a, 5); }
    const open = openings(i.id);
    for (let k = 0; k < 46; k++) { const a = ((k + 0.5) / 46) * TAU; if (open.some((o) => { const d = apart(a, o.a); return d > -o.back && d < o.on; }) || chance(k, n + 30) < 0.07) continue; put(chance(k, n + 40) < 0.2 ? 'ways-rail-broken' : 'ways-rail', i.x + (R - 1.9) * Math.cos(a), i.y, i.z + (R - 1.9) * Math.sin(a), a + Math.PI / 2, 5); }
  });
  for (const { x, z, y, gate } of GATES) {
    const c = Math.cos(gate.a), s = Math.sin(gate.a), at = (u: number, v: number) => [x + u * c - v * s, z + u * s + v * c] as const, go = (part: string, u: number, v: number, turn: number, reach: number) => { const [p, q] = at(u, v); put(part, p, y, q, turn, reach); };
    go('ways-causeway', GATE_AT + 2 - CAUSEWAY, 0, gate.a - Math.PI / 2, CAUSEWAY + LANE);
    for (let u = 9; u < GATE_AT - 1; u += 8) go('ways-line', u, 0, gate.a - Math.PI / 2, 5);
    for (let k = 0; k < 11; k++) for (const v of [-1, 1]) if (chance(k, gate.a * 9 + v) > 0.1) go(chance(k, gate.a * 7 + v) < 0.22 ? 'ways-rail-broken' : 'ways-rail', R + 5 + k * 8, v * (LANE - 0.6), gate.a, 5);
  }
  for (const b of BRIDGES) { const p = island(b.from), q = island(b.to); put(b.trap ? 'ways-bridge-trap' : b.broken ? 'ways-bridge-fallen' : 'ways-bridge', (p.x + q.x) / 2, p.y, (p.z + q.z) / 2, Math.atan2(q.z - p.z, q.x - p.x), BRIDGE / 2 + RISE); }
  for (const r of RAMPS) { const i = island(r.from); put('ways-ramp', i.x, i.y, i.z, r.a, 92 + LEVEL / 2); }
  for (const s of SIGNS) for (const part of s.broken ? ['ways-sign-broken'] : ['ways-sign', 'ways-sign-script']) put(part, s.x, s.y, s.z, s.a + Math.PI / 2, 7);
  // At the foot of one bridge the stone has closed round whoever set it off.
  const trap = BRIDGES.find((b) => b.trap)!, p = island(trap.from), q = island(trap.to), a = Math.atan2(q.z - p.z, q.x - p.x), c = Math.cos(a), s = Math.sin(a), by = (u: number, v: number) => [p.x + u * c - v * s, p.z + u * s + v * c] as const;
  const [mx, mz] = by(48, 0); put('ways-swollen', mx, p.y, mz, a, 13);
  ([['wolf', 46, -3, 2.6, 4.1], ['goat', 50, 2.6, 0.9, 5.2], ['ram', 53, -1.5, 1.4, 6]] as const).forEach(([who, u, v, turn, deep]) => { const [x, z] = by(u, v); put(`trolloc-${who}`, x, p.y - deep, z, a + turn, 9); });
  return out;
}
