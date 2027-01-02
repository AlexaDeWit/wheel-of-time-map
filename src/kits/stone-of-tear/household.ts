// Who is in the halls of the Stone: Defenders at their posts and off duty, servants in black and gold, lords, cooks, and the Aiel for as
// long as they hold it. Nobody here is a person of the novels. Those who are there for part of the story have a change in
// src/story/changes.ts. Furniture and rooms are in heart.ts, kings-rooms.ts and guest-rooms.ts.
import type { Inside, Rooms } from '../rooms';
import { CARDS, GUESTS, KITCHEN } from './guest-rooms';
import { HALL } from './heart';
import { KINGS } from './kings-rooms';
import { Q } from './stuffs';

/** The turn of somebody who looks along x and z. */
export const facing = (x: number, z: number) => Math.atan2(-x, z);
const DEFENDER = 'tear/defender', OFF = 'tear/off-duty', SERVANT = 'tear/servant', WAITER = 'tear/waiter', MAID = 'tear/maid', LINEN = 'tear/linen-maid', COOK = 'tear/cook', BOY = 'tear/scullion', LORD = 'tear/lord', LADY = 'tear/lady';
/** While Rand lives in the king's rooms, and while the Aiel hold the Stone. */
const RING = 'stone-ring-of-defenders', AIEL = 'stone-held-by-aiel';

export const household: Pick<Inside, 'says' | 'build'> = {
  says: [
    { what: 'Fifty Defenders stand in a ring in the middle of the anteroom and look outwards, every spear at one angle. Six Maidens of the Spear sit behind the columns by the doors, and they are the real guard.', basis: 'book', src: [{ book: 'TSR', ch: 3 }] },
    { what: 'The corridors are never empty. Servants in the black and gold of the Stone pass at every hour, and so do Defenders off duty, bareheaded and with their coats undone.', basis: 'book', src: [{ book: 'TSR', ch: 3 }] },
    { what: 'Two Defenders guard the way into the Heart. Later several stand in the hall itself, until Rand tells them to guard it no more.', basis: 'book', src: [{ book: 'KoD', ch: 21 }, { book: 'TGS', ch: 47 }] },
    { what: 'Who stands at which other corner, and who is at work in the kitchens.', basis: 'guess', why: 'The books say that Defenders have posts all over the Stone, and that it has more servants than Defenders, but not where each of them is.' },
  ],
  build(r) { heartGuard(r); kings(r); corridors(r); guests(r); kitchens(r); },
};

function heartGuard(r: Rooms) {
  for (const s of [-1, 1]) r.who('guard-hall', DEFENDER, 'guard', s * 9.4, 178.4, 0, { when: 'stone-heart-guarded' });
  r.goes('guard-hall', SERVANT, 'walk', [[20, 194.5, 9], [-19, 194.5, 14]], {});
  const at = HALL.open + 1;
  for (const a of [0.6, 2.2, 3.75, 5.3]) r.who('heart', DEFENDER, 'guard', at * Math.sin(a), at * Math.cos(a), facing(-Math.sin(a), -Math.cos(a)), { when: 'stone-defenders-in-the-heart' });
}

function kings(r: Rooms) {
  const { x: X, z: Z } = KINGS, more = { when: RING };
  for (let i = 0; i < 50; i++) { const a = (i / 50) * 2 * Math.PI; r.who('anteroom', DEFENDER, 'guard', X + 21.5 * Math.sin(a), Z + 21.5 * Math.cos(a), -a, more); }
  r.who('anteroom', 'tear/captain', 'proud', X - 31, Z + 5, facing(-1, 0.15), more);
  // Behind the columns on both sides of the doors to the bedchamber.
  for (const s of [-1, 1]) for (const [u, v] of [[14, -53], [18.6, -51.5], [23.4, -56]]) r.who('anteroom', 'aiel/maiden', 'squat', X + s * u, Z + v, facing(-s, 0.55), more);
  for (const s of [-1, 1]) r.who('river-corridor', DEFENDER, 'guard', 146.2, Z + s * 8, facing(-1, 0), more);
}

function corridors(r: Rooms) {
  for (const x of [133.6, 147]) r.who('corridor', DEFENDER, 'guard', x, 186, 0);
  r.goes('corridor', WAITER, 'carry', [[36, 190], [126, 190, 6]]);
  r.goes('corridor', LINEN, 'carry', [[140, 188, 8], [30, 188, 5]], { hours: 'day' });
  r.goes('corridor', OFF, 'walk', [[124, 192.4], [66, 192.4, 20], [30, 192.4]]);
  r.who('corridor', LORD, 'talk', 84, 197.2, facing(1, -0.35)); r.who('corridor', LORD, 'listen', 87.4, 196.2, facing(-1, 0.3)); r.who('corridor', SERVANT, 'stand', 80, 198.4, facing(0.3, -1));
  r.goes('river-corridor', MAID, 'walk', [[137.4, 176], [137.4, 88.5], [139, 78], [137.4, 66], [137.4, -108, 12]]);
  r.goes('river-corridor', SERVANT, 'walk', [[142.6, -112, 9], [142.6, 172, 6]]);
  r.goes('river-corridor', 'aiel/maiden', 'walk', [[140, 20], [140, 168, 10]], { when: AIEL });
  r.who('river-corridor', LADY, 'stand', 135.2, 42, facing(1, 0.1)); r.who('river-corridor', MAID, 'stand', 134.8, 45.6, facing(1, -0.3));
}

function guests(r: Rooms) {
  const game = { when: 'stone-card-game' };
  // One chair is empty: it is Mat's.
  CARDS.seats.slice(0, 5).forEach((t) => r.who('card-room', LORD, 'lean', CARDS.x + CARDS.r * Math.sin(t), CARDS.z - CARDS.r * Math.cos(t), t, { seat: 1.56, ...game }));
  r.who('card-room', 'tear/lords-man', 'hold', 383.6, 133.6, facing(1, 0.6), game); r.who('card-room', 'tear/lords-man', 'hold', 400.6, 146, facing(-1, -0.7), game);
  r.goes('guest-corridor', MAID, 'walk', [[367.6, 185, 10], [367.6, 101, 15]], { hours: 'day' });
  r.goes('guest-corridor', WAITER, 'carry', [[369, 141, 12], [369, 182], [357, 181.4], [182, 181.4, 5]]);
  r.who('guest-corridor', 'aiel/warrior', 'squat', 364, 148.5, -Q, { when: AIEL });
  r.goes('long-corridor', SERVANT, 'walk', [[181, 176.6, 4], [354, 176.6, 7]]);
  r.goes('long-corridor', OFF, 'walk', [[300, 179.4, 4], [200, 179.4, 9]], { hours: 'night' });
  for (const z of [173.4, 184.6]) r.who('long-corridor', DEFENDER, 'guard', 356.6, z, Q);
  r.who('gilded-room', MAID, 'stand', 388, 176, facing(0.5, 1), { hours: 'day' });
  if (GUESTS > KITCHEN) throw new Error('The stair goes down past the kitchens');
}

function kitchens(r: Rooms) {
  for (const [x, z, t] of [[90.4, 177.7, 0], [103, 177.7, 0], [118.6, 177.7, 0], [93.6, 192.6, Math.PI], [106.6, 192.6, Math.PI], [118, 192.6, Math.PI]] as const) r.who('kitchen', COOK, 'knead', x, z, t);
  r.who('kitchen', COOK, 'stand', 73.4, 185, Q); r.who('kitchen', COOK, 'talk', 107.6, 197.6, facing(-0.6, 1));
  r.who('kitchen', BOY, 'knead', 136.4, 169.8, Math.PI); r.who('kitchen', BOY, 'squat', 76.4, 193, facing(-1, -0.6));
  r.goes('kitchen', BOY, 'carry', [[124.8, 170.4, 9], [124.8, 185.1], [78.4, 185.1, 7]]);
  r.goes('kitchen', WAITER, 'carry', [[112, 185.1, 10], [127, 185.1], [143.8, 192], [143.8, 196.6], [146, 196.6]], { hours: 'day' });
  for (const [x, z, t] of [[77.9, 136.5, -Q], [83.1, 139, Q], [83.1, 142.4, Q], [92.9, 136, -Q], [98.1, 148.6, Q], [92.9, 152, -Q]] as const) r.who('servants-hall', x === 83.1 ? SERVANT : MAID, 'lean', x, z, t, { seat: 1.5 });
}
