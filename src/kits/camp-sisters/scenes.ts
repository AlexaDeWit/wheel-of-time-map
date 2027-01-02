// The camps of the sisters who left the Tower, piece by piece: the Hall's pavilion, the Amyrlin's tents, a street of an Ajah's
// quarter, the soldiers' lines, and the canopy on a frozen lake. Here each is by itself, on level ground.
// src/layers/settlements/sisters-camps.ts lays out the whole camps with them.
import { Biome } from '../../contracts';
import type { Building, Raise } from '../format';
import { fly } from '../heraldry/banner';
import { lay, fire, horseLine, washing } from '../travelers/build';
import { ASH, BLUE, BROWN, CANVAS, DUN, EARTH, GOLD, GRAY, GREEN, GROUND, HEMP, IRON, OAK, ORANGE, PALE, PURPLE, RED, ROSE, STONE, TAN, WHITE, YELLOW, settle, type Paint } from '../travelers/stuffs';
import { HALL } from './parts';

const TAU = Math.PI * 2;
/** Canvas that was pale brown once and has been patched with whatever came to hand. */
export const OLD: Paint = [`sail|${Biome.City}`, 1.45], DULL: Paint = [`sail|${Biome.City}`, 1.1], SAILS = [CANVAS, PALE, TAN, TAN, OLD, OLD, DULL, [`sail|${Biome.Hills}`, 1.2], [`sail|${Biome.Snow}`, 0.72], [`sail|${Biome.Rock}`, 2.1]] as const satisfies readonly Paint[];
export const BOUGHS = [[`leaf|${Biome.Forest}`, 0.5], [`leaf|${Biome.Conifer}`, 0.6], [`wood|${Biome.City}`, 0.55], [`wood|${Biome.Blight}`, 0.75]] as const satisfies readonly Paint[];
export const BLANKETS = [GRAY, DUN, DULL, [`sail|${Biome.Rock}`, 1.1], [`sail|${Biome.Ice}`, 0.45]] as const satisfies readonly Paint[];
/** The Ajahs that had sisters here. There were no Reds. */
const BROWNS: Paint = [`wood|${Biome.Rock}`, 0.9], GRAYS: Paint = [`stone|${Biome.Ice}`, 0.6];
export const SIX = [BLUE, GREEN, YELLOW, WHITE, GRAYS, BROWNS] as const, SEVEN = [BLUE, GREEN, YELLOW, RED, WHITE, GRAYS, BROWNS] as const;

/** The way something has to turn for its door to look along this heading: 0 is east, a quarter turn south. */
export const facing = (heading: number) => heading - Math.PI / 2;

/** A walkway of planks along a bent line. */
export function walkway(b: Raise, pts: readonly (readonly [number, number])[], wide = 4.9) {
  for (let i = 1; i < pts.length; i++) {
    const [[x0, z0], [x1, z1]] = [pts[i - 1], pts[i]], long = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(long / 16)), turn = Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (long / n >= 7.2) lay(b.apart(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, turn), 'walk-planks', ASH, 0, 0, 0, { size: [Math.min(20, long / n + 0.15), undefined, wide], shade: b.between(0.85, 1.1), seen: 5 }); }
  }
}
export type Tent = 'small' | 'walled' | 'round' | 'store' | 'command';
/** One tent as they come: every shape, size and color, and every state of repair. It returns how long it is. */
export function tent(b: Raise, kind: Tent, paint: Paint = b.pick(SAILS), { mend = b.rng() < 0.6, k = b.between(0.9, 1.15) } = {}) {
  const part = `tent-${kind}`, [w, h, d] = b.sizeOf(part), size = [w * k, h * k, d * k] as const;
  lay(b, part, paint, 0, 0, 0, { size, shade: b.between(0.88, 1.06), seen: 0 });
  if (mend && kind !== 'round') lay(b, `${part}-mended`, b.pick(SAILS), 0, 0, 0, { size, seen: 5 });
  return d * k;
}
/** The pavilion that the Hall meets in. `session`: its benches stand on their boxes, and the curtains are up on the side of the door. */
export function hall(b: Raise, { session = true, layers = false } = {}) {
  lay(b, 'hall-canvas', OLD, 0, 0, 0, { seen: 0 }); lay(b, 'hall-patches', CANVAS, 0, 0, 0, { seen: 6 }); lay(b, 'hall-poles', OAK, 0, 0, 0, { seen: 4 });
  for (let k = 0; k < 4; k++) { const side = b.from(0, 0, 0, (k * TAU) / 4); for (const x of [-24, -8, 8, 24]) { const open = k === 0 && Math.abs(x) < 9; lay(side, 'hall-curtain', k % 2 ? OLD : DULL, open ? Math.sign(x) * 13.4 : x, 0, HALL.half - 0.7, { size: [open ? 6.2 : 16, undefined, undefined], seen: 0 }); } }
  if (!session) return;
  const rugs = [ROSE, BLUE, GREEN, ORANGE, PURPLE] as const; if (layers) for (let i = 0; i < 9; i++) lay(b, 'carpet', rugs[(i * 3) % 5], ((i % 3) - 1) * 15, 0.05 + 0.03 * (i % 4), (Math.floor(i / 3) - 1) * 11, { size: [17, undefined, 12], turn: 0.14 * Math.sin(i * 2.7), shade: 0.8, seen: 3 });
  // Two slanting rows, three seats for each Ajah, and the Amyrlin's place at the head between them.
  for (const s of [-1, 1]) for (let a = 0; a < 3; a++) {
    const z = 15 - a * 16.5, at = b.from(s * (20 - a * 3.4), 0, z - 3, s * (Math.PI / 2 + 0.2));
    lay(at, 'covered-box', SIX[a * 2 + (s > 0 ? 1 : 0)], 0, 0.1, 0, { size: [15.6, undefined, undefined], seen: 3 }); for (const x of [-5, 0, 5]) b0(at, x);
  }
  const head = b.from(0, 0, -24.5); SEVEN.forEach((dye, i) => lay(head, 'covered-box', dye, (i - 3) * 0.98, 0.1, 0, { size: [0.97, undefined, undefined], seen: 2 })); b0(head, 0);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.31, x = 28 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5, z = 28 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5; if (i % 2) coals(b, x, z); else { lay(b, 'lamp-stand', GOLD, x, 0, z, { seen: 2 }); b.put('lamplight', 'glow', x, 5.5, z, { seen: 1.5 }); } }
}
const b0 = (at: Raise, x: number) => lay(at, 'bench', OAK, x, 1.7, 0, { size: [4.2, undefined, undefined], seen: 2 });
const coals = (b: Raise, x: number, z: number) => { lay(b, 'brazier', IRON, x, 0, z, { size: [2.4, 3.3, 2.4], seen: 2 }); b.put('embers', 'glow', x, 2.3, z, { size: [1.9, 1.7, 1.9], seen: 1.5 }); };
/** The banner of the Tower: a white flame in the middle of a spiral of seven colors. */
export function towerBanner(b: Raise, high = 30, long = 16) {
  const k = long / 30; lay(b, 'mast', ASH, 0, 0, 0, { size: [0.9, high, 0.9], seen: 0 });
  const how = (w: number, h: number, d: number) => ({ size: [w * k, h * k, d * k] as const, turn: 0.35, seen: 0 }), x = (long / 2 + 0.3) * Math.cos(0.35), z = (long / 2) * Math.sin(0.35), y = high - 20 * k - 0.4;
  SEVEN.forEach((dye, i) => lay(b, `banner-swirl-${i}`, dye, x, y, z, how(30, 20, 3))); lay(b, 'banner-flame', CANVAS, x, y, z, { ...how(9, 13, 2), shade: 1.15 });
}
/** A wagon from the train, which points to +x. On runners when there is snow. */
export function wagon(b: Raise, { snow = false, covered = true } = {}) {
  const wood = b.pick([ASH, BROWN, DUN]), up = snow ? 6.2 : 7;
  if (snow) { lay(b, 'runners', OAK, 0, 0, 0, { seen: 3 }); lay(b, 'wagon-body', wood, 0, 2.3, 0, { shade: b.between(0.85, 1.05), seen: 0 }); } else lay(b, 'wagon', wood, 0, 0, 0, { shade: b.between(0.85, 1.1), seen: 0 });
  if (covered) { lay(b, 'wagon-hoops', IRON, 0, up, 0, { seen: 1 }); lay(b, 'wagon-tilt', b.pick([CANVAS, CANVAS, TAN, OLD]), 0, up, 0, { shade: b.between(0.9, 1.02), seen: 0 }); }
}
export function waterCart(b: Raise) { lay(b, 'water-cart', b.pick([ASH, DUN]), 0, 0, 0, { seen: 3 }); for (const [x, z] of [[-3.1, -1], [-3.1, 1.1], [-0.6, -1], [-0.6, 1.1], [1.8, 0]] as const) lay(b, 'barrel', OAK, x, 3.5, z, { seen: 2 }); }
/** A fire as soldiers make it: no seats and no kettle, only what matters when there are thousands. */
export function campfire(b: Raise) { lay(b, 'fire-ring', STONE, 0, 0, 0, { seen: 2 }); lay(b, 'faggots', OAK, 0, 0.1, 0, { seen: 1.5 }); b.put('embers', 'glow', 0, 0.15, 0, { seen: 1.5 }); }
/** A cook fire where eight men sleep on the ground round it. */
export function bivouac(b: Raise) { campfire(b); for (const t of [0, Math.PI / 4]) lay(b, 'bedrolls', b.pick(BLANKETS), 0, 0, 0, { turn: t, shade: b.between(0.85, 1.15), seen: 0 }); }
/** A walled square of canvas, where gateways open and nobody may step in by chance: its way in looks to +z. */
export function gatewayGround(b: Raise, w: number, d: number) {
  const walls = b.walls(w, d);
  for (const [name, r] of Object.entries(walls)) { const long = name === 'front' || name === 'back' ? w : d, n = Math.round(long / 24), one = long / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * one - long / 2, gap = name === 'front' && Math.abs(x) < one * 0.6; if (gap) continue; lay(r, 'canvas-side', i % 3 ? OLD : TAN, x, 0, 0, { size: [one, undefined, undefined], seen: 0 }); lay(r, 'canvas-stays', HEMP, x, 0, 0, { size: [one, undefined, undefined], seen: 3 }); } }
}
/** The stockade round the officers' tents, 150 feet across. Its gateway looks to +z. */
export function stockade(b: Raise) {
  const R = 75, n = 40;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; if (Math.abs(a - TAU / 4) < 0.13) continue; lay(b.apart(R * Math.cos(a), R * Math.sin(a), a - TAU / 4), 'stake-wall', ASH, 0, 0, 0, { size: [(TAU * R) / n + 0.3, undefined, undefined], seen: 0 }); }
  towerBanner(b.apart(13.5, R + 4), 32, 15);
  const big = b.apart(0, -18); tent(big, 'command', OLD, { mend: true, k: 0.95 }); tent(b.apart(-41, 6, 0.5), 'walled', CANVAS, { k: 1.3 }); tent(b.apart(42, 4, -0.5), 'walled', TAN, { k: 1.3 });
  const pole = b.apart(29, 27); lay(pole, 'mast', ASH, 0, 0, 0, { size: [0.9, 30, 0.9], seen: 0 }); fly(pole, 'bryne', 0.3, 20.5, 0, 9, { turn: 0.35 });
  for (let i = 0; i < 20; i++) { const a = TAU / 4 + 0.42 + (i / 19) * (TAU - 0.84), r = 57 + 4 * (i % 2); if (Math.hypot(r * Math.cos(a) + 41, r * Math.sin(a) - 6) < 21 || Math.hypot(r * Math.cos(a) - 42, r * Math.sin(a) - 4) < 21) continue; tent(b.apart(r * Math.cos(a), r * Math.sin(a), facing(a + Math.PI)), 'small', b.pick([CANVAS, PALE, TAN])); }
  lay(b.apart(-20, 40, 0.3), 'lances', ASH, 0, 0, 0, { seen: 2 }); fire(b.apart(6, 36), { logs: 3 }); horseLine(b.apart(-6, 62), 40, 5.6, [-1], 0.8);
}
/** The blue canopy on the ice. Eight chairs for the nobles look south at the benches that the sisters brought, one box before the others for the Amyrlin. */
export function canopy(b: Raise) {
  const size = [51, 24, 38] as const;
  lay(b, 'pavilion', BLUE, 0, 0, 0, { size, seen: 0 }); lay(b, 'pavilion-stripes', BLUE, 0, 0, 0, { size, shade: 0.86, seen: 0 }); lay(b, 'pavilion-poles', ASH, 0, 0, 0, { size, seen: 3 });
  const rugs = [ROSE, ORANGE, GREEN, PURPLE] as const; for (let i = 0; i < 6; i++) lay(b, 'carpet', rugs[(i * 3) % 4], ((i % 3) - 1) * 14, 0.05 + 0.04 * (i % 2), (i < 3 ? -1 : 1) * 6.5, { size: [15, undefined, 12.5], turn: 0.05 * Math.sin(i * 2), shade: 0.9, seen: 3 });
  for (let i = 0; i < 8; i++) lay(b, 'chair-arms', OAK, (i - 3.5) * 4.1, 0.2, -11, { seen: 2 });
  SIX.forEach((dye, i) => { const at = b.from((i - 2.5) * 7.1, 0, 13, Math.PI); lay(at, 'covered-box', dye, 0, 0.1, 0, { seen: 2 }); b0(at, 0); });
  const head = b.from(0, 0, 6, Math.PI); SEVEN.forEach((dye, i) => lay(head, 'covered-box', dye, (i - 3) * 0.98, 0.1, 0, { size: [0.97, undefined, undefined], seen: 2 })); b0(head, 0);
  for (const x of [-21, 21]) for (const z of [-11, 0, 11]) coals(b, x, z);
}

const src = (book: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book, ch })), P = (...c: number[]) => src('TPoD', ...c), C = (...c: number[]) => src('CoT', ...c), K = (...c: number[]) => src('KoD', ...c), G = (...c: number[]) => src('TGS', ...c);
const yard = (b: Raise, w: number, d: number, paint = EARTH[0], x = 0, z = 0) => b.put('yard', paint, x, 0.02, z, { size: [w, 0.1, d], seen: 0 });

const pavilion: Building = {
  id: 'rebel-hall', name: 'The pavilion of the Hall', place: 'rebel-siege-camp', ground: [170, 170], sign: null,
  says: [
    { what: 'A square pavilion of pale brown canvas, heavily patched, stands by itself in the middle of the camp. Curtains can be let down on all its sides.', basis: 'book', src: [...C(19), ...K(23), ...G(18)] },
    { what: 'The plank walkway that runs round it is three times the width of the others.', basis: 'book', src: K(23) },
    { what: 'Inside, benches on cloth-covered boxes stand in two slanting rows for the eighteen Sitters, each in the color of an Ajah. At the head is a box with seven stripes. No box is red.', basis: 'book', src: K(23) },
    { what: 'Braziers and lamps on stands run round the edge.', basis: 'book', src: [...P(19), ...K(23)] },
    { what: 'It is sixty-four feet across, and the tent pole is twenty-five feet high.', basis: 'guess', why: 'The book gives no measure. This leaves room for the Hall and for sisters who stand and listen.' },
  ],
  build(b) {
    yard(b, 168, 168); hall(b);
    const R = 46; walkway(b, [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]], 14.7);
    for (const s of [-1, 1]) walkway(b, [[s * 54, 62], [s * 78, 78]]);
  },
};
const study: Building = {
  id: 'rebel-study', name: 'The Amyrlin’s study in the camp', place: 'rebel-siege-camp', ground: [170, 130], sign: null,
  says: [
    { what: 'They call it the Amyrlin’s study, and it is a plain peaked tent with walls of patched brown canvas.', basis: 'book', src: C(18) },
    { what: 'The tent she sleeps in is smaller, less than four paces along each side. Both stand in little clearings with a strip of walkway of their own, a good way from any neighbor.', basis: 'book', src: C(20) },
    { what: 'Here they stand side by side, and the rest of the yard is ours.', basis: 'guess', why: 'The books leave out how far apart they are. In the camp on the map each has a clearing of its own.' },
  ],
  build(b) { yard(b, 166, 126); own(b.from(-36, 0, 0), true); own(b.from(44, 0, 6), false); },
};
/** One of the Amyrlin's two tents, its door to +z: the study, or the one she sleeps in. */
export function own(b: Raise, work: boolean) {
  if (work) { tent(b, 'walled', DULL, { mend: true, k: 1.25 }); coals(b, 6, 17); lay(b, 'barrel', OAK, -11.5, 0, 3, { seen: 2 }); } else { const size = [11.5, 11, 13] as const; lay(b, 'tent-walled', OLD, 0, 0, 0, { size, seen: 0 }); lay(b, 'tent-walled-mended', CANVAS, 0, 0, 0, { size, seen: 5 }); }
  walkway(b, [[-16, 20], [16, 20]]); walkway(b, [[0, 22.5], [0, 54]]);
}
const quarter: Building = {
  id: 'rebel-quarter', name: 'A walkway in the sisters’ camp', place: 'rebel-siege-camp', ground: [250, 170], sign: null,
  says: [
    { what: 'Hardly two tents match, in cut or in color, and they are in every state of repair.', basis: 'book', src: C(17), why: 'Later the book calls them white (TGS 8). We keep the earlier look.' },
    { what: 'Walkways of rough planks run along the streets, and the streets themselves are mud. Nobody has built a way across, so one wades.', basis: 'book', src: C(17, 19) },
    { what: 'Each Ajah has pitched its tents together, as it has its own quarters in the Tower.', basis: 'book', src: G(8) },
    { what: 'Near a thousand novices live here, in families of six or seven. By spring a gong calls them to their classes.', basis: 'book', src: [...C(17), ...K(23)] },
    { what: 'A family shares a tent.', basis: 'guess', why: 'The book says only that they share their classes and chores.' },
    { what: 'High-wheeled carts bring water round in barrels.', basis: 'book', src: C(30) },
    { what: 'Which tent stands where, and the gong’s frame.', basis: 'guess', why: 'No book goes along a street tent by tent.' },
  ],
  build(b) {
    yard(b, 246, 166, GROUND); b.put('yard', EARTH[0], 0, 0.06, 2, { size: [246, 0.1, 20], seen: 0 });
    for (const s of [-1, 1]) walkway(b, [[-120, s * 14 + 2], [120, s * 14 + 2]]);
    const kinds: Tent[] = ['walled', 'small', 'round', 'walled', 'walled', 'small', 'walled', 'round'];
    for (const s of [-1, 1]) for (const [row, z] of [[0, 32], [1, 62]] as const) for (let i = 0; i < 7; i++) { if (s > 0 && i === 3 && !row) continue; tent(b.from((i - 3) * 33 + b.between(-3, 3), 0, s * z + 2, (s > 0 ? Math.PI : 0) + b.between(-0.1, 0.1)), kinds[(i * 3 + row + (s > 0 ? 2 : 0)) % 8]); }
    lay(b, 'gong-frame', OAK, -6, 0, 27, { seen: 3 }); lay(b, 'gong-disc', GOLD, -6, 0, 27, { seen: 3 }); washing(b.from(8, 0, 42, 0.2), WHITE, CANVAS); waterCart(b.from(52, 0, 3)); fire(b.from(12, 0, 29), { logs: 2 });
  },
};
const officers: Building = {
  id: 'rebel-stockade', name: 'The officers’ stockade', place: 'rebel-siege-camp', ground: [200, 200], sign: null,
  says: [
    { what: 'Eight-foot stakes stand close together in a ring, perhaps fifty yards across, round the command tents and several dozen tents for officers.', basis: 'book', src: G(8, 24) },
    { what: 'The Flame of Tar Valon flies by the gateway, and Gareth Bryne’s banner inside.', basis: 'book', src: G(24) },
    { what: 'His banner shows three golden stars, each with five rays.', basis: 'book', src: src('LoC', 'glossary') },
    { what: 'It is shown finished, with fewer tents than the book has, and the cloth behind the stars is blue.', basis: 'guess', why: 'When we first hear of it, a quarter was still to be built. The stars’ ground is never given.' },
  ],
  build(b) { yard(b, 190, 190); stockade(b); settle(b.parts); },
};
const ice: Building = {
  id: 'frozen-lake-pavilion', name: 'The canopy on the frozen lake', place: 'rebel-lake', ground: [230, 190], sign: null,
  says: [
    { what: 'A wide canopy of blue cloth is held up by high poles out on the ice of a lake, which lies under snow as flat as a meadow.', basis: 'book', src: P(17) },
    { what: 'Carpets and braziers are under it. The nobles have set out chairs in two facing lines of eight, but the sisters carry their half away and bring benches of their own, on boxes in the colors of their Ajahs. One more box, with seven stripes, goes in front for the Amyrlin.', basis: 'book', src: P(17) },
    { what: 'Behind the nobles servants hold dozens of horses, among a crowd of banners.', basis: 'book', src: P(17) },
    { what: 'The sisters’ horses wait behind them in the same way.', basis: 'guess', why: 'The book doesn’t say where they are held.' },
    { what: 'The standard of the White Tower is a white Flame in the middle of a spiral of seven colors.', basis: 'book', src: P(17) },
    { what: 'The lion of Andor and the bull of Murandy fly on the other side.', basis: 'inferred', src: P(17), why: 'The book speaks of many banners there without naming them. The nobles are from these two lands.' },
    { what: 'The carpets’ colors, and how many horses there are.', basis: 'guess', why: 'The books leave these out.' },
  ],
  build(b) { b.put('yard', 'whitestone', 0, 0.02, 0, { size: [226, 0.1, 186], seen: 0 }); parley(b); settle(b.parts); },
};
/** The canopy with both parties' horses behind it: sisters to the south (+z), nobles to the north. */
export function parley(b: Raise) {
  canopy(b); towerBanner(b.from(-31, 0, 44), 34, 17);
  for (const [i, who] of (['andor', 'murandy', 'andor', 'murandy', 'andor'] as const).entries()) { const at = b.from(-36 + i * 17, 0, -44 - 5 * (i % 2)); lay(at, 'mast', ASH, 0, 0, 0, { size: [0.9, 27 + 3 * (i % 3), 0.9], seen: 0 }); fly(at, who, 0.3, 19 + 3 * (i % 3), 0, 7.4, { turn: 0.35 }); }
  for (const s of [-1, 1]) for (const z of [58, 74]) horseLine(b.from(0, 0, s * z, s > 0 ? 0 : Math.PI), 120, 7.5, [1], 0.8);
}
const snow: Building = {
  id: 'rebel-snow-tents', name: 'Tents and runners in the snow', place: 'rebel-snow-camp', ground: [220, 180], sign: null,
  says: [
    { what: 'The wagons have had their wheels taken off and run on long wooden runners. Many were left among the tents where they were unloaded, with the canvas still on.', basis: 'book', src: P(15, 16) },
    { what: 'The paths are no more than trampled furrows in the snow.', basis: 'book', src: P(15) },
    { what: 'There were never tents enough for the soldiers. Most have built low shelters out of brush, and fires burn everywhere.', basis: 'book', src: P(19) },
    { what: 'The shelters’ shape: a roof of boughs over a pole.', basis: 'guess', why: 'The book says only that they are low and made of brush.' },
  ],
  build(b) {
    b.put('yard', 'whitestone', 0, 0.02, 0, { size: [216, 0.1, 176], seen: 0 }); b.put('yard', EARTH[0], 0, 0.05, 8, { size: [214, 0.1, 9], seen: 0 });
    for (let i = 0; i < 5; i++) { if (i % 2) wagon(b.from(-82 + i * 41, 0, -16, 0.2 * (i - 2)), { snow: true, covered: i !== 3 }); else tent(b.from(-82 + i * 41, 0, -18), i === 2 ? 'round' : 'walled'); tent(b.from(-76 + i * 38, 0, -55, b.between(-0.15, 0.15)), i % 2 ? 'walled' : 'small'); }
    for (let i = 0; i < 10; i++) shelter(b.from(-88 + (i % 5) * 44, 0, 36 + (i > 4 ? 34 : 0), i > 4 ? Math.PI : 0)); for (const x of [-66, 22, 66]) campfire(b.from(x, 0, 52));
  },
};
export const shelter = (b: Raise) => lay(b, 'shelter-brush', b.pick(BOUGHS), 0, 0, 0, { size: [10 * b.between(0.9, 1.25), 5 * b.between(0.85, 1.1), 9 * b.between(0.9, 1.3)], shade: b.between(0.85, 1.2), seen: 0 });
const ground: Building = {
  id: 'salidar-army', name: 'Soldiers’ fires near Salidar', place: 'salidar-camp', ground: [240, 200], sign: null,
  says: [
    { what: 'The soldiers have several camps in the woods, and most of them sleep on the ground.', basis: 'book', src: src('LoC', 7, 8, 15) },
    { what: 'The camps are in clearings.', basis: 'inferred', src: src('LoC', 7), why: 'The book has clearings near the village with sheep and cattle in them.' },
    { what: 'Forges work in the open, and horses stand along picket lines.', basis: 'book', src: src('LoC', 'prologue', 7) },
    { what: 'Eight men share a fire.', basis: 'guess', why: 'The books leave it out.' },
  ],
  build(b) {
    yard(b, 236, 196, GROUND); for (let i = 0; i < 9; i++) { if (i === 4) continue; bivouac(b.from(((i % 3) - 1) * 44 - 40, 0, (Math.floor(i / 3) - 1) * 50, i)); } tent(b.from(-40, 0, 0), 'walled', CANVAS);
    smithy(b.from(66, 0, 40)); horseLine(b.from(76, 0, -34, 0.1), 72, 5.6, [-1, 1], 0.8); wagon(b.from(74, 0, 74, 0.1), {}); lay(b, 'hay', [`roof|${Biome.Steppe}`, 1.1], 104, 0, -8, { seen: 3 });
  },
};
export function smithy(b: Raise) { lay(b, 'field-forge', IRON, 0, 0, 0, { seen: 3 }); b.put('embers', 'glow', -2.8, 2.5, 0, { size: [2, 1.7, 2], seen: 1.5 }); lay(b, 'barrel', OAK, 1, 0, 3.4, { seen: 2 }); lay(b, 'hitchrail', OAK, 2, 0, -7, { seen: 3 }); }
export const buildings = [pavilion, study, quarter, officers, snow, ice, ground];
