import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'tinkers', name: 'The Traveling People', people: 'tuathaan',
  skin: ['skin3', 'skin4', 'skin2', 'skin3'], hair: ['hairdark', 'hairblack', 'hairbrown'],
  says: [
    book('Bright clothes in colors that clash, as if chosen at random.', 'EotW 25', 'TDR 1'),
    guess('Their skin and hair.', 'The books describe few of them.'),
    guess('On the map they walk beside their wagons on the great roads.', 'The books tell of their caravans, but seldom where one is on a given day.'),
  ],
  looks: [
    {
      id: 'man', name: 'A man', build: { frame: 'man' }, tall: [5.4, 6], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['red', 'sky', 'yellow', 'purple'], c: ['green', 'yellow', 'blue', 'rose'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.14, to: 0.62 }).boots('leather').coat({ hem: 0.44 }).hair('short'),
      says: [book('Baggy trousers tucked into knee boots, and a coat of another bright color.', 'KoD 8', 'EotW 25', 'TSR 41'), book('The leader of one band has a high collar.', 'EotW 25', 'TSR 41')],
    },
    {
      id: 'youth', name: 'A young man in stripes', build: { frame: 'man', girth: 0.95 }, tall: [5.6, 6], weight: 2, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'yellow', 'green'], d: ['green', 'blue', 'red'], c: ['yellow', 'purple', 'sky'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.13, to: 0.62 }).boots('leather').coat({ hem: 0.46, stripes: [0.47, 0.52, 0.57, 0.63, 0.68, 0.73, 0.78].map((y) => ({ y: [y, y + 0.025] as const, ink: 'd' as const })) }).hair('full'),
      says: [book('Men in two bands wear coats in stripes of two bright colors.', 'TSR 41', 'KoD 8'), guess('The stripes run round him.', 'The books don\'t say which way.')],
    },
    {
      id: 'woman', name: 'A woman', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { b: ['yellow', 'red', 'sky', 'rose'], a: ['red', 'green', 'purple', 'yellow'], d: ['blue', 'green', 'rust'] },
      wear: (t) => t.flesh().shoes('leather').shirt('b', { sleeves: { loose: 0.08 } }).skirt('a', { hem: 0.07, flare: 0.5 }).hair('back').long(0.73).earrings('gold'),
      says: [book('A blouse and a skirt in two bright colors. Others have dresses striped in many.', 'KoD 8', 'EotW 25', 'TSR 41'), guess('The earrings.', 'The books don\'t say.')],
    },
    {
      id: 'grandmother', name: 'A grandmother', build: { frame: 'elder', woman: true }, tall: [5.1, 5.6], weight: 1, moves: ['stand', 'sit'],
      dyes: { b: ['yellow', 'red'], a: ['red', 'yellow'], d: ['blue', 'green'] },
      wear: (t) => t.flesh().shoes('leather').shirt('b').skirt('a', { hem: 0.06, flare: 0.44 }).hair('back').bun().shawl('cream', { fringe: 'd', hem: 0.64 }),
      says: [book('One gray-haired woman wears a blouse, a skirt and a shawl with a bright fringe, each of its own color.', 'EotW 25', 'TSR 41'), guess('The shawl itself is cream.', 'Only its fringe is described.')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 1.5, moves: ['walk', 'squat'],
      dyes: { a: ['red', 'yellow', 'green', 'sky'], c: ['purple', 'green', 'yellow', 'red'], d: ['yellow', 'blue', 'red'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.46 }).breeches('c', { baggy: 0.09, to: 0.9, tied: true }).shoes('leather').sash('d').hair('full'),
      says: [inferred('As bright as their elders.', 'All of the camp goes so.', 'EotW 25')],
    },
  ],
};
export default folk;
