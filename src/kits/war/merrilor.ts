// The Field of Merrilor in pieces: an army's camp, the pavilion and the trees round it, the palisade, the house that the
// battle is commanded from, and the dragons. src/layers/settlements/merrilor.ts lays the whole field with them, by date.
import { Biome } from '../../contracts';
import type { Building, Raise } from '../format';
import type { Bearer } from '../heraldry/arms';
import { fly } from '../heraldry/banner';
import { fire, horseLine, lay } from '../travelers/build';
import { ASH, BROWN, CANVAS, DUN, EARTH, GROUND, HEMP, HORSES, LANE, OAK, PALE, SOOT, STRAW, TAN, settle, type Paint } from '../travelers/stuffs';
import { HALL } from './last-parts';
import { CHAR, LOAM } from './parts';

const TAU = Math.PI * 2;
/** Bronze, and the dark shingles of the Seanchan's house. */
export const BRONZE: Paint = ['metal', 0.62], THIN: Paint = [`roof|${Biome.Hills}`, 0.9];
const src = (...chs: number[]) => chs.map((ch) => ({ book: 'AMoL', ch }));

// ---------- Camps
export interface Camp {
  /** Tents in a row, and how many double rows. */
  long: number; rows: number;
  /** How its people camp: in straight rows, wherever there was room, or as the Aiel do. */
  manner?: 'rows' | 'loose' | 'aiel';
  flies?: readonly Bearer[];
  /** What the tents of those who lead are dyed. */
  dye?: Paint; stripes?: Paint;
  /** Tents for those who lead: one as large as a house, and smaller ones by it. */
  chiefs?: number;
  horses?: boolean;
}
const ROW = 76, STEP = 13;
/** Feet across and deep, with what lies at its edge. */
export const sizeOf = ({ long, rows, manner = 'rows' }: Camp): [w: number, d: number] => (manner === 'rows' ? [long * STEP + 60, rows * ROW + 190] : [long * 27, rows * 64 + 100]);
const wagon = (b: Raise, load: boolean) => { lay(b, 'wagon', b.pick([ASH, BROWN, DUN]), 0, 0, 0, { seen: 0 }); if (load) lay(b, 'wagon-tilt', b.pick([CANVAS, CANVAS, TAN]), 0, 7, 0, { seen: 0 }); };
/** Laid out on ground that may slope: each row, and each loose tent, keeps its own foot. */
export function* tents(b: Raise, c: Camp): Generator<void> {
  const { long, rows, manner = 'rows', flies = [], dye = CANVAS, stripes, chiefs = 2, horses = true } = c, [w, d] = sizeOf(c), top = -d / 2;
  const head = b.apart(0, top + 62);
  if (chiefs) lay(head, 'tent-command', dye, 0, 0, 0, { seen: 0, shade: 1.02 });
  for (let i = 1; i < chiefs; i++) { const s = i % 2 ? -1 : 1, x = s * (30 + 24 * Math.ceil(i / 2)), at = b.apart(x, top + 62 + b.between(-6, 6)); lay(at, 'tent-walled', dye, 0, 0, 0, { size: [18, 13.5, 22], seen: 0, shade: b.between(0.92, 1.05) }); if (stripes) lay(at, 'tent-walled-stripes', stripes, 0, 0, 0, { size: [18, 13.5, 22], seen: 0 }); }
  flies.forEach((who, i) => fly(b.apart((i - (flies.length - 1) / 2) * 30 + 6, top + 112), who, 0, 0, 0, who === 'dragon' ? 9 : 11, { staff: i ? 34 : 40, turn: 0.35 + b.between(-0.1, 0.1) }));
  yield;
  if (manner === 'rows') for (let k = 0; k < rows; k++) {
    const z = top + 150 + k * ROW;
    for (const s of [-1, 1]) { // two halves with a street between them
      const n = Math.round(long / 2), r = b.apart(s * ((n * STEP) / 2 + 15), z), tone = b.between(0.93, 1.02);
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) if (b.rng() > 0.03) lay(r.from((i - (n - 1) / 2) * STEP, 0, e * 15.5, e > 0 ? Math.PI : 0), 'tent-small', b.rng() < 0.86 ? CANVAS : TAN, 0, 0, 0, { seen: 0, shade: tone * b.between(0.95, 1.05) });
      for (let x = -n * STEP / 2 + 30; x < (n * STEP) / 2; x += 78) fire(r.from(x, 0, b.between(-2, 2)), { logs: 2, kettle: b.rng() < 0.6 });
      lay(r, 'lances', ASH, b.between(-20, 20), 0, 0, { seen: 2 });
      if (horses && k % 2 === 0) horseLine(r.from(0, 0, 33), n * STEP - 16, 7, [1], 0.7);
    }
    yield;
  } else {
    const n = long * rows, aiel = manner === 'aiel';
    for (let i = 0; i < n; i++) {
      const t = i * 2.39996, q = Math.sqrt((i + 0.6) / n) * 0.5, at = b.apart(w * q * Math.cos(t) + b.between(-8, 8), 70 + (d - 120) * q * Math.sin(t) + b.between(-8, 8), b.between(0, TAU));
      if (aiel) lay(at, 'tent-low', b.pick([TAN, DUN, HEMP]), 0, 0, 0, { seen: 0, shade: b.between(0.85, 1.1) });
      else lay(at, b.rng() < 0.24 ? 'tent-walled' : 'tent-small', b.pick([CANVAS, TAN, TAN, PALE]), 0, 0, 0, { seen: 0, shade: b.between(0.8, 1.02) });
      if (i % 5 === 2) fire(at.from(0, 0, 17), { logs: 2, kettle: b.rng() < 0.6 });
      if (!aiel && i % 9 === 4) wagon(at.from(24, 0, 2, b.between(-0.4, 0.4)), b.rng() < 0.6);
      if (i % 24 === 23) yield;
    }
  }
  if (manner !== 'aiel') { const n = Math.min(14, Math.round(w / 42)); for (let i = 0; i < n; i++) { const at = b.apart((i - (n - 1) / 2) * 17, d / 2 - 22, Math.PI / 2 + b.between(-0.06, 0.06)); if (i % 5 === 3) lay(at, b.pick(['crates', 'casks', 'hay']), b.pick([ASH, OAK, STRAW]), 0, 0, 0, { seen: 0 }); else wagon(at, b.rng() < 0.75); } }
}

// ---------- The pavilion
/** `open`: its sides are rolled up, and there are tables with maps. */
export function pavilion(b: Raise, open: boolean) {
  lay(b, 'hall-roof', CANVAS, 0, 0, 0, { seen: 0, shade: 1.04 }); lay(b, 'hall-hem', CANVAS, 0, 0, 0, { seen: 0, shade: 0.96 });
  lay(b, open ? 'hall-sides-up' : 'hall-sides', CANVAS, 0, 0, 0, { seen: 0, shade: 0.97 }); lay(b, 'hall-poles', ASH, 0, 0, 0, { seen: 0 });
  fly(b, 'dragon', HALL.w / 2 + 6, 0, 0, 11, { staff: 46, turn: 0.35 }); fly(b, 'light', -HALL.w / 2 - 6, 0, 0, 14, { staff: 46, turn: 0.35 });
  lay(b, 'box', OAK, 0, 2.5, 0, { size: [5, 0.25, 3.4], seen: 1 }); for (const s of [-1, 1]) lay(b, 'box', OAK, s * 2, 0, 0, { size: [0.3, 2.5, 2.8], seen: 1 });
  if (open) for (const [x, z] of [[-52, -18], [-36, 16], [-20, -20], [24, 20], [38, -16], [54, 12]] as const) { // planks on trestles, and stools
    const at = b.from(x, 0, z, b.between(-0.2, 0.2)); lay(at, 'box', ASH, 0, 2.5, 0, { size: [12, 0.25, 4], seen: 2 }); for (const s of [-1, 1]) lay(at, 'box', OAK, s * 4.6, 0, 0, { size: [0.3, 2.5, 3.4], seen: 2 });
    lay(at, 'box', PALE, b.between(-2, 2), 2.75, 0, { size: [6, 0.08, 3], seen: 2 });
    for (let i = 0; i < 6; i++) lay(at, 'box', OAK, (Math.floor(i / 2) - 1) * 3.8, 0, i % 2 ? 4 : -4, { size: [1.5, 1.6, 1.5], seen: 1.5, shade: b.between(0.8, 1.1) });
  }
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + 0.2, x = 64 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, z = 37 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7; b.put('light-globe', 'glow', x, 11.2, z, { seen: 1 }); }
}

// ---------- The war
const LOG = 12;
/** The palisade along x, its points to +z, and the walk behind it that archers stand on. `hurt`: from 0 to 1, how much of it has burned or come down. */
export function palisade(b: Raise, from: number, to: number, hurt = 0) {
  const n = Math.max(1, Math.round((to - from) / LOG)), w = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const at = b.apart(from + (i + 0.5) * w, 0), patch = 0.5 + 0.5 * Math.sin((from + i * w) * 0.011 + 2) * Math.sin((from + i * w) * 0.0043), gone = hurt > 0 && patch * 0.75 + b.rng() * 0.25 < hurt, shade = b.between(0.92, 1.08);
    if (gone) { // stumps, and logs on the ground
      if (b.rng() < 0.55) lay(at, 'palisade', CHAR, 0, 0, 0, { size: [w, 16.4, 2], turn: b.between(-0.06, 0.06), seen: 0, shade: b.between(1, 1.9) });
      else for (let k = 0; k < 3; k++) lay(at.from(b.between(-3, 3), 0, b.between(-9, 7), b.between(0, TAU)), 'log-seat', k ? OAK : CHAR, 0, 0, 0, { size: [9.4, 1.9, 2], seen: 0, shade: 1.3 });
      continue;
    }
    lay(at, 'palisade', OAK, 0, 0, 0, { size: [w, undefined, undefined], seen: 0, shade }); lay(at.from(0, 0, 0, Math.PI), 'wall-walk', ASH, 0, 0, 0, { size: [w, undefined, undefined], seen: 0, shade: shade * 0.95 });
  }
}
/** Sharpened stakes on a low bank, along x, leaning out to +z. */
export function stakes(b: Raise, from: number, to: number, keep = 1) {
  const n = Math.max(1, Math.round((to - from) / 24)), w = (to - from) / n;
  for (let i = 0; i < n; i++) { if (b.rng() > keep) continue; const at = b.apart(from + (i + 0.5) * w, 0); lay(at, 'turf-wall', EARTH, 0, 0, 0, { size: [w, 6, 13], seen: 0, shade: b.between(0.92, 1.05) }); if (b.rng() < keep) lay(at, 'stakes', OAK, 0, 0, 0, { size: [w, 9.6, 10], seen: 2, shade: b.between(0.9, 1.1) }); }
}
/** One dragon, pointing to +x. */
export function dragon(b: Raise, broken = false) {
  if (broken) { lay(b.from(0, -0.9, 0), 'dragon-cart', CHAR, 0, 0, 0, { seen: 0, shade: b.between(1, 1.7) }); if (b.rng() < 0.6) lay(b.from(b.between(-1, 4), -2.9, b.between(3, 6), b.between(0, TAU)), 'dragon-tube', BRONZE, 0, 0, 0, { seen: 0, shade: 0.6 }); return; }
  lay(b, 'dragon-cart', b.pick([ASH, BROWN]), 0, 0, 0, { seen: 0, shade: b.between(0.9, 1.1) }); lay(b, 'dragon-tube', BRONZE, 0, 0, 0, { seen: 0, shade: b.between(0.92, 1.1) });
}
/** A line of them along z, looking to +x, with their chests of shot and powder well behind. */
export function battery(b: Raise, many: number, broken = 0) {
  for (let i = 0; i < many; i++) {
    const z = (i - (many - 1) / 2) * 22, at = b.apart(b.between(-1.5, 1.5), z, b.between(-0.05, 0.05));
    dragon(at, b.rng() < broken); if (i % 3 === 1) lay(b.apart(-30, z, b.between(-0.2, 0.2)), 'crates', ASH, 0, 0, 0, { size: [8, 5.6, 6.4], seen: 0 });
  }
}
/** The house of paper and posts. `burnt`: what was left of it. */
export function commandPost(b: Raise, burnt: boolean) {
  if (burnt) { lay(b, 'yard', SOOT, 0, 0.05, 0, { size: [64, 0.1, 46], seen: 0 }); lay(b, 'paper-frame', CHAR, 0, -2.5, 0, { seen: 0, shade: 1.2 }); for (const [x, z, k] of [[-12, -4, 1], [9, 3, 1.25], [19, -8, 0.8]] as const) b.put('flames', 'glow', x, 0.5, z, { size: [12 * k, 10 * k, 5.6], turn: x, seen: 0 }); return; }
  lay(b, 'paper-walls', PALE, 0, 0, 0, { seen: 0, shade: 1.05 }); lay(b, 'paper-frame', OAK, 0, 0, 0, { seen: 0 }); lay(b, 'paper-roof', THIN, 0, 0, 0, { seen: 0 });
  fly(b, 'seanchan', 31, 0, 12, 11, { staff: 38, turn: 0.4 });
}

export const hall: Building = {
  id: 'merrilor-pavilion', name: 'The pavilion at Merrilor', place: 'field-of-merrilor', ground: [230, 170], sign: null,
  says: [
    { what: 'A huge pavilion of canvas, in the very middle of the field, where nobody else was allowed to pitch a tent.', basis: 'book', src: src(5) },
    { what: 'Two banners fly over it, Rand’s Dragon and the old black and white emblem of the Aes Sedai.', basis: 'book', src: src(5) },
    { what: 'Thirteen globes of light hang inside. There is one small table and not a single chair.', basis: 'book', src: src(5) },
    { what: 'Its three peaks, how large it is, and how its edge is cut.', basis: 'guess', why: 'It has to hold the rulers of a dozen lands with five followers each.' },
  ],
  build(b) { b.put('yard', GROUND, 0, 0.02, 0, { size: [HALL.w - 2, 0.1, HALL.d - 2], seen: 0 }); pavilion(b, false); settle(b.parts); },
};
export const wall: Building = {
  id: 'merrilor-palisade', name: 'The palisade at Merrilor', place: 'field-of-merrilor', ground: [300, 130], sign: null,
  says: [
    { what: 'Before the woods on the east side of the field is a palisade of sharpened stakes, with walks along it for archers.', basis: 'book', src: src(36, 37) },
    { what: 'The dragons are tubes of bronze, each fixed on a wooden cart that two horses can pull.', basis: 'book', src: [{ book: 'AMoL', ch: 'prologue' }] },
    { what: 'Its height, the row of stakes in front of it, and that a few dragons wait behind it.', basis: 'guess', why: 'The book names the dragons’ places on the Heights and by the ford. These are here so that they can be looked at from close by.' },
  ],
  build(b) {
    b.put('yard', LANE, 0, 0.02, -14, { size: [290, 0.1, 40], seen: 0 });
    palisade(b.from(0, 0, 8), -144, 144); stakes(b.from(0, 0, 46), -132, 132); for (const s of [-1, 1]) lay(b.from(s * 134, 0, 45, s * Math.PI / 2), 'earth-bank', EARTH, 0, 0, 0, { size: [22, 6.6, 12], seen: 0 });
    for (const x of [-80, -40, 0]) { dragon(b.from(x, 0, -34, Math.PI / 2 + 0.06)); } lay(b, 'crates', ASH, 44, 0, -38, { seen: 0 });
    for (const z of [-2.1, 2.1]) lay(b, 'beast-horse', b.pick(HORSES), 92, 0, -36 + z * 1.4, { turn: 0.1, seen: 0 });
  },
};
export const post: Building = {
  id: 'merrilor-command-post', name: 'The house below Dashar Knob', place: 'field-of-merrilor', ground: [110, 80], sign: null,
  says: [
    { what: 'A house of one floor, no bigger than a small farmhouse, in a cleft with high walls at the southern foot of Dashar Knob.', basis: 'book', src: src(37) },
    { what: 'The walls are of tenmi, which the Seanchan use and which looks like paper.', basis: 'book', src: src(37) },
    { what: 'The posts between them, the low roof, and the banner at the door.', basis: 'history', read: [{ work: 'Shōji, Wikipedia', url: 'https://en.wikipedia.org/wiki/Shoji', note: 'Read for how walls of thin paper are held by a lattice of wood, and how they slide.' }], why: 'The Seanchan at home build with screens like these. The book says nothing about its frame.' },
  ],
  build(b) { b.put('yard', GROUND, 0, 0.02, 4, { size: [100, 0.1, 70], seen: 0 }); commandPost(b, false); lay(b, 'casks', OAK, -36, 0, 4, { seen: 0 }); settle(b.parts); },
};
/** Earth torn open, along x. */
export const gash = (b: Raise, long: number) => { for (let x = -long / 2 + 12; x < long / 2; x += 22) lay(b.apart(x, b.between(-4, 4), b.between(-0.2, 0.2)), 'earth-bank', LOAM, 0, 0, 0, { size: [26, b.between(2.6, 5), 10], seen: 0, shade: b.between(0.85, 1.1) }); };
