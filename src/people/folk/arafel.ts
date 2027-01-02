import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'arafel', name: 'Arafel', people: 'arafellin',
  skin: ['skin1', 'skin2', 'skin2', 'skin3'], hair: ['hairblack', 'hairdark', 'hairdark', 'hairbrown'],
  says: [book('Men of Arafel wear their hair in two braids hung with silver bells.', 'NS 4', 'LoC 42'), guess('Mostly dark hair.', 'Those whom the books describe mostly have it.')],
  looks: [
    {
      id: 'armsman', name: 'An armsman', build: { frame: 'man', girth: 1.04 }, tall: [5.6, 6.15], weight: 1.5, where: 'town', moves: ['stand', 'walk'],
      dyes: { a: ['black', 'charcoal', 'green', 'navy'] },
      wear: (t) => t.flesh().breeches('charcoal', { to: 0.58 }).boots('black', { to: 0.26, turned: 'darkleather' }).coat({ hem: 0.38, belt: 'leather', buttons: 'silver', sleeves: { slash: 'red' } }).bells(0.27).slung('swords').hair('back').braids({ bells: true }),
      says: [book('Two swords across the back.', 'NS 16', 'ToM 51'), book('Some have sleeves slashed with red, and some have bells on the coat, or on their boots where the tops turn down.', 'NS 4', 'NS 16', 'NS 19'), guess('All of it on one man.', 'The books show these things on several.')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['brown', 'green', 'russet', 'navy'], b: ['cream'], c: ['charcoal', 'darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.04, to: 0.58 }).boots('leather', { to: 0.25, turned: 'darkleather' }).coat({ hem: 0.38, open: 8, buttons: 'silver' }).hair('back').braids({ bells: true }),
      says: [inferred('His braids carry bells, like a soldier\'s.', 'Bells in the braids mark a man of Arafel wherever he goes.', 'NS 4', 'LoC 42'), guess('The plain sleeves.', 'To tell him from men at arms.')],
    },
    {
      id: 'woman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'carry'],
      dyes: { a: ['blue', 'rust', 'plum', 'green'], b: ['cream', 'white'], d: ['red', 'gold', 'white'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, trim: 'd', belt: 'd' }).hair('back').braids({ to: 0.66, bells: true }),
      says: [book('Women wear silver bells in their hair.', 'NS 15', 'LoC 30', 'CoT 19'), inferred('The two braids.', 'Her countrymen hang their bells on two.', 'NS 4', 'LoC 42'), guess('The dress.', 'The books say almost nothing of it.')],
    },
    {
      id: 'elder', name: 'An old man', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { a: ['gray', 'brown', 'navy'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { to: 0.58 }).boots('leather', { to: 0.24, turned: 'darkleather' }).coat({ hem: 0.33, buttons: 'silver' }).hair('back').braids({ bells: true }).shaft(5),
      says: [inferred('Gray braids, with their bells.', 'Two men of Arafel, met abroad, wear silver bells in theirs.', 'NS 4', 'LoC 42'), guess('The stick.', 'For his age.')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['plum', 'navy', 'gray'], d: ['cream', 'red', 'palegray'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, trim: 'd', belt: 'd' }).hair('back').braids({ to: 0.68, bells: true }),
      says: [book('Women wear silver bells in their hair.', 'NS 15', 'LoC 30', 'CoT 19'), guess('That she still does at her age.', 'The books don\'t give their ages.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['brown', 'green', 'rust', 'blue'], c: ['charcoal', 'graybrown'], d: ['red', 'cream'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.04 }).boots('leather', { to: 0.18 }).coat({ hem: 0.45, belt: 'leather', sleeves: { cuff: 'd' } }).hair('back').braids({ to: 0.77 }),
      says: [inferred('Two braids already.', 'His father has two.', 'NS 4', 'LoC 42'), guess('No bells yet, and the coat.', 'The books don\'t say when a boy gets his bells.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'blue', 'green', 'rust'], d: ['white', 'gold'] },
      wear: (t) => t.flesh().bareLegs().boots('leather', { to: 0.14 }).dress({ hem: 0.16, trim: 'd', flare: 0.26 }).hair('back').braids({ to: 0.72, ribbons: 'd' }),
      says: [inferred('Two braids, as her elders have.', 'The men of the country wear two.', 'NS 4', 'LoC 42'), guess('Ribbons until she has bells of her own.', 'The books don\'t say at what age bells are worn.')],
    },
  ],
};
export default folk;
