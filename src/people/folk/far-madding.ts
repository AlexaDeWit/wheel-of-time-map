import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'far-madding', name: 'Far Madding', people: 'far-madding',
  skin: ['skin3', 'skin2', 'skin3', 'skin4'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairdark'],
  says: [
    book('Men wear their hair long, sometimes to the waist, tied at the nape or held in a clip. Women wear theirs on top of the head or gathered at the nape.', 'WH 22', 'WH 32'),
    guess('Their skin and hair.', 'The books describe few of them.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['stand', 'walk', 'listen'],
      dyes: { a: ['gray', 'brown', 'graybrown', 'olive', 'charcoal'], d: ['yellow', 'red', 'sky', 'green'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.38 }).scrolls('d', { low: 0.7, high: 0.81, off: 0.125, wide: 40 }).hair('back').tail(0.66, 0.05),
      says: [book('The colors are dull, but the embroidery round the shoulders and chest is brighter.', 'WH 22')],
    },
    {
      id: 'merchant', name: 'A merchant', build: { frame: 'woman', girth: 1.08 }, tall: [5.1, 5.6], weight: 2.5, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'navy', 'darkgreen', 'plum'], d: ['gold', 'rose', 'sky'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.4 }).scrolls('d', { low: 0.68, high: 0.84, off: 0.05, wide: 46, n: 3 }).hair('back').bun('top'),
      says: [book('Trade and banking are for women only, and those who deal wear sober colors.', 'WH 32'), book('Dresses have high necks, with flowers and birds worked on the breast and shoulders up to the chin. Three visitors put on such dresses to fit in.', 'WH 22'), guess('The flowers and birds are drawn as scrolls.', 'They are too fine for these figures.')],
    },
    {
      id: 'poor-man', name: 'A man of the narrow streets', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 1.5, moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'gray', 'brown'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.45, open: 8 }).hair('back').tail(0.7, 0.045).sack('undyed'),
      says: [book('In the poorer streets few wear embroidery, and a cord ties a man\'s hair.', 'WH 22'), guess('The sack.', 'The books don\'t say.')],
    },
    {
      id: 'maid', name: 'A serving woman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 2, moves: ['carry'],
      dyes: { a: ['brown', 'gray', 'blue', 'russet'], d: ['cream', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06, flare: 0.34 }).scrolls('d', { off: 0.05, n: 1, low: 0.74, high: 0.81 }).apron('yellow', { flare: 0.34, long: 0.06 }).hair('back').bun().basket('straw', 'rust'),
      says: [inferred('A high neck with a little embroidery.', 'A plainer form of what three visitors put on here.', 'WH 22'), book('Those who serve at one inn wear long yellow aprons.', 'WH 22')],
    },
    {
      id: 'guard', name: 'A Street Guard', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.1], weight: 0.5, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').shirt('graybrown').segments(['steel', 'leather'], { low: 0.42 }).hair('back').tail(0.72, 0.045).helmet('pot').shaft(7.5),
      says: [book('A steel cap, and a leather coat sewn with square metal plates that overlap. They carry cudgels, quarterstaffs and long poles to catch a man with.', 'WH 22', 'WH 34'), guess('The plates are drawn as bands, and the Golden Hand on the left shoulder is left out.', 'Both are too fine for these figures.')],
    },
    {
      id: 'counsel', name: 'A lady of the Counsels', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0.2, where: 'city', moves: ['stand', 'walk'],
      dyes: { hair: ['hairdark', 'hairgray', 'hairblack'] },
      wear: (t) => t.flesh().shoes('navy').dress({ hem: 0.04, flare: 0.36, ink: 'sky' }).robe('blue', 'gold').hair('back').bun('top').chains('gold', { n: 2, low: 0.7, wide: 30 }).diadem(),
      says: [book('A blue silk robe without sleeves, worked in gold, that trails behind over the dress, a heavy golden necklace with a red oval, a narrow diadem with the same, and the hair on top of the head.', 'WH 24'), guess('The robe has sleeves here and ends at the ground, and the oval on the necklace is left out.', 'A simplification of this map.')],
    },
    {
      id: 'bearer', name: 'A man of the Counsels\' hall', build: { frame: 'man' }, tall: [5.5, 6], weight: 0.4, where: 'city', moves: ['stand', 'walk', 'squat'],
      dyes: {},
      wear: (t) => t.flesh().shirt('cream').breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.4, ink: 'blue', buttons: 'brass' }).hair('back').tail(0.68, 0.05),
      says: [book('In the Hall of the Counsels the chair bearers wear blue coats, with their long hair gathered at the nape.', 'WH 24')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'brown'], d: ['palegray', 'sky'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown').shoes('leather').coat({ hem: 0.38 }).scrolls('d', { low: 0.72, high: 0.8, off: 0.125, n: 1 }).hair('back').tail(0.7, 0.04),
      says: [inferred('He ties his long hair at the back of the neck.', 'As other men wear it.', 'WH 22')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'navy', 'plum'], d: ['palegray', 'sky', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.045, flare: 0.34 }).scrolls('d', { off: 0.05, n: 2, low: 0.7, high: 0.83 }).hair('back').bun('top'),
      says: [book('Women here put their hair on top of the head.', 'WH 32'), inferred('Sober colors.', 'Women who trade wear them, and she may well have traded.', 'WH 32')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['brown', 'olive', 'gray'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.04 }).shoes('leather').coat({ hem: 0.46 }).hair('back').tail(0.76, 0.035),
      says: [inferred('Hair long enough to tie.', 'The men never cut theirs short.', 'WH 22'), guess('The coat.', 'The books don\'t describe children\'s clothes here.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['gray', 'blue', 'russet', 'darkgreen'], d: ['yellow', 'cream', 'rose'] },
      wear: (t) => t.flesh().breeches('cream', { to: 0.99 }).shoes('leather').dress({ hem: 0.19, flare: 0.3 }).scrolls('d', { off: 0.05, n: 1, low: 0.73, high: 0.81 }).hair('back').bun(),
      says: [inferred('Her hair is gathered at the nape.', 'It is one of the two ways in which women wear it here.', 'WH 32'), inferred('A little needlework under a high neck.', 'Three visitors take to the city\'s dresses, which have a great deal. In poorer streets few people have any.', 'WH 22'), guess('The short hem and the stockings.', 'The books don\'t say.')],
    },
  ],
};
export default folk;
