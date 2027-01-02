// The White Tower itself: the shaft, its two wings with their wells, the small palace at its back, and the great stairs. It
// looks to +z, over the Great Square, and its east wing is at +x. `after` is how the Seanchan leave it.
import { GRASS, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building, Raise, Say } from '../format';
import { book } from './build';
import { PAIR, PORCH, ringAt, ROSE_BAY, ROOF, SCORCHED, SHAFT, SIDES, STAIRS, TOP, WING } from './tower-parts';
import { PAVING, SILVER, WHITE } from './mats';
import { BALCONY, inside, YARD_DOOR } from './tower-rooms';

const TAU = Math.PI * 2;
/** The tiles of its sloping roofs, which are nearly white. */
const PALE: Mat = `stone|${Biome.Snow}`;
/** Each wing in feet: where it begins and ends from the middle of the Tower, half its depth, its height, and the well in it. */
export const WINGS = { from: 120, to: 450, half: 95, high: 150, well: { from: 211, to: 319, half: 30 }, dome: 384 } as const;
/** The palace at the back, and its court. */
export const PALACE = { half: 168, from: -128, to: -332, high: 100, court: { half: 48, from: -196, to: -292 } } as const;
export const LANDING = { half: 90, z: 224 } as const;
/** What the raid did. Burning at night, or cold and black. */
export type Hurt = 'whole' | 'holed';
/** The end wall of the Hall of the Tower, which looks at Dragonmount: whole, blown out, or with the rose window that Egwene had put in the hole. */
export type Hall = 'whole' | 'holed' | 'glazed';

/** Walls of bays round a box, each wall from `at` along its own x. */
function front(b: Raise, x: number, z: number, turn: number, long: number, tiers: readonly ('wing' | 'hall')[], up = 0, skip?: (bay: number, tier: number, n: number) => boolean) {
  const at = b.from(x, 0, z, turn), n = Math.round(long / WING.bay), one = long / n;
  tiers.forEach((kind, k) => { for (let i = 0; i < n; i++) { if (skip?.(i, k, n)) continue; const u = (i + 0.5) * one - long / 2, size = [one, undefined, undefined] as const; at.put(`${kind}-bay`, WHITE, u, up + k * WING.tier, 0, { size, seen: 40 }).put(`${kind}-panes`, 'wood', u, up + k * WING.tier, 0, { size, seen: 14 }); } });
  return at;
}
const box = (b: Raise, x0: number, x1: number, z0: number, z1: number, h: number, up = 0) => b.put('box', WHITE, (x0 + x1) / 2, up, (z0 + z1) / 2, { size: [Math.abs(x1 - x0), h, Math.abs(z1 - z0)], seen: 0, shade: 0.97 });
const domed = (b: Raise, x: number, y: number, z: number, k: number, whole = true) => { b.put('bell-drum', WHITE, x, y, z, { size: [109 * k, 28 * k, 109 * k], seen: 0 }); if (whole) b.put('bell-dome', WHITE, x, y + 28 * k, z, { size: [122 * k, 88 * k, 122 * k], seen: 0, shade: 1.02 }); else b.put('bell-dome-broken', WHITE, x, y + 27 * k, z, { size: [104 * k, 64 * k, 104 * k], seen: 0, shade: 0.8 }); };
const turret = (b: Raise, x: number, z: number, k: number, high = 181, up = 0) => b.put('wing-turret', WHITE, x, up, z, { size: [56 * k, high, 56 * k], seen: 0 }).put('turret-tiles', PALE, x, up + high, z, { size: [62 * k, 62 * k, 62 * k], seen: 0, shade: 0.95 }).put('turret-tip', WHITE, x, up + high + 60 * k, z, { size: [4.2 * k, 20 * k, 4.2 * k], seen: 14 });
const spire = (b: Raise, x: number, y: number, z: number, k: number) => b.put('reed-spire', WHITE, x, y, z, { size: [18 * k, 178 * k, 18 * k], seen: 0 });
/** Something in stone that stands on a wall. */
const figure = (b: Raise, x: number, y: number, z: number, turn = 0, k = 1.3) => b.put('statue', WHITE, x, y, z, { size: [6 * k, 13 * k, 6 * k], turn, seen: 9, shade: 1.08 });

function wing(b: Raise, s: 1 | -1, hurt: Hurt, hall: Hall) {
  const { from, to, half, high, well, dome } = WINGS, east = s > 0 && hurt === 'holed', long = to - from, mid = (s * (from + to)) / 2, x = (v: number) => s * v;
  // Where the east wing was hit, all beyond its well is open to the sky.
  const end = east ? well.to + 62 : to, last = east ? 52 : high;
  box(b, x(from), x(well.from), -half, half, high); for (const t of [-1, 1]) box(b, x(well.from), x(well.to), t * well.half, t * half, high); box(b, x(well.to), x(end), -half, half, last);
  if (east) { box(b, well.to, well.to + 12, -half, half, high); for (let k = 0; k < 2; k++) b.from(well.to + 12, 0, 0, -Math.PI / 2).bays('cut-rooms', WHITE, half * 2, 52 + k * 49, { size: [undefined, 49, undefined], seen: 0 }); }
  b.put('box', GRASS, x((well.from + well.to) / 2), 0, 0, { size: [well.to - well.from, 0.3, well.half * 2], seen: 0 });
  const tiers = ['hall', 'wing', 'wing'] as const, lost = (face: 'front' | 'back' | 'end') => (i: number, k: number, n: number) => { if (s < 0 && k < 2 && (face === 'end' ? hall !== 'whole' && (i === 3 || i === 4) : face === 'back' && i < PAIR.bays)) return true; if (!east) return face === 'back' && hurt === 'holed' && k === 1 && i >= 5 && i < 8; if (face === 'end') return true; const far = (face === 'front' ? i : n - 1 - i) / n; return far > 0.77 || (far > 0.6 && k > 0); };
  const f = front(b, mid, half, 0, long, tiers, 0, lost('front')), r = front(b, mid, -half, Math.PI, long, tiers, 0, lost('back')), e = front(b, x(to), 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, half * 2, tiers, 0, lost('end'));
  for (const [at, l] of [[f, long], [r, long], [e, half * 2]] as const) if (!east) at.from(0, high, 0).bays('wing-parapet', WHITE, l, 0, { seen: 12 });
  if (!east && hurt === 'holed') r.put('wing-breach', WHITE, 0, WING.tier, 0, { size: [(long / 14) * 3, undefined, undefined], seen: 0 });
  if (s < 0) { // the Amyrlin's rooms over her garden, and the end wall of the Hall of the Tower: see tower-rooms.ts
    const one = long / 14; for (let i = 0; i < PAIR.bays; i++) for (const part of ['high-bay', 'high-panes'] as const) r.put(`${part}${i === 3 ? '-right' : i === 4 ? '-left' : ''}`, part === 'high-bay' ? WHITE : 'wood', (i + 0.5) * one - long / 2, 0, 0, { size: [one, undefined, undefined], seen: part === 'high-bay' ? 40 : 14 });
    if (hall !== 'whole') e.put(hall === 'holed' ? 'rose-bay-broken' : 'rose-bay', WHITE, 0, 0, 0, { size: [ROSE_BAY.w, undefined, undefined], seen: 0 });
    if (hall === 'holed') e.put('box', 'wood', 0, ROSE_BAY.y - 24, 0, { size: [46, 48, 0.5], seen: 0, shade: 0.2 }); // the dark hall behind the hole
    b.from(BALCONY.x, 39, -half, Math.PI).put('tower-balcony', WHITE, 0, 0, 0, { size: [27, 9.5, 8.5], seen: 9 });
    garden(b.from(BALCONY.x, 0, -half, Math.PI));
  } else b.from(YARD_DOOR.x, 0.3, -half, Math.PI).put('flat-door', 'wood', 0, 0, 0, { size: [YARD_DOOR.w, YARD_DOOR.h, undefined], seen: 6, shade: 0.9 });
  // The well: galleries on all four sides.
  const W = well.to - well.from, gx = x((well.from + well.to) / 2);
  for (const [px, pz, turn, l] of [[gx, -well.half, 0, W], [gx, well.half, Math.PI, W], [gx - W / 2, 0, -Math.PI / 2, well.half * 2], [gx + W / 2, 0, Math.PI / 2, well.half * 2]] as const) for (let k = 0; k < 5; k++) for (const [part, mat] of [['gallery-bay', WHITE], ['gallery-doors', 'wood']] as const) b.from(px, 0, pz, turn).bays(part, mat, l, k * 30, { seen: part === 'gallery-bay' ? 20 : 8 });
  for (const [u, v] of [[-38, -14], [-20, 12], [0, -10], [18, 14], [36, -8], [40, 12]]) b.put('bush', 'leaf', gx + u, 0, v, { size: [9, 7.5, 9], turn: u, seen: 4, shade: 0.75 });
  if (!east) { domed(b, x(dome), high, 0, 0.84); for (const t of [-1, 1]) { turret(b, x(to), t * half, 1, 181 + (t > 0 ? 8 : 0)); spire(b, x(333), high, t * 78, 0.72); } for (const [u, t] of [[-120, 1], [-72, 1], [-24, 1], [24, 1], [72, 1]]) figure(b, mid + u, high + 4, t * (half - 1)); return; }
  // Broken walls stand on over what is left, with the dome's drum open on one side, and the far wall lies in the court.
  turret(b, to, half, 1, 189); spire(b, 333, high, -78, 0.72);
  for (const t of [1, -1]) { const at = b.from(0, 0, t * half, t > 0 ? 0 : Math.PI); for (const [u, y, h] of [[330, 52, 74], [354, 52, 52], [378, 52, 34], [402, 0, 46], [426, 0, 30]] as const) at.put('torn-wall', WHITE, t * u, y, -2.4, { size: [24, h, 5], seen: 0, shade: 0.8 }); }
  b.from(0, 0, 0).put('bell-dome-broken', WHITE, 352, 50, 4, { size: [88, 62, 88], turn: 2.6, seen: 0, shade: 0.72 });
  for (const [u, v, k, t] of [[404, -30, 1.5, 0.2], [436, 26, 1.3, 1.4], [480, -12, 1.1, 2.3], [414, -84, 0.9, 0.8], [486, 60, 0.7, 2.9], [366, -40, 0.9, 1.9], [500, -66, 0.6, 0.4]] as const) b.put('fallen-wall', k > 1 ? WHITE : SCORCHED, u, u < 380 ? 52 : 0, v, { size: [56 * k, 17 * k, 46 * k], turn: t, seen: 0, shade: k > 1 ? 0.72 : 0.2 });
}

/** The Amyrlin's own garden, under her balcony: a wall round it, a way, a pool and fruit trees. z runs away from the wing. */
function garden(b: Raise) {
  const [x0, x1, deep, high] = [-44, 32, 74, 11]; b.put('box', GRASS, (x0 + x1) / 2, 0, deep / 2, { size: [x1 - x0, 0.35, deep], seen: 0 });
  for (const [x, z, w, d] of [[x0, deep / 2, 2, deep], [x1, deep / 2, 2, deep], [(x0 + x1) / 2, deep, x1 - x0 + 2, 2]] as const) b.put('box', WHITE, x, 0, z, { size: [w, high, d], seen: 0, shade: 0.97 }).put('box', WHITE, x, high, z, { size: [w + 0.9, 0.8, d + 0.9], seen: 12, shade: 1.05 });
  b.put('strip', PAVING, 0, 0.1, 30, { size: [5, 0.4, 56], seen: 8 }).put('strip', PAVING, (x0 + x1) / 2, 0.1, 36, { size: [66, 0.4, 5], seen: 8 });
  for (const [x, z, h] of [[-30, 18, 17], [-16, 24, 15], [16, 20, 16], [-32, 52, 18], [-14, 56, 15], [17, 54, 17]] as const) b.tree(x, z, h);
  for (const [x, z] of [[-38, 8], [-24, 6], [24, 6], [25, 68], [-38, 68], [-5, 68]] as const) b.put('bush', 'leaf', x, 0, z, { size: [6, 5, 6], turn: x, seen: 4, shade: 0.8 });
}

/** All of it. The ground is y = 0, and the square's side is +z. */
export function theTower(b: Raise, hurt: Hurt = 'whole', hall: Hall = hurt) {
  // Hit where the square can't see it: [bay, ring], the middle one of three.
  const holes: readonly (readonly [number, number])[] = hurt === 'whole' ? [] : [[12, 2], [19, 4], [22, 1], [10, 5], [15, 6]], inHole = (i: number, k: number) => holes.some(([c, r]) => r === k && Math.abs(c - i) < 2);
  const face = (i: number, r: number, y: number) => { const a = (i / SIDES) * TAU; return b.from(r * Math.sin(a), y, r * Math.cos(a), -a); };
  for (let k = 0; k < SHAFT.rings; k++) {
    const { q, r, y } = ringAt(k);
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * TAU, z = r * Math.cos(a), at = face(i, r, y);
      if (holes.some(([c, h]) => h === k && c === i)) { const [w, h, d] = b.sizeOf('shaft-breach'); at.put('shaft-breach', WHITE, 0, 0, 0, { size: [w * q, h * q, d * q], seen: 0 }); }
      if ((Math.abs(z) < WINGS.half - 16 && y + SHAFT.ring * q < WINGS.high) || inHole(i, k)) continue;
      const [w, h, d] = b.sizeOf('shaft-bay'), size = [w * q, h * q, d * q] as const; at.put('shaft-bay', WHITE, 0, 0, 0, { size, seen: 0 }).put('shaft-panes', 'wood', 0, 0, 0, { size, seen: 12 });
    }
  }
  for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * TAU; if (Math.abs(Math.cos(a) * SHAFT.podium) > WINGS.half - 18 && Math.cos(a) < 0.88) face(i, SHAFT.podium, 0).put('podium-bay', WHITE, 0, 0, 0, { seen: 30 }); face(i, SHAFT.lip, TOP).put('crown-bay', WHITE, 0, 0, 0, { seen: 0 }); }
  b.put('tower-roof', WHITE, 0, ROOF, 0, { seen: 0, shade: 0.94 });
  // Balconies: most by themselves, and a belt of them where the Amyrlin lives.
  for (const [i, ring, floor] of [[3, 1, 1], [-3, 1, 1], [5, 2, 2], [-5, 2, 2], [2, 3, 3], [-2, 3, 3], [0, 4, 1], [7, 3, 0], [-7, 4, 2], [9, 1, 3], [-10, 2, 1], [14, 2, 4], [-13, 3, 1], [4, 5, 2], [-4, 5, 2], [1, 6, 1], [-1, 6, 1], [6, 6, 3], [-8, 6, 0], [17, 1, 0], [15, 0, 2], [-12, 0, 3], [0, 2, 0]] as const) {
    const n = (i + SIDES) % SIDES; if (inHole(n, ring)) continue;
    const { q, r, y } = ringAt(ring), up = (floor * SHAFT.ring * q) / SHAFT.floors + 3 * q, back = (up / (SHAFT.ring * q)) * SHAFT.foot * (1 - SHAFT.less) * q; face(n, r - back, y + up).put('tower-balcony', WHITE, 0, 0, 0, { size: [18.6 * q, 10 * q, 6.6 * q], seen: 9 });
  }
  wing(b, 1, hurt, hall); wing(b, -1, hurt, hall);

  // The stairs, the landing and the way in.
  const { half, z } = LANDING; box(b, -half, half, 100, z, SHAFT.base); b.put('great-stairs', WHITE, 0, 0, z, { seen: 0 });
  const way = b.from(0, SHAFT.base, SHAFT.foot + 0.5); way.put('great-porch', WHITE, 0, 0, 0, { seen: 0 }).put('gable-wall', WHITE, 0, PORCH.h, PORCH.deep - 4, { size: [PORCH.w - 2, 34, 8], seen: 0 }).put('gable-wall', WHITE, 0, PORCH.h, PORCH.deep - 4.2, { size: [PORCH.w - 2, 34, 8], turn: Math.PI, seen: 0 }).put('flame', SILVER, 0, PORCH.h + 2, PORCH.deep + 0.1, { size: [30, 30, 2.4], seen: 6 }).put('great-hall', 'wood', 0, 0, 2.4, { seen: 0, shade: 0.7 });
  way.put('great-tympanum', WHITE, 0, PORCH.spring, 2.8, { seen: 9 });
  for (const s of [-1, 1]) {
    for (const [zz, y, k] of [[z + 62, SHAFT.base * 0.5 + 3, 1.5], [z + 18, SHAFT.base + 3, 1.5]]) figure(b, s * (STAIRS.w / 2 + 4.5), y, zz, 0, k);
    b.from(0, SHAFT.base, z).from(s * (half - 6), 0, -2).bays('wing-parapet', WHITE, 12, 0, { seen: 9 }); b.from(s * half, SHAFT.base, (z + 168) / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2).bays('wing-parapet', WHITE, z - 168, 0, { seen: 9 });
    for (const x of [44, 66]) b.put('lamp-post', WHITE, s * x, SHAFT.base, 200, { seen: 6 }).put('lamplight', 'glow', s * x, SHAFT.base + 24.4, 200, { size: [0.55, 1.05, 0.55], seen: 2 });
  }

  // The palace at its back, round the Traitor's Court.
  const p = PALACE, c = p.court, mid = (p.from + p.to) / 2, deep = p.from - p.to;
  box(b, -p.half, -c.half, p.to, p.from, p.high); box(b, c.half, p.half, p.to, p.from, p.high); box(b, -c.half, c.half, c.from, p.from, p.high); box(b, -c.half, c.half, p.to, c.to, p.high);
  for (const s of [-1, 1] as const) { front(b, s * p.half, mid, s > 0 ? -Math.PI / 2 : Math.PI / 2, deep, ['hall', 'wing']).from(0, p.high, 0).bays('wing-parapet', WHITE, deep, 0, { seen: 12 }); turret(b, s * p.half, p.to, 0.8, 128); turret(b, s * 58, p.to - 2, 0.55, 146); }
  front(b, 0, p.to, Math.PI, p.half * 2, ['hall', 'wing']).from(0, p.high, 0).bays('wing-parapet', WHITE, p.half * 2, 0, { seen: 12 });
  const cz = (c.from + c.to) / 2, cd = c.from - c.to; b.put('strip', PAVING, 0, 0, cz, { size: [c.half * 2, 0.3, cd], seen: 0 });
  for (const [x, zz, t, l] of [[0, c.to, 0, c.half * 2], [0, c.from, Math.PI, c.half * 2], [-c.half, cz, -Math.PI / 2, cd], [c.half, cz, Math.PI / 2, cd]] as const) { front(b, x, zz, t, l, ['wing', 'wing']); for (const u of [-1, 1]) b.from(x, 0, zz, t).put('tower-balcony', WHITE, (u * l) / 4, 52, 1.2, { size: [15, 9, 5.6], seen: 9 }); }
  domed(b, 0, p.high, -162, 0.6); for (const s of [-1, 1]) { domed(b, s * 108, p.high, -262, 0.72); domed(b, s * 112, p.high, -176, 0.46); spire(b, s * 60, p.high, -302, 0.6); spire(b, s * 152, p.high, -214, 0.5); }
}

const TOWER: Say[] = [
  { what: 'A thick shaft the colour of bone, a little short of a hundred spans high. That is some six hundred feet.', basis: 'book', src: book('NS', 4, ['TSR', 47]) },
  { what: 'Broad steps lead up to carved doors so wide that a dozen people could walk in side by side. They stand open.', basis: 'book', src: book('TSR', 1) },
  { what: 'The steps and their landing look out over the Great Square, between the two wings.', basis: 'book', src: book('TGS', 46) },
  { what: 'The roof is flat, with a wall round it that comes to the waist.', basis: 'book', src: book('ToM', 15) },
  { what: 'Domes and slender spires crowd round its foot.', basis: 'book', src: book('TDR', 11) },
  { what: 'The Accepted live round a hollow in the west wing, on galleries with stone rails. Evergreens grow in the small garden at the bottom.', basis: 'book', src: book('NS', 3, ['TDR', 25]) },
  { what: 'The east wing has such a hollow too, for the novices, and we made it the same.', basis: 'inferred', src: book('NS', 3), why: 'Their quarters are told of as the same kind of place.' },
  { what: 'Windows, balconies and rooftops look down into the Traitor’s Court, which is paved with stone.', basis: 'book', src: book('TDR', 22, ['NS', 14]) },
  { what: 'The court lies in a small palace at the back of the Tower.', basis: 'guess', why: 'The books never say where it is.' },
  { what: 'It has forty rows of windows, and its wings have fifteen.', basis: 'inferred', src: book('NS', 3), why: 'Floors are counted often enough in the books to come near it.' },
  { what: 'It looks south-east, its east wing to the north-east and its west wing to the south-west.', basis: 'inferred', src: book('TGS', 46), why: 'The square is east of it and lies between the wings, and the wings are called east and west. This is the one way all three can be true.' },
  { what: 'The ribs up its sides, the flames and vines, the statues and the shape of its domes.', basis: 'guess', why: 'The books say little about its carving. The domes are buds of water lilies, to be like no other land’s.' },
];
const GROUND = [1060, 960] as const;
export const tower: Building = { id: 'white-tower', name: 'The White Tower', place: 'white-tower', ground: GROUND, sign: null, says: TOWER, inside, build(b) { theTower(b); } };
export const towerHoled: Building = {
  id: 'white-tower-holed', name: 'The White Tower after the raid', place: 'white-tower', ground: GROUND, sign: null,
  says: [
    { what: 'Black holes are torn in its sides. None of them can be seen from the Great Square.', basis: 'book', src: book('TGS', 45, ['TGS', 46]) },
    { what: 'The roof and the far wall of the east wing are gone, its dome has come down, and rubble fills the court.', basis: 'book', src: book('TGS', 41, ['TGS', 46]) },
    { what: 'Which floors were hit, and how many holes there are.', basis: 'guess', why: 'The raid is told from inside, by night.' },
  ],
  build(b) { theTower(b, 'holed'); },
};
export { PORCH };
