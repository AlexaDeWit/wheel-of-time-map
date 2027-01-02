import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'ebou-dar', name: 'Ebou Dar', people: 'altaran',
  skin: ['skin3', 'skin4', 'skin4', 'skin5'], hair: ['hairblack', 'hairblack', 'hairblack', 'hairdark'],
  says: [
    book('Dark hair, and mostly eyes that are nearly black. Olive skin is thought typical.', 'LoC 48', 'ACoS 37'),
    book('All the women and many of the men wear large hoops in their ears.', 'LoC 47'),
  ],
  looks: [
    {
      id: 'vest', name: 'A man in a long vest', build: { frame: 'man' }, tall: [5.4, 6], weight: 3, moves: ['stand', 'walk', 'talk', 'dance', 'pipe'],
      dyes: { a: ['red', 'yellow', 'teal', 'green', 'purple', 'sky'], c: ['graybrown', 'undyed', 'charcoal', 'brown'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.4, open: 12 }).belt('leather', { knife: true, off: 0.12 }).hair('short').earrings('brass', { r: 0.075 }),
      says: [book('Men and women alike wear long curved knives in their belts.', 'LoC 47', 'LoC 52'), book('A long vest, often bright and often with no shirt under it.', 'LoC 47', 'LoC 52'), book('In the poorer streets the hoops are brass.', 'LoC 52'), guess('The breeches.', 'The books describe only those of palace servants, which are white.')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5, 5.5], weight: 3, moves: ['talk', 'walk', 'stand', 'listen', 'dance'],
      dyes: { a: ['cream', 'sky', 'palegray', 'yellow', 'undyed'], d: ['red', 'teal', 'green', 'purple', 'rust', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.44 }).dress({ hem: 0.05, flare: 0.44, neck: 'narrow', hitch: true }).marriageKnife('silver').belt('leather', { knife: true, off: 0.11 }).hair('back').long(0.79).earrings('gold', { r: 0.075 }),
      says: [book('A pale dress with a deep, narrow neck, and a skirt gathered up on one side to show bright petticoats.', 'LoC 47'), book('Wives wear a knife that hangs hilt down from a close necklace. Stones in the hilt stand for children.', 'LoC 47', 'LoC 48', 'ACoS 16')],
    },
    {
      id: 'guildsman', name: 'A weaver', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 1, where: 'city', moves: ['walk', 'talk', 'stand', 'dance'],
      dyes: { a: ['white', 'cream'], d: ['blue', 'rust', 'green'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.09 } }).breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.42, open: 12, stripes: 'd' }).hair('short').earrings('gold', { r: 0.075 }).belt('leather', { knife: true, off: 0.12 }),
      says: [book('Weavers can be told by upright stripes on their vests.', 'ACoS 14'), book('Women of the guild wear such vests too.', 'ACoS 17')],
    },
    {
      id: 'saltworker', name: 'A saltworker', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.9], weight: 1, where: 'city', moves: ['shoulder', 'walk', 'dance'],
      dyes: { c: ['graybrown', 'undyed'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.07, to: 0.84 }).shoes('leather').vest('white', { hem: 0.44, open: 12 }).hair('short').earrings('brass', { r: 0.075 }).sack('white'),
      says: [book('The saltworkers\' guild wears white vests.', 'ACoS 14'), guess('The sack.', 'It holds salt.')],
    },
    {
      id: 'wise-woman', name: 'A Wise Woman', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0.5, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['gray', 'brown', 'navy'], d: ['palegray', 'green', 'sky'], hair: ['hairgray', 'hairdark', 'hairblack'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.44 }).dress({ hem: 0.05, flare: 0.44, neck: 'narrow', hitch: true, belt: 'red' }).sash('red', { tail: false }).hair('back').bun().earrings('gold', { r: 0.075 }),
      says: [book('A red belt marks a Wise Woman, who heals. Some who wear it go in sober colors.', 'ACoS 23', 'ACoS 37')],
    },
    {
      id: 'lady', name: 'A lady with a parasol', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0.5, where: 'city', moves: ['guard'],
      dyes: { a: ['green', 'sky', 'rose', 'teal'], d: ['white', 'blue', 'yellow'], e: ['yellow', 'red', 'green', 'sky'] },
      wear: (t) => t.flesh().shoes('gold').petticoat('d', { hem: 0.04, flare: 0.56 }).dress({ hem: 0.04, flare: 0.56, neck: 'oval', hitch: true, trim: 'cream' }).marriageKnife('gold', 'white').hair('back').long(0.74).earrings('gold', { r: 0.075 }).parasol('e', 'e'),
      says: [book('Well-dressed women watch the races from under bright parasols.', 'ACoS 14'), book('Noblewomen don\'t share the deep neckline of the others. The Queen has lace up to her chin, and an oval opening under it where a knife hangs from a necklace of woven gold.', 'LoC 48', 'ACoS 16'), guess('Other ladies dress like the Queen.', 'She is the only one described closely.')],
    },
    {
      id: 'palace-guard', name: 'A guard of the Tarasin Palace', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.1], weight: 0.3, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('white', { baggy: 0.14, to: 0.62 }).boots('darkgreen').coat({ hem: 0.42, ink: 'green', split: 4 }).plate('brass').hair('cropped').helmet('conical', 'brass').twist('white', 'green').halberd(8),
      says: [book('A gilded breastplate over a green coat, baggy white trousers in dark green boots, and a golden helmet wrapped in twists of white cloth under green cords, with the ends down the back. Even the halberds are gilded.', 'ACoS 16'), guess('The halberd is steel here.', 'A simplification.')],
    },
    {
      id: 'lord', name: 'A man with his coat as a cape', build: { frame: 'man', girth: 0.97 }, tall: [5.5, 6], weight: 0.6, where: 'city', moves: ['stand', 'walk', 'listen'],
      dyes: { a: ['crimson', 'purple', 'teal', 'sky'], d: ['gold', 'cream', 'silver'], c: ['cream', 'charcoal'], e: ['black', 'navy', 'crimson'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.1 } }).breeches('c', { to: 0.62 }).boots('black').sword().cloak('a', { hem: 0.42, open: 52, trim: 'd', hood: 'none' }).chains('gold', { n: 1, low: 0.78, wide: 30 }).hair('back').long(0.8).earrings('gold', { r: 0.075 }).hat('tall', 'e'),
      says: [book('Rich men sling a silk coat about the shoulders, too small ever to be put on, held by a chain of gold or silver between its embroidered lapels.', 'LoC 52', 'ACoS 14'), book('High-crowned velvet hats and slender swords at the races.', 'ACoS 14')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.8, 5.2], weight: 0.6, moves: ['sit', 'stand'],
      dyes: { a: ['palegray', 'undyed', 'sky'], d: ['red', 'green', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.4 }).dress({ hem: 0.05, flare: 0.4, neck: 'narrow', hitch: true }).apron('white', { hem: 0.24, flare: 0.4, wide: 26, long: 0.05 }).marriageKnife('silver').hair('back').bun().earrings('gold', { r: 0.075 }),
      says: [inferred('The same dress and knife.', 'A cook of middle years wears her knife outside a white apron.', 'ACoS 23')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 1.3, moves: ['walk', 'squat'],
      dyes: { a: ['red', 'yellow', 'teal', 'undyed'], c: ['graybrown', 'undyed'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.07, to: 0.8 }).barefoot().vest('a', { open: 12 }).hair('short'),
      says: [guess('A vest like a man\'s, and bare feet.', 'The books tell of children in the streets, but of their clothes only one red dress.')],
    },
    // Indoors.
    {
      id: 'patron', name: 'A man at a table', build: { frame: 'man' }, tall: [5.4, 6], weight: 0, moves: ['lean', 'sit', 'stand', 'talk'],
      dyes: { a: ['red', 'yellow', 'teal', 'green', 'purple', 'sky'], c: ['graybrown', 'undyed', 'charcoal', 'brown'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.5, open: 12 }).hair('short').earrings('brass', { r: 0.075 }),
      says: [book('A bright vest, often with no shirt under it.', 'LoC 47', 'LoC 52'), guess('It is shorter here than in the street.', 'So that he can sit down in it.')],
    },
    {
      id: 'flutist', name: 'A woman with a flute', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['pipe'],
      dyes: { a: ['cream', 'sky', 'yellow'], d: ['red', 'teal', 'purple'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.4 }).dress({ hem: 0.05, flare: 0.4, neck: 'narrow', hitch: true }).hair('back').long(0.79).earrings('gold', { r: 0.075 }).shaft(1.7, 0.85, { thick: 0.035 }),
      says: [book('Women play the flute at the inns.', 'LoC 47', 'ACoS 17'), guess('The flute is held straight, and is of wood.', 'The books only name it.')],
    },
    {
      id: 'server', name: 'A serving woman with a tray', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['carry', 'hold'],
      dyes: { a: ['cream', 'palegray', 'undyed'], d: ['red', 'green', 'blue', 'teal'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.4 }).dress({ hem: 0.05, flare: 0.4, neck: 'narrow', hitch: true }).apron('white', { hem: 0.3, flare: 0.4, wide: 26, long: 0.05 }).hair('back').bun().earrings('gold', { r: 0.075 }).tray('wood', ['rust', 'cream', 'gold']),
      says: [book('A girl at the inn sweeps in a white apron.', 'ACoS 22'), guess('The tray.', 'For what the kitchen sends out.')],
    },
    {
      id: 'cook', name: 'A cook', build: { frame: 'woman', girth: 1.18 }, tall: [5, 5.4], weight: 0, moves: ['knead', 'stand', 'talk'],
      dyes: { a: ['palegray', 'undyed', 'sky'], d: ['red', 'green', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.4 }).dress({ hem: 0.05, flare: 0.4, neck: 'narrow', hitch: true, sleeves: { to: 0.5 } }).apron('white', { hem: 0.2, flare: 0.4, wide: 30, long: 0.05, bib: true }).marriageKnife('silver').hair('back').bun().earrings('gold', { r: 0.075 }),
      says: [book('A cook of middle years wears her marriage knife outside a white apron.', 'ACoS 23')],
    },
    {
      id: 'palace-maid', name: 'A maid of the Tarasin Palace', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: {},
      wear: (t) => t.flesh().shoes('black').petticoat('green', { hem: 0.05, flare: 0.4 }).dress({ hem: 0.05, ink: 'white', flare: 0.4, neck: 'narrow', hitch: true }).badge('green', 'disc').hair('short').earrings('gold', { r: 0.06 }),
      says: [book('A white dress with a deep, narrow neckline, sewn up on the left to the knee over a green petticoat, and the queen\'s green Anchor and Sword on the left breast.', 'LoC 48', 'ACoS 16'), guess('The emblem is a round patch here.', 'At this size nobody could tell an anchor from a sword.')],
    },
    {
      id: 'palace-man', name: 'A serving man of the Tarasin Palace', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['walk', 'stand', 'listen'],
      dyes: {},
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.1 } }).breeches('white', { baggy: 0.05 }).shoes('black').vest('green', { hem: 0.38, open: 12 }).hair('short').earrings('gold', { r: 0.06 }),
      says: [book('White breeches, and a long green vest over a white shirt with wide sleeves.', 'LoC 48')],
    },
    {
      id: 'palace-waiter', name: 'A serving man with a silver tray', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['carry', 'hold'],
      dyes: {},
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.1 } }).breeches('white', { baggy: 0.05 }).shoes('black').vest('green', { hem: 0.38, open: 12 }).hair('short').earrings('gold', { r: 0.06 }).tray('silver', ['cream', 'gold', 'rust']),
      says: [book('White breeches, and a long green vest over a white shirt with wide sleeves.', 'LoC 48'), book('Servants hurry along the corridors with trays of silver or gold.', 'ACoS 16')],
    },
  ],
};
export default folk;
