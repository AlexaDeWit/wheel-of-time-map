import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'amadicia', name: 'Amadicia', people: 'amadician',
  skin: ['skin2', 'skin2', 'skin3', 'skin1'], hair: ['hairbrown', 'hairdark', 'hairlight', 'hairbrown'],
  says: [book('One group of captives from here is ruddy in the face.', 'CoT 9'), guess('Mostly brown hair.', 'The books describe few of them.')],
  looks: [
    {
      id: 'countryman', name: 'A countryman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['walk', 'stand', 'talk'],
      dyes: {},
      wear: (t) => t.flesh().breeches('black', { baggy: 0.05, to: 0.62 }).boots('darkleather').coat({ hem: 0.4, ink: 'black' }).hair('short').hat('brim', 'black'),
      says: [book('Countrymen go in black and nothing else, buttoned to the neck.', 'ACoS 14'), guess('The hat.', 'The books don\'t say.')],
    },
    {
      id: 'bonnet', name: 'A woman in a deep bonnet', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 4, moves: ['carry'],
      dyes: { a: ['gray', 'brown', 'blue', 'green', 'russet'], b: ['cream', 'undyed', 'palegray', 'sky'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.36 }).hair('back').bonnet('b', 'a').basket('straw', 'rust'),
      says: [book('Women wear bonnets so deep that they almost hide the face.', 'TFoH 9', 'TFoH 18'), book('Some carry baskets to market in a town that lies under the Seanchan.', 'KoD 12')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 2, where: 'town', moves: ['walk', 'talk', 'stand'],
      dyes: { a: ['brown', 'gray', 'navy', 'darkgreen'], c: ['graybrown', 'charcoal'] },
      wear: (t) => t.flesh().shirt('white').breeches('c', { to: 0.62 }).boots('leather').coat({ hem: 0.29, flare: 0.14, buttons: 'brass' }).hair('short'),
      says: [book('A coat down to the knee.', 'TFoH 9', 'KoD 12')],
    },
    {
      id: 'curls', name: 'A woman of fashion', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0.6, where: 'town', moves: ['stand', 'walk'],
      dyes: { a: ['rose', 'sky', 'mustard', 'green'], d: ['crimson', 'navy', 'plum'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.5, trim: 'cream', belt: 'd' }).hair('full').long(0.79),
      says: [book('Long curls to the shoulder are the fashion here.', 'TFoH 9', 'LoC 9'), guess('The cut of the dress.', 'Ladies at court ride in bright silk and plumed hats, with long ringlets, and one visitor scorns the large velvet bows. Neither is drawn.')],
    },
    {
      id: 'soldier', name: 'A soldier of the King', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.1], weight: 0.4, where: 'town', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('graybrown', { to: 0.62 }).boots('darkleather').mail('steel', 0.38).cloak('blue', { open: 40, hood: 'none' }).hair('cropped').helmet('conical').spear(7.5),
      says: [book('Mail, a conical steel cap and a blue cloak.', 'TFoH 13'), guess('The spear, and a cloak without its Star and Thistle.', 'The passage names no weapon, and the badge is too fine to draw.')],
    },
    {
      id: 'whitecloak', name: 'A Child of the Light', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.2], weight: 0.9, where: 'town', moves: ['stand', 'walk', 'talk'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('white', { to: 0.62 }).boots('black').mail('steel', 0.38).surcoat('white', { badge: 'gold', device: 'disc' }).cloak('white', { open: 44, hood: 'none' }).sword().hair('cropped').helmet('conical'),
      says: [book('Their cloaks are snow-white, over bright mail, and on the breast flares a golden sun. In the streets of Amador they seem to be one man in five.', 'TFoH 11', 'TFoH 13', 'TFoH 18'), guess('The sun is drawn on a tunic, as a plain disc.', 'So that it shows when the cloak hangs open.')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.3], weight: 0.5, moves: ['stand', 'sit'],
      dyes: { a: ['gray', 'darkbrown', 'navy'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.32 }).apron('white', { flare: 0.32, long: 0.05 }).hair('back').bonnet('palegray'),
      says: [inferred('The same bonnet.', 'Many women wear it, and no age is given.', 'TFoH 9')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['staff', 'sit'],
      dyes: {  },
      wear: (t) => t.flesh().breeches('black', { baggy: 0.05 }).shoes('darkleather').coat({ hem: 0.36, ink: 'black' }).hair('thin').beard('full').hat('brim', 'black').shaft(4.6),
      says: [inferred('Black from his collar down.', 'So are the countrymen whom one visitor sees abroad.', 'ACoS 14'), guess('The beard, the hat and the stick.', 'For his age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { c: ['charcoal', 'black', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05 }).shoes('darkleather').coat({ hem: 0.45, ink: 'black' }).hair('bowl'),
      says: [inferred('A black coat, buttoned to the neck.', 'Countrymen seen abroad are all in black.', 'ACoS 14'), guess('The hair.', 'Cut at home, round a bowl.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['darkbrown', 'gray', 'navy'], b: ['cream', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.13, flare: 0.3 }).hair('back').bonnet('b'),
      says: [inferred('A bonnet like the women\'s.', 'The books don\'t describe the girls.', 'TFoH 9', 'KoD 12'), guess('The dark dress.', 'The books don\'t say.')],
    },
  ],
};
export default folk;
