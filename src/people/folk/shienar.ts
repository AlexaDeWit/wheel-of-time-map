import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'shienar', name: 'Shienar', people: 'shienaran',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairblack', 'hairdark', 'hairdark'],
  says: [
    book('Faces must be bare inside a town of the Borderlands, so that no Myrddraal can walk in under a hood.', 'EotW 46', 'NS 15'),
    book('Men who fight shave their heads, all but a topknot tied with a cord of leather.', 'EotW 46', 'TGH 2'),
    book('Dark hair and tan skin are common.', 'TGS pro'),
  ],
  looks: [
    {
      id: 'soldier', name: 'A soldier', build: { frame: 'man', girth: 1.1 }, tall: [5.6, 6.15], weight: 2, where: 'town', moves: ['guard', 'staff'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('darkbrown', { to: 0.62 }).boots('darkleather').mail('darksteel', 0.36).surcoat('gold', { badge: 'black', hem: 0.34 }).shoulderPlates().belt('darkleather', { off: 0.23 }).slung('sword').hair('topknot').spear(8),
      says: [book('A gold surcoat with the Black Hawk over plate and mail, and a long sword across the back.', 'EotW 46', 'TGH 3')],
    },
    {
      id: 'helmed', name: 'A soldier in his helmet', build: { frame: 'man', girth: 1.1 }, tall: [5.6, 6.15], weight: 0.6, where: 'town', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('darkbrown', { to: 0.62 }).boots('darkleather').mail('darksteel', 0.36).surcoat('gold', { badge: 'black', hem: 0.34 }).shoulderPlates().belt('darkleather', { off: 0.23 }).slung('sword').helmet('barred').spear(8),
      says: [book('The helmet is a plain cone, with bars before the face.', 'TGH 3', 'TGH 9')],
    },
    {
      id: 'woman', name: 'A woman of the town', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['blue', 'green', 'russet', 'plum', 'gray'], d: ['gold', 'cream', 'rose', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.045, trim: 'd', neck: 'high' }).hair('back').long(0.68),
      says: [book('Dresses are trimmed in color, and some have flowers worked on them.', 'TGH 3', 'TGH 8'), guess('Hair worn long and loose.', 'The books describe the men\'s hair far more often.')],
    },
    {
      id: 'menial', name: 'A man at work in the yards', build: { frame: 'man' }, tall: [5.5, 6], weight: 2, where: 'town', moves: ['shoulder', 'walk'],
      dyes: { b: ['undyed', 'graybrown', 'gray'], c: ['darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.04 }).shirt('b').boots('leather').vest('leather', { hem: 0.46, open: 3 }).belt('darkleather').hair('bowl').sack(),
      says: [book('Those who do the heavy work wear leather jerkins, and their hair is cut round as if under a bowl.', 'TGH 3')],
    },
    {
      id: 'servant', name: 'A servant of the keep', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 1, where: 'town', moves: ['carry'],
      dyes: {},
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.05, ink: 'black', trim: 'gold' }).badge('gold', 'bird', 0.08).hair('back').bun().basket('straw', 'white'),
      says: [book('The servants of the lord\'s keep wear black and gold, the colors of the soldiers\' surcoats.', 'EotW 46'), guess('How the two colors are divided, and the hawk.', 'The books name the colors and no more.')],
    },
    {
      id: 'smith', name: 'An armorer', build: { frame: 'man', girth: 1.22 }, tall: [5.6, 6], weight: 0.5, moves: ['hammer'],
      dyes: { b: ['undyed', 'gray'] },
      wear: (t) => t.flesh({ fists: true, arms: true }).shirt('b', { sleeves: { to: 0.35 } }).breeches('darkbrown').boots('darkleather').apron('leather', { bib: true, flare: 0.16, hem: 0.26, from: 0.61, wide: 62 }).hair('bowl').hammer(),
      says: [book('Half a dozen smithies ring in the yard of the keep, and the men at the bellows wear leather aprons.', 'EotW 46'), guess('The rolled sleeves.', 'For the heat of the forge.')],
    },
    {
      id: 'elder', name: 'An old soldier', build: { frame: 'elder' }, tall: [5.4, 5.9], weight: 0.8, moves: ['staff', 'stand'],
      dyes: { a: ['darkbrown', 'russet', 'charcoal'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.32, belt: 'darkleather' }).hair('topknot').shaft(5),
      says: [inferred('He keeps his topknot.', 'It is the mark of a man who fights.', 'EotW 46', 'TGH 2'), guess('The coat and the stick.', 'For his age.')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.3, 4.6], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['russet', 'blue', 'green'], c: ['darkbrown', 'graybrown'], d: ['gold', 'cream'] },
      wear: (t) => t.flesh().breeches('c').boots('leather').shirt('a', { hem: 0.38, loose: 0.06 }).belt('leather').hair('bowl'),
      says: [guess('Everything they wear.', 'The books give no child of Shienar any clothes.')],
    },
  ],
};
export default folk;
