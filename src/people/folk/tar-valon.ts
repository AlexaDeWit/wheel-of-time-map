import { book, guess, inferred, type Folk } from '../format';

const SEVEN = ['blue', 'green', 'yellow', 'red', 'white', 'gray', 'brown'] as const;
const folk: Folk = {
  id: 'tar-valon', name: 'Tar Valon', people: 'tar-valon',
  skin: ['skin2', 'skin2', 'skin3', 'skin1', 'skin4', 'skin5'], hair: ['hairdark', 'hairbrown', 'hairblack', 'hairbrown', 'hairlight'],
  says: [
    book('People from every land crowd its streets, in the dress of each.', 'NS 4', 'TGH 39'),
    guess('What those who were born here wear.', 'The books mostly describe the strangers and the White Tower. This map gives the others well-made clothes of no one land.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6.1], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['blue', 'green', 'brown', 'plum', 'gray', 'rust'], c: ['graybrown', 'charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.4, buttons: 'brass' }).hair('short'),
      says: [inferred('A well-cut coat of good wool, without embroidery.', 'Guests at one inn, who look like ship\'s officers and small merchants, wear such coats.', 'TDR 31')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 3.5, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['blue', 'green', 'rust', 'plum', 'gray', 'rose'], d: ['cream', 'sky', 'mustard'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.4, trim: 'd' }).hair('back').bun(),
      says: [guess('All of it.', 'The books don\'t say.')],
    },
    {
      id: 'hawker', name: 'A hawker', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 1, where: 'city', moves: ['carry'],
      dyes: { a: ['russet', 'olive', 'blue'], c: ['graybrown', 'brown'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.05 }).shoes('leather').vest('a').hair('short').hat('cap', 'c').tray(),
      says: [book('Hawkers sell ribbons, needles and roasted nuts from trays.', 'NS 4'), guess('What they wear.', 'The books don\'t say.')],
    },
    {
      id: 'sailor', name: 'A sailor from the riverships', build: { frame: 'man', girth: 1.05 }, tall: [5.4, 6], weight: 1, where: 'city', moves: ['shoulder', 'walk'],
      dyes: { b: ['undyed', 'sky', 'rust'], c: ['graybrown', 'navy'], d: ['red', 'mustard'] },
      wear: (t) => t.flesh().shirt('b', { sleeves: { to: 0.66, loose: 0.06 } }).breeches('c', { baggy: 0.09, to: 0.86 }).barefoot().sash('d').hair('back').tail().sack('undyed'),
      says: [book('Sailors go barefoot even in the cold.', 'NS 4'), guess('The rest.', 'The books don\'t say.')],
    },
    {
      id: 'tower-guard', name: 'A Tower Guard', build: { frame: 'man', girth: 1.06 }, tall: [5.7, 6.2], weight: 0.6, moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.4, ink: 'charcoal', split: 5 }).plate('steel').cloak('charcoal', { open: 54, hood: 'none' }).badge('white', 'flame', 0.17).hair('cropped').helmet('barred').spear(8),
      says: [book('A breastplate of gray steel over a coat that is nearly black, and a dark cloak marked with the Flame, a white teardrop.', 'NS 4'), book('Others wear the Flame on the breast, and some helmets have bars before the face.', 'TDR 11', 'TSR 47', 'NS 4')],
    },
    {
      id: 'accepted', name: 'One of the Accepted', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0.4, where: 'city', moves: ['walk', 'stand'],
      dyes: {},
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, ink: 'white', flare: 0.4, stripes: SEVEN.map((ink, i) => ({ y: [0.045 + i * 0.016, 0.061 + i * 0.016] as const, ink })) }).hair('back').long(0.76),
      says: [book('The dress is white, and round its hem run seven bands, in the colors of the Ajahs.', 'TDR 13', 'TGH 24'), guess('The bands at the cuffs are left out.', 'They are too narrow to draw.')],
    },
    {
      id: 'sister', name: 'A sister in her shawl', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0.3, where: 'city', moves: ['walk', 'stand'],
      dyes: { a: ['cream', 'sky', 'plum', 'darkgreen', 'gray'], f: [...SEVEN] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.03, flare: 0.44 }).shawl('ivory', { fringe: 'f' }).hair('back').long(0.74),
      says: [book('The shawl is worked with vines, and its long fringe is in the color of the wearer\'s Ajah.', 'TGH 4', 'TDR 17'), book('Sisters seldom wear it outside the Tower.', 'TGH 4'), guess('The ground is ivory, and the vines and the white Flame on the back are left out.', 'They are too fine for these figures.')],
    },
    {
      id: 'novice', name: 'A novice', build: { frame: 'woman', girth: 0.95 }, tall: [5, 5.5], weight: 0.3, where: 'city', moves: ['walk', 'stand'],
      dyes: {},
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, ink: 'white', flare: 0.34 }).hair('back').braid({ over: false, tie: 'white' }),
      says: [book('All in plain white.', 'TDR 13', 'TSR 1'), guess('That one walks in the streets.', 'They seldom leave the Tower\'s grounds.')],
    },
    // These two are only seen in the camps of the sisters: see heldAt() in layers/townsfolk/who.ts.
    {
      id: 'warder', name: 'A Warder', build: { frame: 'man', girth: 1.05 }, tall: [5.7, 6.3], weight: 0, moves: ['stand', 'walk', 'guard'],
      dyes: { a: ['darkgreen', 'graybrown', 'charcoal'], b: ['palegray', 'olive', 'graybrown'] },
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.42 }).cloak('b', { open: 54, hood: 'none' }).hair('short'),
      says: [book('A Warder’s cloak changes color with whatever is behind it, so that parts of him seem to vanish.', 'EotW 2'), guess('Here the cloak is a plain dull gray or green, and so is the coat.', 'This map can’t draw such a cloth yet.')],
    },
    {
      id: 'soldier', name: 'A soldier of Gareth Bryne', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6.1], weight: 0, moves: ['guard', 'staff', 'stand', 'walk'],
      dyes: { a: ['graybrown', 'brown', 'olive', 'gray', 'rust'], c: ['charcoal', 'darkbrown', 'graybrown'] },
      wear: (t) => t.flesh({ fists: true }).breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.42 }).plate('steel').hair('short'),
      says: [inferred('A breastplate over whatever coat he came in.', 'In Salidar they are new recruits, armed from the army’s own forges. Before Tar Valon many have a uniform and others a yellow band on the arm, which this map leaves out.', 'LoC 8', 'TGS 24')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'navy', 'russet'], d: ['cream', 'palegray', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.34 }).hair('back').bun().shawl('d', { hem: 0.66 }),
      says: [guess('All of it.', 'The books don\'t say.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.8], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { a: ['gray', 'navy', 'brown'], c: ['charcoal', 'graybrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c').shoes('leather').coat({ hem: 0.34, open: 8, buttons: 'brass' }).hair('thin').beard('full').shaft(4.8),
      says: [guess('A long coat and a stick.', 'The books don\'t say.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'blue', 'green', 'mustard'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.05 }).shoes('leather').vest('a', { hem: 0.5 }).hair('short'),
      says: [guess('A vest over a shirt.', 'The city has plenty of children, and we never learn what they wear.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['blue', 'rust', 'green', 'rose'], d: ['cream', 'sky', 'mustard'], b: ['cream', 'undyed'] },
      wear: (t) => t.flesh().breeches('b', { to: 0.99 }).shoes('leather').dress({ hem: 0.19, flare: 0.32, trim: 'd' }).hair('back').tail(0.74),
      says: [guess('A good wool dress and stockings.', 'To match what this map gives her parents.')],
    },
  ],
};
export default folk;
