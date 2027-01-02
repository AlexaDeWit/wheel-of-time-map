import { Color, type DataArrayTexture, type Node, type NodeMaterial, type UniformNode, type Vector3 } from 'three/webgpu';
import {
  If, abs, attribute, clamp, dot, float, floor, fract, int, ivec2, length, max, min, mix, mod, positionGeometry, select, smoothstep, sqrt, step, texture, textureLoad, uniformArray, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { Biome, TILE_SAMPLES, type StylePack } from '../../contracts';
import { perFace, sceneUniforms, sight, styledMaterial, surface, tilted, toClip, type F, type V2, type V3, type V4 } from '../../core/shader';
import { waysAt } from '../../core/waypaint';
import { DISC, globe } from '../../core/globe';
import { TILE_STRIDE } from '../../core/tiles';
import { SLOPE_BEND } from './prepare';
import { SKIRT } from './tree';

export interface TerrainUniforms {
  /** Height above the tile's base in feet. */
  height: DataArrayTexture;
  /** Slope east and south, shore, trees: packed as prepare.ts says. */
  ground: DataArrayTexture;
  /** Kind of ground, plus 128 where all samples round it are of the same kind, and guess. */
  cover: DataArrayTexture;
  /** Camera x, height above ground, z. Distances for level of detail are measured from here. */
  eye: UniformNode<'vec3', Vector3>;
  /** Scene x and z of a hole that may go below the sea and yet is no sea, and how many miles round it are dry. */
  hollow: UniformNode<'vec3', Vector3>;
  /** Scene x and z of a shallow cave, and how many miles round it no flap may hang down: see core/caves.ts. */
  cave: UniformNode<'vec3', Vector3>;
}

const hash = (p: V2): F => {
  const q0 = fract(p.xyx.mul(0.1031)), q = q0.add(dot(q0, q0.yzx.add(33.33))).toVar();
  return fract(q.x.add(q.y).mul(q.z));
};
/** How much of each of the four samples round a point, from its fractions: west, east, and the same a row south. */
const corners = (f: V2): V4 => { const g = vec2(1).sub(f); return vec4(g.x.mul(g.y), f.x.mul(g.y), g.x.mul(f.y), f.x.mul(f.y)); };
/** Bends lines between kinds of ground, so they don't follow the sample grid. */
function wander(at: V2): V2 {
  const i = floor(at).toVar(), f0 = at.sub(i), f = f0.mul(f0).mul(f0.mul(-2).add(3)).toVar();
  const h = vec4(hash(i), hash(i.add(vec2(1, 0))), hash(i.add(vec2(0, 1))), hash(i.add(1))).toVar(), w = corners(f).toVar();
  return vec2(dot(w, h), dot(w, fract(h.mul(57.31)))).sub(0.5);
}

/** `grid` is the number of cells along a patch. */
export function terrainMaterial(style: StylePack, { height, ground, cover, eye, hollow, cave }: TerrainUniforms, grid: number): NodeMaterial {
  const colours = uniformArray(Object.values(style.biomeColor).map((c) => new Color(c)), 'color');
  const colourOf = (b: Node<'int'>) => colours.element(b) as unknown as V3;
  /** 0 = this tile's own shape, 1 = its parent's. */
  const towardParent = (xz: V2, reach: F, fade: F): F =>
    max(clamp(length(vec3(xz.x.sub(eye.x), eye.y, xz.y.sub(eye.z))).div(reach).sub(0.78).div(0.2), 0, 1), float(1).sub(fade));
  const smooth = (from: DataArrayTexture, at: V2, layer: F): V4 => texture(from, at.add(1.5).div(TILE_STRIDE)).depth(int(layer.add(0.5))).level(int(0)) as unknown as V4;
  /** One sample: its kind of ground, and 1 where all samples round it are of the same kind. */
  const sample = (i: Node<'ivec2'>, layer: F): V2 => {
    const v = (textureLoad(cover, i).depth(int(layer.add(0.5))) as unknown as V4).r.mul(255).toVar(), same = step(127.5, v).toVar();
    return vec2(v.sub(same.mul(128)), same);
  };

  const patch = attribute<'vec4'>('aPatch', 'vec4'); // west, north, miles a cell, reach
  const own = attribute<'vec4'>('aOwn', 'vec4');     // samples to the north-west corner, samples a cell, layer
  const far = attribute<'vec4'>('aFar', 'vec4');     // the same in the parent
  const more = attribute<'vec3'>('aMore', 'vec3');   // base height, the parent's, fade
  const clip = attribute<'vec4'>('aClip', 'vec4');   // west and east limits, where the seam cuts the patch; samples to the tile, for noise
  const above = [2, 3, 4].map((up) => attribute<'vec4'>(`aAbove${up}`, 'vec4')); // the same this many depths up
  // Every other vertex slides onto its neighbour, so the grid turns into one of half the density.
  const g0 = positionGeometry.xy, cell = patch.z, slide = towardParent(patch.xy.add(g0.mul(cell)), patch.w, more.z);
  const loose = patch.xy.add(g0.sub(mod(g0, 2).mul(slide)).mul(cell)), past = max(clip.x.sub(loose.x), loose.x.sub(clip.y));
  const xz = vec2(clamp(loose.x, clip.x, clip.y), loose.y), g = xz.sub(patch.xy).div(cell);
  const ownAt = own.xy.add(g.mul(own.z)), farAt = far.xy.add(g.mul(far.z)), m = towardParent(xz, patch.w, more.z);
  const elev = mix(smooth(height, ownAt, own.w).r.add(more.x), smooth(height, farAt, far.w).r.add(more.y), m);
  const drop = max(positionGeometry.z.mul(step(cave.z, length(xz.sub(cave.xy)))), step(cell.mul(2), past)).mul(cell).mul(float(grid * SKIRT));
  // The sea's own disc ends, and from there on the ground itself is dyed as water. See water/sea.ts.
  const away = smoothstep(DISC * 0.35, DISC * 0.8, length(vec3(xz.x.sub(eye.x), eye.y, xz.y.sub(eye.z)))).mul(step(hollow.z, length(xz.sub(hollow.xy))));
  const shown = max(elev, elev.mul(float(1).sub(away))), scene = vec3(xz.x, shown.div(6000).mul(sceneUniforms.uExaggeration), xz.y);
  const vAway = varying(away), vMilesASample = perFace(cell.mul(grid / 128)), vScene = varying(scene), vElev = varying(elev), vAt = varying(vec4(ownAt, farAt)), vTile = perFace(vec4(own.w, far.w, patch.w, more.z)), vStart = perFace(clip.zw as V2);
  const [vAbove2, vAbove3, vAbove4] = above.map((a) => ({ at: varying(a.xy.add(g.mul(a.z))), layer: perFace(a.w as F) }));

  return styledMaterial({
    clip: toClip(scene.sub(vec3(0, drop, 0))),
    color: () => {
      const m = towardParent(vScene.xz, vTile.z, vTile.w).toVar(), shape = vec4(0).toVar(), guess = float(0).toVar(), here = vec2(0).toVar(), above = vec2(0).toVar();
      If(m.lessThan(1), () => {
        shape.addAssign(smooth(ground, vAt.xy, vTile.x).mul(float(1).sub(m)));
        guess.addAssign(smooth(cover, vAt.xy, vTile.x).g.mul(float(1).sub(m)));
        here.assign(sample(ivec2(vAt.xy.add(1.5)), vTile.x));
      });
      If(m.greaterThan(0), () => {
        shape.addAssign(smooth(ground, vAt.zw, vTile.y).mul(m));
        guess.addAssign(smooth(cover, vAt.zw, vTile.y).g.mul(m));
        above.assign(sample(ivec2(vAt.zw.add(1.5)), vTile.y));
      });
      If(m.greaterThanEqual(1), () => { here.assign(above); });
      If(m.lessThanEqual(0), () => { above.assign(here); });
      const a = here.x.toVar(), b = here.x.toVar(), most = float(1).toVar(), next = float(0).toVar();
      If(here.y.lessThan(0.5).or(above.y.lessThan(0.5)).or(abs(here.x.sub(above.x)).greaterThan(0.5)), () => {
        // Near a border. Find the two commonest kinds, A always the lower number, so they never swap over midway.
        const bend = wander(vAt.xy.add(vStart)).mul(0.9).toVar();
        /** The four samples round a point, and the share of each. */
        const around = (at: V2, layer: F, weight: F) => {
          const p = clamp(at.add(bend).add(1), 0, TILE_SAMPLES + 0.99).toVar(), i = ivec2(p).toVar(), kind = (x: number, y: number) => sample(i.add(ivec2(x, y)) as unknown as Node<'ivec2'>, layer).x;
          return [vec4(kind(0, 0), kind(1, 0), kind(0, 1), kind(1, 1)), corners(fract(p) as V2).mul(weight)] as const;
        };
        const [k0, s0] = around(vAt.xy as V2, vTile.x, float(1).sub(m)), kind0 = k0.toVar(), share0 = s0.toVar(), kind1 = vec4(k0).toVar(), share1 = vec4(0).toVar();
        If(m.greaterThan(0), () => { const [k, s] = around(vAt.zw as V2, vTile.y, m); kind1.assign(k); share1.assign(s); });
        a.assign(kind0.x); b.assign(kind0.x); most.assign(0);
        for (const k of [kind0.x, kind0.y, kind0.z, kind0.w, kind1.x, kind1.y, kind1.z, kind1.w]) {
          const sum = dot(step(abs(kind0.sub(k)), vec4(0.5)), share0).add(dot(step(abs(kind1.sub(k)), vec4(0.5)), share1)).toVar();
          If(abs(k.sub(a)).lessThan(0.5), () => { most.assign(max(most, sum)); })
            .ElseIf(sum.greaterThan(most), () => { b.assign(a); next.assign(most); a.assign(k); most.assign(sum); })
            .ElseIf(sum.greaterThan(next), () => { b.assign(k); next.assign(sum); });
        }
        If(next.equal(0), () => { b.assign(a); });
        If(b.lessThan(a), () => { const t = a.toVar(), u = most.toVar(); a.assign(b); b.assign(t); most.assign(next); next.assign(u); });
      });
      const { miles, dir } = sight(scene), biomeA = int(a.add(0.5)).toVar() as unknown as Node<'int'>, biomeB = int(b.add(0.5)).toVar() as unknown as Node<'int'>;
      const unpacked = (packed: V2): V2 => { const bent = packed.mul(255).sub(128).div(127).toVar(); return bent.mul(SLOPE_BEND).div(max(vec2(1).sub(abs(bent)), 0.004)).toVar(); };
      const slopes = unpacked(shape.xy as V2);
      // How the land lies, without what is finer than a few threads of a far cloth. Close to the finest tiles there is
      // less and less to leave out: first the parent's slopes take over, then the tile's own. At m = 1 each is what the
      // parent's own ground shows there, so tiles meet and come in without a change of light.
      const coarse = vMilesASample.mul(m.add(1)).div(miles).toVar(), toParent = smoothstep(0.0055, 0.011, coarse).toVar(), toOwn = smoothstep(0.011, 0.022, coarse).toVar();
      const slopesAt = (at: Node, layer: Node): V2 => smooth(ground, at as V2, layer as F).xy as unknown as V2, lie = slopes.toVar();
      If(toOwn.lessThan(1), () => {
        const broadly = mix(slopesAt(vAt.zw, vTile.y), slopesAt(vAbove2.at, vAbove2.layer), m).toVar();
        If(toParent.lessThan(1), () => { broadly.assign(mix(mix(slopesAt(vAbove3.at, vAbove3.layer), slopesAt(vAbove4.at, vAbove4.layer), m), broadly, toParent)); });
        lie.assign(mix(unpacked(broadly), slopes, toOwn));
      });
      const biomeMix = next.div(max(most.add(next), 1e-5)).toVar();
      const tilled = (east: F, north: F): F => {
        const by = vec2(east, north.negate()).div(vMilesASample), from = (at: Node, step: V2, layer: Node) => smooth(ground, clamp((at as V2).add(step), -1, TILE_SAMPLES) as unknown as V2, layer as F).w;
        return clamp(float(128).sub(mix(from(vAt.xy, by, vTile.x), from(vAt.zw, by.div(2), vTile.y), m).mul(255)).div(127), 0, 1);
      };
      const land = () => style.shade.terrain(surface(vScene, miles, {
        bare: globe!.bare(scene), ways: waysAt(vScene, miles),
        normal: tilted(slopes.x, slopes.y), broad: tilted(lie.x, lie.y), elevFt: vElev, slope: float(1).sub(float(1).div(sqrt(dot(slopes, slopes).add(1)))),
        shore: shape.z.mul(255).sub(128).div(16), trees: clamp(shape.w.mul(255).sub(128).div(127), 0, 1), tilled, guess, biomeA, biomeB, biomeMix, baseColor: mix(colourOf(biomeA), colourOf(biomeB), biomeMix),
      }));
      const sea = () => {
        const depth = vElev.negate().toVar(), deep = smoothstep(300, 600, depth).toVar(), samples = (packed: F): F => packed.mul(255).sub(128).div(16);
        // A tile counts only eight samples out to sea, so further out its ancestors tell.
        const near = samples(shape.z), far = mix(samples(smooth(ground, vAbove3.at, vAbove3.layer).z).mul(8), samples(smooth(ground, vAbove4.at, vAbove4.layer).z).mul(16), m).div(m.add(1));
        const shore = mix(near, min(near, far), smoothstep(4, 7, near.negate())).mul(vMilesASample).mul(m.add(1));
        return style.shade.water(surface(vScene, miles, {
          elevFt: float(0), shore: min(0, shore), biomeA: select(depth.lessThan(600), int(Biome.Shallows), int(Biome.Ocean)) as unknown as Node<'int'>, biomeB: int(Biome.Ocean), biomeMix: deep,
          baseColor: mix(colourOf(int(Biome.Shallows)), colourOf(int(Biome.Ocean)), deep),
        }), depth, float(0));
      };
      const c = vec4(0).toVar();
      If(vElev.lessThan(0).and(vAway.greaterThan(0.01)), () => { c.assign(sea()); }).Else(() => { c.assign(land()); });
      return vec4(style.shade.haze(c.rgb, miles, dir), c.a);
    },
  });
}
