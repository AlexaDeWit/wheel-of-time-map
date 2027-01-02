import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'altara', name: 'Inland Altara', people: 'altaran',
  skin: ['skin3', 'skin3', 'skin4', 'skin2'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairbrown'],
  says: [
    book('The dress of the salt town Jurador, which is far from Ebou Dar and sober beside it.', 'KoD 11'),
    guess('The other inland towns dress like Jurador.', 'The books describe no other so closely.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'brown', 'navy', 'charcoal'], c: ['graybrown', 'darkbrown'], d: ['rust', 'sky', 'mustard'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').coat({ hem: 0.4, sleeves: { cuff: 'd' } }).hair('short'),
      says: [book('A sober coat with just a touch of embroidery at the cuffs.', 'KoD 11')],
    },
    {
      id: 'workman', name: 'A workman', build: { frame: 'man', girth: 1.08 }, tall: [5.4, 6], weight: 2, moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'brown', 'russet'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.46, sleeves: { to: 0.7, loose: 0.06 } }).breeches('c', { baggy: 0.07 }).boots('leather').belt('leather', { knife: true }).hair('short').hat('leather', 'brown'),
      says: [book('Others go in rough woolens.', 'KoD 11'), guess('The cap and the belt.', 'The books don\'t say.')],
    },
    {
      id: 'goodwife', name: 'A woman in a lace cap', build: { frame: 'woman' }, tall: [5, 5.5], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'navy', 'brown', 'darkgreen'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.36 }).apron('white', { hem: 0.1, flare: 0.36, long: 0.05, bib: true }).hair('back').bun().hat('close', 'white', 'cream'),
      says: [book('A lace cap, and a somber dress with a collar under a long white apron.', 'KoD 11')],
    },
    {
      id: 'merchant', name: 'A woman of means', build: { frame: 'woman' }, tall: [5, 5.5], weight: 1, where: 'town', moves: ['stand', 'walk'],
      dyes: { a: ['charcoal', 'navy', 'plum', 'darkgreen'], d: ['gold', 'silver', 'rose'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.42 }).scrolls('d', { off: 0.05 }).hair('back').bun(),
      says: [book('A dark dress with a high neck and embroidery that curls across the bosom.', 'KoD 11')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.7, moves: ['staff'],
      dyes: { a: ['gray', 'brown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.38 }).hair('thin').beard('full').shaft(4.6),
      says: [inferred('A sober coat.', 'As the townsmen wear.', 'KoD 11')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 1.2, moves: ['walk', 'stand'],
      dyes: { a: ['brown', 'rust', 'blue'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed', { hem: 0.44 }).breeches('c', { baggy: 0.06 }).shoes('leather').vest('a', { hem: 0.46 }).hair('bowl'),
      says: [guess('A vest over a long shirt.', 'The books mention the town\'s children, but not their clothes.')],
    },
  ],
};
export default folk;
