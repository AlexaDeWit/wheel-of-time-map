// A house of the High Blood in Seandar: a blank wall and a round gate to the street, a hall kept almost empty, and behind
// it a garden with a menagerie. Its rooms follow those that nobles fit out for themselves abroad; the rest is ours.
import type { Building, Raise } from '../format';
import { WORN } from '../../layers/settlements/kits';
import { settle } from '../travelers/stuffs';
import { BOOK, COURTYARD, FILL, HEIAN, bays, courtWall, lamp, lay, screen, skirt, spread, walk } from './build';
import { ground, hall, moonGate, openHall, pool, range, terrace, tree } from './halls';
import { BLACK, BLUE, GOLD, GREEN, GRAY, INDIGO, OAK, PALE, PAVING, RED, RED_ROOF, ROSE, SILK, STONE, TEAL_ROOF, WHITE, PAPER } from './stuffs';

const X = 205, FRONT = 262, BACK = -272;
function build(b: Raise) {
  ground(b, PAVING, 0, 180, 2 * X, 160); ground(b, [WORN, 0.9], 0, -95, 2 * X, 352, 0.1);
  const T = TEAL_ROOF;
  courtWall(b, [-X, BACK], [X, BACK], 17, T, 4); for (const s of [-1, 1]) { courtWall(b, [s * X, BACK], [s * X, FRONT], 17, T, 4); courtWall(b, [s * X, FRONT], [s * 38, FRONT], 17, T, 4); }
  moonGate(b.from(0, 0, FRONT), 0.72, null, T, { wings: 17, double: false });
  // Nobody looks in from the street: a wall stands behind the gate, with the colors of the house on it.
  const spirit = courtWall(b, [-27, 208], [27, 208], 15, T, 3); for (const t of [0, Math.PI]) { const at = spirit.from(0, 0, 0, t); lay(at, 'box', BLUE, 0, 2.6, 1.7, { size: [44, 10, 0.3], seen: 3 }); lay(at, 'moon-dark', GOLD, 0, 2.9, 1.8, { size: [10, 10, 0.5], seen: 2 }); }
  // Servants and horses on both sides of the first court.
  for (const s of [-1, 1]) {
    const at = b.from(s * (X - 24), 0, 172, s * (Math.PI / 2)); range(at, 128, 32, s > 0 ? 1 : 2, T, ['front', 'left', 'right'], { high: s > 0 ? 15 : 13 }); const way = at.walls(128, 32).front;
    for (const x of spread(3, 128)) lay(way, 'door', RED, x, 0, 1.5, { size: [7, 10.4, undefined], seen: 3 });
  }
  const litter = b.from(-64, 0, 176, 0.3); lay(litter, 'sedan-poles', OAK, 0, 0, 0, { seen: 3 }); lay(litter, 'sedan', BLACK, 0, 0, 0, { seen: 3, shade: 1.5 }); lay(litter, 'litter-silk', INDIGO, 0, 0, 0, { seen: 3 });
  for (const [x, z, t] of [[118, 210, 0.4], [124, 190, 0.1]] as const) lay(b, 'beast-horse', OAK, x, 0, z, { turn: t, seen: 2 });
  for (const s of [-1, 1]) { lamp(b, s * 34, 142, 'glow', 1.2); tree(b, s * 92, 150, 30, ROSE); }

  // The hall: one large room, its front open to the court.
  const H = b.from(0, 0, 72), W = 150, D = 72, HIGH = 27; terrace(H, W + 30, D + 30, 5, 40); const at = H.from(0, 5, 0);
  openHall(at, { w: W, deep: D, high: HIGH, rise: 27, roof: T, doors: 7, back: [{ x: 0, w: 14, y: 0, h: 14 }] }); skirt(at, W, D, HIGH - 8.6, 10, 5.6, T, { great: true });
  lay(at, 'box', STONE, 0, 0.3, -18, { size: [30, 1.4, 20], seen: 0, shade: 1.05 }); lay(at, 'box', INDIGO, 0, 1.7, -18, { size: [18, 0.12, 13], seen: 2 }); lay(at, 'curved-chair', OAK, 0, 1.8, -20, { seen: 1, shade: 0.8 });
  lay(at, 'cabinet', OAK, -23, 0.3, -20, { seen: 1, shade: 1.1 });
  screen(at, 0, -26.5, 0, PAPER, 'birds', INDIGO, 1.5); for (const s of [-1, 1]) { screen(at, s * 32, -25, s * -0.12, SILK, 'blooms', ROSE, 1.3); screen(at, s * 55, -20, s * -0.5, PAPER, s > 0 ? 'birds' : 'blooms', s > 0 ? ROSE : GREEN, 1.3); screen(at, s * 67, 4, s * -1.35, SILK, 'birds', s > 0 ? INDIGO : GREEN, 1.3); }
  for (const s of [-1, 1]) for (const z of [-10, 12]) lay(at, 'lacquer-column', RED, s * 42, 0.3, z, { size: [2.8, HIGH - 1, 2.8], seen: 0 });

  // Covered walks run from the hall round the garden to the family's own house.
  for (const s of [-1, 1]) { walk(b, [s * 90, 60], [s * 152, 60], T, { high: 11.5, deep: 12 }); walk(b, [s * 158, 66], [s * 158, -196], T, { high: 11.5, deep: 12 }); walk(b, [s * 152, -202], [s * 72, -202], T, { high: 11.5, deep: 12 }); }
  hall(b.from(0, 0, -212), { w: 124, deep: 58, floors: 2, high: 15, rise: 23, roof: T, many: 3, step: 3 });
  // The leashed women live by themselves, in small plain rooms.
  const kept = b.from(183, 0, -84, Math.PI / 2), k = kept.walls(150, 26); lay(kept, 'block', WHITE, 0, 0, 0, { size: [150, 24, 26], seen: 0 }); kept.roof('plates-wing', RED_ROOF, { w: 150, deep: 26, rise: 10, up: 24, shade: 1.2 }).gables('whitestone', { w: 150, deep: 26, rise: 10, up: 24 });
  bays(k.front, 'plinth', GRAY, 150, 0, { seen: 4 }); for (const y of [3, 14]) for (const x of spread(10, 146)) if (y > 3 || Math.abs(x) > 9) lay(k.front, 'lattice', PAPER, x, y, 0.05, { size: [4.7, 4, undefined], seen: 3 }); lay(k.front, 'door', OAK, 0, 0, 0.1, { size: [6, 9, undefined], seen: 3 });
  lay(b, 'block', GRAY, -183, 0, -84, { size: [30, 3, 150], seen: 0 }); // a bed of stone for the beasts' pens, across from it
  for (const [i, z] of [-138, -102, -66, -30].entries()) {
    const c = b.from(-181, 3, z); for (const [x, y, t] of [[0, 17, 0], [0, -17, 0], [14, 0, Math.PI / 2]] as const) lay(c, 'pen', OAK, x, 0, y, { size: [t ? 32 : 26, 10, undefined], turn: t, seen: 3 });
    lay(c, 'box', OAK, -7, 9.9, 0, { size: [16, 0.6, 34], seen: 0 }); if (i % 2 === 0) lay(c, 'beast-lion', i ? GRAY : PALE, 2, 0, 2, { turn: 1.1 + i, seen: 1 }); else { lay(c, 'log-perch', OAK, 0, 0, 0, { seen: 1 }); lay(c, 'beast-eagle', BLACK, 1, 7.6, 0, { turn: 0.3, seen: 1, shade: 1.3 }); lay(c, 'beast-eagle-crest', WHITE, 1, 7.6, 0, { turn: 0.3, seen: 1 }); }
  }

  // The garden: still water, stones and trees that flower.
  const G = b.from(0, 0, -72); pool(G, 0, 0, 148, 92); lay(G, 'span-moon', STONE, 0, 0, 0, { size: [16, 15, 104], seen: 0 });
  for (const [x, z, h, p] of [[-112, 52, 36, ROSE], [-104, -34, 42, undefined], [108, 46, 40, undefined], [116, -12, 32, WHITE], [98, -66, 36, ROSE], [-92, -72, 30, WHITE], [-122, 4, 28, undefined]] as const) tree(G, x, z, h, p);
  for (const [x, z, p] of [[-90, 20, ROSE], [-96, -8, PALE], [90, 12, ROSE], [92, 24, PALE], [-60, -62, ROSE], [60, -62, ROSE], [-48, 58, PALE], [50, 58, ROSE]] as const) { G.put('bush', 'leaf', x, 0, z, { seen: 4 }); lay(G, 'bush-bloom', p === PALE ? WHITE : p, x, 0, z, { seen: 3 }); }
  for (const [x, z] of [[-14, 60], [14, 60], [-14, -60], [14, -60]] as const) lamp(G, x, z, 'glow'); settle(b.parts);
}
export const house: Building = {
  id: 'house-of-the-blood', name: 'A house of the High Blood', place: 'seandar', ground: [452, 600], sign: null, build,
  says: [
    { what: 'No noble’s house in Seanchan is ever described. This one is built out from how the High Lord Turak and the High Lady Suroth live abroad.', basis: 'guess', why: 'The novels visit the houses they take over in Falme, Cantorin and other lands, and never their own.' },
    { what: 'The chief room is almost bare. Folding screens painted with birds and flowers hide its walls, and the High Lord keeps one chair, a silk carpet and a round cabinet.', basis: 'inferred', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 34 }], why: 'Told of the house that Turak takes over in Falme.' },
    { what: 'His furniture is all curves, without one straight line.', basis: 'inferred', src: [{ book: 'TGH', ch: 29 }], why: 'So it is in Falme, where Domon guesses that Turak brought it with him.' },
    { what: 'Nobles are carried in palanquins by bare-chested men.', basis: 'inferred', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 40 }], why: 'So they travel on Toman Head, and we suppose they do at home.' },
    { what: 'The High Lady Suroth had a menagerie, and could not bring it across the ocean.', basis: 'book', src: [{ book: 'TSR', ch: 1 }] },
    { what: 'A great spotted cat and a black mountain eagle with a pale crest live in it.', basis: 'inferred', src: [{ book: 'TSR', ch: 1 }], why: 'Her screens show these two, her favorites. This house is not hers, but its owner has the same taste.' },
    { what: 'The pens stand on a bed of stone by the garden.', basis: 'guess', why: 'Where such beasts are kept is not told.' },
    { what: 'Women who can channel are kept apart, in small bare rooms with no locks.', basis: 'inferred', src: [{ book: 'TGH', ch: 42 }], why: 'So it is in Falme. A house for them beside the garden is our guess.' },
    { what: 'The street sees a blank wall and one gate, and a second wall behind the gate hides the court. Servants live nearest the street.', basis: 'history', read: [COURTYARD], why: 'Town houses in old China were planned so. It suits people who fear the Empress’s Listeners in their own homes (TGH 34).' },
    { what: 'Covered walks join the halls, and a pond lies between them.', basis: 'history', read: [HEIAN], why: 'The nobles of old Kyoto also lived in open halls that screens divide.' },
    BOOK.lacquer, FILL.plates, FILL.rank,
    { what: 'Three plumes on the family’s own roof stand for the High Blood.', basis: 'guess', why: 'Ours, like the rule about roofs.' },
  ],
};
