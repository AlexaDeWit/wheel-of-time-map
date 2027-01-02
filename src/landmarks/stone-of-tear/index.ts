// The Stone of Tear: a grey stone hill of a fortress, fused into one piece with the One Power during or soon
// after the Breaking. From the books: sheer sides of 100 to 120 paces before the first battlement, a banner at least 300
// paces above the river, the river at its foot, and a broad street or plaza round the other sides. A pace is
// taken as three feet. Its area, a square mile or more, is Rand's own guess. Ours: how the masses, towers and
// docks are arranged.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { cloths } from '../../kits/heraldry/banner';
import { at, block, cone, drum, flat, Kit, mix, random, turned, type PlacedLandmark } from '../kit';

const HALF = 2_900; // of the fortress itself; the river lies towards -x

const stoneOfTear: PlacedLandmark = {
  id: 'stone-of-tear', placeId: 'stone-of-tear', sizeFt: 8_600, levelOverFt: 4_000, river: 'face',
  *build(level, style, rich = false) {
    const kit = new Kit(), rnd = random(77), sides = [rich ? 16 : 10, 8, 6][level];
    // Cliffs stepping up to the middle. Each mass leans back and overlaps its neighbours, so no joint shows.
    kit.add('stone', block(1.96 * HALF, 630, 1.96 * HALF, 0.965), at(0, -300, 0));
    kit.add('stone', block(4_500, 480, 4_600, 0.88), at(-150, 0, 0));
    kit.add('stone', block(3_300, 620, 3_300, 0.82), at(-200, 0, 60));
    kit.add('stone', block(2_000, 750, 2_000, 0.66), at(-240, 0, 0, 0.12));
    if (level < 2) {
      for (let i = 0; i < [rich ? 520 : 260, 70][level]; i++) {
        if (i % 16 === 15) yield;
        const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()), sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const r = d * mix(0.93, 1.03, rnd()) * HALF / sq, w = mix(180, 560, rnd() * rnd()) * (level ? 1.5 : 1);
        kit.add('stone', block(w, mix(850, 335, d ** 0.85) * mix(0.72, 1.03, rnd()), w * mix(0.6, 1.4, rnd()), mix(0.35, 0.75, rnd())),
          at(r * Math.cos(a), 0, r * Math.sin(a), rnd() * 0.8 - 0.4));
      }
      // Great corner towers, half sunk in the cliff.
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        kit.add('stone', drum(330, 250, 470, sides * 2), at(x * HALF * 0.94, 0, z * HALF * 0.94));
        kit.add('stone', drum(255, 255, 30, sides * 2), at(x * HALF * 0.94, 470, z * HALF * 0.94));
      }
      // Towers on the heights, and the dome over the Heart of the Stone.
      const spires = [[-620, -560, 850], [260, -700, 810], [420, 520, 830], [-860, 640, 790], [-1_500, 0, 690], [1_100, -60, 700]];
      for (const [x, z, h] of spires) {
        kit.add('stone', drum(125, 88, h, sides), at(x, 0, z));
        kit.add('stone', drum(106, 106, 24, sides), at(x, h, z));
        if (level === 0) kit.add('stone', cone(80, 12, sides), at(x, h + 24, z));
      }
      kit.add('stone', turned([[340, 740], [335, 770], [295, 812], [200, 850], [80, 868], [0, 872]], sides * 2), at(-240, 0, 0));
    }
    kit.add('wood', drum(9, 6, 1_130, 6), at(-240, 0, 0));
    // The banner: Tear's own, as before the Dragon took the Stone and again by KoD 21.
    for (const c of cloths('tear', 185, level === 0)) kit.cloth(c.dye, flat(new BufferGeometry().setAttribute('position', new BufferAttribute(c.at, 3))), at(-234, 940, 0));
    kit.add('stone', drum(120, 80, 930, sides), at(-240, 0, 0)).add('stone', drum(98, 98, 24, sides), at(-240, 910, 0)); // its tower, highest and at the centre
    // The plaza on the three landward sides, and the docks on the river.
    kit.add('road', block(3_300, 304, 6_600, 0.995), at(1_650, -300, 0));
    kit.add('road', block(3_200, 303, 1_000, 0.995), at(-1_500, -300, -2_800)).add('road', block(3_200, 303, 1_000, 0.995), at(-1_500, -300, 2_800));
    kit.add('stone', block(700, 312, 4_800, 0.98), at(-HALF - 250, -300, 0));
    if (level === 0) for (let i = 0; i < 11; i++) {
      const z = mix(-2_150, 2_150, i / 10);
      kit.add('wood', block(620, 12, 46), at(-HALF - 850, 2, z));
      for (const s of [-1, 1]) for (let p = 0; p < (rich ? 5 : 2); p++) kit.add('wood', block(9, 70, 9), at(-HALF - 1_130 + p * (rich ? 130 : 480), -50, z + s * 20));
    }
    return yield* kit.build(style);
  },
};
export default stoneOfTear;
