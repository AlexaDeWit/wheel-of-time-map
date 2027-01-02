// The inside of the building that somebody stands at: its rooms, and the doors that open for them. docs/ROOMS.md explains it.
//
// Houses on the map are solid shapes without holes. So rooms are drawn first, before the world, and a mask after them tells the
// depth buffer where the world may not show: from outside that is what one sees through an open door, and from inside it is
// everything but the openings. Nothing is switched when somebody crosses the sill, as both masks leave the same picture there.
import { AlwaysDepth, LessDepth, BufferAttribute, BufferGeometry, Group, Mesh, NodeMaterial, Vector3 } from 'three/webgpu';
import { Discard, Fn, attribute, cameraProjectionMatrix, dot, min, mix, positionGeometry, sin, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { FEET_PER_MILE as MILE, type Ctx, type Layer, type Placing, type Role, type StylePack } from '../../contracts';
import { drawer, houses, into, open, past, roomAt, type Drawing, type House, type Open } from '../../core/rooms';
import { isThere } from '../../story/changes';
import { story } from '../../story/date';
import { columnOf, modelAt, sceneUniforms, still, toClip, warm, warmth, type F, type V2, type V3 } from '../../core/shader';
import type { RoomsDrawn, Skin } from '../../kits/rooms-drawn';
import { Household } from './people';
import { tint } from '../settlements/pool';

/** Feet from a building's middle, or from its walls if it is large, at which its rooms are drawn up and let go of. */
const ASKS = 240, LEAVES = 420;
/** Feet from a door at which it opens and shuts, and the height of an eye over its sill from which it stays shut. */
const OPENS = 24, SHUTS = 32, HIGH = 16;
/** Seconds that a door takes, and how far it swings. */
const SWING = 1.1, WIDE = 1.53;

const uFlicker = uniform(1), /** From the eye to the sill, in feet, and the ways out and across, all as the world lies. */ uSill = uniform(new Vector3()), uWay = uniform(new Vector3()), uAcross = uniform(new Vector3()), uSize = uniform(new Vector3());

/** Rooms hold still in the building's own frame. Flames lick, and the light of fires and lamps with them. */
const place = (glow: boolean): Placing => (p) => {
  const light = attribute<'vec4'>('aLight', 'vec4').mul(255 / 128), seed = light.w.mul(128 / 255) as F, t = sceneUniforms.uTime;
  const sway = light.y.sub(1).max(0), lick = vec3(sin(t.mul(7).add(p.y.mul(2.1)).add(seed.mul(40))).mul(0.16), sin(t.mul(9.3).add(seed.mul(70))).mul(0.12), sin(t.mul(5.7).add(p.y.mul(1.7)).add(seed.mul(20))).mul(0.12)).mul(sway);
  const at = glow ? p.add(lick) : p;
  return { ...still(at), size: vec3(1), seed, tint: vec3(glow ? light.x.mul(mix(1, uFlicker, 0.6)) : light.x), local: p, indoors: vec2(light.y, light.z.mul(uFlicker)) as V2 };
};

/** Keeps the world out. `outside` is for an eye before an open door: what the rooms show through it lies as deep as its sill.
 *  Otherwise all walls lie right before the eye, so that nothing but their openings shows the world. */
function mask(outside: boolean): NodeMaterial {
  const m = new NodeMaterial(), at = toClip(modelAt(positionGeometry)).toVar() as any;
  m.vertexNode = outside ? at : vec4(at.xy, at.w.mul(1 - 1e-6), at.w);
  if (!outside) m.fragmentNode = vec4(0);
  else {
    const p = varying(still(positionGeometry).fromEye.mul(MILE)) as unknown as V3, deep = varying(at.w) as unknown as F; // from the eye, as a door's leaf lies otherwise than the rooms
    m.fragmentNode = Fn(() => {
      const share = dot(uSill, uWay).div(dot(p, uWay)).toVar() as F, hit = p.mul(share).sub(uSill).toVar() as V3;
      Discard(share.lessThanEqual(0).or(share.greaterThanEqual(1)).or(dot(hit, uAcross).abs().greaterThan(uSize.x.mul(0.5))).or(hit.y.lessThan(0)).or(hit.y.greaterThan(uSize.y)));
      return vec4(0);
    })();
    const share = dot(uSill, uWay).div(dot(p, uWay));
    m.depthNode = min(columnOf(cameraProjectionMatrix, 2).z.negate().add(columnOf(cameraProjectionMatrix, 3).z.div(deep.mul(share))), 1 - 1e-6);
  }
  m.colorWrite = false;
  m.depthFunc = outside ? LessDepth : AlwaysDepth;
  m.lights = m.fog = false;
  return m;
}

const shapeOf = ({ at, out, light }: Skin) => new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('normal', new BufferAttribute(out, 4, true)).setAttribute('aLight', new BufferAttribute(light, 4, true));
type Solid = Mesh<BufferGeometry, NodeMaterial>;

/** One building's rooms, on the card. */
class Inside {
  readonly group = new Group();
  readonly open: Open;
  private readonly skins: { mesh: Solid; mat: string }[] = [];
  /** All that is drawn of each part of the building, and what may be seen of it from outside alone. */
  private readonly parts: { mesh: Solid; veil: Solid; part: string; pane: boolean; when?: string }[] = [];
  private readonly walls: { mesh: Solid; part: string }[] = [];
  /** The part somebody was in last. */
  private part = '';
  /** For each gate its leaves: one, or two that swing apart. */
  private readonly leaves: Group[][] = [];
  private readonly turning: { group: Group; seconds: number }[] = [];
  private readonly people: Household | null;
  ready = false; gone = false;
  constructor(public house: House, private readonly drawn: RoomsDrawn, private readonly ctx: Ctx) {
    const { xMin, xMax } = ctx.world.meta;
    this.open = { name: drawn.name, house, plan: drawn.plan, people: [], lap: xMax - xMin, gates: drawn.gates.map(({ at, turn, w, h, stands, part }) => ({ at, turn, w, h, open: 0, stands, part })) };
    const veil = mask(true), add = (mesh: Solid, to: Group, order: number) => { mesh.renderOrder = order; mesh.frustumCulled = false; to.add(mesh); return mesh; };
    const skin = (s: Skin, to: Group, pane = false) => { const g = shapeOf(s); const mesh = add(new Mesh(g, undefined as unknown as NodeMaterial), to, -100), over = add(new Mesh(new BufferGeometry().setAttribute('position', g.attributes.position), veil), to, -99); this.skins.push({ mesh, mat: s.mat }); this.parts.push({ mesh, veil: over, part: s.part, pane, when: s.when }); };
    const about = new Map<string, Group>();
    const turned = ({ at, seconds }: NonNullable<Skin['spin']>) => { const key = at.join(); let g = about.get(key); if (!g) { g = new Group(); g.position.set(...at); about.set(key, g); this.group.add(g); this.turning.push({ group: g, seconds }); } return g; };
    for (const s of drawn.skins) skin(s, s.spin ? turned(s.spin) : this.group);
    for (const s of drawn.panes) skin(s, this.group, true);
    for (const gate of drawn.gates) this.leaves.push([gate, ...(gate.twin ? [gate.twin] : [])].map(({ leaf, hinge }) => { const g = new Group(); g.position.set(...hinge); this.group.add(g); for (const s of leaf) skin(s, g); return g; }));
    const shut = mask(false);
    for (const { part, at } of drawn.shells) this.walls.push({ part, mesh: add(new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)), shut), this.group, -99) });
    this.group.scale.setScalar(1 / MILE);
    this.group.rotation.y = -house.turn;
    this.group.visible = false;
    this.people = drawn.people.length ? new Household(drawn.people, house.turn, ctx, this.open) : null;
    this.dress(ctx.style);
    this.stand();
    ctx.scene.add(this.group);
    void warm(this.group, ctx, () => !this.gone, true).then(() => { this.ready = true; });
  }
  dress(style: StylePack) {
    const made = new Map<string, NodeMaterial>();
    for (const s of this.skins) {
      let m = made.get(s.mat);
      if (!m) {
        const [role, dye] = s.mat.split('|') as [Role, string?];
        made.set(s.mat, (m = style.material(dye === undefined || role === 'crystal' || role === 'glow' ? role : 'wall', { ...(dye !== undefined && { tint: tint(style, dye) }), place: place(role === 'glow') }) as NodeMaterial));
      }
      s.mesh.material = m;
    }
    for (const m of this.worn) m.dispose();
    this.worn = [...made.values()];
    this.people?.dress(style);
  }
  private worn: NodeMaterial[] = [];
  private stand() { this.ctx.space.toScene(this.house.pos, this.house.elevFt(), this.group.position); }
  /** Where the camera is, in feet in the building's frame. */
  private eye(): [number, number, number] {
    const [x, z] = into(this.open, this.ctx.flight.pos);
    return [x, (this.ctx.camera.position.y - this.group.position.y) * MILE, z];
  }
  /** Takes the place of the same building at another date, also round somebody who is in there. */
  follow(was: Inside) {
    this.part = was.part;
    this.open.gates.forEach((g, i) => { g.open = was.open.gates[i]?.open ?? 0; });
    if (open.now === was.open) open.now = this.open;
    was.dispose();
  }
  /** Is it as the story has it at a date? */
  holdsAt(now: number) { const [from, until] = this.drawn.spell; return now >= from && now < until; }
  update(dt: number) {
    this.stand();
    const [x, y, z] = this.eye(), { gates } = this.open, inside = this.ready && open.indoors && open.now === this.open;
    let seen = -1, nearest = Infinity;
    gates.forEach((g, i) => {
      const { out, off } = past(g, x, z), up = y - g.at[1], far = Math.hypot(out, off, Math.max(0, up - g.h, -up));
      const wants = this.ready && far < (g.stands ?? (g.open > 0 ? SHUTS : OPENS)) && up < (g.stands ?? HIGH) && up > -2;
      const { open: was } = g;
      g.open = calm || g.stands ? (wants ? 1 : 0) : Math.min(1, Math.max(0, was + ((wants ? 1 : -1) * dt) / SWING));
      const t = g.open * g.open * (3 - 2 * g.open);
      this.leaves[i].forEach((l, k) => { l.rotation.y = (k ? -t : t) * WIDE; });
      if (g.open > 0 && out > 0 && far < nearest) { nearest = far; seen = i; }
    });
    open.now = this.ready ? this.open : null;
    this.group.visible = inside || seen >= 0;
    if (!this.group.visible) { this.people?.hide(); return; }
    // What lies more than two doors away can't be seen from here.
    if (inside) this.part = roomAt(this.open.plan, x, z, y)?.part ?? this.part; else this.part = gates[seen].part;
    for (const { group, seconds } of this.turning) group.rotation.y = calm ? 0 : (performance.now() / 1000 / seconds) * 2 * Math.PI;
    const near = this.open.plan.sees[this.part] ?? Object.keys(this.open.plan.sees); // everything, while somebody is in no room yet
    for (const p of this.parts) { p.mesh.visible = near.includes(p.part) && !(p.pane && inside) && isThere(p.when, story.now); p.veil.visible = p.mesh.visible && !inside; }
    for (const w of this.walls) w.mesh.visible = inside && near.includes(w.part);
    this.people?.update(dt, this.group.position, near, inside ? [x, y, z] : null);
    if (inside) return;
    const { at, turn, w, h } = gates[seen];
    const c = Math.cos(this.house.turn), s = Math.sin(this.house.turn), lie = (v: Vector3, x: number, y: number, z: number) => v.set(x * c - z * s, y, x * s + z * c);
    lie(uSill.value, at[0] - x, at[1] - y, at[2] - z); lie(uWay.value, -Math.sin(turn), 0, Math.cos(turn)); lie(uAcross.value, Math.cos(turn), 0, Math.sin(turn)); uSize.value.set(w, h, 0);
  }
  dispose() {
    this.gone = true;
    this.ctx.scene.remove(this.group);
    this.people?.dispose();
    for (const { mesh } of this.skins) mesh.geometry.dispose();
    for (const m of this.worn) m.dispose();
    for (const { veil } of this.parts) veil.geometry.dispose();
    this.parts[0]?.veil.material.dispose();
    for (const { mesh } of this.walls) mesh.geometry.dispose();
    this.walls[0]?.mesh.material.dispose();
    if (open.now === this.open) { open.now = null; open.indoors = false; }
  }
}

/** For people who ask their device for less motion, doors don't swing. */
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let ctx: Ctx, inside: Inside | null = null, /** The same building at another date, until it can be drawn. */ next: Inside | null = null, asked: { house: House; job: Drawing } | null = null, time = 0;
const ask = (house: House) => { drop(); asked = { house, job: drawer.of!(house.id, story.now) }; warmth.waiting++; };
const drop = () => { asked?.job.cancel(); if (asked) warmth.waiting--; asked = null; };
/** Feet from the camera to the middle of a building, or to the walls of a large one. */
function feetTo(h: House): number {
  const { flight: { pos }, space, camera, world: { meta } } = ctx, lap = meta.xMax - meta.xMin, far = h.pos[0] - pos[0], east = (far - Math.round(far / lap) * lap) * MILE, north = (h.pos[1] - pos[1]) * MILE;
  const [w, d] = h.ground ?? [0, 0], most = LEAVES * 2 + w + d;
  if (Math.abs(east) > most || Math.abs(north) > most) return Infinity;
  const c = Math.cos(h.turn), s = Math.sin(h.turn), x = -east * c + north * s, z = north * c + east * s;
  return Math.hypot(Math.max(0, Math.abs(x) - w / 2), Math.max(0, Math.abs(z) - d / 2), (camera.position.y - space.toScene(h.pos, h.elevFt(), at).y) * MILE);
}
const at = new Vector3();

const layer: Layer = {
  name: 'rooms',
  init(c: Ctx) { ctx = c; },
  update({ dt }) {
    if (open.now?.plan.own) return; // somebody is at a Waygate
    time += dt;
    uFlicker.value = 1 + 0.045 * Math.sin(time * 9.1) * Math.sin(time * 2.3) + 0.035 * Math.sin(time * 14.7 + 2 * Math.sin(time * 1.9));
    if (inside && (!houses.has(inside.house) || (!open.indoors && feetTo(inside.house) > LEAVES))) { // a town that is laid out anew has new houses in the old places
      const was = inside, again = [...houses].find((h) => h !== was.house && h.id === was.house.id && Math.hypot(h.pos[0] - was.house.pos[0], h.pos[1] - was.house.pos[1]) < 1e-6 && h.turn === was.house.turn);
      next?.dispose(); next = null;
      if (again && !houses.has(was.house)) was.house = was.open.house = again; else { inside.dispose(); inside = null; }
    }
    if (asked && (!houses.has(asked.house) || feetTo(asked.house) > LEAVES)) drop();
    if (!open.indoors) {
      let best: House | null = null, least = ASKS;
      for (const h of houses) { const far = feetTo(h); if (far < least) { least = far; best = h; } }
      if (best && best !== inside?.house && best !== asked?.house && drawer.of && (!inside || least < feetTo(inside.house) * 0.7)) ask(best);
    }
    // The story has gone on to where these rooms look otherwise. The new ones take the place of the old when they are there, also round somebody.
    if (inside && !asked && !next && drawer.of && story.settled && houses.has(inside.house) && !inside.holdsAt(story.now)) ask(inside.house);
    const done = asked?.job.done();
    if (asked && done) { const { house } = asked; asked = null; warmth.waiting--; next?.dispose(); next = new Inside(house, done, ctx); if (house !== inside?.house) { inside?.dispose(); inside = next; next = null; } }
    if (next?.ready) { const was = inside; inside = next; next = null; if (was) inside.follow(was); }
    inside?.update(dt);
  },
  restyle(style) { inside?.dress(style); next?.dress(style); },
  dispose() { drop(); next?.dispose(); inside?.dispose(); next = inside = null; },
};
export default layer;
