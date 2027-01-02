import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'aiel', name: 'The Aiel', people: 'aiel',
  skin: ['skin4', 'skin3', 'skin4'], hair: ['hairred', 'hairsandy', 'hairred', 'hairgold', 'hairlight'],
  says: [
    book('Tall, with light eyes, hair of red or fair shades, and faces dark from the sun.', 'TGH 28', 'TSR 50'),
    book('The cadin\'sor is brown and gray, the colors of the land, so that whoever wears it is lost against the stones.', 'TGH 28', 'TSR 50'),
  ],
  looks: [
    {
      id: 'warrior', name: 'A warrior', build: { frame: 'man', girth: 1.04 }, tall: [6, 6.6], weight: 2.5, moves: ['stand', 'walk', 'squat'],
      dyes: { a: ['graybrown', 'brown', 'tan', 'gray'], c: ['graybrown', 'brown', 'gray'], d: ['graybrown', 'tan', 'gray'] },
      wear: (t) => t.flesh({ fists: true }).breeches('c', { baggy: 0.03, to: 0.54 }).boots('tan', { to: 0.28, laced: true }).coat({ hem: 0.42, belt: 'leather', collar: 'none' }).patches(['graybrown', 'tan', 'gray']).belt('leather', { knife: true }).shoufa('d').slung('spears').hair('cropped').tail().buckler('leather'),
      says: [book('The cadin\'sor is a coat and breeches, and the soft boots lace up to the knee.', 'TGH 28', 'TSR 50'), book('A round shield of hide, short spears in the same hand, a cased bow on the back, a quiver and a heavy knife.', 'TGH 28', 'TDR 38'), book('The hair is short except at the nape, where a tail is left. The cloth round the neck wraps the head, and its black veil goes up before he kills.', 'TGH 28')],
    },
    {
      id: 'chief', name: 'A clan chief in council', build: { frame: 'man', girth: 1.06 }, tall: [6, 6.7], weight: 0, moves: ['stand'],
      dyes: { a: ['graybrown', 'brown', 'tan', 'gray'], c: ['graybrown', 'brown', 'gray'], d: ['graybrown', 'tan', 'gray'] },
      wear: (t) => t.flesh({ fists: true }).breeches('c', { baggy: 0.03, to: 0.54 }).boots('tan', { to: 0.28, laced: true }).coat({ hem: 0.42, belt: 'leather', collar: 'none' }).patches(['graybrown', 'tan', 'gray']).belt('leather', { knife: true }).shoufa('d').hair('cropped').tail(),
      says: [book('He climbs onto the ledge at Alcair Dal with nothing but his long belt knife, and leaves his spears with others below.', 'TSR 57')],
    },
    {
      id: 'maiden', name: 'A Maiden of the Spear', build: { frame: 'woman', girth: 1 }, tall: [5.6, 6.1], weight: 2, moves: ['stand', 'walk', 'squat'],
      dyes: { a: ['graybrown', 'brown', 'tan', 'gray'], c: ['graybrown', 'brown', 'gray'], d: ['graybrown', 'tan', 'gray'] },
      wear: (t) => t.flesh({ fists: true }).breeches('c', { baggy: 0.03, to: 0.54 }).boots('tan', { to: 0.28, laced: true }).coat({ hem: 0.42, belt: 'leather', collar: 'none' }).patches(['graybrown', 'tan', 'gray']).belt('leather', { knife: true }).shoufa('d').slung('spears').hair('cropped').tail().buckler('leather'),
      says: [book('Maidens dress, arm and crop their hair as the men do.', 'TDR 38', 'TSR 50')],
    },
    {
      id: 'craftsman', name: 'A craftsman', build: { frame: 'man' }, tall: [5.9, 6.5], weight: 1.5, moves: ['hammer', 'stand'],
      dyes: { a: ['graybrown', 'brown', 'tan'], c: ['graybrown', 'brown'], d: ['tan', 'gray'] },
      wear: (t) => t.flesh({ fists: true }).breeches('c', { baggy: 0.03, to: 0.54 }).boots('tan', { to: 0.28, laced: true }).coat({ hem: 0.42, belt: 'leather', collar: 'none' }).shoufa('d', { veil: null }).hair('cropped').hammer(),
      says: [book('He wears the cadin\'sor too. Often his knife is smaller, or he has none, and his shoufa may have no black veil.', 'TSR 50', 'TFoH 7'), book('The holds have blacksmiths, who make the points of spears among other things.', 'TSR 50')],
    },
    {
      id: 'woman', name: 'A woman of the hold', build: { frame: 'woman', girth: 1.06 }, tall: [5.5, 6], weight: 3, moves: ['stand', 'walk', 'carry', 'talk'],
      dyes: { a: ['graybrown', 'brown', 'charcoal', 'darkbrown'], b: ['cream', 'white'], d: ['graybrown', 'gray', 'brown'], e: ['gray', 'graybrown', 'brown'] },
      wear: (t) => t.flesh().boots('tan', { to: 0.2, laced: true }).skirt('a', { hem: 0.055, flare: 0.46 }).shirt('b', { hem: 0.6, loose: 0.06, sleeves: { loose: 0.07, wide: 0.08 } }).hair('back').long(0.62).kerchief('e').beads(['ivory', 'brass', 'ivory']).shawl('d', { hem: 0.66 }),
      says: [book('Full, dark skirts, a loose blouse of pale algode, a shawl, a folded scarf round the brow and hair to the waist.', 'TSR 49', 'TSR 57', 'TFoH 7'), book('Gold and ivory, in bracelets and necklaces.', 'TSR 49', 'TFoH 7')],
    },
    {
      id: 'elder', name: 'An old woman of the hold', build: { frame: 'elder', woman: true }, tall: [5.3, 5.8], weight: 0.6, moves: ['squat', 'stand'],
      dyes: { a: ['charcoal', 'darkbrown', 'graybrown'], b: ['cream'], d: ['gray', 'brown'], e: ['gray', 'graybrown'] },
      wear: (t) => t.flesh().boots('tan', { to: 0.2, laced: true }).skirt('a', { hem: 0.055, flare: 0.46 }).shirt('b', { hem: 0.6, loose: 0.06, sleeves: { loose: 0.07 } }).hair('back').long(0.66).kerchief('e').beads(['brass', 'ivory', 'brass', 'ivory']).shawl('d'),
      says: [book('The same skirts, blouse and shawl.', 'TSR 49'), guess('More necklaces than the younger woman.', 'Wise Ones wear a great many, but the books don\'t tie it to age.')],
    },
    {
      id: 'old-man', name: 'An old man of the hold', build: { frame: 'elder' }, tall: [5.7, 6.2], weight: 0.6, moves: ['squat', 'stand', 'talk'],
      dyes: { a: ['graybrown', 'brown', 'tan'], c: ['graybrown', 'brown'], d: ['tan', 'gray'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.03, to: 0.54 }).boots('tan', { to: 0.28, laced: true }).coat({ hem: 0.42, belt: 'leather', collar: 'none' }).shoufa('d', { veil: null }).hair('cropped').tail(),
      says: [inferred('The cadin\'sor, and no weapon to be seen.', 'Craftsmen go so, and his own spears may be behind him.', 'TSR 50')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.5, 4.9], weight: 1, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['graybrown', 'brown', 'tan'], d: ['red', 'sky', 'gold'] },
      wear: (t) => t.flesh({ arms: true }).bareLegs().barefoot().dress({ hem: 0.25, flare: 0.22, sleeves: { to: 0.5 } }).hair('back').braids({ to: 0.74, ribbons: 'd' }),
      says: [book('Two braids tied with ribbons, one over each ear, until she is about twelve. She goes barefoot in a short dress.', 'TSR 50')],
    },
    {
      id: 'boy', name: 'A small boy', build: { frame: 'child' }, tall: [3.1, 4.3], weight: 1, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['graybrown', 'graybrown', 'tan'] },
      wear: (t) => t.flesh({ arms: true }).bareLegs().barefoot().dress({ hem: 0.2, flare: 0.16, neck: 'round', sleeves: { to: 0.55, loose: 0.05 } }).hair('cropped').tail(),
      says: [book('Small boys run barefoot in robes of gray and brown.', 'TSR 50'), guess('His hair is cut like a man\'s.', 'The books don\'t say.')],
    },
    {
      id: 'gaishain', name: 'A woman of the gai\'shain', build: { frame: 'woman' }, tall: [5.5, 6.1], weight: 0.5, moves: ['carry', 'stand'],
      dyes: {},
      wear: (t) => t.flesh().boots('white').dress({ hem: 0.045, ink: 'white', flare: 0.3, sleeves: { wide: 0.16 } }).hair('back').hood('white').basket('tan', 'tan'),
      says: [book('Those taken in a raid serve for a year and a day, in white robes with a deep hood.', 'LoC 15', 'LoC 55', 'TSR 49')],
    },
    {
      id: 'gaishain-man', name: 'A man of the gai\'shain', build: { frame: 'man' }, tall: [5.9, 6.5], weight: 0.5, moves: ['carry', 'stand'],
      dyes: {  },
      wear: (t) => t.flesh().boots('white').dress({ hem: 0.045, ink: 'white', flare: 0.26, sleeves: { wide: 0.16 } }).hair('cropped').hood('white').basket('tan', 'tan'),
      says: [book('Men and women alike serve out their year and a day, in the same white robes.', 'TSR 49', 'LoC 15')],
    },
  ],
};
export default folk;
