// The Royal Palace of Fal Moran, on the top of the city's hill. No book describes it. All they tell is that it is there and that
// it has women's quarters (NS 22). The rest follows the keep of Fal Dara and the country: a fortress first, and grander only in
// its heights. Its great keep steps back storey over storey, as the keeps of castle towns did from Himeji to the Vistula.
import { GROUND, PAVING, WATER } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { lamp, stones, streetLamp } from '../borderland/build';
import { curtain, flag, gateway, hawkBanner, IRON, parapet, roundTower, STEEL, steps } from './forts';
import { garden, hall, SHINGLE, VAST } from './halls';

/** Its sides, the thickness of its wall and the walk on it. */
const W = 660, D = 560, THICK = 16, WALK = 46;
const all = ['front', 'back', 'left', 'right'] as const;

export const palace: Building = {
  id: 'royal-palace-fal-moran', name: 'The Royal Palace of Shienar', place: 'fal-moran', ground: [720, 620], sign: null,
  says: [
    { what: 'King Easar’s palace stands in Fal Moran, and its women have quarters of their own.', basis: 'book', src: [{ book: 'NS', ch: 22 }, { book: 'TGH', ch: 9 }] },
    { what: 'It is built for war, like every great house in Shienar: a towered wall, slits for windows, and iron on the gates.', basis: 'inferred', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 5 }], why: 'The keep of Fal Dara is like that down to its gardens, and the Blight is no further from the King’s mind than from Lord Agelmar’s.' },
    { what: 'A great keep that narrows with each storey, under steep skirts of shingle.', basis: 'guess', why: 'Nobody describes the palace. Lords of castle towns from Poland to Japan raised the seat of their power over the roofs around it, so that the whole country could see it.' },
    { what: 'A tower with a mirror and a cup for a beacon fire, which passes on warnings from the north.', basis: 'guess', why: 'The towers on the Border send such signals (EotW 48). Somebody has to read them in the capital.' },
    { what: 'The plan, all sizes, the audience hall on the west side and the stables on the east.', basis: 'guess', why: 'The books give none of it.' },
  ],
  build(b) {
    const wall = b.walls(W, D), top = WALK, IN = D / 2 - THICK;
    b.put('strip', GROUND, 0, 0, 0, { size: [716, 0.15, 616], seen: 0, shade: 0.8 }).put('strip', PAVING, 0, 0.2, 0, { size: [W - 20, 0.1, D - 20], seen: 0, shade: 0.95 });
    for (const k of all) {
      if (k === 'front') for (const s of [-1, 1]) curtain(wall.front, s * (W / 2 + 13.75) / 2, W / 2 - 13.75, top, { thick: THICK, face: VAST });
      else curtain(wall[k], 0, k === 'back' ? W : D - THICK * 2, top, { thick: THICK, face: VAST });
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { roundTower(b, x * (W / 2 - 6), z * (D / 2 - 6), 48, top + 26, { slits: 2, face: Math.atan2(x, z) }); b.put('spire', SHINGLE, x * (W / 2 - 6), top + 33, z * (D / 2 - 6), { size: [50, 48, 50], seen: 0, shade: 1.1 }); }
    for (const [k, at] of [['left', [0]], ['right', [0]], ['back', [-110, 110]], ['front', [-170, 170]]] as const) for (const x of at) roundTower(wall[k].from(x, 0, 0), 0, -2, 32, top + 14, { slits: 1 });
    const g = gateway(wall.front, 0, 36, 60); parapet(wall.front, g.w, 60);
    for (const s of [-1, 1]) { roundTower(wall.front, s * 35, -4, 48, 80, { slits: 2 }); wall.front.from(s * 35, 0, 0).put('block', 'stone', 0, 0, -22, { size: [30, 60, 30], seen: 0 }); hawkBanner(wall.front, s * 35, 28, 18.4, 1.2); lamp(wall.front, s * 10.5, 9, 0.4); flag(wall.front, s * 35, 80, -4, { tall: 30 }); }
    for (const s of [-1, 1]) steps(wall.front.from(0, 0, -THICK, Math.PI), s > 0 ? 54 : -54 - WALK * 1.2, 0, WALK);

    // ---------- The great keep ----------
    const keep = b.from(0, 0, -36), tiers = [[170, 120, 0, 52], [128, 90, 52, 42], [88, 64, 94, 36]] as const;
    keep.put('terrace', 'stone', 0, 0, 0, { size: [206, 14, 156], seen: 0 }); const foot = keep.walls(206, 156);
    for (const k of all) parapet(foot[k], k === 'front' || k === 'back' ? 206 : 151, 14);
    for (let i = 0; i < 10; i++) foot.front.put('box', 'stone', 0, 0, 1 + (9 - i) * 1.1, { size: [30, 1.4 * (i + 1), 2], shade: 1.02 - 0.03 * (i % 2), seen: 4 });
    for (const [n, [w, d, y, h]] of tiers.entries()) {
      const t = keep.from(0, 14 + y, 0), s = t.walls(w, d);
      t.put('block', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0 });
      for (const k of all) {
        const wide = k === 'front' || k === 'back' ? w : d; stones(s[k], 'stone', wide, h - 2, 0, wide > 80 ? VAST : undefined);
        for (let i = 0, m = Math.max(1, Math.round(wide / 52)); i < m; i++) s[k].put('arrowslit-row', 'stone', ((i + 0.5) / m - 0.5) * wide, h * 0.42, 0.2, { size: [wide / m, undefined, undefined], seen: 8 });
        s[k].bays('skirt', SHINGLE, wide + 8, h - 9, { size: [undefined, 11, 13], shade: 1.1 }); // each storey under a skirt of shingles
      }
      if (n === 1) for (const x of [-32, 32]) hawkBanner(s.front, x, 8, 0.5, 1.3);
    }
    const crown = keep.from(0, 14 + 130, 0); crown.roof('shingles-great', SHINGLE, { w: 92, deep: 66, rise: 50, up: 0, shade: 1.15 }).gables('stone', { w: 88, deep: 64, rise: 50, up: 0 }); flag(crown, 0, 46, 0, { tall: 34 });
    for (const x of [-58, 58]) keep.put('chimney-cornerwise', 'stone', x, 66, -36, { size: [7, 32, 7], seen: 6 });
    const door = foot.front.from(0, 14, -18); door.put('archway', 'stone', 0, 0, -1, { size: [18, 23, undefined] }).put('box', 'stone', 0, 0, -0.9, { size: [13, 18, 0.6], shade: 0.35 }); for (const s of [-1, 1]) { door.put('gate-leaf', IRON, s * 2.7, 0, 0.1, { size: [5.3, 13.5, 0.75], shade: 1.25 }); lamp(door, s * 11, 9, 0.2); }

    // ---------- West of it: the audience hall, and the women's quarters round a garden ----------
    const audience = hall(b.from(-222, 0, 130, Math.PI / 2), 170, 74, 44, { rise: 54, every: 1.1, sides: ['front', 'back', 'left', 'right'] });
    for (const x of [-52, 0, 52]) audience.back.put('chimney-cornerwise', 'stone', x, 62, -16, { size: [6, 30, 6], seen: 6 });
    audience.back.put('door-wagon', 'wood', 0, 0, 0.4, { size: [12, 13, undefined] }); hawkBanner(audience.back, 30, 18, 0.5, 0.9); hawkBanner(audience.back, -30, 18, 0.5, 0.9);
    const women = hall(b.from(-262, 0, -116, Math.PI / 2), 180, 50, 40, { rise: 40, every: 1.35, sides: ['back'] }); women.back.put('door-strapped', 'wood', 0, 0.2, 0.3);
    for (let i = -5.5; i < 6; i++) women.back.put('hoarding', 'wood', i * 14, 15, 0, { size: [14, undefined, undefined], seen: 8 }); women.back.bays('skirt', SHINGLE, 168, 26.3, { size: [undefined, 5, 7.6], shade: 1.1 });
    hall(b.from(-176, 0, -218), 100, 46, 36, { rise: 38, every: 1.2, sides: ['front'] });
    garden(b.from(-176, 0, -116), 100, 130); b.from(-176, 0, -116).put('fountain', 'stone', 0, 0, 0).put('box', WATER, 0, 1.4, 0, { size: [13, 0.5, 13], turn: 0.4, seen: 6, shade: 1.15 });

    // ---------- East: stables along the wall, smithies, the soldiers' hall and the tower that reads the signals ----------
    const stable = b.from(IN + 32, 0, -50, -Math.PI / 2), st = stable.walls(210, 40); stable.put('block', 'stone', 0, 0, 0, { size: [210, 28, 40], seen: 0 }).roof('shingles-great', SHINGLE, { w: 212, deep: 40, rise: 34, up: 28, shade: 1.15 }).gables('stone', { w: 210, deep: 40, rise: 34, up: 28 });
    stones(st.front, 'stone', 210, 28, 0, VAST); for (let i = 0; i < 4; i++) { const x = -78 + i * 52; st.front.put('door-wagon', 'wood', x, 0, 0.4, { size: [11, 11.5, undefined], shade: 1.15 }).put('window-shuttered', 'wood', x + 26, 4, 0.4, { size: [7.4, 5.9, 0.9] }).put('window-shuttered', 'wood', x, 17, 0.4, { size: [7.4, 5.9, 0.9] }); lamp(st.front, x + 8, 9, 0.4); }
    const men = hall(b.from(196, 0, 176), 170, 60, 38, { rise: 46, every: 1.1, sides: ['front', 'back'] }); for (const x of [-40, 40]) men.back.put('door-strapped', 'wood', x, 0.2, 0.3, { size: [5.6, 9, undefined] }); for (const x of [-56, 0, 56]) men.back.put('forge', 'stone', x * 0.9, 0, 0.2).put('little-roof', SHINGLE, x * 0.9, 11.5, 6, { size: [15, 9, 13], shade: 1.1 });
    const watch = b.from(176, 0, -214); roundTower(watch, 0, 0, 52, 128, { slits: 3 });
    watch.from(0, 128, 0, 0.35).put('mirror-frame', IRON, 0, 0, 0, { seen: 7, shade: 1.2 }).put('mirror', STEEL, 0, 2.6, -2.2, { seen: 7, shade: 1.3 }).put('brazier', IRON, 12, 0, 6, { size: [3.4, 4.4, 3.4] }).put('lamplight', 'glow', 12, 4.2, 6, { size: [0.63, 1.2, 0.63] });
    for (const x of [90, 130]) b.put('hitchrail', 'wood', x, 0, 60); b.put('trough', 'stone', 110, 0, 66).put('well', 'stone', 110, 0, -120);
    for (const x of [-60, 60]) for (const z of [110, 190]) streetLamp(b, x, z);
  },
};
