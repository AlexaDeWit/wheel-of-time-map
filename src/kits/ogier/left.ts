// Stedding that the Ogier left long ago: the one with Hawkwing's statue, and the humps that are left of houses elsewhere.
import { WATER } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { src } from './build';
import { BEECH, GRAY, STONE } from './stuffs';
import { Biome } from '../../contracts';

const E29 = src('EotW', 29), E30 = src('EotW', 30);
export const ROCK = GRAY * 1.12;
/** A lump of the statue, with brambles round its foot. `name` is the part. */
export function fragment(b: Raise, name: string, size: readonly [number, number, number] | undefined, brambles = 4) {
  const [w, , d] = size ?? b.sizeOf(name);
  b.put(name, STONE, 0, 0, 0, { size, seen: 0, shade: ROCK * b.between(0.92, 1.08) });
  for (let i = 0; i < brambles; i++) { const a = b.between(0.25, 0.75) * Math.PI * 2 + Math.PI / 2; bramble(b.from(Math.cos(a) * (w / 2 + 1), 0, Math.sin(a) * (d / 2 + 1), a + Math.PI / 2)); } // not in front of it
}
/** `tall` makes a thicket of it, by so many times. */
export const bramble = (b: Raise, tall = 1) => { b.put('wild-bramble', BEECH, 0, 0, 0, { size: [b.between(9, 20), b.between(3, 5.5) * tall, b.between(7, 13)], shade: b.between(0.72, 0.98), seen: 4 }); };
export function pool(b: Raise) { b.put('wild-pool-sand', `road|${Biome.Beach}`, 0, 0, 0, { seen: 0, shade: 1.06 }).put('wild-pool', WATER, 0, 0, 0, { seen: 0 }); }
/** One of the plain lumps, as big as a house or smaller. */
export function boulder(b: Raise) {
  const name = b.pick(['wild-giant-a', 'wild-giant-b', 'wild-giant-c']), k = b.between(0.6, 1.35), [w, h, d] = b.sizeOf(name);
  fragment(b, name, [w * k, h * k * b.between(0.8, 1.15), d * k], Math.round(b.between(2, 6)));
}
export const giantStatue: Building = {
  id: 'hawkwings-statue', name: 'Artur Hawkwing’s statue', place: 'artur-hawkwing-statue-ruin', ground: [260, 260], sign: null,
  says: [
    { what: 'Lumps of gray stone lie half buried in low hills, covered in lichen. Some are as big as a house, with brambles and brush all over them.', basis: 'book', src: E29 },
    { what: 'The pool is small, and clear down to its sandy bottom. Anyone could wade across it in two strides.', basis: 'book', src: E29 },
    { what: 'One lump is rounded and worn into grooves, broken off sharply at one side, and has an eye larger than a man’s head. Soot of many travellers’ fires lies on it.', basis: 'book', src: E29 },
    { what: 'From the side of another hill, out of sight of the pool, four joined fingers jut out like a shed, with room below for people and a horse.', basis: 'book', src: E30 },
    { what: 'It was carved in five years, when Hawkwing chose this stedding for his capital, and pulled down in the War of the Hundred Years.', basis: 'book', src: E29 },
    { what: 'The head is drawn from a statue about two hundred feet high, and the hand larger, as if from one of three hundred or more.', basis: 'guess', why: 'It is called a hundred times bigger than the man, which cannot be meant as a height if its eye is only larger than a head. Fingers that hide people and a horse ask for a bigger one than the eye does, and we give each piece the size that it is told to have.' },
    { what: 'How far the pieces lie from each other, and what the other lumps were.', basis: 'guess', why: 'Only the eye and the hand are told apart from the rest. Here they are drawn close together. On the map they lie further apart.' },
  ],
  build(b) {
    pool(b.from(0, 0, 40));
    fragment(b.from(-34, 0, -8, -0.35), 'wild-giant-eye', undefined, 5);
    fragment(b.from(46, 0, -30, 0.3), 'wild-giant-hand', undefined, 5);
    for (const [x, z, t] of [[-88, 30, 0.6], [88, 48, 2], [6, -92, 1.1], [-76, -74, 4], [-40, 92, 5.2]] as const) boulder(b.from(x, 0, z, t));
    for (let i = 0; i < 14; i++) { const a = b.rng() * 6.28, r = b.between(55, 112); bramble(b.from(r * Math.cos(a), 0, r * Math.sin(a), a)); }
  },
};
