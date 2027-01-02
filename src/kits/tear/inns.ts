// The inns of Tear that the books name.
import { DARK, SLATE, TILE } from '../../layers/settlements/kits';
import type { Building, Say } from '../format';
import { BOOK, GOLD, GUESS, inn, innGround, type Inn } from './build';

const YARD: Say = { what: 'Horses are led round to the back, where a slate-roofed stable waits across a yard.', basis: 'inferred', src: [{ book: 'TDR', ch: 50 }, { book: 'KoD', ch: 21 }], why: 'Told of the Star, and of stables in the city. That every inn is laid out so is our reading.' };
const LIT: Say = { what: 'Lamps burn by the door, and a shelf of roof keeps rain off it.', basis: 'guess', why: 'The books tell neither. It rains for days on end in Tear.' };
const make = (id: string, name: string, sign: Say, o: Inn, says: Say[]): Building => ({ id, name, place: 'tear-city', ground: innGround(o.w, o.deep), sign, says: [...says, BOOK.roofs, YARD, LIT, GUESS.curve, GUESS.openings], build(b) { inn(b, o); } });
const FROM_NAME = 'The books never describe this sign. The picture comes from the name.';

export const inns: Building[] = [
  make('star-inn', 'The Star', { what: 'The sign is a single star.', basis: 'guess', why: FROM_NAME },
    { w: 62, deep: 40, storeys: 4, floor: 10, rise: 21, walls: 'wood', roof: TILE, dormers: 3, paved: true, shows: [['emblem-star', GOLD, 1.3]], board: DARK }, [
      { what: 'The inn has four storeys of wood, and small windows in the roof.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
      { what: 'It is between a weaver’s shop and a smithy, with a narrow alley on either side.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
      { what: 'Its roof is tile.', basis: 'inferred', src: [{ book: 'KoD', ch: 21 }], why: 'The city’s inns are called tile-roofed, and this one is not told apart.' },
    ]),
  make('the-dragon-tear', 'The Dragon', { what: 'A dragon, newly painted, to which the painter has added long teeth and ribbed wings.', basis: 'book', src: [{ book: 'KoD', ch: 21 }] },
    { w: 66, deep: 40, storeys: 3, floor: 10.6, rise: 21, walls: DARK, roof: TILE, paved: true, shade: 1.5, shows: [['emblem-dragon', GOLD, 1.15]] }, [
      { what: 'Three storeys of dark gray stone under tile give it a prosperous look.', basis: 'book', src: [{ book: 'KoD', ch: 21 }] },
      { what: 'It has a stableyard.', basis: 'book', src: [{ book: 'KoD', ch: 21 }] },
    ]),
  make('white-crescent', 'The White Crescent', { what: 'The sign is a white crescent moon.', basis: 'guess', why: FROM_NAME },
    { w: 64, deep: 38, storeys: 3, floor: 10, rise: 20, walls: 'stone', roof: TILE, paved: true, shows: [['emblem-crescent', 'whitestone', 1.1]], board: DARK }, [
      { what: 'It is fifty paces inside the city gate on a paved street, and its common-room windows light the street.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
      { what: 'The common room has two stone fireplaces.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
      { what: 'It has three storeys of stone.', basis: 'guess', why: 'The books say neither.' },
    ]),
  make('golden-cup', 'The Golden Cup', { what: 'The golden cup on the sign looks nothing like a dice cup, and the board creaks in the wind.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
    { w: 50, deep: 34, storeys: 2, floor: 10, rise: 18, walls: 'wood', roof: TILE, paved: true, shows: [['emblem-cup', GOLD, 1.2]] }, [
      { what: 'People dice here, in a common room.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
      { what: 'It has two storeys of wood.', basis: 'guess', why: 'The books say neither.' },
    ]),
  make('three-moons', 'The Three Moons', { what: 'There are three moons, one thin, one half and one full.', basis: 'guess', why: FROM_NAME },
    { w: 46, deep: 32, storeys: 2, floor: 10, rise: 17, walls: 'stone', roof: SLATE, paved: true, shows: [['emblem-moons', 'whitestone', 1.1]], board: DARK }, [
      { what: 'It is up the street from the Dragon.', basis: 'book', src: [{ book: 'KoD', ch: 21 }] },
      { what: 'It has two storeys of stone under slate.', basis: 'guess', why: 'The book only names it.' },
    ]),
];
