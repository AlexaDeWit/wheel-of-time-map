// Falme's harbour, in the months the Seanchan hold it: the towers on the cliff at its mouth, the docks, and an inn for the
// merchants at the other end of town.
import { Biome, type HistorySource } from '../../contracts';
import { DARK, GRASS, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { pierOut } from '../ships/harbour';
import { greatship, smack } from '../ships/moor';
import { SAYS, WALL, entry, hang, lamp, pane, paved, shell, spread, wallTo, type Sides } from './build';
import { BLUE, CUT, DIRT, DRIFT, GOLD, PALE, SEA, STONE, WHITE, WOOD } from './mats';

const HORSES: readonly (readonly [Mat, number])[] = [[`wood|${Biome.Rock}`, 0.55], [`wood|${Biome.City}`, 0.85], [`wood|${Biome.Blight}`, 1.1]], CANVAS: Mat = `sail|${Biome.Snow}`;
/** Water with an edge straight across, z to z. */
const water = (b: Raise, x: number, z: number, w: number, d: number) => b.put('wild-water', WATER, x, 0, z, { size: [w, 0.1, d], seen: 0 });

const HOOK: HistorySource = { work: 'Hook Head, Irish Lights', url: 'https://www.irishlights.ie/tourism/our-lighthouses/hook-head.aspx', note: 'Read for a round stone tower of the 1200s on a headland at a harbour’s mouth: its size, its stair inside the wall, and the keepers who burned wood on its top for centuries.' };
const CLIFF = 120;
/** A round tower of rough stone: a battered foot, slits, and a walk round its top. */
function watch(b: Raise, x: number, z: number, high: number, wide: number, door: number) {
  const at = b.from(x, 0, z, door), k = wide / 36;
  at.put('drum', STONE, 0, 0, 0, { size: [wide, high, wide], seen: 0, shade: WALL * 1.15 }).put('drum-top', STONE, 0, high - 5, 0, { size: [42 * k, 12, 42 * k], seen: 0, shade: WALL * 1.3 });
  for (let i = 0; i < Math.round(high / 11); i++) { const a = i * 2.1 + 1, r = wide / 2 - 0.78; at.from(r * Math.sin(a), 6 + i * 10, r * Math.cos(a), -a).put('arrowslit', STONE, 0, 0, 0, { shade: WALL * 1.3 }); }
  entry(at.from(0, 0, wide / 2 - 0.5), 0, WOOD, { foot: 1.2, high: 7.4, wide: 4.6 });
  return at;
}
export const towers: Building = {
  id: 'watchers-towers', name: 'The towers of the Watchers Over the Waves', place: 'falme', ground: [430, 330],
  sign: null,
  says: [
    { what: 'High cliffs run out to the harbour’s mouth on both sides. The towers are on top of one, where every ship that comes in must pass under them.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    { what: 'From one tower a cage hangs over the edge. The Seanchan put the First Watcher in it, and when that one dies another has to be chosen.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    { what: 'The Watchers keep a lookout for the armies that Artur Hawkwing sent over the Aryth Ocean.', basis: 'book', src: [{ book: 'TGH', ch: 7 }, { book: 'TGH', ch: 29 }] },
    { what: 'It is the same dark stone as in Falme.', basis: 'guess', why: 'The book does not say what the towers are built of. The town’s houses are dark stone.' },
    { what: 'Round towers with a stair in the wall and a fire on the tallest, sixty feet to its walk.', basis: 'history', read: [HOOK], why: 'The tower at Hook Head has watched over a harbour’s mouth for 800 years, and is like this. The books give no shape.' },
    { what: 'Three towers, the wall between them, and the low house where the Watchers live.', basis: 'guess', why: 'The book speaks of towers and of a community that keeps them, and counts neither.' },
    { what: 'The cage is empty here.', basis: 'guess', why: 'Ours. We would rather not draw a prisoner.' },
  ],
  build(b) {
    water(b, 0, 0, 424, 324);
    // The head of the cliff, and the land that runs back from it.
    const rock = (x: number, z: number, turn: number, w: number, d: number, high: number, sides: readonly ('front' | 'back' | 'left' | 'right')[]) => {
      const c = b.from(x, high - CLIFF, z, turn), f = c.walls(w - 8, d - 8); c.put('terrace', STONE, 0, 0, 0, { size: [w, CLIFF, d], seen: 0, shade: WALL * 1.3 });
      for (const k of sides) { const long = (k === 'front' || k === 'back' ? w : d) - 8, n = Math.ceil(long / 130); for (let i = 0; i < n; i++) f[k].put('terrace-cliff', STONE, ((i + 0.5) / n - 0.5) * long, 0, 0, { size: [long / n, CLIFF + 0.6, 13 + 1.4 * ((i * 2 + f[k].parts.length) % 3)], seen: 0, shade: WALL * (1.12 + 0.07 * ((i + f[k].parts.length) % 4)) }); }
    };
    rock(-12, -42, 0, 300, 180, CLIFF, ['front', 'back', 'left', 'right']);
    rock(-92, 42, 0.32, 104, 62, 102, ['front', 'left', 'right']); rock(-8, 40, -0.2, 74, 56, 88, ['front', 'left', 'right']); rock(136, -34, 0.5, 78, 92, 104, ['front', 'left', 'right']); rock(52, 30, 0.16, 62, 50, 64, ['front', 'left', 'right']); rock(-158, -60, -0.3, 62, 90, 84, ['front', 'left', 'back']); rock(146, 24, 0.7, 50, 50, 52, ['front', 'left', 'right']);
    for (const [x, z, s] of [[182, 78, 20], [158, 104, 13], [60, 96, 17], [-60, 112, 22], [-176, 60, 16], [190, -60, 14]]) b.put('mound', STONE, x, -1, z, { size: [s * 1.3, s * 0.7, s], seen: 0, shade: WALL * 1.2 });
    const top = b.from(-12, CLIFF, -42); top.put('yard', GRASS, 0, 0.1, 0, { size: [296, 0.3, 176], seen: 0, shade: 0.9 }); top.put('strip', DIRT, 20, 0.2, 2, { size: [150, 0.3, 8], seen: 0 });
    // The tallest stands at the edge over the ships' way, with the fire and the cage.
    watch(top, 92, 68, 62, 38, Math.PI * 0.8); top.put('box', STONE, 92, 61.5, 68, { size: [3, 8.2, 3], seen: 0, shade: WALL * 1.2 }).put('brazier', DARK, 92, 69.5, 68, { size: [4.6, 6, 4.6], seen: 0 }).put('embers', 'glow', 92, 74.4, 68, { seen: 1 });
    const hung = b.parts.length; // the Seanchan put it there
    const arm = top.from(92, 0, 68); arm.put('box', WOOD, 0, 63.4, 24, { size: [1.3, 1.5, 34], seen: 0 }); arm.from(0, 48, 20.4, 0).put('strut', WOOD, 0, 0, 0, { seen: 3 }); arm.put('cage', DARK, 0, 47.6, 38.6, { seen: 0, shade: 0.9 });
    for (const p of b.parts.slice(hung)) p.when = 'falme-fleet';
    watch(top, -4, 56, 42, 31, Math.PI); watch(top, 108, -44, 36, 28, Math.PI * 0.4);
    const wall = (x0: number, z0: number, x1: number, z1: number) => wallTo(top, [x0, z0], [x1, z1], 10);
    wall(12, 58, 73, 66); wall(100, 48, 107, -30); wall(-20, 54, -74, 44); wall(-74, 44, -84, -52); wall(-84, -52, -18, -66); wall(4, -66, 94, -52);
    for (const x of [-18, 4]) top.put('box', PALE, x, 0, -66, { size: [3, 12, 3], seen: 0, shade: CUT });
    // Where they live: low, of the town's kind, with its back to the sea.
    const box = { w: 60, deep: 24, h: 11, rise: 14, storeys: 1 }, h = top.from(-28, 0, 8, Math.PI), s = shell(h, box); spread(5, 55).forEach((x, i) => { if (i !== 2) pane(s.front, x, 3, 8, BLUE); pane(s.back, x, 3.4, 8, BLUE, { stone: false }); }); entry(s.front, 0, BLUE, { high: 7 }); lamp(s.front, 5, 6.6);
    const shed = top.from(54, 0, -30, 0.3), t = shell(shed, { w: 32, deep: 24, h: 9, rise: 12.5, storeys: 1 }, { stacks: 0 }); t.front.put('barn-door', WOOD, 0, 0, 0.75, { size: [8.4, 7.8, undefined] });
    for (let i = 0; i < 3; i++) t.front.put('firewood', WOOD, 24 + i * 8.4, 0, 1.4, { size: [8.4, 6.2, undefined], shade: 0.9 + 0.1 * i }); // for the fire
    top.put('well', STONE, 16, 0, -24, { shade: WALL * 2 }); for (const [x, z] of [[-60, 24], [-60, -22]]) { top.put('bed', PALE, x, 0, z, { shade: CUT }).put('soil', DIRT, x, 0, z, { shade: 0.6 }); }
  },
};

const PORT = SAYS.loft.read;
const BAY = 400, QUAY = 10;
/** A warehouse: two or three floors under slate, doors to the quay, and a hoist over them. */
function warehouse(b: Raise, w: number, deep: number, storeys: number, shut = false): Sides {
  const box = { w, deep, h: storeys * 11.5, rise: 17, storeys }, s = shell(b, box, { stacks: 0 }), n = Math.round(w / 13);
  for (const wall of [s.front, s.back]) for (let k = 0; k < storeys; k++) spread(n, w * 0.95).forEach((x, i) => { if (k || wall === s.back) { if (!(wall === s.front && Math.abs(i - (n - 1) / 2) < 0.6)) pane(wall, x, k * 11.5 + 3.4, 7.4, WOOD, { stone: wall === s.front, high: 0.85 }); } });
  const doors = shut ? [0] : w > 56 ? [-w / 4, w / 4] : [0]; for (const x of doors) s.front.put('barn-door', WOOD, x, 0.2, 0.75, { size: [11, 10.2, undefined], shade: 0.95 });
  if (shut) for (const y of [3, 6.8]) s.front.put('box', DRIFT, 0, y, 1.5, { size: [14, 0.9, 0.6], seen: 2 });
  for (let k = 1; k < storeys; k++) s.front.put('barn-door', BLUE, 0, k * 11.5 + 1, 0.4, { size: [8, 7.6, undefined] });
  s.front.put('hoist', WOOD, 0, storeys * 11.5 - 4.6, 0.3, { size: [undefined, 9, undefined] });
  for (const side of [s.left, s.right]) for (const x of [-deep / 4, deep / 4]) pane(side, x, (storeys - 1) * 11.5 + 3.4, 7.4, WOOD, { stone: false, high: 0.85 });
  return s;
}
export const docks: Building = {
  id: 'falme-docks', name: 'The docks of Falme', place: 'falme', ground: [1060, 700],
  sign: null,
  says: [
    { what: 'Stone docks on a round harbour, at the foot of streets that climb the hollow behind.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
    { what: 'Warehouses line them. Out of one comes a Seanchan with a grolm.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] },
    { what: 'Seanchan ships fill the harbour, tall and square, blunt at the bow, with a wooden tower at each end and ribs in their sails.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TSR', ch: 1 }] },
    { what: 'The local boats have sharp bows and sails set aslant.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    { what: 'There are gulls, one of them on a piling, and the air smells of salt and pitch.', basis: 'book', src: [{ book: 'TGH', ch: 43 }, { book: 'TGH', ch: 45 }] },
    { what: 'There are hoists over the warehouse doors, and nets spread to dry.', basis: 'history', read: PORT, why: 'Stone fishing ports like those of Fife had both.' },
    SAYS.stone, SAYS.gables,
    { what: 'The size of the harbour, its four piers, which warehouse held the beast, and three ships where the book has far more.', basis: 'guess', why: 'The book counts hundreds of ships and no piers. This is a part of the harbour.' },
  ],
  build(b) {
    const mid = b.from(0, 0, 225), N = 11, half = (62 / 180) * Math.PI, each = (2 * half) / N;
    for (const [z0, z1] of [[-220, -185], [-185, -130], [-130, -60], [-60, 20], [20, 345]]) water(b, 0, (z0 + z1) / 2, Math.min(790, 2 * Math.sqrt(Math.max(0, 452 ** 2 - (225 - z1) ** 2))), z1 - z0);
    for (let i = 0; i < N; i++) {
      const a = -half + (i + 0.5) * each, chord = 2 * BAY * Math.tan(each / 2), deep = i < 1 || i > N - 2 ? 90 : 112, outer = 2 * (BAY + deep) * Math.tan(each / 2) + 2, land = mid.from(BAY * Math.sin(a), 0, -BAY * Math.cos(a), a);
      land.put('terrace', STONE, 0, 0, -deep / 2, { size: [outer, QUAY + (i % 2) * 0.05, deep], seen: 0, shade: WALL * 1.25 });
      const face = land.from(0, 0, 0.1); face.bays('rubblework', STONE, chord, 0, { size: [undefined, QUAY - 0.8], seen: 0, shade: WALL * 1.35 }); face.bays('kerb', PALE, chord, QUAY - 0.9, { z: -1.2, seen: 3, shade: CUT });
      const q = land.from(0, QUAY + 0.05, 0); paved(q, chord + 1.4, 25, 0, -15); for (const k of [-0.28, 0.28]) q.put('bollard', PALE, k * chord, 0.3, -4.4, { seen: 3, shade: CUT * 0.9 });
      const w = [62, 46, 58, 70, 44][i % 5], d = b.between(34, 40); if (i === 5) continue; // where the street comes down
      const s = warehouse(q.from(b.between(-4, 4), 0, -30 - d / 2), w, d, [2, 3, 2, 2, 3][i % 5], i === 7);
      if (i % 3 === 0) s.front.put('crates', WOOD, w / 2 - 7, 0.3, 2.4, { shade: 1.1 }); else if (i % 3 === 1) for (const x of [0, 2.5, 5]) s.front.put('barrel', WOOD, -w / 2 + 4 + x, 0.3, 2.6, { shade: 1 + x * 0.04 }); else s.front.put('creels', WOOD, -w / 2 + 6, 0.3, 3, { shade: 1.1 });
      if (i === 1 || i === 9) q.from(0, 0, -9, 0.15).put('net-rack', DRIFT, 0, 0.3, 0);
    }
    // The street that climbs into the town between its first houses.
    const street = mid.from(0, QUAY, -BAY - 26); paved(street, 24, 62, 0, -36); for (const e of [-1, 1]) { const h = street.from(e * 32, 0, -52, e * -Math.PI / 2), box = { w: 40, deep: 28, h: 12, rise: 15, storeys: 1 }, s = shell(h, box, { stacks: 1 }); spread(3, 36).forEach((x, i) => { if (i !== 1) pane(s.front, x, 3.2, 8, BLUE); pane(s.back, x, 3.2, 8, BLUE, { stone: false }); }); entry(s.front, 0, BLUE, { foot: 1.8, high: 7 }); }
    // Two piers of stone and two of timber.
    const on = (deg: number) => { const a = (deg / 180) * Math.PI; return mid.from((BAY - 1) * Math.sin(a), 0, -(BAY - 1) * Math.cos(a), a + Math.PI / 2); };
    const stone = (deg: number, long: number) => { const f = on(deg); f.put('block', STONE, long / 2 - 2, 0, 0, { size: [long + 4, QUAY - 0.2, 24], seen: 0, shade: WALL * 1.25 }); for (const e of [-1, 1]) { const g = f.from(long / 2, 0, e * 12, e < 0 ? Math.PI : 0); g.bays('rubblework', STONE, long, 0, { size: [undefined, QUAY - 1], seen: 0, shade: WALL * 1.35 }); g.bays('kerb', PALE, long, QUAY - 0.9, { z: -1.1, seen: 3, shade: CUT }); } const t = f.from(0, QUAY - 0.2, 0); paved(t, long - 2, 20, long / 2, 0); for (let x = 30; x < long; x += 44) for (const e of [-1, 1]) t.put('bollard', PALE, x, 0.3, e * 9, { seen: 3, shade: CUT * 0.9 }); t.from(long - 36, 0.3, 0, 1.57).put('crane', WOOD, 0, 0, 0, { size: [9, 30, 26], seen: 0 }); for (const x of [34, 74]) t.put('crates', WOOD, x, 0.3, -5, { shade: 1.05 }); return f; };
    const west = stone(-36, 230), east = stone(34, 220);
    const before = b.parts.length; greatship(west, 150, 54, { turn: Math.PI }); greatship(east, 146, -54, { shade: 1.15 }); greatship(mid, -14, -24, { turn: 0.35, shade: 1.45 });
    for (const p of b.parts.slice(before)) p.when = 'falme-fleet';
    for (const [deg, long] of [[-10, 130], [12, 120]] as const) { const f = on(deg); pierOut(f, long, WOOD, { crane: null, shade: 1.15 }); f.put('box', WOOD, -1, 8, 0, { size: [6, QUAY - 7.8, 20], seen: 3 }); for (const [x, e, t] of [[36, -1, 0], [88, -1, Math.PI], [42, 1, Math.PI], [92, 1, 0]] as const) if (b.rng() < 0.85) smack(f, x, e * 20, { turn: t, shade: b.between(0.8, 1.2), hull: x > 80 ? BLUE : WOOD }); f.put('beast-gull', WHITE, long - 6, 10.8, e10(deg)); }
    for (const [deg, x] of [[-54, 24], [-50, 24], [52, 22], [57, 24]]) { const a = (deg / 180) * Math.PI; smack(mid, (BAY - x) * Math.sin(a), -(BAY - x) * Math.cos(a), { turn: a, shade: b.between(0.85, 1.2) }); }
    for (const [x, y, z, t] of [[30, QUAY + 2.6, 9, 1], [74, QUAY + 2.6, -9, 2.4], [118, QUAY + 2.6, 9, 0.4]]) west.put('beast-gull', WHITE, x, y + 1, z, { turn: t });
  },
};
/** The side of a pier on which a pile stands high, for a gull. */
const e10 = (deg: number) => (deg < 0 ? 10.4 : -10.4);

export const merchants: Building = {
  id: 'falme-merchants-inn', name: 'A merchants’ inn at the top of Falme', place: 'falme', ground: [230, 290],
  sign: { what: 'The sign is a gold wagon wheel.', basis: 'guess', why: 'The book names none of these inns. A wheel would tell a wagoner what it wants to.' },
  says: [
    { what: 'Falme has no wall. Where its streets give way to the hills are the inns for merchants who trade inland, with their wagon yards and stables.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    { what: 'Horses crowd to the fences of the lots, and wagons wait in lines.', basis: 'book', src: [{ book: 'TGH', ch: 45 }] },
    { what: 'The street before it is dirt. Cobbles begin lower down.', basis: 'book', src: [{ book: 'TGH', ch: 45 }] },
    { what: 'Two stables are so close that two men could hardly pass between them.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] },
    SAYS.taller, SAYS.squat, SAYS.stone, { what: 'Stone steps lead up to the door, as elsewhere in the town.', basis: 'inferred', src: [{ book: 'TGH', ch: 46 }], why: 'Soldiers shelter behind such steps in another street.' }, SAYS.gables, SAYS.shutters,
    { what: 'Three storeys, a carriage arch, a wheelwright’s shed, and how yard and lots lie.', basis: 'guess', why: 'Wheelwrights and smiths work in these streets (TGH 45). The rest is how such inns were laid out.' },
  ],
  build(b) {
    const box = { w: 82, deep: 36, h: 32, rise: 21, storeys: 3 }, at = b.from(-50 + 34, 0, 106), s = shell(at, box), xs = spread(8, 78);
    b.put('strip', DIRT, 0, 0, 136, { size: [226, 0.2, 16], seen: 0 }).put('yard', DIRT, -10, 0.02, 0, { size: [206, 0.2, 196], seen: 0 });
    for (let k = 0; k < 3; k++) xs.forEach((x, i) => { if (!(k === 0 && i === 3)) pane(s.front, x, k * 10.7 + (k ? 2.6 : 3.6), 8.4, BLUE); if (!(k === 0 && i === 4)) pane(s.back, x, k * 10.7 + 3, 8.4, BLUE, { stone: false }); });
    for (const side of [s.left, s.right]) for (let k = 0; k < 3; k++) for (const x of [-9, 9]) pane(side, x, k * 10.7 + 3, 8, BLUE, { stone: false });
    entry(s.front, xs[3], BLUE, { foot: 2.4, high: 7.8, wide: 5.6 }); entry(s.back, xs[4], WOOD, { high: 7.2 }); for (const e of [-1, 1]) lamp(s.front, xs[3] + e * 5.3, 8.4);
    hang(s.front, xs[5] - 4.9, 12, [['wheel', GOLD, 1.1]], SEA);
    for (const x of spread(3, 62)) { const t = 0.28, z = (box.deep / 2) * (1 - t); at.put('dormer', BLUE, x, box.h + box.rise * t - 0.4, z - 2.4).put('dormer-roof', PALE, x, box.h + box.rise * t + 3.9, z - 2.2, { shade: 0.34 }); }
    s.front.put('bench', DRIFT, -30, 0, 2).put('bench', DRIFT, 22, 0, 2);
    // Two stables with a slit between them, along the left of the yard.
    for (const [z, w, n] of [[34, 62, 2], [-37, 70, 3]] as const) { const st = shell(b.from(-90, 0, z, -Math.PI / 2), { w, deep: 30, h: 12, rise: 15, storeys: 1 }, { stacks: 0 }); for (const x of spread(n, w)) st.front.put('barn-door', WOOD, x, 0, 0.75, { size: [9.4, 9, undefined] }); for (const x of spread(n + 1, w * 0.96)) st.back.put('window-small', WOOD, x, 5.4, 0.3); st.front.put('trough', 'stone', w / 2 - 10, 0, 4.2); }
    // The wagons.
    const COATS: readonly (readonly [Mat, number])[] = [[WOOD, 1.2], [BLUE, 1], [DRIFT, 0.9], [WOOD, 0.9]];
    for (let i = 0; i < 4; i++) for (const row of [0, 1]) { if (row && i % 2) continue; const f = b.from(-46 + i * 17, 0, 50 - row * 42, Math.PI / 2 + b.between(-0.05, 0.05)), [mat, tone] = COATS[(i + row) % 4]; f.put('wagon', mat, 0, 0, 0, { seen: 0, shade: tone }); if ((i + row) % 3) f.put('wagon-canvas', CANVAS, 0, 4, 0, { seen: 0, shade: 0.95 }); }
    // The horse lot, behind its fence.
    const X = 40, Z = -66, W = 124, D = 96, lot = b.from(X, 0, Z); for (const [k, w] of [['front', W], ['back', W], ['left', D], ['right', D]] as const) lot.walls(W, D)[k].bays('fence', DRIFT, w, 0, { seen: 0 });
    for (let i = 0; i < 26; i++) { const row = i % 13, side = i < 13, [mat, tone] = HORSES[i % 3], k = b.between(0.92, 1.08), edge = b.between(6, 9); lot.put(b.rng() < 0.3 ? 'beast-horse-grazing' : 'beast-horse', mat, side ? -W / 2 + 7 + row * 9 : b.between(-W / 2 + 12, W / 2 - 12), 0, side ? D / 2 - edge : D / 2 - 20 - (row * 60) / 13, { size: [8 * k, 8 * k, 2 * k], turn: side ? Math.PI / 2 + b.between(-0.3, 0.3) : b.between(0, 6), seen: 0, shade: tone }); }
    for (const [x, z] of [[-30, -20], [34, -28]]) lot.put('hay', GOLD, x, 0, z, { shade: 0.85 }); lot.put('trough', 'stone', 10, 0, -38);
    // The wheelwright's shed, open to the yard.
    const sh = b.from(88, 0, 34, Math.PI / 2), ws = shell(sh, { w: 44, deep: 24, h: 11, rise: 13, storeys: 1 }, { stacks: 1 }); ws.front.put('box', DARK, 6, 0.2, 0.3, { size: [20, 9, 0.6], seen: 0, shade: 0.3 }); for (const x of [-4, 6, 16]) ws.front.put('box', WOOD, x, 0, 1, { size: [0.9, 9.4, 0.9], seen: 3 }); ws.front.put('box', WOOD, 6, 9, 0.9, { size: [22, 0.9, 1.1], seen: 3 }); pane(ws.front, -15, 3.4, 8, WOOD);
    for (const [x, tilt] of [[-8, 1], [12.4, 0.9], [18.6, 1.05]]) ws.front.put('wheel', WOOD, x, 0, 1.9, { size: [5 * tilt, 4.4 * tilt, 0.4], shade: 1.2, seen: 2 }); ws.front.put('firewood', WOOD, -18, 0, 5);
    b.from(-82, 0, 90).bays('fence', DRIFT, 48, 0, { seen: 0 }); wallTo(b, [26, 106], [44, 106]); wallTo(b, [70, 106], [106, 106]); for (const x of [45.5, 68.5]) b.put('box', PALE, x, 0, 106, { size: [3, 11, 3], seen: 0, shade: CUT }); wallTo(b, [106, 106], [106, 58]); wallTo(b, [-106, 90], [-106, 66]);
    b.put('strip', DIRT, 57, 0.05, 112, { size: [20, 0.25, 34], seen: 0 });
  },
};
