// The Aesdaishar Palace, on the flat top of the highest mountain in Chachin. Its gates look east over the city, so +z is
// east and +x is north: see the last of its `says`. The ground it stands on is in aesdaishar-hill.ts.
import { Biome, type HistorySource } from '../../contracts';
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { HALL as ROOM, BAY, FL, ROOF } from './aesdaishar-parts';
import { OUTLINE, TOP, inside, stretch, strips } from './aesdaishar-hill';
import { book } from './build';
import { BLUE, CREAM, GOLD, GRAY, GREEN, GROUND, RED, STONE, WHITE as WASH, YELLOW, tone } from './stuffs';
import { carve, fly } from '../heraldry/banner';

const MARBLE: Mat = 'whitestone', GILT: Mat = 'metal', BRONZE: Mat = `metal|${Biome.Hills}`, LEAF: Mat = 'leaf', GRASS: Mat = `leaf|${Biome.Grassland}`;
const SNOW: Mat = `sail|${Biome.Snow}`, SCARLET: Mat = `sail|${Biome.Rock}`, SUN: Mat = `sail|${Biome.Beach}`, VIOLET: Mat = `sail|${Biome.Blight}`, SKY: Mat = `sail|${Biome.Shallows}`, FIELD: Mat = `sail|${Biome.Forest}`;
const FLAGS = GRAY * 1.25, DEEP = 54, RISE = 19;
type Side = 'front' | 'back' | 'left' | 'right';
const SIDES = ['front', 'back', 'left', 'right'] as const;
/** How a wall looks: with windows, tiled but blind, with a columned walk along its foot, or not to be seen at all. */
type Face = 'open' | 'blind' | 'walked' | 'none';
type Figure = 'front-stars' | 'front-waves' | 'front-stairs';
interface Look { ground: Mat; figure: Mat; with: Figure; roof: Mat }
const LOOKS: readonly Look[] = [
  { ground: RED, figure: GREEN, with: 'front-stars', roof: GREEN }, { ground: GREEN, figure: RED, with: 'front-waves', roof: RED },
  { ground: RED, figure: GREEN, with: 'front-stairs', roof: GREEN }, { ground: GREEN, figure: RED, with: 'front-stars', roof: RED }, { ground: RED, figure: GREEN, with: 'front-waves', roof: RED },
];

const slab = (b: Raise, mat: Mat, x: number, z: number, w: number, d: number, shade = 1, y = 0.25) => b.put('strip', mat, x, 0, z, { size: [w, y, d], seen: 0, shade });
/** One wall, floor by floor: its pattern, and then its windows. `from` is the lowest floor that can be seen. */
function face(wall: Raise, long: number, floors: number, look: Look, how: Face, from = 0, skip: (x: number) => boolean = () => false) {
  if (how === 'none') return;
  const n = Math.max(1, Math.round(long / BAY)), one = long / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * one - long / 2, size = (h: number) => [one, h, undefined] as const;
    for (let f = from; f < floors;) {
      const two = f > 0 && f + 1 < floors, y = f * FL;
      if (!f && (skip(x) || how === 'walked')) { f++; continue; }
      if (f || how === 'blind') wall.put(look.with, look.figure, x, y, 0, { size: size(two ? 2 * FL : FL), seen: 34, shade: tone(look.figure) });
      else wall.put('front-stars', look.figure, x, y, 0, { size: size(FL), seen: 34, shade: tone(look.figure) });
      if (how !== 'blind') wall.put(f ? (two ? 'lights-two' : 'lights-one') : 'lights-low', MARBLE, x, y, 0, { size: size(two ? 2 * FL : FL), seen: 16 });
      else wall.put('box', MARBLE, x, (f + (two ? 2 : 1)) * FL - 1, 0.5, { size: [one, 1, 1.4], seen: 4 });
      f += two ? 2 : 1;
    }
  }
}
interface Wing { long: number; floors: number; look: Look; faces?: Partial<Record<Side, Face>>; deep?: number; /** Balconies over what each side looks on. */ airy?: readonly Side[]; /** A way right through, in the middle. */ way?: boolean }
const WAY = 15, WAYUP = 15.5;
/** A wing of the palace, long along x. */
function wing(b: Raise, { long, floors, look, faces = {}, deep = DEEP, airy = [], way = false }: Wing) {
  const h = floors * FL, s = b.walls(long, deep), shade = tone(look.ground);
  if (way) { const one = (long - WAY) / 2; for (const e of [-1, 1]) b.put('block', look.ground, e * (WAY + one) / 2, 0, 0, { size: [one, h, deep], seen: 0, shade }); b.put('box', look.ground, 0, WAYUP, 0, { size: [WAY + 0.2, h - WAYUP, deep], seen: 0, shade }); slab(b, STONE, 0, 0, WAY + 2, deep + 4, FLAGS, 0.3); }
  else b.put('block', look.ground, 0, 0, 0, { size: [long, h, deep], seen: 0, shade });
  for (const k of SIDES) {
    const how = faces[k] ?? (k === 'front' || k === 'back' ? 'open' : 'none'), wide = k === 'front' || k === 'back' ? long : deep;
    face(s[k], wide, floors, look, how, 0, way && (k === 'front' || k === 'back') ? (x) => Math.abs(x) < BAY / 2 : undefined);
    if (airy.includes(k)) { const n = Math.round(wide / 24); for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) if ((i + 2 * f) % 4 === 1) s[k].put('lace-balcony', MARBLE, ((i + 0.5) / n - 0.5) * wide, f * FL - 1.6, 0.3, { seen: 7 }); }
    if (way && (k === 'front' || k === 'back')) s[k].put('coach-arch', MARBLE, 0, 0, 0, { size: [19.4, 18.6, undefined], seen: 0 }).put('box', MARBLE, 0, FL - 1, 0.5, { size: [BAY, 1, 1.4], seen: 4 });
  }
  roof(b, long, h, look, deep);
  return s;
}
function roof(b: Raise, long: number, up: number, look: Look, deep = DEEP) {
  const rise = RISE * (deep / DEEP), on = look.roof === RED ? GREEN : RED, n = Math.max(2, Math.round(long / ROOF[0]));
  b.roof('tiles-palace', look.roof, { w: long, deep, rise, up, shade: tone(look.roof) }).gables(look.ground, { w: long, deep, rise, up, shade: tone(look.ground) });
  for (let i = 0; i < n; i++) b.put('roof-lozenge', on, ((i + 0.5) / n - 0.5) * long, up - 0.06 * rise, 0, { size: [long / n, rise * 1.06, deep * 1.2], seen: 34, shade: tone(on) });
}
/** A dome in both colours on its foot. `wide` is the dome's own width. */
function domed(b: Raise, x: number, y: number, z: number, wide: number, { ground = RED as Mat, figure = 'facets' as 'facets' | 'twist' | 'zigzag' } = {}) {
  const on = ground === RED ? GREEN : RED, k = wide / 60, up = y + 21.6 * k, size = [wide, 60 * k, wide] as const, foot = [39 * k, 22 * k, 39 * k] as const;
  b.put('dome-foot', on, x, y, z, { size: foot, seen: 0, shade: tone(on) }).put('dome-foot-lights', MARBLE, x, y, z, { size: foot, seen: 5 });
  b.put('dome-tiled', ground, x, up, z, { size, seen: 0, shade: tone(ground) }).put(`figure-${figure}`, on, x, up, z, { size, seen: wide * 0.7, shade: tone(on) });
  return up + 59 * k;
}
const tip = (b: Raise, x: number, y: number, z: number, k: number) => b.put('finial', GILT, x, y - 0.7 * Math.max(0.46, k), z, { size: [5 * Math.max(0.46, k), 15 * Math.max(0.46, k), 5 * Math.max(0.46, k)], seen: 2 });
/** The Red Horse on green, flying over whatever is at y. */
function banner(b: Raise, x: number, y: number, z: number, k = 1) {
  fly(b, 'kandor', x, y, z, 13 * k, { turn: 0.45, staff: 32 * k, of: GILT });
}
/** A round tower for a stair, under a small dome. */
function tower(b: Raise, x: number, z: number, high: number, { k = 1, ground = GREEN as Mat, flag = false, open = false, lights = true } = {}) {
  const on = ground === RED ? GREEN : RED, w = 24 * k; b.put('stair-tower', ground, x, 0, z, { size: [w, high, w], seen: 0, shade: tone(ground) }).put('stair-tower-figure', on, x, 0, z, { size: [w + 0.6, high, w + 0.6], seen: 30, shade: tone(on) }); if (lights) b.put('stair-tower-lights', MARBLE, x, 0, z, { size: [w * 1.083, high, w * 1.083], seen: 6 });
  let up = high; if (open) { b.put('belvedere', MARBLE, x, high, z, { size: [Math.min(33, w * 0.98), undefined, Math.min(33, w * 0.98)], seen: 0 }); up += 15; }
  const top = domed(b, x, up - 1.5, z, w * 1.04, { ground: on, figure: Math.round(x + z) % 2 ? 'twist' : 'facets' }); if (flag) banner(b, x, top - 1, z); else tip(b, x, top - 0.4, z, 0.5 * k);
}

// ---------- What grows, and what runs ----------
const tree = (b: Raise, x: number, z: number, high: number, bloom?: Mat) => {
  b.tree(x, z, high, { shade: b.between(0.9, 1.05), bloom });
};
const PETALS = [SNOW, SUN, SCARLET, VIOLET, SKY] as const;
const bed = (b: Raise, x: number, z: number, w: number, d: number, petals: Mat) => b.put('bed-leaves', LEAF, x, 0, z, { size: [w, undefined, d], seen: 6, shade: 0.95 }).put('bed-flowers', petals, x, 0, z, { size: [w, undefined, d], seen: 5 });
const bush = (b: Raise, x: number, z: number, w: number, petals: Mat) => b.put('bush', LEAF, x, 0, z, { size: [w, w * 0.72, w], seen: 4, shade: 0.9, turn: x }).put('bush-bloom', petals, x, 0, z, { size: [w * 1.08, w * 0.8, w * 1.08], seen: 3, turn: x });
const path = (b: Raise, x: number, z: number, w: number, d: number) => slab(b, STONE, x, z, w, d, 0.42, 0.32);
const seat = (b: Raise, x: number, z: number, turn = 0) => b.put('stone-bench', MARBLE, x, 0, z, { turn, seen: 2 });
function fountain(b: Raise, x: number, z: number, wide: number) {
  const k = wide / 30, s = [14 * k, 12 * Math.sqrt(k), 14 * k] as const; b.put('basin', MARBLE, x, 0, z, { size: [wide, undefined, wide], seen: 0 }).put('water', WATER, x, 1.9, z, { size: [25.8 * k, undefined, 25.8 * k], seen: 0 }).put('fountain-bowls', MARBLE, x, 0.6, z, { size: s, seen: 0 }).put('fountain-falls', WATER, x, 0.6, z, { size: s, seen: 3, shade: 1.2 });
}
function pond(b: Raise, x: number, z: number, w: number) {
  const d = w * 0.73, at = b.from(x, 0, z); at.put('pond-rim', STONE, 0, 0, 0, { size: [w, undefined, d], seen: 0, shade: FLAGS }).put('pond-water', WATER, 0, 0, 0, { size: [w, undefined, d], seen: 0 });
  for (const [u, v, s] of [[-0.18, 0.1, 14], [0.16, -0.08, 12]] as const) at.put('lilies', LEAF, u * w, 0.4, v * d, { size: [s, undefined, s], seen: 3 }).put('lily-flowers', SNOW, u * w, 0.4, v * d, { size: [s, undefined, s], seen: 2 });
}
const lady = (b: Raise, x: number, z: number, turn: number, k = 1) => b.put('box', MARBLE, x, 0, z, { size: [3.6 * k, 2.6, 3.6 * k], turn, seen: 2, shade: 1.02 }).put('statue', MARBLE, x, 2.6, z, { size: [3 * k, 7 * k, 3 * k], turn, seen: 2 });

// ---------- Courts ----------
type Court = 'garden' | 'fountain' | 'flags' | 'pond' | 'practice' | 'stable' | 'kitchen' | 'orchard' | 'yard' | 'hall';
/** What fills a court w by d, its middle at 0, 0. Its walls are the wings round it. */
const COURTS: Record<Exclude<Court, 'yard' | 'hall'>, (b: Raise, w: number, d: number) => void> = {
  garden(b, w, d) { // slate walks that cross, and the first flowers of the year under the trees
    slab(b, GRASS, 0, 0, w, d, 1, 0.2); path(b, 0, 0, w, 8); path(b, 0, 0, 8, d); for (const e of [-1, 1]) { path(b, e * (w / 2 - 12), 0, 6, d - 18); path(b, 0, e * (d / 2 - 12), w - 18, 6); }
    fountain(b, 0, 0, 22);
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const x = u * w * 0.24, z = v * d * 0.23; tree(b, x, z, b.between(24, 34), b.rng() < 0.5 ? SNOW : undefined); tree(b, x + u * w * 0.1, z - v * d * 0.1, b.between(16, 22), b.rng() < 0.6 ? SCARLET : undefined); bed(b, x, z + v * 2, 30, 24, b.pick(PETALS)); bed(b, x - u * w * 0.12, z, 16, 30, b.pick(PETALS)); bush(b, u * 18, v * 15, 6, b.pick(PETALS)); seat(b, u * w * 0.3, v * 9); }
  },
  orchard(b, w, d) {
    slab(b, GRASS, 0, 0, w, d, 1, 0.2); path(b, 0, 0, 7, d); path(b, 0, d * 0.2, w, 7);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x = (i - 2.5) * (w / 6.4), z = (j - 2) * (d / 5.3); if (Math.abs(z - d * 0.2) > 8 && b.rng() < 0.9) tree(b, x + b.between(-4, 4), z + b.between(-3, 3), b.between(15, 21), [SNOW, SCARLET, undefined][(i + j) % 3]); }
    for (const u of [-1, 1]) { for (const v of [-0.16, -0.04]) bed(b, u * 14, v * d, 11, 24, PETALS[u + 1]); seat(b, u * 11, d * 0.32, Math.PI / 2); }
  },
  pond(b, w, d) {
    slab(b, GRASS, 0, 0, w, d, 1, 0.2); pond(b, 0, 0, 88); for (const e of [-1, 1]) { path(b, e * w * 0.36, 0, 7, d); path(b, 0, e * d * 0.34, w * 0.72, 7); seat(b, 0, e * d * 0.29); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.4, x = Math.cos(a) * w * 0.44, z = Math.sin(a) * d * 0.43; if (i % 2) tree(b, x, z, b.between(22, 32), i % 4 === 1 ? SNOW : undefined); else bush(b, x, z, 8, PETALS[i % 5]); bed(b, Math.cos(a + 0.4) * w * 0.27, Math.sin(a + 0.4) * d * 0.25, 13, 11, PETALS[(i + 2) % 5]); }
  },
  fountain(b, w, d) { // flagged, with a columned walk on every side
    slab(b, STONE, 0, 0, w, d, FLAGS); slab(b, GREEN, 0, 0, 74, 74, 1.3, 0.3); slab(b, RED, 0, 0, 68, 68, 1.2, 0.32); slab(b, MARBLE, 0, 0, 58, 58, 0.95, 0.34); for (const e of [-1, 1]) { slab(b, RED, e * (w / 4 + 12), 0, w / 2 - 44, 4, 1.2, 0.3); slab(b, RED, 0, e * (d / 4 + 12), 4, d / 2 - 44, 1.2, 0.3); } fountain(b, 0, 0, 40);
    for (const [x, z, t, long] of [[0, d / 2, Math.PI, w], [0, -d / 2, 0, w], [-w / 2, 0, -Math.PI / 2, d - 20], [w / 2, 0, Math.PI / 2, d - 20]] as const) b.from(x, 0, z, t).bays('palace-walk', MARBLE, long, 0, { seen: 0 });
    for (const u of [-1, 1]) for (const v of [-1, 1]) { lady(b, u * 46, v * 40, Math.atan2(-u, v) + Math.PI / 2); b.put('jar', BLUE, u * w * 0.34, 0.2, v * d * 0.3, { seen: 2, shade: 1.4, size: [3.4, 4.6, 3.4] }); bush(b.from(0, 4, 0), u * w * 0.34, v * d * 0.3, 5, PETALS[(u + v + 2) % 5]); }
  },
  flags(b, w, d) { slab(b, STONE, 0, 0, w, d, FLAGS); for (const e of [-1, 1]) { slab(b, RED, e * w * 0.3, 0, 5, d * 0.8, 1.2, 0.32); slab(b, RED, 0, e * d * 0.34, w * 0.6, 5, 1.2, 0.32); tree(b, e * w * 0.4, d * 0.38, 24, SNOW); tree(b, e * w * 0.4, -d * 0.38, 22); seat(b, e * w * 0.4, 0, Math.PI / 2); } },
  practice(b, w, d) { // nothing to trip over but what the men fight with
    slab(b, STONE, 0, 0, w, d, FLAGS * 0.95); slab(b, GROUND, 0, d * 0.06, w * 0.6, d * 0.56, 0.95, 0.33);
    for (let i = 0; i < 6; i++) b.put('pell', 'wood', (i - 2.5) * 17, 0, d * 0.27, { turn: Math.PI, seen: 2 }); for (const e of [-1, 1]) { b.put('rack', 'wood', e * 30, 0, -d * 0.36, { seen: 2 }); b.put('bench', 'wood', e * 52, 0, -d * 0.36, { seen: 2 }); b.put('barrel', 'wood', e * w * 0.42, 0, d * 0.3, { seen: 2 }); }
  },
  stable(b, w, d) {
    slab(b, STONE, 0, 0, w, d, FLAGS * 0.92); const H = 22;
    for (const e of [-1, 1]) { const at = b.from(0, 0, e * (d / 2 - 20), e > 0 ? Math.PI : 0), long = w - 30, s = at.walls(long, 36), n = Math.round(long / 19); at.put('block', STONE, 0, 0, 0, { size: [long, H, 36], seen: 0, shade: GRAY }); at.roof('tiles-palace', RED, { w: long, deep: 36, rise: 13, up: H, shade: tone(RED) }).gables(STONE, { w: long, deep: 36, rise: 13, up: H, shade: GRAY });
      for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * long; s.front.put('coach-doors', 'wood', x, 0, 0.12, { size: [9.4, 12, undefined], seen: 0, shade: 0.95 }).put('coach-arch', MARBLE, x, 0, 0, { size: [13.4, 13.6, undefined], seen: 3 }); if (i % 2) s.front.put('hitchrail', 'wood', x + 9.5, 0, 5, { seen: 2 }); } }
    for (const [x, z] of [[-40, 6], [44, -8]]) b.put('trough', 'stone', x, 0, z, { seen: 2 }); coach(b, 12, -14, 0.3, 0); coach(b, 30, 22, 2.8, 1); horses(b, -50, -10, 5);
  },
  kitchen(b, w, d) { // herbs and early greens in rows, and a well
    slab(b, GROUND, 0, 0, w, d, 0.9); path(b, 0, 0, 8, d); path(b, 0, 0, w, 8); b.put('well', 'stone', 20, 0, 18, { seen: 3 });
    for (const u of [-1, 1]) for (let j = 0; j < 8; j++) { const z = (j - 3.5) * (d / 8.6); if (Math.abs(z) > 9 && (u < 0 || Math.abs(z - 18) > 12)) b.put('bed-leaves', j % 2 ? LEAF : GRASS, u * w * 0.26, 0, z, { size: [Math.min(30, w * 0.34), undefined, 10], seen: 5, shade: j % 3 ? 1 : 0.85 }); } for (const u of [-1, 1]) for (const v of [-1, 1]) tree(b, u * w * 0.43, v * d * 0.4, 18, SNOW);
  },
};
const LACQUER: readonly (readonly [Mat, number])[] = [[YELLOW, 1.1], [BLUE, 1.45], [GREEN, 1.5], [WASH, 1]];
const COATS: readonly (readonly [Mat, number])[] = [[`stone|${Biome.Ice}`, 0.62], ['wood', 0.9], ['trunk', 0.9]];
const horses = (b: Raise, x: number, z: number, n: number, coat = 1) => { for (let i = 0; i < n; i++) b.put('beast-horse', COATS[(coat + i) % 3][0], x + i * 7, 0, z + (i % 2) * 2, { turn: Math.PI / 2 + b.between(-0.2, 0.2), shade: COATS[(coat + i) % 3][1], seen: 3 }); };
/** A coach, its pole towards -x before it is turned. With `team`, four matched grays. */
function coach(b: Raise, x: number, z: number, turn: number, paint: number, team = false) {
  const at = b.from(x, 0, z, turn), [mat, shade] = LACQUER[paint % 4]; at.put('coach', mat, 0, 0, 0, { shade, seen: 3 }).put('coach-gear', 'wood', 0, 0, 0, { shade: 0.9, seen: 3 });
  if (team) for (const px of [-11.5, -21]) for (const pz of [-1.9, 1.9]) at.put('beast-horse', COATS[0][0], px, 0, pz, { turn: Math.PI, shade: COATS[0][1], seen: 3 });
}

// ---------- The plan ----------
/** Where the long wings run, north to south and east to west, and what lies between them. */
const XS = [-1010, -740, -470, -200, 200, 470, 740, 1010] as const, ZS = [-850, -540, -210, 120, 430, 760, 1072] as const;
const NODE = 78, MARGIN = 104;
/** Court between XS[i], XS[i + 1] and ZS[j], ZS[j + 1]. Rows run from the west, columns from the south. */
const PLAN: readonly (readonly Court[])[] = [
  ['garden', 'pond', 'garden', 'garden', 'flags', 'orchard', 'garden'],
  ['orchard', 'garden', 'fountain', 'pond', 'garden', 'garden', 'flags'],
  ['garden', 'fountain', 'flags', 'garden', 'fountain', 'pond', 'garden'],
  ['kitchen', 'garden', 'garden', 'hall', 'garden', 'flags', 'fountain'],
  ['stable', 'flags', 'fountain', 'fountain', 'flags', 'practice', 'garden'],
  ['garden', 'stable', 'kitchen', 'yard', 'practice', 'garden', 'garden'],
];
const stands = (i: number, j: number) => XS[i] !== undefined && ZS[j] !== undefined && (inside(XS[i], ZS[j]) > MARGIN || (j === 6 && (i === 3 || i === 4)));
const looks = (i: number, j: number) => LOOKS[(i * 7 + j * 3 + (i * j) % 4) % LOOKS.length];
const courtAt = (i: number, j: number): Court | null => (stands(i, j) && stands(i + 1, j) && stands(i, j + 1) && stands(i + 1, j + 1) ? PLAN[j][i] : null);
/** Barracks: walls of plain gray stone round the yards where the soldiers train. */
const PLAINLY: Look = { ground: STONE, figure: STONE, with: 'front-stars', roof: RED };

function barrack(b: Raise, long: number, floors: number, deep = DEEP) {
  const h = floors * 13, s = b.walls(long, deep); b.put('block', STONE, 0, 0, 0, { size: [long, h, deep], seen: 0, shade: GRAY });
  for (const k of ['front', 'back'] as const) { for (const up of [0, h / 2]) s[k].bays('ashlar-broad', STONE, long, up, { size: [undefined, h / 2, undefined], seen: 0, shade: GRAY }); const n = Math.round(long / 13); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * long; if (!f && i % 5 === 2) s[k].put('door-strapped', 'wood', x, 0, 0.35, { size: [5.6, 8.6, undefined], seen: 3 }); else s[k].put('window', GREEN, x, f * 13 + 3.8, 0.35, { size: [5.6, undefined, undefined], seen: 4, shade: 1.4 }); } }
  roof(b, long, h, PLAINLY, deep); for (const x of [-0.3, 0, 0.3]) b.put('chimney-stack', STONE, x * long, h + 12, 0, { size: [undefined, 15, undefined], turn: Math.PI / 2, seen: 0, shade: GRAY });
}

/** The corners where wings meet: a storey higher than they are, under a dome or a tower. */
function corner(p: Raise, i: number, j: number, high: number) {
  const at = p.from(XS[i], 0, ZS[j]), look = looks(i + 2, j + 1), floors = high + 1, h = floors * FL, joined = [stands(i, j + 1), stands(i, j - 1), stands(i - 1, j), stands(i + 1, j)], s = at.walls(NODE, NODE);
  at.put('block', look.ground, 0, 0, 0, { size: [NODE, h, NODE], seen: 0, shade: tone(look.ground) });
  SIDES.forEach((k, n) => face(s[k], NODE, floors, look, 'open', joined[n] ? high : 0));
  for (const u of [-1, 1]) for (const v of [-1, 1]) at.put('box', MARBLE, u * NODE / 2, 0, v * NODE / 2, { size: [3.2, h, 3.2], seen: 0 }); const cap = look.ground === RED ? GREEN : RED; at.put('box', MARBLE, 0, h - 1, 0, { size: [NODE + 4, 1.2, NODE + 4], seen: 0 }).put('box', cap, 0, h + 0.2, 0, { size: [NODE + 1.5, 1.4, NODE + 1.5], seen: 0, shade: tone(cap) });
  const kind = (i * 5 + j * 3) % 4, top = domed(at, 0, h + 1.4, 0, (i === 3 || i === 4) && j > 2 ? 76 : kind === 1 ? 72 : kind === 2 ? 52 : 62, { ground: look.ground === RED ? GREEN : RED, figure: (['twist', 'facets', 'zigzag', 'facets'] as const)[kind] }); if ((i + j) % 4 === 1) banner(at, 0, top - 1, 0); else tip(at, 0, top - 0.6, 0, 1.3);
  if (kind === 2) for (const [u, v] of [[-1, 1], [1, -1]]) { at.from(u * 31, h, v * 31).put('stair-tower', look.ground, 0, 0, 0, { size: [13.4, 36, 13.4], seen: 0, shade: tone(look.ground) }); domed(at, u * 31, h + 35.5, v * 31, 15, { ground: look.ground }); }
}
const heights = (i: number, j: number) => { const mid = Math.abs(i - 3.5) < 1 ? 1 : 0, far = Math.abs(i - 3.5) > 3 ? 1 : 0; return 3 + (mid && j > 1 && j < 5 ? 2 : mid || Math.abs(i - 3.5) < 2 ? 1 : 0) - (far && j % 2 ? 1 : 0) + ((i * 3 + j * 5) % 7 === 0 ? 1 : 0); };
/** Every wing and corner, and what lies between them. */
function grid(p: Raise) {
  for (let i = 0; i < XS.length; i++) for (let j = 0; j < ZS.length; j++) {
    if (!stands(i, j)) continue;
    if (j < 6) corner(p, i, j, heights(i, j));
    const open = (c: Court | null): Face => (c === 'hall' ? 'none' : c === 'fountain' ? 'walked' : 'open');
    const over = (front: Court | null, back: Court | null) => (['front', 'back'] as const).filter((_, k) => ![front, back][k]?.match(/yard|hall/));
    // Northward from here, and then eastward.
    if (stands(i + 1, j) && j < 6) {
      const long = XS[i + 1] - XS[i] - NODE, at = p.from((XS[i] + XS[i + 1]) / 2, 0, ZS[j]), east = courtAt(i, j), west = courtAt(i, j - 1), floors = Math.min(heights(i, j), heights(i + 1, j));
      if (east === 'practice' || west === 'practice') barrack(at, long, 3);
      else wing(at, { long, floors, look: looks(i, j), faces: { front: open(east), back: open(west) }, way: i === 3 && j > 2, airy: over(east, west) });
    }
    if (stands(i, j + 1)) {
      const last = j === 5, long = last ? stretch(0).z - DEEP - 1 - ZS[5] - NODE / 2 : ZS[j + 1] - ZS[j] - NODE, at = p.from(XS[i], 0, last ? ZS[5] + NODE / 2 + long / 2 : (ZS[j] + ZS[j + 1]) / 2, Math.PI / 2), south = courtAt(i - 1, j), north = courtAt(i, j), floors = Math.min(heights(i, j), heights(i, Math.min(5, j + 1)));
      // A quarter turn takes the front to the south.
      if (south === 'practice' && north === 'practice') barrack(at, long, 3);
      else wing(at, { long, floors, look: looks(i + 1, j + 2), faces: { front: open(south), back: open(north) }, airy: over(south, north) });
    }
  }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) { const c = courtAt(i, j); if (c && c !== 'yard' && c !== 'hall') COURTS[c](p.from((XS[i] + XS[i + 1]) / 2, 0, (ZS[j] + ZS[j + 1]) / 2), XS[i + 1] - XS[i] - DEEP, ZS[j + 1] - ZS[j] - DEEP); }
}
/** Is the spot taken by a wing, a corner or a court? */
const taken = (x: number, z: number, more: number) => {
  for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) if (courtAt(i, j) && x > XS[i] - 27 - more && x < XS[i + 1] + 27 + more && z > ZS[j] - 27 - more && z < ZS[j + 1] + 27 + more) return true;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) if (stands(i, j)) { if (Math.abs(x - XS[i]) < 42 + more && Math.abs(z - ZS[j]) < 42 + more) return true; if (stands(i + 1, j) && Math.abs(z - ZS[j]) < 27 + more && x > XS[i] && x < XS[i + 1]) return true; if (stands(i, j + 1) && Math.abs(x - XS[i]) < 27 + more && z > ZS[j] && z < ZS[j + 1]) return true; }
  return false;
};

// ---------- The edge ----------
const RIM = 48;
function edge(p: Raise) {
  OUTLINE.forEach((o, i) => {
    const s = stretch(i), at = p.from(s.x, 0, s.z, s.turn), before = OUTLINE[(i + OUTLINE.length - 1) % OUTLINE.length].edge;
    if (s.edge === 'range') wing(at.from(0, 0, -RIM / 2 - 2), { long: s.long - 26, floors: 3, look: LOOKS[(i * 2) % 5], deep: RIM, faces: { left: 'open', right: 'open' }, airy: ['front', 'back'] });
    if (s.edge === 'rail') { at.bays('balustrade', MARBLE, s.long, 0, { z: -1.5, seen: 0 }); at.put('strip', STONE, 0, 0, -11, { size: [s.long - 8, 0.3, 12], seen: 0, shade: 0.42 }); for (let k = 0; k < Math.floor(s.long / 60); k++) seat(at, (k + 0.5) * 60 - s.long / 2, -6.5, Math.PI); }
    tower(p.from(o.x, 0, o.z, s.turn), 0, -13, o.edge === 'rail' && before === 'rail' ? 39 : 72, { k: o.edge === 'rail' && before === 'rail' ? 0.8 : 1.05, ground: i % 2 ? RED : GREEN, flag: i % 5 === 2, lights: o.edge !== 'walk' && before !== 'walk' });
  });
}
const CLIFF = OUTLINE.findIndex((o) => o.edge === 'walk');
/** The walk where Prince Brys goes to be alone: one door, no window, and two hundred feet of air over the roofs. */
function westWalk(p: Raise, b: Raise) {
  const s = stretch(CLIFF), at = p.from(s.x, 0, s.z, s.turn), L = s.long, D = 60;
  slab(at, STONE, 0, -D / 2, L, D, FLAGS); for (let i = 1; i < 12; i++) slab(at, STONE, (i / 12 - 0.5) * L, -D / 2, 2.4, D - 4, FLAGS * 0.75, 0.3); slab(at, STONE, 0, -4.6, L - 6, 2.4, FLAGS * 0.75, 0.31);
  at.bays('balustrade', STONE, L - 24, 0, { z: -1.6, seen: 0, shade: GRAY * 1.3 });
  const house = at.from(0, 0, -D - 26), w = wing(house, { long: L - 10, floors: 3, deep: 52, look: { ground: GREEN, figure: RED, with: 'front-stairs', roof: GREEN }, faces: { front: 'blind' }, airy: ['back'] });
  w.front.put('portal', MARBLE, 0, 0.3, 0.3, { size: [9.6, 13.4, undefined], seen: 0 }).put('door-arched', 'wood', 0, 0.3, 0.6, { size: [5.6, 11.6, undefined], seen: 3, shade: 0.9 });
  for (const e of [-1, 1]) { const wall = at.from(e * (L / 2 - 13), 0, -D / 2 - 3); wall.put('block', RED, 0, 0, 0, { size: [4, 18, D - 14], seen: 0, shade: tone(RED) }).put('box', MARBLE, 0, 18, 0, { size: [5.4, 1.2, D - 13], seen: 0 }); }
  // The city at the foot of the cliff: rows of houses along lanes that follow the rock.
  const ROOFS = [RED, BLUE, GREEN, GOLD, CREAM] as const, foot = b.from(s.x, 0, s.z, s.turn), one = 50;
  for (let r = 0; r < 4; r++) {
    const z = 64 + r * 66 + (r > 1 ? 10 : 0); foot.put('strip', STONE, 0, 0, z + 29, { size: [L + 120, 0.3, r === 1 ? 28 : 12], seen: 0, shade: FLAGS * 0.85 });
    for (let i = 0; i < 15; i++) {
      if (b.rng() < 0.08) continue;
      const wide = b.between(40, 49), deep = b.between(30, 36), h = b.pick([12, 20, 21]), mat = b.pick(ROOFS), at = foot.from((i - 7) * one + b.between(-2, 2), 0, z + b.between(-2, 2), b.between(-0.04, 0.04)), f = at.walls(wide, deep);
      at.put('block', 'stone', 0, 0, 0, { size: [wide, h, deep], seen: 0, shade: b.between(0.9, 1.05) }); for (const t of [0, Math.PI]) at.put('tile-hip', mat, 0, h, 0, { size: [wide * 1.08, 14, deep * 1.12], turn: t, seen: 0, shade: tone(mat) });
      for (const k of ['front', 'back'] as const) for (let y = 0; y + 9 < h; y += 10) for (const u of [-0.3, 0, 0.3]) f[k].put(u || y ? 'window' : 'door', u || y ? BLUE : 'wood', u * wide, u || y ? y + 3.4 : 0.3, 0.2, { seen: 4, shade: u || y ? 1.3 : 1 });
    }
  }
}

// ---------- The gates and the Visitor's Yard ----------
function gates(p: Raise) {
  const s = stretch(0), at = p.from(s.x, 0, s.z), out = at.from(0, 0, 0);
  // The arch, red all over, under a red roof, and the wings that it joins.
  const gate = at.from(0, 0, -17); gate.put('palace-archway', RED, 0, 0, 0, { seen: 0, shade: tone(RED) }); gate.roof('tiles-palace', RED, { w: 62, deep: 38, rise: 14, up: 47.5, shade: tone(RED) }).gables(RED, { w: 62, deep: 38, rise: 14, up: 47.5, shade: tone(RED) });
  for (const t of [0, Math.PI]) { const f = gate.from(0, 0, 0, t).from(0, 0, 15.1); f.put('box', GREEN, 0, 33.2, 0, { size: [50, 12.8, 0.7], seen: 0, shade: tone(GREEN) }); carve(f, 'kandor', RED, 0, 34.4, 0.5, 10.6, { seen: 0, shade: tone(RED) * 1.1 }); for (const x of [-16, 16]) f.put('glaze-star', RED, x, 35.1, 0.42, { seen: 3, shade: tone(RED) }); f.put('box', MARBLE, 0, 46, 0.2, { size: [56, 1.3, 1.8], seen: 3 }); }
  for (const e of [-1, 1]) {
    const leaf = gate.from(e * 12.6, 0, 4, e > 0 ? Math.PI * 0.44 : Math.PI * 0.56).from(e > 0 ? -6.5 : 6.5, 0, 0); // the leaves stand open
    leaf.put('gilded-leaf', BRONZE, 0, 0, 0, { seen: 0, shade: 0.95 }); for (const t of [0, Math.PI]) carve(leaf.from(0, 7.9, 0, t), 'kandor', RED, 0, 0, 0.95, 9.4, { seen: 2, shade: tone(RED) * 1.15 });
    tower(at, e * 42, -17, 78, { k: 1.25, ground: RED, flag: true, open: true });
    const long = s.long / 2 - 54; wing(at.from(e * (54 + long / 2), 0, -DEEP / 2 - 1), { long, floors: 3, look: LOOKS[e > 0 ? 0 : 3], faces: { back: 'none', left: 'open', right: 'open' }, airy: ['front'] });
  }
  // A coach drives up, and another goes in.
  coach(out, 60, 74, -0.5, 0, true); coach(out, -74, 96, 0.25, 1); horses(out, -96, 46, 3); for (const x of [-34, 34]) out.put('lamp-post', STONE, x, 0, 30, { seen: 3, shade: GRAY });
}
function visitorsYard(p: Raise) {
  const x = (XS[3] + XS[4]) / 2, z0 = ZS[5] + 27, z1 = stretch(0).z - DEEP - 1, W = XS[4] - XS[3] - DEEP, D = z1 - z0, at = p.from(x, 0, (z0 + z1) / 2);
  slab(p, STONE, x, (z0 + stretch(0).z) / 2, W, stretch(0).z - z0, FLAGS);
  // Balconies of stone lace, in two rows right round it.
  const sides: readonly (readonly [Raise, number, boolean])[] = [[at.from(0, 0, -D / 2), W, false], [at.from(-W / 2, 0, 0, -Math.PI / 2), D, false], [at.from(W / 2, 0, 0, Math.PI / 2), D, false], [at.from(0, 0, D / 2, Math.PI), W, true]];
  for (const [side, long, gate] of sides) { const n = Math.round((long - 18) / 24), one = (long - 18) / n; for (const f of [1, 2]) for (let i = 0; i < n; i++) { const u = (i + 0.5) * one - (long - 18) / 2; if (!gate || Math.abs(u) > 64) side.put('lace-gallery', MARBLE, u, f * FL, 0.9, { size: [one, undefined, undefined], seen: 0 }); } }
  // The side towards the gates is the back of the gate wings.
  const back = at.from(0, 0, D / 2, Math.PI); for (const e of [-1, 1]) face(back.from(e * (W / 4 + 27), 0, 0), W / 2 - 54, 3, LOOKS[2], 'open');
  for (const e of [-1, 1]) for (const z of [-0.32, 0, 0.32]) { at.put('lamp-post', STONE, e * W * 0.4, 0, z * D, { seen: 3, shade: GRAY }); lady(at, e * 30, z * D * 1.1, e > 0 ? Math.PI / 2 : -Math.PI / 2, 1.3); }
  slab(at, RED, 0, 0, 16, D, 1.15, 0.32); for (const e of [-1, 1]) { slab(at, GREEN, e * 10, 0, 3, D, 1.3, 0.32); slab(at, RED, e * W * 0.3, 0, 3, D * 0.8, 1.15, 0.32); }
  coach(at, -78, 30, 1.3, 3, true); coach(at, 84, -20, 1.8, 2); horses(at, 64, 60, 3);
}

// ---------- The hall with the painted dome ----------
const CEILING = 62, FLOOR = 1;
function hall(p: Raise) {
  const x = (XS[3] + XS[4]) / 2, z = (ZS[3] + ZS[4]) / 2, W = XS[4] - XS[3] - DEEP, D = ZS[4] - ZS[3] - DEEP, at = p.from(x, 0, z), w = ROOM.w, d = ROOM.d;
  // The walls within, pale, with tapestries; and a roof over all of it.
  for (const [k, long, off] of [['front', W, D / 2 - 1.5], ['back', W, D / 2 - 1.5], ['left', D, W / 2 - 1.5], ['right', D, W / 2 - 1.5]] as const) {
    const t = { front: Math.PI, back: 0, left: -Math.PI / 2, right: Math.PI / 2 }[k], side = at.from(0, 0, 0, t).from(0, 0, -off), gap = k === 'front' ? WAY : 0;
    if (gap) { for (const e of [-1, 1]) side.put('block', CREAM, e * (gap / 2 + (long - gap) / 4), 0, 0, { size: [(long - gap) / 2, CEILING, 3], seen: 0, shade: 1.3 }); side.put('box', CREAM, 0, WAYUP, 0, { size: [gap, CEILING - WAYUP, 3], seen: 0, shade: 1.3 }).put('coach-arch', MARBLE, 0, 0, 1.5, { size: [19.4, 18.6, undefined], seen: 0 }); } else side.put('block', CREAM, 0, 0, 0, { size: [long, CEILING, 3], seen: 0, shade: 1.3 });
    const n = Math.round(long / 34); for (let i = 0; i <= n; i++) side.put('box', MARBLE, (i / n - 0.5) * (long - 5), 0, 2, { size: [3.2, CEILING, 1.6], seen: 0 }); side.put('box', GILT, 0, CEILING - 5, 2, { size: [long, 1.2, 2.2], seen: 0, shade: 0.9 }).put('box', MARBLE, 0, CEILING - 3.8, 2, { size: [long, 3.8, 3.2], seen: 0 });
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (long - 5), c = [FIELD, SCARLET, SKY][i % 3]; if (Math.abs(u) < 20 && gap) continue; side.put('box', c, u, 20, 1.6, { size: [19, 26, 0.4], seen: 0, shade: 1.1 }).put('box', GILT, u, 46, 1.9, { size: [21, 0.8, 0.8], seen: 2 }); if (i % 3 === 0) carve(side, 'kandor', SCARLET, u, 25, 1.9, 16, { seen: 3, shade: 1.1 }); else side.put('bed-flowers', i % 2 ? SUN : SNOW, u, 22, 2.5, { size: [16, undefined, 5], seen: 4 }); }
    for (let i = 1; i < n; i++) if (!gap || Math.abs(i / n - 0.5) * long > 14) lady(side, (i / n - 0.5) * (long - 5), 6, 0, 1.2);
  }
  for (const u of [-1, 1]) for (const v of [-1, 1]) at.put('box', MARBLE, u * (W / 2 - 7), 0, v * (D / 2 - 7), { size: [17, CEILING, 17], seen: 0 }); // round the corners of the wings
  // Red and white tiles.
  slab(at, STONE, 0, 0, W - 2, D - 2, 1, 0.5); const nx = 14, nz = 11; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) at.put('checks', `stone|${Biome.Rock}`, ((i + 0.5) / nx - 0.5) * (W - 6), FLOOR - 0.5, ((j + 0.5) / nz - 0.5) * (D - 6), { size: [(W - 6) / nx, undefined, (D - 6) / nz], seen: 0, shade: 1.25 });
  // Thin fluted columns carry the foot of the dome.
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2; at.put('hall-column', MARBLE, ROOM.r * Math.cos(a), FLOOR - 0.5, ROOM.r * Math.sin(a), { size: [3.9, CEILING - 3.4, 3.9], seen: 0 }); }
  at.put('hall-ceiling', MARBLE, 0, CEILING, 0, { seen: 0 }); for (const e of [-1, 1]) { at.put('box', MARBLE, e * (w / 2 + (W - w) / 4), CEILING, 0, { size: [(W - w) / 2 + 1, 1, D], seen: 0 }); at.put('box', MARBLE, 0, CEILING, e * (d / 2 + (D - d) / 4), { size: [w, 1, Math.max(1, (D - d) / 2 + 1)], seen: 0 }); }
  at.put('sky-dome', SKY, 0, CEILING + 0.5, 0, { seen: 0, shade: 1.15 }).put('sky-clouds', SNOW, 0, CEILING + 0.5, 0, { seen: 0, shade: 1.1 });
  // Seen from above: a flat roof in tile round the largest dome of the palace, and the Red Horse over it.
  const up = CEILING + 6, K = 2.9; for (const e of [-1, 1]) { at.put('box', GREEN, e * (W / 4 + 31), up, 0, { size: [W / 2 - 62, 2, D], seen: 0, shade: tone(GREEN) }); at.put('box', GREEN, 0, up, e * (D / 4 + 31), { size: [124, 2, D / 2 - 62], seen: 0, shade: tone(GREEN) }); }
  at.put('box', GREEN, 0, up, 0, { size: [126, 14, 126], seen: 0, shade: tone(GREEN) }); // a square step under the round foot, over the gap in the roof
  const top = domed(at, 0, up + 13, 0, 60 * K, { ground: RED }); banner(at, 0, top - 3, 0, 1.9);
  for (const u of [-1, 1]) for (const v of [-1, 1]) domed(at, u * 130, up + 1, v * 96, 40, { ground: GREEN, figure: u * v > 0 ? 'twist' : 'zigzag' });
}
/** The tower that hears from the Blight: mirrors and lamps, as on those along the border. */
function signals(p: Raise) { const at = p.from(XS[6] + 62, 0, ZS[2] + 62); tower(at, 0, 0, 160, { k: 1.5, ground: GREEN, open: true }); for (const t of [0, 2.1, 4.2]) at.from(0, 160.45, 0, t).put('signal-mirror', GILT, 0, 0, 9, { size: [8.6, 9.5, 4.4], seen: 2, shade: 1.1 }); }

/** A little domed house in a garden. */
function kiosk(b: Raise, x: number, z: number, turn: number, look: Look) {
  const at = b.from(x, 0, z, turn), s = at.walls(40, 40); at.put('block', look.ground, 0, 0, 0, { size: [40, FL, 40], seen: 0, shade: tone(look.ground) }).put('box', MARBLE, 0, FL, 0, { size: [43, 1.3, 43], seen: 0 });
  for (const k of SIDES) face(s[k], 40, 1, look, 'open'); s.front.put('portal', MARBLE, 0, 0.3, 0.8, { seen: 3 }).put('door-arched', 'wood', 0, 0.3, 1.1, { seen: 3 });
  tip(at, 0, domed(at, 0, FL + 1.2, 0, 34, { ground: look.ground === RED ? GREEN : RED, figure: x > 0 ? 'twist' : 'zigzag' }) - 0.5, 0, 0.7);
}
/** Gardens in all that is left between the courts and the edge. */
function grounds(p: Raise) {
  const houses: [number, number][] = [];
  for (let x = -1200; x <= 1200; x += 75) for (let z = -1000; z <= 1000; z += 75) if (inside(x, z) > 112 && !taken(x, z, 42) && (Math.abs(x) > 400 || z > -900) && houses.every(([a, c]) => Math.hypot(a - x, c - z) > 170)) { houses.push([x, z]); kiosk(p, x, z, Math.atan2(x, z) + Math.PI, LOOKS[houses.length % 5]); }
  const step = 46; for (let x = -1290; x < 1290; x += step) for (let z = -1130; z < 1110; z += step) {
    const u = x + p.between(-13, 13), v = z + p.between(-13, 13), what = p.rng(), deep = inside(u, v); if (deep < 76 || houses.some(([a, c]) => Math.hypot(a - u, c - v) < 44) || taken(u, v, 15) || (Math.abs(u) < 360 && v < -930)) continue;
    if (what < 0.42) tree(p, u, v, p.between(18, 36), what < 0.1 ? SNOW : what < 0.16 ? SCARLET : undefined); else if (what < 0.68) bed(p, u, v, p.between(14, 26), p.between(12, 22), p.pick(PETALS)); else if (what < 0.84) bush(p, u, v, p.between(5, 9), p.pick(PETALS)); else if (what < 0.9) lady(p, u, v, what * 90); else seat(p, u, v, what * 40);
  }
  // A walk of slate follows the edge, just inside what stands there.
  OUTLINE.forEach((o, i) => { if (o.edge === 'gate' || o.edge === 'walk') return; const s = stretch(i), at = p.from(s.x, 0, s.z, s.turn), n = Math.round(s.long / 34); for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n - 0.5) * (s.long - 50); const c = Math.cos(s.turn), q = Math.sin(s.turn), x = s.x + u * c + 62 * q, z = s.z + u * q - 62 * c; if (!taken(x, z, 4)) at.put('strip', STONE, u, 0, -62, { size: [s.long / n + 1, 0.3, 8], seen: 0, shade: 0.42 }); } });
}

const MOSCOW: HistorySource = { work: 'Onion dome, Wikipedia', url: 'https://en.wikipedia.org/wiki/Onion_dome', note: 'Read for the proportions: wider than the drum, taller than wide, and drawn up to a point. Helmet domes are there too.' };
const SAYS: readonly Say[] = [
  { what: 'Fifty hides of domes and high balconies, like a small city, fill the whole flattened top of the tallest mountain in Chachin, and every surface is in patterns of red and green.', basis: 'book', src: book('NS', 22) },
  { what: 'The Red Horse of Kandor, prancing, flies over its largest dome, on a banner of pale green.', basis: 'book', src: book('NS', 22, ['EotW', 'glossary']) },
  { what: 'Great bronze gates with the Red Horse in lacquer stand open under an arch of red tile. They lead into the Visitor’s Yard, paved smooth, with open balconies of stone fretwork looking down on it.', basis: 'book', src: book('NS', 22) },
  { what: 'Thin white fluted columns carry the high ceiling of a formal hall, with a dome in the middle painted to look like sky. The floor is tiled in red and white.', basis: 'book', src: book('NS', 22) },
  { what: 'On the west side a long walk with a stone rail, twenty paces wide, looks out over the roofs of the city far below. Three people fall from it to their deaths, two of them thrown.', basis: 'book', src: book('NS', 26) },
  { what: 'For privacy Prince Brys has a long walk with a stone rail, two hundred feet above the roofs, with one door and no window over it.', basis: 'book', src: book('NS', 22) },
  { what: 'Those two are one and the same walk.', basis: 'inferred', src: book('NS', 22, ['NS', 26]), why: 'Asked where Brys would go to be quite alone, Lan names the walk on the west side.' },
  { what: 'There are many more gardens than a visitor expects, with slate paths and early flowers under trees, and flagged courts, some with a marble fountain.', basis: 'book', src: book('NS', 22, ['NS', 25]) },
  { what: 'Marble women with flowers and children at play line the halls.', basis: 'book', src: book('NS', 25) },
  { what: 'Soldiers live in barracks of stone. A yard where some of them train has neither fountain nor columned walk.', basis: 'book', src: book('NS', 22, ['NS', 25], ['NS', 26]) },
  { what: 'Rooms with a marble balcony look north over the city to snowy peaks, and a set of ten rooms with a garden lies on the south side.', basis: 'book', src: book('NS', 24) },
  { what: 'A balcony can be ten paces over a garden, or a good fifty feet over the paving, so each floor is drawn 16.8 feet high.', basis: 'inferred', src: book('NS', 22), why: 'The third floor is then 34 feet up and the fourth 50, close to both.' },
  { what: 'Fifty hides are about 103 acres.', basis: 'inferred', src: book('TGH', 'glossary', ['NS', 22]), why: 'The glossary makes a hide a hundred paces by a hundred, and a pace three feet.' },
  { what: 'A tower with mirrors and lamps takes in signals from the Blight.', basis: 'inferred', src: book('ToM', 'prologue'), why: 'A line of signal towers runs from the border to the palace. What receives them there is not told.' },
  { what: 'The gates face east.', basis: 'guess', why: 'The north side, the west side and a garden on the south are all told of, and the gates are not among them. Lan also rides up from the Bridge of Sunrise.' },
  { what: 'The plan: wings in a grid round some thirty courts, which court is which, and the hall under the largest dome.', basis: 'guess', why: 'Lan loses his way here even after many visits (NS 22, 26), and no plan is told.' },
  { what: 'The domes are onions on narrow necks, and hardly two neighbours wear the same pattern. Some are cut in facets, some wound with stripes, some ringed with zigzags.', basis: 'history', read: [MOSCOW], why: 'The book gives the colours and says nothing of the shape. Saint Basil’s in Moscow shows what a cold country can do with patterned domes. These patterns are our own.' },
  { what: 'Towers, which figures the tiles make, and how many domes there are.', basis: 'guess', why: 'The book speaks of domes, balconies, and patterns in red and green. The rest is ours.' },
  { what: 'The street that climbs round the mountain, and the houses under the cliff.', basis: 'guess', why: 'Lan rides up by streets that grow emptier towards the top, and there are roofs below the walk. Where they run is not told.' },
  { what: 'Only the top 225 feet of the mountain are here. It is nearly a mile high, and the tiled palaces and bankers’ houses that line its upper streets are still to come.', basis: 'book', src: book('NS', 22) },
  { what: 'Gray stone for the barracks, tapestries and marble in the painted hall, and statues out of doors as well as in.', basis: 'guess', why: 'The book says only that the barracks are stone, tells nothing of that hall’s walls, and puts the statues in the corridors.' },
];
export const aesdaishar: Building = {
  id: 'aesdaishar-palace', name: 'The Aesdaishar Palace', place: 'chachin', ground: [2960, 2960], sign: null, says: SAYS,
  build(b) {
    const p = b.from(0, TOP, 0);
    for (const s of strips()) b.put('terrace', GRASS, s.x, 0, s.z, { size: [s.w, TOP - 0.8, s.d], seen: 0 });
    OUTLINE.forEach((_, i) => { const s = stretch(i); b.from(s.x, 0, s.z, s.turn).put('terrace', STONE, 0, 0, -12, { size: [s.long - 4, TOP - 0.7, 25], seen: 0, shade: GRAY }); });
    b.put('terrace-slopes', GRASS, 0, 0, 0, { seen: 0 }).put('terrace-crag', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.05 }).put('terrace-street', STONE, 0, 0, 0, { seen: 0, shade: FLAGS });
    grid(p); hall(p); gates(p); visitorsYard(p); edge(p); westWalk(p, b); signals(p); grounds(p);
  },
};