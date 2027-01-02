import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'illian', name: 'Illian', people: 'illianer',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairbrown', 'hairlight'],
  says: [
    book('Many men wear a beard and shave the upper lip.', 'TDR 42', 'LoC 16', 'ACoS 41'),
    guess('Their skin and hair.', 'The books describe too few of them to tell. Most whom they do describe have dark hair.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['blue', 'gray', 'green', 'rust', 'brown'], c: ['charcoal', 'graybrown', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.05, to: 0.62 }).boots('darkleather').coat({ hem: 0.33, flare: 0.2, buttons: 'brass' }).hair('short').beard('shaven-lip'),
      says: [book('A long coat with a raised collar, a beard and a bare upper lip. One man is described so, and the collar is said to be the fashion here.', 'LoC 16')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'listen'],
      dyes: { a: ['green', 'blue', 'rust', 'plum', 'teal'], d: ['cream', 'yellow', 'sky', 'red'], e: ['straw', 'undyed'] },
      wear: (t) => t.flesh().shoes('a').bareLegs(0.6).dress({ hem: 0.11, flare: 0.36, neck: 'round' }).hair('back').bun().hat('brim', 'e', 'd').hatScarf('d'),
      says: [book('Women seem to favor hats with a wide brim and a scarf that winds round the neck.', 'TDR 42'), book('A hem high enough to show the ankles and the slippers, on two women of Illian.', 'TGH pro', 'ACoS 41')],
    },
    {
      id: 'dockman', name: 'A sailor ashore', build: { frame: 'man', girth: 1.1 }, tall: [5.4, 6], weight: 2, where: 'town', moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'blue', 'russet'], c: ['undyed', 'gray', 'brown'] },
      wear: (t) => t.flesh().shirt('undyed', { sleeves: { to: 0.62, loose: 0.06 } }).breeches('c', { baggy: 0.09, to: 0.86 }).barefoot().vest('a').hair('short').beard('shaven-lip').sack('undyed'),
      says: [book('In an inn by the docks there are men in plain workmen\'s coats and vests, and some with the bare feet of sailors.', 'TDR 42'), guess('The sack.', 'Somebody has to unload the ships.')],
    },
    {
      id: 'merchant', name: 'A merchant', build: { frame: 'man', girth: 1.18, belly: 0.7 }, tall: [5.4, 5.9], weight: 0.8, where: 'city', moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['green', 'crimson', 'navy'] },
      wear: (t) => t.flesh().shirt('white').breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.35, flare: 0.16, buttons: 'silver' }).hair('full').beard('shaven-lip'),
      says: [inferred('A silk coat.', 'A ship\'s captain from Illian wears one in green when he has done well.', 'TSR 39')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['crimson', 'plum', 'teal'], d: ['gold'] },
      wear: (t) => t.flesh().shoes('gold').bareLegs(0.6).dress({ hem: 0.12, flare: 0.46, neck: 'square', trim: 'd', belt: 'd' }).hair('back').bun().chains('gold', { n: 1, low: 0.77 }),
      says: [book('A scarlet dress with a low neck and a high hem over golden slippers marks one rich woman as Illian\'s.', 'TGH pro'), guess('The chain and the bun.', 'The books don\'t say.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.7, moves: ['sit', 'stand'],
      dyes: { a: ['gray', 'brown', 'navy'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.36, flare: 0.14 }).hair('thin').beard('shaven-lip'),
      says: [inferred('The same coat and beard.', 'As younger men wear them.', 'LoC 16')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 1.2, moves: ['walk', 'stand'],
      dyes: { a: ['rust', 'blue', 'mustard', 'green'], c: ['graybrown', 'undyed'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.06, to: 0.8 }).barefoot().vest('a').hair('short'),
      says: [guess('A vest, short breeches and bare feet.', 'The books don\'t describe the children here. It is often hot.')],
    },
  ],
};
export default folk;
