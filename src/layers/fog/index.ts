// Banks of fog that the story raises over a place, each at its date.
//
// Rhuidean's is a bank like a cliff that boils and never moves on, hollow, with a light of its own inside. From the books: a mass of fog in the middle of the valley, better than a mile to either side, its edges churning but
// never creeping out, with the tops of towers standing clear of it. Inside it lies a stretch of thick gray where a hand
// before the face is gone, and then a great dome that hides the sky, its bubbling underside aglow with a pale, sharp blue
// that throws no shadows (TSR 23 to 25). Once the fight there is over it stops glowing, tears open and is gone (TSR 58).
// Its height, the thickness of the gray and how it comes apart are ours.
//
// Falme's comes up out of nowhere when the Horn sounds, hides town, camp and hills, and is white all through (TGH 47). We let more
// be seen in it than there was, or nothing would show at all: a house across the street is a shadow. How far it reaches is ours.
import { BufferAttribute, BufferGeometry, Mesh, type NodeMaterial } from 'three/webgpu';
import { Discard, abs, atan, attribute, normalize, positionGeometry, select, sin, uniform, varying, vec2, vec4 } from 'three/tsl';
import { FEET_PER_MILE as MILE, type Ctx, type Frame, type Layer, type StylePack, type XY } from '../../contracts';
import { modelAt, sceneUniforms, sight, styledMaterial, toClip, warm, type F, type V3 } from '../../core/shader';
import type { When } from '../../story/when';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';

/** The outside of the bank from its foot to the middle of its top: feet from the middle, and feet up. A little of it is in the ground. */
type Face = readonly (readonly [number, number])[];
const FACE: Face = [[10_120, -60], [10_150, 60], [10_140, 150], [10_090, 240], [9980, 320], [9790, 378], [9480, 415], [8950, 438], [8100, 452], [6900, 462], [5300, 470], [3400, 476], [1500, 479], [0, 480]];
/** Falme's lies lower, slopes off further out, and reaches down to the sea under the cliffs. */
const LOW: Face = [[11_600, -260], [11_500, -60], [11_250, 90], [10_800, 210], [10_100, 300], [9100, 360], [7600, 402], [5600, 428], [3000, 444], [0, 450]];
/** How thick the gray is. Several paces at the side, and more overhead. */
const THICK = 85;
const ROUND = 384;
/** Seconds that it takes to part, and to close again. */
const PARTS = 9, CLOSES = 4;
interface Bank { place: string; face: Face; /** It has a clear room in it, lit from above. */ hollow: boolean; /** How little can be seen in the thick of it, 0 to 1. */ blind: number; white?: true; there(now: When): boolean }
export const BANKS: readonly Bank[] = [
  { place: 'rhuidean', face: FACE, hollow: true, blind: 1, there: (now) => stateOf('rhuidean', now) === 'fog' },
  { place: 'falme', face: LOW, hollow: false, blind: 0.8, white: true, there: (now) => stateOf('falme-day', now) === 'fog' },
];
/** Miles over which it comes apart into loose threads, as it is too small to see from there. */
const FADES = 230, SEEN = 330;
const TAU = Math.PI * 2;
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const widest = (f: Face) => f.reduce((a, [r]) => Math.max(a, r), 0);
/** Feet up to the top of the bank this far from its middle, without its billows: less than nothing outside it. */
export function topFt(r: number, inside = 0, f: Face = FACE): number {
  const at = r + inside;
  if (at >= widest(f)) return -Infinity;
  let i = 1;
  while (i < f.length - 1 && f[i][0] >= at) i++;
  const [r0, h0] = f[Math.max(0, i - 1)], [r1, h1] = f[i];
  return h0 + ((h1 - h0) * (r0 - at)) / (r0 - r1 || 1) - inside;
}
// How far the billows stand out of the face. The shader and the camera's own sums have to agree, so both are made from the same waves.
const WAVES = [[74, [0.0031, 0.0045, 0.0027], 0.06], [30, [-0.0074, 0.0085, 0.0081], -0.11]] as const;
export const billowFt = (x: number, y: number, z: number, time: number) => WAVES.reduce((a, [ft, [kx, ky, kz], w]) => a + ft * Math.abs(Math.sin(x * kx + y * ky + 1.3 * Math.sin(z * kz * 0.7 + time * w)) * Math.sin(z * kz - y * ky + 1.3 * Math.sin(x * kx * 0.6 - time * w))), 0);
const billow = (p: V3, t: F): F => WAVES.map(([ft, [kx, ky, kz], w]) => abs(sin(p.x.mul(kx).add(p.y.mul(ky)).add(sin(p.z.mul(kz * 0.7).add(t.mul(w))).mul(1.3))).mul(sin(p.z.mul(kz).sub(p.y.mul(ky)).add(sin(p.x.mul(kx * 0.6).sub(t.mul(w))).mul(1.3))))).mul(ft)).reduce((a, b) => a.add(b) as F);

/** How far the eye is into the bank: how blind it is there, and how much it sees the light within. Feet from the middle, and up. */
export function within(x: number, up: number, z: number, time: number, { face, hollow, blind }: Pick<Bank, 'face' | 'hollow' | 'blind'> = BANKS[0]): { blind: number; lit: number } {
  const wide = widest(face), r = Math.hypot(x, z), out = billowFt(x, up, z, time);
  const into = Math.min(wide + out - r, topFt(Math.max(0, r - out), 0, face) + out - up);
  if (into <= 0) return { blind: 0, lit: 0 };
  if (!hollow) return { blind: ease(0, 10, into) * blind, lit: 0 };
  const past = Math.min(wide - THICK - out * 0.5 - r, topFt(r, THICK, face) - out * 0.5 - up);
  return { blind: ease(0, 10, into) * (1 - ease(-6, 34, past)), lit: ease(-THICK * 0.6, 4, past) };
}

/** The shell, outside or in. Its faces look out of the gray, so that from within the gray neither is seen. */
function shell(FACE: Face, inner: boolean): BufferGeometry {
  const line = FACE.map(([r, h], i) => {
    if (!inner) return { r, h };
    const [r0, h0] = FACE[Math.max(0, i - 1)], [r1, h1] = FACE[Math.min(FACE.length - 1, i + 1)], n = Math.hypot(h1 - h0, r1 - r0);
    return { r: Math.max(0, r - (THICK * (h1 - h0)) / n), h: i ? h - (THICK * (r0 - r1)) / n : h };
  });
  const at: number[] = [], out: number[] = [], index: number[] = [], s = inner ? -1 : 1;
  for (const [i, { r, h }] of line.entries()) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], n = Math.hypot(b.h - a.h, a.r - b.r), nr = (b.h - a.h) / n, nh = (a.r - b.r) / n;
    for (let j = 0; j <= ROUND; j++) { const t = (j / ROUND) * TAU, c = Math.cos(t), q = Math.sin(t); at.push(r * c, h, r * q); out.push(s * nr * c, s * nh, s * nr * q); }
    if (i) for (let j = 0; j < ROUND; j++) { const k = i * (ROUND + 1) + j, l = k - ROUND - 1; index.push(...(inner ? [l, l + 1, k, k, l + 1, k + 1] : [l, k, l + 1, k, k + 1, l + 1])); }
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(out), 3));
  return g.setIndex(index);
}

type Skin = Mesh<BufferGeometry, NodeMaterial>;
interface Raised extends Bank { where: XY; skins: Skin[]; whole: number; gone: { value: number } & F }
let ctx: Ctx, raised: Raised[] = [], ready = false, turn = 0;

function material(style: StylePack, inner: boolean, gone: F, white?: boolean): NodeMaterial {
  const face = attribute<'vec3'>('normal', 'vec3'), lump = billow(positionGeometry, sceneUniforms.uTime).mul(inner ? 0.5 : 1);
  const p = positionGeometry.add(face.mul(lump)), at = modelAt(p), local = varying(p), n = varying(face);
  return styledMaterial({
    clip: toClip(at),
    color: () => {
      const { miles, dir } = sight(at), up = normalize(n).toVar();
      // Along the cloth: round the bank and up its side, or flat over its top.
      const along = select(abs(up.y).greaterThan(0.62), local.xz, vec2(atan(local.z, local.x).mul(10_000), local.y));
      const c = style.shade.fog!({ at: local, along, normal: up, miles, inside: inner, gone, white }).toVar();
      Discard(c.a.lessThan(0.5));
      return vec4(style.shade.haze(c.rgb, miles, dir), 1);
    },
  });
}
const tell = (style: StylePack, blind: number, lit: number, pale = 0) => { const u = style.uniforms as Partial<Record<string, { value: any }>>; if (u.uBlind) u.uBlind.value = blind; if (u.uDome) u.uDome.value = lit; if (u.uPale) u.uPale.value = pale; };
const skins = () => raised.flatMap((b) => b.skins);

const layer: Layer = {
  name: 'fog',
  init(c: Ctx) {
    ctx = c;
    raised = BANKS.flatMap((bank) => {
      const where = c.world.places.find((p) => p.id === bank.place)?.pos as XY | undefined;
      if (!where) return [];
      const made = (bank.hollow ? [false, true] : [false]).map((inner) => { const m: Skin = new Mesh<BufferGeometry, NodeMaterial>(shell(bank.face, inner)); m.frustumCulled = false; m.visible = false; c.scene.add(m); return m; });
      return [{ ...bank, where, skins: made, whole: bank.there(story.now) ? 1 : 0, gone: uniform(0) as unknown as Raised['gone'] }];
    });
    layer.restyle(c.style);
  },
  update({ dt, time }: Frame) {
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, [px, py] = ctx.flight.pos;
    let round = 0, glow = 0, pale = 0;
    for (const b of raised) {
      const east = px - b.where[0], dx = east - Math.round(east / lap) * lap, dz = b.where[1] - py, foot = ctx.terrain.elevFt(b.where);
      const eye = ctx.camera.position.y / ctx.space.exaggeration - foot / MILE, away = Math.hypot(dx, dz, eye), want = b.there(story.now);
      // It tears or closes while someone looks on, and at once where nobody does.
      b.whole = away > 60 ? (want ? 1 : 0) : want ? Math.min(1, b.whole + dt / CLOSES) : Math.max(0, b.whole - dt / PARTS);
      const show = ready && b.whole > 0 && away < SEEN;
      b.gone.value = Math.max(1 - b.whole, ease(FADES, SEEN, away));
      const { blind, lit } = show && away < 3 ? within(dx * MILE, eye * MILE, dz * MILE, time, b) : { blind: 0, lit: 0 }, thick = ease(0.45, 0.9, b.whole);
      round = Math.max(round, blind * thick); glow = Math.max(glow, lit * thick); if (b.white && blind) pale = 1;
      for (const [i, m] of b.skins.entries()) {
        m.visible = show && (i === 1) === lit > 0; // from outside only the face is seen, and from within only the dome
        if (!m.visible) continue;
        ctx.space.toScene(b.where, foot, m.position);
        m.scale.set(1 / MILE, ctx.space.exaggeration / MILE, 1 / MILE);
      }
    }
    tell(ctx.style, round, glow, pale);
  },
  restyle(style: StylePack) {
    for (const m of skins()) if (ready) m.material.dispose();
    ready = false;
    if (!raised.length || !style.shade.fog) { for (const m of skins()) m.visible = false; return; }
    const mine = ++turn, current = () => turn === mine;
    for (const b of raised) b.skins.forEach((m, i) => { m.material = material(style, i === 1, b.gone, b.white); });
    void Promise.all(skins().map((m) => warm(m, ctx, current))).then(() => { if (current()) ready = true; });
  },
  dispose() {
    for (const m of skins()) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    tell(ctx.style, 0, 0);
    raised = []; ready = false; turn++;
  },
};
export default layer;
