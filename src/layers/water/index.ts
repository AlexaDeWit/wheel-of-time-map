// STUB, owned by the Water and roads piece. A flat sea and thin river lines. No lakes, no width, no waves.
import { Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { Biome, type Ctx, type Layer, type StylePack } from '../../contracts';
import { drapedLines } from '../../core/draped';
import { styledMaterial } from '../../core/shader';

let ctx: Ctx;
let rivers: ReturnType<typeof drapedLines>;
const sea = new Mesh<PlaneGeometry, ShaderMaterial>(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

const seaMaterial = (style: StylePack) => styledMaterial({
  style, chunks: ['water'], uniforms: { uSea: { value: new Color(style.biomeColor[Biome.Ocean]) } },
  vertex: 'varying vec3 vScene; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vScene = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragment: {
    head: 'varying vec3 vScene; uniform vec3 uSea;',
    main: /* glsl */ `
      vec3 toEye = vScene - cameraPosition;
      Surface s;
      s.world = worldAt(vScene); s.normal = vec3(0.0, 1.0, 0.0); s.elevFt = 0.0; s.slope = 0.0;
      s.shore = -8.0; s.trees = 0.0; s.guess = 0.0; s.viewMiles = length(toEye);
      s.biomeA = ${Biome.Ocean}; s.biomeB = ${Biome.Ocean}; s.biomeMix = 0.0; s.baseColor = uSea;
      vec4 c = styleWater(s, 3000.0, 0.0);
      gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), c.a);`,
  },
});

const water: Layer = {
  name: 'water',
  init(c) {
    ctx = c;
    sea.material = seaMaterial(c.style);
    sea.frustumCulled = false;
    c.scene.add(sea);
    rivers = drapedLines(c, ['river'], c.style.biomeColor[Biome.Lake]);
  },
  update() {
    const { position: p, far } = ctx.camera as Ctx['camera'] & { far: number };
    sea.position.set(p.x, 0, p.z);
    sea.scale.setScalar(far * 2);
    rivers.update();
  },
  restyle(style) {
    sea.material.dispose();
    sea.material = seaMaterial(style);
    rivers.color(style.biomeColor[Biome.Lake]);
  },
  dispose() { sea.removeFromParent(); sea.geometry.dispose(); sea.material.dispose(); rivers.dispose(); },
};
export default water;
