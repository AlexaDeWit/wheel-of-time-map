// The ruins that people of the story walk past: forts, towers, a manor, an arch, and the remains of whole cities.
import type { Building, Raise } from '../format';
import { blocks, bramble, grass, hill, mound, shell, src, wallLine, wood } from './build';
import { BRICK, BRUSH, EARTH, GRAY, LIGHT, MOSS, PLASTER, SNOW, STONE, TILE, TURF, WOOD } from './stuffs';

const E23 = src(['EotW', 23]);
const ROUND = 6.28319;
export const hillFort: Building = {
  id: 'caemlyn-road-hill-fort', name: 'The hill fort in the forest', place: 'caemlyn-road-hill-fort', ground: [360, 320], sign: null,
  says: [
    { what: 'Tall ramparts of stone ring the top of a hill, and the stone houses inside have lost their roofs.', basis: 'book', src: E23 },
    { what: 'The forest has all of it. Trees grow in the houses and on the walls, and webs of old creeper hold the blocks together.', basis: 'book', src: E23 },
    { what: 'Perrin and Egwene pass it on foot, some days before they meet Elyas. Nobody says who built it.', basis: 'book', src: E23 },
    { what: 'The ring with one gate, and the number of houses.', basis: 'history', why: 'Hill forts follow the edge of their hill, with huts close under the wall.', read: [{ work: 'Iron Age Communities in Britain', author: 'Barry Cunliffe', note: 'Ramparts along the contour, one or two gates, and round or square huts inside.' }] },
    { what: 'How the trees hold the walls.', basis: 'history', why: 'Strangler roots both break and hold old stone.', read: [{ work: 'Angkor and the Khmer Civilization', author: 'Michael D. Coe', note: 'At Ta Prohm the trees were left standing on the walls.' }] },
  ],
  build(b) {
    b.put('wild-hill', TURF, 0, 0, 0, { size: [350, 34, 310], seen: 0, shade: 1.25 }); const g = (x: number, z: number) => mound(x, z, 350, 34, 310), ring = (i: number, k = 1): readonly [number, number] => { const a = ((i + 0.5) / 16) * ROUND; return [102 * k * Math.sin(a), 88 * k * Math.cos(a)]; }, foot = g(0, 88) - 3;
    wallLine(b, Array.from({ length: 16 }, (_, i) => ring(i)), (x, z) => 21 + 9 * Math.sin(x * 0.06 + 1) * Math.cos(z * 0.05) - (z > 70 && Math.abs(x) < 24 ? 8 : 0), { thick: 3.2, vines: 0.6, roots: 0.2, y: foot }); for (const s of [-1, 1]) b.put('tower-snapped', STONE, s * 24, foot, 88, { size: [20, 34, 20], turn: s, seen: 0, shade: GRAY });
    for (const [x, z, w, d, t] of [[-56, 22, 30, 22, 0.5], [-40, -38, 34, 22, -0.4], [14, -52, 30, 20, 0.1], [56, -22, 32, 22, -0.9], [50, 30, 26, 20, 1.1], [0, -4, 44, 26, 0]] as const) { const h = b.from(x, g(x, z) - 1.4, z, t); shell(h, w, d, 11); h.tree(-w * 0.16, -d * 0.14, b.between(44, 62)); }
    wood(b, 340, 300, 60, (x, z) => { const r = Math.hypot(x / 102, z / 88); return r > 1.14 || (r < 0.82 && b.rng() < 0.4); }, { low: 44, high: 70, lift: g }); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = b.between(20, 84); bramble(b, r * Math.sin(a), r * Math.cos(a), g(r * Math.sin(a), r * Math.cos(a)) - 0.5); } blocks(b, 260, 240, 46, { big: 4.5, y: g, free: (x, z) => Math.hypot(x, z) > 90 });
  },
};
export const leaning: Building = {
  id: 'leaning-tower-oak', name: 'The tower that leans on an oak', place: 'leaning-tower-oak', ground: [170, 160], sign: null,
  says: [
    { what: 'A lone stone tower with a broken top, brown with old moss, leans on a huge oak.', basis: 'book', src: E23 },
    { what: 'The roots of the tree are slowly pushing it over.', basis: 'book', src: E23 },
    { what: 'How high it still is, and its slits.', basis: 'guess', why: 'Neither is told.' },
  ],
  build(b) {
    b.put('leaning-tower', STONE, -10, 0, 0, { seen: 0, shade: GRAY }); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.from(-10 - 9.9 * Math.sin(a), -0.5, 9.9 * Math.cos(a), a).put('creeper', i % 3 ? MOSS : 'leaf', 0, 0, -0.6, { size: [9, b.between(7, 15), undefined], seen: 0, shade: 0.62 }); }
    b.tree(15, -2, 88, { wide: 84, kind: 'oak' }); for (let i = 0; i < 4; i++) b.put('roots', 'trunk', 13 - i * 4, -3.6 + i * 0.2, -4 + i * 3, { size: [13, 9, 8.6], turn: 0.5 + i * 0.7, seen: 0, shade: 0.85 }); blocks(b, 70, 60, 18, { big: 4, free: (x, z) => Math.hypot(x + 10, z) > 13 }); wood(b, 165, 155, 34, (x, z) => Math.hypot(x, z) > 56 && z < 34, { low: 40, high: 64 }); grass(b, 120, 110, 30, (x, z) => Math.hypot(x + 10, z) > 14); for (const [x, z] of [[-30, 14], [-6, 22], [30, 20]] as const) bramble(b, x, z);
  },
};
/** One straight wall of the manor, two storeys of bays, its outside to +z. */
function manorWall(b: Raise, n: number, left: number, door = -1) {
  const B = 16, Y = 11.5; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * B, v = left + 0.5 * Math.sin(i * 1.3 + b.rng() * 2), mat = b.rng() < 0.38 ? BRICK : PLASTER, shade = mat === BRICK ? 0.72 : 0.84, size = [B, Y, 1.9] as const, name = i === door ? 'manor-door' : v < 0.3 ? 'manor-stub' : 'manor-wall'; b.put(name, mat, x, 0, 0, { size: name === 'manor-stub' ? [B, 4.2, 1.9] : size, seen: 0, shade }); if (name === 'manor-stub') { b.put('spill-brick', BRICK, x, 0, 1, { size: [20, 4.6, 12], seen: 0, shade: 0.66 }); continue; } if (v > 0.55) b.put(v > 0.95 ? 'manor-wall' : v > 0.75 ? 'manor-torn' : i % 2 ? 'manor-falls' : 'manor-rises', b.rng() < 0.4 ? BRICK : mat, x, Y, 0, { size, seen: 0, shade }); if (v > 0.95) for (let k = 0; k < 4; k++) { const u = x - 6 + k * 4; b.from(u, 2 * Y, -1, 0).put('rafter', WOOD, 0, 0, 0, { seen: 2, shade: 0.7 }); if (b.rng() < 0.55) b.put('tile-rag', TILE, u + 2, 2 * Y + 0.5, -1, { seen: 0, shade: 1 }); } }
}
export const manor: Building = {
  id: 'hardan-manor', name: 'A dead manor house in Hardan', place: 'hardan-manor', ground: [300, 260], sign: null,
  says: [
    { what: 'The house is of plastered brick, built in a square round its courtyards. It spreads wide, and is two storeys high at the most. Most of the white plaster has gone.', basis: 'book', src: src(['TGH', 10]) },
    { what: 'A few rags of dark tile still cling to the rafters. Brush grows in the courtyards, and some walls have fallen open.', basis: 'book', src: src(['TGH', 10]) },
    { what: 'A lord of Hardan lived here. He would have had farms and orchards for a league around. His whole nation is gone, and even its name is almost forgotten.', basis: 'book', src: src(['TGH', 10]) },
    { what: 'Two courtyards, and where the gate is.', basis: 'guess', why: 'There is more than one. The rest is not told.' },
  ],
  build(b) {
    const W = 192, D = 144; for (const [dx, dz, t, n, door] of [[0, D / 2, 0, 12, 5], [0, -D / 2, Math.PI, 12, -1], [-W / 2, 0, Math.PI / 2, 9, -1], [W / 2, 0, -Math.PI / 2, 9, 4]] as const) { manorWall(b.from(dx, 0, dz, t), n, 0.62, door); const q = 30; manorWall(b.from(dx - q * Math.sin(t) * (t === 0 ? 0 : -1) * (Math.abs(t) === Math.PI / 2 ? -1 : 0), 0, dz - q * Math.cos(t), t + Math.PI), n - 4, 0.42, 3); } manorWall(b.from(-6, 0, 0, Math.PI / 2), 5, 0.45, 2); manorWall(b.from(20, 0, 0, -Math.PI / 2), 5, 0.4, 1);
    b.put('yard', EARTH, 0, 0.1, 0, { size: [280, 0.1, 240], seen: 0, shade: 0.9 }); for (let i = 0; i < 24; i++) bramble(b, b.between(-88, 88), b.between(-64, 64), 0, 1.1); grass(b, 290, 250, 70, () => true, BRUSH); for (const [x, z] of [[-48, 10], [-40, -22], [56, 4], [62, -24]] as const) b.tree(x, z, b.between(22, 36)); for (let i = 0; i < 9; i++) b.tree(-130 + i * 32, 112 + (i % 2) * 12, 16, { kind: 'fruit' });
  },
};
export const merrilor: Building = {
  id: 'merrilor-fortress', name: 'The ruined fortress at Merrilor', place: 'field-of-merrilor', ground: [340, 260], sign: null,
  says: [
    { what: 'Fallen towers and blocks of a great fortress lie along the north side of a wide grassland, covered in moss and almost hidden under chokevine.', basis: 'book', src: src(['ToM', 56]) },
    { what: 'Nations gather on this field to hear the Dragon Reborn. The Last Battle ends here.', basis: 'book', src: src(['ToM', 56], ['AMoL', 37]) },
    { what: 'How many towers, and how much of each.', basis: 'guess', why: 'Only towers, scattered stones and the vine are told.' },
    { what: 'Walls that lie flat in rows, as they fell.', basis: 'history', why: 'Castles whose walls were undermined lie like that.', read: [{ work: 'Medieval Military Technology', author: 'Kelly DeVries and Robert D. Smith', note: 'Undermining brings a wall down in one piece, outwards.' }] },
  ],
  build(b) {
    wallLine(b, [[-130, 30], [-116, -52], [-40, -84], [52, -78], [124, -30], [112, 48]], (x, z) => 11 + 11 * Math.sin(x * 0.05 + 2) * Math.cos(z * 0.04 + 1), { thick: 3.3, vines: 1, roots: 0.06 }); for (const [x, z, h, w, t] of [[-116, -52, 40, 34, 1], [-40, -84, 22, 32, 3], [52, -78, 58, 36, 5], [124, -30, 28, 34, 0.4]] as const) { b.put('tower-snapped', STONE, x, -1, z, { size: [w, h, w], turn: t, seen: 0, shade: GRAY }); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.from(x - (w / 2) * Math.sin(a), 0, z + (w / 2) * Math.cos(a), a).put('creeper', i % 3 ? 'leaf' : MOSS, 0, 0, -0.5, { size: [11, Math.min(15.5, h * b.between(0.35, 0.7)), undefined], seen: 0, shade: b.between(0.7, 1) }); } }
    for (const [x, z, t] of [[-70, 30, 0.3], [-10, 14, -0.2], [60, 26, 0.15]] as const) { const at = b.from(x, 0, z, t); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) at.put('stone-block', j ? STONE : MOSS, i * 8.4 - 17, -2.4, j * 6.3, { size: [8, 6, 6], turn: b.between(-0.1, 0.1), seen: 0, shade: GRAY * b.between(0.85, 1.1) }); for (let i = 0; i < 4; i++) bramble(at, i * 11 - 18, 3 * i, 1.5, 1.2); }
    blocks(b, 310, 220, 130, { big: 6.5, moss: 0.5 }); for (let i = 0; i < 44; i++) bramble(b, b.between(-150, 150), b.between(-100, 90), 0, 1.25); grass(b, 330, 250, 130); for (const [x, z] of [[-142, -84], [-88, -100], [8, -102], [102, -92], [148, 12]] as const) b.tree(x, z, b.between(30, 46));
  },
};
export const arch: Building = {
  id: 'coremanda-arch', name: 'The arch of Coremanda', place: 'coremanda-arch', ground: [170, 150], sign: null,
  says: [
    { what: 'Beside the road north of Caemlyn is an arch built of huge stones, finely cut. The carving on it is now too worn for anyone to read.', basis: 'book', src: src(['ACoS', 1]) },
    { what: 'Coremanda built it, one of the Ten Nations. Some say that it was the gate of a city, others that it stands for a battle.', basis: 'book', src: src(['ACoS', 1]) },
    { what: 'Its height, and the courses missing at one corner.', basis: 'guess', why: 'It is called huge, and no more.' },
  ],
  build(b) { b.put('strip', EARTH, 0, 0.1, 0, { size: [15, 0.1, 148], seen: 0, shade: 0.9 }).put('great-arch', STONE, 0, 0, 0, { seen: 0, shade: LIGHT }); blocks(b, 90, 50, 14, { big: 5, free: (x) => Math.abs(x) > 27, moss: 0.2, shade: LIGHT }); grass(b, 165, 145, 90, (x) => Math.abs(x) > 9); for (const s of [1, -1]) b.from(s * 20, 0, 6.6).put('creeper', 'leaf', s, 0, 0, { size: [8, 13, undefined], seen: 0, shade: 0.8 }); wood(b, 165, 145, 18, (x, z) => Math.abs(x) > 44 && Math.abs(z) > 20, { low: 28, high: 50 }); },
};
export const londaren: Building = {
  id: 'londaren-cor-remains', name: 'What is left of Londaren Cor', place: 'londaren-cor', ground: [260, 230], sign: null,
  says: [
    { what: 'The capital of Eharon was miles across, and Ogier built it. Now it is forest. Worked stones and bits of column lie about in it, and nowhere is there anything like a wall.', basis: 'book', src: src(['KoD', 8]) },
    { what: 'A sword of stone two spans long stands out of the ground. It must have belonged to some huge statue.', basis: 'book', src: src(['KoD', 8]) },
    { what: 'The sword is half buried, point down. It is drawn two spans from the ground up.', basis: 'guess', why: 'How it lies is not told clearly, and a blade that stands is easier to see.' },
    { what: 'Which columns are left.', basis: 'guess', why: 'They are only said to be there.' },
  ],
  build(b) {
    b.put('wild-stone-sword', STONE, 0, 0, 24, { turn: 0.3, seen: 0, shade: LIGHT }); const c: [number, number][] = []; for (let i = 0; i < 12; i++) { const x = -70 + i * 12.6, z = -24 + 3 * Math.sin(i); c.push([x, z]); if (i % 3 !== 2) b.put('column-broken', STONE, x, -0.6, z, { size: [7, b.between(3.4, 15), 7], turn: i, seen: 0, shade: GRAY }); else b.put('column-fallen', STONE, x, -1.4, z + 11, { size: [30, 4.6, 8], turn: 0.5 + i, seen: 0, shade: GRAY }); }
    blocks(b, 220, 190, 70, { big: 4.6, free: (x, z) => Math.hypot(x, z - 24) > 7 }); wood(b, 255, 225, 62, (x, z) => Math.hypot(x, z - 24) > 20 && c.every(([a, e]) => Math.hypot(x - a, z - e) > 7) && !(z > 0 && Math.abs(x) < 62), { low: 44, high: 74 }); grass(b, 240, 210, 110, (x, z) => Math.hypot(x, z - 24) > 3); for (let i = 0; i < 16; i++) bramble(b, b.between(-110, 110), b.between(-100, 10)); hill(b.from(70, 0, -62), 70, 7, 54, TURF, 1.3);
  },
};
export const mist: Building = {
  id: 'mountains-of-mist-remains', name: 'Half-buried halls in the Mountains of Mist', place: 'mountains-of-mist-ruins', ground: [280, 240], sign: null,
  says: [
    { what: 'In the high valleys above Perrin’s camp lie half-buried buildings and broken monuments. Whoever raised them is forgotten.', basis: 'book', src: src(['TDR', 1]) },
    { what: 'Snow lies here, among pine, leatherleaf and mountain holly.', basis: 'book', src: src(['TDR', 1]) },
    { what: 'A hall sunk up to its windows, a broken dome, a stump of a monument and a few columns.', basis: 'guess', why: 'No shape is told. We show what would be left of a city that the mountain slid over.' },
  ],
  build(b) {
    b.put('yard', SNOW, 0, 0.1, 0, { size: [278, 0.1, 238], seen: 0, shade: 0.98 }); const hall = b.from(-46, -15, -10, 0.25); for (const [dx, dz, t, n] of [[0, 28, 0, 5], [0, -28, Math.PI, 5], [-52, 0, Math.PI / 2, 3], [52, 0, -Math.PI / 2, 3]] as const) { const s = hall.from(dx, 0, dz, t); for (let i = 0; i < n; i++) s.put(['manor-wall', 'manor-torn', 'manor-falls', 'manor-wall', 'manor-rises'][(i + n + (t > 0 ? 2 : 0)) % 5], STONE, (i - (n - 1) / 2) * 20.8 * (n === 3 ? 0.9 : 1), 0, 0, { size: [20.8 * (n === 3 ? 0.9 : 1), 26, 3.4], seen: 0, shade: GRAY }); }
    hill(b.from(-50, 0, -50, 0.2), 150, 15, 62, SNOW, 0.96); hill(b.from(-112, 0, 6), 50, 9, 80, SNOW, 0.94); b.put('dome-round-half', STONE, 66, -9, -24, { size: undefined, turn: 2.2, seen: 0, shade: GRAY }); hill(b.from(86, 0, -60), 120, 20, 90, SNOW, 0.96); b.put('great-arch', STONE, 8, -30, 62, { turn: 0.5, seen: 0, shade: GRAY }); for (let i = 0; i < 6; i++) b.put('column-broken', STONE, 42 + i * 13, -1, 44 + 4 * i, { size: [6, b.between(4, 15), 6], turn: i, seen: 0, shade: GRAY });
    blocks(b, 230, 190, 46, { big: 5, moss: 0 }); for (let i = 0; i < 34; i++) { const k = b.between(0.6, 1.5), x = b.between(-120, 120), z = b.between(-100, 104); b.put('wild-hill', SNOW, x, -0.4, z, { size: [26 * k, 3 * k, 20 * k], turn: i, seen: 0, shade: b.between(0.92, 1) }); } wood(b, 270, 230, 44, (x, z) => Math.hypot(x + 46, z + 10) > 66 && Math.hypot(x - 66, z + 24) > 42 && !(z > 30 && Math.abs(x) < 60), { low: 36, high: 72, kind: 'pine' });
  },
};
