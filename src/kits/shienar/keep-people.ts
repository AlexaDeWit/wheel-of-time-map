// Who is in the keep of Fal Dara: soldiers on guard and off duty, servants in black and gold, the ladies who keep watch over the women's
// apartments, and the Amyrlin's sisters for as long as they are guests. Nobody here is a person of the novels. Those who are there for part
// of the story only have a change in src/story/changes.ts. The rooms and their furniture are in keep-rooms.ts.
import type { Dye } from '../../people/dyes';
import type { FigureMore, Inside, Rooms } from '../rooms';

const Q = Math.PI / 2, LOW = 31.1;
/** The turn of somebody who looks along x and z. */
const facing = (x: number, z: number) => Math.atan2(-x, z);
const GUARD = 'shienar/soldier', HELMED = 'shienar/helmed', OFF = 'fal-dara-keep/warrior', LADY = 'fal-dara-keep/lady', MAID = 'fal-dara-keep/maid', TRAY = 'fal-dara-keep/tray-maid', LINEN = 'fal-dara-keep/linen-maid', MAN = 'fal-dara-keep/serving-man', GAFFER = 'fal-dara-keep/old-servant',
  DICER = 'fal-dara-keep/dicer', CARRIER = 'shienar/menial', COOK = 'fal-dara-keep/cook', BOY = 'fal-dara-keep/scullion', SHAWL = 'tar-valon/sister', WARDER = 'white-tower/gaidin';
/** Until the city is given up; the soldiers who ride to Tarwin's Gap; the Amyrlin's visit; while there is somebody to guard below. */
const HOME = { when: 'keep-lived-in' }, RIDERS = { when: 'keep-riders' }, VISIT = { when: 'keep-amyrlins-visit' }, CELLS = { when: 'keep-cells-guarded' };
const of = (f: Dye, more: FigureMore = {}): FigureMore => ({ ...VISIT, ...more, dyes: { f } });

export const garrison: Pick<Inside, 'says' | 'build'> = {
  says: [
    { what: 'Servants in black and gold dart about the halls, and so do dark-eyed warriors with shaved heads and a topknot.', basis: 'book', src: [{ book: 'TGH', ch: 2 }] },
    { what: 'Ladies and serving women take turns to keep watch at the entrance to the women’s apartments. They do their accounts there, or knit, and no man gets past without an invitation.', basis: 'book', src: [{ book: 'TGH', ch: 3 }, { book: 'TGH', ch: 8 }] },
    { what: 'In a storeroom menials in leather jerkins sit in half a circle and throw three dice.', basis: 'book', src: [{ book: 'TGH', ch: 3 }] },
    { what: 'Two soldiers guard the cells, until the night of the raid.', basis: 'book', src: [{ book: 'TGH', ch: 3 }, { book: 'TGH', ch: 6 }] },
    { what: 'While the Amyrlin is a guest here, sisters in their shawls fill the women’s apartments.', basis: 'book', src: [{ book: 'TGH', ch: 4 }, { book: 'TGH', ch: 6 }] },
    { what: 'Who stands at which other door, and who is at work in the kitchen and the infirmary.', basis: 'guess', why: 'The books say how busy the keep is, but not where everybody is.' },
  ],
  build(r) { hall(r); men(r); court(r); below(r); women(r); },
};

function hall(r: Rooms) {
  const room = 'hall';
  for (const s of [-1, 1]) { r.who(room, GUARD, 'guard', s * 9.6, 27.6, Math.PI, HOME); r.who(room, HELMED, 'guard', s * 22.4, 6.4, 0, RIDERS); }
  r.goes(room, TRAY, 'carry', [[30.2, -27.4], [30.2, 9], [16, 13, 6], [-22, 13], [-30.2, 9], [-30.2, -27.4, 5]], HOME);
  r.goes(room, OFF, 'walk', [[3, 24, 9], [3, -20], [3, -26.4], [38.6, -26.4], [38.6, 4, 8]], { ...RIDERS, y: LOW });
  r.goes(room, MAN, 'walk', [[-6, 9, 7], [-6, -20], [-6, -27], [-54, -27, 9]], HOME);
  r.who(room, OFF, 'talk', -20.4, 20, facing(-1, -0.4), RIDERS); r.who(room, OFF, 'listen', -23.6, 18.4, facing(1, 0.5), RIDERS); r.who(room, GAFFER, 'stand', 20, 22.6, facing(-1, 0.3), HOME);
  r.who(room, WARDER, 'talk', 20.6, 16.4, facing(1, -0.2), VISIT); r.who(room, WARDER, 'stand', 24, 15.6, facing(-1, 0.3), VISIT);
}

function men(r: Rooms) {
  const room = 'men';
  r.goes(room, LINEN, 'carry', [[93, -29.6, 6], [-92, -29.6, 9]], HOME); r.goes(room, MAID, 'walk', [[62, -26.6, 8], [91, -26.6, 9]], HOME);
  r.who(room, OFF, 'talk', 36, -32.2, facing(1, 0.1), RIDERS); r.who(room, OFF, 'listen', 39.2, -32, facing(-1, 0), RIDERS);
  for (const s of [-1, 1]) r.who(room, GUARD, 'guard', s * 7.4, -32.6, 0, HOME);
  // At the Lord's door, and at his table.
  r.who('east', GUARD, 'guard', 44, 14.4, Q, HOME); r.goes('east', TRAY, 'carry', [[42.6, -27], [42.6, -14], [49, -13.6], [90, -13.6, 12]], HOME);
  r.who('dining', MAID, 'stand', 70, -1.4, Math.PI, HOME); r.who('dining', TRAY, 'hold', 60, -1.4, Math.PI, HOME); r.who('study', OFF, 'stand', 60.6, 17.4, facing(1, 0.1), RIDERS);
  r.who('guest', LINEN, 'hold', 23.4, -40.4, facing(1, 0), { ...HOME, hours: 'day' });
  const sleep = 'warriors';
  for (const s of [-1, 1]) r.who(sleep, OFF, 'lean', -70 + s * 3.1, -7.6, s * Q, { ...RIDERS, seat: 1.5 });
  r.who(sleep, OFF, 'stand', -70.4, -3.4, Math.PI, RIDERS); r.who(sleep, OFF, 'sit', -84, -11.4, 0.4, { ...RIDERS, seat: 1.5 }); r.who(sleep, OFF, 'talk', -83.4, -7.4, facing(-0.3, -1), RIDERS);
  r.who('infirmary', 'shienar/woman', 'knead', -77, 25.2, 0, HOME); r.who('infirmary', MAID, 'stand', -59, 27.4, 0, HOME); r.goes('infirmary', LINEN, 'carry', [[-50, 19, 9], [-88, 19, 12]], HOME);
}

function court(r: Rooms) {
  r.goes('low', CARRIER, 'shoulder', [[10, -45, 9], [10, -31.2], [-62, -31.2], [-62, -12, 9]], HOME); r.goes('low', MAID, 'walk', [[62, -26.4], [-14, -26.4, 6]], HOME); r.who('low', GUARD, 'guard', 6.4, -24.4, Math.PI, HOME);
  r.who('baths', LINEN, 'hold', 66.6, -14, 0, HOME); r.goes('baths', MAN, 'walk', [[66.6, 24, 14], [66.6, -9, 8]], HOME);
  const room = 'kitchen';
  for (const [x, z] of [[-78, 7.2], [-73.6, 7.2], [-61, 7.2], [-74, 19.2], [-63, 19.2]] as const) r.who(room, COOK, 'knead', x, z, Math.PI, HOME);
  r.who(room, COOK, 'stand', -90, 14, facing(-1, 0), HOME); r.who(room, COOK, 'talk', -52, -14, facing(1, 0.3), HOME); r.who(room, MAN, 'stand', -48.8, -13, facing(-1, -0.2), HOME); r.who(room, BOY, 'squat', -84, 24, facing(-0.4, 1), HOME);
  r.goes(room, BOY, 'carry', [[-45, 20, 9], [-54, 20], [-54, -4], [-69, -4], [-69, 22.6, 8]], HOME); r.goes(room, TRAY, 'carry', [[-50, 8, 9], [-50, -8], [-62, -17], [-62, -26.2], [-96, -26.2, 4]], HOME);
}

function below(r: Rooms) {
  r.goes('stores', CARRIER, 'shoulder', [[-60, -40.4, 6], [-80, -40.4], [-80, -33.6], [-76, -30, 14]], HOME);
  // Three dice and half a circle of men, as on the day the Amyrlin came.
  for (const [x, z] of [[-85.4, -27.4], [-79, -27], [-82.6, -22.8]] as const) r.who('grain', DICER, 'lean', x, z, facing(-82 - x, -26 - z), { ...HOME, seat: 1.2 });
  r.who('grain', DICER, 'squat', -79.2, -23.4, facing(-1, -0.9), HOME); r.who('grain', DICER, 'squat', -86.6, -24, facing(1, -0.4), HOME);
  r.who('guards', GUARD, 'guard', -144.2, -120.6, 0, CELLS); r.who('guards', OFF, 'lean', -154.7, -113.4, Q, { ...CELLS, seat: 1.5 });
}

function women(r: Rooms) {
  r.goes('way', MAID, 'walk', [[-80, -40, 5], [-80, -68.6], [-112, -68.6], [-146, -68.6], [-178, -69, 8]], { ...HOME, y: 44 });
  const gate = 'women';
  for (const x of [-161.4, -177.2]) r.who(gate, LADY, 'lean', x, -77.6, 0, { ...HOME, seat: 1.5 }); r.who(gate, MAID, 'sit', -158.6, -77.6, 0, { ...HOME, seat: 1.5 });
  r.who(gate, LADY, 'talk', -160, -61.6, facing(-1, -0.5), HOME); r.who(gate, LADY, 'listen', -163.2, -62.6, facing(1, 0.4), HOME);
  const room = 'women-corridor';
  r.goes(room, LINEN, 'carry', [[-190.4, -50, 6], [-190.4, -184, 9]], HOME); r.goes(room, LADY, 'walk', [[-196, -116, 8], [-196, -182, 8]], HOME);
  r.who(room, SHAWL, 'talk', -196.4, -88, facing(0.2, -1), of('green')); r.who(room, SHAWL, 'listen', -195.8, -91.2, facing(-0.2, 1), of('green')); r.who(room, SHAWL, 'stand', -196.8, -61, facing(1, -0.3), of('blue'));
  // They read to one another by the fire.
  const hearth = 'amalisa';
  for (const [x, z, turn, does] of [[-176.5, -101, Math.PI - 0.6, 'sit'], [-163.5, -101, Math.PI + 0.6, 'sit'], [-178.5, -94.5, Math.PI - 1.3, 'lean'], [-161, -94.5, Math.PI + 1.3, 'talk']] as const) r.who(hearth, LADY, does, x, z, turn, { ...HOME, seat: 1.9 });
  r.who(hearth, TRAY, 'hold', -182.4, -100, facing(1, -0.1), HOME);
  r.who('anteroom', SHAWL, 'sit', -166, -117, 2.6, of('brown', { seat: 1.7 })); r.who('anteroom', SHAWL, 'sit', -182, -135, 0.9, of('red', { seat: 1.7 })); r.who('anteroom', SHAWL, 'stand', -174, -122, facing(1, 0.6), of('yellow'));
  r.who('amyrlin', SHAWL, 'stand', -161.4, -150, facing(-1, -0.4), of('blue')); r.who('amyrlin', MAID, 'stand', -181, -156, facing(1, -0.4), HOME);
}
