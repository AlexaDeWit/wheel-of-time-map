import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'kandor', name: 'Kandor', people: 'kandori',
  skin: ['skin2', 'skin3', 'skin3', 'skin4', 'skin5'], hair: ['hairblack', 'hairblack', 'hairdark'],
  says: [book('Country people wear bright embroidery when they come to town and on feast days. Merchants dress more soberly.', 'NS 15', 'NS 20'), guess('Their skin and hair.', 'The few whose hair is told mostly have it black, and their skin is hardly mentioned.')],
  looks: [
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['walk', 'hoe', 'stand'],
      dyes: { a: ['russet', 'green', 'blue', 'brown'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown', 'navy'], d: ['red', 'yellow', 'sky', 'gold'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.12, to: 0.63, stitch: 'd' }).boots('leather').coat({ hem: 0.44, open: 8, edge: 'd', sleeves: { cuff: 'd' } }).furCollar('darkbrown').hair('short').beard('forked'),
      says: [book('Baggy breeches stitched with bright patterns, and a narrow collar of fur.', 'NS 15', 'NS 20'), book('Many men of Kandor fork their beards.', 'LoC 5', 'LoC 10')],
    },
    {
      id: 'farmwife', name: 'A farm woman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'green', 'blue', 'mustard'], c: ['navy', 'plum', 'darkgreen', 'russet'], d: ['yellow', 'sky', 'white', 'rose'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.17, to: 0.97, stitch: 'd' }).boots('leather').coat({ hem: 0.42, edge: 'd', belt: 'd', sleeves: { cuff: 'd' } }).furCollar('graybrown').hair('back').braids({ ribbons: 'd' }),
      says: [book('Women on the farms wear wide trousers, embroidered like the men\'s, with ribbons.', 'NS 15', 'NS 20'), book('Some wear colored ribbons in their hair.', 'NS 15')],
    },
    {
      id: 'merchant', name: 'A merchant of the guild', build: { frame: 'man', girth: 1.14, belly: 0.5 }, tall: [5.5, 6], weight: 1, where: 'town', moves: ['listen', 'talk', 'walk'],
      dyes: { a: ['navy', 'darkgreen', 'plum', 'charcoal'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { to: 0.62 }).boots('black').coat({ hem: 0.3 }).furCollar('black').chains('silver', { n: 3 }).hair('back').beard('forked'),
      says: [book('Silver chains across the chest are the sign of the merchants\' guild. Many wear earrings too.', 'NS 4', 'NS 15', 'LoC 5', 'WH 26'), book('Three chains mark a master merchant. Others wear two.', 'TSR 13', 'NS 24')],
    },
    {
      id: 'merchantwoman', name: 'A woman of the guild', build: { frame: 'woman', girth: 1.1 }, tall: [5.1, 5.6], weight: 1, where: 'town', moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['crimson', 'navy', 'darkgreen', 'plum'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.045, trim: 'silver' }).furCollar('black').chains('silver', { n: 2 }).hair('back').bun(),
      says: [book('Women trade here as men do, and wear the guild\'s chains.', 'NS 23', 'NS 24', 'WH 16'), guess('The dress under the chains.', 'The books show the chains more than the cloth.')],
    },
    {
      id: 'guard', name: 'A guard of the palace', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.1], weight: 0.3, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('red', { to: 0.62 }).boots('green', { to: 0.26 }).shirt('red').plate('steel', { low: 0.6 }).surcoat('green', { badge: 'red', device: 'horse', hem: 0.36 }).belt('leather', { off: 0.23 }).hair('cropped').helmet('barred', 'red').halberd(7.5, ['red', 'green']),
      says: [book('At the Aesdaishar Palace they wear a green tabard with the Red Horse over a breastplate, a red helmet, red breeches and high green boots, and carry halberds with red and green streamers.', 'NS 22')],
    },
    {
      id: 'elder', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['sit', 'stand'],
      dyes: { a: ['plum', 'navy', 'russet'], d: ['yellow', 'red', 'sky'], e: ['red', 'green', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, stripes: [{ y: [0.1, 0.13], ink: 'd' }, { y: [0.17, 0.185], ink: 'e' }] }).furCollar('graybrown').hair('back').kerchief('e', { cover: true }),
      says: [inferred('Embroidered bands on her clothes.', 'Bright stitching is on country people\'s best.', 'NS 15', 'NS 20'), guess('The dress and the kerchief.', 'Most country women whom the books show wear wide trousers.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { a: ['brown', 'navy', 'russet'], c: ['graybrown', 'darkbrown'], d: ['yellow', 'sky', 'red'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.1, to: 0.63, stitch: 'd' }).boots('leather').coat({ hem: 0.38, edge: 'd' }).furCollar('graybrown').hair('thin').beard('forked').shaft(4.8),
      says: [book('Many men of Kandor fork their beards.', 'LoC 5', 'LoC 10'), inferred('Stitched breeches and a collar of fur.', 'Farmers wear them to town.', 'NS 15', 'NS 20'), guess('The stick.', 'For his age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'green', 'blue'], c: ['navy', 'graybrown', 'russet'], d: ['yellow', 'sky', 'white'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.09, to: 0.8, stitch: 'd' }).boots('leather', { to: 0.16 }).coat({ hem: 0.44, edge: 'd', sleeves: { cuff: 'd' } }).hair('full'),
      says: [inferred('Baggy breeches and bright stitching, like his parents\'.', 'Country people dress so when they come to town.', 'NS 15', 'NS 20')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.3, 4.6], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'green', 'blue', 'mustard'], c: ['navy', 'plum', 'russet'], d: ['yellow', 'sky', 'white'] },
      wear: (t) => t.flesh().breeches('undyed', { to: 0.99 }).boots('leather', { to: 0.14 }).skirt('c', { hem: 0.25, flare: 0.3 }).coat({ hem: 0.46, flare: 0.3, edge: 'd', belt: 'd', sleeves: { cuff: 'd' } }).hair('back').braids({ to: 0.74, ribbons: 'd' }),
      says: [inferred('A skirt to the knee.', 'A sister from Kandor thinks of a young girl as somebody in such a skirt.', 'AMoL 37'), inferred('Ribbons and bright edges.', 'Country women wear both when they come to town.', 'NS 15', 'NS 20')],
    },
  ],
};
export default folk;
