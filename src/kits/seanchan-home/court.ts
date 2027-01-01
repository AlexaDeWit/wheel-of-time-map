// The Court of the Nine Moons at Seandar, where the Empress sits on the Crystal Throne. The books give its name, its
// throne and a few of the people in it, and never its look. Our plan takes the name at its word: nine gates in a line,
// each with a moon that is fuller than the last, and behind the full one the throne.
import type { Building, Raise } from '../format';
import { WORN, type Mat } from '../../layers/settlements/kits';
import { HIDE, settle } from '../travelers/stuffs';
import { BOOK, FILL, GRAY, TOPKAPI, bays, courtWall, lamp, lay, plumes, screen, skirt, spread, walk } from './build';
import { ground, hall, moonGate, openHall, pool, range, terrace, tree } from './halls';
import { BLACK, BLUE_GLOW, BLUE_ROOF, CRYSTAL, GILT, GOLD, GREEN, GREEN_ROOF, INDIGO, OAK, PAPER, PAVING, RED, RED_ROOF, ROSE, SILK, SILVER, STONE, TEAL_ROOF, WHITE, type Paint } from './stuffs';

const X = 700, FRONT = 1250, BACK = -1250, IN = 290;
/** Where the nine gates stand, and how large each is. They come closer together and grow. */
export const GATES = [[1250, 1.3], [880, 0.9], [590, 0.95], [350, 1], [140, 1.05], [-40, 1.1], [-195, 1.18], [-330, 1.27], [-450, 1.4]] as const;
const HALL = -680, B = BLUE_ROOF, T = TEAL_ROOF;

/** The Imperial banner on a tall staff: a golden hawk, with a blue border. */
function colours(b: Raise, x: number, z: number, high = 62) {
  lay(b, 'lacquer-column', BLACK, x, 0, z, { size: [2.6, high, 2.6], seen: 0 }); const at = b.from(x, high - 15, z, 0.5), how = { size: [14.5, 10, undefined] as const, seen: 0 };
  lay(at, 'flag-cloth', SILK, 0.9, 0, 0, how); lay(at, 'flag-hem', INDIGO, 0.9, 0, 0, how); lay(at, 'flag-hawk', GILT, 0.9, 0, 0, how);
}
/** Four ranges round a yard, w by d over all. */
function quad(b: Raise, x: number, z: number, w: number, d: number, roof: Mat, { floors = 1, deep = 34, paint = RED as Paint, green = false } = {}) {
  const at = b.from(x, 0, z); ground(at, green ? [WORN, 0.9] : PAVING, 0, 0, w - 8, d - 8, 0.24);
  for (const s of [-1, 1]) { range(at.from(0, 0, s * (d / 2 - deep / 2), s > 0 ? 0 : Math.PI), w - 2 * deep - 20, deep, floors, roof, ['front', 'back'], { paint }); range(at.from(s * (w / 2 - deep / 2), 0, 0, -s * (Math.PI / 2)), d - 12, deep, floors, roof, ['front', 'back', 'left', 'right'], { paint }); }
  if (green) for (const [u, v] of [[-0.14, 0.12], [0.15, -0.1]] as const) tree(at, u * w, v * d, 34, u > 0 ? ROSE : undefined);
}
function walls(b: Raise) {
  const high = 46, thick = 16; for (const [x, z, long, turn] of [[-(X + 69) / 2, FRONT, X - 69, 0], [(X + 69) / 2, FRONT, X - 69, 0], [0, BACK, 2 * X, Math.PI], [-X, 0, FRONT - BACK, Math.PI / 2], [X, 0, FRONT - BACK, -Math.PI / 2]] as const) {
    const at = b.from(x, 0, z, turn); lay(at, 'block', WHITE, 0, 0, 0, { size: [long, high, thick], seen: 0 }); at.bays('wall-cap', B, long, high - 0.1, { size: [30, 5, 10.6], shade: 1.5, seen: 0 });
    for (const t of [0, Math.PI]) { const f = at.from(0, 0, 0, t); bays(f, 'plinth', GRAY, long, 0, { z: thick / 2, size: [30, 2.8, undefined], seen: 4 }); for (const x2 of spread(Math.round(long / 50), long)) lay(f, 'lacquer-column', RED, x2, 0, thick / 2, { size: [3.2, high - 1, 3.2], seen: 4 }); }
  }
  for (const s of [-1, 1]) for (const z of [FRONT, 620, 0, -620, BACK]) hall(b.from(s * X, 0, z), { w: 58, deep: 58, floors: 3, high: 24, rise: 30, roof: B, step: 0, beams: GOLD });
}
function throneHall(b: Raise) {
  const W = 300, D = 176, HIGH = 64, at = b.from(0, 0, HALL);
  terrace(at, 420, 290, 9, 90); terrace(at.from(0, 9, 0), 384, 254, 9, 78); terrace(at.from(0, 18, 0), 350, 222, 9, 66);
  const h = at.from(0, 27, 0); openHall(h, { w: W, deep: D, high: HIGH, rise: 78, roof: B, doors: 9, thick: 5 }); skirt(h, W, D, HIGH - 20, 24, 13, B, { great: true }); plumes(h, { w: W, deep: D, rise: 78, up: HIGH }, 9, 2.2);
  for (const s of [-1, 1]) for (const x of [64, 104]) for (const z of spread(5, 150)) lay(h, 'lacquer-column', x === 64 ? RED : BLACK, s * x, 0.3, z, { size: [5.2, HIGH - 1.1, 5.2], seen: 0, shade: x === 64 ? 1 : 1.4 });
  // Nine steps, the throne, and the full moon behind it.
  const end = h.from(0, 0.3, -52); for (let i = 0; i < 9; i++) lay(end, 'box', i % 2 ? WHITE : STONE, 0, i, -3, { size: [84 - i * 5.4, 1, 52 - i * 4], seen: 0, shade: 1.06 });
  lay(end, 'crystal-throne', CRYSTAL, 0, 9, -6, { size: [15.4, 23, 9.6], seen: 0 }); const moon = end.from(0, 0, -30.4); lay(moon, 'box', BLACK, 0, 9, 0.4, { size: [46, 20, 1.2], seen: 0, shade: 1.3 }); lay(moon, 'moon-dark', BLACK, 0, 31, 0, { size: [32, 31, 1.2], seen: 0 }); lay(moon, 'moon-9', SILVER, 0, 32.5, 0.3, { size: [29, 28, 1.5], seen: 0 });
  for (const s of [-1, 1]) { screen(h, s * 84, -72, 0, SILK, 'birds', INDIGO, 1.5); screen(h, s * 128, -58, s * -0.7, PAPER, 'blooms', ROSE, 1.5); for (const z of [-16, 20, 56]) { screen(h, s * 138, z, s * -Math.PI / 2, z === 20 ? SILK : PAPER, z === 20 ? 'blooms' : 'birds', z === 20 ? GREEN : INDIGO, 1.5); } for (const z of [-34, 2, 38]) lamp(h, s * 44, z, BLUE_GLOW, 1.3, 0.3); }
}
/** What lies between the walls and the nine courts, on the side s. */
function outerCourts(b: Raise, s: 1 | -1) {
  const x = s * 495, guard = { paint: BLACK, floors: 2 };
  // The Deathwatch Guards, nearest the gate.
  quad(b, x, 1130, 340, 190, GREEN_ROOF, guard); quad(b, x, 920, 340, 190, GREEN_ROOF, guard);
  // Clerks and servants, kitchens and stores.
  for (const z of [700, 500, 300]) quad(b, x, z, 340, 176, z === 500 ? T : RED_ROOF, { floors: z === 500 ? 2 : 1 });
  if (s > 0) { quad(b, x, 92, 340, 200, T, { green: true }); quad(b, x, -140, 340, 200, T, { floors: 2, green: true }); } else {
    // Where the damane are housed and trained: plain walls, and a hall without windows.
    quad(b, x, 92, 340, 200, RED_ROOF, { floors: 2, deep: 30 }); const at = b.from(x, 0, -140); hall(at, { w: 190, deep: 100, floors: 2, high: 20, rise: 32, roof: RED_ROOF, lights: GRAY, sides: ['front', 'back'] }); for (const e of [-1, 1]) tree(at, e * 130, 62, 32);
  }
  // Houses for the Empress's children, each behind its own wall, away from the others.
  for (const z of [-390, -640, -890]) {
    const at = b.from(x, 0, z); ground(at, [WORN, 0.92], 0, 0, 330, 216, 0.22);
    for (const [p, q] of [[[-165, 108], [-26, 108]], [[26, 108], [165, 108]], [[165, 108], [165, -108]], [[165, -108], [-165, -108]], [[-165, -108], [-165, 108]]] as const) courtWall(at, p, q, 15, T, 3);
    moonGate(at.from(0, 0, 108), 0.56, null, T, { wings: 15, double: false }); hall(at.from(0, 0, -44), { w: 150, deep: 62, floors: 2, high: 17, rise: 25, roof: z === -640 ? GREEN_ROOF : T, many: 3 });
    for (const [u, v, r] of [[-120, 50, ROSE], [118, 44, WHITE], [-122, -40, undefined], [124, -50, undefined]] as const) tree(at, u, v, 34, r); pool(at, s * 70, 52, 60, 40);
  }
}
function innerCourts(b: Raise) {
  // Walls and walks down both sides of the nine courts.
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = GATES[i][0] - 14, c = GATES[i + 1][0] + 14; courtWall(b, [s * IN, a], [s * IN, c], 24, B, 5); if (i && i < 7) walk(b, [s * (IN - 14), a - 12], [s * (IN - 14), c + 12], T); }
  GATES.forEach(([z, k], i) => { const { W } = moonGate(b.from(0, 0, z), k, i + 1, i === 8 ? RED_ROOF : B, { wings: 30 + i, many: i === 8 ? 3 : 1, paint: i === 8 ? BLACK : RED }); if (i) for (const s of [-1, 1]) courtWall(b, [s * (W / 2), z], [s * IN, z], 26, B, 7); });
  ground(b, PAVING, 0, (FRONT + HALL) / 2, 2 * IN, FRONT - HALL); ground(b, STONE, 0, 380, 46, 1700, 0.35, 1.05);
  // 1. The ground where regiments stand for review, bare but for flags.
  for (const s of [-1, 1]) for (const z of [1180, 1110, 1040, 970]) { colours(b, s * 84, z); lay(b, 'lances', OAK, s * 250, 0, z, { seen: 2 }); }
  // 2. The s'redit, and their keepers.
  for (const s of [-1, 1]) { for (const [i, z] of [820, 735, 650].entries()) { const at = b.from(s * 200, 0, z); ground(at, [WORN, 0.85], 0, 0, 118, 76, 0.3); for (const [u, v, l, t] of [[0, 38, 118, 0], [0, -38, 118, 0], [-59, 0, 76, Math.PI / 2], [59, 0, 76, Math.PI / 2]] as const) bays(at.from(u, 0, v, t), 'pen', OAK, l, 0, { seen: 3 }); lay(at, 'beast-boar-horse', HIDE, s * 14, 0, 6, { turn: 0.5 + i, seen: 0 }); if (i !== 1) lay(at, 'beast-boar-horse', HIDE, -s * 22, 0, -12, { turn: 2.6 + i, size: [13, 9, 4.4], seen: 0, shade: 1.1 }); } }
  // 3. Two long halls where petitions are heard and written down.
  for (const s of [-1, 1]) hall(b.from(s * 190, 0, 470, -s * Math.PI / 2), { w: 176, deep: 58, floors: 2, high: 17, rise: 24, roof: T });
  // 4. Water.
  for (const s of [-1, 1]) { pool(b, s * 140, 245, 190, 120); for (const z of [170, 320]) tree(b, s * 254, z, 30, ROSE); }
  // 5. Trees in flower. 6. Lanterns. 7. Four screens of stone. 8. Nothing at all.
  for (const s of [-1, 1]) for (const x of [80, 150, 220]) for (const z of [90, 14]) tree(b, s * x, z, 32 + ((x + z) % 7), (x / 10) % 2 ? WHITE : ROSE);
  for (const s of [-1, 1]) for (const x of [44, 104, 164, 224]) for (const z of [-82, -118, -154]) lamp(b, s * x, z, BLUE_GLOW, 1.6);
  for (const s of [-1, 1]) for (const x of [110, 200]) { const at = b.from(s * x, 0, -262); lay(at, 'block', WHITE, 0, 0, 0, { size: [62, 22, 4], seen: 0 }); at.bays('wall-cap', B, 62, 21.9, { size: [undefined, 4, 8], shade: 1.5, seen: 0 }); for (const t of [0, Math.PI]) { const f = at.from(0, 0, 0, t); lay(f, 'box', x === 110 ? INDIGO : GREEN, 0, 3, 2.1, { size: [52, 15, 0.3], seen: 2 }); lay(f, 'flag-hawk', GILT, -9, 5, 2.9, { size: [14.5, 10, undefined], seen: 1 }); } }
}
function build(b: Raise) {
  ground(b, [WORN, 0.95], 0, 0, 2 * X, FRONT - BACK, 0.08);
  walls(b); innerCourts(b); throneHall(b); outerCourts(b, 1); outerCourts(b, -1);
  // Behind the throne: a lake, and the Empress's own house on the far side of it.
  pool(b, 0, -935, 420, 130); lay(b, 'span-moon', STONE, 0, 0, -935, { size: [26, 20, 150], seen: 0 });
  terrace(b.from(0, 0, -1120), 330, 150, 8, 60); hall(b.from(0, 8, -1120), { w: 230, deep: 96, floors: 3, high: 20, rise: 44, roof: RED_ROOF, many: 9, step: 0, beams: GOLD });
  for (const s of [-1, 1]) { walk(b, [s * 236, -850], [s * 236, -1120], T); hall(b.from(s * 236, 0, -1150), { w: 90, deep: 60, floors: 2, high: 16, rise: 25, roof: B }); quad(b, s * 495, -1120, 330, 176, B, { floors: 2, green: true }); for (const [x, z, p] of [[225, -830, ROSE], [180, -848, WHITE], [120, -1030, ROSE], [190, -1024, undefined], [70, -845, undefined]] as const) tree(b, s * x, z, 36, p); }
  settle(b.parts);
}
export const court: Building = {
  id: 'court-of-the-nine-moons', name: 'The Court of the Nine Moons', place: 'seandar', ground: [1510, 2640], sign: null, build,
  says: [
    { what: 'The Empress of Seanchan sits here on the Crystal Throne, in Seandar, the largest city of the Empire.', basis: 'book', src: [{ book: 'TGH', ch: 'glossary' }, { book: 'KoD', ch: 'glossary' }] },
    { what: 'The books never say how the palace looks. Its plan, its size and all its buildings are our invention.', basis: 'guess', why: 'No scene is set there. The novels give its name, its throne and some of its people.' },
    { what: 'Nine gates stand in a line. The moon over each is fuller than the last, and the throne lies behind the full one.', basis: 'guess', why: 'We took the name at its word. What the nine moons are is never told.' },
    { what: 'The throne makes whoever comes near it feel immense awe and wonder. It is a ter’angreal, and only the ruler may use it.', basis: 'book', src: [{ book: 'World', ch: 17 }, { book: 'Companion' }] },
    { what: 'The throne’s shape, of tall blades of crystal, and the nine steps below it.', basis: 'guess', why: 'Only its name and its power are told.' },
    { what: 'S’redit are kept here. Cerandin, who later joins Luca’s show, was one of their handlers.', basis: 'book', src: [{ book: 'TFoH', ch: 24 }] },
    { what: 'The Deathwatch Guards keep the Empress. Some of them are Ogier. Their armor is a green so dark it looks black, and red.', basis: 'book', src: [{ book: 'KoD', ch: 'glossary' }, { book: 'World', ch: 17 }] },
    { what: 'Their barracks stand nearest the gate, in the colors of their armor.', basis: 'guess', why: 'Nothing is said of where they live.' },
    { what: 'Regiments are reviewed in Seandar.', basis: 'book', src: [{ book: 'KoD', ch: 36 }] },
    { what: 'The first court is the ground for it.', basis: 'guess', why: 'Where it happens is not told.' },
    { what: 'The banner is a golden hawk clutching lightning, on white with a blue border.', basis: 'book', src: [{ book: 'KoD', ch: 34 }, { book: 'Companion' }] },
    { what: 'Each court is harder to enter than the one before, and the ruler’s own comes last.', basis: 'history', read: [TOPKAPI], why: 'The Ottoman sultans’ palace in Istanbul was laid out so. In Seanchan everyone has an exact place as well.' },
    { what: 'The Empress’s sons and daughters live apart, each behind a wall.', basis: 'guess', why: 'They contend for the throne, and murder among them is common (Companion, and CoT 4 on the attempts on Tuon’s life).' },
    { what: 'A room without windows serves to train damane.', basis: 'inferred', src: [{ book: 'ToM', ch: 47 }], why: 'There is one in the palace at Ebou Dar when the Empress lives there.' },
    { what: 'Lanterns burn with a steady blue light.', basis: 'inferred', src: [{ book: 'AMoL', ch: 15 }], why: 'Tuon has two such lanterns by her in the gardens at Ebou Dar.' },
    BOOK.screens, BOOK.lacquer, FILL.plates, FILL.rank,
    { what: 'It stands here as it was before the Empress Radhanan and her family were killed, when rioters and looters took the city.', basis: 'book', src: [{ book: 'KoD', ch: 'prologue' }] },
  ],
};
