import { book, guess, type Folk } from '../format';

const folk: Folk = {
  id: 'seanchan', name: 'The Seanchan', people: 'seanchan',
  skin: ['skin1', 'skin2', 'skin3', 'skin4', 'skin5', 'skin6', 'skin7', 'skin8'], hair: ['hairblack', 'hairdark', 'hairbrown', 'hairlight', 'hairgold', 'hairblack'],
  says: [
    book('Every complexion, from very pale to very dark, for the empire is the size of a continent.', 'WH 16', 'TPoD 24', 'CoT 1'),
    guess('Two kinds of people are left out.', 'Those whom the Seanchan hold as property, leashed or veiled in little, belong in the words about them and not in a picture of a street.'),
  ],
  looks: [
    {
      id: 'soldier', name: 'A soldier', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6.1], weight: 1.5, moves: ['guard'],
      dyes: { a: ['blue', 'green', 'crimson', 'navy'], d: ['gold', 'yellow', 'silver'], e: ['white', 'blue', 'crimson'] },
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.75 }).boots('black').segments(['a', 'd']).sword().helmet('insect', 'a', { trim: 'd', plume: 'e' }).spear(7.5, 3.4, { tassel: 'e' }),
      says: [book('Lacquered plates that overlap, striped in bright colors, and a helmet like the head of a great insect, jaws and all. Thin plumes mark an officer.', 'TGH 29', 'TGH 40', 'CoT 1'), guess('Which colors go together.', 'The books tell several regiments apart by them.')],
    },
    {
      id: 'suldam', name: 'A sul\'dam', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0.6, moves: ['stand', 'walk'],
      dyes: {},
      wear: (t) => t.flesh().boots('darkleather').dress({ hem: 0.095, ink: 'blue', panels: 'red', flare: 0.22 }).hair('back').bun(),
      says: [book('A blue dress that ends above the ankles of her boots, with red panels on the breast and the sides of the skirt, each bearing forked lightning in silver.', 'TGH 29'), guess('Her hair.', 'The books leave it open.')],
    },
    {
      id: 'blood', name: 'A woman of the Blood', build: { frame: 'woman' }, tall: [5, 5.6], weight: 0.2, moves: ['stand'],
      dyes: { a: ['sky', 'green', 'crimson', 'gold'], b: ['white', 'cream', 'rose'], d: ['gold', 'silver'] },
      wear: (t) => t.flesh().nails('a').shoes('white').dress({ hem: 0.035, ink: 'b', pleats: true, flare: 0.5 }).robe('a', 'd').hair('crest').long(0.72, { wide: 34 }),
      says: [book('A long embroidered robe, open over pleated skirts. The sides of the head are shaved and leave a crest, and the nails are an inch long and lacquered.', 'TGH 40', 'TSR 1', 'WH 17')],
    },
    {
      id: 'sojhin', name: 'A high servant of the Blood', build: { frame: 'man' }, tall: [5.4, 6], weight: 0.4, moves: ['stand', 'listen'],
      dyes: { a: ['green', 'navy', 'plum'], d: ['gold', 'sky', 'cream'] },
      wear: (t) => t.flesh().breeches('charcoal').shoes('black').coat({ hem: 0.2, trim: 'd', belt: 'd', split: 4, flare: 0.1 }).hair('halfshaved').braid({ over: false, to: 0.7, tie: 'd' }),
      says: [book('The left side of the head is shaved, and the rest hangs in a tail. They belong to the Blood, and stand far above free commoners.', 'TGH 42', 'WH 14', 'WH 28'), guess('The long coat.', 'Each house dresses them in its own way.')],
    },
    {
      id: 'noble', name: 'A lesser noble', build: { frame: 'man' }, tall: [5.5, 6], weight: 0.4, moves: ['walk', 'stand'],
      dyes: { a: ['crimson', 'blue', 'green'], c: ['cream', 'gold', 'white'], d: ['gold', 'silver'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.19, to: 0.94 }).shoes('black').coat({ hem: 0.2, trim: 'd', edge: 'd', open: 6, split: 20 }).sash('d').hair('crest'),
      says: [book('Very full trousers and a long coat.', 'CoT 1'), guess('The crest of hair on him.', 'Men of the Blood shave their heads in several ways.')],
    },
    {
      id: 'settler', name: 'A settler', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 6], weight: 3, moves: ['shoulder', 'hoe', 'walk'],
      dyes: { a: ['graybrown', 'blue', 'rust', 'green'], b: ['undyed', 'tan'], c: ['brown', 'gray', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.07, to: 0.8 }).boots('leather', { to: 0.18 }).shirt('a', { hem: 0.36, loose: 0.05 }).sash('b').hair('short').hat('cone', 'straw').sack('tan'),
      says: [book('Farmers and craftsfolk came across the ocean by the thousand, to stay.', 'WH 14', 'CoT 1'), guess('Everything he wears.', 'The books never say how these settlers dress.')],
    },
    {
      id: 'settlerwoman', name: 'A woman of the settlers', build: { frame: 'woman', girth: 1.06 }, tall: [5, 5.6], weight: 3, moves: ['carry', 'stand', 'walk'],
      dyes: { a: ['teal', 'rust', 'mustard', 'blue'], b: ['undyed', 'cream'], d: ['red', 'green', 'plum'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.08, ink: 'b', flare: 0.26 }).coat({ hem: 0.3, collar: 'none', belt: 'd', split: 16, sleeves: { to: 0.66, wide: 0.1 } }).hair('back').bun('top').basket('straw', 'green'),
      says: [guess('Everything she wears.', 'The books never say how these settlers dress. This is a plain farm version of the robes above.')],
    },
    {
      id: 'elder', name: 'An old settler', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.8, moves: ['staff', 'squat'],
      dyes: { a: ['graybrown', 'blue', 'gray'], c: ['brown', 'charcoal'], b: ['undyed'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.07, to: 0.8 }).boots('leather', { to: 0.18 }).shirt('a', { hem: 0.34, loose: 0.05 }).sash('b').hair('thin').beard('shaven-lip').shaft(5, 3.1),
      says: [guess('Everything he wears.', 'The books never say how these settlers dress.')],
    },
    {
      id: 'child', name: 'A settler child', build: { frame: 'child' }, tall: [3.2, 4.5], weight: 1.5, moves: ['walk', 'stand'],
      dyes: { a: ['teal', 'rust', 'mustard', 'red'], c: ['brown', 'gray'], b: ['undyed', 'cream'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.07, to: 0.7 }).shoes('leather').shirt('a', { hem: 0.38, loose: 0.06 }).sash('b', { tail: false }).hair('short'),
      says: [guess('Everything they wear.', 'The books never say how these settlers dress.')],
    },
  ],
};
export default folk;
