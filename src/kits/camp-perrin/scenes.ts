// The camps of Perrin Aybara's army, and the one in the Mountains of Mist before he had any: each piece by itself, on level ground.
// src/layers/settlements/perrins-camps.ts lays out the whole camps with them.
import { Biome } from '../../contracts';
import type { Building, Raise } from '../format';
import { bivouac, BLANKETS, campfire, OLD, shelter, tent } from '../camp-sisters/scenes';
import { fly } from '../heraldry/banner';
import { fire, horseLine, lay, washing } from '../travelers/build';
import { ASH, BLUE, CANVAS, DUN, EARTH, GROUND, IRON, OAK, ORANGE, PALE, RED, SKY, TAN, WHITE, YELLOW, settle, type Paint } from '../travelers/stuffs';

/** Aiel cloth, between gray and brown. Boughs that went brown weeks ago. */
export const AIEL = [[`sail|${Biome.Rock}`, 1.15], [`sail|${Biome.City}`, 0.72], [`sail|${Biome.Hills}`, 0.8]] as const satisfies readonly Paint[];
const BROWNED = [[`wood|${Biome.Blight}`, 0.8], [`wood|${Biome.City}`, 0.6], [`wood|${Biome.Hills}`, 0.62], [`wood|${Biome.Blight}`, 0.62]] as const satisfies readonly Paint[];
const BARK = [[`wood|${Biome.Hills}`, 0.7], [`wood|${Biome.Blight}`, 0.8], [`wood|${Biome.City}`, 0.6]] as const satisfies readonly Paint[];
/** What the Cairhienin and the rest brought out of Malden. */
export const BRIGHT = [RED, BLUE, YELLOW, SKY, ORANGE, WHITE] as const;

const stripes = (b: Raise, part: 'tent-walled' | 'tent-command', one: Paint, two: Paint, size: readonly [number, number, number]) => { lay(b, part, one, 0, 0, 0, { size, seen: 0 }); lay(b, `${part}-stripes`, two, 0, 0, 0, { size, seen: 0 }); };
/** The tent of Perrin and Faile, striped red and white. */
export const redStriped = (b: Raise) => stripes(b, 'tent-walled', CANVAS, RED, [21, 15.5, 27]);
/** Berelain's: large enough for a family, striped gold and blue. */
export const goldStriped = (b: Raise) => stripes(b, 'tent-command', BLUE, GOLD_CLOTH, [34, 21, 49]);
const GOLD_CLOTH: Paint = [YELLOW[0], 1.3];
/** Her tent in a square with the four smaller ones, where the Winged Guards leave room. */
export function mayenersTents(b: Raise) {
  goldStriped(b.apart(0, 0)); stripes(b.apart(-52, 16, 0.2), 'tent-walled', BLUE, GOLD_CLOTH, [13, 10.5, 16.5]); // her two maids'
  tent(b.apart(52, 18, -0.2), 'walled', CANVAS, { mend: false, k: 1 }); tent(b.apart(-50, -24), 'walled', PALE, { mend: false, k: 0.95 }); tent(b.apart(50, -22), 'walled', TAN, { mend: false, k: 0.95 });
  campfire(b.apart(-30, 40));
}
/** Two tall poles fresh from the wood: the wolf's head, and the eagle of Manetheren. */
export function twoBanners(b: Raise) { for (const [x, who] of [[-9, 'wolfhead'], [9, 'manetheren']] as const) { const p = b.apart(x, 0); lay(p, 'mast', ASH, 0, 0, 0, { size: [0.8, 33, 0.8], seen: 0 }); fly(p, who, 0.3, 24, 0, 8, { turn: 0.35 }); } }
/** Lancers as they camp, drawn with a ruler: horses on both sides of a long rope, and twenty paces apart along it the fires, each with lances stood in a cone. `hole` is left free in the middle. */
export function lancers(b: Raise, rows: number, long: number, { tents = false, hole = [0, 0] as readonly [number, number], full = 0.92 } = {}) {
  const STEP = 88, BAY = 60, n = Math.max(1, Math.round(long / BAY));
  for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * BAY, z = (i - (rows - 1) / 2) * STEP; if (Math.abs(x) < hole[0] && Math.abs(z) < hole[1]) continue;
    horseLine(b.apart(x, z - 22), BAY, 6.7, [1, -1], full); const at = b.apart(x, z + 24);
    if (tents) { for (const u of [-20, 0, 20]) { lay(b.apart(x + u, z + 24), 'tent-small', CANVAS, 0, 0, 0, { shade: b.between(0.94, 1.03), seen: 0 }); lay(b.apart(x + u + 6, z + 33), 'lances', ASH, 0, 0, 0, { seen: 2 }); } continue; }
    campfire(at); lay(at, 'bedrolls', b.pick(BLANKETS), 0, 0, 0, { size: [26, undefined, 26], turn: 0.8, seen: 0 }); lay(at, 'lances', ASH, 19, 0, 0, { seen: 2 });
  }
}
/** Friends round a fire, five or six together, wherever there was room. */
export function friends(b: Raise, { huts = 0, tents = 0, brush = 0 } = {}) {
  const q = b.rng(), R = 17;
  if (q < huts) { campfire(b); for (let i = 0; i < 3; i++) { const a = i * 2.1 + b.between(-0.3, 0.3); boughHut(b.apart(R * Math.cos(a), R * Math.sin(a), a + Math.PI / 2)); } } else if (q < huts + tents) { const d = tent(b.apart(0, -6), 'walled', b.pick([OLD, OLD, TAN]), { mend: true, k: 1.2 }); campfire(b.apart(0, d / 2 + 9)); lay(b.apart(11, d / 2 - 2), 'lances', OAK, 0, 0, 0, { seen: 2 }); } else if (q < huts + tents + brush) { campfire(b); for (let i = 0; i < 4; i++) { const a = i * 1.57 + b.between(-0.3, 0.3); shelter(b.apart(R * Math.cos(a), R * Math.sin(a), a + Math.PI / 2)); } } else { bivouac(b); if (b.rng() < 0.3) lay(b, 'tripod', IRON, 0, 0, 0, { seen: 1.5 }); if (b.rng() < 0.06) washing(b.apart(16, 8, 0.6), WHITE, TAN); }
}
export const boughHut = (b: Raise) => lay(b, 'bough-hut', b.pick(BROWNED), 0, 0, 0, { size: [10 * b.between(0.9, 1.2), 7 * b.between(0.9, 1.15), 11.4 * b.between(0.9, 1.2)], shade: b.between(0.85, 1.15), seen: 0 });
/** A hut in the mountains. `k` 1 is hardly high enough to stand up in. */
export const logHut = (b: Raise, k = 1) => lay(b, 'log-hut', b.pick(BARK), 0, 0, 0, { size: [18.4 * k, 9 * (0.55 + 0.45 * k), 15.5 * k], shade: b.between(0.9, 1.12), seen: 0 });
/** One of the Aiel's: a person has to stoop in it. */
export const lowTent = (b: Raise, k = b.between(0.85, 1.15)) => lay(b, 'tent-low', b.pick(AIEL), 0, 0, 0, { size: [17 * k, 4.9 * k, 15 * k], shade: b.between(0.9, 1.08), seen: 0 });
/** A cart with high wheels, loaded. It points to +x. */
export function cart(b: Raise) { lay(b, 'water-cart', b.pick([ASH, DUN]), 0, 0, 0, { seen: 0 }); const [what, paint] = b.pick([['sacks', TAN], ['crates', OAK], ['casks', OAK], ['sacks', CANVAS]] as const), load = b.sizeOf(what); lay(b, what, paint, -0.5, 3.5, 0, { size: [Math.max(Math.min(load[0], 6.8), load[0] / 1.34), load[1] / 1.34, Math.max(Math.min(load[2], 4.4), load[2] / 1.34)], seen: 2 }); }
/** A hedge of sharpened stakes along x, five deep and about ten paces through. Its points look to +z. */
export function stakes(b: Raise, long: number) { for (let j = 0; j < 5; j++) { const n = Math.max(1, Math.round(long / 12)), one = long / n; for (let i = 0; i < n; i++) lay(b, 'stake-hedge', ASH, (i + 0.5) * one - long / 2, 0, (j - 2) * 6.2, { size: [one * 0.97, 5.1 * b.between(0.92, 1.12), 4.6], shade: b.between(0.9, 1.15), seen: 0 }); } }

const src = (book: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book, ch })), D = (...c: number[]) => src('TDR', ...c), P = (...c: number[]) => src('TPoD', ...c), W = (...c: number[]) => src('WH', ...c), C = (...c: number[]) => src('CoT', ...c);
const yard = (b: Raise, w: number, d: number, paint = GROUND) => b.put('yard', paint, 0, 0.02, 0, { size: [w, 0.1, d], seen: 0 });

const huts: Building = {
  id: 'mountain-huts', name: 'Log huts in the Mountains of Mist', place: 'mist-camp', ground: [180, 150], sign: null,
  says: [
    { what: 'The huts are of logs with the bark still on, walls and sloping roof alike, and mud fills the chinks.', basis: 'book', src: D(2, 3) },
    { what: 'Most are barely high enough to stand in. The largest isn’t very large either.', basis: 'book', src: D(2, 3) },
    { what: 'A white banner as long as a wagon and its team flies over them, with a serpent of red and gold on it.', basis: 'inferred', src: D(1, 2), why: 'The book says it is long, and that it flies on a tall pole. How long is our guess.' },
    { what: 'The roof slopes one way, towards the back.', basis: 'guess', why: 'The book says only that it slopes. This is the easiest roof to lay with whole logs.' },
  ],
  build(b) { yard(b, 146, 116); logHut(b.from(-46, 0, -22, 0.2)); logHut(b.from(-8, 0, -36, -0.1), 1.25); logHut(b.from(34, 0, -24, -0.4)); logHut(b.from(56, 0, 18, -1.2)); fire(b.from(-14, 0, 16), { logs: 3 }); dragon(b.from(14, 0, 22)); lay(b, 'faggots', OAK, 20, 0, -40, { size: [3.8, 1.4, 3.8], seen: 2 }); settle(b.parts); },
};
/** The Dragon banner on its pole. */
export function dragon(b: Raise) { lay(b, 'mast', ASH, 0, 0, 0, { size: [0.9, 36, 0.9], seen: 0 }); fly(b, 'dragon', 0.3, 26, 0, 9, { turn: 0.35 }); }
const wings: Building = {
  id: 'winged-guards-lines', name: 'The lines of the Winged Guards', place: 'bethal-camp', ground: [290, 240], sign: null,
  says: [
    { what: 'Rows of horses stand tied to long ropes between posts as high as a man’s chest. Every man sleeps by his own horse, with the saddle under his head.', basis: 'book', src: P(8, 9) },
    { what: 'There is a cook fire every twenty paces, and the lances lean together in cones.', basis: 'book', src: [...P(9), ...W(5)] },
    { what: 'In the middle stand five peaked tents. One of them, striped in gold and blue, is larger than the other four together.', basis: 'book', src: P(9) },
    { what: 'Her maids’ tent is striped like hers, and smaller.', basis: 'book', src: W(5) },
    { what: 'Who of the others has which tent, and how many horses stand in a row.', basis: 'guess', why: 'The books give only the numbers: nine hundred men, more or less.' },
  ],
  build(b) { yard(b, 286, 236); lancers(b.from(0, 0, 66), 1, 240, { full: 0.75 }); mayenersTents(b.from(0, 0, -56)); settle(b.parts); },
};
const ours: Building = {
  id: 'perrins-tent', name: 'Perrin’s tent and his banners', place: 'bethal-camp', ground: [250, 210], sign: null,
  says: [
    { what: 'The tent is striped in red and white. Of all in this part of the camp, only Perrin and Faile sleep under canvas.', basis: 'book', src: P(8) },
    { what: 'In a clear space close by, the Red Wolfhead and the Red Eagle fly from two tall poles that were cut that day.', basis: 'book', src: P(8) },
    { what: 'The men of the Two Rivers have only their blankets. They sit about in clumps of five or six, with the horses well away from the fires.', basis: 'book', src: P(8) },
    { what: 'The servants sleep under the carts, which have high wheels and stand in long rows.', basis: 'book', src: P(8) },
    { what: 'How far one thing is from the next.', basis: 'guess', why: 'The book gives a few distances and no plan.' },
  ],
  build(b) { yard(b, 206, 166); redStriped(b.from(-20, 0, -34)); twoBanners(b.from(34, 0, -40)); for (const [x, z] of [[-74, -40], [-70, 20], [-22, 36], [26, 30], [76, -10]]) friends(b.from(x, 0, z)); for (let i = 0; i < 6; i++) cart(b.from(-62 + i * 25, 0, 72, Math.PI / 2)); settle(b.parts); },
};
const crest: Building = {
  id: 'wise-ones-tents', name: 'The Wise Ones’ tents', place: 'abila-camp', ground: [180, 130], sign: null,
  says: [
    { what: 'The tents are low and between gray and brown, and a tall man can’t stand up in one.', basis: 'book', src: P(8, 9) },
    { what: 'They are always on the highest ground there is.', basis: 'inferred', src: [...P(8), ...W(2)], why: 'Twice the book puts them on top of a hill. In flat country they take a strip of the camp like everybody else.' },
    { what: 'A carpet hangs over a rope between two trees, to be beaten.', basis: 'book', src: W(2) },
    { what: 'How many tents there are.', basis: 'guess', why: 'We take it from there being fewer than fifty of them, servants in white included.' },
  ],
  build(b) { yard(b, 176, 126); for (let i = 0; i < 9; i++) lowTent(b.from(((i % 5) - 2) * 34 + (i > 4 ? 14 : 0), 0, i > 4 ? 30 : -24, b.between(-0.3, 0.3))); washing(b.from(4, 0, 2), ORANGE, WHITE); fire(b.from(-40, 0, 4), { logs: 0 }); },
};
const edge: Building = {
  id: 'brytan-stakes', name: 'Huts and stakes at Brytan', place: 'brytan-camp', ground: [220, 200], sign: null,
  says: [
    { what: 'The belt of stakes round the whole camp is ten paces from edge to edge. A man on foot has to twist his way through.', basis: 'book', src: C(5) },
    { what: 'At first the men have only shelters of pine boughs. Some weeks later these are sturdy huts, and the needles on them are brown.', basis: 'book', src: C(5, 25) },
    { what: 'Others sleep eight or ten together in tents of pale brown canvas, much patched.', basis: 'book', src: C(25) },
    { what: 'The angled gaps for riders are in front of the lancers.', basis: 'book', src: C(5) },
    { what: 'A hut is a dome of bent poles with boughs woven through.', basis: 'guess', why: 'The book doesn’t say how they are built.' },
  ],
  build(b) { yard(b, 216, 196, EARTH[0]); stakes(b.from(0, 0, 74), 204); for (const [i, [x, z]] of ([[-72, 20], [-20, 24], [34, 18], [84, 22], [-60, -44], [0, -40], [62, -46]] as const).entries()) friends(b.from(x, 0, z), i % 3 === 1 ? { tents: 1 } : { huts: 1 }); settle(b.parts); },
};
export const buildings = [huts, wings, ours, crest, edge];
