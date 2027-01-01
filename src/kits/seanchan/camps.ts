// A camp of the Ever Victorious Army with its fliers' field, and the canopy where the Dragon Reborn met the Daughter of the
// Nine Moons. The camp is pieced together from several in the novels, and its plan follows the Roman army's.
import type { HistorySource } from '../../contracts';
import type { Building, Raise } from '../format';
import { GOLD, SEA, WHITE as CLOTH } from '../toman-head/mats';
import { fire, horseLine, lay } from '../travelers/build';
import { ASH, BLACK, BLUE, CANVAS, EARTH, GREEN, GROUND, HEMP, HIDE, IRON, LEATHER, OAK, PALE, RED, STRAW, TAN, WHITE, YELLOW, settle, type Paint } from '../travelers/stuffs';

const ROMAN: HistorySource = { work: 'Pseudo-Hyginus, De munitionibus castrorum', url: 'https://www.roman-britain.co.uk/classical-references/de-munitionibus-castrorum-pseudo-hyginus', note: 'Read for how an army on the march laid out its camp: rows of tents that face each other with animals behind, a main street 60 feet wide, a clear strip inside the bank, and a bank and ditch with stakes.' };

/** A staff with a flag's foot at its top. */
const staff = (b: Raise, x: number, z: number, high: number) => { lay(b, 'mast', ASH, x, 0, z, { size: [0.9, high, 0.9], seen: 0 }); return b.from(x, high - 10.4, z, 0.5); };
const streamer = (b: Raise, x: number, z: number, high: number, dye: Paint, long = 20) => { lay(b, 'mast', ASH, x, 0, z, { size: [0.9, high, 0.9], seen: 0 }); lay(b.from(x, high - 5, z, 0.5), 'streamer', dye, 0.2, 0, 0, { size: [long, 4.6, 2.6], seen: 0 }); };
function wagon(b: Raise, load: boolean) { lay(b, 'wagon', OAK, 0, 0, 0, { seen: 0 }); if (load) lay(b, 'wagon-canvas', CANVAS, 0, 7, 0, { seen: 0 }); }
/** A smith at his work, out in the open. */
function forge(b: Raise) { b.put('yard', GROUND, 0, 0.03, 0, { size: [26, 0.1, 20], seen: 4 }); lay(b, 'field-forge', IRON, 0, 0, 0, { seen: 3 }); b.put('embers', 'glow', -2.8, 2.5, 0, { size: [2, 1.7, 2], seen: 1.5 }); lay(b, 'barrel', OAK, 1, 0, 3.4, { seen: 2 }); lay(b, 'hitchrail', OAK, 2, 0, -7, { seen: 3 }); }
function raken(b: Raise, open: boolean, tone = 1) { lay(b, 'beast-raken', HIDE, 0, 0, 0, { seen: 0, shade: tone }); lay(b, open ? 'beast-raken-open' : 'beast-raken-shut', LEATHER, 0, 0, 0, { seen: 0, shade: tone }); }

const CX = -115, HALF = 254, DEEP = 295;
function bank(b: Raise) {
  const one = (r: Raise, x: number, w: number) => { lay(r, 'turf-wall', EARTH, x, 0, 0, { size: [w, undefined, undefined], seen: 0 }); lay(r, 'stakes', OAK, x, 0, 0, { size: [w, undefined, undefined], seen: 3 }); };
  const side = (r: Raise, long: number, open: (x: number) => boolean) => { const n = Math.round(long / 24), w = long / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w - long / 2; if (!open(x)) one(r, x, w); } };
  const c = b.from(CX, 0, 0), w = c.walls(HALF * 2, DEEP * 2), gate = (x: number) => Math.abs(x) < 26;
  side(w.front, HALF * 2, gate); side(w.back, HALF * 2, gate); side(w.left, DEEP * 2, () => false); side(w.right, DEEP * 2, gate);
  for (const r of [w.front, w.right]) for (const s of [-1, 1]) lay(r.from(s * 34, 0, 13, s * 0.25), 'gate-barrier', OAK, 0, 0, 0, { seen: 3 });
}
/** Two rows of tents, face to face across a lane with fires in it, and the men's horses behind one of them. */
function strip(b: Raise, z: number) {
  for (const s of [-1, 1]) {
    const r = b.from(CX + s * 122, 0, z);
    r.put('yard', GROUND, 0, 0.02, 0, { size: [186, 0.1, 30], seen: 0, shade: 0.97 });
    for (let i = 0; i < 15; i++) for (const e of [-1, 1]) lay(r.from((i - 7) * 12.2, 0, e * 17.5, e > 0 ? Math.PI : 0), 'tent-small', PALE, 0, 0, 0, { seen: 0, shade: 0.97 + 0.06 * b.rng() });
    for (const x of [-61, 0, 61]) fire(r.from(x, 0, 0), { logs: 2, kettle: b.rng() < 0.7 });
    for (const x of [-30, 30]) lay(r, 'lances', ASH, x, 0, b.between(-3, 3), { seen: 2 });
    horseLine(r.from(0, 0, 28.5), 178, 5.6, [1], 0.8);
  }
}
export const camp: Building = {
  id: 'seanchan-camp', name: 'A camp of the Ever Victorious Army', place: null, ground: [780, 640], sign: null,
  says: [
    { what: 'Neat rows of pale tents and horselines, for about a thousand men, on open ground large enough for raken to land.', basis: 'book', src: [{ book: 'KoD', ch: 34 }] },
    { what: 'The command tent is tall and walled, of pale canvas. Vents along its peak also let out smoke.', basis: 'book', src: [{ book: 'KoD', ch: 34 }] },
    { what: 'Three flagstaffs mark it. The tallest flies the Imperial Banner, a golden hawk with lightning in its claws and a blue border. The others fly the banners of two regiments.', basis: 'book', src: [{ book: 'KoD', ch: 34 }] },
    { what: 'A tall message pole, with a long red strip at its top.', basis: 'book', src: [{ book: 'KoD', ch: 34 }, { book: 'TPoD', ch: 22 }] },
    { what: 'The sul’dam have a tent larger than the captain’s.', basis: 'book', src: [{ book: 'TPoD', ch: 22 }] },
    { what: 'The fliers’ field is a long, trampled pasture marked by colored streamers on tall poles. Men hold up baskets to feed the raken.', basis: 'book', src: [{ book: 'TPoD', ch: 24 }] },
    { what: 'Raken are gray and leathery, with long necks, long thin tails and two legs. Their ribbed wings span thirty paces or more.', basis: 'book', src: [{ book: 'KoD', ch: 12 }, { book: 'TPoD', ch: 24 }] },
    { what: 'Store tents as big as large houses, and great stacks of crates, casks and barrels.', basis: 'book', src: [{ book: 'KoD', ch: 'prologue' }] },
    { what: 'Supply wagons with canvas lashed tight over their loads.', basis: 'book', src: [{ book: 'CoT', ch: 1 }] },
    { what: 'A bank with sharpened stakes round the whole camp, open at three gates.', basis: 'inferred', src: [{ book: 'WH', ch: 32 }], why: 'The Seanchan are said to build fortified camps in Illian. How they are fortified is not told.' },
    { what: 'Tents face each other across lanes, with the horses behind them. A wide street runs through the middle, and a strip inside the bank is kept clear.', basis: 'history', read: [ROMAN], why: 'The books say only that the rows are neat.' },
    { what: 'The regiments’ banners, the smithies in the open, and where each thing stands.', basis: 'guess', why: 'No camp is described from end to end. This one joins what is told of several.' },
  ],
  build(b) {
    bank(b);
    b.put('yard', EARTH[0], CX, 0.03, 20, { size: [60, 0.1, 590], seen: 0 }); b.put('yard', EARTH[0], CX + 20, 0.05, 10, { size: [430, 0.1, 34], seen: 0 });
    for (const z of [246, 180, 114, 48]) strip(b, z);
    // The general, his officers, and the women with the leash.
    const hq = b.from(CX, 0, -72);
    lay(hq, 'tent-command', PALE, 0, 0, 0, { seen: 0, shade: 1.05 });
    const main = staff(hq, 0, 50, 54), flag = { size: [14.5, 10, undefined] as const, seen: 0 };
    main.put('flag-cloth', CLOTH, 0.3, 0, 0, flag).put('flag-hem', SEA, 0.3, 0, 0, flag).put('flag-hawk', GOLD, 0.3, 0, 0, flag);
    for (const [s, field, edge] of [[-1, 'roof', YELLOW], [1, GREEN[0], WHITE]] as const) { const f = staff(hq, s * 20, 46, 40); const how = { size: [11, 7.6, undefined] as const, seen: 0, shade: 1.3 }; f.put('flag-cloth', field, 0.3, 2.6, 0, how).put('flag-hem', edge[0], 0.3, 2.6, 0, how); }
    for (const [i, x] of [-76, -106, -136, -166, -196].entries()) { lay(hq.from(x, 0, 14), 'tent-walled', i % 2 ? PALE : CANVAS, 0, 0, 0, { seen: 0 }); lay(hq.from(x - 4, 0, -24, Math.PI), 'tent-walled', PALE, 0, 0, 0, { seen: 0 }); }
    for (const x of [88, 128]) lay(hq.from(x, 0, 2), 'tent-walled', PALE, 0, 0, 0, { size: [22, 15.5, 28], seen: 0, shade: 1.04 });
    fire(hq.from(108, 0, 34), { logs: 3 }); fire(hq.from(-120, 0, 42), { logs: 2 });
    streamer(hq, 58, 46, 50, RED, 24);
    forge(hq.from(184, 0, 22, 0.1)); forge(hq.from(186, 0, -18, -0.1));
    // Stores behind, by the back gate.
    const back = b.from(CX, 0, -236);
    for (const s of [-1, 1]) for (const x of [72, 124, 176]) lay(back.from(s * x, 0, -8), 'tent-store', x === 124 ? CANVAS : PALE, 0, 0, 0, { seen: 0 });
    for (let i = 0; i < 12; i++) wagon(back.from(-210 + i * 14.5, 0, 66 + b.between(-2, 2), Math.PI / 2 + b.between(-0.04, 0.04)), b.rng() < 0.8);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      const x = 48 + i * 18 + b.between(-1.5, 1.5), z = 38 + j * 12.5 + b.between(-1, 1), turn = b.between(-0.1, 0.1), at = back.from(x, 0, z, turn), k = b.rng();
      if (k < 0.42) lay(at, 'crates', ASH, 0, 0, 0, { seen: 0 }); else if (k < 0.76) lay(at, 'casks', OAK, 0, 0, 0, { seen: 0 }); else if (k < 0.88) lay(at, 'sacks', TAN, 0, 0, 0, { seen: 0 }); else if (k < 0.95) lay(at, 'hay', STRAW, 0, 0, 0, { seen: 0 });
    }
    field(b.from(272, 0, 0)); settle(b.parts);
  },
};
function field(b: Raise) {
  b.put('yard', EARTH[0], 0, 0.02, 70, { size: [170, 0.1, 440], seen: 0, shade: 0.95 }); b.put('yard', GROUND, 0, 0.02, -215, { size: [205, 0.1, 150], seen: 0 });
  const dyes = [RED, BLUE, YELLOW, GREEN, RED, BLUE, YELLOW, GREEN];
  [290, 140, -10, -140].forEach((z, i) => { for (const s of [-1, 1]) streamer(b, s * (s > 0 ? 94 : 96), z, 38, dyes[i * 2 + (s > 0 ? 1 : 0)], 18); });
  raken(b.from(4, 0, 60, Math.PI / 2), true);
  for (const [z, t] of [[-180, 0.1], [-226, -0.08], [-272, 0.04]] as const) { const at = b.from(58, 0, z, Math.PI + t); raken(at, false, b.between(0.92, 1.1)); lay(at, 'basket', HEMP, 20, 0, 3.5, { seen: 2 }); }
  for (const z of [-176, -208, -240, -272]) lay(b.from(-74, 0, z, -Math.PI / 2), 'tent-walled', PALE, 0, 0, 0, { seen: 0 });
  fire(b.from(-36, 0, -224), { logs: 3 });
  for (let i = 0; i < 5; i++) lay(b, 'basket', HEMP, -50 + b.between(-3, 3), 0, -190 - i * 5, { seen: 2, shade: b.between(0.85, 1.1) });
  lay(b.from(-46, 0, -262, 0.2), 'crates', ASH, 0, 0, 0, { seen: 0 }); wagon(b.from(0, 0, -292, 0.05), true); wagon(b.from(-38, 0, -294, -0.04), false);
}

export const parley: Building = {
  id: 'parley-pavilion-falme', name: 'The pavilion outside Falme', place: 'falme', ground: [110, 90], sign: null,
  says: [
    { what: 'A striped pavilion of black and white, open at its sides, just outside the town. Here the Dragon Reborn meets the Daughter of the Nine Moons.', basis: 'book', src: [{ book: 'TGS', ch: 35 }] },
    { what: 'A table stands on a dais, with two chairs on the same level across from each other.', basis: 'book', src: [{ book: 'TGS', ch: 35 }] },
    { what: 'The scalloped edge, the cloth on the table, and the lacquer of the chairs.', basis: 'guess', why: 'None of it is described. High Lord Turak’s household uses lacquered things (TGH 29).' },
    { what: 'Its size.', basis: 'guess', why: 'It has to hold a dais, both parties and their guards.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 2, { size: [84, 0.1, 64], seen: 0 });
    lay(b, 'pavilion', BLACK, 0, 0, 0, { seen: 0, shade: 1.3 }); lay(b, 'pavilion-stripes', WHITE, 0, 0, 0, { seen: 0 }); lay(b, 'pavilion-poles', ASH, 0, 0, 0, { seen: 0 });
    lay(b, 'box', OAK, 0, 0, 0, { size: [24, 1.3, 15], seen: 0, shade: 1.1 }); lay(b, 'box', BLUE, 0, 1.3, 0, { size: [21, 0.12, 12], seen: 0 });
    for (const s of [-1, 1]) lay(b, 'box', ASH, 0, 0, s * 8.6, { size: [8, 0.65, 2.2], seen: 2 });
    const top = b.from(0, 1.42, 0); lay(top, 'state-table', WHITE, 0, 0, 0, { size: [6, undefined, 4], seen: 0 });
    for (const s of [-1, 1]) lay(top.from(s * 6, 0, 0, s * Math.PI / 2), 'state-chair', s > 0 ? RED : BLACK, 0, 0, 0, { seen: 0, shade: s > 0 ? 1 : 1.6 });
    settle(b.parts);
  },
};
