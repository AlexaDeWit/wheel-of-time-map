import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'mayene', name: 'Mayene', people: 'mayener',
  skin: ['skin3', 'skin4', 'skin2', 'skin3', 'skin6'], hair: ['hairblack', 'hairdark', 'hairdark', 'hairbrown'],
  says: [
    guess('All but the soldiers\' dress.', 'The novels describe the soldiers and the ruler of Mayene, but not its townsfolk. This map gives them light, colorful clothes that suit a warm port beside Tear.'),
    guess('Their skin and hair.', 'The books describe few of them.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.4, 6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['blue', 'teal', 'sky', 'cream', 'rust'], c: ['graybrown', 'undyed', 'navy'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.08 } }).breeches('c', { baggy: 0.06, to: 0.62 }).boots('leather').vest('a', { hem: 0.5, trim: 'cream' }).hair('short'),
      says: [guess('A vest over a wide shirt.', 'The books don\'t say.')],
    },
    {
      id: 'fisher', name: 'A hand of the oilfish fleet', build: { frame: 'man', girth: 1.08 }, tall: [5.4, 6], weight: 1.5, moves: ['shoulder', 'walk'],
      dyes: { b: ['undyed', 'sky', 'rust'], c: ['graybrown', 'navy', 'gray'], d: ['red', 'mustard', 'blue'] },
      wear: (t) => t.flesh().shirt('b', { sleeves: { to: 0.6, loose: 0.06 } }).breeches('c', { baggy: 0.1, to: 0.84 }).barefoot().sash('d').hair('short').kerchief('d').sack('graybrown'),
      says: [book('The city lives on its oilfish shoals.', 'TSR 6', 'TDR 32'), guess('What the crews wear.', 'The books don\'t say.')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 4, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['teal', 'sky', 'rose', 'yellow', 'green'], d: ['cream', 'gold'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.38, neck: 'square', belt: 'd' }).hair('back').long(0.76),
      says: [inferred('A lower neck than is common farther north.', 'The ruler of the city dresses so. That others do is a guess.', 'LoC 17', 'LoC 19')],
    },
    {
      id: 'winged-guard', name: 'A Winged Guard', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.2], weight: 0.6, moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('gray', { to: 0.62 }).boots('black').coat({ hem: 0.42, ink: 'gray', split: 5 }).plate('red').cloak('crimson', { open: 52, hood: 'none' }).sword().hair('cropped').helmet('pot', 'red', { brim: true }).spear(10, { tassel: 'red' }),
      says: [book('A breastplate painted red over a gray coat, a red cloak, a helmet like a rimmed pot that covers the neck behind, and a lance with a red streamer.', 'LoC 17', 'LoC 54', 'WH 2')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.3], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['navy', 'gray', 'teal'], d: ['cream', 'sky'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.32 }).hair('back').bun().shawl('d'),
      says: [guess('All of it.', 'The books don\'t say.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.1, 5.6], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['navy', 'teal', 'rust'], c: ['graybrown', 'undyed'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.07 } }).breeches('c', { baggy: 0.07 }).shoes('leather').vest('a', { hem: 0.46, trim: 'cream' }).hair('thin').beard('full'),
      says: [guess('The townsmen\'s vest, let out a little.', 'The books don\'t say.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['sky', 'rust', 'yellow'], c: ['undyed', 'graybrown'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.48, sleeves: { to: 0.6 } }).breeches('c', { baggy: 0.07, to: 0.8 }).barefoot().hair('short'),
      says: [guess('A loose shirt and bare feet.', 'For the heat, and the harbor steps.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['teal', 'rose', 'sky', 'yellow'], d: ['cream', 'red', 'gold'] },
      wear: (t) => t.flesh({ arms: true }).bareLegs().barefoot().dress({ hem: 0.19, flare: 0.3, neck: 'round', belt: 'd', sleeves: { to: 0.5 } }).hair('back').long(0.78),
      says: [guess('A light dress with short sleeves.', 'No book shows us the children of Mayene.')],
    },
  ],
};
export default folk;
