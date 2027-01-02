import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'saldaea', name: 'Saldaea', people: 'saldaean',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairblack', 'hairblack', 'hairdark'],
  says: [book('Dark, tilted eyes and strong, hooked noses are common here.', 'LoC 1', 'LoC 10'), guess('The faces are the same as everywhere else for now.', 'These small figures don\'t yet change their features.')],
  looks: [
    {
      id: 'rider', name: 'A horseman', build: { frame: 'man' }, tall: [5.5, 6], weight: 2, moves: ['stand', 'ride', 'walk'],
      dyes: { a: ['green', 'navy', 'russet', 'brown'], c: ['graybrown', 'charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.13, to: 0.56 }).boots('darkleather', { to: 0.27, turned: 'leather' }).coat({ hem: 0.5, belt: 'leather', buttons: 'brass' }).sword().hair('short').beard('full'),
      says: [book('A short coat, and baggy breeches tucked into his boots.', 'LoC 10'), inferred('The boots are turned down at the knee.', 'One lord of Saldaea wears his so.', 'LoC 1'), book('Among the riders are full black beards, thick mustaches and clean-shaven faces.', 'LoC 45')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6], weight: 2, moves: ['talk', 'walk', 'listen'],
      dyes: { a: ['brown', 'rust', 'darkgreen', 'blue'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.12, to: 0.62 }).boots('leather').coat({ hem: 0.44, open: 8 }).hair('full').beard('thick-mustache'),
      says: [book('A man of trade wears a plain wool coat.', 'NS 4'), inferred('Baggy breeches and a heavy mustache.', 'Many of the horsemen have both.', 'LoC 1', 'LoC 10')],
    },
    {
      id: 'woman', name: 'A woman dressed to ride', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['russet', 'navy', 'green', 'plum', 'graybrown'], d: ['gold', 'gray', 'cream'] },
      wear: (t) => t.flesh().boots('darkleather').dress({ hem: 0.07, split: true, flare: 0.24, trim: 'd' }).belt('leather', { knife: true, off: 0.08 }).hair('back').braid({ over: false, tie: 'd' }),
      says: [inferred('Narrow skirts, divided for the saddle.', 'One noblewoman of Saldaea is often seen in them.', 'TSR 11', 'LoC 45'), inferred('The knife at her belt.', 'An officer\'s wife wears a long dagger, and such wives often ride to war with their husbands.', 'ACoS 41'), guess('Her braid and the colors.', 'The books leave them open.')],
    },
    {
      id: 'elder', name: 'An old horseman', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'brown'], c: ['charcoal', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.12, to: 0.62 }).boots('darkleather', { to: 0.26, turned: 'leather' }).coat({ hem: 0.48, belt: 'leather' }).hair('back').beard('thick-mustache'),
      says: [inferred('Dressed like the young riders.', 'Many men of Saldaea wear the short coat and baggy breeches.', 'LoC 1', 'LoC 10')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.5], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['plum', 'graybrown', 'navy'], d: ['gray', 'cream', 'russet'] },
      wear: (t) => t.flesh().boots('darkleather').dress({ hem: 0.065, split: true, flare: 0.24 }).vest('d', { hem: 0.56, open: 14 }).hair('back').bun(),
      says: [inferred('Still dressed for the saddle.', 'Officers\' wives often ride to war with their husbands.', 'ACoS 41'), guess('A wool vest over it.', 'The winters here are long.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'green', 'blue'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.1, to: 0.62 }).shirt('b', { hem: 0.44 }).boots('leather').vest('a', { open: 8, hem: 0.53 }).hair('full'),
      says: [inferred('Baggy breeches and boots, as the grown men wear.', 'Nobody describes the children.', 'LoC 1')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['russet', 'green', 'blue', 'plum'], d: ['gold', 'cream', 'red'] },
      wear: (t) => t.flesh().breeches('graybrown', { to: 0.99 }).boots('leather', { to: 0.24 }).dress({ hem: 0.19, split: true, flare: 0.24, belt: 'leather' }).hair('back').braid({ over: false, tie: 'd' }),
      says: [inferred('A skirt divided for riding.', 'A grown noblewoman of Saldaea often wears one.', 'TSR 11', 'LoC 45'), guess('That girls ride too, and the braid.', 'Hardly anybody in this land seems to walk for long.')],
    },
  ],
};
export default folk;
