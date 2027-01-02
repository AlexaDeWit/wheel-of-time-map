// The Seeker's wagon at its fire, and a whole band drawn up under some oaks.
import type { Building, Raise, Say } from '../format';
import { WAGON_SAYS, fire, houseWagon, lay, oak, washing, type Coat } from '../travelers/build';
import { BLUE, BRINDLE, GREEN, GROUND, HORSES, LIME, ORANGE, PURPLE, RED, ROSE, SKY, TEAL, WHITE, YELLOW, settle, type Paint } from '../travelers/stuffs';

export const DYES: readonly Paint[] = [RED, BLUE, YELLOW, GREEN, ORANGE, TEAL, PURPLE, SKY, LIME, ROSE];
const SEEKERS: Coat = { box: YELLOW, trim: RED, roof: [YELLOW[0], 1.05], rims: RED, spokes: RED, other: YELLOW, door: RED };

/** Paints that nobody matched: no two neighbours on a wagon may be the same, and that is the only rule. */
function clash(b: Raise): Coat {
  const other = (...not: Paint[]) => { let p = b.pick(DYES); while (not.includes(p)) p = b.pick(DYES); return p; };
  const box = other(), trim = other(box), roof = other(box, trim), rims = other(trim), spokes = other(rims);
  return { box, trim, roof, rims, spokes, other: b.rng() < 0.6 ? other(rims, spokes) : spokes, door: other(box, trim) };
}
const BOOK = {
  house: { what: 'The wagon is a tall wooden box on wheels, like a small house, lacquered and painted in strong colors.', basis: 'book', src: [{ book: 'EotW', ch: 25 }, { book: 'TSR', ch: 41 }] },
  windows: { what: 'Pale pink curtains hang in two small windows on either side.', basis: 'book', src: [{ book: 'TSR', ch: 41 }] },
  fires: { what: 'Kettles hang from iron tripods over the fires, with fallen logs to sit on.', basis: 'book', src: [{ book: 'EotW', ch: 25 }, { book: 'TSR', ch: 42 }] },
  burnt: { what: 'Burnt and left, a wagon is a bed on its side on painted wheels, as Mat finds one.', basis: 'book', src: [{ book: 'LoC', ch: 22 }] },
} satisfies Record<string, Say>;

export const seeker: Building = {
  id: 'tuathaan-wagon', name: 'The Seeker’s wagon', place: null, ground: [64, 64], sign: null,
  says: [
    BOOK.house,
    { what: 'Raen’s is yellow trimmed in red, with tall red-rimmed wheels whose spokes are red and yellow by turns.', basis: 'book', src: [{ book: 'EotW', ch: 25 }, { book: 'TSR', ch: 41 }] },
    { what: 'Wooden steps lead up to a red door. Red and yellow trunks are lashed to the outside.', basis: 'book', src: [{ book: 'TSR', ch: 41 }] },
    BOOK.windows, BOOK.fires,
    { what: 'In front a sliding door leads to the driver’s seat.', basis: 'book', src: [{ book: 'TSR', ch: 41 }] },
    WAGON_SAYS.body,
    { what: 'A tin chimney goes up through the roof.', basis: 'inferred', src: [{ book: 'CoT', ch: 2 }], why: 'Showfolk’s wagons, which are likened to those of the Tuatha’an, have them.' },
    BOOK.burnt,
    { what: 'Its size, and the door at the back.', basis: 'guess', why: 'No measure is given, nor which end the steps are at. The driver’s door is in front.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 4, { size: [50, 0.1, 40], seen: 0 });
    houseWagon(b.from(2, 0, -12), SEEKERS, { trunks: [RED, YELLOW], size: 1.05 });
    fire(b.from(-10, 0, 12)); lay(b.from(12, 0, 8, 0.7), 'beast-dog', BRINDLE, 0, 0, 0, { size: [5, 1.9, 2.1], seen: 0 });
    settle(b.parts);
  },
};

export const ring: Building = {
  id: 'tuathaan-camp', name: 'A camp of the Traveling People', place: null, ground: [360, 340], sign: null,
  says: [
    { what: 'The wagons make a large rough circle round a few broad-limbed oaks, with hobbled horses in the long grass nearby.', basis: 'book', src: [{ book: 'TSR', ch: 41 }] },
    BOOK.house, BOOK.windows, BOOK.fires,
    { what: 'Firewood lies stacked and clothes hang on washlines among the wagons.', basis: 'book', src: [{ book: 'TSR', ch: 42 }] },
    { what: 'The Seeker’s wagon is by a fire in the middle of the camp.', basis: 'book', src: [{ book: 'EotW', ch: 25 }, { book: 'TSR', ch: 41 }] },
    { what: 'Big mastiffs go with every camp. They look fiercer than they are.', basis: 'book', src: [{ book: 'EotW', ch: 25 }] },
    BOOK.burnt, { ...WAGON_SAYS.body, why: `${WAGON_SAYS.body.why} The Tuatha’an are a people of the novels, and no portrait of them.` },
    { what: 'Two dozen wagons, and the paint of each but the Seeker’s.', basis: 'guess', why: 'One caravan has nearly a hundred (TSR 1). Most bands are given no number, and the books say that no two go together.' },
  ],
  build(b) {
    oak(b, 16, -14, 46, 54); oak(b, -38, 26, 38, 44); oak(b, 30, 48, 42, 50);
    b.put('yard', GROUND, 0, 0, 0, { size: [190, 0.1, 170], seen: 0, shade: 0.95 });
    houseWagon(b.from(-16, 0, -24, 0.25), SEEKERS, { trunks: [RED, YELLOW], size: 1.05 }); fire(b.from(-22, 0, 0));
    const n = 23;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, r = b.between(0.94, 1.08), x = 126 * r * Math.cos(a), z = 114 * r * Math.sin(a), at = b.from(x, 0, z, a + Math.PI / 2 + b.between(-0.35, 0.35) + (b.rng() < 0.3 ? Math.PI : 0)), coat = clash(b);
      houseWagon(at, coat, { size: b.between(0.92, 1.06), long: b.between(0.95, 1.1), trunks: b.rng() < 0.4 ? [coat.trim, coat.roof] : [] });
      const inside = b.from(x * 0.74, 0, z * 0.74, a);
      if (i % 3 === 0) fire(inside, { logs: 2, kettle: b.rng() < 0.75 }); else if (i % 3 === 1 && Math.abs(z) < 105) { const out = b.from(x * 1.18, 0, z * 1.17, a + Math.PI / 2); washing(out, b.pick(DYES), b.pick([WHITE, ...DYES])); }
      else lay(inside, 'firewood', HORSES[2], 0, 0, 0, { size: [6, 3.8, undefined], seen: 2 });
    }
    for (const [x, z, t] of [[-40, -46, 0.4], [44, 8, 2.1], [-58, 30, 4], [8, 62, 5.2]] as const) lay(b.from(x, 0, z, t), 'beast-dog', BRINDLE, 0, 0, 0, { size: [5, 1.9, 2.1], shade: b.between(0.8, 1.15), seen: 0 });
    for (let i = 0; i < 16; i++) { const a = -2.3 + b.between(-0.3, 0.3) + (i % 4) * 0.09, r = 158 + 14 * (i % 3) + b.between(-3, 3), k = b.between(0.95, 1.08), x = Math.max(-170, r * Math.cos(a) * 1.02), z = Math.max(-164, r * Math.sin(a)); lay(b.from(x, 0, z, b.between(0, 6.28)), b.rng() < 0.75 ? 'beast-horse-grazing' : 'beast-horse', b.pick(HORSES), 0, 0, 0, { size: [8 * k, 8 * k, 2 * k], seen: 0 }); }
    settle(b.parts);
  },
};
