import { book, guess, inferred, type Folk, type Look } from '../format';

/** What its servants wear. */
const livery = book('The servants wear the white Flame of Tar Valon on the breast.', 'TSR 1', 'CoT 21'), cut = guess('The gray cloth and its cut.', 'The books only tell of the Flame.');
const maid = (id: string, name: string, moves: Look['moves'], says: Look['says'], more: (t: Parameters<Look['wear']>[0]) => unknown): Look => ({
  id, name, build: { frame: 'woman' }, tall: [5, 5.5], weight: 0, moves, dyes: {},
  wear: (t) => { t.flesh().shoes('black').dress({ hem: 0.05, ink: 'gray', flare: 0.3 }).badge('white', 'flame', 0.06).hair('back').bun(); more(t); }, says: [livery, cut, ...says],
});
const folk: Folk = {
  id: 'white-tower', name: 'The White Tower', people: 'tar-valon',
  skin: ['skin2', 'skin3', 'skin1', 'skin4', 'skin5', 'skin2', 'skin6'], hair: ['hairdark', 'hairbrown', 'hairblack', 'hairlight', 'hairred', 'hairgold'],
  says: [
    book('Sisters, Accepted and novices come from every land.', 'NS 2', 'NS 3'),
    inferred('They are only seen inside. The shawls, and the white dresses of the younger women, are with the people of Tar Valon.', 'Most of them seldom leave the Tower’s grounds.', 'NS 4'),
  ],
  looks: [
    {
      id: 'aes-sedai', name: 'A sister without her shawl', build: { frame: 'woman' }, tall: [5, 5.8], weight: 0, moves: ['walk', 'talk', 'stand', 'listen'],
      dyes: { a: ['plum', 'navy', 'teal', 'crimson', 'gray', 'cream', 'darkgreen', 'russet', 'purple'], d: ['silver', 'gold', 'cream'] },
      wear: (t) => t.flesh().shoes('black').dress({ hem: 0.03, flare: 0.44, trim: 'd' }).hair('back').long(0.74),
      says: [book('In quiet times most sisters leave the shawl off but for ceremonies.', 'TSR 1', 'NS 6'), inferred('Silks and fine wools in any color.', 'Each dresses as she likes.', 'TFoH pro')],
    },
    {
      id: 'gaidin', name: 'A Warder with his sword', build: { frame: 'man', girth: 1.05 }, tall: [5.6, 6.3], weight: 0, moves: ['walk', 'stand', 'guard', 'talk'],
      dyes: { a: ['darkgreen', 'graybrown', 'charcoal', 'brown', 'gray'], c: ['charcoal', 'darkbrown'] },
      wear: (t) => t.flesh().breeches('c', { to: 0.62 }).boots('black').coat({ hem: 0.42 }).belt('darkleather').sword().hair('short'),
      says: [book('They go about the Tower with their swords on, and move like wolves on the hunt.', 'TDR 13', 'TSR 1'), guess('His coat, and that he leaves the cloak off indoors.', 'The books seldom say.')],
    },
    maid('maid', 'A serving woman', ['walk', 'stand', 'listen'], [], () => {}),
    maid('tray-maid', 'A serving woman with a tray', ['carry', 'hold'], [book('Some go by with trays.', 'TDR 13')], (t) => t.tray('silver', ['cream', 'rust', 'gold'])),
    maid('linen-maid', 'A serving woman with the linen', ['carry', 'hold'], [book('Others carry sheets and towels by the armful.', 'TDR 13'), guess('The basket.', 'It is easier to draw.')], (t) => t.basket('straw', 'white')),
    maid('sweeper', 'A serving woman who sweeps', ['hoe'], [inferred('The broom.', 'The books speak of mops.', 'TDR 13')], (t) => t.broom()),
    {
      id: 'serving-man', name: 'A serving man', build: { frame: 'man' }, tall: [5.4, 5.9], weight: 0, moves: ['walk', 'stand'], dyes: {},
      wear: (t) => t.flesh().shirt('white').breeches('white', { to: 0.94 }).breeches('charcoal', { to: 0.72, baggy: 0.05 }).shoes('black').coat({ hem: 0.45, ink: 'gray', collar: 'high' }).badge('white', 'flame', 0.08).hair('short'),
      says: [livery, cut],
    },
    {
      id: 'old-servant', name: 'An old serving man', build: { frame: 'elder' }, tall: [5.2, 5.7], weight: 0, moves: ['walk', 'stand'], dyes: {},
      wear: (t) => t.flesh().shirt('white').breeches('white', { to: 0.94 }).breeches('charcoal', { to: 0.72, baggy: 0.05 }).shoes('black').coat({ hem: 0.45, ink: 'gray', collar: 'high' }).badge('white', 'flame', 0.08).hair('thin'),
      says: [livery, guess('His age.', 'In a house where nobody grows old in the face, somebody should.')],
    },
    {
      id: 'cook', name: 'A cook', build: { frame: 'woman', girth: 1.2 }, tall: [5, 5.5], weight: 0, moves: ['knead', 'stand', 'talk'],
      dyes: { a: ['graybrown', 'gray', 'russet'] },
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.08, flare: 0.28, sleeves: { to: 0.5 } }).apron('white', { hem: 0.16, flare: 0.28, bib: true }).hair('back').bun().kerchief('white', { cover: true }),
      says: [book('Cooks and under-cooks in numbers work in the main kitchen.', 'KoD 24'), inferred('A long white apron.', 'The Mistress of the Kitchens has one.', 'NS 6', 'KoD 24')],
    },
    {
      id: 'scullion', name: 'A potboy', build: { frame: 'child' }, tall: [4.1, 4.9], weight: 0, moves: ['carry', 'knead', 'squat', 'stand'],
      dyes: { a: ['undyed', 'gray', 'graybrown'], c: ['graybrown', 'gray'] },
      wear: (t) => t.flesh().shirt('a').breeches('c', { baggy: 0.05, to: 0.9 }).shoes('leather').apron('undyed', { hem: 0.3, flare: 0.12 }).hair('short').basket('straw', 'rust'),
      says: [book('There are scullions and potboys in the kitchens.', 'TSR 47'), guess('His clothes.', 'The books don’t describe them.')],
    },
    {
      id: 'novice-tray', name: 'A novice on an errand', build: { frame: 'woman', girth: 0.95 }, tall: [5, 5.5], weight: 0, moves: ['carry', 'hold'], dyes: {},
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, ink: 'white', flare: 0.34 }).hair('back').braid({ over: false, tie: 'white' }).tray('wood', ['cream', 'rust']),
      says: [book('Novices run errands, and serve at the sisters’ table.', 'TDR 13', 'NS 13')],
    },
    {
      id: 'old-novice', name: 'A novice with gray hair', build: { frame: 'elder', woman: true }, tall: [4.9, 5.4], weight: 0, moves: ['walk', 'stand', 'listen', 'talk'], dyes: {},
      wear: (t) => t.flesh().shoes('leather').dress({ hem: 0.04, ink: 'white', flare: 0.34 }).hair('back').bun(),
      says: [book('Egwene takes women of any age. One of her novices is close to seventy and wears her hair in a bun.', 'TGS 18')],
    },
  ],
};
export default folk;
