// The Waygates that are alone on the map, and the ground round each. Feet from the gate, x east and z south.
//
// Lord of Chaos 20 names the Ogier cities that had a grove and a gate. What became of each grove is ours, where no book says:
// Tear's is horse pasture (TSR 18) and Illian's a royal park (EotW), Cairhien's had run wild when Barthanes built on it (TGH 33), and
// nothing at all is left at Fal Dara (EotW 45) or Manetheren (TSR 27). The gates in a town, a stedding or a building's court are in
// that place's own plan. Which state a gate is in, and since when, is in story/changes.ts.
import { Biome } from '../../contracts';
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise, type CultureKit } from '../../kits/format';
import ogier from '../../kits/ogier';
import old from '../../kits/old-stones';
import { blocks, bramble, grass, shell, wallLine } from '../../kits/old-stones/build';
import { BARE, BRUSH, GLAZED, GRAY, STONE, TURF, WOOD } from '../../kits/old-stones/stuffs';
import { fire, oak } from '../../kits/travelers/build';
import war from '../../kits/war';
import yards from '../../kits/yards';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import { houseOf, raised, type Dress } from './dress';
import type { Found } from './lone';
import type { Builder } from './plan';
import { hashText } from './random';
import { FOLD, MEADOWS } from './waygate-folds';

const TAU = Math.PI * 2, CHAR = `road|${Biome.BlastedLands}` as const;
/** One gate's ground, seen with its front to +z. All of it is turned together at the end. */
class Site {
  private readonly raises: Raise[] = [];
  /** The gate itself, what is old, what people bring, and what the yards of a farm have. */
  readonly ogier: Raise; readonly old: Raise; readonly war: Raise; readonly yards: Raise;
  constructor(readonly b: Builder, readonly turn: number, private readonly seed: number) { this.ogier = this.kit(ogier); this.old = this.kit(old); this.war = this.kit(war); this.yards = this.kit(yards); }
  private kit(k: CultureKit) { const r = Raise.from(k.id, k.parts, common, this.seed + this.raises.length * 7); this.raises.push(r); return r; }
  out([x, z]: P2): P2 { const c = Math.cos(this.turn), s = Math.sin(this.turn); return [x * c - z * s, x * s + z * c]; }
  lane(pts: P2[], width: number, way = Way.Trodden) { this.b.lane(pts.map((p) => this.out(p)), width, way); }
  /** The slab itself: a part of the Ogier's kit. */
  gate(part = 'waygate', k = 1.2) { this.ogier.put(part, STONE, 0, -0.5, 0, { size: [11 * k, 12 * k, 2.2 * k], seen: 0, shade: GRAY }); }
  /** One of the Shienarans' own, for a guard. */
  house(id: string, x: number, z: number, turn: number, w: number, deep: number) {
    const dress: Dress = { kit: 'shienar', quarter: 'village' }, of = houseOf(dress, id), [u, v] = this.out([x, z]);
    this.b.build(raised(dress, of, { w, deep, h: 10.5, rise: deep * 0.8, storeys: 1, place: 'alone', body: of.bodies[0], roof: of.roofs[0] }, this.seed), u, v, turn + this.turn);
  }
  /** Feet that are blocked, such as water, in this frame. */
  wet(x: number, z: number) { return this.b.set.blocked(...this.out([x, z])); }
  raise(): void { for (const r of this.raises) this.b.build(r.parts.filter((p) => !this.wet(p.x, p.z) && !(p.foot && this.wet(p.foot.x, p.foot.z))), 0, 0, this.turn); }
}
const inBrush = (s: Site, free: (x: number, z: number) => boolean, from: number, to: number, n: number, tall: readonly [number, number]) => {
  const r = s.old;
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = r.between(from, to), x = q * Math.cos(a), z = q * Math.sin(a); if (free(x, z)) r.apart(x, z).put('wild-bramble', i % 3 ? TURF : BRUSH, 0, -0.4, 0, { size: [r.between(9, 15), r.between(...tall), r.between(8, 13)], turn: i, seen: 0, shade: r.between(0.8, 1.1) }); }
};
/** Grass by itself here and there, as far as one sees it. */
const tufts = (s: Site, reach: number, n: number, mat = TURF) => { for (let i = 0; i < n; i++) { const a = s.old.between(0, TAU), q = 12 + reach * Math.sqrt(s.old.rng()); s.old.apart(q * Math.cos(a), q * Math.sin(a)).put('wild-grass', mat, 0, 0, 0, { turn: i, shade: s.old.between(0.85, 1.15) }); } };
/** What is left of a Great Tree: a stump as broad as a house is long. */
function stump(s: Site, x: number, z: number, wide: number, high: number, shade = 0.8) { s.ogier.apart(x, z, x).put('wild-stump', 'trunk', 0, 0, 0, { size: [wide, high, wide * 0.94], seen: 0, shade }).put('wild-stump-top', WOOD, 0, 0, 0, { size: [wide, high, wide * 0.94], seen: 0, shade: shade * 0.9 }); }

/** In one thick clump of brush on a horse pasture, its back to a hill (TSR 18). Loial finds it, and by LoC 10 there is a guard on it. */
function tear(s: Site, is: string): Found {
  s.gate('waygate', 1);
  const found = is !== 'as-drawn', open = (x: number, z: number) => found && z > 1 && Math.abs(x) < 15;
  inBrush(s, (x, z) => !open(x, z), 7, 19, 30, [11, 14]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + 0.7, q = s.old.between(6.5, 17), x = q * Math.cos(a), z = q * Math.sin(a); if (!open(x, z)) s.old.apart(x, z).tree(0, 0, s.old.between(13, 16.5), { kind: 'scrub', wide: s.old.between(9, 13) }); }
  if (found) for (let i = 0; i < 9; i++) s.old.apart(-31 + s.old.between(-8, 8), 12 + s.old.between(-10, 10)).put('wild-bramble', BRUSH, 0, i % 3, 0, { size: [12, s.old.between(3.5, 5.5), 9], turn: i * 1.7, seen: 0, shade: 0.72 });
  if (is === 'guarded') {
    fire(s.war.apart(20, 40), { logs: 3 }); s.yards.apart(44, 24, -0.9).put('shelter', 'wood', 0, 0, 0, { seen: 0 }).put('sacks', 'wood', 0, 0.2, 0, { seen: 2 }); s.war.apart(-20, 36, 0.4).put('horse-line', 'wood', 0, 0, 0, { seen: 1.5 });
    s.lane([[0, 6], [6, 28], [18, 44]], 22); s.lane([[18, 44], [40, 110], [30, 230]], 8);
  }
  tufts(s, 130, 40);
  for (const [x, z, h] of [[-90, 60, 26], [110, 80, 31], [-60, 150, 24], [150, -20, 28]] as const) oak(s.old.apart(x, z), 0, 0, h, h * 1.1);
  return { stand: [0, 62], clear: [{ x: 0, z: 0, r: 650 }] };
}

/** Among stones at the foot of a brushy hill. Moiraine cuts a way out through it (EotW 45), and afterwards it is walled in. */
function falDara(s: Site, is: string): Found {
  const r = s.old, cut = is !== 'as-drawn', shut = is === 'walled';
  s.gate(cut ? 'waygate-cut' : 'waygate');
  if (cut) s.ogier.put('waygate-shimmer', `metal|${Biome.Ice}`, 0, -0.5, 0, { size: [8.8, 11.4, 0.3], seen: 0, shade: 0.42 });
  inBrush(s, (x, z) => (!cut || z < 1 || Math.abs(x) > 13) && (!shut || Math.abs(x) > 18 || Math.abs(z) > 15), 9, 34, 30, [4, 9]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = r.between(20, 88), x = q * Math.cos(a), z = q * Math.sin(a), k = r.between(3, 9); if (z > 4 && Math.abs(x) < 24) continue; r.apart(x, z, i).put('stone-block', i % 3 ? BARE : STONE, 0, -k * 0.3, 0, { size: [k * 1.4, k, k * 1.1], seen: 0, shade: r.between(0.6, 0.85) }); }
  if (cut && !shut) for (const [x, z, t] of [[4.5, 13, 0.25], [-5.5, 15, 2.7]] as const) s.ogier.apart(x, z, t).put('waygate-half', STONE, 0, 0, 0, { size: [4.4, 2.6, 11.8], seen: 0, shade: GRAY });
  if (shut) { // a room of new stone with no door, and those who watch it
    const w = s.war;
    w.put('block', 'stone', 0, 0, 0, { size: [25, 19, 17], seen: 0, shade: 0.82 }).put('box', 'stone', 0, 19, 0, { size: [27, 1.4, 19], seen: 0, shade: 0.9 });
    for (const [k, side] of Object.entries(w.walls(25, 17))) side.bays('ashlar', 'stone', k === 'front' || k === 'back' ? 25 : 17, 0, { size: [undefined, 19], seen: 0, shade: 0.86 });
    s.house('stone-house', 52, 34, -1.1, 30, 22);
    fire(w.apart(16, 50), { logs: 3 }); w.apart(38, 60, 0.3).put('firewood', 'wood', 0, 0, 0, { seen: 2 });
    s.lane([[0, 22], [18, 42], [20, 90], [-10, 170]], 9); s.lane([[-16, 20], [16, 20]], 16);
  }
  tufts(s, 110, 30, BRUSH);
  return { stand: [0, 58], clear: [{ x: 0, z: 0, r: 100 }, { ...at(s, 8, 70), r: 75 }] };
}
const at = (s: Site, x: number, z: number) => { const [u, v] = s.out([x, z]); return { x: u, z: v }; };

/** Alone on a slope high over the river, where the city melted (TSR 27). */
function manetheren(s: Site, is: string): Found {
  const r = s.old;
  s.gate(is === 'locked' ? 'waygate-locked' : is === 'dead' ? 'waygate-dead' : 'waygate');
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = 26 + 150 * Math.sqrt(r.rng()), x = q * Math.cos(a), z = q * Math.sin(a), k = r.between(0.4, 1.3); if (z > 0 && Math.abs(x) < 16) continue; r.apart(x, z, i).put(i % 2 ? 'wild-melt' : 'wild-melt-b', i % 3 ? BARE : GLAZED, 0, -1.4, 0, { size: [22 * k, r.between(3, 7) * k, 20 * k], seen: 0, shade: r.between(0.6, 1) }); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + 1, q = r.between(30, 190), x = q * Math.cos(a), z = q * Math.sin(a), k = r.between(0.7, 1.4); if (z > 0 && Math.abs(x) < 20) continue; const t = r.apart(x, z, r.between(-0.3, 0.3) - s.turn); t.put('wild-bent-trunk', WOOD, 0, -0.3, 0, { size: [9 * k, 9 * k, 4 * k], seen: 0, shade: 0.9 }).put('wild-bent-crown', `leaf|${Biome.Conifer}`, 0, -0.3, 0, { size: [10 * k, 4 * k, 6 * k], seen: 0, shade: 0.95 }); }
  tufts(s, 170, 44, BRUSH);
  for (let i = 0; i < 40; i++) { const x = r.between(-330, 330), z = r.between(190, 1050), k = r.between(0.5, 1.4); r.apart(x, z, i).put(i % 2 ? 'wild-melt' : 'wild-melt-b', i % 3 ? BARE : GLAZED, 0, -1.6, 0, { size: [22 * k, 6 * k, 20 * k], seen: 0, shade: r.between(0.6, 1) }); }
  // Few trees below it, so that one looks out over the valley.
  return { stand: [0, 48], clear: [{ x: 0, z: 0, r: 260 }, ...[320, 640, 960].map((z) => ({ ...at(s, 0, z), r: 300 }))] };
}

/** In the king's deer park, behind its pale. The gate is in a thicket, and a Great Tree's stump serves as his stand for shooting. */
export const PARK = 1750;
/** Feet to the pale in one direction: no park was ever quite round. */
export const paleAt = (a: number) => PARK * (0.9 + 0.06 * Math.sin(2 * a + 1) + 0.04 * Math.sin(3 * a + 2.2));
function illian(s: Site): Found {
  const r = s.old, y = s.yards, way: P2 = [420, 330];
  s.gate();
  inBrush(s, (x, z) => z < 4 || Math.abs(x) > 9, 11, 46, 34, [4, 10]);
  stump(s, ...way, 130, 9.5);
  const up = y.apart(way[0], way[1]); // a rail to shoot over, and steps up
  for (const [x, z, t] of [[-16, 22, 0], [-5, 22, 0], [6, 22, 0], [11.5, 16, Math.PI / 2], [-21.5, 16, Math.PI / 2]] as const) up.put('fence', 'wood', x, 9.3, z, { size: [11, 3.8, undefined], turn: t, seen: 1 });
  up.put('ladder', 'wood', -2, 0, 67, { seen: 1 }); up.put('bench', 'wood', -4, 9.4, 12, { seen: 1 });
  // Oak boards, each bay on its own ground. Two gates, where the ride goes through.
  const gates = [0.55, 0.55 + Math.PI];
  for (let a = 0; a < TAU;) { const q = paleAt(a), step = 11.6 / q, m = a + step / 2; if (gates.every((g) => Math.abs(m - g) * q > 9)) y.apart(q * Math.cos(m), q * Math.sin(m), m - Math.PI / 2).put('boards', 'wood', 0, -0.4, 0, { size: [12, 7.4, 0.8], seen: 12, shade: 0.72 }); a += step; }
  for (const g of gates) for (const k of [-1, 1]) y.apart(paleAt(g) * Math.cos(g) - k * 9 * Math.sin(g), paleAt(g) * Math.sin(g) + k * 9 * Math.cos(g)).put('box', 'wood', 0, -1, 0, { size: [1.6, 12, 1.6], seen: 3, shade: 0.6 });
  const end = (g: number, k = 1): P2 => [paleAt(g) * k * Math.cos(g), paleAt(g) * k * Math.sin(g)], ride: P2[] = [end(gates[0], 1.1), end(gates[0], 0.7), [560, 180], [200, 150], [-240, 130], end(gates[1], 0.6), end(gates[1], 1.1)];
  s.lane(ride, 22, Way.Grass); s.lane([[200, 150], [60, 70], [0, 30]], 7); s.lane([[560, 180], [500, 260], way], 7);
  // Old oaks by themselves and in clumps, with grass between them, as deer keep it.
  const near = (x: number, z: number) => ride.some((p, i) => i > 0 && toLine(x, z, ride[i - 1], p) < 46);
  for (let i = 0; i < 300; i++) {
    const a = r.between(0, TAU), q = Math.sqrt(r.rng()) * paleAt(a) * 0.96, x = q * Math.cos(a), z = q * Math.sin(a);
    if (q < 60 || Math.hypot(x - way[0], z - way[1]) < 150 || near(x, z) || [...MEADOWS.hinds, MEADOWS.stags].some(([u, v, wide]) => Math.hypot(x - u, z - v) < wide + 45)) continue;
    for (let n = i % 5 ? 1 : 5; n > 0; n--) { const h = r.between(34, 62); oak(r.apart(x + (n - 1) * r.between(-40, 40), z + (n - 1) * r.between(-40, 40)), 0, 0, h, h * r.between(0.95, 1.25)); }
  }
  tufts(s, 300, 50);
  return { stand: [0, 52], clear: [{ x: 0, z: 0, r: PARK * 1.02 }] };
}
const toLine = (x: number, z: number, [a, b]: P2, [c, d]: P2) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, z - b - t * v); };

/** Shepherds have used its smooth back as one wall of a fold. */
function ebouDar(s: Site): Found {
  const r = s.old, { w, d } = FOLD, bay = (x: number, z: number, t: number, long: number) => { for (let n = Math.round(long / 8), i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * long; r.apart(x + u * Math.cos(t), z + u * Math.sin(t), t).put('stone-wall', STONE, 0, -0.5, 0, { size: [long / n + 0.2, 5, 2.2], seen: 0, shade: r.between(0.62, 0.78) }); } };
  s.gate();
  for (const k of [-1, 1]) { bay(k * (6.4 + (w / 2 - 6.4) / 2), 0, 0, w / 2 - 6.4); bay((k * w) / 2, -d / 2, Math.PI / 2, d); }
  bay(-w / 4 - 4, -d, 0, w / 2 - 8); bay(w / 4 + 4, -d, 0, w / 2 - 8);
  const y = s.yards; y.apart(0, -d, 0.5).put('wattle', 'wood', 0, 0, 0, { size: [10, 4.4, undefined], seen: 2 });
  y.apart(-30, -12, 0).put('shelter', 'wood', 0, 0, 0, { seen: 0 }); y.apart(24, -20, 0.2).put('trough', 'wood', 0, 0, 0, { seen: 1.5 }); y.apart(32, -9, 0.1).put('hay', BRUSH, 0, 0, 0, { size: [9, 4.5, 6], seen: 0 });
  for (let z = -9; z > -d + 4; z -= 14) s.lane([[-w / 2 + 10, z], [w / 2 - 10, z]], 17); s.lane([[0, -d + 4], [-10, -d - 50], [30, -d - 190]], 9);
  for (let i = 0; i < 7; i++) bramble(r.apart(r.pick([-1, 1]) * r.between(14, 44), r.between(6, 18)), 0, 0);
  blocks(r, 190, 160, 18, { big: 4, free: (x, z) => z > 24 || z < -d - 14 });
  for (const [x, z, h] of [[-70, 20, 24], [-84, -66, 29], [72, -96, 22], [66, 44, 26], [-20, 96, 21]] as const) r.apart(x, z).tree(0, 0, h, { kind: 'olive' });
  tufts(s, 130, 30);
  return { stand: [6, 50], clear: [{ x: 0, z: 0, r: 170 }] };
}

/** Steppe, with shallow rings in the turf where the largest trees rotted away. Nobody has built here. */
function maradon(s: Site): Found {
  const r = s.old; s.gate();
  for (const [x, z, w] of [[150, 90, 170], [-190, 130, 140], [-120, -210, 190], [210, -160, 130], [20, 330, 150]] as const) r.apart(x, z, x).put('wild-rim', TURF, 0, -0.3, 0, { size: [w, 4.2, w * 0.94], seen: 0, shade: 1.1 });
  blocks(r, 320, 320, 20, { big: 5, moss: 0.2, free: (x, z) => Math.hypot(x, z) > 24 && !(z > 0 && Math.abs(x) < 20) });
  inBrush(s, (x, z) => z < 3 || Math.abs(x) > 10, 9, 20, 9, [2.5, 4.5]); tufts(s, 330, 90, BRUSH);
  return { stand: [0, 56], clear: [{ x: 0, z: 0, r: 420 }] };
}

/** A wood that is cut in turn, one patch each year, for the charcoal that Katar's furnaces burn. */
function katar(s: Site): Found {
  const r = s.old, y = s.yards; s.gate();
  const clamp = (x: number, z: number, k: number) => { r.apart(x, z).put('wild-hill', CHAR, 0, 0, 0, { size: [27 * k, 9.5 * k, 27 * k], seen: 0, shade: 0.9 }); s.lane([[x - 5, z], [x + 5, z]], 40 * k); };
  clamp(74, 62, 1); clamp(116, 26, 0.85); s.lane([[44, 104], [52, 108]], 34); // and the black floor of one that has been raked out
  for (const [x, z, t] of [[34, 62, 0.2], [44, 78, 0.5], [90, 100, 1.2], [140, 64, -0.3], [150, 50, -0.1]] as const) y.apart(x, z, t).put('firewood', 'wood', 0, 0, 0, { size: [10, 5, 3.6], seen: 0, shade: 0.9 });
  const hut = r.apart(58, 130, 2.6); hut.put('cone', TURF, 0, 0, 0, { size: [17, 14, 17], seen: 0, shade: 0.8 }); hut.put('box', CHAR, 0, 0, 6.6, { size: [3.4, 5.8, 1.6], seen: 0, shade: 0.35 });
  fire(s.war.apart(82, 136), { logs: 2 }); y.apart(36, 118, 0.9).put('cart', 'wood', 0, 0, 0, { seen: 0 });
  s.lane([[0, 12], [20, 50], [60, 96], [110, 130], [220, 200]], 8);
  // Poles out of old stools, as high as the years since each patch was cut, with a tall oak left here and there.
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const years = (i * 3 + j * 5 + 70) % 8, cx = i * 92, cz = j * 92;
    for (let n = 0; n < 16; n++) { const x = cx + ((n % 4) - 1.5) * 23 + r.between(-7, 7), z = cz + (Math.floor(n / 4) - 1.5) * 23 + r.between(-7, 7); if (Math.hypot(x, z) < 34 || (z > 0 && z < 60 && Math.abs(x) < 16) || Math.hypot(x - 84, z - 80) < 84) continue; if (years < 1) { r.apart(x, z).put('wild-bent-trunk', WOOD, 0, -0.5, 0, { size: [4, 2.6, 3], turn: n, seen: 2 }); continue; } r.apart(x, z).tree(0, 0, 9 + years * 2.8, { kind: n % 3 ? 'ash' : 'oak', wide: 11 + years * 1.7 }); }
    if ((i + j * 2) % 3 === 0 && Math.hypot(cx - 84, cz - 80) > 90 && Math.hypot(cx, cz) > 40) oak(r.apart(cx + 14, cz + 14), 0, 0, 52, 44);
  }
  return { stand: [0, 50], clear: [{ x: 0, z: 0, r: 330 }] };
}

/** Old Braem fell in the Trolloc Wars. Two thousand years have left humps in the ground, and a little wall. */
function braem(s: Site): Found {
  const r = s.old; s.gate();
  for (const [x, z, w, h, d] of [[-110, 40, 130, 11, 70], [95, 70, 90, 8, 120], [60, -110, 150, 13, 80], [-80, -120, 100, 9, 100], [-30, 170, 160, 10, 60], [190, -40, 80, 7, 130]] as const) { const at = r.apart(x, z); at.put('wild-hill', TURF, 0, 0, 0, { size: [w, h, d], seen: 0, shade: 1.05 }); for (let i = 0; i < 5; i++) at.tree(r.between(-0.3, 0.3) * w, r.between(-0.3, 0.3) * d, r.between(38, 66), { y: h * 0.45 }); }
  for (const [x, z, t] of [[-46, 78, 0.3], [44, 20, -0.4], [-58, -44, 1.2]] as const) shell(r.apart(x, z, t), 30, 22, 7);
  wallLine(r.apart(150, 150, 0.3), [[-70, 0], [70, 8]], (x) => 6 + 4 * Math.sin(x * 0.09), { thick: 3, vines: 0.6, roots: 0.25 });
  for (let i = 0; i < 70; i++) { const a = i * 2.4, q = r.between(120, 285); r.apart(q * Math.cos(a), q * Math.sin(a)).tree(0, 0, r.between(26, 60)); }
  blocks(r, 360, 360, 60, { big: 4, moss: 0.6, free: (x, z) => Math.hypot(x, z) > 20 && !(z > 0 && z < 60 && Math.abs(x) < 16) });
  inBrush(s, (x, z) => z < 3 || Math.abs(x) > 10, 10, 30, 16, [3, 6]); grass(r.apart(0, 0), 200, 200, 40, (x, z) => Math.hypot(x, z) > 12);
  return { stand: [0, 48], clear: [{ x: 0, z: 0, r: 150 }, { ...at(s, 150, 150), r: 70 }, { ...at(s, -110, 40), r: 60 }, { ...at(s, 60, -110), r: 70 }] };
}

/** On the land where the grove had run wild: Barthanes' manor, with the gate in a walled square of its garden (TGH 32 and 33). */
function cairhien(s: Site): Found {
  s.lane([[60, 540], [60, 900], [-40, 1300]], 30, Way.Paved); s.lane([[60, 200], [60, 900]], 44, Way.Paved);
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) s.old.apart(60 + k * 34, 560 + i * 42).tree(0, 0, 30, { wide: 17 });
  // What is left of the wood, close round the walls.
  for (let i = 0; i < 260; i++) { const a = i * 2.39996, q = 500 + 430 * Math.sqrt(s.old.rng()), x = 60 + q * Math.cos(a), z = 190 + q * Math.sin(a); if (Math.hypot(x, z) < 980 && !(z > 500 && Math.abs(x - 60) < 90) && !(z > 860)) s.old.apart(x, z).tree(0, 0, s.old.between(30, 62)); }
  return { stand: [60, 620], clear: [{ ...at(s, 60, 190), r: 460 }, { ...at(s, 60, 760), r: 210 }] };
}

const SITES: Record<string, { turn: number; lay: (s: Site, is: string) => Found }> = {
  'tear-waygate': { turn: 0.8, lay: tear }, 'fal-dara-waygate': { turn: -0.6, lay: falDara }, 'manetheren-waygate': { turn: -2.36, lay: manetheren },
  'illian-waygate': { turn: MEADOWS.turn, lay: illian }, 'ebou-dar-waygate': { turn: FOLD.turn, lay: ebouDar }, 'maradon-waygate': { turn: -0.9, lay: maradon },
  'katar-waygate': { turn: 1.1, lay: katar }, 'new-braem-waygate': { turn: 0.5, lay: braem }, 'cairhien-waygate': { turn: 0, lay: cairhien },
};
export const isWaygate = (place: string) => place in SITES;
export function* waygate(b: Builder, place: string): Generator<void, Found> {
  const { turn, lay: draw } = SITES[place], s = new Site(b, turn, hashText(place) % 9973), found = draw(s, stateOf(place, b.set.now));
  yield;
  s.raise();
  return { ...found, stand: s.out(found.stand) };
}
