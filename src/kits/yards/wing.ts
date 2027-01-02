// A house grows when its people need room: a wing out into the yard, or a lean-to along the back wall. What is added is made
// of what the house is made of, by taking pieces of its own back wall and its own roof. So it suits every people's houses
// without knowing any of them. Pure, like the recipes.
import { Raise, type Forms, type Placed, type Plot } from '../format';
import { common } from '../common';
import type { Room } from './behind';

/** Windows, by the names that the kits give them. */
export const LIGHT = /:[a-z-]*(window|sash|arrowslit|slit|lattice|shutters|vent)[a-z-]*$/, DOOR = /:[a-z-]*door[a-z-]*$/;
const near = (a: number, b: number) => Math.abs(a - b) < 0.05;

interface Course { shape: string; mat: Placed['mat']; up: number; h: number; d: number; out: number; shade: number; seen?: number }
/** What covers the back wall from side to side, course by course: brick, boards, timbers, a footing. */
function coursesOf(back: readonly Placed[], plot: Plot): Course[] {
  const by = new Map<string, Placed[]>();
  for (const p of back) if (!LIGHT.test(p.shape) && !DOOR.test(p.shape)) { const k = `${p.shape}/${p.mat}/${p.up.toFixed(1)}`; (by.get(k) ?? by.set(k, []).get(k)!).push(p); }
  const beside = (l: Placed[]) => l.sort((p, q) => p.x - q.x).every((p, i) => !i || Math.abs(p.x - l[i - 1].x - (p.w + l[i - 1].w) / 2) < 0.1 * p.w);
  return [...by.values()].filter((l) => Math.abs(l.reduce((s, p) => s + p.w, 0) - plot.w) < plot.w * 0.08 && beside(l)).map(([p]) => ({ shape: p.shape, mat: p.mat, up: p.up, h: p.h, d: p.d, out: -p.z - plot.deep / 2, shade: p.shade, seen: p.seen }));
}

/** What the house itself already has behind it, such as racks, a porch or a garden bed. Eaves above a man's head don't count. */
function backOf(parts: readonly Placed[], { w, deep }: Plot): Room[] {
  return parts.flatMap((p) => {
    const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)), rx = (p.w * c + p.d * s) / 2, rz = (p.w * s + p.d * c) / 2, out = -deep / 2 - (p.z - rz);
    return out < 1.4 || p.up > 7.5 || p.as === 'walls' || Math.abs(p.x) - rx > w / 2 ? [] : [{ x0: p.x - rx, x1: p.x + rx, z0: -out - 0.5, z1: Math.min(0, p.z + rz + deep / 2 + 0.5) }];
  });
}
/** `taken` is the room in the yard that is not free, with that before the back door. */
export interface Grown { parts: Placed[]; taken: Room[] }
/** Adds to a house with its front towards +z, in its own frame. `yard` is how deep the yard is. */
export function wing(kit: { id: string; parts: Forms }, parts: readonly Placed[], plot: Plot, yard: number, seed: number): Grown {
  const b = Raise.from(kit.id, kit.parts, common, seed), { w, deep, h, rise, storeys } = plot, tall = h / storeys;
  const back = parts.filter((p) => !p.as && near(Math.cos(p.turn), -1) && p.z <= -deep / 2 + (p.up > h - 1.6 ? 1.6 : 0.6) && p.z > -deep / 2 - 4), doors = parts.filter((p) => DOOR.test(p.shape) && near(Math.cos(p.turn), -1) && p.up < 4 && p.z < -deep / 2 + 0.6) // also in a porch
    , steps: Room[] = doors.map((d) => ({ x0: d.x - 2.2, x1: d.x + 2.2, z0: -6, z1: 0 })), own = backOf(parts, plot), none: Grown = { parts: [], taken: [...steps, ...own] };
  // The widest stretch of wall without a door in it, or anything else before it.
  let a = -w / 2 + 0.8, z = w / 2 - 0.8;
  for (const [l, r] of [...doors.map((d) => [d.x - d.w / 2 - 1, d.x + d.w / 2 + 1] as const), ...own.map((o) => [o.x0 - 0.6, o.x1 + 0.6] as const)]) { if (r < a || l > z) continue; if (l - a > z - r) z = l; else a = r; }
  const lean = b.rng() < 0.45 || yard < 26, free = z - a, wide = Math.min(free, lean ? b.between(10, 18) : b.between(11, 17)), out = lean ? Math.min(b.between(7, 10), yard * 0.45) : Math.min(b.between(11, 24), yard * 0.5), left = b.rng() < 0.5;
  if (wide < 8 || out < 6) return none;
  const x = left ? a + wide / 2 : z - wide / 2, roof = parts.find((p) => p.as === 'roof' && !p.shape.endsWith(':gable-wall')), name = roof?.shape.split(':')[1]?.replace(/-end$/, '');
  const gabled = !!roof && !!name && `${name}-end` in kit.parts, hipped = !!roof && !gabled, flat = !roof, pitch = rise / deep;
  // As high as the eaves allow. A lean-to keeps its ridge, which is in the wall, under them.
  const floors = lean ? 1 : Math.max(1, Math.min(storeys, 1 + Math.floor(b.rng() * storeys))), steep = lean ? Math.min(pitch, 0.34) : Math.min(pitch, 1.1), top = lean ? steep * out * 2 : steep * wide;
  let high = lean ? Math.min(tall * 0.8, h - top - 0.4) : floors === storeys ? h * 0.97 : floors * tall + 0.6;
  if (flat) high = lean ? Math.min(tall * 0.78, 8) : Math.min(high, h - 1.5);
  if (high < 5.6 || (hipped && lean)) return none;
  // The walls. Its own frame looks along +z, out into the yard.
  const o = b.from(x, 0, -deep / 2, Math.PI), body = flat ? 'block' : 'body', walls = parts.find((p) => p.as === 'walls')!, inside = flat ? 1 : Math.min(3, deep / 4);
  o.put(body, plot.body, 0, 0, (out - inside) / 2, { size: [wide, high, out + inside], shade: walls.shade, seen: 12 });
  const courses = coursesOf(back, plot), sides = [[o.from(0, 0, out), wide], [o.from(-wide / 2, 0, out / 2, Math.PI / 2), out], [o.from(wide / 2, 0, out / 2, -Math.PI / 2), out]] as const, turned = (shape: string) => shape.split(':')[1];
  const formOf = (part: string) => kit.parts[part] ?? common[part];
  for (const c of courses) {
    const crown = c.up >= h - 1.6, part = turned(c.shape), up = crown ? c.up - h + high : c.up, tall = crown ? c.h : Math.min(c.h, high - up);
    // What ends a wall above, such as a parapet, goes with a flat roof. Under a pitched one the eaves hide it.
    if (!part || !formOf(part) || (crown && !flat) || tall < c.h * 0.62) continue;
    for (const [r, long] of sides) { const n = Math.max(1, Math.round(long / formOf(part).size[0])); for (let i = 0; i < n; i++) r.put(part, c.mat, ((i + 0.5) * long) / n - long / 2, up, c.out, { size: [long / n, tall, c.d], shade: c.shade, seen: c.seen }); }
  }
  // Windows like those of the house: one or two at the end, and one on a long side.
  const lit = back.filter((p) => LIGHT.test(p.shape));
  for (let f = 0; f < floors; f++) {
    const like = lit.find((p) => p.up >= f * tall && p.up + p.h < Math.min((f + 1) * tall + 1, high - 0.2));
    if (!like || !turned(like.shape)) continue;
    const dz = -like.z - deep / 2, hang = (r: Raise, u: number) => r.put(turned(like.shape), like.mat, u, like.up, dz, { size: [like.w, like.h, like.d], shade: like.shade, seen: like.seen });
    if (wide > like.w + 2) hang(sides[0][0], wide > like.w * 2 + 5 && b.rng() < 0.5 ? -wide / 4 : 0);
    if (out > like.w + 5 && !lean) hang(sides[left ? 2 : 1][0], b.between(-0.12, 0.12) * out);
  }
  const shade = roof?.shade ?? 1, seen = 10;
  if (gabled && lean) { // half of a roof whose ridge runs in the wall
    const bays = Math.max(2, Math.round(wide / kit.parts[name].size[0]));
    for (let i = 0; i < bays; i++) o.put(i === 0 || i === bays - 1 ? `${name}-end` : name, plot.roof, ((i + 0.5) * wide) / bays - wide / 2, high - 0.06 * top, 0, { size: [wide / bays, top * 1.06, out * 2 * 1.2], turn: i === 0 ? Math.PI : 0, shade, seen });
    for (const s of [-1, 1]) o.from((s * wide) / 2, 0, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2).put('gable-wall', plot.body, 0, high, 0, { size: [out * 2, top, 1], shade: walls.shade, seen });
  } else if (gabled) { // the ridge runs out into the yard, and back under the roof of the house
    const under = Math.min(deep / 2, Math.max(1, ((high + top - h) / Math.max(rise, 0.1)) * (deep / 2) + 2)), long = out + under, r = o.from(0, 0, (out - under) / 2, Math.PI / 2), bays = Math.max(1, Math.round(long / kit.parts[name].size[0]));
    for (let i = 0; i < bays; i++) r.put(i === bays - 1 ? `${name}-end` : name, plot.roof, ((i + 0.5) * long) / bays - long / 2, high - 0.06 * top, 0, { size: [long / bays, top * 1.06, wide * 1.2], shade, seen });
    o.from(0, 0, out).put('gable-wall', plot.body, 0, high, 0, { size: [wide, top, 1], shade: walls.shade, seen });
  } else if (hipped) {
    const long = out + inside, r = o.from(0, 0, (out - inside) / 2, Math.PI / 2), cover = roof.shape.includes(':') ? turned(roof.shape) : roof.shape;
    if (cover in kit.parts) for (const turn of [0, Math.PI]) r.put(cover, plot.roof, 0, high, 0, { size: [long * 0.943, top, wide], turn, shade, seen }); else r.put('hip', plot.roof, 0, high, 0, { size: [long * 0.943, top, wide], shade, seen });
  }
  for (const p of b.parts) p.seed = walls.seed; // dyed like the house
  return { parts: b.parts, taken: [...none.taken, { x0: x - wide / 2 - 0.5, x1: x + wide / 2 + 0.5, z0: -out - 1.2, z1: 0 }] };
}
