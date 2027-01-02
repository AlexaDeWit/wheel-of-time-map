import { book, guess, inferred, type Folk } from '../format';

const folk: Folk = {
  id: 'sea-folk', name: 'The Sea Folk', people: 'seafolk',
  skin: ['skin7', 'skin8', 'skin7', 'skin6'], hair: ['hairblack'],
  says: [
    book('Dark skin, darker than that of most Tairens, black hair that is mostly straight, and tattooed hands.', 'TSR 19', 'ACoS 13'),
    book('Aboard ship the men wear no shirt and nobody wears shoes. Men shave. Both wear chains and earrings, and some women a ring in the nose.', 'TSR 19', 'ACoS 13'),
    book('A star with six points is tattooed by the right thumb, and the left hand shows the clan.', 'TGH pro'),
    guess('The tattoos are not drawn.', 'They are too fine for these figures.'),
  ],
  looks: [
    {
      id: 'deckhand', name: 'A deckhand', build: { frame: 'man', girth: 1.03 }, tall: [5.5, 6.1], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { c: ['charcoal', 'navy', 'darkbrown'], d: ['red', 'yellow', 'teal', 'green'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('short').earrings('gold', { n: 2 }).chains('gold', { n: 2, low: 0.76, wide: 40 }),
      says: [book('Baggy breeches of a dark, oiled cloth, open at the ankle and held by a narrow, colorful sash.', 'TSR 19')],
    },
    {
      id: 'deckwoman', name: 'A woman of the crew', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { b: ['red', 'blue', 'green', 'teal', 'yellow'], c: ['charcoal', 'navy'], d: ['yellow', 'red', 'sky', 'purple'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.56, sleeves: { loose: 0.09 } }).breeches('c', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('back').long(0.76).earrings('gold').chains('gold', { n: 1, low: 0.74, wide: 34 }),
      says: [book('The same breeches, with a loose blouse in brilliant red, blue or green. Women are half the crew.', 'TSR 19'), book('Once the land is out of sight, the women go without the blouse. This one is in port.', 'TSR 20')],
    },
    {
      id: 'sailmistress', name: 'A Sailmistress', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0.6, moves: ['stand', 'walk'],
      dyes: { b: ['blue', 'green', 'yellow', 'crimson'], d: ['red', 'sky', 'gold'], hair: ['hairblack', 'hairgray', 'hairblack'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.56, sleeves: { loose: 0.1 } }).breeches('b', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('back').long(0.74).earrings('gold', { n: 2 }).noseChain('gold').chains('gold', { n: 2, low: 0.74, wide: 36 }),
      says: [book('Brocaded silk, often in one color, with several rings to an ear. A fine chain, hung with small golden medallions, runs from the nose ring to an earring.', 'TSR 19', 'ACoS 13')],
    },
    {
      id: 'cargomaster', name: 'A Cargomaster', build: { frame: 'man', girth: 1.12 }, tall: [5.5, 6], weight: 0.5, moves: ['stand', 'walk', 'talk'],
      dyes: { c: ['green', 'blue', 'crimson'], d: ['red', 'yellow'], hair: ['hairgray', 'hairblack'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('short').earrings('gold', { n: 2 }).chains('gold', { n: 3, low: 0.72, wide: 40 }),
      says: [book('One wears loose breeches of silk and carries two curved knives in his sash. He has three heavy chains, and eight gold rings, four to an ear.', 'TSR 19'), guess('The knives and half of the rings are left out.', 'They are too fine for these figures.')],
    },
    {
      id: 'porter', name: 'A hand with a load', build: { frame: 'man', girth: 1.08 }, tall: [5.5, 6.1], weight: 1.5, moves: ['shoulder'],
      dyes: { c: ['charcoal', 'darkbrown'], d: ['green', 'red', 'mustard'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('short').earrings('gold').sack('undyed'),
      says: [inferred('Cargo on his shoulder.', 'They live by trade. The sack is a guess.', 'TSR 19')],
    },
    {
      id: 'parasol', name: 'A parasol bearer', build: { frame: 'man' }, tall: [5.6, 6.1], weight: 0.25, moves: ['guard'],
      dyes: { d: ['yellow', 'green'], e: ['red', 'blue'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('navy', { baggy: 0.15, to: 0.9 }).barefoot().sash('d').hair('short').earrings('gold').parasol('e', 'gold', 2),
      says: [book('A fringed parasol with two tiers is carried for the Wavemistress of a clan.', 'LoC 5', 'KoD 20'), guess('Who carries it, and that he dresses like the crew.', 'The bearers are named, but not described.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.6, moves: ['sit', 'stand'],
      dyes: { c: ['navy', 'blue'], hair: ['hairwhite', 'hairgray'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.15, to: 0.9 }).barefoot().sash('red').hair('thin').earrings('gold', { n: 2 }).chains('gold', { n: 2, low: 0.74, wide: 40 }),
      says: [book('One old man of high rank has little white hair left, dark blue silk breeches, a long red sash and a full dozen earrings.', 'ACoS 13')],
    },
    {
      id: 'child', name: 'A child', build: { frame: 'child' }, tall: [3.1, 4.5], weight: 1.2, moves: ['walk', 'squat'],
      dyes: { b: ['yellow', 'red', 'sky'], c: ['charcoal', 'navy'], d: ['red', 'green'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.56, sleeves: { to: 0.7, loose: 0.07 } }).breeches('c', { baggy: 0.1, to: 0.88 }).barefoot().sash('d').hair('short'),
      says: [guess('A blouse and breeches like their elders\'.', 'The books don\'t describe small children.')],
    },
  ],
};
export default folk;
