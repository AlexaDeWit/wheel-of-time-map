import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'showfolk', name: 'The showfolk', people: 'westlands',
  skin: ['skin2', 'skin3', 'skin4', 'skin1', 'skin6', 'skin3'], hair: ['hairdark', 'hairbrown', 'hairblack', 'hairlight', 'hairred', 'hairsandy'],
  says: [
    book('They come from everywhere. Four acrobats go by the name of one family, though anybody can see that they were born in different countries.', 'CoT 29'),
    book('From a distance their costumes glitter with beads and spangles. Up close the cloth is whatever could be had cheaply.', 'CoT 29'),
    inferred('Most of them wear plain clothes between one crowd and the next.', 'Only their costumes are described.', 'CoT 29'),
  ],
  looks: [
    {
      id: 'handler', name: 'A horse handler', build: { frame: 'man', girth: 1.1 }, tall: [5.6, 6.1], weight: 3, moves: ['stand', 'walk', 'talk', 'squat'],
      dyes: { a: ['graybrown', 'brown', 'charcoal', 'olive'], c: ['darkbrown', 'graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c').boots('leather').coat({ hem: 0.46, open: 5 }).belt('darkleather').hair('short').beard('mustache'),
      says: [book('Burly men in coarse wool, and more than one of them has had his nose broken.', 'KoD 7', 'TFoH 38'), guess('The cudgel is left out.', 'They only carry it by the way in.')],
    },
    {
      id: 'juggler', name: 'A juggler', build: { frame: 'man', girth: 0.95 }, tall: [5.4, 5.9], weight: 0, moves: ['juggle'],
      dyes: { a: ['red', 'sky', 'green'], d: ['yellow', 'rose', 'purple'], c: ['yellow', 'blue', 'crimson'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.08 } }).breeches('c', { baggy: 0.05 }).boots('leather').vest('a', { trim: 'd' }).sash('d').hair('short').balls(['red', 'yellow', 'sky']),
      says: [book('The jugglers keep everything from balls to burning batons in the air, in one circle or in two.', 'TFoH 38', 'TFoH 17'), guess('His clothes and the number of his balls.', 'The books leave them out.')],
    },
    {
      id: 'tumbler', name: 'An acrobat', build: { frame: 'man', girth: 1.04 }, tall: [5.48, 5.52], weight: 1, moves: ['balance', 'prop', 'walk', 'talk'],
      dyes: { c: ['blue', 'blue', 'sky'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c').shoes('leather').belt('silver').hair('short'),
      says: [book('Bare-chested, in breeches of bright blue. Four of them stand on one another’s shoulders.', 'TFoH 38', 'CoT 29'), guess('All of one height.', 'So that they can stand on one another.')],
    },
    {
      id: 'ropewalker', name: 'A ropewalker', build: { frame: 'woman', girth: 0.94 }, tall: [5.2, 5.5], weight: 0.6, moves: ['teeter', 'balance', 'walk', 'stand'],
      dyes: { a: ['blue', 'sky', 'crimson'] },
      wear: (t) => t.flesh().shirt('white').breeches('a').shoes('leather').coat({ hem: 0.55, trim: 'silver' }).hair('back').tail(0.74),
      says: [book('A short coat and snug breeches, sewn all over with sequins.', 'TFoH 38', 'TFoH 47'), guess('The color.', 'The one suit that is described is white, and belongs to somebody whom we don’t draw.')],
    },
    {
      id: 'archer', name: 'An archer', build: { frame: 'woman' }, tall: [5.4, 5.7], weight: 0, moves: ['draw'],
      dyes: { a: ['green', 'russet', 'navy'] },
      wear: (t) => t.flesh().shirt('cream').breeches('tan').boots('leather').vest('a', { open: 4 }).belt('leather').hair('back').longbow().quiver(),
      says: [book('The show has an archer, who shoots from a hundred paces.', 'TFoH 40'), guess('What she wears.', 'This is no likeness of the one whom the book names.')],
    },
    {
      id: 'spangled', name: 'A woman in a spangled cloak', build: { frame: 'woman' }, tall: [5.2, 5.7], weight: 1.5, moves: ['stand', 'walk', 'talk', 'listen'],
      dyes: { a: ['crimson', 'blue', 'green', 'purple'], d: ['black', 'navy', 'crimson'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, trim: 'silver', belt: 'silver' }).cloak('d', { trim: 'silver' }).hair('back').long(0.72),
      says: [book('Dresses sewn with sequins, high at the neck, and spangled cloaks over them.', 'TFoH 38', 'CoT 29'), guess('The spangles are drawn as a silver edge.', 'They are too fine for these figures.')],
    },
    {
      id: 'contortionist', name: 'A contortionist', build: { frame: 'woman', girth: 0.92 }, tall: [5.1, 5.5], weight: 0.6, moves: ['balance', 'walk', 'talk'],
      dyes: { c: ['yellow', 'rose', 'green', 'sky'], a: ['crimson', 'purple', 'blue'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { to: 0.4 } }).breeches('c', { baggy: 0.13, to: 0.92 }).barefoot().vest('a').sash('a').hair('back').bun('top'),
      says: [book('Loose trousers of thin, bright cloth.', 'TFoH 40', 'CoT 29'), guess('She is between two tricks.', 'These figures can’t bend as far as the book has her do.')],
    },
    {
      id: 'old-hand', name: 'An old hand', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.4, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['brown', 'rust', 'olive'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c').boots('leather').coat({ hem: 0.44 }).hair('thin').beard('full').hat('slouch', 'graybrown'),
      says: [guess('Past performing, and still traveling.', 'Two white-haired men travel with the show for a time, but neither belongs to it. Somebody has to mend the canvas.')],
    },
    {
      id: 'seamstress', name: 'An old seamstress', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.4, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['plum', 'brown', 'blue'], d: ['mustard', 'rust', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.32 }).apron('undyed', { flare: 0.32, long: 0.05 }).shawl('d').hair('back').bun(),
      says: [book('The show has seamstresses of its own.', 'CoT 29'), guess('That this one is old, and her clothes.', 'The books don\'t describe them.')],
    },
    {
      id: 'boy', name: 'A performer’s boy', build: { frame: 'child' }, tall: [3.2, 4.5], weight: 0.5, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'green', 'sky', 'yellow'], c: ['brown', 'blue', 'graybrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c').shoes('leather').vest('a').hair('short'),
      says: [book('The performers have their children with them, and some of those perform too.', 'CoT 2'), book('They play with hoops and balls between the wagons.', 'CoT 29'), guess('What he wears.', 'It isn’t told.')],
    },
    {
      id: 'girl', name: 'A performer’s girl', build: { frame: 'child', woman: true }, tall: [3.2, 4.5], weight: 0.5, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'red', 'sky', 'purple'], d: ['yellow', 'rose', 'cream'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.2, flare: 0.3, neck: 'round', belt: 'd' }).hair('back').tail(0.74),
      says: [book('The performers have their children with them, and some of those perform too.', 'CoT 2'), guess('The dress.', 'Cut from what a costume left over.')],
    },
  ],
};
export default folk;
