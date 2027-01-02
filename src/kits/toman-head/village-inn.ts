// The inn of a hill village inland, and the paved square it stands on, as they were before the Seanchan came.
import type { Building, Plot } from '../format';
import { SAYS, WALL, entry, hang, lamp, lid, pane, paved, spread } from './build';
import { village } from './houses';
import { BLUE, CLAY, CUT, DRIFT, GOLD, INK, PALE, ROSE, SKIN, STONE, WOOD } from './mats';

export const villageInn: Building = {
  id: 'toman-head-empty-village-inn', name: 'The inn of the empty village', place: 'star-juggler-village', ground: [196, 176],
  sign: { what: 'A woman juggles stars. The sign bears no name.', basis: 'book', src: [{ book: 'TGH', ch: 41 }] },
  says: [
    { what: 'The village covers a hill, and at the top of it is a paved square round a circle of stone walls. The inn is there.', basis: 'book', src: [{ book: 'TGH', ch: 41 }] },
    { what: 'Three larger buildings stood along one side of the square. When Rand comes they are heaps of black rubble.', basis: 'book', src: [{ book: 'TGH', ch: 41 }] },
    SAYS.flat,
    { what: 'The common room has a tiled floor and a big fireplace at each end, and the bedrooms are above.', basis: 'book', src: [{ book: 'TGH', ch: 41 }] },
    { what: 'So it has two storeys and a great chimney at either end.', basis: 'inferred', src: [{ book: 'TGH', ch: 41 }], why: 'Rand climbs the stairs to bed, and rain drums on the roof over him.' },
    { what: 'The circle is a fold, chest high, with a way in, where beasts are kept on market days.', basis: 'guess', why: 'The book does not say what the walls are for.' },
    SAYS.same, SAYS.clay, SAYS.small,
  ],
  build(b) {
    const w = 74, deep = 34, h = 21, floor = 10.5, at = b.from(0, 0, -62), s = at.walls(w, deep), wood = BLUE;
    at.put('block', STONE, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: WALL }); lid(at, { w, deep, h });
    for (const [k, wide] of [['front', w], ['back', w], ['left', deep], ['right', deep]] as const) for (let i = 0; i < 2; i++) s[k].bays('rubblework', STONE, wide, i * floor, { size: [undefined, floor], shade: WALL * 1.1 });
    const xs = spread(7, w * 0.94);
    xs.forEach((x, i) => { if (i !== 3) pane(s.front, x, 2.9, 9, wood); pane(s.front, x, floor + 3, 7, wood, { high: 0.8 }); if (i !== 4) pane(s.back, x, 2.9, 9, wood, { stone: false }); if (i % 2) pane(s.back, x, floor + 3, 7, wood, { high: 0.8 }); });
    for (const k of ['left', 'right'] as const) for (const x of [-10.5, 10.5]) { pane(s[k], x, 2.9, 7, wood); pane(s[k], x, floor + 3, 7, wood, { high: 0.8 }); }
    // The breast of each hearth stands out from the wall, and its stack goes on above the roof.
    for (const k of ['left', 'right'] as const) { s[k].put('block', STONE, 0, 0, 0.9, { size: [9, h + 2, 2.4], seen: 0, shade: WALL * 1.1 }); s[k].put('chimney', PALE, 0, h + 1, -0.1, { size: [7.2, 10, 4.2], seen: 0, shade: CUT }); }
    entry(s.front, 0, wood, { foot: 0.7, high: 7.6, wide: 5.6 }); entry(s.back, xs[4], WOOD, { foot: 0.5, high: 7, wide: 4.6 });
    lamp(s.front, -5.4, 6); hang(s.front, 5.3, 11.4, [['juggler-gown', ROSE, 1.1], ['juggler-hands', SKIN, 1.15], ['juggler-hair', INK, 0.8], ['juggler-stars', GOLD, 1.3]], BLUE);
    for (const x of [-26, 26]) s.back.put('spout', CLAY, x, h - 0.7, 0.2); at.put('roller', PALE, 12, h + 0.2, 4, { turn: 0.3, shade: CUT * 1.1 });
    for (const x of [-16, 16]) s.front.put('bench', DRIFT, x, 0, 1.6); s.front.put('barrel', WOOD, 33, 0, 2); s.back.put('firewood', WOOD, -22, 0, 0.6, { size: [10, 5.5, undefined] });

    paved(b, 132, 122, 24, 18);
    const R = 17, n = 14, one = (2 * Math.PI * R) / n, ring = b.from(24, 0.1, 16);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * Math.PI; if (i !== 3) ring.put('stone-wall', STONE, R * Math.cos(a), 0, R * Math.sin(a), { size: [one * 1.04, 4.6, undefined], turn: a + Math.PI / 2, seen: 0, shade: WALL * 1.2 }); }
    ring.put('trough', PALE, 0, 0, -4, { shade: CUT });
    // Three larger houses along the west side.
    [-22, 19, 60].forEach((z, i) => {
      const plot: Plot = { w: [36, 38, 34][i], deep: 30, h: [20, 21, 19.5][i], rise: 0, storeys: 2, place: 'alone', body: STONE, roof: CLAY };
      const from = b.parts.length, at = b.from(-60, 0, z, -Math.PI / 2);
      village(at, plot, { plot: false, sound: i === 1 });
      const whole = b.parts.slice(from);
      for (const p of whole) p.when = 'star-juggler-village';
      for (let k = 0; k < 9; k++) at.put('rubble', STONE, ((k % 3) - 1) * plot.w * 0.32, -0.3, (Math.floor(k / 3) - 1) * 9, { size: [15, 2.6 + 2 * b.rng(), 12], turn: k * 1.7 + i, seen: 0, shade: 0.34 });
      for (const p of b.parts.slice(from + whole.length)) p.when = '!star-juggler-village';
    });
  },
};
