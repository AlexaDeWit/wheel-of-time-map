import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'arafel', name: 'Arafel', people: 'arafellin',
  skin: ['skin1', 'skin2', 'skin2', 'skin3'], hair: ['hairblack', 'hairdark', 'hairdark', 'hairbrown'],
  says: [book('Two braids hung with silver bells are the fashion of Arafel, for men too.', 'NS 4', 'NS 16', 'LoC 30'), guess('Mostly dark hair.', 'Those whom the books describe mostly have it.')],
  looks: [
    {
      id: 'armsman', name: 'An armsman', build: { frame: 'man', girth: 1.04 }, tall: [5.6, 6.15], weight: 1.5, moves: ['stand', 'walk'],
      dyes: { a: ['black', 'charcoal', 'green', 'navy'] },
      wear: (t) => t.flesh().breeches('charcoal', { to: 0.58 }).boots('black', { to: 0.26, turned: 'darkleather' }).coat({ hem: 0.38, belt: 'leather', buttons: 'silver', sleeves: { slash: 'red' } }).bells(0.27).slung('sword').hair('back').braids({ bells: true }),
      says: [book('Sleeves slashed with red, bells on the coat and on the turned-down tops of the boots, and a sword across the back.', 'NS 4', 'NS 19', 'LoC 10'), guess('One sword and not two.', 'Some carry a pair.')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['brown', 'green', 'russet', 'navy'], b: ['cream'], c: ['charcoal', 'darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.04, to: 0.58 }).boots('leather', { to: 0.25, turned: 'darkleather' }).coat({ hem: 0.38, open: 8, buttons: 'silver' }).hair('back').braids({ bells: true }),
      says: [inferred('His braids carry bells, like a soldier\'s.', 'The books call it the fashion of the country.', 'NS 4', 'LoC 30'), guess('The plain sleeves.', 'To tell him from men at arms.')],
    },
    {
      id: 'woman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'carry'],
      dyes: { a: ['blue', 'rust', 'plum', 'green'], b: ['cream', 'white'], d: ['red', 'gold', 'white'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, trim: 'd', belt: 'd' }).hair('back').braids({ to: 0.66, bells: true }),
      says: [book('Long braids with silver bells at either side of her face.', 'NS 16', 'LoC 30'), guess('The dress.', 'The books say almost nothing of it.')],
    },
    {
      id: 'elder', name: 'An old man', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.8, moves: ['staff', 'sit'],
      dyes: { a: ['gray', 'brown', 'navy'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { to: 0.58 }).boots('leather', { to: 0.24, turned: 'darkleather' }).coat({ hem: 0.33, buttons: 'silver' }).hair('back').braids({ bells: true }).shaft(5, 3.1),
      says: [inferred('Gray braids, with their bells.', 'The books call it the fashion of the country.', 'NS 4', 'LoC 30'), guess('The stick.', 'For his age.')],
    },
    {
      id: 'child', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.3, 4.6], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['red', 'blue', 'green', 'rust'], d: ['white', 'gold'] },
      wear: (t) => t.flesh().bareLegs().boots('leather', { to: 0.14 }).dress({ hem: 0.16, trim: 'd', flare: 0.26 }).hair('back').braids({ to: 0.72, ribbons: 'd' }),
      says: [inferred('Two braids, like her mother\'s.', 'The books call it the fashion of the country.', 'LoC 30'), guess('Ribbons until she has bells of her own.', 'The books don\'t say at what age bells are worn.')],
    },
  ],
};
export default folk;
