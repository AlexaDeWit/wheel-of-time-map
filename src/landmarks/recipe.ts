// Draws a building of the kits inside a landmark, from its recipe, as the towns do for theirs. It is there for the nearest level: from
// further off the landmark needs a plain shape of its own.
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Vector3 } from 'three/webgpu';
import { attribute, vec3 } from 'three/tsl';
import { FEET_PER_MILE, type Biome, type Dye, type Placing, type Role, type StylePack } from '../contracts';
import { still } from '../core/shader';
import type { CultureKit } from '../kits/format';
import { raiseBuilding } from '../kits/plots';
import { formOf, shaped, type Corners } from '../kits/shapes';
import { isThere } from '../story/changes';
import type { When } from '../story/when';
import { groundData, madeOf, type Steps } from './kit';

/** How light each part is, its seed, and how far it comes first where it shares a plane with another: docs/ENGINE.md, "Depth". */
const own = () => attribute<'vec3'>('aPart', 'vec3');
const toned: Placing = (p) => ({ ...still(p), size: vec3(1), tint: vec3(own().x), seed: own().y, first: own().z });

const forms = new Map<string, Corners | null>();
const cornersOf = (name: string, rich: boolean) => { const key = `${name} ${rich}`; let c = forms.get(key); if (c === undefined) { const s = shaped(formOf(name)); forms.set(key, (c = rich ? s.fine : s.plain)); } return c; };

/** `rich` is false on phones, which get the plain forms of the parts. `x`, `y`, `z` are where the recipe has its middle, in the model's feet, and `turn` is as for Raise.from. */
export function* recipe(kit: CultureKit, id: string, { x, y, z, turn }: { x: number; y: number; z: number; turn: number }, style: StylePack, rich: boolean, now?: When): Steps<Group> {
  const out = new Group(), stuffs = new Map<string, { at: number[]; out: number[]; part: number[] }>(), m = new Matrix4(), v = new Vector3();
  const building = kit.buildings.find((b) => b.id === id)!, place = new Matrix4().makeRotationY(-turn).setPosition(x, y, z);
  let n = 0;
  for (const p of raiseBuilding(kit, building)) {
    if (!isThere(p.when, now)) continue;
    const c = cornersOf(p.shape, rich);
    if (!c) continue;
    let s = stuffs.get(p.mat);
    if (!s) stuffs.set(p.mat, (s = { at: [], out: [], part: [] }));
    const seed = (p.x * 0.37 + p.z * 0.73 + p.up * 0.11) % 1, first = Math.min(27, Math.max(0, 1 - Math.log2((p.w * p.h * p.d) / FEET_PER_MILE ** 3) / 3)) + Math.abs(seed);
    m.makeRotationY(-p.turn).setPosition(p.x, p.up, p.z).premultiply(place);
    for (let i = 0; i < c.at.length; i += 3) {
      v.set(c.at[i] * p.w, c.at[i + 1] * p.h, c.at[i + 2] * p.d).applyMatrix4(m); s.at.push(v.x, v.y, v.z);
      v.set(c.out[i] / p.w, c.out[i + 1] / p.h, c.out[i + 2] / p.d).transformDirection(m); s.out.push(v.x, v.y, v.z);
      s.part.push(p.shade * c.shade[i / 3], Math.abs(seed), first);
    }
    if ((n += c.at.length) > 20_000) { n = 0; yield; }
  }
  for (const [mat, s] of stuffs) {
    const g = new BufferGeometry(), [role, dye] = mat.split('|');
    for (const [name, list] of [['position', s.at], ['normal', s.out], ['aPart', s.part]] as const) g.setAttribute(name, new BufferAttribute(Float32Array.from(list), 3));
    g.computeBoundingSphere();
    const mesh = madeOf(role, new Mesh(g, style.material(role as Role, { place: toned, ...(dye && { tint: style.dyes[dye as Dye] ?? style.biomeColor[Number(dye) as Biome] }) })));
    groundData(mesh).own = true;
    out.add(mesh);
    yield;
  }
  return out;
}
