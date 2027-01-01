// A bell tower on a small square of Shol Arbela, the City of Ten Thousand Bells. The book gives the name and nothing else.
import type { Building } from '../format';
import { streetLamp } from '../borderland/build';
import { bed, book, BRICKS, broadly, bush, chimes, lamps, roseBanner, SIDES, spot, strongDoor, type Side } from './build';
import { BLUE, FIELD, PAVING, ROOF, ROSE, SILVER, SLATE, STONE, WHITE, YELLOW } from './stuffs';

export const bellTower: Building = {
  id: 'shol-arbela-bell-tower', name: 'A bell tower in Shol Arbela', place: 'shol-arbela', ground: [104, 104], sign: null,
  says: [
    { what: 'Shol Arbela, the capital of Arafel, is called the City of Ten Thousand Bells.', basis: 'book', src: book('KoD', 9) },
    { what: 'No book goes there or describes a street of it. This tower stands for the many that the name makes one think of.', basis: 'guess', why: 'So many bells need towers. We built one of them, and say so plainly.' },
    { what: 'Men built the city, and not Ogier.', basis: 'book', src: book('LoC', 20) }, BRICKS,
    { what: 'Three open floors of bells, large ones below and small ones above, twenty-two in all.', basis: 'guess', why: 'A tower that plays tunes has its bells so, as the great bells weigh most.' },
    { what: 'Roses red and white round its foot, and the same flowers on the banner.', basis: 'inferred', src: book('Companion', 'Arafel'), why: 'They are the sign of the country. That they grow on this square is ours.' },
    { what: 'It is 178 feet high to the tip of its roof.', basis: 'guess', why: 'High enough to be heard over the roofs.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [102, 0.12, 102], seen: 0, shade: 0.95 });
    for (let i = 0; i < 3; i++) b.put('block', STONE, 0, 0, 0, { size: [44 - i * 3.6, 0.9 + i * 0.9, 44 - i * 3.6], seen: 0, shade: FIELD * (1 + 0.05 * i) });
    // The shaft: gray stone, then yellow brick with stone at its corners.
    const W = 28, LOW = 30, TOP = 84, s = b.from(0, 2.7, 0), lower = s.walls(W + 2, W + 2), w = s.walls(W, W);
    s.put('block', STONE, 0, 0, 0, { size: [W + 2, LOW, W + 2], seen: 0, shade: FIELD }).put('block', YELLOW, 0, LOW, 0, { size: [W, TOP - LOW, W], seen: 0, shade: 0.92 });
    for (const k of SIDES) {
      broadly(lower[k], W + 2, LOW); for (let r = 0; r < 3; r++) w[k].bays('brick-high', YELLOW, W, LOW + r * 18, { size: [undefined, 18], seen: 0, shade: 0.92 }); for (const e of [-1, 1]) for (let r = 0; r < 4; r++) w[k].put('quoins', STONE, e * (W / 2 - 1.2), LOW + r * 13.5, 0.03, { size: [undefined, 13.5, undefined], seen: 3, shade: FIELD * 1.15 });
      w[k].bays('cornice', STONE, W + 2.4, LOW - 1, { z: 0.6, shade: FIELD * 1.15 }); w[k].bays('cornice', STONE, W + 1, TOP - 2.4, { shade: FIELD * 1.15 });
      for (const [y, h] of [[LOW + 8, 8.2], [LOW + 27, 8.2]]) w[k].put('surround', STONE, 0, y, 0.15, { size: [5.2, h, undefined], shade: FIELD * 1.15 }).put('casement', 'wood', 0, y + 0.66, 0.22);
      if (k !== 'front') lower[k].put('arrowslit', STONE, 0, 12, 0.3, { shade: FIELD * 1.15 }); chimes(w[k], 0, TOP - 2.6, 1, 11);
    }
    strongDoor(lower.front, 0, { wide: 6.4, high: 10, stone: STONE, bright: FIELD * 1.2 }); lamps(lower.front, [-6, 6], 8); roseBanner(lower.front, 0, 14, 0.5, 0.9);
    // Three open floors, each a little narrower, and the spire.
    let y = TOP; const floors = [[29, 22], [25.6, 19.6], [22.4, 17.4]] as const;
    for (const [i, [wide, high]] of floors.entries()) {
      s.put('belfry', i % 2 ? STONE : YELLOW, 0, y, 0, { size: [wide, high, wide], seen: 0, shade: i % 2 ? FIELD * 1.05 : 0.95 });
      const top = y + high * 0.93;
      if (!i) { s.put('bell', SILVER, 0, top - 13, 0, { size: [11.4, 13, 11.4], seen: 3, shade: 0.9 }); } else { const n = i === 1 ? 3 : 4, big = i === 1 ? 4.2 : 2.5, gap = i === 1 ? 5.2 : 3.6; for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) if (i === 1 || u % 3 === 0 || v % 3 === 0) s.put('hung-bell', SILVER, (u - (n - 1) / 2) * gap, top - big * 1.2, (v - (n - 1) / 2) * gap, { size: [big, big * 1.2, big], seen: 2, shade: 1 + 0.05 * ((u + v) % 2) }); }
      y += high;
    }
    s.put('spire', SLATE, 0, y - 0.1, 0, { size: [25, 32, 25], seen: 0, shade: ROOF }); s.put('pole', SILVER, 0, y + 30, 0, { size: [0.7, 14, 0.7], seen: 3 }); for (const k of SIDES as readonly Side[]) s.walls(22.4, 22.4)[k].put('chime', SILVER, 0, y - 2.6, 1.1, { size: [11, undefined, undefined], seen: 1.5, shade: 1.1 });
    // The square.
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const g = b.from(x * 37, 0, z * 37); g.put('box', 'leaf', 0, 0, 0, { size: [20, 0.5, 20], seen: 0, shade: 0.9 }); for (const [k, turn] of [['a', 0], ['b', Math.PI / 2]] as const) for (const e of [-1, 1]) g.from(0, 0, 0, turn).put('box', STONE, 0, 0, e * 10.2, { size: [20.8, 1.2, 0.8], seen: 3, shade: FIELD * (k === 'a' ? 1.1 : 1.08) }); bed(g, 0, -6, 15, 4, [BLUE, WHITE]); bed(g, 0, 6, 15, 4, [YELLOW, WHITE]); for (const e of [-1, 1]) bush(g, e * 5, 0, e * x * z > 0 ? ROSE : WHITE, 1); streetLamp(b, x * 24, z * 24); }
    for (const t of [0, 1, 2, 3]) { const a = b.from(0, 0, 0, (t * Math.PI) / 2); for (const e of [-1, 1]) a.from(e * spot(40, 2, 1), 0, 31, 0).put('bench', 'wood', 0, 0, 0); }
  },
};
