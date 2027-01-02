import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'toman-head', name: 'Toman Head', people: 'toman-head',
  skin: ['skin2', 'skin2', 'skin3', 'skin1'], hair: ['hairbrown', 'hairdark', 'hairlight', 'hairsandy'],
  says: [
    book('Almost everything they wear is embroidered: a line or two on the clothes of the poor, and dense patterns on those of the rich.', 'TGH 29'),
    guess('Their skin and hair.', 'The books describe few of them.'),
  ],
  looks: [
    {
      id: 'dockman', name: 'A man of the docks', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6], weight: 2, where: 'town', moves: ['shoulder', 'walk'],
      dyes: { a: ['brown', 'gray', 'russet', 'navy'], c: ['graybrown', 'gray'], d: ['red', 'yellow', 'sky'] },
      wear: (t) => t.flesh().shirt('undyed', { sleeves: { loose: 0.1 } }).breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').vest('a', { hem: 0.29, open: 8 }).scrolls('d', { off: 0.1, n: 1, low: 0.72, high: 0.8 }).hair('short').sack('undyed'),
      says: [book('Dockmen and sailors wear shirts with rough embroidery, and their vests reach the knee.', 'TGH 29'), guess('The needlework is drawn on the vest.', 'The vest hides the shirt.')],
    },
    {
      id: 'townsman', name: 'A well-to-do townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 1.5, where: 'town', moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['navy', 'crimson', 'darkgreen', 'brown'], c: ['charcoal', 'graybrown'], d: ['gold', 'cream', 'sky'] },
      wear: (t) => t.flesh().shirt('cream', { sleeves: { loose: 0.12, cuff: 'd' } }).breeches('c', { to: 0.62 }).boots('black').vest('a', { hem: 0.29, open: 6, trim: 'd' }).scrolls('d', { off: 0.1, n: 3, low: 0.62, high: 0.8, wide: 44 }).hair('back'),
      says: [book('Intricate patterns from the shoulder to the waist.', 'TGH 29'), inferred('Full sleeves.', 'A local servant in the great house of Falme has them.', 'TGH 29')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 2, where: 'town', moves: ['walk', 'stand', 'listen'],
      dyes: { a: ['blue', 'green', 'rust', 'gray'], d: ['red', 'yellow', 'cream'], e: ['navy', 'russet', 'darkgreen'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.36 }).scrolls('d', { off: 0.05, n: 3, low: 0.62, high: 0.8 }).cloak('e', { trim: 'd', open: 46 }).hair('back').bun(),
      says: [book('Dresses are embroidered from the shoulder to the waist, and the people of Falme wear embroidered cloaks.', 'TGH 29', 'TGH 43')],
    },
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man' }, tall: [5.5, 6], weight: 2.5, moves: ['walk', 'stand', 'talk'],
      dyes: { c: ['graybrown', 'brown', 'gray'], e: ['brown', 'charcoal'], f: ['red', 'blue'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').coat({ hem: 0.3, ink: 'tan', flare: 0.12, trim: 'cream', loose: 0.09 }).scrolls('f', { off: 0.165, n: 1, low: 0.69, high: 0.79, wide: 46 }).furCollar('cream').hair('short').hat('leather', 'e'),
      says: [book('Two visitors dress as country folk in long coats of sheepskin, fleece on the inside, with spirals in bright red stitched across the breast. A borrowed coat has blue ones.', 'TGH 42', 'TGH 44'), guess('The cap.', 'The books don\'t say.')],
    },
    {
      id: 'farmwife', name: 'A farmwife', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 2.5, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'brown', 'blue'], d: ['undyed', 'red', 'mustard'], f: ['red', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.3 }).coat({ hem: 0.3, ink: 'tan', flare: 0.34, trim: 'cream', loose: 0.08 }).scrolls('f', { off: 0.155, n: 1, low: 0.69, high: 0.79, wide: 46 }).furCollar('cream').hair('back').kerchief('d', { cover: true }),
      says: [book('The same sheepskin coat on a country woman.', 'TGH 42', 'TGH 43'), guess('The scarf.', 'The books don\'t say.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['brown', 'gray', 'navy'], d: ['yellow', 'sky'] },
      wear: (t) => t.flesh().shirt('undyed', { sleeves: { loose: 0.1 } }).breeches('graybrown', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.29, open: 8 }).scrolls('d', { off: 0.1, n: 1, low: 0.72, high: 0.8 }).hair('thin').beard('full'),
      says: [inferred('A long vest with a little needlework.', 'As the dockmen wear.', 'TGH 29')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'russet', 'navy'], d: ['cream', 'yellow', 'sky'], e: ['brown', 'darkgreen', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.3 }).scrolls('d', { off: 0.05, n: 2, low: 0.68, high: 0.8 }).hair('back').kerchief('e', { cover: true }),
      says: [book('A dress with needlework on the breast.', 'TGH 29'), guess('The scarf.', 'The books don\'t say.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.34, ink: 'tan', flare: 0.1, trim: 'cream', loose: 0.07 }).furCollar('cream').hair('bowl'),
      says: [inferred('A coat of fleece.', 'Whole farm families go in such coats.', 'TGH 43')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['blue', 'rust', 'gray', 'green'], d: ['red', 'yellow', 'cream'] },
      wear: (t) => t.flesh().breeches('undyed', { to: 0.99 }).shoes('leather').dress({ hem: 0.17, flare: 0.28 }).scrolls('d', { off: 0.05, n: 1, low: 0.71, high: 0.79 }).hair('back').braids({ to: 0.74, ribbons: 'd' }),
      says: [book('Hardly anybody here goes without embroidery, and the poor have a line or two.', 'TGH 29'), guess('The ribbons and stockings.', 'The books don\'t say.')],
    },
  ],
};
export default folk;
