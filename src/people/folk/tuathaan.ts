import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'tuathaan', name: 'The Tuatha’an, or Traveling People', people: 'tuathaan',
  skin: ['skin3', 'skin1', 'skin4', 'skin2', 'skin5', 'skin3'], hair: ['hairdark', 'hairbrown', 'hairlight', 'hairblack', 'hairred', 'hairbrown'],
  says: [
    book('They live in painted wagons, mend what others have given up on, and do no harm to anybody, by the Way of the Leaf. Strangers are made welcome at their fires.', 'EotW 25'),
    book('Old and young wear strong colors, and never mind whether they match.', 'EotW 25', 'TSR 41'),
    inferred('Skin and hair of every kind.', 'Young people of the lands they pass through have always joined them.', 'EotW 25'),
  ],
  looks: [
    {
      id: 'man', name: 'A man', build: { frame: 'man' }, tall: [5.4, 6], weight: 2.5, moves: ['talk', 'walk', 'stand', 'dance'],
      dyes: { a: ['red', 'sky', 'yellow', 'purple'], c: ['green', 'yellow', 'blue', 'rose'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.14, to: 0.62 }).boots('leather').coat({ hem: 0.44 }).hair('short'),
      says: [book('Baggy trousers tucked into knee boots, and a coat of another bright color.', 'KoD 8', 'EotW 25', 'TSR 41'), book('The leader of one band has a high collar.', 'EotW 25', 'TSR 41')],
    },
    {
      id: 'youth', name: 'A young man in stripes', build: { frame: 'man', girth: 0.95 }, tall: [5.6, 6], weight: 1.5, moves: ['stand', 'walk', 'talk', 'dance'],
      dyes: { a: ['red', 'yellow', 'green'], d: ['green', 'blue', 'red'], c: ['yellow', 'purple', 'sky'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.13, to: 0.62 }).boots('leather').coat({ hem: 0.46, stripes: [0.47, 0.52, 0.57, 0.63, 0.68, 0.73, 0.78].map((y) => ({ y: [y, y + 0.025] as const, ink: 'd' as const })) }).hair('full'),
      says: [book('Men in two bands wear coats in stripes of two bright colors.', 'TSR 41', 'KoD 8'), guess('The stripes run round him.', 'The books don\'t say which way.')],
    },
    {
      id: 'woman', name: 'A woman', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 4, moves: ['stand', 'walk', 'talk', 'dance'],
      dyes: { b: ['yellow', 'red', 'sky', 'rose'], a: ['red', 'green', 'purple', 'yellow'], d: ['blue', 'green', 'rust'] },
      wear: (t) => t.flesh().shoes('leather').shirt('b', { sleeves: { loose: 0.08 } }).skirt('a', { hem: 0.07, flare: 0.5 }).hair('back').long(0.73),
      says: [book('A blouse and a skirt in two bright colors. Others have dresses striped in many.', 'KoD 8', 'EotW 25', 'TSR 41')],
    },
    {
      id: 'piper', name: 'A man with a flute', build: { frame: 'man' }, tall: [5.4, 6], weight: 0.5, moves: ['pipe'],
      dyes: { a: ['yellow', 'green', 'rose'], c: ['red', 'purple', 'sky'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.14, to: 0.62 }).boots('leather').coat({ hem: 0.44 }).hair('short').shaft(1.9, 0.85, { thick: 0.035 }),
      says: [book('Men play the fiddle and the flute in the camp, and others dance to it, children too.', 'TSR 41'), guess('The flute is held straight, and is of wood.', 'The book only names it.')],
    },
    {
      id: 'grandmother', name: 'A grandmother', build: { frame: 'elder', woman: true }, tall: [5.1, 5.6], weight: 0.6, moves: ['stand', 'sit', 'dance'],
      dyes: { b: ['yellow', 'red'], a: ['red', 'yellow'], d: ['blue', 'green'] },
      wear: (t) => t.flesh().shoes('leather').shirt('b').skirt('a', { hem: 0.06, flare: 0.44 }).hair('back').bun().shawl('cream', { fringe: 'd', hem: 0.64 }),
      says: [book('One gray-haired woman wears a blouse, a skirt and a shawl with a bright fringe, each of its own color.', 'EotW 25', 'TSR 41'), book('Grandmothers step so lightly that their walk is like a dance.', 'EotW 27'), guess('The shawl itself is cream.', 'Only its fringe is described.')],
    },
    {
      id: 'grandfather', name: 'A grandfather', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.6, moves: ['stand', 'sit', 'dance'],
      dyes: { a: ['green', 'purple', 'red', 'sky'], c: ['yellow', 'blue', 'rust'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.13, to: 0.62 }).boots('leather').coat({ hem: 0.42 }).hair('thin').beard('full'),
      says: [book('Graybeards are as light on their feet here as the young.', 'EotW 27'), book('A coat of one bright color and breeches of another.', 'EotW 25', 'TSR 41')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 1, moves: ['walk', 'stand', 'dance', 'talk'],
      dyes: { a: ['red', 'yellow', 'green', 'sky'], c: ['purple', 'green', 'yellow', 'red'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.46 }).breeches('c', { baggy: 0.09, to: 0.9, tied: true }).shoes('leather').hair('full'),
      says: [inferred('As bright as his elders.', 'All of the camp goes so.', 'EotW 25')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.5], weight: 1, moves: ['walk', 'stand', 'dance', 'talk'],
      dyes: { a: ['red', 'yellow', 'rose', 'sky'], d: ['green', 'purple', 'blue', 'yellow'], e: ['yellow', 'red', 'green'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.18, flare: 0.42, neck: 'round', stripes: [{ y: [0.22, 0.27], ink: 'd' }, { y: [0.33, 0.37], ink: 'e' }], belt: 'd' }).hair('back').long(0.76),
      says: [inferred('A dress in several bright colors.', 'Some of the women have striped ones.', 'EotW 25', 'KoD 8'), book('In one camp the children run about for the pure joy of it.', 'EotW 27')],
    },
  ],
};
export default folk;
