// The four kinds of ship that the Sea Folk sail, as far as the books tell them apart, and a great ship of the Seanchan.
import type { Building, Say } from '../format';
import { BROWN, FLAX, GRAY, OAK, PAINT, TARRED, afloat, water } from './afloat';

const ORDER: Say = { what: 'Ships of the Sea Folk come as rakers, skimmers, soarers and darters.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] };
const RIG: Say = { what: 'Her sails are all white, square ones on the masts and triangular ones at the bow, and her masts are tall. Ships of the shore carry their sails lower.', basis: 'inferred', src: [{ book: 'TSR', ch: 20 }, { book: 'ACoS', ch: 34 }, { book: 'KoD', ch: 22 }], why: 'The raker Wavedancer has such sails, and the two-masted White Spray has spars set square. The Sea Folk’s ships have a high rig in general.' };
const WHEEL: Say = { what: 'She steers by a wheel with spokes.', basis: 'inferred', src: [{ book: 'TSR', ch: 19 }, { book: 'TSR', ch: 20 }], why: 'A raker has one where other ships at Tear have a tiller. That her smaller sisters have it too is our guess.' };
const COLOUR: Say = { what: 'The wood, the painted strake, and everything on deck.', basis: 'guess', why: 'No book gives the colour of a hull.' };

export const sea: Building[] = [
  {
    id: 'sea-folk-raker', name: 'A raker of the Sea Folk', place: null, ground: [420, 230], sign: null,
    says: [
      { what: 'She is a hundred paces long and slender, with a sharp bow. Three great masts rise amidships, and a shorter one on the raised deck at the stern. Other books call rakers three-masted, and leave the short one out.', basis: 'book', src: [{ book: 'TSR', ch: 19 }, { book: 'ACoS', ch: 39 }, { book: 'KoD', ch: 22 }] },
      { what: 'Rakers are the largest and fastest of the Sea Folk’s ships.', basis: 'book', src: [{ book: 'TSR', ch: 12 }, { book: 'TGS', ch: 31 }] },
      { what: 'A wheel with spokes does the work of a tiller. A row of windows lights the cabin in the stern.', basis: 'book', src: [{ book: 'TSR', ch: 19 }] },
      { what: 'Her sails are white, square and triangular.', basis: 'book', src: [{ book: 'TSR', ch: 20 }] },
      { what: 'Twelve rowers and a steersman with a long tiller take a Wavemistress from ship to ship.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'Masts as high as half her length, four sails to each of the great ones, and a triangular sail on the short one.', basis: 'guess', why: 'The book tells of clouds of sail, and counts none of them.' },
      COLOUR,
    ],
    build(b) { water(b, 410, 220); afloat(b, 'raker', -8, -26, 0, { wood: TARRED, shade: 1.7, band: PAINT.white, sails: 'set' }); const t = afloat(b, 'twelve', 40, 62, 0.12, { wood: BROWN, oars: true }); t.put('boat-awning', PAINT.red, -7.5, 0.6, 0, { size: [6.6, undefined, 5.8], seen: 2 }); },
  },
  {
    id: 'sea-folk-skimmer', name: 'A skimmer of the Sea Folk', place: null, ground: [310, 200], sign: null,
    says: [
      { what: 'A skimmer is a large vessel, and has three masts like a raker.', basis: 'book', src: [{ book: 'CoT', ch: 12 }, { book: 'ACoS', ch: 39 }] },
      { what: 'She is broad in the beam.', basis: 'inferred', src: [{ book: 'TPoD', ch: 5 }], why: 'Weak ground: a Windfinder scoffs at work so clumsy that it might have been a skimmer of enormous beam.' },
      { what: 'She is two hundred and twenty feet long, and forty-two wide.', basis: 'guess', why: 'At Tear the raker is half again as long as the next largest ship in sight, but that one is not called a skimmer.' },
      ORDER, RIG, WHEEL, COLOUR,
    ],
    build(b) { water(b, 300, 190); afloat(b, 'skimmer', -6, 0, 0, { wood: BROWN, shade: 1, band: PAINT.teal, sails: 'set' }); },
  },
  {
    id: 'sea-folk-soarer', name: 'A soarer of the Sea Folk', place: null, ground: [220, 150], sign: null,
    says: [
      { what: 'She has two masts.', basis: 'book', src: [{ book: 'ACoS', ch: 39 }] },
      { what: 'The masts are raked sharply back. A small cabin lies at the raised stern, and its windows have red shutters. She is larger than most river craft, and sleeker. So the White Spray looks on the river at Cairhien.', basis: 'book', src: [{ book: 'ACoS', ch: 34 }] },
      { what: 'Soarers are among the smaller kinds.', basis: 'book', src: [{ book: 'WH', ch: 11 }] },
      { what: 'She is a hundred and forty feet long.', basis: 'guess', why: 'Somewhere between a skimmer and a darter.' },
      ORDER, RIG, WHEEL, COLOUR,
    ],
    build(b) { water(b, 210, 140); afloat(b, 'soarer', -6, 0, 0, { wood: OAK, shade: 0.9, band: PAINT.blue, sails: 'set' }).put('soarer-shutters', PAINT.red, 0, 0, 0, { seen: 1.5, shade: 1.2 }); },
  },
  {
    id: 'sea-folk-darter', name: 'A darter of the Sea Folk', place: null, ground: [150, 110], sign: null,
    says: [
      { what: 'The darter is the least of the Sea Folk’s vessels.', basis: 'book', src: [{ book: 'TPoD', ch: 2 }] },
      { what: 'She has one mast, and measures about ninety feet from end to end.', basis: 'guess', why: 'Her masts are never counted. The next larger kind has two.' },
      ORDER, RIG, WHEEL, COLOUR,
    ],
    build(b) { water(b, 140, 100); afloat(b, 'darter', -4, 0, 0, { wood: GRAY, shade: 1.1, band: PAINT.red, sails: 'set' }); },
  },
  {
    id: 'seanchan-greatship', name: 'A great ship of the Seanchan', place: null, ground: [310, 210], sign: null,
    says: [
      { what: 'She is tall and square to look at, with a bluff bow that breaks the swells into foam, and a tower of wood at each end. Her sails are ribbed.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
      { what: 'The sails are square, and she rises as tall as a raker. She has three tall masts, and steers with a long tiller.', basis: 'book', src: [{ book: 'ACoS', ch: 39 }, { book: 'WH', ch: 14 }] },
      { what: 'She is twice as wide as a raker, and more. In one of the largest the tower at the stern has three levels, with two balconies across the back and large windows.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'There are armoured men on the towers. They are not shown.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
      { what: 'She has two sails on each mast, and is two hundred and forty feet long.', basis: 'guess', why: 'The books count neither sails nor paces, and only say that few ships are as big.' }, COLOUR,
    ],
    build(b) { water(b, 300, 200); afloat(b, 'greatship', 0, 0, 0, { wood: TARRED, shade: 1.9, sails: 'set', cloth: FLAX }); },
  },
];
