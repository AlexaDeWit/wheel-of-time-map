import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'tarabon', name: 'Tarabon', people: 'taraboner',
  skin: ['skin2', 'skin3', 'skin3', 'skin2', 'skin4'], hair: ['hairgold', 'hairgold', 'hairsandy', 'hairdark', 'hairbrown'],
  says: [
    book('Men and women wear veils so thin that the face shows through.', 'NS 4', 'TSR 39', 'TSR 46'),
    book('Women wear their hair in many thin braids. Beads are often worked into them. Honey-colored hair with dark eyes is not uncommon.', 'TGH 4', 'TSR 51', 'LoC 54'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['blue', 'rust', 'graybrown', 'teal', 'plum'], d: ['cream', 'gold', 'sky'], e: ['charcoal', 'darkbrown', 'navy', 'red', 'blue'] },
      wear: (t) => t.flesh().breeches('white', { baggy: 0.14, to: 0.93, tied: true }).shoes('leather').coat({ hem: 0.46 }).scrolls('d', { low: 0.74, high: 0.81, off: 0.125, wide: 52, n: 1 }).hair('short').beard('thick-mustache').veil().hat('drum', 'e'),
      says: [book('Baggy white trousers, a coat with scrollwork stitched on the shoulders, and a cap like a cylinder, dark on the docks of Tanchico.', 'TSR 39'), book('Others wear it in red or blue.', 'TSR 9', 'LoC 5'), book('Many grow a thick mustache, which shows through the veil.', 'NS 4', 'TSR 39')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5, 5.5], weight: 3, moves: ['stand', 'walk', 'listen'],
      dyes: { a: ['green', 'blue', 'rose', 'cream', 'mustard'], d: ['gold', 'red', 'sky', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, flare: 0.24, pleats: true, sleeves: { loose: 0.015 } }).hair('back').thinBraids({ to: 0.72, beads: 'd' }).veil(),
      says: [book('Dresses are draped and cling, in linen or fine wool, and in silk for the rich.', 'TSR 46')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['yellow', 'green', 'crimson'], d: ['red', 'gold', 'blue'] },
      wear: (t) => t.flesh().shoes('gold').dress({ hem: 0.03, flare: 0.3, pleats: true, trim: 'cream', belt: 'gold', sleeves: { loose: 0.015 } }).hair('back').thinBraids({ to: 0.62, beads: 'd' }).veil(),
      says: [book('One sister from here has beaded braids that reach her waist.', 'NS 7'), inferred('Lace at the neck.', 'A visitor who dresses as a rich Taraboner has it up to her chin.', 'TSR 46')],
    },
    {
      id: 'officer', name: 'A man of office', build: { frame: 'man', girth: 1.1, belly: 0.4 }, tall: [5.4, 5.9], weight: 0.5, where: 'city', moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['navy', 'crimson', 'darkgreen'], e: ['charcoal', 'navy'] },
      wear: (t) => t.flesh().breeches('white', { baggy: 0.14, to: 0.93, tied: true }).shoes('black').coat({ hem: 0.42, edge: 'gold' }).chains('brass', { n: 1, low: 0.66, wide: 30 }).hair('short').beard('thick-mustache').veil().hat('drum', 'e'),
      says: [book('Two men wear a heavy brass key on a thick chain, which looks like a mark of office.', 'TSR 39'), book('The coats of nobles have gold embroidery.', 'TSR 38'), guess('One man who has both.', 'The books show them apart.')],
    },
    {
      id: 'dock-tough', name: 'A porter', build: { frame: 'man', girth: 1.1 }, tall: [5.4, 6], weight: 1, where: 'town', moves: ['shoulder', 'walk'],
      dyes: { c: ['undyed', 'graybrown', 'gray'], d: ['red', 'teal', 'mustard'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.12, to: 0.88, tied: true }).barefoot().sash('d').hair('short').beard('thick-mustache').sack('undyed'),
      says: [inferred('Bare-chested.', 'So are men who sweat at their work in the streets of Tanchico.', 'TSR 46'), guess('Bare feet, the sash, the sack and no veil.', 'The books don\'t say.')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.8, 5.3], weight: 0.5, moves: ['sit', 'stand'],
      dyes: { a: ['gray', 'blue', 'russet'], d: ['palegray', 'cream'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.28 }).hair('back').thinBraids({ to: 0.76 }).shawl('d').veil(),
      says: [inferred('Braids and a veil at her age too.', 'No passage says that old women leave them off.', 'TSR 46'), guess('The shawl.', 'For her age.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.1, 5.6], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['graybrown', 'plum', 'blue'], e: ['charcoal', 'darkbrown', 'navy'] },
      wear: (t) => t.flesh().breeches('white', { baggy: 0.13, to: 0.93, tied: true }).shoes('leather').coat({ hem: 0.4 }).hair('thin').beard('thick-mustache').veil().hat('drum', 'e'),
      says: [inferred('White trousers, a tall cap, and a thick mustache behind the veil.', 'As the younger men have.', 'NS 4', 'TSR 39')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'blue', 'mustard'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.44 }).breeches('undyed', { baggy: 0.1, to: 0.9, tied: true }).shoes('leather').hair('short'),
      says: [inferred('Baggy trousers, tied at the ankle.', 'The men wear them, in white.', 'TSR 39'), guess('The long shirt, and no veil yet.', 'The books don\'t say at what age it is put on.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'rose', 'mustard', 'sky'], d: ['gold', 'red', 'cream'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.18, flare: 0.26 }).sash('d', { tail: false }).hair('back').thinBraids({ to: 0.78 }),
      says: [inferred('Thin braids.', 'A woman of Tanchico recalls having them as a small girl.', 'TSR 46'), guess('A plain dress, and no veil yet.', 'The drapery is left to her mother.')],
    },
  ],
};
export default folk;
