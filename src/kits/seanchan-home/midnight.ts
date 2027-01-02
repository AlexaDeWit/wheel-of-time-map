// The Towers of Midnight at Imfaral: thirteen empty fortresses of rough black marble on a plain kept bare. The books tell
// the number, the stone, the height in a word and the bare ground. The plan is ours: twelve round a ring and one inside it.
import type { HistorySource } from '../../contracts';
import type { Building, Raise } from '../format';
import { WORN } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import { lay, spread } from './build';
import { ground } from './halls';
import { PALE, type Paint } from './stuffs';

/** Black marble as it was split, a little lighter than polished black so that its rough faces show. */
const BLACK: Paint = [`stone|${Biome.Snow}`, 0.074], IRON: Paint = [`stone|${Biome.Snow}`, 0.2];
const RING = 1400;
const CYCLOPEAN: HistorySource = { work: 'Wikipedia, “Cyclopean masonry”', url: 'https://en.wikipedia.org/wiki/Cyclopean_masonry', note: 'Read for walls of huge, hardly worked stones in Mycenaean Greece, which later Greeks thought only giants could have raised.' };

/** One shaft: storeys that lean in, each a little narrower than the last, and a crown of slabs. */
function shaft(b: Raise, wide: number, storeys: readonly number[], deep = wide) {
  let w = wide, d = deep, y = 0;
  for (const h of storeys) { lay(b, 'hewn-tier', BLACK, 0, y, 0, { size: [w, h, d], seen: 0 }); y += h; const lean = Math.min(w, d) * 0.16; w = (w - lean) * 0.95; d = (d - lean) * 0.95; }
  lay(b, 'hewn-crown', BLACK, 0, y, 0, { size: [w / 0.95 + 3, Math.max(18, w * 0.78), d / 0.95 + 3], seen: 0 });
}
interface Fort { /** Corners of its wall, and how far they stand from its middle. */ corners: number; far: number; /** The main shaft. */ wide: number; storeys: readonly number[]; /** Lesser shafts grown together with it: where, how wide, turned how far. */ more: readonly (readonly [x: number, z: number, wide: number, turn: number, storeys: readonly number[]])[]; open: boolean }
function fort(at: Raise, { corners, far, wide, storeys, more, open }: Fort) {
  const step = (Math.PI * 2) / corners, out = far * Math.cos(step / 2), long = 2 * far * Math.sin(step / 2), GATE = 58, high = 52;
  ground(at, [WORN, 0.8], 0, 0, out * 1.36, out * 1.36, 0.25);
  for (let i = 0; i < corners; i++) {
    const a = i * step, side = at.from(out * Math.sin(a), 0, out * Math.cos(a), -a), c = a + step / 2;
    if (i) side.bays('hewn-wall', BLACK[0], long, 0, { size: [undefined, high, undefined], shade: BLACK[1], seen: 0 });
    else {
      lay(side, 'hewn-archway', BLACK, 0, 0, 0, { seen: 0 }); lay(side, 'portcullis', IRON, 0, open ? 12.5 : 0, -3, { size: [15.6, 18.5, undefined], seen: 3 });
      const rest = (long - GATE) / 2; for (const s of [-1, 1]) side.from(s * (GATE + rest) / 2, 0, 0).bays('hewn-wall', BLACK[0], rest, 0, { size: [undefined, high, undefined], shade: BLACK[1], seen: 0 });
    }
    const post = at.from(far * Math.sin(c), 0, far * Math.cos(c), -c); lay(post, 'hewn-tier', BLACK, 0, 0, 0, { size: [44, 74, 44], seen: 0 }); lay(post, 'hewn-crown', BLACK, 0, 74, 0, { size: [40, 17, 40], seen: 0 });
  }
  const keep = at.from(0, 0, -far * 0.1); shaft(keep, wide, storeys); for (const [x, z, w, turn, s] of more) shaft(keep.from(x * wide, 0, z * wide, turn), w * wide, s);
  lay(keep, 'hewn-door', BLACK, 0, 0, wide / 2 - 2.6, { seen: 0 });
  // Low stone houses for a garrison that left long ago, with their backs to the walls.
  for (const i of [Math.floor(corners / 3), Math.ceil((corners * 2) / 3)]) { const a = i * step, r = out - 32; lay(at.from(r * Math.sin(a), 0, r * Math.cos(a), Math.PI - a), 'hewn-lodge-tier', BLACK, 0, 0, 0, { size: [Math.min(90, long * 0.5), 24, 30], seen: 0 }); }
}
/** The twelve differ in height and in how their shafts stand. */
const HOURS: readonly Omit<Fort, 'open'>[] = [
  { corners: 5, far: 168, wide: 104, storeys: [96, 84, 72], more: [[0.56, -0.3, 0.6, 0.5, [92, 74]], [-0.58, -0.14, 0.52, -0.4, [80, 50]]] },
  { corners: 6, far: 160, wide: 96, storeys: [104, 92, 78, 60], more: [[-0.58, -0.3, 0.56, 0.35, [100, 62]]] },
  { corners: 4, far: 182, wide: 118, storeys: [88, 72, 56], more: [[0.58, 0.12, 0.5, 0.6, [84, 76, 50]], [-0.58, 0.12, 0.5, -0.6, [84, 52]]] },
  { corners: 5, far: 166, wide: 92, storeys: [112, 96, 80], more: [[0.56, -0.34, 0.62, -0.3, [108, 88]], [-0.58, -0.2, 0.5, 0.75, [70, 44]]] },
];
function build(b: Raise) {
  const roads = 12, sites: { x: number; z: number; r: number }[] = [{ x: 0, z: 0, r: 290 }];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, x = RING * Math.sin(a), z = RING * Math.cos(a), base = HOURS[(i * 3 + Math.floor(i / 4)) % 4], k = 0.94 + ((i * 7) % 5) * 0.035;
    fort(b.apart(x, z, Math.PI - a), { ...base, storeys: base.storeys.map((h) => h * k), open: i % 3 === 0 }); sites.push({ x, z, r: 215 });
    const from = 262, to = RING - 126; ground(b.from(((from + to) / 2) * Math.sin(a), 0, ((from + to) / 2) * Math.cos(a), -a), [WORN, 0.86], 0, 0, 20, to - from, 0.2); ground(b.from(from * Math.sin(a), 0, from * Math.cos(a), -a), [WORN, 0.86], 0, 0, 142, 20, 0.18);
  }
  // The thirteenth, in the middle, the tallest. Its gate looks to the south.
  ground(b, [WORN, 0.86], 0, 238, 20, 50, 0.22);
  fort(b.apart(0, 0), { corners: 8, far: 236, wide: 150, storeys: [124, 108, 94, 76], open: true, more: [[0.55, -0.2, 0.5, 0.4, [118, 96, 60]], [-0.55, -0.2, 0.5, -0.4, [118, 80, 52]], [0, -0.5, 0.54, 0.785, [120, 104, 82]]] });
  // Nothing grows here higher than grass. The axe sees to it.
  for (const x of spread(13, 3480)) for (const z of spread(13, 3480)) {
    const u = x + b.between(-80, 80), v = z + b.between(-80, 80), r = Math.hypot(u, v), a = Math.atan2(u, v), road = Math.abs(Math.sin((a * roads) / 2)) * r * (2 / roads) < 52 && r < RING;
    if (!road && Math.abs(u) < 1700 && Math.abs(v) < 1700 && sites.every((s) => Math.hypot(u - s.x, v - s.z) > s.r)) lay(b.apart(u, v, b.between(0, 6)), 'stumps', PALE, 0, 0, 0, { seen: 2.4, shade: 0.8 });
  }
}
export const midnight: Building = {
  id: 'towers-of-midnight', name: 'The Towers of Midnight', place: 'imfaral', ground: [3500, 3500], sign: null, build,
  says: [
    { what: 'Thirteen tall fortresses of unpolished black marble loom at Imfaral. Their blocks were left rough.', basis: 'book', src: [{ book: 'ToM', ch: 1 }, { book: 'ToM', ch: 'glossary' }] },
    { what: 'The plain round them is open, below misty foothills, and trees and scrub are cut so that attackers find no cover.', basis: 'book', src: [{ book: 'ToM', ch: 1 }] },
    { what: 'By tradition nobody has lived in them since the Consolidation ended.', basis: 'book', src: [{ book: 'ToM', ch: 1 }, { book: 'ToM', ch: 'glossary' }] },
    { what: 'They were the center of military power during the Consolidation, the conquest of Seanchan. Its last battle was fought here, and Artur Hawkwing’s descendants won it.', basis: 'book', src: [{ book: 'ToM', ch: 'glossary' }] },
    { what: 'Legend says that the Imperial family will return to them in a time of dire need, to put right what is wrong.', basis: 'book', src: [{ book: 'ToM', ch: 'glossary' }] },
    { what: 'Deain, who made the first a’dam, was held here once she was leashed herself. Her screams are said to have shaken the towers.', basis: 'book', src: [{ book: 'TGH', ch: 40 }, { book: 'Companion' }] },
    { what: 'Twelve make a ring, like hours, and the thirteenth and tallest is in their middle.', basis: 'guess', why: 'The books give the number and not the plan. We took it from the name.' },
    { what: 'Their heights, from about 260 to 450 feet, and the walled yards round them.', basis: 'guess', why: 'The books call them tall, and fortresses, and say no more.' },
    { what: 'Each is a cluster of leaning shafts under a crown of raw slabs, without any carving.', basis: 'guess', why: 'The rough blocks and their look of primal strength are in the book. The shapes are ours.' },
    { what: 'We made the blocks huge, like the walls of Mycenae and Tiryns.', basis: 'history', read: [CYCLOPEAN], why: 'The books say that the blocks are rough, and not how large. Bronze Age Greeks built so, and the look is as raw.' },
    { what: 'Stumps of felled trees dot the plain, and there are low stone houses for a garrison in the yards.', basis: 'guess', why: 'The axe is in the book. Armies were once based here, but the houses are ours.' },
  ],
};
