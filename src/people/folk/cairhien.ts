import { book, guess, inferred, type Folk } from '../format';

const slashes = (n: number, inks: readonly ('d' | 'e' | 'f')[]) => Array.from({ length: n }, (_, i) => ({ y: [0.775 - i * 0.03, 0.787 - i * 0.03] as const, ink: inks[i % inks.length], wide: 44 }));
const folk: Folk = {
  id: 'cairhien', name: 'Cairhien', people: 'cairhienin',
  skin: ['skin1', 'skin1', 'skin2'], hair: ['hairdark', 'hairblack', 'hairbrown', 'hairdark'],
  says: [
    book('Short and pale beside their neighbors.', 'NS 4', 'LoC 10'),
    book('They dress in dark, sober colors. How high they rank can be read from the colored slashes across the chest.', 'TGH 25', 'TFoH 46', 'LoC 4'),
    guess('Mostly dark hair.', 'Those whom the books describe mostly have it.'),
  ],
  looks: [
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.1, 5.6], weight: 3, moves: ['walk', 'stand', 'listen'],
      dyes: { a: ['charcoal', 'black', 'darkbrown', 'navy'], b: ['palegray', 'cream'], c: ['charcoal', 'black'] },
      wear: (t) => t.flesh().shirt('b').breeches('c').boots('darkleather').coat({ hem: 0.3 }).hair('short'),
      says: [book('A dark coat without any color.', 'TGH 25'), inferred('It reaches the knee.', 'The coats of nobles do.', 'TGH 32', 'TFoH 46')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [4.8, 5.3], weight: 3, moves: ['walk', 'stand', 'talk'],
      dyes: { a: ['charcoal', 'black', 'navy', 'darkbrown'], b: ['palegray', 'cream'] },
      wear: (t) => t.flesh().shoes('darkleather').dress({ hem: 0.045, flare: 0.3 }).hair('back').bun('top'),
      says: [book('Dark and severe, like all clothes of the city.', 'TGH 25', 'LoC 18'), inferred('Her hair is pinned up, but not high.', 'Towers of hair are for ladies.', 'ACoS 5')],
    },
    {
      id: 'innkeeper', name: 'An innkeeper', build: { frame: 'man' }, tall: [5.2, 5.6], weight: 0.7, moves: ['listen', 'stand'],
      dyes: { d: ['green', 'blue', 'red', 'gold'] },
      wear: (t) => t.flesh().shirt('white').breeches('black').shoes('black').coat({ hem: 0.3, ink: 'charcoal', stripes: slashes(1, ['d']) }).hair('back'),
      says: [inferred('One stripe of color on a dark gray coat.', 'An innkeeper of the city wears one, and the number of stripes tells a person\'s standing.', 'TGH 25')],
    },
    {
      id: 'lord', name: 'A young lord', build: { frame: 'man' }, tall: [5.2, 5.7], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['black', 'navy'], d: ['red', 'blue', 'gold'], e: ['white', 'green', 'yellow'], skin: ['skin1'] },
      wear: (t) => t.flesh().shirt('white').breeches('black', { to: 0.62 }).boots('black').coat({ hem: 0.3, stripes: [...slashes(7, ['d', 'e']), ...[0, 1, 2, 3].map((i) => ({ y: [0.5 - i * 0.035, 0.512 - i * 0.035] as const, ink: i % 2 ? ('d' as const) : ('e' as const), wide: 44 }))] }).sword().hair('frontshaved').powder(),
      says: [book('The higher the house, the farther the slashes run down the coat. Younger lords have taken to shaving and powdering the front of their heads as soldiers do.', 'TFoH 46', 'ACoS 5')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [4.9, 5.3], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['black', 'navy', 'plum'], d: ['red', 'blue', 'gold'], e: ['white', 'green', 'yellow'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.62, trim: 'palegray', stripes: slashes(8, ['d', 'e']) }).hair('back').bun('tower'),
      says: [book('Slashes of color down a dark gown, and hair piled into a high tower of curls.', 'TGH 32', 'TFoH 46', 'ACoS 5'), book('Her skirts can be so wide that she must turn sideways at a narrow door.', 'TGH 32')],
    },
    {
      id: 'servant', name: 'A house servant', build: { frame: 'woman' }, tall: [4.8, 5.3], weight: 1, where: 'city', moves: ['carry'],
      dyes: { a: ['charcoal', 'navy'], d: ['red', 'green', 'gold', 'blue'], b: ['white'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.05, flare: 0.26, sleeves: { cuff: 'd' } }).badge('d', 'disc', 0.08).apron('b', { flare: 0.32 }).hair('back').bun().tray('wood', ['white', 'silver']),
      says: [book('Servants of a great house show its colors on their cuffs, and its badge.', 'LoC 17'), guess('The shape of the badge, and the apron.', 'No house is meant.')],
    },
    {
      id: 'foregater', name: 'A man of the Foregate', build: { frame: 'man' }, tall: [5.1, 5.6], weight: 2, where: 'city', moves: ['talk', 'walk'],
      dyes: { a: ['red', 'gold', 'purple', 'teal'], b: ['cream', 'sky'], c: ['green', 'mustard', 'plum', 'blue'], d: ['rust', 'yellow', 'green', 'sky'] },
      wear: (t) => t.flesh().shirt('b', { open: 20 }).breeches('c', { baggy: 0.09, to: 0.85 }).shoes('leather').coat({ hem: 0.36, open: 24, loose: 0.13, collar: 'long', trim: 'd', stripes: [{ y: [0.4, 0.44], ink: 'd', wide: 70 }] }).sash('d').hair('full'),
      says: [book('Outside the walls about half the men dress as darkly as in the city. The rest wear bright coats, often worn and a poor fit, as if made for somebody else.', 'TGH 25', 'LoC 18', 'ACoS 4')],
    },
    {
      id: 'foregatewoman', name: 'A woman of the Foregate', build: { frame: 'woman' }, tall: [4.8, 5.3], weight: 2, where: 'city', moves: ['stand', 'talk', 'walk'],
      dyes: { a: ['red', 'yellow', 'teal', 'rose'], b: ['cream', 'white'], c: ['green', 'purple', 'blue'], d: ['gold', 'rust', 'sky', 'crimson'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.07, skirt: 'c', neck: 'round', stripes: [{ y: [0.12, 0.17], ink: 'd' }, { y: [0.24, 0.27], ink: 'a' }] }).hair('full').long(0.74).kerchief('d').shawl('d', { fringe: 'c' }),
      says: [book('Many women wear embroidered dresses with a bright scarf or shawl.', 'TGH 25'), guess('The skirt of another color, and its bands.', 'As if let down and mended with other cloth.')],
    },
    {
      id: 'foregate-boy', name: 'A boy of the Foregate', build: { frame: 'child' }, tall: [3, 4.2], weight: 0.6, where: 'city', moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'yellow', 'teal', 'mustard'], c: ['green', 'plum', 'blue'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.05, to: 0.7 }).bareLegs(0.65).barefoot().shirt('a', { hem: 0.36, loose: 0.1 }).sash('c').hair('full'),
      says: [inferred('A grown-up\'s bright castoffs, cut down.', 'Much of the Foregate dresses in such clothes.', 'TGH 25', 'LoC 18'), book('One boy among the refugees at Maerone goes barefoot, and his coat and breeches are full of holes.', 'LoC 5')],
    },
    {
      id: 'foregate-girl', name: 'A girl of the Foregate', build: { frame: 'child', woman: true }, tall: [3, 4.2], weight: 0.6, where: 'city', moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['red', 'yellow', 'teal', 'rose'], c: ['green', 'purple', 'blue'], d: ['gold', 'rust', 'sky'] },
      wear: (t) => t.flesh().bareLegs().barefoot().dress({ hem: 0.18, flare: 0.3, skirt: 'c', neck: 'round', stripes: [{ y: [0.22, 0.27], ink: 'd' }] }).sash('d').hair('full').long(0.76),
      says: [inferred('Two bright dresses made into one.', 'Secondhand finery is what many wear here.', 'TGH 25', 'LoC 18'), guess('The patched skirt and the bare feet.', 'For a girl whose family has little.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3, 4.2], weight: 0.6, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['charcoal', 'navy', 'darkbrown'], c: ['charcoal', 'graybrown'] },
      wear: (t) => t.flesh().shirt('palegray').breeches('c', { baggy: 0.03 }).shoes('darkleather').coat({ hem: 0.42 }).hair('bowl'),
      says: [inferred('As dark as his father\'s clothes.', 'The whole city dresses so, and nobody says that its children don\'t.', 'TGH 25')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3, 4.2], weight: 0.6, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['navy', 'charcoal', 'darkbrown'], b: ['palegray', 'cream'] },
      wear: (t) => t.flesh().breeches('b', { to: 0.99 }).shoes('darkleather').dress({ hem: 0.19, flare: 0.28 }).hair('back').tail(0.74),
      says: [inferred('The same dark wool.', 'It is what the grown women wear.', 'TGH 25', 'LoC 18'), guess('Pale stockings, and the hair tied back.', 'Pinning it up can wait.')],
    },
    {
      id: 'elder', name: 'An old townsman', build: { frame: 'elder' }, tall: [5, 5.4], weight: 0.6, moves: ['staff', 'stand', 'sit'],
      dyes: { a: ['charcoal', 'black'], c: ['charcoal'] },
      wear: (t) => t.flesh().shirt('palegray').breeches('c').shoes('black').coat({ hem: 0.28 }).hair('thin').shaft(4.8, undefined, { ink: 'black' }),
      says: [book('The same dark clothes as the rest of the city.', 'TGH 25'), guess('The stick.', 'For his age.')],
    },
    {
      id: 'old-woman', name: 'An old townswoman', build: { frame: 'elder', woman: true }, tall: [4.6, 5], weight: 0.6, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['black', 'charcoal', 'navy'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.045, flare: 0.28 }).hair('back').bun('top'),
      says: [book('Dark, like everybody else in the city.', 'TGH 25', 'LoC 18')],
    },
  ],
};
export default folk;
