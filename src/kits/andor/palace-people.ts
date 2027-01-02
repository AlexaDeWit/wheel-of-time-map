// Who is in the Royal Palace: the Queen's Guard at the great doors, or Aiel while Rand rules from there, servants in red and white, and
// Elayne's Guardswomen from the day they have their hats. Nobody here is a person of the novels. The rooms are in palace-rooms.ts.
import { facing } from '../furniture/setting';
import type { Inside, Rooms } from '../rooms';
import { book } from './inns';

const GUARD = 'andor/guard', MAIDEN = 'aiel/maiden', SERVANT = 'andor/servant', TRAY = 'andor/waiter', MAID = 'andor/maid', LINEN = 'andor/linen-maid', HATS = 'andor/guardswoman';
/** While the Lion Throne stands in its place, and while it is a trophy. See src/story/changes.ts. */
const QUEENS = 'lion-throne', RANDS = '!lion-throne', ELAYNES = 'guardswomen';

export const palaceSays: Inside['says'] = [
  { what: 'Servants in red with white collars and cuffs hurry through the palace on errands that one can only guess at. Each has the White Lion on the left breast.', basis: 'book', src: book('EotW', 40, ['WH', 7]) },
  { what: 'While Rand holds Caemlyn, Maidens of the Spear go where he goes, and the Queen’s Guard is not to be seen.', basis: 'book', src: book('LoC', 1, ['LoC', 16]) },
  { what: 'Elayne’s own guard are women, in red silk and hats with a white plume. Two are at her door by day and by night.', basis: 'book', src: book('WH', 12, ['CoT', 12]) },
  { what: 'At which doors the others stand, and the rounds the servants make.', basis: 'guess', why: 'The books say that there are guards and servants everywhere, and seldom where one of them is.' },
];
export function palacePeople(r: Rooms) {
  for (const x of [-3.4, 9.9]) r.who('entry', GUARD, 'guard', x, 45.6, facing(0, -1), { when: QUEENS });
  for (const e of [-1, 1]) { r.who('ante', GUARD, 'guard', e * 9.6, -44, 0, { when: QUEENS }); r.who('hall', GUARD, 'guard', e * 10, -54.4, facing(0, -1), { when: QUEENS }); r.who('ante', MAIDEN, 'stand', e * 11.6, -42.8, 0, { when: RANDS }); r.who('hall', MAIDEN, 'squat', e * 22.4, -254, 0, { when: RANDS }); r.who('hall', MAIDEN, 'stand', e * 24.6, -258, facing(e * -0.3, 1), { when: RANDS }); }
  r.goes('entry', SERVANT, 'walk', [[27, 38, 9], [27, -11], [8, -12, 6]]); r.goes('entry', LINEN, 'carry', [[-28, 38, 9], [-28, -12, 7]]);
  r.who('entry', 'andor/merchant', 'talk', -10, 21, facing(1, 0.2)); r.who('entry', SERVANT, 'listen', -6.8, 21.5, facing(-1, -0.1));
  for (const x of [-120.4, -108.2]) r.who('way', HATS, 'stand', x, 2.2, 0, { when: ELAYNES });
  r.goes('way', TRAY, 'carry', [[-184, 5, 8], [-42, 5, 7]]);
  r.who('sitting', MAID, 'stand', -123, -3.6, 0); r.who('dressing', MAID, 'stand', -177.5, -3.8, 0, { hours: 'day' }); r.who('great', MAID, 'stand', -68.6, 22.6, facing(-1, -0.2), { hours: 'day' });
  r.goes('stores', SERVANT, 'walk', [[-42, 10.4, 9], [-14, 12.4, 7]]);
}
