// The Rahad, over the river from Ebou Dar. Feet from the middle of the city.
//
// Told: it lies across the Eldar, reached by boat, with a landing of cracked gray stone steps. Canals run everywhere, as in the
// city, but mud has filled half of them, and the plain bridges have dirty, broken parapets. The streets are narrow, winding
// and roughly paved, between buildings of five or six floors that all look alike (LoC 13 and 52, ACoS 38).
// Ours: how large it is, where each canal and street runs, and where its two named houses stand.
import altaran from '../../kits/altaran';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import { Way } from '../../core/ways';
import { THICK, Use, type P2 } from './basics';
import { standing } from './dress';
import { GROUND, type Kit, type Look } from './kits';
import { house, type Builder } from './plan';
import { seeded } from './random';

/** Feet along the river from the middle to either end, and back from it. A block is LONG by DEEP, streets and all, and one is two rows of houses. */
const HALF = 2300, BACK = 1750, LONG = 215, DEEP = 104, LANE = 15, ROW = 36, CANAL = 30;
const made = (make: (r: Raise) => void): Placed[] => { const r = Raise.from(altaran.id, altaran.parts, common, 7); make(r); return r.parts; };

/** `at` is somewhere on the far bank: the quarter begins at the water on the city's side of it. */
export function* rahad(b: Builder, kit: Kit, look: Look, at: P2, seed: number): Generator<void, void> {
  const rng = seeded(seed), between = (p: number, q: number) => p + (q - p) * rng(), { blocked } = b.set, far = Math.hypot(...at), to: P2 = [-at[0] / far, -at[1] / far];
  // The bank before each stretch of it, and then the line that runs along.
  const reach = (x: number, z: number) => { let d = 0; while (d < 9000 && !blocked(x + to[0] * d, z + to[1] * d)) d += 40; return d < 9000 ? d : 1500; };
  const N = 12, raw = Array.from({ length: N + 1 }, (_, i) => { const u = ((i / N) * 2 - 1) * HALF; return blocked(at[0] - to[1] * u, at[1] + to[0] * u) ? NaN : reach(at[0] - to[1] * u, at[1] + to[0] * u); });
  const known = raw.filter((d) => !Number.isNaN(d)).sort((p, q) => p - q), usual = known[known.length >> 1] ?? 0, bank = raw.map((d) => (Number.isNaN(d) ? usual : Math.min(usual + 700, Math.max(usual - 700, d))));
  const edge = bank.map((_, i) => { const near = bank.slice(Math.max(0, i - 1), i + 2); return near.reduce((n, d) => n + d, 0) / near.length; });
  const shore = (u: number) => { const t = Math.min(N - 1e-6, Math.max(0, ((u / HALF + 1) / 2) * N)), i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return edge[i] * (1 - s) + edge[i + 1] * s; };
  const bends = [rng() * 6, rng() * 6, rng() * 6];
  /** u along the river, v back from it. */
  const spot = (u: number, v: number): P2 => {
    const p = u + 38 * Math.sin(v / 310 + bends[0]) + 16 * Math.sin(v / 120 + bends[1]), q = shore(u) - 70 - v - 30 * Math.sin(u / 380 + bends[2]);
    return [at[0] - to[1] * p + to[0] * q, at[1] + to[0] * p + to[1] * q];
  };
  const turnAt = (u: number, v: number) => { const [x0, z0] = spot(u - 20, v), [x1, z1] = spot(u + 20, v); return Math.atan2(z1 - z0, x1 - x0); };
  const inside = (u: number, v: number) => v >= 0 && Math.abs(u / HALF) ** 2.6 + (v / BACK) ** 2.6 < 1 + 0.16 * Math.sin(u / 260 + bends[1]) + 0.12 * Math.sin(v / 200 + bends[2]);

  // Lines across (streets up from the river) and lines along it. Every so often one is a canal.
  interface Line { at: number; canal: boolean; silted: boolean }
  const lines = (from: number, end: number, step: number, each: readonly [number, number]) => { const out: Line[] = []; for (let p = from, next = Math.round(between(...each)); p <= end; next--) { const canal = next === 0; if (canal) next = Math.round(between(...each)); out.push({ at: p + (canal ? CANAL / 2 : 0), canal, silted: rng() < 0.5 }); p += step * between(0.9, 1.1) + (canal ? CANAL : 0); } return out; };
  const ups = lines(-HALF, HALF, LONG, [2, 4]), alongs = lines(8, BACK, DEEP, [4, 6]);
  const lay = (run: readonly P2[], line: Line) => {
    if (run.length < 2) return;
    if (!line.canal) { b.lane([...run], LANE - 2, Way.Dirt); return; }
    b.lane([...run], CANAL + 22, Way.Trodden); b.lane([...run], line.silted ? 9 : CANAL - 6, Way.Water, true);
  };
  const draw = (line: Line, spotOf: (t: number) => readonly [number, number], from: number, end: number) => {
    let run: P2[] = [];
    for (let t = from; t <= end; t += 50) { const [u, v] = spotOf(t), p = spot(u, v); if (inside(u, v) && !blocked(...p)) run.push(p); else { lay(run, line); run = []; } }
    lay(run, line);
  };
  // Its own ground, so that nobody plants trees or lays grass there. It is taken once the houses stand.
  const taken = (line: Line, up: boolean) => { const from = up ? 0 : -HALF, end = up ? BACK * 1.15 : HALF, wide = line.canal ? CANAL + 22 : LANE; for (let t = from; t <= end; t += 24) { const [u, v] = up ? [line.at, t] : [t, line.at]; if (inside(u, v)) b.ground.take(...spot(u, v), 26, wide, turnAt(u, v) + (up ? Math.PI / 2 : 0)); } };
  for (const l of ups) draw(l, (t) => [l.at, t], 0, BACK * 1.15);
  for (const l of alongs) draw(l, (t) => [t, l.at], -HALF * 1.1, HALF * 1.1);
  yield;

  // The blocks: two rows, back to back over a yard too narrow for a cart.
  const people: Kit = { ...kit, dress: { kit: altaran.id, quarter: 'outer', houses: ['rahad-house'] } }, named = [{ id: 'bowl-house', u: 0.3 * HALF, v: 0.55 * BACK, wide: 54 }, { id: 'golden-crown-of-heaven', u: -0.2 * HALF, v: 0.2 * BACK, wide: 36 }];
  for (let i = 0; i + 1 < ups.length; i++) {
    yield;
    for (let j = 0; j + 1 < alongs.length; j++) {
      const wide = (l: Line) => (l.canal ? CANAL / 2 + 11 : LANE / 2), u0 = ups[i].at + wide(ups[i]), u1 = ups[i + 1].at - wide(ups[i + 1]), v0 = alongs[j].at + wide(alongs[j]), v1 = alongs[j + 1].at - wide(alongs[j + 1]), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
      if (!inside(u, v) || [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [u, v]].some(([p, q]) => blocked(...spot(p, q)))) continue;
      const [x, z] = spot(u, v), turn = turnAt(u, v), w = u1 - u0 - 4, d = v1 - v0;
      if (!b.ground.free(x, z, w, d, turn)) continue;
      b.add('floor', GROUND, Use.Ground, x, z, turn, w + 44, THICK, d + 30, 0, 0.84); // under its streets too
      b.ground.take(x, z, w, d, turn);
      // The front of a row at small v looks at the river, as `turn` has it or the other way about.
      const inward = -to[0] * -Math.sin(turn) + -to[1] * Math.cos(turn) > 0;
      for (const side of [0, 1]) {
        // One that a book names stands in the first row that comes up to its spot.
        const one = named.findIndex((n) => side === 0 && Math.abs(n.u - u) < LONG * 0.8 && Math.abs(n.v - v) < DEEP), its = one < 0 ? undefined : named.splice(one, 1)[0];
        if (!its && rng() < 0.05) continue; // fallen, and nobody built there again
        const vv = side ? v1 - ROW / 2 : v0 + ROW / 2, face = turnAt(u, vv) + ((side === 1) === inward ? 0 : Math.PI), from = u0 + 2 + (its?.wide ?? 0), pieces = u1 - from > 150 ? 2 : 1, room = (u1 - 2 - from) / pieces;
        // Its own bit of canal stays in the gallery.
        if (its) b.build(standing(its.id).filter((p) => p.z < 27), ...spot(u0 + 2 + its.wide / 2, v0 + 23), face);
        for (let k = 0; k < pieces; k++) if (rng() > 0.05) house(b, people, look, ...spot(from + (k + 0.5) * room, vv), face, room - (rng() < 0.3 ? 9 : 2), ROW, rng() < 0.6 ? 6 : 5);
      }
    }
  }
  yield;

  for (const l of ups) taken(l, true);
  for (const l of alongs) taken(l, false);
  // Bridges, wherever a street meets a canal, and low walls of stone along the water.
  const bridge = made((r) => { r.put('span', 'stone', 0, 0, 0, { size: [58.5, 9.2, 13], seen: 0, shade: 0.72 }); for (const s of [-1, 1]) r.put('rail-broken', 'stone', 0, 0, s * 5.7, { size: [58.5, 9.2, 1.1], seen: 0, shade: 0.72 }); });
  const dry = (u: number, v: number) => inside(u, v) && !blocked(...spot(u, v));
  for (const p of ups) for (const q of alongs) if (p.canal !== q.canal && dry(p.at, q.at)) b.build(bridge, ...spot(p.at, q.at), turnAt(p.at, q.at) + (p.canal ? 0 : Math.PI / 2));
  const wall = (p: P2, q: P2) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]); b.build(made((r) => r.put('block', 'stone', 0, 0, 0, { size: [long, 1.5, 2.2], seen: 8, shade: 0.72 })), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])); };
  const clear = (crossing: readonly Line[], from: number, to: number) => crossing.every((l) => from > l.at + (l.canal ? CANAL / 2 : 8) || to < l.at - (l.canal ? CANAL / 2 : 8));
  for (const side of [-1, 1]) {
    const off = side * (CANAL / 2 - 2);
    for (const l of ups) if (l.canal) for (let v = 0; v < BACK * 1.15; v += 30) if (clear(alongs, v, v + 30) && dry(l.at, v) && dry(l.at, v + 30)) wall(spot(l.at + off, v), spot(l.at + off, v + 30));
    for (const l of alongs) if (l.canal) for (let u = -HALF; u < HALF; u += 50) if (clear(ups, u, u + 50) && dry(u, l.at) && dry(u + 50, l.at)) wall(spot(u, l.at + off), spot(u + 50, l.at + off));
  }
  // The landings, where boats come over from the city.
  const steps = made((r) => { for (const k of [-1, 0, 1]) r.put('landing', 'stone', k * 11, 0, 0, { size: [11, 2.4, 9], seen: 0, shade: 0.72 }); r.put('block', 'stone', 0, -1, -12, { size: [46, 3.2, 15], seen: 0, shade: 0.7 }); });
  const open = ups.filter((l) => !l.canal && Math.abs(l.at) < HALF * 0.7);
  for (let i = 0; i < open.length; i += Math.max(2, Math.floor(open.length / 3))) { const u = open[i].at; b.build(steps, ...spot(u, -52), Math.atan2(-to[0], to[1])); b.lane([spot(u, -45), spot(u, 20)], 26, Way.Dirt); }
}
