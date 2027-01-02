// The seats of power: the Hall of the Counsels in its round plaza, and the palace of Aleis Barsalla on the Heights.
import type { Building, Raise } from '../format';
import { barn, BLUE, book, chimneys, DARK, GOLD, lamp, MARBLE, PAVING, yardWall } from './build';
import { side, SIDES, WALL } from './civic-parts';

const LEVEL = 26, LOW = 30;
/** The place of one of the sides, looking out. 0 looks along +z and they go round from there. */
const facing = (b: Raise, i: number, out: number): Raise => { const a = Math.PI / 2 + (i / SIDES) * 2 * Math.PI; return b.from(out * Math.cos(a), 0, out * Math.sin(a), a - Math.PI / 2); };
const GOODS = ['relief-grain', 'relief-cloth', 'relief-ingots', 'relief-sacks'] as const;

export const theHall: Building = {
  id: 'hall-of-the-counsels', name: 'The Hall of the Counsels', place: 'far-madding', ground: [400, 400], sign: null,
  says: [
    { what: 'The Hall is a great round palace, all white but for the tall blue dome, which is like half of a ball. It is in the middle of a round plaza paved with white stone.', basis: 'book', src: book(24) },
    { what: 'Massive fluted columns go round the two levels under the dome. On either side broad white stairs climb to the upper one.', basis: 'book', src: book(24) },
    { what: 'The lowest level is carved with women in diadems, more than twice life size. Between them are sheaves of grain, bolts of cloth that seem to ripple, stacks of ingots, and sacks that spill coins and gems.', basis: 'book', src: book(24) },
    { what: 'Under the women’s feet much smaller figures drive wagons and work forges and looms, in a band that never breaks off.', basis: 'book', src: book(24) },
    { what: 'A pair of tall arched gates of bronze stands open. They lead into an indoor stableyard.', basis: 'book', src: book(24) },
    { what: 'Glass doors open from the Counsels’ chamber to the colonnade.', basis: 'book', src: book(34) },
    { what: 'Inside, the dome rises a hundred feet or more above a balcony with a gilded rail. Below it lie three crystal discs in the floor, part of the device that guards the city.', basis: 'book', src: book(24) },
    { what: 'The dome is 212 feet across, and the whole Hall some 200 feet high.', basis: 'inferred', src: book(24), why: 'Half a ball that is a hundred feet high is two hundred feet wide.' },
    { what: 'Sixty-four columns to a level, the heights of the levels, and the size of the plaza.', basis: 'guess', why: 'None of these is told. The countinghouses round the plaza stand by themselves in the gallery.' },
  ],
  build(b) {
    b.put('plaza', MARBLE, 0, 0, 0, { seen: 0, shade: 0.94 });
    const half = Math.PI / SIDES, gate = 0;
    for (let i = 0; i < SIDES; i++) {
      const at = facing(b, i, WALL), stairs = Math.abs(i - 8) <= 1 || Math.abs(i - 24) <= 1;
      if (i !== gate) at.put('block', MARBLE, 0, 0, -4.5, { size: [side(WALL), LOW, 9], seen: 0 });
      if (i !== gate && !stairs) at.put(GOODS[i % 4], MARBLE, 0, 0, 0, { seen: 0 });
      for (let k = 0; k < 2; k++) {
        const y = LOW + k * LEVEL, walk = facing(b, i, 117), wall = facing(b, i, 106 * Math.cos(half));
        for (const s of [-1, 1]) walk.put('column', MARBLE, (s * side(117)) / 4, y, 0, { size: [5.8, LEVEL - 4, 5.8], seen: 0 });
        walk.put('entablature', MARBLE, 0, y + LEVEL - 4, 0, { size: [side(117), 4, 5.8], seen: 0 });
        if (i % 2 === 0 || (k === 0 && stairs)) wall.put('glazed-doors', MARBLE, 0, y + 0.1, 0.1, { shade: 1 });
      }
    }
    for (const k of [0, 1]) b.put('hall-storey', MARBLE, 0, LOW + k * LEVEL, 0, { turn: half, seen: 0, shade: 0.97 });
    for (const k of [0, 1, 2]) b.put('hall-deck', MARBLE, 0, LOW - 3 + k * LEVEL + (k ? 0.5 : 0), 0, { turn: half, seen: 0 });
    b.put('hall-rim', MARBLE, 0, LOW + 2 * LEVEL + 0.4, 0, { turn: half, seen: 0 }).put('great-dome', BLUE, 0, LOW + 2 * LEVEL + 8, 0, { seen: 0, shade: 1.25 });
    // The gates, and a glimpse of the stableyard behind them.
    const g = facing(b, gate, WALL), w = side(WALL), deep = 34;
    g.put('archway', MARBLE, 0, 0, -2, { size: [w, LOW, undefined], seen: 0 }).put('box', MARBLE, 0, 0, -deep, { size: [34, 27, 2], seen: 0, shade: 0.42 }).put('box', MARBLE, 0, 24, -deep / 2, { size: [22, 1, deep - 4], seen: 0, shade: 0.5 });
    for (const s of [-1, 1]) g.put('box', MARBLE, s * 12, 0, -deep / 2 - 4, { size: [2, 27, deep - 8], seen: 0, shade: 0.5 });
    for (const s of [-1, 1]) g.from(s * 7.4, 0, 0.4, s > 0 ? 0.9 : Math.PI - 0.9).from(3.7, 0, 0).put('arched-leaf', GOLD, 0, 0, 0, { size: [7.4, 19.4, undefined], shade: 0.45, seen: 0 });
    g.from(0, 0, -deep + 8).put('hitchrail', 'wood', 0, 0, 0);
    for (const i of [8, 24]) facing(b, i, WALL + 3.2).put('flight', MARBLE, 0, 0, 0, { seen: 0 });
    b.from(44, 0, 156, 0.4).put('sedan-chair', 'wood', 0, 0, 0); b.from(-38, 0, 164, -0.3).put('sedan-chair', 'wood', 0, 0, 0, { shade: 1.15 });
  },
};

export const barsalla: Building = {
  id: 'barsalla-palace', name: 'The Barsalla palace', place: 'far-madding', ground: [240, 236], sign: null,
  says: [
    { what: 'The home of Aleis Barsalla, First Counsel, on the Heights, the only ground on the island that is almost a hill. It is her own, and did not come with her office.', basis: 'book', src: book(24, 25) },
    { what: 'A cube of white marble that fills most of its walled grounds. Walks with tall columns go round it on both levels.', basis: 'book', src: book(25) },
    { what: 'A high wall goes round it, except where the Heights end and a sheer bluff drops to the water. Larger and smaller palaces lie to both sides.', basis: 'book', src: book(25) },
    { what: 'The stable is low, and tucked against the front wall in a corner.', basis: 'book', src: book(25) },
    { what: 'A low rail along the edge of the bluff. The bluff itself is not shown.', basis: 'guess', why: 'The gallery has flat ground.' },
    { what: 'How many columns, how wide and how high, and a flat roof.', basis: 'guess', why: 'The novel says cube, and gives no measures.' },
  ],
  build(b) {
    const at = b.from(-4, 0, -22), W = 128, IN = 108, H = 28, E = W - 6, n = 8, one = E / n;
    at.put('terrace', MARBLE, 0, 0, 0, { size: [W + 4, 2, W + 4], seen: 0, shade: 0.95 });
    const up = at.from(0, 2, 0); up.put('block', MARBLE, 0, 0, 0, { size: [IN, 2 * H + 5, IN], seen: 0, shade: 0.97 });
    for (const k of [0, 1]) up.put('box', MARBLE, 0, H * (k + 1) - 0.6, 0, { size: [W + 1, 1.6, W + 1], seen: 0 });
    const outer = up.walls(E, E), inner = up.walls(IN, IN);
    for (const f of ['front', 'back', 'left', 'right'] as const) for (const k of [0, 1]) {
      const y = k * H + (k ? 1 : 0), tall = H - 4.6 - (k ? 1 : 0);
      for (let i = 0; i < n; i++) outer[f].put('column', MARBLE, (i - n / 2) * one, y, 0, { size: [5.2, tall, 5.2], seen: 0 }); // the far corner is the next side's first
      outer[f].bays('entablature', MARBLE, E + 5, y + tall, { seen: 0, size: [undefined, 4, undefined] });
      for (let i = 0; i < 7; i++) if (!(f === 'front' && !k && i === 3)) inner[f].put('glazed-doors', MARBLE, (i - 3) * 14.6, y, 0.1);
      if (k) outer[f].bays('balustrade', MARBLE, E, y, { z: 1.2, seen: 3 });
    }
    for (const f of ['front', 'back', 'left', 'right'] as const) up.walls(IN, IN)[f].bays('band', MARBLE, IN, 2 * H + 4.4, { shade: 1.05 });
    inner.front.put('bronze-leaf', 'wood', -2.7, 0, 0.5, { size: [5.2, 15, undefined], shade: 1.1, seen: 2 }).put('bronze-leaf', 'wood', 2.7, 0, 0.5, { size: [5.2, 15, undefined], shade: 1.1, seen: 2 }); for (const s of [-1, 1]) lamp(inner.front, s * 7, 7);
    at.walls(W + 4, W + 4).front.put('steps-broad', MARBLE, 0, 0, 0, { size: [34, 2, 5], seen: 3 });
    // The court, the wall with its gate, and the stable in the corner.
    const F = 108, B = -108, X = 112;
    b.put('strip', PAVING, 0, 0, 0, { size: [2 * X, 0.1, F - B], seen: 0 });
    for (const s of [-1, 1]) { yardWall(b, [s * X, F], [s * X, B], 15, MARBLE, 0.95); yardWall(b, [s * X, F], [s * 11, F], 15, MARBLE, 0.95); b.put('block', MARBLE, s * 10, 0, F, { size: [4, 19, 4], seen: 0 }).put('box', MARBLE, s * 10, 19, F, { size: [5, 1, 5], seen: 0, shade: 1.05 }); b.from(s * 7.8, 0, F - 4.4, Math.PI / 2).put('bronze-leaf', DARK, 0, 0, 0, { size: [7.6, 14, undefined], shade: 1.2 }); }
    b.from(0, 0, B + 1).bays('balustrade', MARBLE, 2 * X - 2, 0, {});
    const o = { w: 52, deep: 22, h: 10.5, rise: 11, doors: [-0.25, 0.25] }, st = b.from(X - 1.6 - 26, 0, F - 1.6 - 11, Math.PI); barn(st, o); chimneys(st, { ...o, storeys: 1 }, [0.4]);
    b.from(-22, 0, 74, 0.3).put('sedan-chair', 'wood', 0, 0, 0); b.from(-60, 0, 96, 0).put('sedan-chair', 'wood', 0, 0, 0, { shade: 1.15 });
  },
};
