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
      id: 'soldier', name: 'A soldier', build: { frame: 'man', girth: 1.06 }, tall: [5.5, 6.1], weight: 1.5, where: 'town', moves: ['guard', 'staff'],
      dyes: { a: ['blue', 'green', 'crimson', 'navy'], d: ['gold', 'black', 'rust'], e: ['white', 'blue', 'crimson'] },
      wear: (t) => t.flesh({ fists: true }).breeches('charcoal', { to: 0.62 }).boots('black').segments(['a', 'd']).sword().helmet('insect', 'a', { trim: 'd' }).spear(7.5, { tassel: 'e' }),
      says: [book('The plates overlap, lacquered in bright stripes, and the helmet is shaped like a huge insect\'s head, jaws and all. Thin plumes would mark an officer, and he has none.', 'TGH 29', 'ACoS 26', 'CoT 1'), guess('Which colors go together.', 'The books tell several regiments apart by them.')],
    },
    {
      id: 'suldam', name: 'A sul\'dam', build: { frame: 'woman' }, tall: [5.1, 5.7], weight: 0.6, where: 'town', moves: ['stand', 'walk'],
      dyes: {},
      wear: (t) => t.flesh().boots('darkleather').dress({ hem: 0.095, ink: 'blue', panels: 'red', flare: 0.22 }).hair('back').bun(),
      says: [book('Her blue dress ends above the ankles of her boots. Forked lightning in silver crosses its red panels, which are on the breast and at the sides of the skirt.', 'TGH 29'), guess('Her hair.', 'The books leave it open.')],
    },
    {
      id: 'blood', name: 'A lady of the High Blood', build: { frame: 'woman' }, tall: [5, 5.6], weight: 0.2, where: 'city', moves: ['stand'],
      dyes: { a: ['crimson', 'gold', 'plum', 'teal'], b: ['rose', 'sky', 'yellow'], d: ['gold', 'silver'], hair: ['hairlight', 'hairgold', 'hairbrown', 'hairred'] },
      wear: (t) => t.flesh().nails('a').shoes('white').dress({ hem: 0.035, ink: 'b', pleats: true, flare: 0.5 }).robe('a', 'd').hair('crest').long(0.72, { wide: 34 }),
      says: [book('A long embroidered robe, open over pleated skirts. The sides of the head are shaved and leave a crest, and the nails are an inch long. On either hand the first two are lacquered.', 'TGH 40', 'TSR 1', 'WH 17')],
    },
    {
      id: 'sojhin', name: 'A so\'jhin, a high servant of the Blood', build: { frame: 'man' }, tall: [5.4, 6], weight: 0.4, where: 'city', moves: ['stand', 'listen'],
      dyes: { a: ['green', 'navy', 'plum'], d: ['gold', 'sky', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.045, trim: 'd', belt: 'd', flare: 0.16, sleeves: { wide: 0.12 } }).hair('halfshaved').braid({ right: true, to: 0.74, tie: 'd' }),
      says: [book('The head is shaved on the left, and the rest of the hair hangs in a braid to the shoulder. They are property of the Blood, yet stand far above free commoners.', 'TGH 29', 'TSR 1', 'CoT 1'), book('They wear robes.', 'TGH 29', 'TPoD 24')],
    },
    {
      id: 'noble', name: 'A lesser noble', build: { frame: 'man' }, tall: [5.5, 6], weight: 0.4, where: 'city', moves: ['walk', 'stand'],
      dyes: { a: ['crimson', 'blue', 'green'], c: ['cream', 'gold', 'white'], d: ['gold', 'silver'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.19, to: 0.94 }).shoes('black').coat({ hem: 0.2, trim: 'd', edge: 'd', open: 6, split: 20 }).sash('d').hair('shavedbowl').tail(0.77, 0.07),
      says: [book('Very full trousers and a long coat.', 'WH 16', 'CoT 1'), book('They shave their heads at the back and sides, and keep a bowl of hair and a wide tail.', 'WH 18', 'CoT 1')],
    },
    {
      id: 'settler', name: 'A settler', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 6], weight: 3, moves: ['shoulder', 'hoe', 'walk'],
      dyes: { a: ['graybrown', 'tan', 'mustard', 'green'], b: ['undyed', 'tan'], c: ['blue', 'blue', 'brown', 'gray'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.13, to: 0.75 }).boots('leather', { to: 0.18 }).shirt('a', { hem: 0.36, loose: 0.05 }).sash('b').hair('cropped').hat('cap', 'red').sack('tan'),
      says: [book('Farmers and craftsfolk came across the ocean by the thousand, to stay.', 'WH 14', 'CoT 1'), book('One is seen in blue breeches, cut baggy, and a round red cap.', 'CoT 1'), guess('The long shirt, the sash and the boots.', 'The books say only that settlers dress plainly, and not very strangely.')],
    },
    {
      id: 'settlerwoman', name: 'A woman of the settlers', build: { frame: 'woman', girth: 1.06 }, tall: [5, 5.6], weight: 3, moves: ['carry', 'stand', 'walk'],
      dyes: { a: ['teal', 'rust', 'mustard', 'blue'], b: ['undyed', 'cream'], d: ['red', 'green', 'plum'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.08, ink: 'b', flare: 0.26 }).coat({ hem: 0.3, collar: 'none', belt: 'd', split: 16, sleeves: { to: 0.66, wide: 0.1 } }).hair('back').bun('top').basket('straw', 'green'),
      says: [guess('Everything she wears.', 'The books say only that settlers dress plainly, and not very strangely. This is a farm version of the robes above.')],
    },
    {
      id: 'elder', name: 'An old settler', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0.5, moves: ['staff', 'squat', 'sit'],
      dyes: { a: ['graybrown', 'blue', 'gray'], c: ['blue', 'blue', 'brown'], b: ['undyed'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.12, to: 0.75 }).boots('leather', { to: 0.18 }).shirt('a', { hem: 0.34, loose: 0.05 }).sash('b').hair('thin').beard('shaven-lip').shaft(5),
      says: [book('One settler on the road wears baggy blue breeches.', 'CoT 1'), guess('The shirt, the sash and the stick.', 'Of other settlers we hear that they dress plainly.')],
    },
    {
      id: 'old-woman', name: 'An old settler woman', build: { frame: 'elder', woman: true }, tall: [4.8, 5.4], weight: 0.5, moves: ['stand', 'sit', 'talk'],
      dyes: { a: ['gray', 'blue', 'russet'], b: ['undyed', 'cream'], d: ['brown', 'plum', 'green'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.06, ink: 'b', flare: 0.24 }).coat({ hem: 0.26, collar: 'none', belt: 'd', split: 16, sleeves: { to: 0.8, wide: 0.08 } }).hair('back').bun('top'),
      says: [guess('The robe, and the dress under it.', 'The books call settlers plain in one place and odd in another, and describe no old woman.')],
    },
    {
      id: 'boy', name: 'A settlers\' boy', build: { frame: 'child' }, tall: [3.2, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['teal', 'rust', 'mustard', 'red'], c: ['brown', 'gray'], b: ['undyed', 'cream'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.07, to: 0.7 }).bareLegs(0.65).barefoot().shirt('a', { hem: 0.38, loose: 0.06 }).sash('b', { tail: false }).hair('short'),
      says: [book('Boys go barefoot with the herds.', 'CoT 1'), guess('The long shirt and the breeches.', 'The books describe one grown settler, and nothing of the boys but their bare feet.')],
    },
    {
      id: 'girl', name: 'A settlers\' girl', build: { frame: 'child', woman: true }, tall: [3.2, 4.5], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['rust', 'teal', 'mustard', 'blue'], b: ['undyed', 'cream'], d: ['red', 'green', 'plum'] },
      wear: (t) => t.flesh().bareLegs().barefoot().dress({ hem: 0.2, ink: 'b', flare: 0.24 }).coat({ hem: 0.38, collar: 'none', belt: 'd', split: 16, sleeves: { to: 0.66, wide: 0.07 } }).hair('back').bun('top'),
      says: [guess('Everything she wears.', 'One book finds the settlers plainly dressed and another finds their clothes odd. Neither describes a girl. This map gives her mother the same open robe.')],
    },
  ],
};
export default folk;
