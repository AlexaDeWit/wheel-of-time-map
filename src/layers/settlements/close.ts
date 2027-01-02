// A piece of a town as it looks from its streets. From afar one big shape stands for a whole terrace. Near by,
// its houses take over, and each gets its own height, front door, windows and chimney, and a walled yard
// behind it, as on the long narrow plots of medieval towns.
// Nothing may switch on while people fly towards it. So the houses start out as exactly the terrace they
// replace (`far`) and ease into their own shape, and every detail (`seen`) grows in by its own size on screen.
// Streets and trodden ground are the land's own: see paint.ts. Same rules as plan.ts: pure and repeatable.
import { grownTo, kindFor } from './trees';
import { BARE, growsIn, LAWN } from '../../core/ways';
import { BRICK, DARK, THATCH } from './kits';
import { added, houseOf, raised } from './dress';
import { grownHouse, mended } from './years';
import { burnt } from '../../kits/burnt';
import { common } from '../../kits/common';
import { kitOf } from '../../kits/found';
import { bigness, Raise, type Form } from '../../kits/format';
import { behind, type Room } from '../../kits/yards/behind';
import { cornered } from '../../kits/yards/corner';
import { opened } from '../../kits/yards/open';
import { topped } from '../../kits/yards/upper';
import { parts as yards } from '../../kits/yards/parts';
import { LIFT, onPosts } from '../../kits/yards/hall';
import { waysOf } from '../../kits/yards/who';
import { atTheDoor } from '../../kits/yards/work';
import { EAVES, SEEN, Use, YARD } from './basics';
export { SEEN };
import type { Home, Part, Town } from './plan';
import { hashText, seeded } from './random';
import type { Shape } from './shapes';

/** Feet from the town's centre. */
export interface Cell { x0: number; z0: number; x1: number; z1: number }

/** The part of this name, if there is one. */
const formOf = (shape: string): Form | undefined => { const [kit, name] = shape.split(':'); return (kit === 'common' ? common : kitOf(kit)?.parts)?.[name]; };
/** Is a point on a town's floor? */
export type Floored = (x: number, z: number) => boolean;
/** Built once for a town: on one of its floor tiles, or within 32 ft of one? */
export function floorOf(parts: Part[]): Floored {
  const steps = floorSteps(parts);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
/** The same, a little at a time. */
export function* floorSteps(parts: Part[]): Generator<void, Floored> {
  const STEP = 64, on = new Set<number>(), key = (i: number, j: number) => i * 65536 + j;
  let n = 0;
  for (const p of parts) if (p.shape === 'floor') {
    if (++n % 200 === 0) yield;
    for (let i = Math.round((p.x - p.w / 2) / STEP); i <= Math.round((p.x + p.w / 2) / STEP); i++) for (let j = Math.round((p.z - p.d / 2) / STEP); j <= Math.round((p.z + p.d / 2) / STEP); j++) on.add(key(i, j));
  }
  return (x, z) => on.has(key(Math.round(x / STEP), Math.round(z / STEP)));
}

export function* closeUp(town: Town, homes: Home[], floored: Floored, { x0, z0, x1, z1 }: Cell): Generator<void, Part[]> {
  const out: Part[] = [], rng = seeded(hashText(`${x0},${z0}`)), between = (a: number, b: number) => a + (b - a) * rng();
  const add = (shape: Shape, mat: Part['mat'], use: Use, x: number, z: number, turn: number, w: number, h: number, d: number, up = 0, shade = between(0.9, 1.08), more: Pick<Part, 'seen' | 'far' | 'seed'> = {}) => out.push({ shape, mat, use, x, z, turn, w, h, d, up, shade, order: 0, ...more });
  const inside = (x: number, z: number) => x >= x0 && x < x1 && z >= z0 && z < z1;

  yield;

  let n = 0;
  for (const h of homes) {
    if (!inside(h.x, h.z)) continue;
    if (++n % 2 === 0) yield;
    const c = Math.cos(h.turn), s = Math.sin(h.turn), { deep, count, rise, seed } = h, yard = h.d - deep, plot = h.w / count, tall = h.h / h.storeys;
    const at = (u: number, v: number): [number, number] => [h.x + u * c - v * s, h.z + u * s + v * c];
    const ways = waysOf(h.dress?.yards ?? h.dress?.kit, h.dress?.quarter);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * plot - h.w / 2, grown = grownHouse(h, i, rng), { storeys } = grown, high = h.hall ? h.h - LIFT : tall * storeys * between(0.94, 1.05), shade = h.shade * between(0.88, 1.1);
      const v = (h.d - deep) / 2, [x, z] = at(u, v);
      let taken: readonly Room[] = [];
      const wall = { seed, far: { h: h.h, up: 0, mat: h.body, shade: h.shade } };
      if (h.was) {
        for (const { foot: _, as: __, ...p } of burnt(raised(h.dress!, houseOf(h.dress!, h.house!), { w: plot, deep, h: h.was.h, rise: h.was.rise, storeys: h.was.storeys, place: 'alone', body: h.was.body, roof: h.was.roof }, Math.floor(seed * 1e9) + i), Math.floor(seed * 1e6) + i, h.was.shell)) out.push({ ...p, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + h.turn, root: { x, z }, seed, ...(p.seen ? { seen: p.seen } : { far: { h: h.h, up: 0, mat: h.body, shade: h.shade } }) });
      } else if (h.dress) {
        // The kit's own house. Its walls and roof start out as the terrace's, and the rest grows in on them.
        const { body, roof: tiles, house: fits } = grown;
        const place = count === 1 ? 'alone' : i === 0 ? 'left' : i === count - 1 ? 'right' : 'middle', lot = { w: plot, deep, h: high, rise, storeys, place, body, roof: tiles } as const, whole = high + (h.hall ? LIFT : 0), made = raised(h.dress, fits!, lot, Math.floor(rng() * 1e9)), stands = ([['left', 1, 0], ['right', 2, count - 1]] as const).reduce((all, [side, bit, at]) => ((h.corner ?? 0) & bit && i === at ? cornered(all, lot, side, Math.floor(seed * 1e9) + i) : all), made), parts = h.hall ? onPosts(yards, stands, lot, Math.floor(seed * 1e9)) : stands, { upper } = grown;
        // Many have grown a wing into the yard, or a lean-to along the back.
        const more = yard >= YARD ? added(h.dress, parts, lot, yard, Math.floor(seed * 1e9) + i) : undefined, house = [...parts];
        if (more) { taken = more.taken; parts.push(...more.parts); }
        // After the wing, or that would take the plaster for its own walls, and a shop front for its windows.
        const layers = upper ? topped(house, lot, upper, shade * upper.lit, formOf) : house, shop = h.trade && !i && !h.hall ? opened(layers, lot, h.trade, yards, formOf, Math.floor(seed * 1e9)) : undefined, top = shop?.parts ?? layers;
        if (h.trade && !i) parts.push(...atTheDoor(yards, house, lot, h.trade, Math.floor(seed * 1e9), shop));
        const own = top.length, all = [...top, ...parts.slice(house.length)];
        const walls = parts.find((p) => p.as === 'walls')!, roof = parts.find((p) => p.as === 'roof' && p.mat === tiles && !p.shape.endsWith(':gable-wall')), newer = h.hall ? undefined : mended(parts, tiles, seed, i), root = { x, z }, from = { x: h.x - v * s, z: h.z + v * c }, k = h.h / whole;
        const lit = (shade / walls.shade) * (grown.lit?.[0] ?? 1), tone = roof ? (between(0.94, 1.06) * h.tone / roof.shade) * (grown.lit?.[1] ?? 1) : 1;
        for (let nth = 0; nth < all.length; nth++) { // they were made for this house alone, and a city has too many to copy each
          const p = all[nth], { as, x: px, z: pz } = p, on = p.up >= whole - 0.1, roofing = as === 'roof';
          out.push(Object.assign(p, { x: x + px * c - pz * s, z: z + px * s + pz * c, turn: p.turn + h.turn, root, from, seed, shade: p.shade * ((roofing || nth >= own) && p.mat === tiles ? tone * (newer?.at === p.x && roofing ? newer.shade : 1) : p.mat === body ? lit : 1),
            seen: as ? 0 : Math.min(SEEN, p.seen || bigness(p.w, p.h, p.d)),
            far: as === 'walls' ? (top === house || p.h === high ? wall.far : { ...wall.far, h: p.h * k, up: p.up * k }) : roofing ? { h: p.h, up: p.up - whole + h.h, mat: h.roof, shade: h.tone } : { h: on ? p.h : p.h * k, up: on ? p.up - whole + h.h : p.up * k, mat: p.mat, shade: p.shade } }));
        }
      } else {
        /** Something on the roof: it stands on the terrace's from afar. */
        const aloft = (big: number, up: number, mat: Part['mat'], of: number, tone: number) => ({ seed, seen: big, far: { h: of, up: up - high + h.h, mat, shade: tone } });
        if (h.kind === 'flat') add('block', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
        else if (h.kind === 'stack') add('stack', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
        else {
          add('body', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
          const tone = between(0.88, 1.1), shape = h.kind === 'cone' ? 'cone' : h.kind === 'hip' && count === 1 ? 'hip' : 'gable';
          add(shape, h.roof, Use.Wall, x, z, h.turn, plot * EAVES, rise, deep, high, tone, { seed, far: { h: rise, up: h.h, mat: h.roof, shade: h.tone } });
          if (shape === 'gable' && count > 1 && rng() < 0.4) { // a gable of its own, looking at the street
            const [gx, gz] = at(u, v + deep * 0.27);
            add('gable', h.roof, Use.Wall, gx, gz, h.turn + Math.PI / 2, deep * 0.5, rise * 0.92, plot * 0.62, high, tone * 0.96, aloft(SEEN, high, h.roof, rise * 0.92, tone));
          }
          if (h.pitch > 0.4 && rng() < 0.7) {
            const [cx, cz] = at(u + plot * (rng() < 0.5 ? -0.3 : 0.3), v - deep * 0.1), tip = rise * 0.7 + 5;
            add('block', h.roof === THATCH ? 'stone' : BRICK, Use.Wall, cx, cz, h.turn, 3.4, tip, 3, high + rise * 0.3, 0.9, aloft(6.5, high + rise * 0.3, h.roof === THATCH ? 'stone' : BRICK, tip, 0.9));
          }
        }
        const face = (['front1', 'front2', 'front3', 'front4'] as const)[storeys - 1], [fx, fz] = at(u, v + 0.25), dark = between(0.5, 0.75);
        add(face, DARK, Use.Wall, fx, fz, h.turn, Math.min(plot, 34), high, deep, 0, dark, { seed, seen: 8, far: { h: h.h, up: 0, mat: DARK, shade: dark } });
        if (yard >= YARD) { const [rx, rz] = at(u, v - 0.25); add(face, DARK, Use.Wall, rx, rz, h.turn + Math.PI, Math.min(plot, 34), high, deep, 0, dark, { seed, seen: 7, far: { h: h.h, up: 0, mat: DARK, shade: dark } }); }
        if (h.trade && !i) for (const { as: _, foot: __, ...p } of atTheDoor(yards, [], { w: plot, deep, h: high, rise, storeys, place: 'alone', body: h.body, roof: h.roof }, h.trade, Math.floor(seed * 1e9))) { const [px, pz] = at(u + p.x, v + p.z); out.push({ ...p, x: px, z: pz, turn: p.turn + h.turn, root: { x, z } }); }
      }
      if (yard < YARD || (h.was?.ash && !h.was.body.includes('stone'))) continue; // where a whole town burned, only what belongs to stone houses still stands
      // The plot behind, whose walls and sheds are older than whatever was rebuilt in front. The ground itself shows what grows there: see paint.ts.
      const grows = growsIn(h.yard, i), b = Raise.from('yards', yards, common, Math.floor(seed * 1e9) + i * 31);
      const free = behind(b, { w: plot, deep: yard, ways: h.was || town.empty ? { ...ways, keeps: {} } : ways, grows: h.was?.ash || grows >= BARE ? 'earth' : grows < LAWN || town.empty ? 'grass' : 'beds', body: h.body, roof: h.roof, sides: { left: i === 0, right: true, back: true }, taken, trade: i || h.was ? undefined : h.trade });
      const feet = new Map<object, { x: number; z: number }>(), put = (px: number, pz: number) => at(u + px, yard - h.d / 2 + pz);
      for (const { as: __, foot, ...p } of b.parts) {
        const [px, pz] = put(p.x, p.z);
        let root = foot && feet.get(foot);
        if (foot && !root) { const [x, z] = put(foot.x, foot.z); feet.set(foot, (root = { x, z })); }
        out.push({ ...p, x: px, z: pz, turn: p.turn + h.turn, ...(p.seen && { seen: Math.min(SEEN, p.seen) }), ...(root && { root }) });
      }
      if (free && !h.was?.ash) tree(...put(free.x, free.z), free.wide);
    }
  }
  function tree(x: number, z: number, w: number) {
    const kind = kindFor(rng() < 0.6 ? 'fruit' : 'wild', town.trees, rng()), [wide, tall] = grownTo(kind, w * 1.15, rng());
    add(`tree-${kind}`, 'tree', Use.Wall, x, z, rng() * 6, wide, tall, wide, 0, undefined, { seed: rng(), seen: SEEN });
  }
  // What is left over between the plots is never waste: the ground shows beds there, and here and there stands a tree.
  const BED = 34;
  if (town.beds) for (let i = Math.ceil(x0 / BED); i * BED < x1; i++) {
    yield;
    for (let j = Math.ceil(z0 / BED); j * BED < z1; j++) {
      const x = i * BED, z = j * BED;
      if (!floored(x, z) || town.blocked(x, z) || !town.free(x, z, BED, BED, 0)) continue;
      if (rng() < 0.16) tree(x + between(-9, 9), z + between(-9, 9), between(18, 30));
    }
  }
  return out;
}
