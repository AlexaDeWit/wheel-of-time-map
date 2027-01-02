// A goat farm by the road to Bethal.
import type { Building } from '../format';
import { barn, chimneys, entry, hall, LANE, rows, SAYS, THATCH, YARD, type Hall } from './build';

const SRC = [{ book: 'TPoD', ch: 7 }];
export const farm: Building = {
  id: 'ghealdan-farm', name: 'A goat farm near Bethal', place: 'bethal', ground: [230, 190], sign: null,
  says: [
    { what: 'Farms lie scattered along the packed dirt road: a thatched house, a long narrow barn, and a goat pen with a high wall of stone.', basis: 'book', src: SRC },
    { what: 'The walls of house and barn are rough stone.', basis: 'inferred', src: SRC, why: 'So they are at the one farm seen up close, after its roofs had burned.' },
    { what: 'The wall of a pen comes up to a man’s chest. One is large enough that a few people can’t hold all of it against a dozen. It has a gate.', basis: 'book', src: SRC },
    { what: 'In the summer that lasts too long there is little stock left, and many farms stand empty or burned. This one is shown in a better year.', basis: 'book', src: SRC },
    { what: 'The barn is thatched too.', basis: 'inferred', src: SRC, why: 'A barn that burned lost its whole roof to the fire.' },
    { what: 'Slits that let the hay breathe, the shelter in the pen, haystacks, and how the yard is laid out.', basis: 'guess', why: 'The books only show that house, barn and pen stand together.' }, SAYS.upland, SAYS.sizes,
  ],
  build(b) {
    const at = b.from(-48, 0, 34), o: Hall = { w: 40, deep: 21, h: 10.4, storeys: 1, rise: 17, roof: THATCH }, w = hall(at, o);
    rows(w.front, o, 40, 4, () => 'mullion', (_, i) => i === 1); rows(w.back, o, 40, 4, () => 'slit', (_, i) => i === 2); entry(w.front, -5, { foot: 0.5, tone: 1.1 }); w.back.put('door', 'wood', 5, 0.3, 0.3, { size: [3.6, 6.8, undefined] });
    for (const k of ['left', 'right'] as const) w[k].put('window-small', 'wood', 0, 13, 0.2); chimneys(at, o, [-0.42, 0.42]);
    w.front.put('bench', 'wood', 5, 0, 1.6); w.left.put('firewood', 'wood', 0, 0, 0.5, { size: [11, 5, undefined] });
    const l = barn(b.from(38, 0, 30, -0.06), { w: 104, deep: 20, h: 10.8, rise: 16.5, roof: THATCH, doors: [-0.24, 0.16] });
    l.front.put('crates', 'wood', -40, 0, 0.6).put('barrel', 'wood', 27, 0, 1.9); l.left.put('window-small', 'wood', 0, 13, 0.2);
    // The pen, with a gap for its hurdle.
    const P: [number, number][] = [[-10, 2], [-58, 0], [-72, -38], [-52, -76], [6, -80], [26, -44], [20, 0]], high = 4.8;
    P.forEach(([x0, z0], i) => { const [x1, z1] = P[(i + 1) % P.length], gate = i === P.length - 1, long = Math.hypot(x1 - x0, z1 - z0), t = Math.atan2(z1 - z0, x1 - x0), k = gate ? (long - 9) / long : 1, run = b.from(x0 + ((x1 - x0) * k) / 2, 0, z0 + ((z1 - z0) * k) / 2, t); run.bays('stone-wall', 'stone', long * k + 0.8, 0, { size: [undefined, high, 2.2], seen: 0 }); if (gate) b.from(x0 + (x1 - x0) * (k + 0.15), 0, z0 + (z1 - z0) * (k + 0.15), t).put('fence', 'wood', 0, 0, 0, { size: [8.4, 4.2, undefined] }); });
    b.put('yard', LANE, -22, 0, -38, { size: [88, 0.1, 74], seen: 0 }).put('yard', YARD, -4, 0, 62, { size: [190, 0.1, 42], seen: 0 });
    const shelter = b.from(-40, 0, -62, -0.45), s = hall(shelter, { w: 22, deep: 12, h: 7.4, storeys: 1, rise: 9.6, roof: THATCH }); s.back.put('box', 'stone', 0, 0, 0.1, { size: [8, 5.4, 0.4], shade: 0.35 });
    b.put('trough', 'stone', -4, 0, -58, { turn: 0.5 });
    const goats: [number, number][] = []; // no two in the same spot
    for (let tries = 0; goats.length < 13 && tries < 400; tries++) {
      const a = b.between(0, 6.28), r = 28 * Math.sqrt(b.rng()), x = -18 + r * Math.cos(a), z = -34 + r * 0.8 * Math.sin(a), k = b.between(0.76, 1.08);
      if (goats.some(([u, v]) => Math.hypot(u - x, v - z) < 5.5)) continue;
      goats.push([x, z]);
      b.put('goat', b.pick(['whitestone', 'wall', 'wood', 'stone']), x, 0, z, { size: [4.4 * k, 4.1 * k, 1.1 * k], turn: b.between(0, 6.28), shade: b.between(0.85, 1.05) });
    }
    for (const [x, z, k] of [[62, -18, 1], [84, -32, 0.85], [64, -46, 0.9]]) b.put('haystack', THATCH, x, 0, z, { size: [16 * k, 14 * k, 16 * k], seen: 0 });
    b.put('well', 'stone', -12, 0, 62);
  },
};
