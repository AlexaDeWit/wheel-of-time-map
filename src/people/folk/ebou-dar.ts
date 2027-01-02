import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'ebou-dar', name: 'Ebou Dar', people: 'altaran',
  skin: ['skin3', 'skin4', 'skin4', 'skin5'], hair: ['hairblack', 'hairblack', 'hairblack', 'hairdark'],
  says: [
    book('Dark hair, and mostly eyes that are nearly black. Olive skin is the mark of the city.', 'LoC 48', 'ACoS 37'),
    book('All the women and many of the men wear large hoops in their ears.', 'LoC 47'),
  ],
  looks: [
    {
      id: 'vest', name: 'A man in a long vest', build: { frame: 'man' }, tall: [5.4, 6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'yellow', 'teal', 'green', 'purple', 'sky'], c: ['graybrown', 'undyed', 'charcoal', 'brown'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.4, open: 12 }).belt('leather', { knife: true, off: 0.12 }).hair('short').earrings('brass', { r: 0.075 }),
      says: [book('A long vest, often bright and often with no shirt under it.', 'LoC 47', 'LoC 52'), book('In the poorer streets the hoops are brass.', 'LoC 52'), guess('The breeches.', 'The books speak of the vests, not of these.')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5, 5.5], weight: 3, moves: ['talk', 'walk', 'stand', 'listen'],
      dyes: { a: ['cream', 'sky', 'palegray', 'yellow', 'undyed'], d: ['red', 'teal', 'green', 'purple', 'rust', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').petticoat('d', { hem: 0.05, flare: 0.44 }).dress({ hem: 0.05, flare: 0.44, neck: 'narrow', hitch: true }).marriageKnife('silver').hair('back').long(0.79).earrings('gold', { r: 0.075 }),
      says: [book('A pale dress with a deep, narrow neck, and a skirt gathered up on one side to show bright petticoats.', 'LoC 47'), book('Wives wear a knife that hangs hilt down from a close necklace. Stones in the hilt stand for children.', 'LoC 47', 'ACoS 23')],
    },
    {
      id: 'guildsman', name: 'A weaver', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 1, where: 'city', moves: ['walk', 'talk', 'stand'],
      dyes: { a: ['white', 'cream'], d: ['blue', 'rust', 'green'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('white', { sleeves: { loose: 0.09 } }).breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.42, open: 12, stripes: 'd' }).hair('short').earrings('gold', { r: 0.075, n: 2 }),
      says: [book('Weavers can be told by upright stripes on their vests.', 'ACoS 14'), inferred('Two rings in each ear.', 'The head of the fishing boats\' guild wears a double one in the left ear. That weavers do so too, and in both, is a guess.', 'ACoS 17')],
    },
    {
      id: 'saltworker', name: 'A saltworker', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.9], weight: 1, where: 'city', moves: ['shoulder', 'walk'],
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
      wear: (t) => t.flesh().shoes('gold').petticoat('d', { hem: 0.04, flare: 0.56 }).dress({ hem: 0.04, flare: 0.56, neck: 'narrow', hitch: true, trim: 'cream' }).marriageKnife('gold', 'white').hair('back').long(0.74).earrings('gold', { r: 0.075 }).parasol('e', 'e'),
      says: [book('Well-dressed women watch the races from under bright parasols.', 'ACoS 14'), book('The necklace for a fine marriage knife is woven gold.', 'LoC 48')],
    },
    {
      id: 'palace-guard', name: 'A guard of the Tarasin Palace', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.1], weight: 0.3, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('white', { baggy: 0.14, to: 0.62 }).boots('green').coat({ hem: 0.42, ink: 'green', split: 4 }).plate('brass').hair('cropped').helmet('conical', 'brass').spear(8),
      says: [book('Green boots, baggy white trousers, and a gilded breastplate over a green coat.', 'WH 17'), guess('The helmet and the spear.', 'The same passage doesn\'t name them.')],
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
      says: [guess('A vest like a man\'s, and bare feet.', 'The books tell of children in the streets, but not of their clothes.')],
    },
  ],
};
export default folk;
