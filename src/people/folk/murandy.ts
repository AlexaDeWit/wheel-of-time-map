import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'murandy', name: 'Murandy', people: 'murandian',
  skin: ['skin2', 'skin2', 'skin1', 'skin3'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairred'],
  says: [
    book('Men curl their mustaches, and two merchants also grow a small tuft of beard at the tip of the chin.', 'NS 4', 'LoC 5', 'LoC 52', 'TGS 42'),
    guess('Their skin and hair.', 'The books describe few of them.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man', girth: 0.96 }, tall: [5.6, 6.1], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['brown', 'blue', 'olive', 'plum', 'russet'], c: ['graybrown', 'charcoal', 'gray'], e: ['darkbrown', 'charcoal', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.28, flare: 0.12 }).hair('short').beard('curled').hat('tall', 'e'),
      says: [book('A coat that hangs to the knee.', 'LoC 5', 'ACoS 34'), book('High-crowned hats in the streets of Lugard.', 'TFoH 11')],
    },
    {
      id: 'townswoman', name: 'A woman of Lugard', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 2.5, where: 'town', moves: ['walk', 'stand', 'talk'],
      dyes: { a: ['gray', 'brown', 'blue', 'green'], b: ['red', 'yellow', 'teal', 'rust'], f: ['cream', 'mustard', 'sky'], d: ['red', 'yellow', 'green', 'purple'] },
      wear: (t) => t.flesh().shoes('leather').bareLegs(0.7).dress({ hem: 0.1, flare: 0.36 }).apron('b', { hem: 0.16, flare: 0.36, long: 0.1, stripes: 'f' }).hair('back').kerchief('d', { cover: true }),
      says: [book('A skirt that shows the ankles, a colorful apron that may be striped, and the head wrapped in a bright scarf.', 'TFoH 11'), book('Others there have loose hair, no apron and still shorter skirts.', 'TFoH 11')],
    },
    {
      id: 'villager', name: 'A village woman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 2, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['brown', 'green', 'blue', 'gray'], b: ['red', 'yellow', 'sky', 'rose'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06, flare: 0.36 }).apron('b', { hem: 0.09, flare: 0.36, long: 0.06, wide: 16 }).hair('back').braid({ over: false, tie: 'b' }),
      says: [book('Village dresses have long, colorful aprons, too narrow to be of any use.', 'ACoS 14'), guess('The braid.', 'The books don\'t say.')],
    },
    {
      id: 'farmwife', name: 'A farmwife', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 1.2, moves: ['stand', 'walk'],
      dyes: { a: ['darkbrown', 'charcoal', 'gray'], b: ['undyed', 'palegray', 'cream'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.34 }).hair('back').bonnet('b'),
      says: [book('A farm family wears dark, rough wool, and the girls deep bonnets.', 'ACoS 12')],
    },
    {
      id: 'hinderstap', name: 'A villager in a mended vest', build: { frame: 'man' }, tall: [5.5, 6], weight: 1.5, moves: ['walk', 'talk'],
      dyes: { a: ['purple', 'darkgreen', 'brown', 'crimson'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('cream', { sleeves: { to: 0.7, loose: 0.07 } }).breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').vest('a').hair('short').beard('curled'),
      says: [book('In the village of Hinderstap men wear vests, torn and carefully mended. Their green cloaks, not drawn here, are of a velvety cloth.', 'TGS 27'), inferred('The curled mustache.', 'As elsewhere in the land.', 'LoC 5'), guess('Men of other villages wear vests too.', 'The books describe no other so closely.')],
    },
    {
      id: 'dandy', name: 'A dandy', build: { frame: 'man', girth: 0.96 }, tall: [5.7, 6.1], weight: 0.5, where: 'town', moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['red', 'yellow', 'green', 'sky'] },
      wear: (t) => t.flesh().shirt('white').breeches('cream', { to: 0.62 }).boots('black').coat({ hem: 0.28, flare: 0.14, buttons: 'silver' }).sword().hair('back').beard('tufted'),
      says: [book('Two lords wear long coats in bright silk, curled mustaches, and swords with ornate hilts. Other dandies go in bright coats.', 'LoC 5', 'NS 4'), book('The tuft on the chin is that of two merchants.', 'LoC 52')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.3, 5.8], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'brown', 'plum'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown').shoes('leather').coat({ hem: 0.28, flare: 0.1 }).hair('thin').beard('curled'),
      says: [inferred('The long coat and the curled mustache.', 'As younger men wear them.', 'LoC 5')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'brown', 'darkgreen'], b: ['red', 'yellow', 'sky'], d: ['russet', 'purple', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.055, flare: 0.32 }).apron('b', { hem: 0.1, flare: 0.32, long: 0.055, wide: 16 }).hair('back').kerchief('d', { cover: true }),
      says: [inferred('A long, narrow apron, and a scarf round her head.', 'Village women wear the one and women of Lugard the other.', 'ACoS 14', 'TFoH 11')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['yellow', 'rust', 'blue'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.06, to: 0.85 }).barefoot().vest('a').hair('full'),
      says: [book('Children play in the ruts that wagons leave in the streets of Lugard.', 'TFoH 11'), guess('His clothes.', 'The books don\'t say.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['darkbrown', 'charcoal', 'gray', 'graybrown'], b: ['undyed', 'cream', 'palegray'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.17, flare: 0.3 }).hair('back').bonnet('b'),
      says: [book('The small girls of one farm family wear deep bonnets and dark, rough wool.', 'ACoS 12'), guess('That girls in the towns do too.', 'The passage is about a farm.')],
    },
  ],
};
export default folk;
