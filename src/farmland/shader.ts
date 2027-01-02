// The fields of plots.ts in the ground's shader. Both must give the same answer everywhere: change them together.
import { DataTexture, NearestFilter, RedFormat, RepeatWrapping, UnsignedByteType, Vector2, Vector4, type Node } from 'three/webgpu';
import { Fn, If, Loop, abs, dot, floor, float, fract, int, ivec2, min, mod, renderGroup, select, sin, step, textureLoad, uint, uniform, uniformArray, vec2, vec4 } from 'three/tsl';
import type { World, XY } from '../contracts';
import type { F, V2, V4 } from '../core/shader';
import { CROPS, EDGES, LAND_CELL, LANDS, landMap, type Crop } from './crops';
import { FIELD, LANE, PARCEL, WAVES } from './plots';

export { FIELD, LANE, PARCEL };
/** A crop's number in the shader. */
export const at = (crop: Crop) => int(CROPS.indexOf(crop));

type U = Node<'uint'>;
const TAU = Math.PI * 2;
const u32 = (n: number): U => uint(n >>> 0) as unknown as U;
const hash = (k0: U): F => {
  const a = (k0 as any).bitXor((k0 as any).shiftRight(u32(15))).mul(u32(0x2c1b3c6d)).toVar(), b = a.bitXor(a.shiftRight(u32(12))).mul(u32(0x297a2d39)).toVar();
  return float(b.bitXor(b.shiftRight(u32(15)))).div(4294967296) as unknown as F;
};
export const lot = (seed: U, node: U, salt: number): F => hash((seed as any).add((node as any).mul(u32(0xc2b2ae3d))).add(u32(Math.imul(salt, 0x27d4eb2f))).toVar());
export const seedOf = (cell: V2): U => (uint(mod(cell.x, 1024).add(1.5)) as any).mul(u32(0x9e3779b1)).bitXor((uint(mod(cell.y, 1024).add(1.5)) as any).mul(u32(0x85ebca77))).toVar();

/** What bend() adds to a place. The place is whole + at, and small angles keep phones exact. */
export const bent = (whole: V2, at: V2): V2 => WAVES.reduce<V2>((sum, [long, far]) => sum.add(sin(fract(fract(whole.yx.div(long)).add(at.yx.div(long))).mul(TAU)).mul(far)) as V2, vec2(0) as unknown as V2);

/** A field, or a parcel if `cuts` is PARCEL, at a place within its square mile. */
export function plotAt(within: V2, seed: U, cuts: F | number) {
  const low = vec2(0).toVar(), size = vec2(1).toVar(), node = uint(1).toVar() as any, parcel = uint(1).toVar() as any, by = (uint as any)(0).toVar(), edge = min(within, vec2(1).sub(within)).toVar(), near = min(edge.x, edge.y).toVar();
  Loop(FIELD, ({ i }: any) => {
    If(float(i).lessThan(cuts as F), () => {
      const at = lot(seed, node, 0).mul(0.28).add(0.36), wide = size.x.greaterThanEqual(size.y).toVar(), line = select(wide, low.x.add(size.x.mul(at)), low.y.add(size.y.mul(at))).toVar(), here = select(wide, within.x, within.y).toVar(), off = abs(here.sub(line)).toVar();
      If(off.lessThan(near), () => { near.assign(off); by.assign(node); });
      const first = here.lessThan(line).toVar();
      node.assign(node.mul(uint(2)).add(select(first, uint(0), uint(1))));
      If(wide, () => { const to = line.sub(low.x).toVar(); size.x.assign(select(first, to, size.x.sub(to))); low.x.assign(select(first, low.x, line)); })
        .Else(() => { const to = line.sub(low.y).toVar(); size.y.assign(select(first, to, size.y.sub(to))); low.y.assign(select(first, low.y, line)); });
      If(float(i).lessThan(PARCEL), () => { parcel.assign(node); });
    });
  });
  return {
    seed, node: node as U, parcel: parcel as U, size, /** Miles to its nearest side, and the cut that made that side. */ near: near as F, by: by as U,
    /** 0 to 1 from side to side of it. */ inside: within.sub(low).div(size).toVar() as V2,
    /** Do its rows run east and west? */ along: size.x.greaterThanEqual(size.y),
  };
}
/** What an even number has to be as tilled ground. */
export const thresholdOf = (n: F): F => n.mul(0.94).add(0.03);
export const threshold = (seed: U, node: U, parcel: U): F => {
  const n = lot(seed, parcel, 1).mul(0.55).add(lot(seed, node, 1).mul(0.45)).toVar(), m = float(1).sub(n);
  return thresholdOf(select(n.lessThan(0.45), n.mul(n).div(0.495), select(n.lessThan(0.55), n.sub(0.225).div(0.55), float(1).sub(m.mul(m).div(0.495)))) as unknown as F);
};
export const sown = (seed: U, node: U, parcel: U): F => select(lot(seed, node, 2).lessThan(0.4), lot(seed, parcel, 3), lot(seed, node, 3)) as unknown as F;
/** What stands on a line between fields: 0 nothing, 1 a hedge, 2 a wall, 3 a rail fence. */
export const fenced = (seed: U, by: U, land: Node<'int'>): Node<'int'> => {
  const n = select((by as any).equal(u32(0)), float(0.05), lot(seed, by, 4)).toVar(), e = edges.element(land) as unknown as V4;
  return select(n.lessThan(e.x), int(1 + EDGES.indexOf('hedge')), select(n.lessThan(e.y), int(1 + EDGES.indexOf('wall')), select(n.lessThan(e.z), int(1 + EDGES.indexOf('rail')), int(0)))) as unknown as Node<'int'>;
};

// ---------- What grows where
const GROUPS = 4; // of four crops
const vec4Of = (n: number[]) => new Vector4(n[0] ?? 2, n[1] ?? 2, n[2] ?? 2, n[3] ?? 2);
const shares = uniformArray(LANDS.flatMap(({ crops }) => Array.from({ length: GROUPS }, (_, g) => vec4Of(crops.slice(g * 4, g * 4 + 4)))), 'vec4');
const edges = uniformArray(LANDS.map((l) => vec4Of(l.edges)), 'vec4');
/** The number in CROPS of what grows in a land, for a number from 0 to 1. */
export const cropOf = Fn(([land, n]: any) => {
  const sum = float(0).toVar();
  for (let g = 0; g < GROUPS; g++) sum.addAssign(dot(step(shares.element(land.mul(GROUPS).add(g)) as unknown as V4, vec4(n, n, n, n)) as unknown as V4, vec4(1)));
  return min(sum, float(12)).add(0.5).toInt();
}) as unknown as (land: Node<'int'>, n: F) => Node<'int'>;

const map = new DataTexture(new Uint8Array(1), 1, 1, RedFormat, UnsignedByteType);
map.magFilter = map.minFilter = NearestFilter; map.wrapS = RepeatWrapping; map.needsUpdate = true;
/** Miles round the world, rows of the map of lands, and the scene's origin in miles from its corner. */
const uLap = uniform(1).setGroup(renderGroup), uRows = uniform(1).setGroup(renderGroup), uCorner = uniform(new Vector2()).setGroup(renderGroup);
/** The scene's origin on the map, in whole miles, wrapped to 1,024. Unlike sceneUniforms.uOrigin it starts anew at the map's seam,
 *  because whatever stands in a field is placed by the map's own miles. */
export const uWhole = uniform(new Vector2()).setGroup(renderGroup);
/** Takes the regions of the loaded world. Without this every field is the default land's. */
export function setLands({ meta, regions }: Pick<World, 'meta' | 'regions'>) {
  const { cols, rows, data } = landMap(meta, regions);
  map.dispose();
  map.image = { data, width: cols, height: rows } as typeof map.image;
  map.needsUpdate = true;
  uLap.value = meta.xMax - meta.xMin;
  uRows.value = rows;
}
/** Once a frame: where the scene's origin lies. */
export const standAt = ([x, y]: XY, { xMin, yMin }: { xMin: number; yMin: number }) => { uCorner.value.set(x - xMin, y - yMin); uWhole.value.set(((x % 1024) + 1024) % 1024, ((y % 1024) + 1024) % 1024); };
/** The land a place belongs to, as a number in LANDS. `at` is the middle of a field's square mile, in miles from the scene's origin;
 *  with its seed, two lands run into each other. */
export const landAt = (at: V2, seed?: U): Node<'int'> => {
  const by = uCorner.add(at), off = seed ? by.add(vec2(lot(seed, u32(1), 5), lot(seed, u32(1), 6)).sub(0.5).mul(24)) : by, c = floor(vec2(mod(off.x, uLap), off.y).div(LAND_CELL)).toVar();
  return int((textureLoad(map, ivec2(int(c.x), int(c.y.clamp(0, uRows.sub(1))))) as any).r.mul(255).add(0.5)) as unknown as Node<'int'>;
};
