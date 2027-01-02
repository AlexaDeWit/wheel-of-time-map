// A bridge of Tar Valon at its whole length, and the gate it comes to. Both can be had by themselves, for the map: the
// bridges there are of six lengths, and each gate faces its own way.
import type { Building, Raise, Say } from '../format';
import { REEDS, WATER } from '../../layers/settlements/kits';
import { boats, yardParts } from '../ships/yard';
import { afloat, CANVAS, SEA } from '../ships/afloat';
import { book } from './build';
import { BAY, BAYS, DROP, half, OVER_ALL, ROAD, SLOPES, WAY } from './bridge-parts';
import { BRONZE, PAVING, SEVEN, SILVER, WHITE } from './mats';

/** What the kit needs besides, for its harbors and under its bridges. Joined in index.ts: the ships borrow from parts.ts. */
export const afloatParts = { ...boats('runner', 'spray', 'barge', 'twelve'), 'wild-reeds': yardParts['wild-reeds'] };

/** The river. It was there before the city, so a ruin keeps it. */
export const river = (b: Raise, w: number, d: number) => b.put('wild-water', WATER, 0, 0, 0, { size: [w, SEA, d], seen: 0 });
/** Where the bridge lands: the middle of the road at the village's end is at x = half its length, level with the ground. */
export const landing = (bays: readonly number[] = BAYS) => ({ x: half(bays).long, road: ROAD, over: OVER_ALL });
/** The whole span, along x with its middle at x = 0 and the village at +x. The road is on the ground, y = 0, at both ends. */
export function bridgeSpan(b: Raise, bays: readonly number[] = BAYS, { far = false }: { far?: boolean } = {}) {
  const { long, high } = half(bays), book = half(BAYS);
  for (const t of [0, Math.PI]) {
    const side = b.from(0, 0, 0, t);
    if (far) { side.put('terrace-bridge-far', WHITE, -long / 2, -DROP * (high / book.high), 0, { size: [long, (DROP + book.high) * (high / book.high), OVER_ALL], seen: 0 }); continue; }
    let x = -long, y = 0;
    SLOPES.forEach((s, k) => { for (let i = 0; i < bays[k]; i++) {
      for (const z of [-1, 1]) side.put(`terrace-lace-${k}`, WHITE, x + BAY / 2, y + (s * BAY) / 2 - DROP, z * 32.6, { seen: 0 });
      side.put(`terrace-deck-${k}`, WHITE, x + BAY / 2, y + (s * BAY) / 2 - DROP, 0, { seen: 0 });
      x += BAY; y += s * BAY;
    } });
  }
  for (const s of [-1, 1]) b.put('lamp-post', WHITE, long + 4, 0, s * 42, { seen: 0 }).put('lamplight', 'glow', long + 4, 23.1, s * 42, { size: [0.55, 1.05, 0.55], seen: 2 });
  return { long, high };
}

/** A round tower with its feet in the river. `k` is how broad it is and `h` how high, against those at the bridges. */
export function riverTower(b: Raise, x: number, z: number, k = 1, h = 1, up = 0) {
  b.put('river-tower', WHITE, x, up, z, { size: [128 * k, 206 * h, 128 * k], seen: 0 }).put('river-crown', WHITE, x, up + 204 * h, z, { size: [131 * k, 33 * Math.max(0.5, k), 131 * k], seen: 0 });
}
/** The banner of Tar Valon on a pole: seven colors wound round a white flame. */
export function banner(b: Raise, x: number, y: number, z: number, turn = 0) {
  const at = b.from(x, y, z, turn); at.put('banner-pole', 'wood', 0, 0, 0, { seen: 2 });
  SEVEN.forEach(([mat, shade], k) => at.put(`banner-swirl-${k}`, mat, 15.6, 22, 0, { seen: 4, shade })); at.put('banner-flame', CANVAS, 15.6, 22, 0, { seen: 3, shade: 1.15 });
}
const WALLS = 170, T = 50;
/** A length of the Shining Walls, its outer face at z = 0 and looking to +z. */
function shining(b: Raise, x: number, w: number, sink: number) {
  const at = b.from(x, 0, -T / 2); at.put('block', WHITE, 0, -sink, 0, { size: [w, WALLS + sink, T], seen: 0 });
  for (const [side, out] of [['front', 1], ['back', 0]] as const) {
    const f = at.walls(w, T)[side]; for (const y of [0, 85]) f.bays('ashlar-vast', WHITE, w, y, { size: [undefined, 85, undefined], seen: 2, shade: 1.02 });
    f.bays('veins', SILVER, w, 88, { z: 0.62, size: [undefined, 72, undefined], seen: 0 });
    f.bays('veins', SILVER, w, 8, { z: 0.62, size: [undefined, 72, undefined], seen: 0, shade: 0.92 });
    if (out) { f.from(0, -sink, 0).bays('batter', WHITE, w, 0, { size: [undefined, 13, 6], seen: 0 }); f.from(0, WALLS, -1.6).bays('battlement', WHITE, w, 0, { size: [undefined, 8.4, 3.2], seen: 0 }); } else f.put('box', WHITE, 0, WALLS, -1, { size: [w, 3.6, 2], seen: 0 });
  }
}
/** The gate with its two great towers and a length of wall on both sides. The bridge comes to it from +z, and z = 0 is the
 *  face of the wall. `reach` is half its length. Its feet stand `sink` lower than the street, in the river. */
export function bridgeGate(b: Raise, reach = 360, sink = 0) {
  const at = b.from(0, 0, -WAY.D / 2), X = WAY.W / 2 + 46; at.put('bridge-arch', WHITE, 0, 0, 0, { seen: 0 }); if (sink) at.put('block', WHITE, 0, -sink, 0, { size: [WAY.W, sink, WAY.D], seen: 0 });
  for (const s of [0, Math.PI]) { const f = at.from(0, 0, 0, s).from(0, 0, WAY.D / 2); f.put('flame', WHITE, 0, 104, 0.1, { seen: 3, shade: 1.06 }); f.from(0, WALLS, -1.6).bays('battlement', WHITE, 106, 0, { size: [undefined, 8.4, 3.2], seen: 0 }); f.put('veins', SILVER, 0, 92, 0.15, { size: [84, 70, undefined], seen: 0 }); }
  for (const s of [-1, 1]) {
    riverTower(b, s * X, -14, 1, 1 + sink / 206, -sink); const w = reach - X, mid = s * (X + w / 2); shining(b, mid, w, sink); riverTower(b, s * (reach - (sink ? 0 : 46)), -18, 0.6, 0.97 + sink / 206, -sink);
    banner(b, s * X, 221, -14, -0.35);
    const open = b.from(s * WAY.R, 0, -WAY.D - 1, Math.atan2(-0.97, s * 0.24)); open.put('bridge-gate-leaf', 'wood', 15.8, 0, 0, { seen: 0 }).put('bridge-gate-straps', BRONZE, 15.8, 0, 0, { seen: 0, shade: 0.75 });
  }
  b.put('strip', WHITE, 0, 0, -WAY.D / 2, { size: [2 * WAY.R, 0.14, WAY.D + 1], seen: 0, shade: 0.83 }).put('strip', PAVING, 0, 0, -WAY.D - 70, { size: [96, 0.12, 140], seen: 0 });
}

const GATE: Say[] = [
  { what: 'The gate is wide enough for five or six wagons side by side, or for twenty riders. Its great leaves are strapped with bronze, and stand open on a broad avenue.', basis: 'book', src: book('NS', 4, ['TDR', 11]) },
  { what: 'A tall tower on each side with a toothed top, where Guards keep watch. No other towers of the wall are as high or as strong.', basis: 'book', src: book('NS', 4) },
  { what: 'The stone is white and shining, with streaks of silver in it. The guard towers along the wall have great footings in the river.', basis: 'book', src: book('TDR', 11, ['TGH', 18]) },
  { what: 'The walls are a hundred and seventy feet high.', basis: 'inferred', src: book('TDR', 11), why: 'They are higher than the bridge, and that rises more than fifty paces over the water.' },
  { what: 'The way through is sixty-two feet wide.', basis: 'inferred', src: book('NS', 4, ['TDR', 11]), why: 'Six wagons, or twenty riders at three feet each, need about that much.' },
  { what: 'Banners fly from the towers, and on each a white flame burns over a spiral in seven colors.', basis: 'inferred', src: book('CoT', 16, ['TPoD', 17], ['TGH', 1]), why: 'The city is seen full of banners, and that is the standard of the White Tower. Which ones fly here is not told.' },
  { what: 'The towers’ spreading feet and winding ribs, the flame carved over the arch, and every height but the wall’s.', basis: 'guess', why: 'The books say only how the gate compares with the rest. The shapes follow the city’s Ogier buildings, some of which look like waves and shells.' },
];
export const gate: Building = {
  id: 'tar-valon-gate', name: 'A bridge gate of Tar Valon', place: 'tar-valon', ground: [900, 620], sign: null,
  says: [...GATE, { what: 'There are six such gates, one to each bridge. The gate to Alindaer is the southernmost of the three in the west.', basis: 'book', src: book('NS', 4) }],
  build(b) { const at = b.from(0, 0, 20); river(b.from(0, 0, 158), 880, 290); bridgeGate(at); },
};
const { long: REACH } = half(BAYS);
export const bridge: Building = {
  id: 'tar-valon-bridge', name: 'A bridge of Tar Valon', place: 'tar-valon', ground: [6200, 900], sign: null,
  says: [
    { what: 'Nearly a mile from the gate to firm ground beyond a marshy bank, in one leap, with nothing to hold it up. It was made with the One Power.', basis: 'book', src: book('NS', 4) },
    { what: 'At its highest it is more than fifty paces over the river, and the largest riverships sail under it.', basis: 'book', src: book('NS', 4, ['TDR', 11]) },
    { what: 'Its walls are openwork, stone as fine as lace.', basis: 'book', src: book('TDR', 11, ['TGH', 18]) },
    { what: 'In another book the same kind of bridge crosses half a mile of water or more. Here it has the longer measure.', basis: 'book', src: book('TDR', 11) },
    { what: 'A mile is a thousand spans, and a span is six feet. So it is 5,700 feet long here, and its road climbs to 160 feet.', basis: 'inferred', src: book('NS', 4), why: 'Nearly a mile, and more than fifty paces of three feet.' },
    { what: 'Soldiers guard its foot, and a line of people and carts waits to be let over. They are missing here.', basis: 'book', src: book('TDR', 11) },
    { what: 'The pattern of the lace, the ribs under the road and the lamps at its foot.', basis: 'guess', why: 'The books compare the stone with lace, and never say what it shows.' },
    ...GATE,
  ],
  build(b) {
    river(b.from(-47, 0, 0), 2 * REACH - 86, 880); bridgeSpan(b); bridgeGate(b.from(-REACH, 0, 0, -Math.PI / 2));
    b.put('strip', PAVING, REACH + 90, 0, 0, { size: [180, 0.12, ROAD], seen: 0 });
    for (let i = 0; i < 90; i++) { const x = REACH - 90 - 330 * b.rng() ** 1.4, z = b.between(-420, 420); b.put('wild-reeds', REEDS, x, 0, z, { size: [24 * b.between(0.9, 1.3), b.between(4.6, 7.6), 24], turn: b.rng() * 6, seen: 3, shade: b.between(0.85, 1.15) }); }
    afloat(b, 'runner', 260, 0, 1.45, { wood: 'wood', sails: 'set', oars: true }); afloat(b, 'spray', -500, 210, -1.3, { sails: 'set' }); afloat(b, 'barge', 900, -180, 1.7, { oars: true });
  },
};
