import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairdark', 'hairdark', 'hairblack', 'hairbrown'],
  says: [book('Dark hair and dark eyes, and seldom tall.', 'EotW 40')],
  looks: [
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.95], weight: 3, moves: ['stand', 'walk', 'talk', 'hoe'],
      dyes: { a: ['brown', 'darkgreen', 'graybrown'], b: ['cream', 'undyed'], c: ['darkbrown', 'charcoal'], d: ['brown'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.03 }).boots('leather').coat({ hem: 0.36, open: 12, collar: 'high', belt: 'leather' }).hair('short'),
      says: [book('Wool', 'EotW 1')],
    },
    {
      id: 'goodwife', name: 'A goodwife', build: { frame: 'woman', girth: 1.08 }, tall: [5, 5.5], weight: 3, moves: ['stand', 'walk', 'carry'],
      dyes: { a: ['green', 'brown', 'blue'], b: ['cream'], d: ['red'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06, trim: 'b' }).apron('b', { bib: true }).hair('back').braid(),
      says: [inferred('x', 'y', 'EotW 2'), guess('a', 'b')],
    },
  ],
};
export default folk;
