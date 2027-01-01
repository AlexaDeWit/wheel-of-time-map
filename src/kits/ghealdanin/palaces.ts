// Two palaces of Ghealdan: the royal one in Jehannah, and Lord Telabin's in Bethal, where the queen lies hidden in plain
// sight. The books name both and show little of either, so most of this is Ghealdan's own way of building, writ large.
import { Biome } from '../../contracts';
import { GRASS, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { gateway, parapet, roundTower } from '../shienar/forts';
import { barn, chimneys, entry, hall, lamp, LANE, longer, PAVING, rows, SAYS, scrolled, SLATE, TILE, YARD, type Hall, type Light, type Side, type Walls } from './build';

const STAR: Mat = `sail|${Biome.Ice}`, SCARLET: Mat = `sail|${Biome.Rock}`, SOIL: Mat = `wood|${Biome.Rock}`, FLAG = { what: 'The flag of Ghealdan: three silver stars of six points on a field of red.', basis: 'book', src: [{ book: 'KoD', ch: 4 }, { book: 'CoT', ch: 25 }] } satisfies Say;
const STYLE = (roof: string, why: string) => ({ what: `Gray stone under steep ${roof}, with scrollwork on the eaves and gables and wide windows.`, basis: 'inferred', why }) satisfies Say;
/** The realm's flag on a mast. */
function flag(b: Raise, x: number, y: number, z: number, tall: number, long: number) {
  const k = long / 14, w = 0.8 * Math.max(1, tall / 30), at = b.from(x, y + tall - 7.4 * k, z, 0.5); b.put('mast', 'wood', x, y, z, { size: [w, tall, w], seen: 0 });
  for (const [part, mat, shade] of [['flag-field', SCARLET, 1.25], ['flag-stars', STAR, 1.15]] as const) at.put(part, mat, long / 2, 0, 0, { size: [long, 7 * k, undefined], seen: 0, shade });
}
/** The same hung down a wall, its foot at y. */
const cloth = (wall: Raise, x: number, y: number, tall: number, z = 0.6) => { wall.put('hanging', SCARLET, x, y, z, { size: [tall * 0.42, tall, undefined], seen: 4, shade: 1.25 }).put('three-stars', STAR, x, y + tall * 0.2, z + 0.5, { size: [tall * 0.25, tall * 0.62, undefined], seen: 3, shade: 1.15 }); };
/** A high plain wall from a to b, +z of it outside. */
function park(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 15) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)); at.put('block', 'stone', 0, 0, 0, { size: [long, high, 2], seen: 0 }).put('block', 'stone', 0, high, 0, { size: [long, 0.9, 3.2], seen: 0, shade: 1.06 });
  const n = Math.ceil(long / 38); if (long > 16) for (const turn of [0, Math.PI]) for (let i = 0; i < n; i++) at.from(0, 0, 0, turn).put('ashlar-broad', 'stone', ((i + 0.5) / n - 0.5) * long, 0, 1, { size: [long / n, high, undefined], seen: 0 });
}
/** A square tower in squared stone, `floors` of windows high, under battlements or a slate spire. */
function tower(b: Raise, x: number, z: number, w: number, high: number, { roof = 0, cover = SLATE, lights = ['front', 'back', 'left', 'right'] as readonly Side[], from = 0, step = 13 } = {}) {
  const t = b.from(x, 0, z), s = t.walls(w, w); t.put('block', 'stone', 0, 0, 0, { size: [w, high, w], seen: 0 });
  const n = Math.max(1, Math.round(high / 36)); for (const k of ['front', 'back', 'left', 'right'] as const) {
    for (let i = 0; i < n; i++) s[k].put('ashlar-great', 'stone', 0, (i * high) / n, 0, { size: [w, high / n, undefined], seen: 0 });
    longer(s[k], 'corbels', w, high - 5, { seen: 0 }, 1.5); if (lights.includes(k)) for (let y = from + 4; y < high - 11; y += step) s[k].put('mullion', 'stone', 0, y, 0.3, { shade: 1.08 });
  }
  t.put('box', 'stone', 0, high, 0, { size: [w + 8.4, 1.2, w + 8.4], seen: 0 }); const o = t.walls(w + 8.4, w + 8.4); for (const k of ['front', 'back', 'left', 'right'] as const) parapet(o[k], k === 'front' || k === 'back' ? w + 8.4 : w + 4, high + 1.2);
  if (roof) { t.put('block', 'stone', 0, high + 1, 0, { size: [w - 2, 6, w - 2], seen: 0, shade: 0.95 }).put('spire', cover, 0, high + 7, 0, { size: [Math.max(18, w + 1), roof, Math.max(18, w + 1)], seen: 0, shade: cover === TILE ? 1.4 : 0.55 }); }
  return t;
}
const great = (f: number): Light => (f === 0 ? 'mullion' : 'mullion-great');
/** Dormers on the front slope. */
function dormers(b: Raise, o: Hall, xs: readonly number[]) { for (const x of xs) { const t = 0.2, z = (o.deep / 2) * (1 - t); b.put('dormer', 'stone', x, o.h + o.rise * t - 0.4, z - 3, { size: [6, 7, 10], seen: 4, shade: 1.05 }).put('dormer-roof', o.roof, x, o.h + o.rise * t + 5.2, z - 2.8, { size: [7.2, 2.8, 11], seen: 4, shade: o.roof === TILE ? 1.4 : 0.55 }); } }
/** The great door, with its porch and its steps. */
function grand(w: Walls, x = 0) { for (const e of [-1, 1]) { w.front.put('block', 'stone', x + e * 8.4, 0, 5, { size: [3, 17, 10], seen: 0, shade: 1.05 }); lamp(w.front, x + e * 5.3, 8.4, 0.4); } w.front.put('block', 'stone', x, 15.5, 5, { size: [20, 3.4, 10.6], seen: 0, shade: 1.05 }); w.front.from(x, 0, 10.3).bays('scroll-eaves', 'stone', 20, 15.8, { seen: 2.4, shade: 1.1 }); w.front.put('doorway', 'stone', x, 2, 0.3, { size: [9, 11.8, undefined], shade: 1.06, seen: 0 }).put('door-scrolled', 'wood', x, 2, 0.35, { size: [7.4, 10, undefined], seen: 0 }); for (let i = 0; i < 4; i++) w.front.put('box', 'stone', x, 0, 0.6 + (10 + (3 - i) * 1.5) / 2, { size: [13.6, 0.5 * (i + 1), 10 + (3 - i) * 1.5], seen: 2, shade: 1 + 0.04 * (i % 2) }); }

const royal: Building = {
  id: 'jehannah-palace', name: 'The Jheda Palace', place: 'jehannah', ground: [490, 540],
  sign: FLAG,
  says: [
    { what: 'The royal palace of Ghealdan, in Jehannah. Its rulers sit on the Light Blessed Throne.', basis: 'book', src: [{ book: 'TFoH', ch: 39 }, { book: 'Companion' }] },
    { what: 'A rich merchant was hauled here from his bed for a wedding in the small hours, so that a queen could be rid of the one before her.', basis: 'book', src: [{ book: 'TFoH', ch: 39 }] },
    { ...STYLE('dark red tiles', 'One of Samara’s finest houses is built so, and a small palace in Boannda has a red roof too. No scene shows this one closely.'), src: [{ book: 'TFoH', ch: 39 }, { book: 'TFoH', ch: 49 }] },
    { what: 'A gate with round towers, and a wall that is more for show than for war.', basis: 'guess', why: 'Samara’s gates have squat towers beside them. Of this one nothing is told.' },
    { what: 'The plan: a court between two wings, a great hall across its end, six towers, a garden and stables behind.', basis: 'guess', why: 'The books give none of it.' },
    SAYS.sizes,
  ],
  build(b) {
    const at = b.from(0, 0, -62);
    // The hall across the end of the court, with a gabled front in its middle.
    const H: Hall = { w: 164, deep: 56, h: 52, storeys: 4, rise: 35, roof: TILE, broad: true, corners: [] }, w = hall(at, H); scrolled(w, H, ['front', 'back']);
    rows(w.front, H, H.w, 12, great, (_, i) => i > 3 && i < 8, 48); rows(w.back, H, H.w, 10, great, (f, i) => !f && i === 5, 48); entry(w.back, 8.2); chimneys(at, H, [-0.36, -0.2, 0.2, 0.36], 1.3); dormers(at, H, [-62, -46, 46, 62]);
    const G: Hall = { w: 62, deep: 47, h: 58, storeys: 4, rise: 29.5, roof: TILE, broad: true, corners: [] }, mid = at.from(0, 0, 14, Math.PI / 2), g = hall(mid, G); const face = g.right; scrolled(g, G, ['right', 'left']);
    const front = { ...g, front: face }; grand(front); for (let f = 1; f < 4; f++) for (const x of [-15, 0, 15]) face.put('mullion-great', 'stone', x, f * 14.5 + 3.2, 0.25, { size: [10.5, 8.4, undefined], shade: 1.08 }); for (const x of [-16.4, 16.4]) face.put('mullion', 'stone', x, 5, 0.25, { shade: 1.08 }); face.put('mullion-great', 'stone', 0, 62, 0.2, { shade: 1.08 }); for (const x of [-20.6, 20.6]) cloth(face, x + Math.sign(x) * 1.6, 30, 15);
    flag(at, 0, 86, 0, 40, 26);
    // The wings, and the towers at their ends.
    for (const e of [-1, 1]) {
      const W: Hall = { w: 128, deep: 46, h: 39, storeys: 3, rise: 29, roof: TILE, broad: true, corners: [] }, f = at.from(e * 105, 0, 46, e * Math.PI / 2), v = hall(f, W); scrolled(v, W, ['front', 'back']);
      rows(v.front, W, W.w, 8, great, (k, i) => !k && i === 4, 35.4); rows(v.back, W, W.w, 7, great, undefined, 35.4); entry(v.front, 8, { high: 1.1 }); chimneys(f, W, [-0.25, 0.25], 1.2);
      tower(at, e * 105, 122, 36, 62, { roof: 38, cover: TILE }); tower(at, e * 104, -34, 40, 84, { roof: 44, cover: TILE, from: 40, lights: ['front', 'back', e < 0 ? 'left' : 'right'] }); flag(at.from(e * 105, 0, 122), 0, 104, 0, 17, 12);
    }
    // The court.
    b.put('yard', PAVING, 0, 0.05, 20, { size: [164, 0.1, 150], seen: 0 }).put('strip', PAVING, 0, 0, 150, { size: [26, 0.12, 180], seen: 0 });
    for (const e of [-1, 1]) for (const z of [18, 62]) { b.put('strip', GRASS, e * 42, 0.1, z, { size: [46, 0.2, 32], seen: 0 }); longer(b.from(e * 42, 0, z + 17), 'hedge-long', 46, 0, { size: [undefined, 3.5, 2.7], seen: 0 }, 1.6, 'leaf'); longer(b.from(e * 42, 0, z - 17), 'hedge-long', 46, 0, { size: [undefined, 3.5, 2.7], seen: 0 }, 1.6, 'leaf'); }
    // The gate and the wall.
    const n = b.from(0, 0, 226), gate = gateway(n, 0, 24, 36, { k: 1.1 }); parapet(n, gate.w, 36); for (const e of [-1, 1]) { roundTower(n, e * (gate.w / 2 + 15), -11, 32, 44, { slits: 2 }); cloth(n.from(e * (gate.w / 2 + 15), 0, 4.8), 0, 17, 15, 0.5); lamp(n, e * (gate.clear + 2.4), 8, 0.2); }
    for (const e of [-1, 1]) { park(b, [e < 0 ? -226 : 42, 214], [e < 0 ? -42 : 226, 214], 16); park(b, [e * 226, e < 0 ? -236 : 214], [e * 226, e < 0 ? 214 : -236], 16); } park(b, [226, -236], [-226, -236], 16);
    b.put('yard', LANE, 0, 0, 176, { size: [330, 0.1, 60], seen: 0 });
    // Behind: a garden on one side, the stables on the other.
    barn(b.from(96, 0, -200), { w: 110, deep: 32, h: 13, rise: 20, roof: TILE, doors: [-0.33, 0, 0.33], loft: true, fine: true }); b.put('yard', YARD, 96, 0, -152, { size: [150, 0.1, 62], seen: 0 }).put('well', 'stone', 60, 0, -150);
    b.put('yard', GRASS, -110, 0, -172, { size: [200, 0.12, 110], seen: 0 }); for (const x of [-170, -110, -50]) for (const z of [-204, -142]) { b.put('bed', 'stone', x, 0.1, z, { size: [34, undefined, 8] }).put('soil', SOIL, x, 0.1, z, { size: [33, undefined, 7], shade: 0.9 }); } longer(b.from(-110, 0, -173), 'hedge-long', 150, 0, { seen: 0 }, 1.6, 'leaf'); for (const [x, z, t] of [[-204, -210, 30], [-204, -140, 26], [-20, -212, 28]]) b.put('trunk', 'trunk', x, 0, z, { size: [1.8, t * 0.5, 1.8], seen: 0 }).put('crown', 'leaf', x, t * 0.32, z, { size: [t * 0.7, t * 0.7, t * 0.7], seen: 0, shade: 0.95 });
  },
};

const telabin: Building = {
  id: 'telabins-palace', name: 'Lord Telabin’s palace', place: 'bethal', ground: [410, 470],
  sign: { what: 'The scarlet banner of Queen Alliandre on the tallest tower, the only flag in the town. We draw it as Ghealdan’s own, three silver stars on red.', basis: 'inferred', src: [{ book: 'TPoD', ch: 7 }, { book: 'KoD', ch: 4 }, { book: 'CoT', ch: 25 }], why: 'Scarlet and the tower are in the book. What is on it isn’t told there.' },
  says: [
    { what: 'The largest palace in Bethal, a walled town of slate roofs. It has more than one tower.', basis: 'book', src: [{ book: 'TPoD', ch: 7 }] },
    { what: 'Alliandre keeps few soldiers here, and those sit mostly in the kitchens.', basis: 'book', src: [{ book: 'TPoD', ch: 8 }] },
    { what: 'She walks alone in the gardens, morning and evening, and slips out by a gate that is hardly ever used.', basis: 'book', src: [{ book: 'TPoD', ch: 8 }, { book: 'TPoD', ch: 10 }] },
    { what: 'There are stables.', basis: 'book', src: [{ book: 'TPoD', ch: 8 }] },
    { ...STYLE('slate', 'All Bethal is roofed in slate. The scrollwork and the windows are those of one of the finest houses in Samara.'), src: [{ book: 'TPoD', ch: 7 }, { book: 'TFoH', ch: 39 }] },
    { what: 'The kitchens in a low wing with great chimneys, three lesser towers, and where the garden gate is.', basis: 'guess', why: 'Faile’s followers draw a map of the gardens and the stables (TPoD 8), and the book does not show it to us.' },
    SAYS.sizes,
  ],
  build(b) {
    const at = b.from(0, 0, 112), H: Hall = { w: 128, deep: 50, h: 41, storeys: 3, rise: 31, roof: SLATE, broad: true, corners: [] }, w = hall(at, H); scrolled(w, H, ['front', 'back']);
    rows(w.front, H, H.w, 9, great, (f, i) => !f && i === 4, 37); rows(w.back, H, H.w, 9, great, (f, i) => !f && i === 4, 37); grand(w); entry(w.back, 0, { high: 1.15 }); chimneys(at, H, [-0.3, 0.3], 1.3); dormers(at, H, [-42, -14, 14, 42]);
    // The tallest tower, with the banner, and the lesser ones.
    tower(at, 82, 4, 38, 104, { from: 0 }); flag(at.from(82, 0, 4), 0, 105, 0, 42, 24); tower(at, -79, 8, 32, 64, { roof: 32 });
    const V: Hall = { w: 104, deep: 42, h: 27, storeys: 2, rise: 26, roof: SLATE, broad: true, corners: [] }, f = b.from(-84, 0, 20, -Math.PI / 2), v = hall(f, V); scrolled(v, V, ['front', 'back']); rows(v.front, V, V.w, 7, great, (k, i) => !k && i === 3, 23.6); rows(v.back, V, V.w, 7, great, undefined, 23.6); entry(v.front, 0, { high: 1.1 }); chimneys(f, V, [-0.2, 0.25], 1.2);
    tower(b, -84, -46, 28, 50, { roof: 27, lights: ['back', 'left', 'right'] }); tower(b, 90, 46, 28, 46, { roof: 26, lights: ['front', 'right', 'left'] });
    // The kitchens: one floor, and hearths to feed a hundred.
    const K: Hall = { w: 84, deep: 34, h: 14, storeys: 1, rise: 22, roof: SLATE }, k = b.from(92, 0, -10, Math.PI / 2), q = hall(k, K); rows(q.front, K, K.w, 6, () => 'mullion', (_, i) => i === 2); rows(q.back, K, K.w, 6, () => 'mullion'); entry(q.front, -7, { high: 1.1 }); for (const x of [-26, 0, 26]) k.put('chimney-stack', 'stone', x, 30, 0, { size: [8, 20, undefined], turn: Math.PI / 2, seen: 0, shade: 0.9 });
    q.front.put('bench', 'wood', 12, 0, 1.8).put('bench', 'wood', 24, 0, 1.8).put('barrel', 'wood', -18, 0, 2).put('barrel', 'wood', -20.4, 0, 2.2).put('firewood', 'wood', -32, 0, 1.2, { size: [10, 6, undefined] });
    b.put('yard', PAVING, 2, 0.02, 32, { size: [132, 0.1, 100], seen: 0 }).put('well', 'stone', 26, 0, 24); b.put('strip', PAVING, 0, 0, 182, { size: [350, 0.12, 34], seen: 0 });
    barn(b.from(120, 0, -116, Math.PI / 2), { w: 84, deep: 30, h: 13, rise: 19, roof: SLATE, doors: [-0.3, 0, 0.3], loft: true, fine: true }); b.put('yard', YARD, 82, 0, -116, { size: [44, 0.1, 96], seen: 0 }).put('trough', 'stone', 98, 0, -96, { turn: Math.PI / 2 });
    // The gardens, high-hedged enough to walk unseen, and the small gate at their far end.
    const g = b.from(-50, 0, -130); g.put('yard', GRASS, 0, 0, 0, { size: [212, 0.12, 156], seen: 0 }); g.put('strip', LANE, 0, 0.05, 0, { size: [9, 0.16, 150], seen: 0 }).put('strip', LANE, 0, 0.04, 0, { size: [200, 0.16, 9], seen: 0 });
    for (const e of [-1, 1]) for (const z of [-1, 1]) { const c = g.from(e * 50, 0, z * 38); for (const [x, y, turn, long] of [[0, 28, 0, 78], [0, -28, 0, 78], [-39, 0, Math.PI / 2, 41], [39, 0, Math.PI / 2, 41]] as const) longer(c.from(x, 0, y, turn), 'hedge-long', long, 0, { size: [undefined, 6, undefined], seen: 0 }, 1.6, 'leaf'); for (const y of [-11, 11]) c.put('bed', 'stone', 0, 0.1, y, { size: [34, undefined, 8] }).put('soil', SOIL, 0, 0.1, y, { size: [33, undefined, 7], shade: 0.9 }); c.put('bench', 'wood', 0, 0, 1, { size: [7, undefined, undefined] }); }
    for (const [x, z, t] of [[-92, 64, 28], [92, 66, 24], [-94, -62, 30]]) g.put('trunk', 'trunk', x, 0, z, { size: [1.8, t * 0.5, 1.8], seen: 0 }).put('crown', 'leaf', x, t * 0.32, z, { size: [t * 0.7, t * 0.7, t * 0.7], seen: 0, shade: 0.95 });
    const X = 166, S = -212, N = 124; park(b, [-X, N], [-94, N], 14.5); park(b, [-X, S], [-X, N], 14.5); park(b, [X, N], [X, S], 14.5); park(b, [102, N], [X, N], 14.5); park(b, [X, S], [-96, S], 14.5); park(b, [-106, S], [-X, S], 14.5);
    const small = b.from(-101, 0, S, Math.PI); small.put('doorway', 'stone', 0, 0, 0.8, { shade: 1.05 }).put('box', 'stone', 0, 8.4, 0, { size: [11, 4, 1.8], seen: 0 }).put('door', 'wood', 0, 0, 0.7, { shade: 0.85 }); for (const e of [-1, 1]) small.put('box', 'stone', e * 4.2, 0, 0, { size: [3.4, 8.6, 1.8], seen: 0 }); small.from(0, 0, 0, Math.PI).put('door', 'wood', 0, 0, 0.7, { shade: 0.85 });
  },
};
export const palaces = [royal, telabin];
