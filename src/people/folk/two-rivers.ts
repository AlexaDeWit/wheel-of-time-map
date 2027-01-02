import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers',
  skin: ['skin3', 'skin3', 'skin4', 'skin4', 'skin5'], hair: ['hairdark', 'hairdark', 'hairblack', 'hairbrown'],
  says: [
    book('Most have dark hair and dark eyes, and few are tall.', 'EotW 40'),
    book('They wear stout wool, mostly in plain and earthy colors.', 'EotW 1', 'TSR 52', 'LoC 52'),
    guess('How brown their skin is.', 'The books speak of their hair and eyes, and say that very pale skin is seldom seen there.'),
  ],
  looks: [
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.95], weight: 3, moves: ['hoe', 'stand', 'walk', 'talk'],
      dyes: { a: ['brown', 'darkgreen', 'graybrown', 'russet'], b: ['cream', 'undyed'], c: ['darkbrown', 'charcoal', 'graybrown'] },
      wear: (t) => t.flesh({ fists: true }).shirt('b').breeches('c', { baggy: 0.03 }).boots('leather').coat({ hem: 0.38, open: 12, belt: 'leather' }).hair('short').hoe(),
      says: [book('A coat, breeches and boots of plain, hard-wearing make.', 'EotW 1', 'TGH 3'), guess('The cut of the coat and its belt.', 'The books give the cloth and not the cut.')],
    },
    {
      id: 'goodwife', name: 'A farmwife with a basket', build: { frame: 'woman', girth: 1.08 }, tall: [5, 5.5], weight: 3, moves: ['carry', 'stand'],
      dyes: { a: ['green', 'brown', 'blue', 'russet', 'graybrown'], b: ['cream', 'undyed'], d: ['red', 'blue', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06 }).apron('b', { bib: true }).hair('back').braid().basket('straw', 'rust'),
      says: [book('Her hair hangs in one braid, as it may once the Women\'s Circle calls a girl a woman.', 'EotW 2', 'TGH 3'), book('At home the goodwives wear aprons.', 'EotW 1'), guess('The basket.', 'For the market or the garden.')],
    },
    {
      id: 'feastday', name: 'A woman in an embroidered dress', build: { frame: 'woman' }, tall: [5, 5.5], weight: 1, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['sky', 'green', 'blue'], b: ['rose', 'yellow', 'white'], d: ['red', 'blue', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.055, neck: 'round', trim: 'b', belt: 'b', flare: 0.38 }).hair('back').braid(),
      says: [book('Some embroider bright blossoms round the neck of a dress.', 'EotW 51'), guess('The same stitching at the hem and the cuffs.', 'To carry the neck\'s pattern through.')],
    },
    {
      id: 'goodmother', name: 'An older woman of the village', build: { frame: 'elder', woman: true, girth: 1.14 }, tall: [4.9, 5.35], weight: 1, moves: ['stand', 'talk', 'sit'],
      dyes: { a: ['graybrown', 'brown', 'darkgreen', 'blue'], b: ['cream', 'undyed'], d: ['russet', 'graybrown', 'darkbrown'], hair: ['hairgray', 'hairgray', 'hairwhite', 'hairdark'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05 }).apron('b').hair('back').braid(),
      says: [book('Her hair is in a long braid, like every grown woman\'s here.', 'EotW 1'), guess('Gray in the braid, and a plain apron.', 'For her age, and the work she has come from.')],
    },
    {
      id: 'bowman', name: 'A shepherd with his bow', build: { frame: 'man' }, tall: [5.4, 6], weight: 2, moves: ['walk', 'stand'],
      dyes: { a: ['brown', 'graybrown', 'darkgreen'], b: ['undyed', 'cream'], c: ['darkbrown', 'graybrown'], d: ['brown', 'graybrown', 'darkbrown', 'darkgreen'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.02 }).boots('leather').coat({ hem: 0.4, belt: 'leather', open: 8 }).hair('full').cloak('d', { hem: 0.2 }).slung('bow'),
      says: [book('A brown wool cloak against the wind, a long bow and a quiver at the hip, even on the way to the village.', 'EotW 1'), guess('The bow is slung behind the shoulder here.', 'He may as well carry it in his hand, with an arrow ready.')],
    },
    {
      id: 'smith', name: 'A blacksmith', build: { frame: 'man', girth: 1.1 }, tall: [5.4, 5.9], weight: 0.5, moves: ['hammer'],
      dyes: { b: ['undyed', 'graybrown'], c: ['darkbrown', 'charcoal'] },
      wear: (t) => t.flesh({ fists: true, arms: true }).shirt('b', { sleeves: { to: 0.4 }, open: 20 }).vest('leather').breeches('c').boots('darkleather').apron('darkleather', { bib: true, flare: 0.16, hem: 0.24, from: 0.61, wide: 62 }).hair('full').hammer(),
      says: [book('A smith here wears a long leather apron and a leather vest.', 'EotW 2', 'TSR 45'), guess('The shirt and its short sleeves.', 'For the heat of the forge.')],
    },
    {
      id: 'elder', name: 'An old man of the village', build: { frame: 'elder', girth: 1.1, belly: 0.5 }, tall: [5.2, 5.7], weight: 1, moves: ['staff', 'sit'],
      dyes: { a: ['charcoal', 'darkgreen', 'brown'], b: ['cream'], c: ['darkbrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c').boots('leather').coat({ hem: 0.34, open: 10, buttons: 'wood' }).hair('thin').shaft(5),
      says: [book('Stout plain wool, as for everybody.', 'EotW 1', 'LoC pro'), guess('The stick and the long coat.', 'For his age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.3, 4.5], weight: 1.2, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['russet', 'green', 'blue', 'brown'], c: ['darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.03 }).shoes('leather').shirt('a', { hem: 0.42, loose: 0.06 }).belt('leather').hair('full'),
      says: [guess('A loose wool shirt, belted, over breeches.', 'The books say little of what children wear here.')],
    },
    {
      id: 'girl', name: 'A girl too young to braid her hair', build: { frame: 'child', woman: true }, tall: [3.4, 4.7], weight: 1.2, moves: ['stand', 'walk', 'talk', 'listen'],
      dyes: { a: ['russet', 'green', 'blue', 'graybrown'], b: ['cream', 'undyed'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.17, flare: 0.28 }).apron('b', { hem: 0.22, long: 0.17, flare: 0.28 }).hair('back').long(0.72),
      says: [inferred('Her hair hangs loose.', 'The braid is a right that the Women\'s Circle gives to grown girls.', 'EotW 2', 'TGH 3'), guess('The apron and the short hem.', 'For work and play in the mud.')],
    },
    {
      id: 'gleeman', name: 'A gleeman come down from Baerlon', build: { frame: 'elder' }, tall: [5.9, 6.1], weight: 0, moves: ['talk', 'stand'],
      dyes: { a: ['darkbrown', 'graybrown'], b: ['cream'], c: ['brown'], d: ['graybrown'], hair: ['hairwhite'] },
      wear: (t) => t.flesh().shirt('b').breeches('c').boots('leather').coat({ hem: 0.42, open: 12, sleeves: { loose: 0.05 } }).hair('full').beard('long-mustache').cloak('d', { hem: 0.1, hood: 'none', patches: ['red', 'green', 'yellow', 'blue', 'russet', 'purple', 'cream', 'teal', 'rose'] }),
      says: [book('A gleeman\'s cloak is so covered in patches of every color that hardly any cloak shows.', 'EotW 1', 'EotW 4'), book('Hair and mustache as white as snow, and a long coat that is loose in the sleeve.', 'EotW 4'), guess('The colors of the patches.', 'The books only say how many there are.')],
    },
    // ---------- At the inn ----------
    {
      id: 'guest', name: 'A farmer at the inn', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.95], weight: 0, moves: ['lean', 'sit', 'stand', 'talk'],
      dyes: { a: ['brown', 'darkgreen', 'graybrown', 'russet'], b: ['cream', 'undyed'], c: ['darkbrown', 'charcoal', 'graybrown'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.03 }).boots('leather').coat({ hem: 0.38, open: 14 }).hair('short'),
      says: [book('A coat, breeches and boots of plain, hard-wearing make.', 'EotW 1', 'TGH 3')],
    },
    {
      id: 'councilman', name: 'An old man by the fire', build: { frame: 'elder', girth: 1.1, belly: 0.4 }, tall: [5.2, 5.7], weight: 0, moves: ['sit', 'lean', 'talk'],
      dyes: { a: ['charcoal', 'darkgreen', 'brown'], b: ['cream'], c: ['darkbrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c').boots('leather').coat({ hem: 0.4, open: 12, buttons: 'wood' }).hair('thin'),
      says: [book('Stout plain wool, as for everybody.', 'EotW 1', 'LoC pro')],
    },
    {
      id: 'tray', name: 'A young woman with a tray', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['carry', 'hold'],
      dyes: { a: ['green', 'blue', 'russet'], b: ['white', 'cream'], d: ['red', 'blue', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06 }).apron('b', { bib: true }).hair('back').braid().tray('wood', ['rust', 'cream', 'gold']),
      says: [book('Her hair hangs in one braid, as it may once the Women\'s Circle calls a girl a woman.', 'EotW 2', 'TGH 3'), guess('The tray.', 'Somebody has to bring the food.')],
    },
  ],
};
export default folk;
