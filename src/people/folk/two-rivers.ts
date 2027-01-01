import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers',
  skin: ['skin3', 'skin3', 'skin4', 'skin4', 'skin5'], hair: ['hairdark', 'hairdark', 'hairblack', 'hairbrown'],
  says: [
    book('Most have dark hair and dark eyes, and few are tall.', 'EotW 40'),
    book('They wear stout wool, mostly in plain and earthy colors.', 'EotW 1', 'TSR 52', 'LoC 52'),
    guess('How brown their skin is.', 'The books speak of their hair and eyes, and compare their faces with few others.'),
  ],
  looks: [
    {
      id: 'farmer', name: 'A farmer', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.95], weight: 3, moves: ['hoe', 'stand', 'walk', 'talk'],
      dyes: { a: ['brown', 'darkgreen', 'graybrown', 'russet'], b: ['cream', 'undyed'], c: ['darkbrown', 'charcoal', 'graybrown'] },
      wear: (t) => t.flesh({ fists: true }).shirt('b').breeches('c', { baggy: 0.03 }).boots('leather').coat({ hem: 0.38, open: 12, belt: 'leather' }).hair('short').hoe(),
      says: [book('A coat, breeches and boots of plain, hard-wearing make.', 'EotW 1', 'LoC 52'), guess('The cut of the coat and its belt.', 'The books give the cloth and not the cut.')],
    },
    {
      id: 'goodwife', name: 'A farmwife with a basket', build: { frame: 'woman', girth: 1.08 }, tall: [5, 5.5], weight: 3, moves: ['carry', 'stand'],
      dyes: { a: ['green', 'brown', 'blue', 'russet', 'graybrown'], b: ['cream', 'undyed'], d: ['red', 'blue', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06 }).apron('b', { bib: true }).hair('back').braid().basket('straw', 'rust'),
      says: [book('Her hair hangs in one braid, as it may once the Women\'s Circle calls a girl a woman.', 'EotW 2', 'TGH 3'), inferred('The apron and the basket.', 'Women here are often met at their cooking and housework.', 'EotW 2')],
    },
    {
      id: 'feastday', name: 'A woman in her best', build: { frame: 'woman' }, tall: [5, 5.5], weight: 1, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['sky', 'green', 'blue'], b: ['rose', 'yellow', 'white'], d: ['red', 'blue', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.055, neck: 'round', trim: 'b', belt: 'b', flare: 0.38 }).hair('back').braid(),
      says: [book('For feast days, blossoms are stitched round the neck of a good wool dress.', 'EotW 51', 'TGH 6'), guess('The same stitching at the hem and the cuffs.', 'To carry the neck\'s pattern through.')],
    },
    {
      id: 'bowman', name: 'A shepherd with his bow', build: { frame: 'man' }, tall: [5.4, 6], weight: 2, moves: ['walk', 'stand'],
      dyes: { a: ['brown', 'graybrown', 'darkgreen'], b: ['undyed', 'cream'], c: ['darkbrown', 'graybrown'], d: ['brown', 'graybrown', 'darkbrown', 'darkgreen'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.02 }).boots('leather').coat({ hem: 0.4, belt: 'leather', open: 8 }).hair('full').cloak('d', { hem: 0.2 }).slung('bow'),
      says: [book('A brown wool cloak against the wind, a long bow and a quiver at the hip, even on the way to the village.', 'EotW 1'), guess('The bow is slung behind the shoulder here.', 'He may as well carry it in his hand, with an arrow ready.')],
    },
    {
      id: 'smith', name: 'A blacksmith', build: { frame: 'man', girth: 1.2 }, tall: [5.6, 6], weight: 0.5, moves: ['hammer'],
      dyes: { b: ['undyed', 'graybrown'], c: ['darkbrown', 'charcoal'] },
      wear: (t) => t.flesh({ fists: true, arms: true }).shirt('b', { sleeves: { to: 0.4 }, open: 20 }).breeches('c').boots('darkleather').apron('darkleather', { bib: true, flare: 0.16, hem: 0.24, from: 0.61, wide: 62 }).hair('short').beard('full').hammer(),
      says: [inferred('A long leather apron over his shirt.', 'Emond\'s Field has a busy forge, and its smith\'s apprentice wears such clothes.', 'EotW 3'), guess('The beard, and the rolled sleeves.', 'For the heat of the forge.')],
    },
    {
      id: 'elder', name: 'An old man of the village', build: { frame: 'elder', girth: 1.1, belly: 0.5 }, tall: [5.2, 5.7], weight: 1, moves: ['staff'],
      dyes: { a: ['charcoal', 'darkgreen', 'brown'], b: ['cream'], c: ['darkbrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c').boots('leather').coat({ hem: 0.34, open: 10, buttons: 'wood' }).hair('thin').shaft(5, 3.1),
      says: [book('Stout dark wool, as for everybody.', 'LoC 52'), guess('The stick and the long coat.', 'For his age.')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.3, 4.5], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['russet', 'green', 'blue', 'brown'], c: ['darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.03 }).shoes('leather').shirt('a', { hem: 0.42, loose: 0.06 }).belt('leather').hair('full'),
      says: [guess('A loose wool shirt, belted, over breeches.', 'The books say little of what children wear here.')],
    },
    {
      id: 'girl', name: 'A girl too young to braid her hair', build: { frame: 'child', woman: true }, tall: [3.4, 4.7], weight: 1.5, moves: ['stand', 'walk'],
      dyes: { a: ['russet', 'green', 'blue', 'graybrown'], b: ['cream', 'undyed'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.17, flare: 0.28 }).apron('b', { hem: 0.22, long: 0.17, flare: 0.28 }).hair('back').long(0.72),
      says: [inferred('Her hair hangs loose.', 'The braid is a right that the Women\'s Circle gives to grown girls.', 'EotW 2', 'TGH 3'), guess('The apron and the short hem.', 'For work and play in the mud.')],
    },
  ],
};
export default folk;
