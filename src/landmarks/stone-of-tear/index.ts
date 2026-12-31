// The Stone of Tear: a small mountain of seamless grey stone, a square mile or more, raised with the One Power
// soon after the Breaking, on the river at the city's edge. From the books: the size, the cliff-like mass, the
// open plaza on the three landward sides and the docks of its own. Its height isn't in our sources. We keep it
// under the White Tower's 600 ft, the tallest building known. The arrangement of its masses is ours.
import { at, block, cone, drum, Kit, mix, random, turned, type PlacedLandmark } from '../kit';

const HALF = 2_900; // of the fortress itself; the river lies towards -x

const stoneOfTear: PlacedLandmark = {
  id: 'stone-of-tear', placeId: 'stone-of-tear', sizeFt: 8_600, levelOverFt: 4_000, river: 'face',
  build(level, style, rich = false) {
    const kit = new Kit(), rnd = random(77), sides = [rich ? 16 : 10, 8, 6][level];
    // Cliffs stepping up to the middle. Each mass leans back and overlaps its neighbours, so no joint shows.
    kit.add('stone', block(1.94 * HALF, 540, 1.94 * HALF, 0.9), at(0, -300, 0));
    kit.add('stone', block(4_500, 410, 4_600, 0.86), at(-150, 0, 0));
    kit.add('stone', block(3_100, 490, 3_200, 0.82), at(-200, 0, 60));
    kit.add('stone', block(1_700, 535, 1_800, 0.74), at(-240, 0, 0, 0.12));
    if (level < 2) {
      for (let i = 0; i < [rich ? 520 : 260, 70][level]; i++) {
        const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()), sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const r = d * mix(0.93, 1.03, rnd()) * HALF / sq, w = mix(180, 560, rnd() * rnd()) * (level ? 1.5 : 1);
        kit.add('stone', block(w, mix(585, 270, d ** 1.3) * mix(0.68, 1.03, rnd()), w * mix(0.6, 1.4, rnd()), mix(0.35, 0.75, rnd())),
          at(r * Math.cos(a), 0, r * Math.sin(a), rnd() * 0.8 - 0.4));
      }
      // Great corner towers, half sunk in the cliff.
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        kit.add('stone', drum(330, 235, 430, sides * 2), at(x * HALF * 0.94, 0, z * HALF * 0.94));
        kit.add('stone', drum(255, 255, 30, sides * 2), at(x * HALF * 0.94, 430, z * HALF * 0.94));
      }
      // Towers on the heights, and the dome over the Heart of the Stone.
      const spires = [[-620, -560, 575], [260, -700, 550], [420, 520, 565], [-760, 640, 555], [-1_300, 0, 530], [900, -60, 525]];
      for (const [x, z, h] of spires) {
        kit.add('stone', drum(125, 88, h, sides), at(x, 0, z));
        kit.add('stone', drum(106, 106, 24, sides), at(x, h, z));
        if (level === 0) kit.add('stone', cone(80, 12, sides), at(x, h + 24, z));
      }
      kit.add('stone', turned([[330, 520], [325, 535], [285, 556], [190, 577], [80, 587], [0, 590]], sides * 2), at(-240, 0, 0));
    }
    // The plaza on the three landward sides, and the docks on the river.
    kit.add('road', block(4_500, 304, 8_000, 0.995), at(1_900, -300, 0));
    kit.add('road', block(4_600, 303, 2_000, 0.995), at(-1_700, -300, -3_000)).add('road', block(4_600, 303, 2_000, 0.995), at(-1_700, -300, 3_000));
    kit.add('stone', block(700, 312, 4_800, 0.98), at(-HALF - 250, -300, 0));
    if (level === 0) for (let i = 0; i < 11; i++) {
      const z = mix(-2_150, 2_150, i / 10);
      kit.add('wood', block(620, 12, 46), at(-HALF - 850, 2, z));
      for (const s of [-1, 1]) for (let p = 0; p < (rich ? 5 : 2); p++) kit.add('wood', block(9, 70, 9), at(-HALF - 1_130 + p * (rich ? 130 : 480), -50, z + s * 20));
    }
    return kit.build(style);
  },
};
export default stoneOfTear;
