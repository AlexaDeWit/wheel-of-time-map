import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'altara', name: 'Inland Altara', people: 'altaran',
  skin: ['skin3', 'skin3', 'skin4', 'skin2'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairbrown'],
  says: [
    book('Every town dresses its own way. In the salt town Jurador the more embroidery somebody wears, the higher they stand, and Maderin is sober.', 'CoT 29', 'KoD 6', 'KoD 11'),
    book('Olive skin in Jurador.', 'CoT 29'),
    guess('The looks of Jurador and Maderin are mixed in every town.', 'Most of the other towns are not described.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A man of Maderin', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'brown', 'navy', 'charcoal'], c: ['graybrown', 'darkbrown'], d: ['rust', 'sky', 'mustard'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').coat({ hem: 0.4, sleeves: { cuff: 'd' } }).hair('short'),
      says: [book('The coat is sober, and only its cuffs have a little embroidery.', 'KoD 11')],
    },
    {
      id: 'workman', name: 'A workman', build: { frame: 'man', girth: 1.08 }, tall: [5.4, 6], weight: 1.5, moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'brown', 'russet'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.46, sleeves: { to: 0.7, loose: 0.06 } }).breeches('c', { baggy: 0.07 }).boots('leather').belt('leather').hair('short').hat('leather', 'brown'),
      says: [book('Others go in rough woolens.', 'KoD 11'), guess('The cap and the belt.', 'The books don\'t say.')],
    },
    {
      id: 'goodwife', name: 'A woman of Maderin', build: { frame: 'woman' }, tall: [5, 5.5], weight: 4.5, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'navy', 'brown', 'darkgreen'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.36 }).apron('white', { hem: 0.1, flare: 0.36, long: 0.05, bib: true }).hair('back').bun().hat('close', 'white', 'cream'),
      says: [book('A lace cap, and a somber dress with a collar under a long white apron.', 'KoD 11')],
    },
    {
      id: 'merchant', name: 'A woman of means', build: { frame: 'woman' }, tall: [5, 5.5], weight: 1, where: 'town', moves: ['stand', 'walk'],
      dyes: { a: ['charcoal', 'navy', 'plum', 'darkgreen'], d: ['gold', 'silver', 'rose'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.42 }).scrolls('d', { off: 0.05 }).hair('back').bun(),
      says: [book('A dark dress with a high neck and embroidery that curls across the bosom.', 'KoD 11')],
    },
    {
      id: 'jurador-man', name: 'A well-off man of Jurador', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 1.5, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'green', 'blue', 'mustard', 'purple'], d: ['yellow', 'cream', 'sky'], c: ['charcoal', 'graybrown'], skin: ['skin4', 'skin3'], hair: ['hairblack', 'hairdark'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { baggy: 0.12, to: 0.62 }).boots('leather').coat({ hem: 0.5, flare: 0.05, trim: 'd' }).scrolls('d', { low: 0.66, high: 0.81, off: 0.125, wide: 44 }).belt('leather', { knife: true, off: 0.13 }).hair('short'),
      says: [book('A short, bright coat, with more embroidery the higher his station. Most men, rich or poor, wear a long curved knife in the belt.', 'CoT 29', 'KoD 6'), inferred('Dark, baggy trousers in knee boots.', 'Men of the village of Runnien Crossing, who also wear short embroidered coats, have them.', 'KoD 8')],
    },
    {
      id: 'jurador-woman', name: 'A rich woman of Jurador', build: { frame: 'woman' }, tall: [5, 5.5], weight: 1, where: 'town', moves: ['stand', 'walk'],
      dyes: { a: ['red', 'teal', 'plum', 'green'], d: ['gold', 'yellow', 'cream'], e: ['green', 'crimson', 'navy'], skin: ['skin4', 'skin3'], hair: ['hairblack', 'hairdark'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.34, trim: 'd' }).scrolls('d', { off: 0.05, n: 3, low: 0.63, high: 0.83 }).cloak('e', { trim: 'd', open: 44, hood: 'none' }).hair('back').bun('top').beads(['gold'], { bracelets: false }).veil('white', { whole: true }),
      says: [book('An embroidered dress with a neck up to the chin, an embroidered cloak, and a sheer veil over the face that hangs from a comb of gold or ivory in dark, coiled braids.', 'CoT 29', 'KoD 6'), guess('The beads at the throat.', 'The books don\'t say. The needlework on the cloak is drawn only at its edge.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { a: ['gray', 'brown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.38 }).hair('thin').beard('full').shaft(4.6),
      says: [inferred('A sober coat.', 'As the townsmen wear.', 'KoD 11')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.8, 5.3], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['charcoal', 'gray', 'navy'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.32 }).apron('white', { hem: 0.1, flare: 0.32, long: 0.05 }).hair('back').bun().hat('close', 'white', 'cream'),
      says: [inferred('The lace cap and white apron of Maderin.', 'Women there wear them, and no age is given.', 'KoD 11')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['brown', 'rust', 'blue'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('undyed', { hem: 0.44 }).breeches('c', { baggy: 0.06 }).shoes('leather').vest('a', { hem: 0.46 }).hair('bowl'),
      says: [guess('A vest over a long shirt.', 'The books mention Maderin\'s children, but not their clothes.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'blue', 'green', 'gray'], d: ['red', 'yellow', 'sky'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.19, flare: 0.3 }).apron('undyed', { hem: 0.24, flare: 0.3, long: 0.19 }).hair('back').braids({ to: 0.74, ribbons: 'd' }),
      says: [book('Three small girls who run about the village of Salidar have ribbons in their hair.', 'LoC 12'), guess('Her dress and the apron.', 'Cut like the grown women\'s, and shorter for running.')],
    },
  ],
};
export default folk;
