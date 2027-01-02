// Things from before the Breaking, or from nowhere at all: the Tower of Ghenjei, four Portal Stones, the golden spire, and
// what is left of Manetheren.
import type { Building } from '../format';
import { bramble, blocks, grass, hill, mound, src, wood } from './build';
import { HOLLOW } from './parts';
import { BARE, BRUSH, DUST, EARTH, GLAZED, GOLD, LIGHT, RIVER, STEEL, STONE, TURF, WOOD } from './stuffs';
import { Biome } from '../../contracts';
import { chance } from '../model';

const PORTAL = src(['Companion', 'Portal Stones']);
const STONES = { what: 'Portal Stones are older than the Age of Legends. With the One Power they lead to other lands, and to worlds that might have been.', basis: 'book', src: PORTAL } as const;
const SIGNS = { what: 'The shapes of the signs.', basis: 'guess', why: 'A few are told. We draw strokes of our own and copy no book’s art.' } as const;
export const ghenjei: Building = {
  id: 'tower-of-ghenjei', name: 'The Tower of Ghenjei', place: 'tower-of-ghenjei', ground: [360, 360], sign: null,
  says: [
    { what: 'The tower is of bright metal, like polished steel, and is forty feet thick and two hundred high. It has no seam, no mark and no rust.', basis: 'book', src: src(['EotW', 24], ['TSR', 28], ['ToM', 53]) },
    { what: 'It has no door and no window. It leads to the Aelfinn and Eelfinn, and it is hard to leave.', basis: 'book', src: src(['TSR', 28], ['ToM', 53]) },
    { what: 'The way in is a triangle, point down, drawn on the wall with a bronze knife, and a wavy line through it. White lines glow, and the steel between them goes.', basis: 'book', src: src(['ToM', 53]) },
    { what: 'The land round it is flat, with grass and thickets, and the Arinelle is a little way off.', basis: 'book', src: src(['EotW', 24], ['ToM', 53]) },
    { what: 'The door is drawn here as it was for a few moments only.', basis: 'inferred', src: src(['ToM', 53]), why: 'Otherwise there would be nothing at all to see on it.' },
    { what: 'Where each thicket stands.', basis: 'guess', why: 'Only the open ground next to the tower is told.' },
  ],
  build(b) {
    b.put('wild-steel-tower', STEEL, 0, 0, 0, { seen: 0, shade: 1.05 }).put('wild-door-dark', `stone|${Biome.BlastedLands}`, 0, 0, 20, { seen: 0, shade: 0.3 }).put('wild-door-lines', `glow|${Biome.Snow}`, 0, 0, 20, { seen: 2, shade: 1.8 });
    grass(b, 340, 340, 90, (x, z) => Math.hypot(x, z) > 26); for (let i = 0; i < 9; i++) { const a = i * 0.7 + b.rng() * 0.4, r = b.between(120, 160), x = r * Math.sin(a), z = r * Math.cos(a); if (Math.abs(a - 6.28) < 0.3 || a < 0.3) continue; for (let k = 0; k < 4; k++) b.tree(x + b.between(-15, 15), z + b.between(-15, 15), b.between(14, 30)); bramble(b, x + 9, z - 6); bramble(b, x - 12, z + 4); }
  },
};
const COLOURS = [`wall|${Biome.Ocean}`, `wall|${Biome.Shallows}`, `wall|${Biome.Forest}`, `wall|${Biome.Hills}`, `wall|${Biome.Steppe}`, `wall|${Biome.Desert}`, `wall|${Biome.Rock}`] as const;
export const steps: Building = {
  id: 'portal-stone-hollow', name: 'The Portal Stone with seven rings of steps', place: 'kinslayers-dagger', ground: [290, 290], sign: null,
  says: [
    { what: 'The hollow in the hills has a floor of white stone. Broad steps go round it in seven rings, and each ring has a colour of its own.', basis: 'book', src: src(['TGH', 13]) },
    { what: 'In the middle stands a tall gray cylinder, three spans high and a pace thick, covered with hundreds of signs, each with a line of script round it.', basis: 'book', src: src(['TGH', 13]) },
    { what: 'This is how it stands in a faded world that might have been, where Rand, Loial and Hurin woke up. In their own world it was a hollow with a half-buried stone.', basis: 'book', src: src(['TGH', 13]) }, STONES, SIGNS,
    { what: 'How wide and how high each step is.', basis: 'guess', why: 'They are only called broad.' },
  ],
  build(b) {
    b.put('terrace-bank', TURF, 0, 0, 0, { seen: 0, shade: 1.35 }).put('terrace-floor', 'whitestone', 0, 0, 0, { seen: 0 }); for (let i = 1; i <= HOLLOW.n; i++) b.put(`terrace-step-${i}`, COLOURS[i - 1], 0, 0, 0, { seen: 0, shade: 0.95 });
    b.put('wild-portal-stone', STONE, 0, 1, 0, { seen: 0, shade: LIGHT });
  },
};
export const fallen: Building = {
  id: 'portal-stone-rockfall', name: 'The Portal Stone under the rockfall', place: 'kinslayers-dagger-portal-stone', ground: [220, 200], sign: null,
  says: [
    { what: 'The stone lies against the side of a mountain, half buried by rocks that fell on it. Wind and water have blurred its signs.', basis: 'book', src: src(['TGH', 17]) },
    { what: 'There are no steps round the hollow any more. Pieces of stone turn up in it that are too smooth to be wild, red ones and blue ones.', basis: 'book', src: src(['TGH', 17]) },
    { what: 'The mountain is gray granite, with brush on it.', basis: 'book', src: src(['TGH', 17]) }, STONES, SIGNS,
    { what: 'How high the rocks are heaped, and where each coloured piece lies.', basis: 'guess', why: 'The book gives no measure of either.' },
  ],
  build(b) {
    const rise = (x: number, z: number) => Math.max(mound(x, z + 62, 210, 46, 130), mound(x + 6, z + 20, 76, 15, 64));
    b.put('wild-hill', STONE, 0, 0, -62, { size: [210, 46, 130], seen: 0, shade: 0.5 }).put('wild-hill', STONE, -6, 0, -20, { size: [76, 15, 64], seen: 0, shade: 0.54 });
    b.put('wild-portal-slant', STONE, 4, rise(4, 2) - 3.4, 2, { turn: 0.35, seen: 0, shade: LIGHT });
    for (let i = 0; i < 70; i++) { // the fall, thickest over the foot of the stone
      const a = b.between(0, 6.28), r = 46 * b.rng() ** 0.7, x = r * 1.1 * Math.cos(a) - 5, z = r * 0.8 * Math.sin(a) - 12, k = b.between(0.5, 1.5) * (r > 34 ? 0.7 : 1);
      if (z > 2 && Math.abs(x - 4) < 7) continue; // its face is open to the hollow
      b.put('stone-block', STONE, x, rise(x, z) - 1.2 * k, z, { size: [5 * k, 3.6 * k, 4.2 * k], turn: i * 1.3, seen: 0, shade: b.between(0.46, 0.64) });
    }
    for (const [i, [x, z, dye]] of ([[-26, 34, 0], [18, 40, 5], [34, 22, 0], [-8, 52, 5], [-44, 16, 5], [48, 46, 0]] as const).entries()) b.put('stone-block', COLOURS[dye], x, -0.9, z, { size: [b.between(2.4, 4.6), 1.9, b.between(1.8, 3)], turn: i * 1.9, seen: 2, shade: 0.95 });
    for (let i = 0; i < 26; i++) { const x = b.between(-95, 95), z = b.between(-60, 85); if (Math.hypot(x - 2, z) < 30) continue; b.put('scrub', i % 3 ? BRUSH : TURF, x, rise(x, z) - 0.3, z, { size: [b.between(5, 9), b.between(3, 5), b.between(5, 9)], turn: i, seen: 0, shade: 0.95 }); }
  },
};
export const end: Building = {
  id: 'portal-stone-hardan', name: 'The half-buried stone in Hardan', place: 'portal-stone-hardan', ground: [300, 300], sign: null,
  says: [
    { what: 'Ingtar makes camp in a hollow in Hardan, deep and nearly round. Loial sits down on a half-buried stone and finds that it was once a column, with marks on it.', basis: 'book', src: src(['TGH', 11]) },
    { what: 'Rand, Loial and Hurin sleep beside it, and wake up in another world.', basis: 'book', src: src(['TGH', 11], ['TGH', 13]) }, STONES, SIGNS,
    { what: 'How much of the stone shows, and where each bush stands.', basis: 'guess', why: 'It is called half buried. Scrub oak and leatherleaf grow in the hollow.' },
  ],
  build(b) {
    b.put('wild-rim', TURF, 0, 0, 0, { size: [290, 24, 270], seen: 0, shade: 1.3 }); b.put('wild-portal-lying', STONE, 0, -0.5, 0, { turn: 0.3, seen: 0, shade: LIGHT }); for (const [x, z] of [[-22, -8], [20, 14], [-26, 30], [14, -26]] as const) b.tree(x, z, 13, { kind: 'oak' }); grass(b, 150, 150, 46, (x, z) => Math.hypot(x, z) > 6 && Math.abs(x) < 24 && z > -30); for (const [x, z] of [[-17, 12], [16, -18], [22, 30]] as const) bramble(b, x, z); blocks(b, 60, 60, 7, { big: 2.4, free: (x, z) => Math.hypot(x, z) > 9 });
  },
};
export const grassland: Building = {
  id: 'portal-stone-tear', name: 'The Portal Stone on the hill near Tear', place: 'tear-portal-stones', ground: [230, 200], sign: null,
  says: [
    { what: 'A gray stone column, three spans long and a pace thick, lies half sunk in the side of a round hill, hidden by long grass.', basis: 'book', src: src(['TSR', 22]) },
    { what: 'It is carved all over. Each sign has a ring of script round it, in a tongue that nobody knows.', basis: 'book', src: src(['TSR', 22]) },
    { what: 'From here Rand takes hundreds of Aiel, Mat, Egwene and Moiraine to the Waste in one step.', basis: 'book', src: src(['TSR', 22], ['TSR', 23]) }, STONES, SIGNS,
    { what: 'The size of the hill and the few trees.', basis: 'guess', why: 'It is called round, with grass on it.' },
  ],
  build(b) {
    const W = 200, H = 30, D = 176, y = (x: number, z: number) => mound(x, z, W, H, D); hill(b, W, H, D, TURF, 1.35); const s = 56, h = y(0, s); b.put('wild-portal-lying', STONE, 0, h - 0.4, s, { turn: 0.06, seen: 0, shade: LIGHT });
    grass(b, 190, 166, 190, (x, z) => y(x, z) > 0.5 && !(Math.abs(x) < 9.5 && Math.abs(z - s) < 3.6), TURF, (x, z) => y(x, z) - 0.2); for (let i = 0; i < 14; i++) b.put('wild-grass', TURF, -12 + (i % 7) * 4, y(0, s + (i < 7 ? -5.5 : 5.5)) - 0.3, s + (i < 7 ? -6 : 6), { turn: i, shade: 1.05 }); for (const [x, z] of [[-70, -40], [-58, -62], [84, 10]] as const) b.tree(x, z, 32, { y: y(x, z) - 1 });
  },
};
export const waste: Building = {
  id: 'portal-stone-chaendaer', name: 'The Portal Stone on Chaendaer', place: 'chaendaer', ground: [200, 180], sign: null,
  says: [
    { what: 'A thick column comes slanting out of the dry slope of the mountain. Sand has worn it until the signs can hardly be told.', basis: 'book', src: src(['TSR', 23]) },
    { what: 'Rand, Mat, Egwene, Moiraine and hundreds of Aiel arrive here. Rhuidean lies in the valley below, under its dome of fog.', basis: 'book', src: src(['TSR', 23]) }, STONES, SIGNS,
    { what: 'The boulders and the dry brush.', basis: 'guess', why: 'They are usual on a slope of the Waste.' },
  ],
  build(b) {
    hill(b.from(0, 0, -4), 190, 8, 170, DUST, 0.9); b.put('wild-hill', DUST, -10, 0, -30, { size: [165, 34, 120], seen: 0, shade: 0.84 }); const h = mound(10, 50, 165, 34, 120), h2 = mound(0, 24, 190, 8, 170); b.put('wild-portal-slant', STONE, 0, Math.max(h, h2) - 0.6, 20, { turn: 0.5, seen: 0, shade: LIGHT * 1.05 });
    for (let i = 0; i < 22; i++) { const x = b.between(-80, 80), z = b.between(-20, 70), g = Math.max(mound(x + 10, z + 30, 165, 34, 120), mound(x, z + 4, 190, 8, 170)); if (Math.hypot(x, z - 20) < 12) continue; const k = b.between(0.08, 0.34); if (i % 3) b.put(b.pick(['wild-melt']), BARE, x, g - 1, z, { size: [22 * 0.32 * (1 + k), 9 * 0.34 * (1 + k), 20 * 0.32 * (1 + k)], turn: i, seen: 0, shade: 0.8 }); else b.put('scrub', BRUSH, x, g - 0.2, z, { seen: 0, shade: 0.9 }); }
  },
};
export const manetheren: Building = {
  id: 'manetheren-remains', name: 'What is left of Manetheren', place: 'manetheren-city', ground: [420, 320], sign: null,
  says: [
    { what: 'Nothing stands. When Queen Eldrene drew more of the One Power than anyone could hold, the fires melted the city down to the rock under it.', basis: 'book', src: src(['EotW', 9], ['TSR', 27]) },
    { what: 'Stone lies in lumps and sheets with a glaze on it. It glitters in the sun like glass.', basis: 'book', src: src(['TSR', 27], ['TSR', 42]) },
    { what: 'Small trees, bent and shaped by the wind, grow where they can.', basis: 'book', src: src(['TSR', 27], ['TSR', 42]) },
    { what: 'Only the Waygate still stands, high in the mountains over the valley. Perrin comes out of it on his way home.', basis: 'book', src: src(['TSR', 27]) },
    { what: 'A narrow brook runs here, with stunted hemlocks beside it.', basis: 'book', src: src(['TSR', 42]) },
    { what: 'The ring of glass round an empty middle, and the stumps that stand out of it like candle ends.', basis: 'guess', why: 'No shape is told. It marks where the towers of the city may have been.' },
  ],
  build(b) {
    b.put('yard', BARE, 0, 0.1, 0, { size: [436, 0.1, 330], seen: 0, shade: 0.7 }); hill(b.from(-40, 0, -70), 330, 34, 170, BARE, 0.72); const y = (x: number, z: number) => mound(x + 40, z + 70, 330, 34, 170);
    for (let i = 0; i < 74; i++) { const a = i * 2.39996, r = 34 + 138 * Math.sqrt(chance(i, 1)), x = r * 1.1 * Math.cos(a), z = r * 0.84 * Math.sin(a); if (Math.hypot(x - 96, z - 54) < 34 || (z > 98 && z < 130)) continue; const tall = i % 9 === 0, k = b.between(0.5, 1.5); b.put(i % 2 ? 'wild-melt' : 'wild-melt-b', i % 4 === 3 ? BARE : GLAZED, x, y(x, z) - 1.2, z, { size: tall ? [15, b.between(20, 30), 14] : [22 * k, 9 * k * b.between(0.4, 0.9), 20 * k], turn: i, seen: 0, shade: b.between(0.62, 1.2) * (i % 4 === 3 ? 0.8 : 1) }); }
    for (let i = 0; i < 40; i++) { const x = b.between(-195, 190), z = b.between(-145, 92); if (Math.hypot(x - 96, z - 54) < 26) continue; const k = b.between(0.55, 1.15), t = b.between(-0.35, 0.35), at = b.from(x, y(x, z), z, t); at.put('wild-bent-trunk', WOOD, 0, 0, 0, { size: [9 * k, 9 * k, 4 * k], seen: 0, shade: 0.9 }).put('wild-bent-crown', `leaf|${Biome.Conifer}`, 0, 0, 0, { size: [10 * k, 4 * k, 6 * k], seen: 0, shade: 0.95 }); }
    b.put('waygate', `stone|${Biome.Ice}`, 96, 0, 54, { size: [13, 14.5, 2.6], turn: -0.3, seen: 0, shade: 0.56 }); grass(b, 400, 300, 80, (x, z) => z > 88 || Math.hypot(x - 96, z - 54) < 34, BRUSH);
    for (let i = 0; i < 14; i++) b.put('strip', RIVER, -195 + i * 30, 0.16, 114 + 7 * Math.sin(i * 0.9), { size: [33, 0.1, 9], turn: 0.25 * Math.cos(i * 0.9), seen: 0 }); for (let i = 0; i < 16; i++) b.tree(-190 + i * 25 + b.between(-6, 6), i % 2 ? 128 + b.between(0, 10) : 100 - b.between(0, 5), b.between(9, 18), { kind: 'fir' });
  },
};
export const spire: Building = {
  id: 'black-hills-golden-spire', name: 'The golden spire in the Black Hills', place: 'black-hills-spire', ground: [330, 260], sign: null,
  says: [
    { what: 'A slim spire, gleaming like golden lace, slants out of a bare hillside, half buried in it. Some seventy paces of it still clear the trees.', basis: 'book', src: src(['TPoD', 'prologue']) },
    { what: 'People say that it is a relic of the Age of Legends. The people of the hills fear it and keep away.', basis: 'book', src: src(['TPoD', 'prologue']) },
    { what: 'The rulers of the four Borderlands choose a place in sight of it to meet and swear their oath.', basis: 'book', src: src(['TPoD', 'prologue']) },
    { what: 'The pattern of the lace: bands that wind both ways, with rings over them.', basis: 'guess', why: 'It is only called lace. Bands that cross let so thin a thing stand.' },
  ],
  build(b) {
    const y = (x: number, z: number) => mound(x, z, 250, 46, 210); hill(b, 250, 46, 210, EARTH, 0.95); b.put('wild-lace-spire', GOLD, 4, 38, 0, { turn: -0.35, seen: 0, shade: 1.3 }); for (let i = 0; i < 12; i++) { const a = i * 0.52, r = b.between(8, 24), k = b.between(0.5, 1); b.put('wild-melt', BARE, 4 + r * Math.cos(a), y(r, r) - 1 - r * 0.1, r * Math.sin(a), { size: [13 * k, 5 * k, 11 * k], turn: i, seen: 0, shade: 0.75 }); }
    wood(b, 320, 250, 90, (x, z) => (x / 125) ** 2 + (z / 105) ** 2 > 0.72, { low: 38, high: 56, lift: y }); grass(b, 300, 230, 70, (x, z) => (x / 125) ** 2 + (z / 105) ** 2 < 0.9, BRUSH, (x, z) => y(x, z) - 0.2);
  },
};
