import { book, guess, inferred, type Folk } from '../format';
import { CLOGS } from '../tailor';

const folk: Folk = {
  id: 'tear', name: 'Tear', people: 'tairen',
  skin: ['skin4', 'skin5', 'skin5', 'skin6', 'skin3'], hair: ['hairblack', 'hairblack', 'hairdark', 'hairbrown'],
  says: [
    book('Mostly darker than people from farther north.', 'NS 17', 'LoC 10'),
    book('Commoners go barefoot or in low shoes, with tall wooden platforms tied on where the streets are mud.', 'TDR 48', 'TDR 50', 'TDR 51'),
    guess('Mostly black hair.', 'Those whom the books describe mostly have dark hair.'),
  ],
  looks: [
    {
      id: 'porter', name: 'A man of the poor quarter', build: { frame: 'man', girth: 1.06 }, tall: [5.4, 5.95], weight: 3, where: 'city', moves: ['shoulder', 'walk'],
      dyes: { c: ['undyed', 'graybrown', 'brown', 'gray'], d: ['red', 'teal', 'mustard', 'blue', 'green'] },
      wear: (t) => t.flesh({ trunk: true, arms: true }).breeches('c', { baggy: 0.17, to: 0.93, tied: true }).barefoot().sash('d').hair('short').hat('cone', 'straw').sack('tan'),
      says: [book('Their breeches are baggy, and most tie them at the ankle. Many go barefoot, with no shirt and a broad sash, and some wear a wide, pointed straw hat.', 'TDR 48'), guess('The sack.', 'Porters are needed near any harbor.')],
    },
    {
      id: 'townsman', name: 'A townsman', build: { frame: 'man' }, tall: [5.4, 5.95], lift: CLOGS, weight: 3, moves: ['talk', 'walk', 'stand'],
      dyes: { a: ['charcoal', 'darkbrown', 'navy'], c: ['graybrown', 'undyed', 'gray'], b: ['cream'], e: ['russet', 'darkgreen', 'blue', 'charcoal'] },
      wear: (t) => t.flesh().shirt('b').breeches('c', { baggy: 0.15, to: 0.93, tied: true }).shoes('leather').clogs().coat({ hem: 0.27, flare: 0.42, loose: 0.01, split: 12 }).hair('short').hat('slouch', 'e'),
      says: [book('The few who wear coats have them long and dark, tight to the waist and flaring below. A cloth cap sags to one side.', 'TDR 48'), book('Wooden platforms under the shoes lift him two hands above the mud.', 'TDR 48')],
    },
    {
      id: 'townswoman', name: 'A townswoman', build: { frame: 'woman' }, tall: [5, 5.5], lift: CLOGS, weight: 3, moves: ['stand', 'walk', 'talk'],
      dyes: { a: ['green', 'blue', 'rust', 'mustard', 'plum', 'teal'], b: ['cream', 'undyed', 'sky', 'yellow'] },
      wear: (t) => t.flesh().shoes('leather').clogs().dress({ hem: 0.05, flare: 0.28 }).apron('b', { hem: 0.3, flare: 0.28, long: 0.05 }).apron('b', { hem: 0.4, flare: 0.28, over: 0.035, long: 0.05 }).apron('b', { hem: 0.5, flare: 0.28, over: 0.07, long: 0.05 }).hair('back').bun().hat('flatstraw', 'b'),
      says: [book('A dress with a high neck and a hem at the ankle, often with short pale aprons worn two or three deep, each smaller than the last, and a straw hat dyed to go with the aprons.', 'TDR 48'), book('The hat has a flat top.', 'ToM 15')],
    },
    {
      id: 'fisherwoman', name: 'A woman of the fishing boats', build: { frame: 'woman', girth: 1.1 }, tall: [5, 5.5], weight: 1.5, where: 'town', moves: ['carry'],
      dyes: { a: ['graybrown', 'blue', 'rust'], b: ['undyed', 'cream'] },
      wear: (t) => t.flesh().barefoot().dress({ hem: 0.07, flare: 0.26 }).apron('b', { hem: 0.32, flare: 0.26, long: 0.07 }).apron('b', { hem: 0.44, flare: 0.26, over: 0.035, long: 0.07 }).hair('back').bun().hat('cone', 'straw').basket('straw', 'silver'),
      says: [book('Barefoot women help to unload the fishing boats.', 'TDR 48'), book('Most women wear the same wide, pointed hats as the men.', 'TDR 48')],
    },
    {
      id: 'lord', name: 'A lord', build: { frame: 'man' }, tall: [5.5, 6], weight: 0.4, where: 'city', moves: ['stand', 'listen', 'walk'],
      dyes: { a: ['crimson', 'teal', 'purple', 'green'], d: ['gold', 'yellow', 'silver'], e: ['black', 'crimson', 'navy'] },
      wear: (t) => t.flesh().shirt('white').breeches('charcoal', { to: 0.62 }).boots('black').coat({ hem: 0.34, trim: 'd', flare: 0.3, sleeves: { puff: 'd', cuff: 'd' }, buttons: 'd' }).sword().hair('back').beard('pointed').hat('velvet', 'e', 'd'),
      says: [book('A coat with full sleeves striped in satin, a peaked velvet hat, and a beard oiled to a point.', 'TFoH 46', 'ACoS 5')],
    },
    {
      id: 'lady', name: 'A lady', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0.4, where: 'city', moves: ['stand', 'walk'],
      dyes: { a: ['crimson', 'teal', 'gold', 'plum', 'green'], d: ['gold', 'silver'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.04, flare: 0.6, trim: 'd', belt: 'd' }).hair('back').long(0.74).ruff('white').hat('close', 'silver', 'ivory'),
      says: [book('A stiff ruff of lace round the neck and a close cap of pearls.', 'TFoH 46', 'LoC 19', 'ACoS 5')],
    },
    {
      id: 'defender', name: 'A Defender of the Stone', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.1], weight: 0.5, where: 'city', moves: ['guard'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('black', { to: 0.62 }).boots('black').coat({ hem: 0.42, ink: 'black', split: 4, sleeves: { puff: 'gold', cuff: 'black' } }).plate('steel').sword().hair('short').helmet('ridged').spear(8.5),
      says: [book('He wears a breastplate over a coat with full sleeves, striped in gold and black. The helmet has a rim and a ridge.', 'TFoH 41', 'TPoD 14', 'KoD 21')],
    },
    {
      id: 'widow', name: 'An old widow', build: { frame: 'elder', woman: true }, tall: [4.8, 5.3], weight: 0.5, moves: ['stand', 'sit'],
      dyes: {},
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.05, ink: 'white', flare: 0.26 }).hair('back').bun().shawl('palegray'),
      says: [book('White is the color of a widow here.', 'TSR 21'), guess('The shawl.', 'For her age.')],
    },
    {
      id: 'old-man', name: 'An old man', build: { frame: 'elder' }, tall: [5.1, 5.6], weight: 0.5, moves: ['staff', 'sit'],
      dyes: { b: ['undyed', 'gray'], c: ['graybrown', 'brown', 'undyed'], d: ['red', 'blue', 'mustard'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.54 }).breeches('c', { baggy: 0.15, to: 0.93, tied: true }).shoes('leather').sash('d').hair('thin').hat('cone', 'straw').shaft(4.7),
      says: [book('Baggy breeches, usually tied below. Some men wear a broad sash, and some a wide straw hat that rises to a point.', 'TDR 48'), guess('The shirt and the stick.', 'For his age.')],
    },
    {
      id: 'boy', name: 'A boy', build: { frame: 'child' }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { b: ['undyed', 'rust', 'blue', 'mustard'], c: ['graybrown', 'undyed', 'gray'], d: ['red', 'teal', 'brown'] },
      wear: (t) => t.flesh().shirt('b', { hem: 0.55, open: 14, sleeves: { to: 0.5, loose: 0.05 } }).breeches('c', { baggy: 0.1, to: 0.86, tied: true }).barefoot().sash('d', { tail: false }).hair('short'),
      says: [book('One boy of the city goes barefoot, in a ragged shirt and baggy breeches, with a sash to hold them up. Those who mind the horses outside the walls have no shoes either.', 'KoD 21', 'TSR 18'), guess('The holes are left out.', 'They are too fine for these figures.')],
    },
    {
      id: 'girl', name: 'A girl', build: { frame: 'child', woman: true }, tall: [3.1, 4.4], weight: 0.9, moves: ['walk', 'stand', 'talk', 'listen'],
      dyes: { a: ['blue', 'rust', 'green', 'mustard'], b: ['cream', 'undyed', 'sky'] },
      wear: (t) => t.flesh().bareLegs().barefoot().dress({ hem: 0.17, flare: 0.26 }).apron('b', { hem: 0.33, flare: 0.26, long: 0.17 }).hair('back').braid({ over: false, tie: 'b' }),
      says: [inferred('Bare feet, and one short apron.', 'Many women wear such aprons, sometimes several at once, and some go barefoot.', 'TDR 48'), guess('The braid and the short hem.', 'The books don\'t say.')],
    },
    // ---------- In the Stone ----------
    {
      id: 'captain', name: 'An officer of the Defenders', build: { frame: 'man', girth: 1.08 }, tall: [5.7, 6.1], weight: 0, moves: ['proud'],
      dyes: {},
      wear: (t) => t.flesh({ fists: true }).breeches('black', { to: 0.62 }).boots('black').coat({ hem: 0.42, ink: 'black', split: 4, sleeves: { puff: 'gold', cuff: 'black' } }).plate('steel', { trim: 'gold' }).sword().hair('short').helmet('ridged', 'steel', { plume: 'white' }),
      says: [book('Short white plumes on the helmet show an officer. He carries no spear.', 'TSR 3'), guess('Gold on the breastplate.', 'To tell him from his men.')],
    },
    {
      id: 'off-duty', name: 'A Defender off duty', build: { frame: 'man', girth: 1.06 }, tall: [5.6, 6.1], weight: 0, moves: ['walk', 'sit', 'lean', 'talk', 'listen'],
      dyes: { b: ['cream', 'white'] },
      wear: (t) => t.flesh().shirt('b').breeches('black', { to: 0.62 }).boots('black').coat({ hem: 0.42, ink: 'black', split: 10, open: 20, sleeves: { puff: 'gold', cuff: 'black' } }).hair('short'),
      says: [book('Off duty they go bareheaded, without arms, and with their coats undone.', 'TSR 3')],
    },
    {
      id: 'servant', name: 'A servant of the Stone', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['stand', 'walk', 'listen'],
      dyes: { b: ['white', 'cream'] },
      wear: (t) => t.flesh().shirt('b').breeches('white', { to: 0.94 }).breeches('black', { to: 0.72, baggy: 0.05 }).shoes('black').coat({ hem: 0.45, ink: 'black', trim: 'gold', collar: 'high', sleeves: { cuff: 'gold' }, buttons: 'gold' }).hair('back'),
      says: [book('The servants of the Stone wear black and gold.', 'TSR 3', 'KoD 21'), guess('The cut of the coat.', 'The books only give the colors.')],
    },
    {
      id: 'waiter', name: 'A servant with a tray', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['hold', 'carry'],
      dyes: { b: ['white', 'cream'] },
      wear: (t) => t.flesh().shirt('b').breeches('white', { to: 0.94 }).breeches('black', { to: 0.72, baggy: 0.05 }).shoes('black').coat({ hem: 0.45, ink: 'black', trim: 'gold', collar: 'high', sleeves: { cuff: 'gold' }, buttons: 'gold' }).hair('back').tray('silver', ['olive', 'cream', 'rust']),
      says: [book('The servants of the Stone wear black and gold.', 'TSR 3', 'KoD 21'), book('They carry olives, cheese and nuts about on silver trays.', 'TSR 2')],
    },
    {
      id: 'lords-man', name: 'A servant of a High Lord', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['hold', 'carry', 'stand'],
      dyes: { b: ['white', 'cream'] },
      wear: (t) => t.flesh().shirt('b').breeches('white', { to: 0.94 }).breeches('red', { to: 0.72, baggy: 0.05 }).shoes('black').coat({ hem: 0.45, ink: 'red', trim: 'gold', collar: 'high', sleeves: { cuff: 'gold' }, buttons: 'gold' }).hair('back').tray('silver', ['olive', 'cream', 'rust']),
      says: [book('Each High Lord dresses his servants in colors of his own. Those who wait on the card players wear red and gold.', 'TSR 2', 'TSR 3')],
    },
    {
      id: 'maid', name: 'A maid of the Stone', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['walk', 'stand', 'talk'],
      dyes: { b: ['white', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.05, ink: 'black', flare: 0.3, trim: 'gold', sleeves: { cuff: 'gold' } }).apron('b', { hem: 0.3, flare: 0.3 }).hair('back').bun(),
      says: [book('The women wear the black and gold as well.', 'TSR 3', 'KoD 21'), guess('The apron.', 'For the work they do.')],
    },
    {
      id: 'linen-maid', name: 'A maid with the washing', build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves: ['carry', 'hold'],
      dyes: { b: ['white', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.05, ink: 'black', flare: 0.3, trim: 'gold', sleeves: { cuff: 'gold' } }).apron('b', { hem: 0.3, flare: 0.3 }).hair('back').bun().basket('straw', 'white'),
      says: [book('The women wear the black and gold as well.', 'TSR 3', 'KoD 21'), guess('The basket of linen.', 'So large a house has washing every day.')],
    },
    {
      id: 'cook', name: 'A cook', build: { frame: 'woman', girth: 1.22 }, tall: [5, 5.5], weight: 0, moves: ['knead', 'stand', 'talk'],
      dyes: { a: ['graybrown', 'russet', 'gray'], b: ['white', 'cream', 'undyed'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.08, flare: 0.28, sleeves: { to: 0.5 } }).apron('b', { hem: 0.18, flare: 0.28, bib: true }).hair('back').bun().kerchief('b', { cover: true }),
      says: [book('The Stone has a kitchen with several cooks.', 'TSR 9'), guess('Her clothes.', 'The books don’t describe them.')],
    },
    {
      id: 'scullion', name: 'A kitchen boy', build: { frame: 'child' }, tall: [4.1, 4.9], weight: 0, moves: ['carry', 'knead', 'squat', 'stand'],
      dyes: { a: ['undyed', 'gray', 'graybrown'], b: ['cream', 'undyed'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('a').breeches('c', { baggy: 0.05, to: 0.9 }).barefoot().apron('b', { hem: 0.3, flare: 0.12 }).hair('short').basket('straw', 'rust'),
      says: [guess('Children who fetch and carry.', 'Every great kitchen had them.')],
    },
  ],
};
export default folk;
