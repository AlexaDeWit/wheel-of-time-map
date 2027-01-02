import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'andor', name: 'Andor', people: 'andoran',
  skin: ['skin1', 'skin2', 'skin2', 'skin3'], hair: ['hairbrown', 'hairlight', 'hairsandy', 'hairdark', 'hairred', 'hairgold'],
  says: [
    book('In a crowd in Caemlyn, people from Cairhien look shorter and paler than Andorans, and Tairens darker.', 'LoC 10'),
    book('They dress plainly beside many of their neighbors.', 'NS 4'),
    guess('The mix of hair from dark to red and gold.', 'The books show all of these in Andor, but never say how common each is.'),
  ],
  looks: [
    {
      id: 'villager', name: 'A man of the western villages', build: { frame: 'man' }, tall: [5.5, 6.1], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['green', 'blue', 'brown', 'russet'], b: ['cream', 'undyed'], c: ['graybrown', 'darkbrown', 'charcoal'], d: ['yellow', 'red', 'sky', 'rust'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.05 }).boots('leather').coat({ hem: 0.4, open: 10, stripes: [{ y: [0.66, 0.69], ink: 'd' }, { y: [0.72, 0.75], ink: 'd' }, { y: [0.45, 0.48], ink: 'd' }], sleeves: { cuff: 'd' } }).hair('short'),
      says: [book('Along the road to Caemlyn, men wear boots, trousers and coats, and are fond of bright stripes.', 'EotW 33'), guess('Where the stripes lie.', 'The books don\'t say which way they run.')],
    },
    {
      id: 'bonnet', name: 'A woman of the western villages', build: { frame: 'woman', girth: 1.05 }, tall: [5.1, 5.7], weight: 3.5, moves: ['stand', 'carry', 'walk'],
      dyes: { a: ['blue', 'green', 'graybrown', 'rust'], b: ['white', 'cream'], d: ['red', 'blue', 'green', 'mustard'], e: ['cream', 'sky', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06, flare: 0.4 }).apron('b', { stripes: 'd', bib: true }).hair('back').bonnet('e', 'd'),
      says: [book('White aprons worked with stripes, and bonnets so deep that they hide the face.', 'EotW 33'), guess('The stripes run down the apron.', 'The books don\'t say which way.')],
    },
    {
      id: 'farmer', name: 'A farmer at market', build: { frame: 'man', girth: 1.08 }, tall: [5.5, 6.05], weight: 2, moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'brown', 'gray'], b: ['undyed'], c: ['darkbrown', 'graybrown'], e: ['brown', 'straw', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05 }).shirt('b', { open: 20 }).boots('leather').vest('a', { hem: 0.5 }).belt('leather').hair('short').hat('brim', 'e').sack(),
      says: [book('Farmers come to the city in rough wool.', 'LoC 10'), guess('The hat, the vest and the sack.', 'To tell him from the people of the town.')],
    },
    {
      id: 'hawker', name: 'A hawker with a tray', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 1.5, where: 'town', moves: ['carry'],
      dyes: { a: ['russet', 'green', 'plum', 'graybrown'], b: ['cream', 'undyed'], d: ['mustard', 'red', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').skirt('a', { hem: 0.08 }).shirt('b', { hem: 0.6 }).vest('d', { open: 14 }).apron('b').hair('back').bun().kerchief('d', { cover: true }).tray(),
      says: [book('Hawkers cry their wares from trays in the streets of Caemlyn.', 'LoC 10'), guess('Everything she wears.', 'The books show the tray and not the clothes.')],
    },
    {
      id: 'merchant', name: 'A merchant', build: { frame: 'man', girth: 1.15, belly: 0.6 }, tall: [5.5, 6], weight: 1, where: 'town', moves: ['talk', 'walk', 'listen'],
      dyes: { a: ['charcoal', 'plum', 'navy', 'darkgreen'], b: ['white'], c: ['charcoal', 'darkbrown'], d: ['gold', 'crimson', 'teal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { to: 0.62 }).boots('darkleather').coat({ hem: 0.32, open: 12, edge: 'd', buttons: 'brass', sleeves: { cuff: 'd' } }).vest('d', { hem: 0.55, open: 4 }).hair('back'),
      says: [book('Merchants\' clothes have a finer cut than the rough wool of the farmers round them.', 'LoC 10'), guess('The bright vest and the trimmed edges.', 'To show what he can afford.')],
    },
    {
      id: 'guard', name: 'One of the Queen\'s Guard', build: { frame: 'man', girth: 1.06 }, tall: [5.7, 6.2], weight: 0.5, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.36, ink: 'crimson', split: 10, collar: 'none', sleeves: { cuff: 'white' } }).plate('steel').coatCollar('white').cloak('crimson', { hem: 0.12, open: 44, hood: 'none' }).hair('short').helmet('barred').sword().spear(8),
      says: [book('A red coat and cloak, a bright breastplate with a long white collar laid over it, and a conical helmet with bars before the face.', 'EotW 33', 'EotW 40', 'TFoH 55', 'LoC 5')],
    },
    {
      id: 'grandmother', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.6, moves: ['sit', 'stand'],
      dyes: { a: ['graybrown', 'plum', 'charcoal'], b: ['cream'], d: ['russet', 'gray', 'blue'] },
      wear: (t) => t.flesh().shoes('darkleather').dress({ hem: 0.055 }).apron('b').hair('back').bun().shawl('d', { fringe: 'b' }),
      says: [inferred('Plain clothes.', 'Andorans in the streets of Tar Valon are plainly dressed.', 'NS 4'), guess('The shawl.', 'For her age.')],
    },
    {
      id: 'grandfather', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.8], weight: 0.6, moves: ['staff', 'sit'],
      dyes: { a: ['graybrown', 'darkgreen', 'gray'], c: ['darkbrown', 'charcoal'], e: ['brown', 'graybrown'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.04 }).boots('leather').coat({ hem: 0.36, open: 8, buttons: 'wood' }).hair('thin').beard('full').hat('brim', 'e').shaft(4.8),
      says: [inferred('Plain clothes.', 'Andorans in the streets of Tar Valon are plainly dressed.', 'NS 4'), guess('The beard, the hat and the stick.', 'For his age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 1, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'russet', 'blue'], c: ['graybrown', 'darkbrown'], d: ['yellow', 'red', 'sky'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.03 }).shoes('leather').coat({ hem: 0.42, collar: 'none', stripes: [{ y: [0.66, 0.7], ink: 'd' }] }).hair('full'),
      says: [inferred('A striped coat like a grown man\'s.', 'The stripes are the fashion of these villages.', 'EotW 33')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.3, 4.6], weight: 1, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['blue', 'green', 'russet', 'graybrown'], b: ['white', 'cream'], d: ['red', 'blue', 'mustard'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.19, flare: 0.32 }).apron('b', { hem: 0.24, flare: 0.32, long: 0.19, stripes: 'd' }).hair('back').long(0.74),
      says: [inferred('A striped apron.', 'Grown women wear such aprons along the road to Caemlyn.', 'EotW 33'), inferred('Loose hair.', 'In a village on the same road the women leave theirs unbraided.', 'EotW 31'), guess('The short hem.', 'For running.')],
    },
  ],
};
export default folk;
