import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'arad-doman', name: 'Arad Doman', people: 'domani',
  skin: ['skin4', 'skin5', 'skin5', 'skin4', 'skin6'], hair: ['hairblack', 'hairblack', 'hairdark'],
  says: [
    book('Coppery skin and dark hair.', 'NS 4', 'TGS 29'),
    book('Men grow thin mustaches, and some wear earrings.', 'LoC 10', 'TGS 29'),
    book('Some, men for the most part, stick a beauty patch on the cheek: a small black shape.', 'WH 16', 'TGS 31', 'TGS 37'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man', girth: 0.97 }, tall: [5.5, 6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['red', 'teal', 'yellow', 'blue', 'green', 'plum'], c: ['charcoal', 'cream', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { to: 0.62 }).boots('black').coat({ hem: 0.5, flare: 0.05, open: 20, collar: 'none', sleeves: { cuff: 'white' } }).hair('back').beard('long-mustache').patch().earrings('gold'),
      says: [book('Colorful coats and thin mustaches line a street of Bandar Eban.', 'TGS 29'), book('A dockmaster\'s coat buttons at the waist and opens in a V over a ruffled shirt, which shows at the sleeves of others too.', 'TGS 42'), book('The Domani whom one crowd abroad holds wear their coats short.', 'ACoS 14')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.2, 5.7], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['sky', 'green', 'rose', 'yellow', 'cream', 'teal'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, flare: 0.16, sleeves: { loose: 0.01 } }).hair('back').long(0.74),
      says: [book('Dresses cover a woman from neck to toe, but the cloth is thin and clings, be it silk, linen or wool.', 'ACoS 14', 'TGS 29'), guess('Here the cloth is drawn closed and not sheer.', 'A choice of this map.')],
    },
    {
      id: 'merchant', name: 'A merchant', build: { frame: 'woman' }, tall: [5.2, 5.7], weight: 1, where: 'town', moves: ['talk', 'stand', 'walk'],
      dyes: { a: ['crimson', 'teal', 'green', 'purple'], d: ['gold', 'silver'], e: ['plum', 'navy', 'darkgreen'] },
      wear: (t) => t.flesh().shoes('gold').dress({ hem: 0.04, flare: 0.18, trim: 'd', sleeves: { loose: 0.01 } }).ruff('d', 0.08).cloak('e', { trim: 'd' }).hair('back').bun('top'),
      says: [book('Traders go abroad in cloaks with fancy needlework, and most Domani women seen in Tar Valon are merchants.', 'NS 4'), book('Three wear tall necklaces of gold that hide the whole neck.', 'NS 23')],
    },
    {
      id: 'miner', name: 'A miner', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6], weight: 1.5, moves: ['shoulder', 'walk'],
      dyes: { b: ['undyed', 'gray', 'rust'], c: ['graybrown', 'brown'] },
      wear: (t) => t.flesh().shirt('b', { sleeves: { to: 0.66, loose: 0.06 } }).breeches('c', { baggy: 0.05, to: 0.62 }).boots('leather').vest('leather', { hem: 0.4, open: 8 }).hair('short').beard('full').sack('graybrown'),
      says: [book('Two miners who have come to the Two Rivers wear long leather vests and close-trimmed beards.', 'LoC pro'), guess('The sack.', 'For what they carry.')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [5.2, 5.7], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['darkgreen', 'crimson', 'blue'], d: ['gold'] },
      wear: (t) => t.flesh().shoes('gold').dress({ hem: 0.03, flare: 0.2, sleeves: { loose: 0.01 } }).chains('ivory', { n: 2, low: 0.75, wide: 40 }).hair('full').long(0.72).earrings('gold'),
      says: [book('One wealthy merchant, the head of her House, wears deep green, and pearls at the neck. Her dark hair falls past her shoulders, tightly curled.', 'TGS 29')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['plum', 'blue', 'rust'] },
      wear: (t) => t.flesh().shirt('cream').breeches('graybrown', { baggy: 0.03 }).shoes('leather').coat({ hem: 0.48, flare: 0.05 }).hair('back').beard('long-mustache').patch().earrings('gold'),
      says: [inferred('A colorful coat and a long mustache.', 'As younger men wear them.', 'LoC 10', 'TGS 29')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [5, 5.5], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['plum', 'teal', 'rust'], d: ['cream', 'gold', 'sky'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.045, flare: 0.24 }).shawl('d', { hem: 0.64 }).hair('back').bun(),
      says: [inferred('Covered from the neck to the toes.', 'One noblewoman of Bandar Eban is, though in cloth that hides little.', 'TGS 29'), guess('The shawl, and a thicker cloth.', 'For her age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['yellow', 'sky', 'rust', 'green'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.04 }).shoes('leather').coat({ hem: 0.5, flare: 0.04, open: 12 }).hair('full'),
      says: [guess('A short, colorful coat.', 'Like a grown man\'s. The books don\'t describe children\'s clothes here.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['yellow', 'sky', 'rose', 'green'], d: ['red', 'teal', 'gold'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.19, flare: 0.32, neck: 'round', belt: 'd' }).hair('back').long(0.76),
      says: [inferred('Something bright.', 'People in Bandar Eban like color.', 'TGS 29'), guess('The loose, full cut.', 'The thin, close dresses are for grown women.')],
    },
  ],
};
export default folk;
