import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'illian', name: 'Illian', people: 'illianer',
  skin: ['skin2', 'skin3', 'skin3', 'skin4'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairbrown', 'hairlight'],
  says: [
    book('Many men wear a beard and shave the upper lip.', 'TDR 42', 'LoC 16', 'ACoS 41'),
    guess('Their skin and hair.', 'The books describe too few of them to tell. Most whom they do describe have dark hair.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['blue', 'gray', 'green', 'rust', 'brown'], c: ['charcoal', 'graybrown', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('cream').breeches('c', { baggy: 0.05, to: 0.62 }).boots('darkleather').coat({ hem: 0.33, flare: 0.2, buttons: 'brass' }).hair('short').beard('shaven-lip'),
      says: [book('A long coat with a raised collar, a beard and a bare upper lip. Several men are described so.', 'LoC 16', 'ACoS 15')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 4, moves: ['stand', 'walk', 'listen'],
      dyes: { a: ['green', 'blue', 'rust', 'plum', 'teal'], d: ['cream', 'yellow', 'sky', 'red'], e: ['straw', 'undyed'] },
      wear: (t) => t.flesh().breeches('a', { to: 0.99 }).shoes('a').dress({ hem: 0.11, flare: 0.36, neck: 'round' }).hair('back').bun().hat('brim', 'e', 'd').hatScarf('d'),
      says: [book('Women seem to favor hats with a wide brim and a scarf that winds round the neck.', 'TDR 42'), book('A hem high enough to show the slippers, on two women of Illian. One has stockings to match her dress.', 'TGH pro', 'ACoS 41')],
    },
    {
      id: 'dockman', name: 'A sailor ashore', build: { frame: 'man', girth: 1.1 }, tall: [5.4, 6], weight: 2, where: 'town', moves: ['shoulder', 'walk'],
      dyes: { a: ['graybrown', 'blue', 'russet'], c: ['undyed', 'gray', 'brown'] },
      wear: (t) => t.flesh().shirt('undyed', { sleeves: { to: 0.62, loose: 0.06 } }).breeches('c', { baggy: 0.09, to: 0.86 }).barefoot().vest('a').hair('short').beard('shaven-lip').sack('undyed'),
      says: [book('In an inn by the docks there are men in the plain coats and vests of workmen, and some go barefoot, as sailors do.', 'TDR 42'), guess('The sack.', 'Somebody has to unload the ships.')],
    },
    {
      id: 'merchant', name: 'A merchant', build: { frame: 'man', girth: 1.18, belly: 0.7 }, tall: [5.4, 5.9], weight: 0.8, where: 'city', moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['brown', 'charcoal', 'navy', 'gray'], d: ['gold', 'cream'] },
      wear: (t) => t.flesh().shirt('white').breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.35, flare: 0.16, sleeves: { cuff: 'd' } }).hair('full').beard('shaven-lip'),
      says: [book('Six merchants abroad wear somber coats and dresses, hardly embroidered at all.', 'WH 26')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['crimson', 'plum', 'teal'], d: ['gold'] },
      wear: (t) => t.flesh().shoes('gold').bareLegs(0.6).dress({ hem: 0.12, flare: 0.46, neck: 'square', trim: 'd', belt: 'd' }).hair('back').bun().chains('gold', { n: 1, low: 0.77 }),
      says: [book('A scarlet dress with a low neck and a high hem over golden slippers marks one rich woman as Illian\'s.', 'TGH pro'), guess('The chain and the bun.', 'The books don\'t say.')],
    },
    {
      id: 'companion', name: 'One of the Companions', build: { frame: 'man', girth: 1.06 }, tall: [5.7, 6.2], weight: 0.5, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.42, ink: 'green', split: 5, sleeves: { cuff: 'yellow' } }).plate('steel').badge('gold', 'disc', 0.17).sword().hair('cropped').helmet('barred').spear(8),
      says: [book('A green coat with yellow cuffs and a conical helmet with bars before the face.', 'TPoD 14'), guess('The gold disc on the breastplate, and the spear.', 'The glossary puts nine bees there, which are too small to draw. The spear suits a guard.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['sit', 'stand'],
      dyes: { a: ['gray', 'brown', 'navy'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.36, flare: 0.14 }).hair('thin').beard('shaven-lip'),
      says: [inferred('The same coat and beard.', 'As younger men wear them.', 'LoC 16')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'navy', 'plum'], d: ['cream', 'sky'], e: ['straw', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.07, flare: 0.32 }).hair('back').bun().hat('brim', 'e', 'd').hatScarf('d'),
      says: [inferred('The hat, with its scarf round her neck.', 'Women of the city seem fond of both.', 'TDR 42')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'blue', 'mustard', 'green'], c: ['graybrown', 'undyed'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.06, to: 0.8 }).barefoot().vest('a').hair('short'),
      says: [guess('A vest, short breeches and bare feet.', 'Nobody describes the children here. It is often hot.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['green', 'blue', 'rust', 'teal'], d: ['cream', 'yellow', 'red'], e: ['straw', 'undyed'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.19, flare: 0.32, neck: 'round' }).hair('back').long(0.78).hat('brim', 'e', 'd'),
      says: [inferred('A hat with a wide brim.', 'Women seem to favor them.', 'TDR 42'), guess('The dress, and no scarf.', 'It would only get lost.')],
    },
  ],
};
export default folk;
