import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'ghealdan', name: 'Ghealdan', people: 'ghealdanin',
  skin: ['skin2', 'skin3', 'skin2', 'skin3'], hair: ['hairdark', 'hairbrown', 'hairdark', 'hairlight'],
  says: [
    guess('Almost all of their daily dress.', 'The novels describe the soldiers of Ghealdan, but say little of what its people wear. This map gives them plain clothes of wool that fit both neighbors.'),
    inferred('Mostly fair.', 'One man is called dark for a Ghealdanin.', 'KoD 18'), guess('Their hair.', 'The books describe few of them.'),
  ],
  looks: [
    {
      id: 'villager', name: 'A villager', build: { frame: 'man' }, tall: [5.5, 6], weight: 3, moves: ['walk', 'talk', 'stand'],
      dyes: { a: ['brown', 'olive', 'russet', 'graybrown'], c: ['graybrown', 'gray', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { baggy: 0.06, to: 0.62 }).boots('leather').coat({ hem: 0.42, buttons: 'wood' }).hair('short').hat('cap', 'c'),
      says: [book('The man of an inn in the village of Jarra has a coat with wooden buttons.', 'TDR 8'), inferred('A plain farmer\'s coat and a cap.', 'One man in Samara wears such a coat and holds a cap in his hands.', 'TFoH 39')],
    },
    {
      id: 'goodwife', name: 'A goodwife', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['gray', 'blue', 'rust', 'green', 'plum'], d: ['red', 'mustard', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.38 }).apron('white', { flare: 0.38, long: 0.05 }).hair('back').bun().kerchief('d'),
      says: [inferred('A plain dress with a white apron.', 'A cook in Samara wears gray with one, though she may have come from elsewhere.', 'TFoH 39'), inferred('A bright scarf.', 'A red one lies lost on the green of a village.', 'TDR 8')],
    },
    {
      id: 'shopkeeper', name: 'A shopkeeper', build: { frame: 'man', girth: 1.14, belly: 0.5 }, tall: [5.4, 5.9], weight: 1.5, where: 'town', moves: ['talk', 'stand', 'walk'],
      dyes: { a: ['blue', 'navy', 'darkgreen'] },
      wear: (t) => t.flesh().shirt('cream').breeches('a', { to: 0.62 }).boots('leather').coat({ hem: 0.4, buttons: 'brass' }).hair('short'),
      says: [inferred('A blue woolen coat and breeches.', 'A man in Samara who looks like a former shopkeeper wears them, though he may have come from elsewhere.', 'TFoH 39')],
    },
    {
      id: 'maid', name: 'A young woman', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 1.5, moves: ['carry'],
      dyes: { a: ['russet', 'teal', 'mustard'], b: ['cream', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').shirt('b').skirt('a', { hem: 0.08 }).vest('a', { hem: 0.6 }).hair('back').braid({ over: false, tie: 'a' }).basket('straw', 'green'),
      says: [guess('A blouse, a bodice and a skirt.', 'The books don\'t say.')],
    },
    {
      id: 'lancer', name: 'A lancer of the Queen', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.1], weight: 0.5, where: 'town', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('graybrown', { to: 0.62 }).boots('darkleather').coat({ hem: 0.42, ink: 'darkgreen', split: 5 }).plate('steel').sword().hair('cropped').helmet('conical', 'darkgreen').spear(10, { tassel: 'green' }),
      says: [book('A green coat, a burnished breastplate, a conical green helmet, and a lance with a green streamer.', 'WH 2', 'CoT 25', 'CoT 27')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { a: ['gray', 'brown', 'olive'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('graybrown', { baggy: 0.05 }).shoes('leather').coat({ hem: 0.38 }).hair('thin').beard('full').shaft(4.6),
      says: [guess('All of it.', 'The books don\'t say.')],
    },
    {
      id: 'old-woman', name: 'An old woman', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'plum', 'brown'], d: ['mustard', 'russet', 'blue'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, flare: 0.34 }).apron('white', { flare: 0.34, long: 0.05 }).hair('back').kerchief('d', { cover: true }),
      says: [guess('Gray wool, an apron and a scarf over her hair.', 'The books don\'t say.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'blue', 'olive'], c: ['graybrown', 'gray'], d: ['red', 'blue', 'mustard'] },
      wear: (t) => t.flesh().shirt('a', { hem: 0.46 }).breeches('c', { baggy: 0.06 }).shoes('leather').hair('short').hat('cap', 'd'),
      says: [inferred('A knitted cap.', 'One lies lost on a village green.', 'TDR 8')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['blue', 'rust', 'gray', 'olive'], d: ['red', 'mustard', 'sky'] },
      wear: (t) => t.flesh().bareLegs().shoes('leather').dress({ hem: 0.19, flare: 0.32 }).apron('undyed', { hem: 0.24, flare: 0.32, long: 0.19 }).hair('back').braid({ over: false, tie: 'd' }),
      says: [guess('Dress, apron and braid.', 'The novels leave the children of Ghealdan undescribed, so she has her mother\'s clothes in small.')],
    },
  ],
};
export default folk;
