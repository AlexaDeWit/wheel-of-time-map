// Who is in the rooms of the White Tower: sisters, Accepted, novices, Warders, servants and those who come to ask for something. Nobody here
// is a person of the novels, so the Amyrlin, her Keeper and the Mistress of Novices are always out. Who is there for part of the story
// only has a change in src/story/changes.ts. The rooms and their furniture are in tower-rooms.ts.
import type { Dye } from '../../people/dyes';
import type { FigureMore, Inside, Rooms } from '../rooms';
import { book } from './build';
import { SHAFT } from './tower-parts';

const Q = Math.PI / 2, HIGH = 40, MID = 30, HALL = SHAFT.base;
/** The turn of somebody who looks along x and z. */
const facing = (x: number, z: number) => Math.atan2(-x, z);
const SISTER = 'white-tower/aes-sedai', SHAWL = 'tar-valon/sister', ACCEPTED = 'tar-valon/accepted', NOVICE = 'tar-valon/novice', OLD = 'white-tower/old-novice', ERRAND = 'white-tower/novice-tray', WARDER = 'white-tower/gaidin', GUARD = 'tar-valon/tower-guard',
  MAID = 'white-tower/maid', TRAY = 'white-tower/tray-maid', LINEN = 'white-tower/linen-maid', SWEEP = 'white-tower/sweeper', MAN = 'white-tower/serving-man', GAFFER = 'white-tower/old-servant', COOK = 'white-tower/cook', BOY = 'white-tower/scullion';
/** The quiet years; the Tower divided; joined again. `FULL` is all of that, until most of them leave for Merrilor. */
const ONCE = { when: 'tower-without-shawls' }, SPLIT = { when: 'tower-divided' }, MENDED = { when: 'tower-mended' }, FULL = { when: 'tower-full' }, ASKING = { when: 'tower-petitioners', hours: 'day' } as const;
/** In her shawl, with a fringe in the color of her Ajah. */
const of = (f: Dye, more: FigureMore): FigureMore => ({ ...more, dyes: { f } });
/** Two or more who stand together, round a point. */
const ring = (r: Rooms, room: string, x: number, z: number, looks: readonly string[], more: FigureMore | ((i: number) => FigureMore), from = 0, wide = 1.9) => looks.forEach((look, i) => { const a = from + (i / looks.length) * 2 * Math.PI; r.who(room, look, i ? 'listen' : 'talk', x + wide * Math.sin(a), z + wide * Math.cos(a), facing(-Math.sin(a), -Math.cos(a)), typeof more === 'function' ? more(i) : more); });

export const household: Pick<Inside, 'says' | 'build'> = {
  says: [
    { what: 'In quiet years anybody may come to the entrance hall and ask for help. Accepted in banded dresses go round and hear them, and now and then a novice takes one of them further in.', basis: 'book', src: book('TSR', 1) },
    { what: 'Most sisters go about the Tower without their shawls. After the split none of them leaves her Ajah’s quarters without one, and Warders with swords walk behind them.', basis: 'book', src: book('TSR', 1, ['CoT', 'prologue'], ['KoD', 24]) },
    { what: 'Servants have the white Flame of Tar Valon on the breast. They hurry through the corridors with trays, mops and armfuls of linen.', basis: 'book', src: book('TSR', 1, ['TDR', 13], ['CoT', 21]) },
    { what: 'Two sisters and a Warder watch Leane Sharif’s cell.', basis: 'book', src: book('KoD', 24) },
    { what: 'When the Hall raises Egwene, only eleven Sitters are there. No Red is among them, and the Greens, Yellows, Whites and Grays lack one each.', basis: 'book', src: book('TGS', 46) },
    { what: 'Two soldiers of the Tower Guard stand at the doors of the Hall.', basis: 'inferred', src: book('ToM', 3), why: 'The book has guards there late in the story. We let them stand there from the beginning.' },
    { what: 'Once the Tower is whole again there are gray heads among the novices.', basis: 'inferred', src: book('TGS', 18), why: 'Egwene opened the novice book to women of every age, and hers come to the Tower with her.' },
    { what: 'Who is in which room at which hour.', basis: 'guess', why: 'We put people where the books show others like them. There would be many more at a meal, or in the kitchen before one.' },
  ],
  build(r) { entrance(r); west(r); council(r); ramp(r); amyrlin(r); accepted(r); novices(r); kitchens(r); below(r); },
};

function entrance(r: Rooms) {
  const room = 'great-hall';
  for (const s of [-1, 1]) r.who(room, GUARD, 'guard', s * 14, 122, 0);
  // Those who have come to ask for something.
  const people: readonly (readonly [string, 'talk' | 'stand' | 'listen', number, number, number, number])[] = [
    ['andor/farmer', 'stand', -11, 113, 1, 0.1], ['andor/bonnet', 'stand', -11.4, 110, 1, 0.3], ['cairhien/townswoman', 'stand', 12, 116, -1, 0], ['tar-valon/old-woman', 'stand', 13, 96, -1, 0.2], ['tar-valon/child', 'stand', 14.2, 93.4, -1, 0.4],
    ['andor/merchant', 'stand', 9.6, 104, -1, -0.4], ['tar-valon/townswoman', 'talk', -14, 97, 0.9, -1], ['murandy/farmwife', 'listen', -12.4, 94.6, -0.5, 1], ['tar-valon/townsman', 'stand', -19, 107, 1, 0.2],
  ];
  for (const [look, does, x, z, u, v] of people) r.who(room, look, does, x, z, facing(u, v), ASKING);
  r.who(room, ACCEPTED, 'listen', -8.2, 111.6, facing(-1, 0), ASKING); r.who(room, ACCEPTED, 'talk', 6.8, 102.8, facing(1, 0.45), ASKING);
  r.goes(room, ACCEPTED, 'walk', [[2.6, 117, 16], [2.6, 98], [10, 93, 20]], ASKING);
  // A novice shows one of them the way.
  r.goes(room, NOVICE, 'walk', [[-5.2, 118, 18], [-5.2, 48, 3], [-1, 48], [-1, 118]], { ...ASKING, round: true }).follows('murandy/townswoman', 'walk', 5, 0);
  // Sisters look in from behind the columns.
  r.who(room, SISTER, 'stand', 26.4, 108, facing(-1, 0.2), ONCE); ring(r, room, -26.8, 111.6, [SISTER, SISTER], ONCE, 0, 1.5);
  r.goes(room, SISTER, 'walk', [[16, 42, 4], [16, 124], [0, 128]], ONCE);
  for (const [i, f] of (['yellow', 'yellow', 'yellow'] as const).entries()) r.who(room, SHAWL, i ? 'listen' : 'talk', -15.6 + [0, 2.6, 1][i], 58 + [0, 0.6, 2.9][i], facing([1, -1, 0][i], [0.5, 0.3, -1][i]), of(f, SPLIT)); r.who(room, WARDER, 'guard', -18, 63, facing(0.4, 1), SPLIT);
  ring(r, room, -12, 104, [SHAWL, SHAWL, SHAWL], (i) => of((['blue', 'green', 'gray'] as const)[i], MENDED)); ring(r, room, 13, 104, [NOVICE, OLD, NOVICE], MENDED, 1);
  r.who(room, SWEEP, 'hoe', 11, 72, facing(0.3, 1)); r.goes(room, MAN, 'walk', [[18.4, 121, 8], [18.4, 48], [9, 44, 5]]); r.goes(room, MAID, 'walk', [[-10, 60, 10], [-10, 76], [-24.6, 78.4], [-31, 81.4], [-60, 83.8, 4]], FULL);
}

function west(r: Rooms) {
  const room = 'west-corridor';
  r.goes(room, TRAY, 'carry', [[-36, 89.6, 6], [-130, 89.6, 9]]); r.goes(room, MAN, 'walk', [[-300, 79.8, 9], [-100, 79.8, 12]]);
  r.goes(room, SISTER, 'walk', [[-58, 81.8], [-240, 81.8, 9], [-240, 87.4], [-58, 87.4, 6]], { ...ONCE, round: true }).follows(SISTER, 'walk', 0, 2.3);
  r.who(room, SISTER, 'stand', -181, 90.6, Math.PI, ONCE); r.who(room, SWEEP, 'hoe', -222, 90.6, facing(-1, -0.3), FULL);
  r.goes(room, WARDER, 'walk', [[-60, 85.6, 5], [-104, 85.6]], ONCE);
  // One Ajah at a time, and swords behind it.
  r.goes(room, SHAWL, 'walk', [[-58, 81.8], [-240, 81.8, 9], [-240, 87.4], [-58, 87.4, 6]], { ...of('green', SPLIT), round: true }).follows(SHAWL, 'walk', 0, 2.3, { dyes: { f: 'green' } }).follows(WARDER, 'walk', 6, 0).follows(WARDER, 'walk', 6.6, 2.3);
  r.goes(room, SHAWL, 'walk', [[-58, 81.8], [-240, 81.8, 9], [-240, 87.4], [-58, 87.4, 6]], { ...of('blue', MENDED), round: true }).follows(SHAWL, 'walk', 0, 2.3, { dyes: { f: 'yellow' } }).follows(WARDER, 'walk', 6, 0);
  r.who(room, ACCEPTED, 'talk', -137, 90, facing(-1, -0.2), FULL); r.who(room, ACCEPTED, 'listen', -140, 89.8, facing(1, 0.2), FULL);
  // Before the Hall.
  const lobby = 'lobby';
  for (const s of [-1, 1]) r.who(lobby, GUARD, 'guard', -351.6, s * 9.4, facing(1, 0));
  ring(r, lobby, -336, 22, [SISTER, SISTER], ONCE, 0.5, 1.5); r.who(lobby, SISTER, 'sit', -328.6, 8, Q, { ...ONCE, seat: 1.5 });
  // They keep to their own, and watch the others.
  for (const [f, x, z, turn] of [['white', -348, 25, 0.4], ['gray', -334, 30, 1.3], ['brown', -347, 46, 2], ['yellow', -333.6, 52, 0.1]] as const) ring(r, lobby, x, z, [SHAWL, SHAWL, SHAWL], of(f, MENDED), turn);
  ring(r, lobby, -334, 34, [SHAWL, SHAWL, SHAWL], of('brown', SPLIT), 0.7); ring(r, lobby, -348, 52, [SHAWL, SHAWL], of('red', SPLIT), 0.3, 1.5); r.who(lobby, WARDER, 'stand', -330.4, 39.6, facing(-1, 0.6), SPLIT);
  r.goes(lobby, MAID, 'walk', [[-341, 82, 6], [-341, -14, 11]]);
}

function council(r: Rooms) {
  const room = 'council', X = -400;
  // The day on which the Hall raises Egwene: who has a chair is as in council() of tower-rooms.ts.
  for (const [f, at, chairs] of [['green', 40, [-1, 0]], ['yellow', 84, [0, 1]], ['white', -40, [-1, 1]], ['gray', -84, [0, 1]], ['brown', -128, [-1, 0, 1]]] as const) for (const j of chairs) { const a = ((at + j * 7.6) * Math.PI) / 180; r.who(room, SHAWL, 'sit', X + 37 * Math.cos(a), 37 * Math.sin(a), a + Q, { ...of(f, { when: 'tower-hall-sits' }), seat: 2.68 }); }
  ring(r, room, X - 12, 9, [SISTER, SISTER], ONCE, 0.8, 1.5); r.who(room, GAFFER, 'stand', X + 7, -16, facing(-1, 0.2), ONCE);
  ring(r, room, X - 20, 4, [SHAWL, SHAWL, SHAWL], (i) => of((['red', 'brown', 'blue'] as const)[i], MENDED), 0.4);
}

/** Up and down the ramp, with two lanes each way. */
function ramp(r: Rooms) {
  const room = 'ramp', lane = (d: number, n: number, from = 0): [number, number][] => Array.from({ length: n }, (_, i): [number, number] => [[-d, -d], [d, -d], [d, d], [-d, d]][(i + from) % 4] as [number, number]);
  const ends = (way: [number, number][], rest: number) => way.map(([x, z], i): [number, number, number?] => (i === 0 || i === way.length - 1 ? [x, z, rest] : [x, z]));
  r.goes(room, LINEN, 'carry', ends(lane(29.4, 9), 8)); r.goes(room, MAN, 'walk', ends(lane(25, 6, 3), 12), { y: HALL }); r.goes(room, TRAY, 'carry', ends(lane(23.4, 5), 10));
  r.goes(room, NOVICE, 'walk', ends(lane(27.4, 4, 3), 9), { ...FULL, y: HALL });
  r.goes(room, SISTER, 'walk', ends(lane(27.4, 6, 3), 15), { ...ONCE, y: HALL }); r.goes(room, WARDER, 'walk', ends(lane(23.2, 5), 6), { ...ONCE, y: 20 }); r.goes(room, ACCEPTED, 'walk', ends(lane(25.4, 3, 2), 20), { ...FULL, y: MID });
  // Of one Ajah while the Tower is divided, and of two when it isn't any more.
  for (const [more, f, g] of [[SPLIT, 'red', 'red'], [MENDED, 'green', 'white']] as const) { r.goes(room, SHAWL, 'walk', ends(lane(28.6, 6, 3), 9), { ...of(f, more), y: HALL }); r.goes(room, SHAWL, 'walk', ends(lane(26, 4, 1), 14), { ...of(g, more), y: 25 }); }
}

function amyrlin(r: Rooms) {
  const room = 'high-corridor', rooms = { when: 'tower-amyrlins-rooms' };
  r.goes(room, TRAY, 'carry', [[-38, -32.5, 5], [-202, -32.5, 9]]); r.goes(room, ERRAND, 'carry', [[-198, -23.3, 7], [-42, -23.3, 4]], FULL);
  // Two Warders side by side, as in The Dragon Reborn.
  r.goes(room, WARDER, 'walk', [[-46, -30.2], [-186, -30.2, 6], [-186, -25.6], [-46, -25.6, 9]], { ...ONCE, round: true }).follows(WARDER, 'walk', 0, 2.1);
  r.goes(room, SHAWL, 'walk', [[-46, -30.2], [-186, -30.2, 6], [-186, -25.6], [-46, -25.6, 9]], { ...of('red', SPLIT), round: true }).follows(SHAWL, 'walk', 0, 2.1, { dyes: { f: 'red' } });
  r.goes(room, SHAWL, 'walk', [[-46, -30.2], [-186, -30.2, 6], [-186, -25.6], [-46, -25.6, 9]], { ...of('gray', MENDED), round: true }).follows(SHAWL, 'walk', 0, 2.1, { dyes: { f: 'blue' } });
  r.who(room, SISTER, 'stand', -121, -21.5, Math.PI, ONCE); r.who(room, SWEEP, 'hoe', -85, -34, facing(1, 0.2), rooms);
  // Waiting for the Amyrlin.
  const wait = { ...rooms, hours: 'day' } as const;
  r.who('keeper', ACCEPTED, 'stand', -184.4, -47, facing(-1, 0.1), rooms); r.who('keeper', SISTER, 'sit', -211.4, -43, -Q, { ...wait, seat: 1.5 }); r.who('keeper', SISTER, 'stand', -207.4, -40, facing(1, -0.5), wait);
  r.who('bedroom', LINEN, 'hold', -133.4, -72, facing(1, -0.4), wait); r.who('sitting', MAID, 'stand', -181, -66, facing(1, 0), wait);
}

function accepted(r: Rooms) {
  const room = 'accepted', y = HIGH + 0.7;
  r.goes(room, ACCEPTED, 'walk', [[-213.6, -25.4, 7], [-213.6, 27.4], [-312, 27.4, 10]], { ...FULL, y }); r.goes(room, ACCEPTED, 'walk', [[-262, -27, 14], [-316.4, -27], [-316.4, 24, 12]], { y });
  r.who(room, ACCEPTED, 'talk', -230, -26.9, facing(-1, 0.2), { ...FULL, y }); r.who(room, ACCEPTED, 'listen', -233, -27.2, facing(1, -0.2), { ...FULL, y });
  r.who(room, ACCEPTED, 'sit', -274, 2, -274, { ...FULL, seat: 1.6 }); r.who(room, ACCEPTED, 'stand', -270, 5, facing(-1, -0.6), FULL); r.goes(room, MAN, 'walk', [[-240, 22, 11], [-300, 22, 15]], { hours: 'day' });
  // Their rooms.
  r.who('accepted-1', ACCEPTED, 'sit', -275.8, -34, Math.PI + 0.8, { ...FULL, seat: 1.25 }); r.who('accepted-3', ACCEPTED, 'stand', -268, 36, facing(1, 0.2), FULL);
}

function novices(r: Rooms) {
  const room = 'novices-corridor', y = MID + 0.7;
  // An Accepted with the girls of her class behind her, and later a grandmother with hers.
  const class_ = (first: string, rest: readonly string[], more: FigureMore) => { r.goes(room, first, 'walk', [[60, 25.4], [196, 25.4, 7], [196, 31], [60, 31, 9]], { ...more, round: true }); rest.forEach((look, i) => r.follows(look, 'walk', 4.4 * (i + 1), 0)); };
  class_(ACCEPTED, [NOVICE, NOVICE, NOVICE], ONCE); class_(ACCEPTED, [NOVICE, NOVICE], SPLIT); class_(OLD, [NOVICE, NOVICE, OLD, NOVICE], MENDED);
  r.goes(room, LINEN, 'carry', [[44, 33.6, 8], [146, 33.6, 10]]); r.who(room, NOVICE, 'stand', 163.6, 34.4, facing(-1, -0.6), FULL); r.goes(room, NOVICE, 'walk', [[40, 28.2, 9], [206, 28.2]], FULL);
  // One of them is in trouble.
  r.who('mistress', NOVICE, 'stand', 154.2, 43.6, facing(0.35, 1), FULL);
  const court = 'novices', hall = { y };
  r.goes(court, NOVICE, 'walk', [[213.6, 23, 6], [213.6, 27.4], [300, 27.4, 8]], { ...FULL, ...hall }); r.goes(court, MAID, 'walk', [[213.4, -12], [213.4, -27.2], [312, -27.2, 12]], hall);
  r.who(court, NOVICE, 'squat', 316.4, 4, facing(0.2, 1), { ...FULL, ...hall });
  for (const [x, z, t] of [[238.8, -6, 0], [241.4, -6, 0], [290.6, 6, Math.PI]] as const) r.who(court, NOVICE, 'sit', x, z, t, { ...FULL, seat: 1.6 });
  r.who(court, ACCEPTED, 'talk', 240, -1.4, Math.PI, FULL); r.who(court, OLD, 'sit', 288.4, 6, Math.PI, { ...MENDED, seat: 1.6 }); ring(r, court, 280, -14, [NOVICE, NOVICE, NOVICE], FULL, 0.4);
  r.who('novice-1', NOVICE, 'sit', 243.4, -35.7, Q, { ...FULL, seat: 1.5 }); r.who('novice-3', OLD, 'stand', 289, 35, Math.PI, MENDED);
}

function kitchens(r: Rooms) {
  const room = 'kitchen', day = { hours: 'day' } as const;
  r.goes('kitchen-way', TRAY, 'carry', [[-22, -46, 7], [118, -46, 5]]); r.goes('kitchen-way', ERRAND, 'carry', [[112, -39.6, 9], [-16, -39.6, 5]], FULL); r.who('kitchen-way', BOY, 'stand', 61, -48.6, 0);
  for (const [look, x, z, t] of [[COOK, 145, -76.3, 0], [COOK, 150, -69.7, Math.PI], [COOK, 164, -58.3, 0], [COOK, 170, -51.7, Math.PI], [COOK, 186, -76.3, 0], [COOK, 183, -51.7, Math.PI], [BOY, 189.6, -58.3, 0], [COOK, 167, -41.3, 0], [NOVICE, 188, -34.7, Math.PI], [NOVICE, 145, -41.3, 0]] as const) r.who(room, look, 'knead', x, z, t, look === NOVICE ? FULL : {});
  r.who(room, COOK, 'stand', 131.4, -79, facing(-1, 0)); r.who(room, COOK, 'stand', 202.6, -56, facing(1, 0)); r.who(room, COOK, 'talk', 176.6, -80, facing(-1, 0.3)); r.who(room, MAID, 'listen', 173.4, -79, facing(1, -0.3)); r.who(room, BOY, 'squat', 202, -71, facing(1, -0.4));
  r.goes(room, BOY, 'carry', [[157.4, -86, 9], [157.4, -47.4], [134, -47.4, 7]]); r.goes(room, ERRAND, 'carry', [[176.6, -60, 9], [176.6, -46.6], [176.6, -28.6], [153, -28.6], [153, -12.6], [160, -12], [160, 60, 8]], FULL);
  r.goes('dining', TRAY, 'carry', [[172, 80, 9], [172, 1.7], [208.6, 1.7, 3]], day);
  // At table. They come by turns, and never all at once.
  const at = (x: number, j: number, u: number, side: 1 | -1, look: string, more: FigureMore) => r.who('dining', look, u > 0 ? 'lean' : 'sit', x + u, -5 + j * 13.4 + side * 2.7, side > 0 ? Math.PI : 0, { ...more, ...day, seat: 1.5 });
  for (const [x, j, seats] of [[149.5, 2, [-3.2, -1.4, 1.5, 3.2]], [184.5, 3, [-3, -1.3, 1.4]], [134, 4, [-1.5, 1.3, 3.2]], [184.5, 5, [-3.2, 2.3]]] as const) for (const u of seats) { at(x, j, u, 1, NOVICE, FULL); if (u !== 1.4) at(x, j, -u, -1, NOVICE, FULL); }
  for (const u of [-3, 1.3]) at(200, 2, u, 1, ACCEPTED, FULL); at(200, 2, 1.5, -1, ACCEPTED, FULL);
  for (const [u, look] of [[-3.1, OLD], [-1.3, NOVICE], [1.5, OLD], [3.2, NOVICE]] as const) at(149.5, 4, u, 1, look, MENDED);
}

function below(r: Rooms) {
  r.goes('stores', MAN, 'walk', [[-40, -27, 7], [-112, -25.4, 16]], { hours: 'day' }); r.who('stores', BOY, 'squat', -56, -55.6, facing(0, -1));
  const watch = { when: 'tower-cell-watched' };
  for (const [x, does] of [[17.4, 'talk'], [20.6, 'sit']] as const) r.who('cells', SHAWL, does, x, -36.2, Math.PI, { ...of('brown', watch), seat: 1.5 });
  r.who('cells', WARDER, 'stand', 26.6, -38, facing(-0.5, -1), watch);
}
