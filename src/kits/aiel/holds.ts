// Cold Rocks Hold: the clan chief's roof on the highest level, and a slice of the canyon wall below it.
import type { Building, Raise } from '../format';
import { SAYS, entry, face, gap, garden, onTop, shell } from './build';
import { jars } from './houses';
import { AT, WORKS } from './own/work';
import { BLUE, BRONZE, BROWN, CLAY, DUST, LINEN, ROCK, SCARLET, WOOD, tone } from './mats';

const GRAY = tone(ROCK), TSR49 = [{ book: 'TSR', ch: 49 }], TSR50 = [{ book: 'TSR', ch: 50 }];
/** Cliffs w wide and h high, their face about at z, in bays. */
export function cliffs(b: Raise, w: number, h: number, y: number, z: number, x = 0) {
  const n = Math.max(1, Math.round(w / 62)), m = Math.max(1, Math.round(h / 90));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) b.put('terrace-cliff', ROCK, x + ((i + 0.5) / n - 0.5) * w, y + (j * h) / m, z - 8, { size: [w / n, h / m, 14], seen: 0, shade: GRAY * 1.02 });
  b.put('terrace-rock', ROCK, x, y, z - 11, { size: [w, h, 8], seen: 0, shade: GRAY });
}

export const lian: Building = {
  id: 'lians-roof', name: 'Lian’s roof', place: 'cold-rocks-hold', ground: [110, 96], sign: null,
  says: [
    { what: 'The house is a modest rectangle of large yellow clay bricks, big enough for two rooms at most, on the highest level of the west side.', basis: 'book', src: TSR49 },
    { what: 'Plain white curtains hang in narrow windows without glass.', basis: 'book', src: TSR49 },
    { what: 'Vegetables grow on the flat roof, and more on a small terrace across a narrow path of flat gray stones.', basis: 'book', src: TSR49 },
    { what: 'A square bronze gong hangs beside the door. Little else sets a clan chief’s house apart.', basis: 'book', src: TSR49 },
    { what: 'The canyon wall goes up a good hundred paces behind it, and most of the rooms are cut into the rock.', basis: 'book', src: TSR49 },
    { what: 'A blue-striped carpet hangs on a line to be beaten, with more in a heap.', basis: 'book', src: TSR50 },
    SAYS.cells, { what: 'What is planted where, the steps down, and the jars.', basis: 'guess', why: 'Some of the steeper paths are said to be carved in steps. The rest fits the other roofs.' },
  ],
  build(b) {
    const up = b.from(0, 13, 0), box = { w: 40, deep: 22, h: 11.5 }, house = up.from(-6, 0, -18);
    b.put('terrace', ROCK, 0, 0, -11, { size: [108, 13, 70], seen: 0, shade: GRAY });
    for (const [x, w] of [[-31, 46], [26, 56]]) b.from(x, 0, 24).bays('rubblework', ROCK, w, 0, { size: [undefined, 13], shade: GRAY * 1.1 });
    b.put('steps-carved', ROCK, -5, 0, 30.5, { seen: 0, shade: GRAY * 1.1 });
    cliffs(up, 108, 300, 0, -29);
    const s = shell(house, box, { body: CLAY, hidden: true });
    entry(s.front, 3, CLAY, 7.4);
    for (const x of [-14.5, -6.5, 13.5]) gap(s.front, x, 2.8, CLAY);
    gap(s.left, 2, 2.8, CLAY); gap(s.right, 2, 2.8, CLAY);
    s.front.put('gong', BRONZE, 8.2, 3.4, 0.2, { size: [3.2, 4.4, undefined], seen: 2, shade: 0.62 });
    up.from(-3, 0, -2.6).bays('flags', ROCK, 88, 0, { shade: GRAY * 1.25 });
    garden(up, 44, 18, 0, 24, 12); garden(up, 34, 18, 0, -31, 12);
    for (const [x, w] of [[24, 46], [-31, 36]]) up.from(x, 0, 22.2).bays('rim', CLAY, w, 0, { shade: 0.95 });
    const line = up.from(35, 0, -15, -0.25);
    line.put('carpet-line', WOOD, 0, 0, 0).put('carpet', LINEN, -3.2, 0, 0, { shade: 0.95 }).put('carpet-stripes', BLUE, -3.2, 0, 0, { shade: 1.25 }).put('carpet', SCARLET, 3.6, 0, 0, { size: [5, undefined, undefined] });
    for (const [i, m] of ([SCARLET, BROWN, BLUE] as const).entries()) line.put('box', m, 11 + 0.3 * i, 0.7 * i, 3, { size: [5.5 - i * 0.5, 0.7, 3.6], turn: 0.2 * i, seen: 2, shade: 1.05 });
    jars(b, s.front, 16.5, 2);
  },
};

/** How much higher each level is, and how far back. A roof comes out just below the next level's floor. */
const RISE = 13.5, STEP = 29, LEVELS = 5;
export const LEVEL = { rise: RISE, depth: STEP };
export interface Slope { width: number; levels: number; /** Feet of cliff over the highest level. */ above: number; /** How far the ledges reach back into the rock behind the last one. */ rear: number }
/** Roofs up a canyon wall. The foot of it all is at z = 0, and it goes up towards -z. */
export function slope(b: Raise, { width, levels, above, rear }: Slope) {
  const W = width, floor = (k: number) => -20 - k * STEP; // the front edge of level k
  b.put('strip', DUST, 0, 0.05, -10, { size: [W, 0.1, 34], seen: 0, shade: 0.95 });
  const path = [34, 22, 36, 24, 37], end = floor(levels) - rear;
  for (let k = 0; k < levels; k++) {
    const up = b.from(0, k * RISE, 0), z = floor(k), next = z - STEP;
    if (k) b.put('terrace', ROCK, 0, 0, (z + end) / 2, { size: [W, k * RISE, z - end], seen: 0, shade: GRAY * (k % 2 ? 1 : 0.94) });
    const x = path[k % path.length] * (k % 10 < 5 ? 1 : -1);
    if (k < levels - 1) up.put('steps-carved', ROCK, x, 0, next + 6.6, { size: [6, RISE, 13.2], seen: 0, shade: GRAY * 1.15 });
    up.from(x, 0, z - 8).put('flags', ROCK, 0, 0, 0, { shade: GRAY * 1.25 });
    // Houses on both sides of the path, now and then an open bed.
    for (const [from, to] of [[-W / 2 + 2, x - 7], [x + 7, W / 2 - 2]]) for (let at = from; to - at > 24;) {
      const left = to - at, w = left < 50 ? left : b.between(35, 46), mid = at + w / 2, deep = STEP - 6; at += w + 1.5;
      if (k > 0 && b.rng() < 0.08) { AT[b.pick(WORKS)](up.from(mid, 0, z - 12)); continue; }
      if (k > 0 && b.rng() < 0.13) { garden(up, w - 3, deep - 6, 0, mid, z - 13); up.from(mid, 0, z - 1).bays('rim', CLAY, w - 2, 0, { shade: 0.95 }); continue; }
      const body = b.rng() < 0.58 ? CLAY : ROCK, box = { w, deep, h: b.between(10.4, 11.6) }, house = up.from(mid, 0, z - 5 - deep / 2), s = shell(house, box, { body, hidden: true, tight: true }), door = face(house, s, box, body, { side: false });
      if (b.rng() < 0.12) onTop(house.from(0, box.h, 0), box, body, b.pick([-1, 1]));
      if (b.rng() < 0.4) jars(b, s.front, door + 5, 1 + Math.floor(b.rng() * 2));
    }
    for (const [x0, x1] of [[-W / 2, x - 3], [x + 3, W / 2]]) if (k < levels - 1) up.from((x0 + x1) / 2, 0, next).bays('rubblework', ROCK, x1 - x0, 0, { size: [undefined, RISE], shade: GRAY * 1.1 });
  }
  if (above) cliffs(b.from(0, (levels - 1) * RISE, 0), W, above, 0, floor(levels) + 1);
}
export const climb: Building = {
  id: 'cold-rocks-climb', name: 'Roofs up the canyon wall', place: 'cold-rocks-hold', ground: [176, 212], sign: null,
  says: [
    { what: 'What look like narrow green terraces, halfway up both canyon walls, are in good part houses stacked nearly on top of one another, in clusters with paths winding between.', basis: 'book', src: TSR49 },
    SAYS.walls, SAYS.roof, SAYS.strange, SAYS.windows, { what: 'The paths are narrow and paved with small stones, and some of the steeper are carved in steps.', basis: 'book', src: TSR50 },
    SAYS.ledges, SAYS.cells, { what: 'A stretch of five levels, with this many houses in these places.', basis: 'guess', why: 'It shows how a hold is put together. No stretch of it is described house by house, and the real climb has more levels.' },
  ],
  build(b) { slope(b.from(0, 0, 88), { width: 160, levels: LEVELS, above: 130, rear: 3 }); b.put('boulder', ROCK, -58, 0, 86, { size: [18, 6, 13], turn: 0.3, seen: 0, shade: GRAY * 1.1 }); },
};
