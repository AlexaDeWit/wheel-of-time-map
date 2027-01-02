// What the weather of the story's date does to the land. The season layer sets it once a frame. Shaders of the ground ask for
// it by place, and plants and roofs, which only show near the eye, take what holds at the camera.
import { Vector3, Vector4 } from 'three/webgpu';
import { max, min, mix, renderGroup, select, smoothstep, uniform, vec2, vec4 } from 'three/tsl';
import type { XY } from '../contracts';
import type { F, V2, V3, V4 } from './shader';

/** How the land fares, each from 0 to 1. All 0 is an ordinary summer. */
export interface Weather {
  /** Grass and what else dies back: brown. */
  dead: number;
  /** Leaves gone from the trees that drop them. */
  bare: number;
  /** Fields without a crop. */
  fields: number;
  /** Snow: a little lies only in deep shade, and from a third up it covers open ground. */
  snow: number;
  /** How far down the mountains snow has come, whatever lies in the lowlands. 0 leaves it where the bake drew it. */
  caps: number;
  /** Scorched by the sun: evergreens go brown, and everything is paler. */
  parch: number;
  /** Autumn leaves. */
  gold: number;
  /** Streams gone dry, and mud along the rivers. */
  dry: number;
  /** Cloud over the whole sky. */
  gloom: number;
  /** Rain in the air, or snow where snow lies. */
  fall: number;
  /** Lightning in the clouds, whether it rains or not. */
  thunder: number;
  /** Gales off the southern sea, which bring lightning of their own. */
  gale: number;
  /** Whether the south is spared, as it is by an ordinary winter. */
  mild: number;
}
export const SUMMER: Weather = { dead: 0, bare: 0, fields: 0, snow: 0, caps: 0, parch: 0, gold: 0, dry: 0, gloom: 0, fall: 0, thunder: 0, gale: 0, mild: 0 };
/** A place that goes its own way, and how many miles round it: its fields lie idle, its land stays green, its leaves have fallen, its sky is open, clouds hang over it, a storm with rain and lightning does, or somebody has dammed its river. `tended` is a garden on a height, kept green in the middle of a town that isn't: what stands over `above` miles from the sea there, and nothing below it. */
export interface Patch { pos: XY; miles: number; kind: 'idle' | 'green' | 'fallen' | 'open' | 'gray' | 'storm' | 'drained' | 'tended'; above?: number }
/** What a place looks like whose leaves have come down in a night. */
const FALLEN = { dead: 0.55, bare: 0.9, gold: 0.8 } as const;

/** The Westlands, from Toman Head to the Spine of the World and down to the southern coasts. For lands beyond them the novels
 *  hardly ever give the weather, so those stay as they are. */
const WEST = [-2900, -2500] as const, EAST = [760, 980] as const, SEA = [-2250, -2000] as const;
/** Where a winter that spares the south gives way. That the south is milder in the opening is our inference. */
const SOUTH = [-1650, -950] as const;
/** Where snow gives way to rain. It lies at Abila, Malden and So Habor (WH 1, CoT 8, 25), and only in patches north of Far
 *  Madding (WH 35). In Illian, Tear and Ebou Dar it rains (TPoD 13 and 21, WH 29, CoT 23), and in southern Altara too (CoT 28). */
const SNOW = [-1460, -1180] as const;

/** Summer until someone sets a season, as in the gallery: a bare Vector4 would have w at 1, and that is deep snow. */
const v4 = () => uniform(new Vector4(0, 0, 0, 0)).setGroup(renderGroup);
/** The scene's origin in miles, and in z how far snow has come down the mountains. */
const uFrom = uniform(new Vector3()).setGroup(renderGroup);
/** dead, bare, fields, snow; then parch, gold, dry, mild; then the places with idle fields, with green land and with an empty river: where, and how many miles, or 0. The last is for fallen leaves. */
const uLand = v4(), uMore = v4(), uIdle = [v4(), v4(), v4()], uGreen = v4(), uDrained = v4(), uFallen = v4();
/** The same at the camera: dead, bare, fields, snow; and parch, gold, gale, and 1 over the height in feet where snow lies. */
export const uHere = v4(), uHereToo = v4();
/** The tended garden: east and south of the eye, how far round, all in miles, and the height over which things belong to it. */
const uTended = v4();
/** 1 for what belongs to the tended garden, and 0 elsewhere. `fromEye` is where it stands, unbent, and `height` how high above the sea, in miles. */
export const tended = (fromEye: V3, height: F): F => select(vec2(fromEye.x, fromEye.z).sub(uTended.xy).length().lessThan(uTended.z).and(height.greaterThan(uTended.w)), 1, 0) as F;

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of the weather a place gets, how much of a winter that is mild in the south, and how much of its snow stays snow. */
export const shares = ([x, y]: XY) => { const land = step(...WEST, x) * (1 - step(...EAST, x)) * step(...SEA, y); return { land, cold: land * step(...SOUTH, y), snow: step(...SNOW, y) }; };
const within = (p: Patch, at: XY) => 1 - step(p.miles * 0.6, p.miles, Math.hypot(at[0] - p.pos[0], at[1] - p.pos[1]));
/** The weather at one place. */
export function weatherOver(w: Weather, at: XY, patches: readonly Patch[] = []): Weather {
  const { land, cold, snow } = shares(at), most = (kind: Patch['kind']) => Math.max(0, ...patches.filter((p) => p.kind === kind).map((p) => within(p, at)));
  const part = (land + (cold - land) * w.mild) * (1 - most('green')), out = { ...w };
  for (const k of ['dead', 'bare', 'fields', 'snow', 'caps', 'parch', 'gold', 'dry', 'fall', 'thunder'] as const) out[k] *= part;
  out.snow *= snow;
  out.gale *= land * (1 - snow); // where the south's rain is, no snow lies
  out.fields = Math.max(out.fields, most('idle'));
  for (const k of ['dead', 'bare', 'gold'] as const) out[k] = Math.max(out[k], FALLEN[k] * most('fallen'));
  out.gloom = Math.max(out.gloom * (1 - most('open')), most('gray'));
  out.fall = Math.max(out.fall, most('storm'));
  out.thunder = Math.max(out.thunder * (1 - most('open')), out.gale, most('storm'));
  return out;
}

/** How much of its usual height the snow line loses in the worst of winter, and gains in the long drought. Both are ours. */
const LOWER = 0.58, HIGHER = 0.22;
/** Where snow begins on mountains, in feet, as tools/bake/field.py draws it (SNOWLINE there), in two straight lines. */
export const snowLineFt = (y: number): number => { const north = (y + 3040) / 60.9; return Math.min(16500 - 33 * north, 25500 - 333 * north); };
const lineAt = (y: F, caps: F, dry: F): F => { const north = y.add(3040).div(60.9); return min(north.mul(-33).add(16500), north.mul(-333).add(25500)).mul(caps.mul(-LOWER).add(dry.mul(HIGHER)).add(1)).toVar(); };
/** How much snow lies on a tree that stands this high on a mountain. `own` is its random number, as no two hold it alike. */
export const cappedAt = (footFt: F, own: F): F => smoothstep(-0.12, 0.12, footFt.mul(uHereToo.w).sub(own.mul(0.2).add(0.9))) as F;

/** The same in a shader. `part` is Surface.part. `land` holds dead, bare, fields, snow, and `more` parch, gold, dry, and how empty the rivers are.
 *  `line` is how high snow lies in feet, and `caps` whether that is lower than usual. */
export function weatherAt(part: V2): { land: V4; more: V4; line: F; caps: F } {
  const at = vec2(uFrom.x, uFrom.y).add(part).toVar(), { x, y } = at, round = (u: V4) => smoothstep(u.z.mul(0.6), u.z.add(0.001), at.sub(u.xy).length()).oneMinus();
  const share = smoothstep(...WEST, x).mul(smoothstep(...EAST, x).oneMinus()).mul(smoothstep(...SEA, y)).mul(mix(1, smoothstep(...SOUTH, y), uMore.w)).mul(round(uGreen as any).oneMinus()).toVar();
  const idle = max(max(round(uIdle[0] as any), round(uIdle[1] as any)), round(uIdle[2] as any));
  const land = uLand.mul(share).toVar(), fell = round(uFallen as any).toVar();
  const emptied = smoothstep(uDrained.z.mul(0.93), uDrained.z.add(0.001), at.sub(uDrained.xy).length()).oneMinus(); // it ends within half a mile, as another river may be near
  const caps = uFrom.z.mul(share).toVar(), line = lineAt(y, caps, uMore.z.mul(share));
  return { line, caps, land: vec4(max(land.x, fell.mul(FALLEN.dead)), max(land.y, fell.mul(FALLEN.bare)), max(land.z, idle), land.w.mul(smoothstep(...SNOW, y))).toVar() as V4, more: vec4(uMore.x.mul(share), max(uMore.y.mul(share), fell.mul(FALLEN.gold)), uMore.z.mul(share), emptied).toVar() as V4 };
}
let last: readonly [Weather, readonly Patch[]] = [SUMMER, []];
/** How hard the gale blows at a place, as things stand on the map this moment. */
export const galeAt = (at: XY) => (last[0].gale ? weatherOver(last[0], at, last[1]).gale : 0);
/** How hard the winter is at a place at this moment. Snow tells, and bare trees do where no heat, autumn or failed spring has bared them. */
export function winterAt(at: XY): number {
  const [w, patches] = last;
  if (!w.bare && !w.snow) return 0;
  const { bare, snow } = weatherOver(w, at, patches);
  return Math.max(snow, bare * (1 - Math.min(1, Math.max(4 * w.parch, w.gold, 2 * w.gloom))));
}
/** Once a frame. Returns the weather at the camera. */
export function setWeather(w: Weather, origin: XY, eye: XY, patches: readonly Patch[] = []): Weather {
  uFrom.value.set(origin[0], origin[1], w.caps);
  uLand.value.set(w.dead, w.bare, w.fields, w.snow); uMore.value.set(w.parch, w.gold, w.dry, w.mild);
  const idle = patches.filter((p) => p.kind === 'idle'), put = (u: typeof uGreen, p?: Patch) => u.value.set(p?.pos[0] ?? 1e6, p?.pos[1] ?? 1e6, p?.miles ?? 0, 0);
  uIdle.forEach((u, i) => put(u, idle[i])); put(uGreen, patches.find((p) => p.kind === 'green')); put(uFallen, patches.find((p) => p.kind === 'fallen')); put(uDrained, patches.find((p) => p.kind === 'drained'));
  const kept = patches.find((p) => p.kind === 'tended');
  uTended.value.set((kept?.pos[0] ?? 1e6) - eye[0], eye[1] - (kept?.pos[1] ?? 1e6), kept?.miles ?? 0, kept?.above ?? 0);
  last = [w, patches];
  const here = weatherOver(w, eye, patches);
  uHere.value.set(here.dead, here.bare, here.fields, here.snow); uHereToo.value.set(here.parch, here.gold, here.gale, 1 / (snowLineFt(eye[1]) * (1 - here.caps * LOWER + here.dry * HIGHER)));
  return here;
}
