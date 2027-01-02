// Opens the Waygates of the country, and draws the Ways behind them. net.ts has where things are, spread.ts the pieces.
//
// Nobody sees through an open gate, from either side: the books have a dull shimmer there, and dark glass from within. So the Ways
// lie at the same place as the land behind the gate, and whichever of the two one isn't in is hidden. There is one network for
// all gates. It hangs on the map by one of them, and when somebody in there comes near another gate it is hung on that one instead,
// with them in it. They see no change, and the land out there can load before its gate opens.
import { AlwaysDepth, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, NodeMaterial, Vector3 } from 'three/webgpu';
import { attribute, dot, length, positionGeometry, sin, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { Biome, FEET_PER_MILE as MILE, type Ctx, type Layer, type Placing, type Role, type StylePack } from '../../contracts';
import { addCave } from '../../core/doors';
import { late } from '../../core/motion';
import { into, open, past, type Open } from '../../core/rooms';
import { inMesh, Instances, sceneUniforms, still, warm, warmth, type F, type V2, type V3 } from '../../core/shader';
import { R } from '../../kits/ogier/ways';
import { facing, formOf, modelled } from '../../kits/shapes';
import { tint } from '../../layers/settlements/pool';
import { SLABS } from '../../layers/settlements/waygate-folds';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import { at as when } from '../../story/when';
import { hang, LEADS_IN, opensAt, type Gate as OnMap } from './hang';
import { GATES, regions, whereIs } from './net';
import { spread, type Piece } from './spread';

/** Feet from a gate at which the pieces are made, at which it can be opened, and at which its leaves swing and shut. */
const ASKS = 2500, NEAR = 560, OPENS = 26, SHUTS = 36, HIGH = 16;
const SWING = 1.5, /** How far a leaf comes forward before it turns, so that it clears the slab it is drawn over. */ FORE = 0.65;
/** Feet that the light of somebody's lantern goes. */
const LAMP = 52;
/** Seconds in the Ways until a wind rises, and how long it then takes to come. */
const QUIET = 300, COMES = 45;
/** What Moiraine cut through the gate of Fal Dara, as it is drawn there. */
const CUT = { w: 8.4, h: 10.8 };

const uReach = uniform(LAMP), uLight = uniform(1);
/** Light from where one's own eyes are. It falls off fast and then stops, as if it came to a wall. */
const lamp = (eye: V3, normal: V3): V2 => {
  const far = length(eye).mul(MILE).toVar(), faces = dot(normal, eye.div(length(eye))).negate().max(0);
  return vec2(0, faces.mul(0.6).add(0.4).mul(float1(far)).mul(uLight)) as V2;
};
const float1 = (far: F): F => smoothstep(1, 0.45, far.div(uReach)).mul(2.1).div(far.div(15).pow(2).add(1)) as unknown as F;
const band = () => attribute<'float'>('aBand', 'float');
const carried: Placing = (p) => ({ ...inMesh(p), tint: vec3(band()), lamp });
/** One thing by itself, in a group of its own. */
const held = (lit: boolean): Placing => (p) => ({ ...still(p), size: vec3(1), seed: vec3(0.5).x as F, tint: vec3(band()), local: p, ...(lit && { lamp }) });
/** What fills an open gate. It moves like something seen in bad glass, a good deal slower than what it shows. */
const shimmer = (inside: boolean): Placing => (p) => {
  const t = sceneUniforms.uTime, wave = sin(p.y.mul(0.9).add(sin(p.x.mul(0.7).add(t.mul(0.21))).mul(1.6)).add(t.mul(0.33))).mul(sin(p.x.mul(0.55).sub(t.mul(0.17)).add(p.y.mul(0.35))));
  const seen = wave.mul(0.35).add(0.75).mul(p.y.mul(0.05).add(0.45)) as unknown as F; // from within, as much as there is daylight out there
  return { ...still(p), size: vec3(1), seed: vec3(0.5).x as F, tint: inside ? vec3(0.5) : vec3(seen.mul(0.42).add(0.14)), local: p, ...(inside && { indoors: vec2(seen.pow(2).mul(0.34), 0.012) as V2 }) };
};

// ---------- Shapes
const shapeOf = (pos: readonly number[], shade: readonly number[], tone = 1) => {
  const at = new Float32Array(pos);
  return new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('normal', new BufferAttribute(facing(at), 3)).setAttribute('aBand', new BufferAttribute(new Float32Array(shade).map((v) => v * tone), 1));
};
/** What each piece is made of, as the towns name it, and how bright it is. */
const LOOK: Record<string, readonly [mat: string, tone: number]> = {
  'ways-line': [`wall|${Biome.Snow}`, 0.9], 'ways-guiding': [`stone|${Biome.Ice}`, 0.7], 'ways-sign': [`stone|${Biome.Ice}`, 0.66], 'ways-sign-broken': [`stone|${Biome.Ice}`, 0.66], 'ways-guiding-script': [`wall|${Biome.Snow}`, 1.3], 'ways-sign-script': [`wall|${Biome.Snow}`, 1.3],
  'ways-rail': [`stone|${Biome.Ice}`, 0.72], 'ways-rail-broken': [`stone|${Biome.Ice}`, 0.72], 'trolloc-wolf': [`road|${Biome.BlastedLands}`, 0.8], 'trolloc-goat': [`road|${Biome.BlastedLands}`, 0.7], 'trolloc-ram': [`road|${Biome.BlastedLands}`, 0.9],
};
const PLAIN = [`stone|${Biome.Ice}`, 0.52] as const, LEAF = [`stone|${Biome.Ice}`, 0.56] as const;
const formNamed = (part: string) => formOf(`${part.startsWith('trolloc') ? 'beasts:beast-' : 'ogier:'}${part}`);
function glass(w: number, h: number): BufferGeometry {
  const pos: number[] = [], n = 14, k = 16, at = (i: number, j: number) => [(i / n - 0.5) * w, (j / k) * h, 0];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  return shapeOf(pos, new Array(pos.length / 3).fill(1));
}
/** A sheet over the whole screen: the dark itself, and then what keeps the map out of it. */
function sheet(veil: boolean): Mesh {
  const m = new NodeMaterial(), g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), mesh = new Mesh(g, m);
  m.vertexNode = vec4(positionGeometry.xy, veil ? 1 - 1e-6 : 0.5, 1);
  m.fragmentNode = vec4(0, 0, 0, 1);
  m.colorWrite = !veil; m.depthWrite = veil; m.depthFunc = AlwaysDepth; m.lights = m.fog = false;
  mesh.renderOrder = veil ? -99 : -101; mesh.frustumCulled = false;
  return mesh;
}

// ---------- The gates on the map
interface Gate extends OnMap { /** How its slab is stretched. */ k: readonly [number, number, number] }
let ctx: Ctx, gates: Gate[] = [], named: ReturnType<typeof regions>, nameOf = (place: string) => place;
const gateAt = (place: string) => gates.find((g) => g.place === place)!;
const opens = (place: string, from: 'outside' | 'inside') => opensAt(place, from, story.now);
/** The same for the gate that the Ways hang by. Whoever came in by a gate that is then locked has left it open behind them. */
const stillOpens = (place: string) => opens(place, 'inside') || (place === came && stateOf(place, story.now) === 'locked');
const isCut = (place: string) => stateOf(place, story.now) === 'broken';
const hangBy = (g: Gate): Open => hang({ ...g, ...(isCut(g.place) && CUT) }, ctx.world.meta.xMax - ctx.world.meta.xMin, told, nameOf);
/** What somebody in there is told of where they are. */
function told(x: number, z: number, floor: number): string | undefined {
  if (wind > 0) return story.now >= when('EotW', 45) ? 'Machin Shin has found you. Get out while you can' : 'A wind has risen, here where no wind blows. It sounds like voices';
  const at = whereIs(x, z, floor);
  if (!at) return undefined;
  if ('from' in at) return named.way(at.from, at.to);
  const gate = GATES.find((g) => g.id === at.on)?.gate.place;
  return gate && !stillOpens(gate) ? `An island. The gate at ${nameOf(gate)} doesn’t open from in here` : named.island(at.on);
}

// ---------- What is drawn
/** Two leaves that swing out to the front, and what shows between them. */
class Doors {
  readonly group = new Group();
  private readonly leaves: Group[];
  constructor(private readonly inside: boolean, shapes: Shapes, private readonly pane: Mesh) {
    this.leaves = [-1, 1].map((s) => { const g = new Group(); g.add(new Mesh(shapes[s < 0 ? 'ways-leaf-left' : 'ways-leaf-right'], undefined)); g.position.x = s * 5.5; this.group.add(g); return g; });
    if (inside) pane.rotation.y = Math.PI; // it is seen from the side it faces
    this.group.add(pane);
    this.group.traverse((o) => { o.frustumCulled = false; if (inside && o instanceof Mesh) o.renderOrder = -100; }); // a group's own order would come before everything's
  }
  dress(leaf: NodeMaterial) { for (const g of this.leaves) (g.children[0] as Mesh).material = leaf; }
  show(share: number, cut: boolean) {
    const fore = this.inside ? 1 : Math.min(1, share / 0.14), t = Math.max(0, (share - 0.14) / 0.86), swing = t * t * (3 - 2 * t) * (Math.PI / 2);
    this.leaves.forEach((g, i) => { g.visible = !cut; g.rotation.y = (i ? 1 : -1) * swing; g.position.z = this.inside ? 0 : 1.1 - 0.26 + FORE * fore + 0.02; });
    this.pane.position.z = this.inside ? 0.5 : 1.1 + FORE * fore - 0.05;
    this.pane.visible = share > 0 && !(cut && !this.inside);
  }
}
type Shapes = Record<string, BufferGeometry>;
/** All the Ways, on the card. */
class Made {
  readonly outside: Doors; readonly within: Doors;
  readonly ways = new Group(); readonly world = new Group();
  private readonly lots: { mesh: Instances; mat: string; pieces: Piece[]; drawn: string }[] = [];
  private readonly chips: Instances;
  private readonly panes: [Mesh, Mesh];
  private readonly sheets = [sheet(false), sheet(true)];
  private worn: NodeMaterial[] = [];
  ready = false; gone = false;
  constructor(private readonly shapes: Shapes, pieces: readonly Piece[]) {
    for (const part of new Set(pieces.map((p) => p.part))) {
      const mine = pieces.filter((p) => p.part === part), mesh = new Instances(shapes[part], undefined as unknown as NodeMaterial, mine.length);
      mesh.renderOrder = -100; this.ways.add(mesh); this.lots.push({ mesh, mat: (LOOK[part] ?? PLAIN)[0], pieces: mine, drawn: '' });
    }
    const chip = modelled((m) => m.at(1).tri([-0.9, 0, 0], [0.5, -0.09, 0], [0.5, 0.09, 0]).tri([-0.9, 0, 0], [0.5, 0.09, 0], [0.5, -0.09, 0]).tri([-0.9, 0, 0], [0.5, 0, 0.09], [0.5, 0, -0.09]).tri([-0.9, 0, 0], [0.5, 0, -0.09], [0.5, 0, 0.09])); // dust and chips, drawn out by how fast they go
    this.chips = new Instances(shapeOf(chip.pos, chip.shade), undefined as unknown as NodeMaterial, 140); this.chips.renderOrder = -100; this.ways.add(this.chips);
    const pane = () => new Mesh(glass(10.96, 11.96), undefined);
    this.panes = [pane(), pane()];
    this.outside = new Doors(false, shapes, this.panes[0]); this.within = new Doors(true, shapes, this.panes[1]);
    this.ways.add(this.within.group, ...this.sheets); this.world.add(this.outside.group);
    for (const g of [this.ways, this.world]) { g.scale.setScalar(1 / MILE); g.visible = false; ctx.scene.add(g); }
    this.dress(ctx.style);
    void Promise.all([this.ways, this.world].map((g) => warm(g, ctx, () => !this.gone))).then(() => { this.ready = true; });
  }
  dress(style: StylePack) {
    const made = new Map<string, NodeMaterial>(), old = this.worn;
    const of = (mat: string, key: string, place: Placing) => { let m = made.get(mat + key); if (!m) { const [role, dye] = mat.split('|') as [Role, string?]; made.set(mat + key, (m = style.material(dye === undefined ? role : 'wall', { ...(dye !== undefined && { tint: tint(style, dye) }), place }) as NodeMaterial)); } return m; };
    for (const l of this.lots) l.mesh.material = of(l.mat, '', carried);
    this.chips.material = of(PLAIN[0], '', carried);
    this.outside.dress(of(LEAF[0], 'out', held(false))); this.within.dress(of(LEAF[0], 'in', held(true)));
    this.panes[0].material = of(PLAIN[0], 'pane', shimmer(false)); this.panes[1].material = of(PLAIN[0], 'glass', shimmer(true));
    this.worn = [...made.values()];
    for (const m of old) m.dispose();
  }
  /** Draws what the light reaches from a point, and a little more. */
  near(x: number, y: number, z: number) {
    for (const l of this.lots) {
      const far = LAMP + 4, some = l.pieces.filter((p) => Math.hypot(p.x - x, p.z - z) < p.reach + far && Math.abs(p.y - y) < Math.max(p.reach, 16) + far), key = some.map((p) => l.pieces.indexOf(p)).join();
      if (key === l.drawn) continue;
      l.drawn = key;
      some.forEach((p, i) => l.mesh.setMatrixAt(i, M.makeRotationY(-p.turn).setPosition(p.x, p.y, p.z)));
      l.mesh.show(some.length);
    }
  }
  /** Chips of stone on the wind, past somebody. */
  blow(t: number, strong: number, x: number, y: number, z: number) {
    const n = calm ? 0 : Math.round(140 * Math.sqrt(strong));
    for (let i = 0; i < n; i++) { const a = (i * 0.618) % 1, b = (i * 0.381 + 0.2) % 1, u = ((a * 90 + t * (38 + 30 * b)) % 90) - 45, k = 0.35 + 0.65 * b; this.chips.setMatrixAt(i, M.makeRotationY(0.25 * Math.sin(t * 2 + i)).scale(S.set(k * (1 + strong), k, k)).setPosition(x + u, y - 5 + 11 * ((i * 0.237) % 1) + Math.sin(t * 3 + i), z + 34 * (((i * 0.729) % 1) - 0.5) + 2 * Math.sin(t * 2 + i))); }
    this.chips.show(n);
  }
  dispose() {
    this.gone = true;
    for (const g of [this.ways, this.world]) { ctx.scene.remove(g); g.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); }
    for (const s of Object.values(this.shapes)) s.dispose();
    for (const m of this.worn) m.dispose();
    for (const { material } of this.sheets) (material as NodeMaterial).dispose();
  }
}
const M = new Matrix4(), S = new Vector3();
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- From frame to frame
let made: Made | null = null, making: { pieces: Piece[]; left: string[]; shapes: Shapes } | null = null;
/** The gate that the Ways hang by, and how. */
let hung: { place: string; open: Open } | null = null, /** The gate by which somebody came in. */ came = '';
/** Seconds that somebody has been in there, how near the wind has come, 0 to 1, and how long the land before a new gate has been loading. */
let spent = 0, wind = 0, waits = 0, time = 0;
function feetTo(g: Gate): number {
  const { flight: { pos }, camera, space, world: { meta } } = ctx, lap = meta.xMax - meta.xMin, far = g.pos[0] - pos[0], east = (far - Math.round(far / lap) * lap) * MILE, north = (g.pos[1] - pos[1]) * MILE;
  if (Math.abs(east) > ASKS * 2 || Math.abs(north) > ASKS * 2) return Infinity;
  return Math.hypot(east, north, (camera.position.y - space.toScene(g.pos, g.elevFt(), at).y) * MILE);
}
const at = new Vector3();
/** One shape a frame, so that nobody feels it. */
function make() {
  if (!making) { const pieces = spread(); making = { pieces, left: [...new Set([...pieces.map((p) => p.part), 'ways-leaf-left', 'ways-leaf-right'])], shapes: {} }; warmth.waiting++; }
  const part = making.left.pop();
  if (part) { const { pos, shade } = modelled(formNamed(part).fine); making.shapes[part] = shapeOf(pos, shade, (LOOK[part] ?? (part.startsWith('ways-leaf') ? LEAF : PLAIN))[1]); return; }
  made = new Made(making.shapes, making.pieces); making = null; warmth.waiting--;
}
/** Lets go of shapes that are half made. */
function drop() { if (!making) return; for (const s of Object.values(making.shapes)) s.dispose(); making = null; warmth.waiting--; }
const mine = () => hung !== null && open.now === hung.open;
function leave() { if (mine()) { open.now = null; open.indoors = false; } open.next = null; open.thrown = false; hung = null; if (made) made.ways.visible = made.world.visible = false; }

/** Gates in the list of what one can go into, for as long as they open at the map's date. */
const listed = new Map<string, () => void>();
let unhear = () => {};
function tell() {
  for (const { place, pos, turn, h, elevFt } of gates) {
    const is = LEADS_IN.includes(place) && opens(place, 'outside'), shut = listed.get(place);
    if (is === !!shut) continue;
    if (shut) { shut(); listed.delete(place); } else listed.set(place, addCave({ id: `ways-${place}`, name: 'The Ways', place, rooms: [], fronts: [], mouth: { pos, elevFt: () => elevFt() + h + 2, opens: { turn, house: 'ways' } } }));
  }
}

const layer: Layer = {
  name: 'ways',
  init(c) {
    ctx = c;
    const places = new Map(c.world.places.map((p) => [p.id, p]));
    gates = Object.entries(SLABS).flatMap(([place, { turn, k, y }]) => { const p = places.get(place); return p?.pos ? [{ place, pos: p.pos, turn, k, front: (1.1 + FORE) * k[2], w: 11 * k[0] - 0.5, h: 12 * k[1] + y - 0.3, elevFt: () => c.terrain.elevFt(p.pos) }] : []; });
    nameOf = (place) => SHORT[place] ?? place;
    named = regions(nameOf);
    tell(); unhear = story.on((_, settled) => { if (settled) tell(); });
  },
  update({ dt }) {
    time += dt;
    const inside = mine() && open.indoors;
    let best: Gate | null = null, least = ASKS;
    if (inside) best = gateAt(hung!.place); else for (const g of gates) { const far = feetTo(g); if (far < least) { least = far; best = g; } }
    if (!best) { drop(); if (hung) leave(); if (made && !gates.some((g) => feetTo(g) < ASKS * 1.6)) { made.dispose(); made = null; } return; }
    if (!made) { make(); return; }
    if (!made.ready) return;
    if (!inside) {
      spent = wind = 0; came = '';
      if (least > NEAR || !opens(best.place, 'outside') || (open.now && !mine())) { if (hung) leave(); return; }
      if (hung?.place !== best.place) { leave(); hung = { place: best.place, open: hangBy(best) }; }
      open.now = hung!.open;
    }
    const { open: o, place } = hung!, [g] = o.gates, cut = isCut(place), gate = gateAt(place), { camera, space, flight } = ctx;
    if ((g.w === CUT.w) !== cut) Object.assign(g, cut ? CUT : { w: gate.w, h: gate.h });
    const [x, z] = into(o, flight.pos), y = (camera.position.y - space.toScene(o.house.pos, o.house.elevFt(), made.ways.position).y) * MILE;
    const { out, off } = past(g, x, z), up = y - g.at[1], far = Math.hypot(out, off, Math.max(0, up - g.h, -up));
    // The land outside comes first, if somebody came here from within.
    waits = inside && waits > 0 && !(late.ground === 0 && waits < 7) ? waits - dt : 0;
    const wants = waits <= 0 && (!inside || stillOpens(place)) && (cut || ( far < (g.open > 0 ? SHUTS : OPENS) && up < HIGH && up > -2 && (inside || out > -1)));
    g.open = calm || cut ? Number(wants) : Math.min(1, Math.max(0, g.open + ((wants ? 1 : -1) * dt) / SWING));
    // From the map.
    const { world, ways, outside, within } = made;
    world.visible = !inside && g.open > 0;
    if (world.visible) { space.toScene(gate.pos, gate.elevFt() + SLABS[place].y, world.position); world.rotation.y = -gate.turn; outside.group.scale.set(...gate.k); outside.show(g.open, cut); }
    // And from in there.
    ways.visible = inside;
    if (!inside) return;
    came ||= place;
    ways.rotation.y = -o.house.turn;
    within.group.position.set(...g.at); within.group.rotation.y = -g.turn; within.group.scale.set(g.w / 11, g.h / 12, 1); within.show(g.open, cut);
    made.near(x, y, z);
    spent += dt;
    wind = Math.min(1, Math.max(0, (spent - QUIET) / COMES));
    const gust = calm ? 0 : wind * Math.sin(time * 5.3) * Math.sin(time * 1.7);
    uReach.value = LAMP * (1 - 0.55 * wind) * (1 + 0.1 * gust); uLight.value = (1 - 0.3 * wind) * (1 + (calm ? 0 : 0.03 * Math.sin(time * 9.1) * Math.sin(time * 2.3)) + 0.16 * gust);
    made.blow(time, wind, x, y, z);
    if (wind >= 1) { open.thrown = true; spent = 0; return; }
    // Near another gate the Ways go over to it.
    const there = whereIs(x, z, y - 5.5), next = there && 'on' in there ? GATES.find((n) => n.id === there.on) : undefined;
    if (!open.busy && next && next.gate.place !== place && opens(next.gate.place, 'inside') && Math.hypot(x - next.x, z - next.z) > R + 4) {
      hung = { place: next.gate.place, open: hangBy(gateAt(next.gate.place)) };
      open.next = hung.open; waits = 8;
    }
  },
  restyle(style) { made?.dress(style); },
  dispose() { unhear(); for (const shut of listed.values()) shut(); listed.clear(); leave(); drop(); made?.dispose(); made = null; },
};
/** What a signpost calls each gate. */
const SHORT: Record<string, string> = {
  'tear-waygate': 'Tear', 'illian-waygate': 'Illian', 'manetheren-waygate': 'Manetheren', 'katar-waygate': 'Katar', 'fal-dara-waygate': 'Fal Dara', 'maradon-waygate': 'Maradon', 'cairhien-waygate': 'Cairhien', 'ebou-dar-waygate': 'Ebou Dar', 'new-braem-waygate': 'New Braem',
};
export default layer;
