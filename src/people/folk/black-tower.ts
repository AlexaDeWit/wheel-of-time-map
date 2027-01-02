import { book, guess, inferred, type Folk } from '../format';

const BLACK = 'They wear the black coat as the others do. The books describe the coat and seldom what goes under it.';
const folk: Folk = {
  id: 'black-tower', name: 'The Black Tower', people: 'andoran',
  skin: ['skin1', 'skin2', 'skin2', 'skin3', 'skin3', 'skin4', 'skin5'], hair: ['hairblack', 'hairdark', 'hairbrown', 'hairbrown', 'hairlight', 'hairred', 'hairgold'],
  says: [
    book('The men come from nearly every land. In one crowd of them stand a Shienaran with his topknot, two Taraboners in veils, and pale, short men from Cairhien.', 'LoC 42'),
    guess('The topknots and the veils are left out.', 'A few men wore them among more than a hundred.'),
  ],
  looks: [
    {
      id: 'soldier', name: 'A Soldier of the Black Tower', build: { frame: 'man' }, tall: [5.4, 6.2], weight: 5, moves: ['walk', 'stand', 'talk', 'listen', 'sit', 'lean'],
      dyes: {},
      wear: (t) => t.flesh().shirt('cream').breeches('black', { to: 0.64 }).boots('black').coat({ hem: 0.34, ink: 'black', split: 7, loose: 0.03 }).hair('short'),
      says: [book('A close-fitting black coat with a high collar. On a Soldier’s there is no pin.', 'LoC 42', 'AMoL 3'), guess('Black breeches and boots.', BLACK)],
    },
    {
      id: 'dedicated', name: 'One of the Dedicated', build: { frame: 'man', girth: 1.03 }, tall: [5.5, 6.2], weight: 2, moves: ['stand', 'walk', 'talk', 'listen', 'guard', 'sit', 'lean'],
      dyes: {},
      wear: (t) => t.flesh().shirt('cream').breeches('black', { to: 0.64 }).boots('black').coat({ hem: 0.34, ink: 'black', split: 7, loose: 0.03 }).pins('sword').hair('back').sword(),
      says: [book('The silver sword on his collar says that he is Dedicated.', 'LoC 42'), book('One of the Dedicated who goes to meet sisters has a sword at his hip.', 'KoD epi'), guess('Black breeches and boots.', BLACK)],
    },
    {
      id: 'ashaman', name: 'An Asha’man', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6.3], weight: 1, moves: ['proud', 'walk', 'talk', 'listen', 'stand'],
      dyes: {},
      wear: (t) => t.flesh().shirt('white').breeches('black', { to: 0.64 }).boots('black').coat({ hem: 0.34, ink: 'black', split: 7, loose: 0.03 }).pins('sword', 'dragon').hair('short').beard('full').sword(),
      says: [book('A sword in silver on one side of the collar, and a winding dragon in red and gold on the other.', 'LoC 42', 'KoD epi'), guess('His beard, and black breeches and boots.', BLACK)],
    },
    {
      id: 'old-soldier', name: 'An old man in a black coat', build: { frame: 'elder' }, tall: [5.2, 5.8], weight: 0.6, moves: ['stand', 'walk', 'sit', 'listen'],
      dyes: {},
      wear: (t) => t.flesh().shirt('cream').breeches('black', { to: 0.64 }).boots('black').coat({ hem: 0.34, ink: 'black', split: 7, loose: 0.03 }).hair('thin', 'hairgray'),
      says: [book('There are boys and old men among them.', 'WH pro'), guess('How bald he is.', 'The books describe no one like him closely, apart from a few with names.')],
    },
    {
      id: 'swordsman', name: 'A man at sword practice', build: { frame: 'man', girth: 1.04 }, tall: [5.5, 6.2], weight: 0, moves: ['drill'],
      dyes: { c: ['black', 'charcoal', 'black'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.03, to: 0.64 }).belt('leather').boots('black').hair('short').laths(),
      says: [book('A line of men went through the forms with practice swords, bare to the waist, under an old master of the sword.', 'LoC 42'), inferred('The swords are bundles of thin laths.', 'So are the practice swords that Rand uses in Caemlyn.', 'LoC 1')],
    },
    {
      id: 'archer', name: 'A man at the butts', build: { frame: 'man', girth: 1.05 }, tall: [5.7, 6.3], weight: 0, moves: ['draw'],
      dyes: {},
      wear: (t) => t.flesh().shirt('cream').breeches('black', { to: 0.64 }).boots('black').coat({ hem: 0.34, ink: 'black', split: 7, loose: 0.03 }).hair('short').longbow().quiver(),
      says: [book('One of the men from the Two Rivers still keeps a bow.', 'AMoL 4'), guess('That he practices here.', 'The guidebook gives the training grounds a row of butts, without the archers.')],
    },
    {
      id: 'pupil', name: 'A farmer who wants to learn', build: { frame: 'man', girth: 1.04 }, tall: [5.4, 6.1], weight: 0, moves: ['stand', 'walk', 'listen', 'talk', 'carry'],
      dyes: { a: ['brown', 'graybrown', 'russet', 'green', 'gray'], b: ['undyed', 'cream'], c: ['darkbrown', 'graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.05 }).boots('leather').coat({ hem: 0.38, open: 10 }).hair('short'),
      says: [book('One of the first has a farmer’s rough coat and worn boots.', 'LoC 3'), guess('The colors.', 'The book leaves them out.')],
    },
    {
      id: 'wife', name: 'A woman of the village', build: { frame: 'woman', girth: 1.03 }, tall: [5, 5.7], weight: 2, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['brown', 'brown', 'graybrown', 'blue', 'green', 'rust'], b: ['cream', 'undyed', 'white'], d: ['gray', 'russet', 'cream', 'darkgreen'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.4 }).apron('b').hair('back').bun().shawl('d'),
      says: [book('Wives and families live in the village. One of the women is dressed in brown wool.', 'WH pro'), guess('The apron, the shawl and the other colors.', 'The book only says that the women were bundled up against the cold.')],
    },
    {
      id: 'carrier', name: 'A woman with a basket', build: { frame: 'woman' }, tall: [5, 5.6], weight: 1, moves: ['carry', 'hold'],
      dyes: { a: ['brown', 'graybrown', 'plum', 'blue'], b: ['cream', 'undyed'], d: ['russet', 'mustard', 'gray'], e: ['rust', 'straw', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.4 }).apron('b').hair('back').kerchief('d', { cover: true }).basket('straw', 'e'),
      says: [book('Women carry baskets to the quartermaster’s storehouse.', 'WH pro'), guess('Her kerchief, and what is in the basket.', 'The book doesn’t say.')],
    },
    {
      id: 'child', name: 'A child of the village', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 2, moves: ['walk', 'stand'],
      dyes: { a: ['russet', 'green', 'blue', 'mustard'], c: ['graybrown', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.03 }).shoes('leather').coat({ hem: 0.42, collar: 'none' }).hair('full'),
      says: [book('Children run about among the squares of men.', 'WH pro', 'ToM 46'), guess('Their clothes.', 'The books tell of their games and not of their coats.')],
    },
    {
      id: 'mason', name: 'A mason of the Craft Town', build: { frame: 'man', girth: 1.1 }, tall: [5.4, 6], weight: 0, moves: ['hammer', 'walk', 'stand', 'talk', 'listen'],
      dyes: { b: ['undyed', 'gray', 'rust', 'blue'], c: ['graybrown', 'darkbrown', 'charcoal'], d: ['leather', 'darkleather'] },
      wear: (t) => t.flesh().shirt('b', { sleeves: { to: 0.5, loose: 0.05 } }).breeches('c', { baggy: 0.05 }).boots('leather').apron('d', { hem: 0.3, bib: true }).hair('short').beard('full').hammer(),
      says: [book('The Craft Town has masons, carpenters, metalsmiths and tailors.', 'WH pro'), guess('What they wear at work.', 'The book doesn’t say.')],
    },
    {
      id: 'workman', name: 'A workman of the Craft Town', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 6], weight: 0, moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'russet', 'olive'], b: ['undyed', 'cream'], c: ['darkbrown', 'graybrown'], e: ['brown', 'straw', 'gray'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05 }).shirt('b', { open: 15 }).boots('leather').vest('a', { hem: 0.5 }).belt('leather').hair('short').hat('brim', 'e').sack(),
      says: [book('Workmen drive carts and wagons through the village.', 'WH pro'), guess('What he wears and carries.', 'The book doesn’t say.')],
    },
    {
      id: 'captive', name: 'A sister who was taken', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0, moves: ['stand', 'walk', 'listen', 'sit'],
      dyes: { a: ['crimson', 'charcoal', 'navy', 'gray', 'darkgreen', 'plum'], d: ['gray', 'charcoal', 'brown'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.03, flare: 0.4 }).cloak('d', { open: 40, hood: 'none' }).hair('back').long(0.76),
      says: [book('Fifty-one Aes Sedai live here as captives in the first winter. One wears wool of a red that is nearly black, and a gray cloak lined with fur.', 'WH pro'), guess('The other colors. No shawls are shown.', 'The book describes few of their clothes.')],
    },
  ],
};
export default folk;
