import { book, guess, inferred, type Folk, type Look } from '../format';

/** What its servants wear. */
const livery = book('The servants of the keep wear black and gold.', 'EotW 46', 'TGH 2'), divided = guess('How the two colors are divided, and the hawk.', 'The books name the colors and no more.');
const maid = (id: string, name: string, moves: Look['moves'], says: Look['says'], more: (t: Parameters<Look['wear']>[0]) => unknown): Look => ({
  id, name, build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0, moves, dyes: {},
  wear: (t) => { t.flesh().shoes('black').dress({ hem: 0.05, ink: 'black', trim: 'gold' }).badge('gold', 'bird', 0.08).hair('back').bun(); more(t); }, says: [livery, divided, ...says],
});
const folk: Folk = {
  id: 'fal-dara-keep', name: 'The keep of Fal Dara', people: 'shienaran',
  skin: ['skin3', 'skin4', 'skin3', 'skin2'], hair: ['hairblack', 'hairdark', 'hairdark', 'hairbrown'],
  says: [inferred('They are only seen inside the keep. The soldiers on guard are with the people of Shienar.', 'It has scores of servants of its own.', 'TGH 2')],
  looks: [
    {
      id: 'warrior', name: 'A warrior off duty', build: { frame: 'man', girth: 1.1 }, tall: [5.6, 6.15], weight: 0, moves: ['walk', 'talk', 'lean', 'stand'],
      dyes: { a: ['russet', 'darkgreen', 'navy', 'charcoal', 'brown'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().shirt('undyed').breeches('c', { to: 0.62 }).boots('darkleather').coat({ hem: 0.36, belt: 'darkleather', collar: 'high' }).slung('sword').hair('topknot'),
      says: [book('Warriors with shaved heads and a topknot fill the halls of the keep.', 'TGH 2'), guess('The coat, and that he keeps the sword on his back indoors.', 'The book only tells of their heads.')],
    },
    {
      id: 'lady', name: 'A lady of the keep', build: { frame: 'woman' }, tall: [5.1, 5.6], weight: 0, moves: ['walk', 'talk', 'listen', 'lean', 'sit'],
      dyes: { a: ['plum', 'teal', 'crimson', 'darkgreen', 'cream', 'rose'], d: ['gold', 'silver', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.02, flare: 0.42, trim: 'd', neck: 'high' }).hair('back').long(0.72),
      says: [book('Ladies of the keep go in silks and laces.', 'TGH 6', 'TGH 8'), guess('The cut, and the long loose hair.', 'The books don’t tell.')],
    },
    maid('maid', 'A serving woman', ['walk', 'stand', 'listen', 'talk'], [], () => {}),
    maid('tray-maid', 'A serving woman with a tray', ['carry', 'hold'], [book('They bring hot cloths, wine and dried fruit on silver trays.', 'EotW 46')], (t) => t.tray('silver', ['plum', 'cream', 'rust'])),
    maid('linen-maid', 'A serving woman with the linen', ['carry', 'hold'], [guess('The basket.', 'Somebody has to make all those beds.')], (t) => t.basket('straw', 'white')),
    {
      id: 'serving-man', name: 'A serving man', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['walk', 'stand'], dyes: {},
      wear: (t) => t.flesh().shirt('undyed').breeches('black', { to: 0.94 }).shoes('black').coat({ hem: 0.45, ink: 'black', belt: 'gold', collar: 'high' }).badge('gold', 'bird', 0.08).hair('bowl'),
      says: [livery, divided, guess('His hair.', 'It is cut like that of the men in the yards.')],
    },
    {
      id: 'dicer', name: 'A menial with an hour to himself', build: { frame: 'man' }, tall: [5.5, 6], weight: 0, moves: ['squat', 'lean', 'stand'],
      dyes: { b: ['undyed', 'graybrown', 'gray'], c: ['darkbrown', 'graybrown'] },
      wear: (t) => t.flesh().breeches('c', { baggy: 0.04 }).shirt('b').boots('leather').vest('leather', { hem: 0.46, open: 3 }).belt('darkleather').hair('bowl'),
      says: [book('Menials in leather jerkins, their hair cut round, play at dice in the storerooms.', 'TGH 3')],
    },
    {
      id: 'cook', name: 'A cook', build: { frame: 'woman', girth: 1.2 }, tall: [5, 5.5], weight: 0, moves: ['knead', 'stand', 'talk'],
      dyes: { a: ['russet', 'graybrown', 'gray'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.08, flare: 0.28, sleeves: { to: 0.5 } }).apron('undyed', { hem: 0.16, flare: 0.28, bib: true }).hair('back').bun().kerchief('white', { cover: true }),
      says: [book('Cooks, scullions and potboys fill the kitchens.', 'TGH 3'), guess('Her clothes.', 'The books don’t describe them.')],
    },
    {
      id: 'scullion', name: 'A potboy', build: { frame: 'child' }, tall: [4.1, 4.9], weight: 0, moves: ['carry', 'squat', 'stand'],
      dyes: { a: ['undyed', 'gray', 'graybrown'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('a').breeches('c', { baggy: 0.05, to: 0.9 }).shoes('leather').apron('undyed', { hem: 0.3, flare: 0.12 }).hair('bowl').basket('straw', 'rust'),
      says: [book('There are potboys in the kitchens.', 'TGH 3'), guess('His clothes.', 'The books don’t describe them.')],
    },
    {
      id: 'old-servant', name: 'An old serving man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0, moves: ['walk', 'stand'], dyes: {},
      wear: (t) => t.flesh().shirt('undyed').breeches('black', { to: 0.94 }).shoes('black').coat({ hem: 0.45, ink: 'black', belt: 'gold', collar: 'high' }).badge('gold', 'bird', 0.08).hair('thin'),
      says: [livery, guess('His age.', 'A house this old has servants who grew up in it.')],
    },
  ],
};
export default folk;
