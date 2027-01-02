// Who is in the inns of Caemlyn and in Lady Shiaine's house. Only Master Gill is a person of the novels. The rooms are in inn-rooms.ts.
import { diners, facing, Q, stools } from '../furniture/setting';
import type { Rooms } from '../rooms';

const MAN = 'andor/guest', WOMAN = 'andor/guest-woman', TRADER = 'andor/merchant', MAID = 'andor/inn-maid', COOK = 'andor/cook', KEEPER = 'andor/innkeeper';

/** `oz` is the middle of the house from front to back. */
export function queensPeople(r: Rooms, oz: number) {
  r.who('common', KEEPER, 'proud', 1, oz + 5.6, facing(-0.3, 1));
  diners(r, 'common', -31, oz + 12.6, Q, [[MAN, 2, 1], [MAN, -2, -1]]); diners(r, 'common', 17, oz + 12.6, Q, [[TRADER, 1.8, 1], [MAN, 1.8, -1]]);
  diners(r, 'common', 31, oz + 12.6, Q, [[MAN, -1, 1], [WOMAN, -1, -1], [MAN, 2, -1]], { hours: 'night' }); diners(r, 'common', -18.5, oz + 12.6, Q, [[WOMAN, 0, 1], [MAN, 0.4, -1]], { hours: 'night' });
  stools(r, 'common', 15, oz + 1.4, 4, [[MAN, 0], [MAN, 1]]);
  r.goes('common', MAID, 'carry', [[3, oz - 1.2, 7], [-5, oz + 7.2], [-24.6, oz + 7.2, 8]]);
  r.who('kitchen', COOK, 'knead', 21, oz - 17.9, 0); r.who('kitchen', COOK, 'stand', 35.4, oz - 14, facing(1, 0.1));
  r.who('library', MAN, 'lean', -48, 11.5, 0, { seat: 1.5 }); // a game of stones, and nobody across the board
}
export function crownsPeople(r: Rooms) {
  for (const [x, z, turn, who] of [[-55.5, 47.6, 0, [[WOMAN, -1.3, 1], [WOMAN, 1.3, -1]]], [-43, 51.5, Q, [[TRADER, 1.3, 1], [WOMAN, -1.3, -1]]]] as const) diners(r, 'common', x, z, turn, who, { chairs: true });
  stools(r, 'common', -28, 47, 5, [[TRADER, 0], [TRADER, 2]], { seats: 4 });
  diners(r, 'common', -2, 63, Q, [[WOMAN, -1.3, 1], [TRADER, -1.3, -1]], { chairs: true, hours: 'night' });
  r.goes('common', MAID, 'carry', [[-37.7, 44.8, 8], [-37.7, 57, 7]]);
  r.who('kitchen', COOK, 'knead', -53, 30.1, 0); r.who('kitchen', COOK, 'stand', -62.4, 33, facing(-1, 0.3));
}
/** Few who sit here would be welcome in the other two. */
export function houndsPeople(r: Rooms) {
  diners(r, 'common', -22.5, 15.4, 0, [[MAN, -2, -1], [MAN, 1.6, -1]]); diners(r, 'common', 4, 20.4, 0, [[MAN, -2, -1], [MAN, 0.6, -1], [MAN, 2, 1]]); diners(r, 'common', -7.5, 11.5, 0, [[MAN, 0, -1], [MAN, 2, 1]], { hours: 'night' });
  stools(r, 'common', 14.5, 20.3, 1, [[MAN, 2]]);
  r.goes('common', MAID, 'carry', [[0.6, 6.6, 7], [-15, 7.4], [-15.2, 17, 8]]);
  r.who('kitchen', COOK, 'knead', 8, -6.5, 0);
}
export function shiainesPeople(r: Rooms) { r.who('kitchen', COOK, 'knead', -2, 0.5, 0); diners(r, 'kitchen', -17, 3.4, 0, [[MAN, -1, 1]], { chairs: true, long: 7, hours: 'night' }); }
