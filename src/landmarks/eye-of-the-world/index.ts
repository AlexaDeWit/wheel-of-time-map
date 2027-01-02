// The Eye of the World: the corridor behind the Green Man's arch, and the cavern under his hill with the pool in it (EotW 50 and 52).
// The arch and the garden round it are a town's (src/layers/settlements/green-mans-garden.ts). hollow.ts says what is the book's and what is ours.
import { Group, Mesh, type BufferGeometry, type Material } from 'three/webgpu';
import { attribute, positionGeometry, vec3, varying } from 'three/tsl';
import type { CavernFace, StylePack } from '../../contracts';
import { modelAt, sight, styledMaterial, toClip, type F } from '../../core/shader';
import { stateOf } from '../../story/changes';
import { ARCH_Z } from '../../kits/green-man/scenes';
import { groundData, riding, type PlacedLandmark } from '../kit';
import { bankAt, hollowAt, MID, MOUTH_Z, POOL } from './hollow';
import { clumps, corridor, crystals, rock, surface } from './shapes';

function material(style: StylePack, face: CavernFace['face']): Material {
  const shade = style.shade.cavern;
  if (!shade) return face === 'crystal' ? style.material('glow') : style.material('stone');
  const at = modelAt(positionGeometry), local = varying(positionGeometry), normal = varying(attribute<'vec3'>('normal', 'vec3')), own = varying(attribute<'vec3'>('aOwn', 'vec3'));
  return styledMaterial({ clip: toClip(at), color: () => {
    const { miles, dir } = sight(at);
    // A line of sight bends steeply down where it goes into water.
    const below = (feet: number): F => { const flat = dir.xz.div(1.33).toVar(), run = flat.div(flat.dot(flat).oneMinus().sqrt()).mul(feet), x = local.x.add(run.x).sub(MID.x).div(POOL.long), z = local.z.add(run.y).add(MID.d).div(POOL.wide); return z.abs().add(x.abs().pow(1.7)) as F; };
    return shade({ face, at: local as unknown as ReturnType<typeof vec3>, normal, miles, dir, own, below });
  } });
}
function faced(g: BufferGeometry, style: StylePack, face: CavernFace['face']): Mesh {
  const mesh = new Mesh(g, material(style, face));
  mesh.name = face;
  groundData(mesh).own = !!style.shade.cavern;
  return mesh;
}

const eye: PlacedLandmark = {
  id: 'eye-of-the-world', placeId: 'eye-of-the-world', sizeFt: 1_100, isGround: true, dated: ['eye-pool'],
  mouths: [{ id: 'eye-corridor', name: 'The way down to the Eye', x: 0, z: ARCH_Z, up: 16 }],
  *build(level, style, rich = false, now) {
    const out = new Group(), inside = new Group();
    if (level) return out;
    const empty = stateOf('eye-pool', now) !== 'as-drawn', lights = clumps(rich);
    inside.add(faced(yield* corridor(rich), style, 'corridor'), faced(yield* rock(rich, empty, lights), style, 'rock'), faced(yield* crystals(rich, empty, lights), style, 'crystal'));
    if (!empty) inside.add(faced(surface(rich), style, 'pool'));
    inside.position.z = MOUTH_Z;
    let level0 = 0, land = (_x: number, _d: number) => 0; // the land rises a little even in the clearing, and the arch stands on it
    riding(inside, (ground) => { level0 = ground.at(0, ARCH_Z); land = (x, d) => ground.at(x, MOUTH_Z - d) - level0; return level0; });
    groundData(inside).cave = (x, z, ft) => { const d = MOUTH_Z - z, c = hollowAt(x, d, ft - level0, empty) ?? bankAt(x, d, ft - level0, land); return c && { ...c, floorFt: c.floorFt + level0, roofFt: c.roofFt + level0 }; };
    return out.add(inside);
  },
};
export default eye;
