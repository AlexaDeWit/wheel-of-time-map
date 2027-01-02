// The Stone of Tear: a grey stone hill of a fortress, fused into one piece with the One Power during or soon
// after the Breaking. From the books: sheer sides of 100 to 120 paces before the first battlement, with arrowslits lower down, a banner at least 300
// paces above the river, the river at its foot with docks behind a wall of their own, and a broad street or plaza round the other sides. A pace is
// taken as three feet. Its area, a square mile or more, is Rand's own guess. Ours: how the masses, towers and
// docks are arranged, and where the Heart lies in it. One can walk into that from the terrace, and into the dungeons from the quay:
// src/kits/stone-of-tear has those rooms and what shows of them outside. Where everything stands is in shape.ts.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Matrix4, type Group } from 'three/webgpu';
import { Biome, type StylePack } from '../../contracts';
import { cloths } from '../../kits/heraldry/banner';
import stoneKit from '../../kits/stone-of-tear';
import { GREY } from '../../kits/stone-of-tear/stuffs';
import { isThere } from '../../story/changes';
import { at, block, drum, flat, Kit, mix, random, type PlacedLandmark, type Steps } from '../kit';
import { recipe } from '../recipe';
import { bastions, CITADEL, CITY_WALL, DOOR, inside, inTower, LAND_GATE, masses, QUAY, RIVER_GATE, SPIRE, TERRACE, TIERS, TOWERS, WATER_WALL, type Mass } from './shape';

/** One colour for all that is stone: gray, as the books have it, or the dark of an opening in it. */
const dyed = (style: StylePack, dye: Biome, light: number): StylePack => ({ ...style, material: (role, more) => style.material(role, role === 'stone' ? { ...more, tint: `#${new Color(style.biomeColor[dye]).multiplyScalar(light).getHexString()}` } : more) });
const add = (kit: Kit, m: Mass) => kit.add('stone', block(m.w, m.h, m.d, m.top), at(m.x, m.y, m.z, m.turn));
/** A box without the underside, which nobody sees. */
const UNIT = (() => { const g = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), list = [...g.index!.array]; list.splice(18, 6); return g.setIndex(list); })();

/** Battlements along the edges of the blocks, and arrowslits and spouts in their faces, wherever those aren't buried in others. */
function* trimmings(stone: Kit, dark: Kit, all: readonly Mass[]): Steps<void> {
  const teeth: Matrix4[] = [], rims: Matrix4[] = [], slits: Matrix4[] = [], spouts: Matrix4[] = [];
  const CELL = 300, grid = new Map<number, Mass[]>(), key = (x: number, z: number) => Math.floor(x / CELL) * 1_000 + Math.floor(z / CELL);
  for (const m of all) {
    const r = Math.hypot(m.w, m.d) / 2;
    for (let i = Math.floor((m.x - r) / CELL); i <= Math.floor((m.x + r) / CELL); i++) for (let j = Math.floor((m.z - r) / CELL); j <= Math.floor((m.z + r) / CELL); j++) { const k = i * 1_000 + j, l = grid.get(k); if (l) l.push(m); else grid.set(k, [m]); }
  }
  const buried = (x: number, y: number, z: number, but: Mass) => (grid.get(key(x, z)) ?? []).some((o) => o !== but && inside(o, x, y, z)) || TOWERS.some((t) => inTower(t, x, y, z))
    || Math.hypot(x - SPIRE.x, z - SPIRE.z) < SPIRE.r || (y > TERRACE.y - 8 && x > CITADEL.x - 204 && x < TERRACE.x[1] + 12 && z > -312 && z < 168);
  let n = 0;
  for (const m of all) for (let side = 0; side < 4; side++) {
    // Along the face, out of it and up it.
    const turn = m.turn + (side * Math.PI) / 2, out = [Math.sin(turn), Math.cos(turn)], run = [Math.cos(turn), -Math.sin(turn)], wide = side % 2 ? m.d : m.w, deep = (side % 2 ? m.w : m.d) / 2, lean = (deep * (1 - m.top)) / m.h;
    const spot = (u: number, y: number, off: number): [number, number, number] => { const o = deep - lean * (y - m.y) + off; return [m.x + run[0] * u + out[0] * o, y, m.z + run[1] * u + out[1] * o]; };
    const y = m.y + m.h, half = (wide * m.top) / 2, teethN = Math.max(2, Math.round((half * 2) / 23)), step = (half * 2) / teethN;
    let from: number | null = null;
    for (let i = 0; i <= teethN; i++) {
      const u = -half + (i + 0.5) * step, free = i < teethN && !buried(...spot(u, y + 3, 1), m);
      if (free) { from ??= u - step / 2; teeth.push(at(...spot(u, y + 4, -2.6), turn, 13.5, 8, 4.4)); }
      else if (from !== null) { const to = u - step / 2; rims.push(at(...spot((from + to) / 2, y - 3, -2.2), turn, to - from, 7.1, 5)); from = null; }
      if (++n % 400 === 0) yield;
    }
    const tilt = new Matrix4().makeRotationX(-Math.atan(lean));
    for (const [share, apart] of [[0.28, 74], [0.56, 58], [0.84, 44]] as const) {
      const level = Math.max(m.y, 0) + share * (y - Math.max(m.y, 0)), count = Math.floor((wide * 0.84) / apart);
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * apart;
        if (level > 45 && !buried(...spot(u, level + 6, 3), m) && !buried(...spot(u, level - 4, 3), m)) slits.push(at(...spot(u, level, 0), turn).multiply(tilt).multiply(at(0, 0, 0, 0, 2.4, 15, 1)));
        if (++n % 400 === 0) yield;
      }
    }
    for (let u = -half + 30; u < half; u += 88) if (!buried(...spot(u, y - 16, 8), m)) spouts.push(at(...spot(u, y - 16, 3), turn, 3, 3, 9));
  }
  stone.crowd('stone', UNIT, teeth).crowd('stone', UNIT, rims).crowd('stone', UNIT, spouts);
  dark.crowd('stone', UNIT, slits);
}
/** Battlements round a round tower. */
const crown = (r: number, x: number, y: number, z: number): Matrix4[] => { const n = Math.round((2 * Math.PI * r) / 20); return Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return at(x + (r - 2.5) * Math.sin(a), y, z + (r - 2.5) * Math.cos(a), a, 11.5, 9, 5); }); };

/** The quay and the piers, and the wall out in the river that shelters them. */
function docks(kit: Kit, near: boolean, rich: boolean, crowns: Matrix4[]) {
  const { x, z, gates, gap, high } = WATER_WALL, wall = (x0: number, z0: number, x1: number, z1: number) => {
    const long = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0);
    kit.add('stone', block(long, high + 60, 30, 0.999), at((x0 + x1) / 2, -60, (z0 + z1) / 2, turn));
    if (near) for (let i = 0, n = Math.round(long / 19); i < n; i++) for (const s of [-1, 1]) { const t = (i + 0.5) / n; crowns.push(at(mix(x0, x1, t) + s * 12.5 * Math.sin(turn), high, mix(z0, z1, t) + s * 12.5 * Math.cos(turn), turn, 11.5, 8, 4.4)); }
  };
  kit.add('stone', block(QUAY.x[1] - QUAY.x[0] + 60, 312, QUAY.z[1] - QUAY.z[0] + 60, 0.99), at((QUAY.x[0] + QUAY.x[1]) / 2 + 30, -300, 0));
  const ends = [-z, ...gates.flatMap((g) => [g - gap / 2, g + gap / 2]), z];
  for (let i = 0; i < ends.length; i += 2) wall(x, ends[i], x, ends[i + 1]);
  for (const s of [-1, 1]) wall(-2_850, s * z, x, s * z);
  for (const [u, v] of [...ends.slice(1, -1).map((e, i) => [x, e + (i % 2 ? 20 : -20)]), [x, -z], [x, z]]) {
    kit.add('stone', drum(42, 37, 150, near ? 20 : 8), at(u, -60, v));
    if (near) crowns.push(...crown(38, u, 90, v));
  }
  if (near) for (let i = 0; i < 11; i++) {
    const v = mix(-2_150, 2_150, i / 10);
    kit.add('wood', block(520, 12, 46), at(-3_740, 2, v));
    for (const s of [-1, 1]) for (let p = 0; p < (rich ? 7 : 2); p++) kit.add('wood', block(9, 70, 9), at(-3_990 + p * (rich ? 76 : 440), -50, v + s * 20));
  }
}

/** The gates towards the city: two round towers, and doors under a deep arch. */
function landGate(kit: Kit, dark: Kit, crowns: Matrix4[]) {
  const { x, z } = LAND_GATE;
  kit.add('stone', block(170, 250, 150, 0.97), at(x - 60, 0, z));
  for (const s of [-1, 1]) { kit.add('stone', drum(66, 58, 300, 24), at(x, 0, z + s * 122)); crowns.push(...crown(60, x, 299, z + s * 122)); }
  for (let i = 0; i < 8; i++) crowns.push(at(x + 20, 249, z - 66 + i * 19, Math.PI / 2, 11.5, 9, 5));
  const face = (y: number) => x + 25 - 2.6 * (y / 250);
  for (let i = 0; i < 9; i++) { const a = Math.PI * ((i + 0.5) / 9); kit.add('stone', block(9, 11, 5), new Matrix4().makeTranslation(face(52) + 1, 52 + 24 * Math.sin(a), z + 24 * Math.cos(a)).multiply(new Matrix4().makeRotationX(Math.PI / 2 - a)).multiply(at(0, -2, 0))); }
  for (const s of [-1, 1]) kit.add('stone', block(9, 52, 6), at(face(20) + 1, 0, z + s * 27)).add('wood', block(3, 62, 22), at(face(20) + 0.5, 0, z + s * 11.4));
  dark.add('stone', block(2, 70, 46, 0.9), at(face(30) - 0.2, 0, z));
  for (const y of [10, 30, 50]) kit.add('metal', block(0.8, 3, 44), at(face(20) + 2.3, y, z));
}

/** The arrowslit over the top of the city's wall, where that leans on the Stone. One night it was torn open, and now a man can climb in. */
function wallsEnd(kit: Kit, outer: Kit, dark: Kit, near: boolean, torn: boolean) {
  const { from: [x0, z0], to: [x1, z1], high, thick } = CITY_WALL, long = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0), mid = [(x0 + x1) / 2, (z0 + z1) / 2], side = [Math.sin(turn), Math.cos(turn)];
  outer.add('stone', block(long, high + 60, thick), at(mid[0], -60, mid[1], turn));
  for (const s of [-1, 1]) outer.add('stone', block(long, 6, 2.2), at(mid[0] + (s * (thick - 2.2) / 2) * side[0], high, mid[1] + (s * (thick - 2.2) / 2) * side[1], turn));
  if (!near) return;
  const face = TIERS[0], z = (face.d / 2) * (1 + ((face.top - 1) * (high + 6 - face.y)) / face.h), x = x0 + ((z - z0) * (x1 - x0)) / (z1 - z0), y = high + 1.4, rnd = random(31);
  if (!torn) { dark.add('stone', block(1, 9, 1.4), at(x, y, z)); return; }
  for (let i = 0; i < 7; i++) dark.add('stone', block(2.3 + rnd() * 1.5, 1.3, 1.4), at(x + rnd() * 0.7 - 0.35, y + i * 0.95, z));
  for (let i = 0; i < 30; i++) kit.add('stone', block(0.4 + rnd() * 1.3, 0.3 + rnd() * 0.8, 0.4 + rnd(), 0.7), at(x + (rnd() - 0.5) * 11, high, z + 2 + 15 * rnd() ** 2, rnd() * 3));
}

const stoneOfTear: PlacedLandmark = {
  id: 'stone-of-tear', placeId: 'stone-of-tear', sizeFt: 8_600, levelOverFt: 4_000, river: 'face',
  dated: ['stone-blown-arrowslit'],
  rooms: [{ id: 'heart-of-the-stone', ground: [860, 440], ...CITADEL }, { id: 'stone-river-gate', ground: [70, 60], ...RIVER_GATE }],
  decks: [
    { x: TERRACE.x, z: TERRACE.z, y: TERRACE.y, gaps: [{ ...DOOR, r: 9 }] },
    { x: QUAY.x, z: QUAY.z, y: QUAY.y, open: '-x', gaps: [{ x: RIVER_GATE.x - 26, z: RIVER_GATE.z, r: 12 }] },
  ],
  *build(level, style, rich = false, now) {
    const kit = new Kit(), dark = new Kit(), pale = new Kit(), near = level === 0, sides = [rich ? 36 : 20, 14, 8][level], crowns: Matrix4[] = [];
    const all = [...TIERS, ...(level < 2 ? [...masses([rich ? 430 : 230, 90][level]), ...bastions()] : [])];
    for (const [i, m] of all.entries()) { add(kit, m); if (i % 16 === 15) yield; }
    if (near && rich) yield* trimmings(kit, dark, all);
    for (const t of level < 2 ? TOWERS : []) {
      kit.add('stone', drum(t.r, t.top, t.h, t.r > 200 ? sides * 2 : sides), at(t.x, 0, t.z)).add('stone', drum(t.top + 7, t.top + 7, 16, t.r > 200 ? sides * 2 : sides), at(t.x, t.h - 9, t.z));
      if (near) crowns.push(...crown(t.top + 7, t.x, t.h + 6, t.z));
    }
    // The highest tower, and Tear's own banner, as before the Dragon took the Stone and again by KoD 21.
    const { x, z, r, high, pole } = SPIRE;
    kit.add('stone', drum(r, r * 0.8, high, sides), at(x, 0, z)).add('stone', drum(r * 0.94, r * 0.94, 20, sides), at(x, high - 12, z)).add('wood', drum(8, 5, pole, 6), at(x, 0, z));
    if (near) crowns.push(...crown(r * 0.94, x, high + 7, z));
    for (const c of cloths('tear', 185, near)) kit.cloth(c.dye, flat(new BufferGeometry().setAttribute('position', new BufferAttribute(c.at, 3))), at(x + 6, pole - 190, z, CITADEL.turn));
    // The dome over the Heart of the Stone, and the round tower of the kings. Near by, those are the kit's.
    if (!near) {
      kit.add('stone', block(274, 46, 278), at(x + 7, CITADEL.y, CITADEL.z)).add('stone', drum(88, 88, 54, sides), at(CITADEL.x - 60, CITADEL.y, -223));
      kit.add('stone', drum(67, 52, 48, sides), at(CITADEL.x, CITADEL.y + 46, 0)).add('stone', drum(52, 12, 42, sides), at(CITADEL.x, CITADEL.y + 94, 0));
    } else {
      landGate(kit, dark, crowns);
      // The terrace has a parapet on its three open sides.
      const { x: [x0, x1], z: [z0, z1], y } = TERRACE;
      for (let i = 0, n = 17; i < n; i++) crowns.push(at(x1, y, mix(z0, z1, (i + 0.5) / n), Math.PI / 2, 12, 7.5, 3));
      for (const v of [z0, z1]) for (let i = 0, n = 11; i < n; i++) crowns.push(at(mix(x0, x1, (i + 0.5) / n), y, v, 0, 12, 7.5, 3));
      for (const v of [z0, z1]) kit.add('stone', block(x1 - x0, 3.2, 2.4), at((x0 + x1) / 2, y, v));
      kit.add('stone', block(2.4, 3.2, z1 - z0), at(x1, y, 0));
      pale.add('stone', block(x1 - x0, 1, z1 - z0), at((x0 + x1) / 2, y - 1, 0));
    }
    const outer = new Kit();
    wallsEnd(kit, outer, dark, near, isThere('stone-blown-arrowslit', now));
    // The plaza on the three landward sides, and the docks on the river.
    kit.add('road', block(3_300, 304, 6_600, 0.995), at(1_650, -300, 0));
    kit.add('road', block(3_200, 303, 1_000, 0.995), at(-1_500, -300, -2_800)).add('road', block(3_200, 303, 1_000, 0.995), at(-1_500, -300, 2_800));
    docks(kit, near, rich, rich ? crowns : []);
    kit.crowd('stone', UNIT, crowns);
    const out: Group = yield* kit.build(dyed(style, Biome.Ice, GREY));
    out.add(...(yield* outer.build(dyed(style, Biome.BlastedLands, 1))).children);
    for (const more of near ? [yield* dark.build(dyed(style, Biome.BlastedLands, 0.5)), yield* pale.build(dyed(style, Biome.Snow, 0.8)), yield* recipe(stoneKit, 'heart-of-the-stone', CITADEL, style, rich, now), yield* recipe(stoneKit, 'stone-river-gate', RIVER_GATE, style, rich, now)] : []) out.add(...more.children);
    return out;
  },
};
export default stoneOfTear;
