// A stand like Imre Stand, where herders shelter and defend themselves, far from any hold.
import type { Building, Raise } from '../format';
import { DUST, EARTH, LINEN, POT, ROCK, THORN, WOOD, tone } from './mats';
import { DARK, EARTH as SOIL, WATER } from '../../layers/settlements/kits';

const GRAY = tone(ROCK), src = [{ book: 'TSR', ch: 37 }], LEDGE = 60;
function hut(b: Raise, w: number, deep: number, h: number) {
  const s = b.walls(w, deep);
  b.put('block', ROCK, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: GRAY * 0.97 });
  for (const [k, wide] of [['front', w], ['left', deep], ['right', deep], ['back', w]] as const) s[k].bays('rubblework', ROCK, wide, 0, { size: [undefined, h, 0.5], shade: GRAY * 1.02 });
  const n = Math.round(w / 12);
  for (let i = 0; i < n; i++) b.put('roof-dirt', EARTH, ((i + 0.5) / n - 0.5) * (w + 0.8), h, 0, { size: [(w + 0.8) / n, undefined, deep + 1], seen: 0, shade: 0.95 });
  b.put('smoke-hole', ROCK, w * 0.16, h + 1.1, -deep * 0.1, { shade: GRAY });
  for (const [x, z, k] of [[-0.34, 0.1, 1.1], [-0.12, -0.22, 0.8], [0.38, 0.18, 0.95]]) b.put('thornbush', THORN, x * w, h + 1, z * deep, { size: [5 * k, 4.2 * k, 5 * k], turn: x * 9 });
  s.front.put('pieced-door', WOOD, w * 0.1, 0.1, 0.3, { size: [4, 6.6, undefined], shade: 0.95 }).put('door-jambs', ROCK, w * 0.1, 0.1, 0.2, { size: [undefined, 7.7, undefined], shade: GRAY * 1.06 });
  for (const x of [-0.34, -0.14, 0.36]) s.front.put('arrowslit', ROCK, x * w, 2.6, 0.3, { size: [1.7, 5, undefined], shade: GRAY });
  for (const k of ['left', 'right'] as const) s[k].put('arrowslit', ROCK, 1, 2.6, 0.3, { size: [1.7, 5, undefined], shade: GRAY });
}
export const stand: Building = {
  id: 'aiel-stand', name: 'A stand in the Waste', place: 'imre-stand', ground: [300, 250], sign: null,
  says: [
    { what: 'A small crude stone house against the foot of a tall butte, so like the rock that it is hard to see.', basis: 'book', src },
    { what: 'Its windows are arrowslits and its one door is of short narrow planks, and thornbushes have rooted in the dirt on the roof.', basis: 'book', src },
    { what: 'A second house as small clings to a ledge some twenty paces up. A deep crevice behind the lower one, with steps cut in it, is the only way there that can be seen.', basis: 'book', src },
    { what: 'At the back, the crevice holds a round pool less than two paces across, fed by a spring.', basis: 'book', src },
    { what: 'A hole in the roof lets out the smoke of an open hearth.', basis: 'book', src },
    { what: 'Long-haired white goats browse the tough grass and the thorns.', basis: 'book', src },
    { what: 'Other stands are much the same.', basis: 'book', src: [{ book: 'TSR', ch: 48 }] },
    { what: 'The butte’s height and shape, and how the steps turn.', basis: 'guess', why: 'The book calls the butte tall and flat-topped ones common. The rest is ours.' },
  ],
  build(b) {
    const rock = (x: number, z: number, size: [number, number, number], turn: number, shade = 1) => b.put('terrace-butte', ROCK, x, 0, z, { size, turn, seen: 0, shade: GRAY * shade });
    b.put('yard', DUST, 0, 0.05, 60, { size: [150, undefined, 90], seen: 0, shade: 0.95 });
    // The butte behind, and a lower shelf on both sides of the crevice.
    rock(0, -64, [200, 215, 110], 0.05); rock(-56, 2, [104, LEDGE, 62], 0, 0.97); rock(54, 2, [104, LEDGE, 62], Math.PI, 1.02);
    // The steps in the crevice: four short flights.
    for (let i = 0; i < 4; i++) { const y = i * 15, z = 24.5 - i * 11.5; b.put('steps-carved', ROCK, -6.5, y, z, { size: [6, 15, 11.5], seen: 0, shade: GRAY * 1.12 }); if (i) b.put('terrace-rock', ROCK, -6.5, 0, z, { size: [6, y, 11.5], seen: 0, shade: GRAY * 0.9 }); }
    b.put('tank', ROCK, 1, 0, -8, { seen: 0, shade: GRAY }).put('tank-water', WATER, 1, 0.55, -8, { seen: 0, shade: 0.8 });
    hut(b.from(-2, 0, 41.5), 26, 17, 9.5);
    b.put('box', DARK, -5, 0, 32.7, { size: [5, 7, 0.5], seen: 2, shade: 0.5 }); // the steps start inside it
    hut(b.from(-34, LEDGE - 1, 12), 24, 16, 9);
    for (const [x, z, k] of [[-78, 66, 1], [-52, 88, 0.8], [66, 58, 1.2], [88, 86, 0.9], [38, 96, 0.7], [-104, 92, 1.1], [112, 60, 0.8]]) b.put('thornbush', THORN, x, 0, z, { size: [6 * k, 5 * k, 6 * k], turn: x }).put('mound', SOIL, x + 5, 0, z + 4, { size: [4, 1, 3], seen: 2 });
    for (const [x, z, s, t] of [[-88, 40, 1.4, 0.4], [96, 42, 1.8, 1.2], [-40, 64, 0.6, 2]]) b.put('boulder', ROCK, x, 0, z, { size: [12 * s, 6 * s, 9 * s], turn: t, seen: 0, shade: GRAY });
    for (const [x, z, t] of [[-60, 80, 0.3], [-52, 74, 2.1], [-66, 71, 4], [58, 76, 1], [66, 82, 2.8], [30, 82, 5.2], [-20, 92, 0.8], [-71, 84, 3.1]]) b.put('goat', LINEN, x, 0, z, { turn: t, seen: 2, shade: 1 });
    for (const [x, z] of [[16, 56.5], [18.6, 55.4]]) b.put('jar', POT, x, 0, z, { shade: 1.15 });
  },
};
