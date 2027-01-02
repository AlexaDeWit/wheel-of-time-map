// Bel Tine in Emond's Field, on the day before it. The village never gets any farther: fire comes in the night.
import { EARTH } from '../../layers/settlements/kits';
import { SOOT } from '../burnt';
import type { Building } from '../format';
import { BLUE, CANVAS, IRON, RED, TAN } from '../travelers/stuffs';
import { lay } from '../travelers/build';
import { book } from './build';

export const springPole: Building = {
  id: 'emonds-field-spring-pole', name: 'The Spring Pole', place: 'emonds-field', ground: [14, 14], sign: null,
  says: [
    { what: 'Older women of the village set up the Spring Pole near the Winespring, and they sing under their breath as they do it. It is the bare trunk of a fir, straight and thin, and ten feet of it are out of the ground.', basis: 'book', src: book('EotW', 1) },
    { what: 'It has no ribbons yet. Those are for the dance at noon on Bel Tine, and the men will act as if the pole had come overnight.', basis: 'book', src: book('EotW', 1) },
    { what: 'Two spades are still in the heap of fresh earth.', basis: 'guess', why: 'The women have only just filled the hole.' },
  ],
  build(b) {
    b.put('mound', EARTH, 0, -0.3, 0, { size: [5.4, 1.2, 5] }).put('spring-pole', 'wood', 0, 0, 0, { seen: 0, shade: 1.45 });
    b.put('spade', 'wood', 3.1, 0, 1.4, { turn: 0.6, seen: 1 }).put('spade', 'wood', 2.5, 0, 2.6, { turn: -0.9, seen: 1 });
  },
};
export const peddlersWagon: Building = {
  id: 'peddlers-wagon', name: 'The peddler’s wagon', place: 'emonds-field', ground: [46, 16], sign: null,
  says: [
    { what: 'The first peddler of the year stops before the Winespring Inn in a huge wagon that takes eight horses. Its wheels are taller than anybody there.', basis: 'book', src: book('EotW', 2, ['EotW', 3]) },
    { what: 'Bundles and clusters of pots hang all over the rounded canvas, and clatter when it moves.', basis: 'book', src: book('EotW', 2, ['EotW', 3]) },
    { what: 'The horses are in the stable, and the pole lies on the ground.', basis: 'book', src: book('EotW', 3, ['EotW', 4]) },
    { what: 'How long it is, and the seat and the sides of the bed.', basis: 'guess', why: 'The book gives the horses, the wheels and the canvas, and we built the rest to go with them.' },
  ],
  build(b) {
    lay(b, 'peddler-bed', ['wood', 1.25], 0, 0, 0, { seen: 0 }); lay(b, 'peddler-wheels', ['wood', 0.8], 0, 0, 0, { seen: 0 }); lay(b, 'peddler-tilt', CANVAS, 0, 0, 0, { seen: 0 });
    lay(b, 'peddler-pots', IRON, 0, 0, 0, { seen: 0 }); lay(b, 'peddler-sacks', TAN, 0, 0, 0, { seen: 0, shade: 0.8 });
  },
};
export const burntWagon: Building = {
  id: 'peddlers-wagon-burnt', name: 'What is left of the peddler’s wagon', place: 'emonds-field', ground: [24, 20], sign: null,
  says: [
    { what: 'After Winternight the charred box lies on the ground, with black iron rims leaning on it.', basis: 'book', src: book('EotW', 8) },
    { what: 'How much of the box is left.', basis: 'guess', why: 'The book says it is charred, and no more.' },
  ],
  build(b) { b.put('peddler-wreck', SOOT, 0, 0, 0, { seen: 0, shade: 0.16 }); },
};
export const rugLine: Building = {
  id: 'bel-tine-rugs', name: 'Rugs out for Bel Tine', place: 'emonds-field', ground: [18, 4], sign: null,
  says: [
    { what: 'No house here goes into Bel Tine before its spring cleaning is done. Every yard has its rugs out on a line, and children who didn’t get away in time have to beat them.', basis: 'book', src: book('EotW', 1) },
    { what: 'What the rugs look like.', basis: 'guess', why: 'The book names no color and no pattern.' },
  ],
  build(b) { b.put('rug-line', 'wood', 0, 0, 0, { seen: 0 }); lay(b, 'rug', RED, 0, 0, 0, { seen: 0 }); lay(b, 'rug-b', BLUE, 0, 0, 0, { seen: 0 }); },
};
