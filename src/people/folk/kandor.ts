import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'kandor', name: 'Kandor', people: 'kandori',
  skin: ['skin2', 'skin3', 'skin3', 'skin4', 'skin5'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairlight'],
  says: [book('Even for a day\'s work, clothes are bright with embroidery.', 'NS 15', 'NS 20'), guess('Their skin and hair.', 'The books describe too few people of Kandor to tell.')],
  looks: [
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['walk', 'hoe', 'stand'],
      dyes: { a: ['russet', 'green', 'blue', 'brown'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown', 'navy'], d: ['red', 'yellow', 'sky', 'gold'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.12, to: 0.78, stitch: 'd' }).boots('leather').coat({ hem: 0.44, open: 8, edge: 'd', sleeves: { cuff: 'd' } }).furCollar('darkbrown').hair('short').beard('forked'),
      says: [book('Baggy breeches stitched with bright patterns, and a narrow collar of fur.', 'NS 15', 'NS 20'), book('Many men of Kandor fork their beards.', 'LoC 5', 'LoC 10')],
    },
    {
      id: 'farmwife', name: 'A farm woman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'green', 'blue', 'mustard'], c: ['navy', 'plum', 'darkgreen', 'russet'], d: ['yellow', 'sky', 'white', 'rose'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.17, to: 0.97, stitch: 'd' }).boots('leather').coat({ hem: 0.42, edge: 'd', belt: 'd', sleeves: { cuff: 'd' } }).furCollar('graybrown').hair('back').braids({ ribbons: 'd' }),
      says: [book('Women on the farms wear wide trousers, embroidered like the men\'s, with ribbons.', 'NS 15', 'NS 20'), guess('The ribbons are in her hair.', 'The books show ribbons, and this is one place for them.')],
    },
    {
      id: 'merchant', name: 'A merchant of the guild', build: { frame: 'man', girth: 1.14, belly: 0.5 }, tall: [5.5, 6], weight: 1, moves: ['listen', 'talk', 'walk'],
      dyes: { a: ['navy', 'darkgreen', 'plum', 'charcoal'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { to: 0.75 }).boots('black').coat({ hem: 0.3 }).furCollar('black').chains('silver', { n: 4 }).hair('back').beard('forked'),
      says: [book('Silver chains across the chest are the sign of the merchants\' guild. Many wear earrings too.', 'NS 4', 'NS 15', 'LoC 5'), guess('The number of chains.', 'The books tell that they mean something, and not to everyone what.')],
    },
    {
      id: 'merchantwoman', name: 'A woman of the guild', build: { frame: 'woman', girth: 1.1 }, tall: [5.1, 5.6], weight: 1, moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['crimson', 'navy', 'darkgreen', 'plum'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.045, trim: 'silver' }).furCollar('black').chains('silver', { n: 4 }).hair('back').bun(),
      says: [book('Women trade here as men do, and wear the guild\'s chains.', 'NS 15', 'LoC 5'), guess('The dress under the chains.', 'The books show the chains more than the cloth.')],
    },
    {
      id: 'guard', name: 'A city guard', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.1], weight: 0.7, moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('graybrown', { to: 0.75 }).boots('darkleather').mail('darksteel', 0.38).surcoat('green', { badge: 'red', device: 'horse', hem: 0.33 }).belt('leather', { off: 0.19 }).sword().helmet('pot').spear(7.5, 3.3),
      says: [book('A green tabard with the Red Horse of Kandor.', 'NS 22'), guess('The mail and the plain helmet.', 'To go with the tabard.')],
    },
    {
      id: 'elder', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.8, moves: ['sit', 'stand'],
      dyes: { a: ['plum', 'navy', 'russet'], d: ['yellow', 'red', 'sky'], e: ['red', 'green', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, stripes: [{ y: [0.1, 0.13], ink: 'd' }, { y: [0.17, 0.185], ink: 'e' }] }).furCollar('graybrown').hair('back').kerchief('e', { cover: true }),
      says: [inferred('Embroidered bands on a plain dress.', 'Bright stitching is on everybody\'s clothes.', 'NS 15', 'NS 20'), guess('The kerchief.', 'For her age.')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['red', 'green', 'blue'], c: ['navy', 'graybrown', 'russet'], d: ['yellow', 'sky', 'white'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.09, to: 0.8, stitch: 'd' }).boots('leather', { to: 0.16 }).coat({ hem: 0.44, edge: 'd', sleeves: { cuff: 'd' } }).hair('full'),
      says: [inferred('Baggy breeches and bright stitching, like their parents.', 'The whole countryside dresses so.', 'NS 15', 'NS 20')],
    },
  ],
};
export default folk;
