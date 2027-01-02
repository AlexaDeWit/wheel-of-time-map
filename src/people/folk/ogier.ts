import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'ogier', name: 'The Ogier', people: 'ogier',
  skin: ['skin2', 'skin3', 'skin2'], hair: ['hairdark', 'hairblack', 'hairbrown'],
  says: [
    book('Half as tall again as a tall man, with a nose nearly as wide as the face, tufted ears, and brows that hang down like mustaches.', 'TGH 3', 'TGH 26'),
    guess('Ten feet is the height of a grown man here.', 'Reckoned from how he stands beside men.'),
  ],
  looks: [
    {
      id: 'man', name: 'A man', build: { frame: 'man', girth: 1.14 }, tall: [9.4, 10.2], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['navy', 'brown', 'darkgreen', 'gray'], c: ['graybrown', 'charcoal', 'brown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.1, to: 0.62 }).boots('darkleather', { to: 0.27, toe: 1.1 }).coat({ hem: 0.2, flare: 0.42, buttons: 'brass' }).hair('full').ogier(),
      says: [book('Young men shave. They wear plain coats that button to the neck and flare about the knees.', 'TGH 35'), inferred('Baggy trousers, and high boots with wide toes.', 'One young man abroad wears them.', 'EotW 36')],
    },
    {
      id: 'worker', name: 'A man at work', build: { frame: 'man', girth: 1.18 }, tall: [9.4, 10.2], weight: 2, moves: ['hoe'],
      dyes: { b: ['cream', 'undyed', 'sky'], c: ['graybrown', 'olive', 'brown'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.5, sleeves: { to: 0.72, loose: 0.08 } }).breeches('c', { baggy: 0.1, to: 0.62 }).boots('darkleather', { to: 0.27, toe: 1.1 }).belt('leather').hair('full').ogier().hoe(),
      says: [book('Many are in their shirtsleeves, with shovels, mattocks and saws.', 'TGH 35')],
    },
    {
      id: 'young-woman', name: 'A young woman', build: { frame: 'woman', girth: 1.06 }, tall: [8.2, 9], weight: 2, moves: ['stand', 'walk'],
      dyes: { a: ['green', 'blue', 'mustard'], d: ['darkgreen', 'green', 'navy'], e: ['rose', 'yellow', 'white'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.38 }).cloak('d', { trim: 'e', open: 46 }).hair('back').long(0.74).flowers('e').ogier(),
      says: [book('A long dress and a cloak worked with flowers. Younger women have the needlework on the cloak alone.', 'TGH 35'), book('Many women have flowers in their hair.', 'TGH 35'), book('Women\'s ears and noses are finer than men\'s.', 'TGH 35')],
    },
    {
      id: 'woman', name: 'A grown woman', build: { frame: 'woman', girth: 1.12 }, tall: [8.4, 9.2], weight: 2, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['blue', 'plum', 'rust', 'teal'], d: ['yellow', 'cream', 'rose'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.42, trim: 'd' }).scrolls('d', { off: 0.05, n: 3, low: 0.63, high: 0.82 }).hair('back').bun().flowers('d').ogier(),
      says: [book('Older women wear embroidered dresses.', 'TGH 35')],
    },
    {
      id: 'elder', name: 'An Elder', build: { frame: 'elder', girth: 1.14 }, tall: [9, 9.8], weight: 0.8, moves: ['stand', 'sit'],
      dyes: { a: ['brown', 'navy', 'gray'] },
      wear: (t) => t.flesh().breeches('charcoal', { baggy: 0.1, to: 0.62 }).boots('darkleather', { to: 0.27 }).coat({ hem: 0.2, flare: 0.4, buttons: 'brass' }).hair('full').beard('pointed').beard('long-mustache').ogier(),
      says: [book('Older men have mustaches as long as their brows, and a narrow beard under the chin.', 'TGH 35')],
    },
    {
      id: 'grandmother', name: 'A grandmother', build: { frame: 'elder', woman: true, girth: 1.1 }, tall: [8, 8.8], weight: 0.8, moves: ['stand', 'sit'],
      dyes: { a: ['plum', 'navy', 'darkgreen'], d: ['cream', 'rose', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.38, trim: 'd', stripes: [{ y: [0.07, 0.5], ink: 'd', wide: 9 }] }).scrolls('d', { off: 0.05, n: 3, low: 0.63, high: 0.84 }).hair('back').bun().ogier(),
      says: [book('Some women with gray hair have flowers and vines from the neck to the hem.', 'TGH 35')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [4.6, 6.4], weight: 0.5, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'rust', 'blue'], c: ['graybrown', 'brown'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.44 }).breeches('c', { baggy: 0.08 }).shoes('leather').hair('full').ogier(),
      says: [guess('A long shirt and trousers.', 'The books don\'t describe the children\'s clothes.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [4.4, 6.2], weight: 0.5, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'sky', 'rust', 'mustard'], e: ['rose', 'yellow', 'white'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.17, flare: 0.32 }).hair('back').long(0.76).flowers('e').ogier(),
      says: [inferred('Flowers in her hair.', 'Many of the grown women have them.', 'TGH 35'), guess('A plain dress.', 'The needlework comes with age.')],
    },
  ],
};
export default folk;
