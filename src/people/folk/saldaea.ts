import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'saldaea', name: 'Saldaea', people: 'saldaean',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairblack', 'hairblack', 'hairdark'],
  says: [book('Dark, tilted eyes and strong, hooked noses are common here.', 'LoC 1', 'LoC 10'), guess('The faces are the same as everywhere else for now.', 'These small figures don\'t yet change their features.')],
  looks: [
    {
      id: 'rider', name: 'A horseman', build: { frame: 'man' }, tall: [5.5, 6], weight: 2, moves: ['stand', 'ride', 'walk'],
      dyes: { a: ['gray', 'green', 'navy', 'russet'], c: ['graybrown', 'charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.13, to: 0.56 }).boots('darkleather', { to: 0.27, turned: 'leather' }).coat({ hem: 0.5, belt: 'leather', buttons: 'brass' }).sword().hair('short').beard('thick-mustache'),
      says: [book('A short coat, baggy breeches tucked into boots that are turned down at the knee, and a thick mustache.', 'LoC 1', 'LoC 10')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6], weight: 2, moves: ['talk', 'walk', 'listen'],
      dyes: { a: ['brown', 'rust', 'darkgreen', 'blue'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown', 'charcoal'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.12, to: 0.62 }).shirt('b', { hem: 0.45 }).boots('leather').vest('a', { hem: 0.53, open: 6 }).sash('a').hair('full').beard('thick-mustache'),
      says: [book('Baggy breeches and a heavy mustache, as the horsemen have.', 'LoC 1', 'LoC 10'), guess('The vest and the sash.', 'The books describe soldiers and not townsmen.')],
    },
    {
      id: 'woman', name: 'A woman dressed to ride', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['charcoal', 'navy', 'darkgreen', 'plum'], d: ['gold', 'gray', 'cream'] },
      wear: (t) => t.flesh().boots('darkleather').dress({ hem: 0.07, split: true, flare: 0.24, trim: 'd' }).belt('leather', { knife: true, off: 0.08 }).hair('back').long(0.74),
      says: [book('Dark, narrow skirts, divided for the saddle.', 'LoC 45'), inferred('The knife at her belt.', 'Women here learn to fight beside their husbands.', 'LoC 45')],
    },
    {
      id: 'elder', name: 'An old horseman', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.8, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'brown'], c: ['charcoal', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.12, to: 0.62 }).boots('darkleather', { to: 0.26, turned: 'leather' }).coat({ hem: 0.48, belt: 'leather' }).hair('back').beard('thick-mustache'),
      says: [inferred('Dressed like the young riders.', 'The short coat and baggy breeches are what the men of Saldaea wear.', 'LoC 1', 'LoC 10')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['rust', 'green', 'blue'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.1, to: 0.62 }).shirt('b', { hem: 0.44 }).boots('leather').vest('a', { open: 8, hem: 0.53 }).hair('full'),
      says: [inferred('Baggy breeches and boots, as the grown men wear.', 'The books describe no children.', 'LoC 1')],
    },
  ],
};
export default folk;
