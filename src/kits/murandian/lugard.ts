// The inns of Lugard. The books describe three from outside, and name the rest.
import type { Building, Say } from '../format';
import { book, feudWall, groundOf, inn, SIZES, wagon, type Inn } from './build';
import { BLUE, BROWN, COPPER, DARK, GREEN, LANE, LEAFY, PURPLE, RED, SILVER, YELLOW } from './stuffs';

const GRAY_WALLS: Say = { what: 'It is gray stone, like the houses and shops of the city.', basis: 'inferred', src: book('TFoH', 11), why: 'The book says it of the houses and shops, and of one inn. This one is not described.' };
const YARD: Say = { what: 'A yard behind a gate beside the house is full of wagons.', basis: 'inferred', src: book('TFoH', 11), why: 'One reaches the Nine Horse Hitch through its stableyard, and wagons stand wheel to wheel on open ground all over the city.' };
const PAINT: Say = { what: 'The colour of its roof, doors and shutters.', basis: 'guess', why: 'Roofs in Lugard are blue, red, purple or green. Which this one has is not told.' };
const SHUTTERS: Say = { what: 'The colour of its doors and shutters.', basis: 'guess', why: 'Only the roof’s colour is told.' };
const from = (o: Inn, rest: Omit<Building, 'place' | 'ground' | 'build'>): Building => ({ ...rest, place: 'lugard', ground: groundOf(o), build(b) { inn(b, o); } });
const named = (what: string): Say => ({ what, basis: 'guess', why: 'Garish signs that match the names are common here, but the picture on this one is not told.' });

const nine: Inn = {
  w: 76, deep: 38, storeys: 2, floor: 11, rise: 21, roof: GREEN, paint: LEAFY, tone: 0.95, shows: [['letters', 'metal', 1.15]], board: 'wood',
  stacks: [-0.36, 0.08, 0.4], dormers: 3, lot: 46, back: 92, wagons: [[22, -6, 0, true], [22, -20, 0, true], [-26, -16, 1, false], [-40, -16, 1, true]],
};
const seat: Inn = {
  w: 60, deep: 34, storeys: 2, floor: 10.5, rise: 19, roof: RED, paint: RED, tone: 1.3, shows: [['wagon-seat', 'wood', 1.1], ['man-coat', BLUE, 1.3], ['woman-dress', RED, 1.4], ['two-laughing', 'wall', 1.05]],
  stacks: [-0.38, 0.3], dormers: 2, lot: 40, back: 78, wagons: [[16, -4, 0, true], [-24, -10, 1, false]],
};
const kiss: Inn = {
  w: 56, deep: 34, storeys: 2, floor: 10.8, rise: 19, roof: BLUE, paint: RED, tone: 1.35, shows: [['kiss-hair', DARK, 1], ['kiss-face', COPPER, 0.95], ['kiss-lips', RED, 1.7]], board: YELLOW,
  stacks: [-0.32, 0.38], dormers: 2, lot: 34, back: 66, wagons: [[14, -2, 1, true]],
};
const hammer: Inn = {
  w: 54, deep: 32, storeys: 2, floor: 10.2, rise: 18, roof: PURPLE, paint: 'wood', tone: 1.15, shows: [['hammer-iron', DARK, 1.25], ['hammer-haft', 'wood', 1.1]], board: YELLOW,
  stacks: [0.1, 0.4], lot: 42, back: 74, wagons: [[18, -4, 0, false], [-20, -10, 1, true]],
};
const bear: Inn = {
  w: 62, deep: 34, storeys: 2, floor: 10.5, rise: 19, roof: GREEN, paint: YELLOW, tone: 1.05, shows: [['bear', BROWN, 0.9], ['bear-muzzle', YELLOW, 1.15]],
  stacks: [-0.38, 0, 0.38], lot: 36, back: 70, wagons: [[22, -2, 1, true], [-20, -8, 0, false]],
};
const pig: Inn = {
  w: 52, deep: 32, storeys: 2, floor: 10.2, rise: 18, roof: BLUE, paint: BLUE, tone: 1.3, shows: [['pig', SILVER, 1.05]], board: LEAFY,
  stacks: [-0.36, 0.34], dormers: 1, lot: 36, back: 68, wagons: [[14, -4, 0, true]],
};
const TAVERN: Say = { what: 'One of Lugard’s inns and taverns, whose signs are often garish and painted to match the names.', basis: 'book', src: book('TFoH', 11) };

const ride: Inn = {
  w: 68, deep: 38, storeys: 3, floor: 10.6, rise: 21, roof: PURPLE, paint: PURPLE, tone: 1.5,
  shows: [['mare', BROWN, 1], ['long-hair', YELLOW, 1.15], ['rider-face', 'wall', 1.1]], board: BLUE,
  stacks: [-0.38, 0.02, 0.4], dormers: 3, lot: 38, back: 74, wagons: [[20, -6, 1, true], [34, -6, 1, false]],
};
const [RW, RD] = groundOf(ride);
const nightsRide: Building = {
  id: 'good-nights-ride', name: 'The Good Night’s Ride', place: 'lugard', ground: [RW + 64, RD + 24],
  sign: { what: 'A woman rides a horse without a saddle, covered only by her hair. Our picture gives her more of it than the book’s does.', basis: 'book', src: book('TFoH', 11) },
  says: [
    { what: 'It has three storeys of rough gray stone under purple tile.', basis: 'book', src: book('TFoH', 11) },
    { what: 'Its name is told a chapter after its looks, by guards who saw the same girl ask for work as a singer.', basis: 'book', src: book('TFoH', 12) },
    { what: 'It is on a side street as wide as a main one, just past a gap without a gate in one of the city’s collapsing inner walls.', basis: 'book', src: book('TFoH', 11) },
    { what: 'Those walls were left by nobles who once divided the city between them.', basis: 'inferred', src: book('TFoH', 11), why: 'The book tells of the walls and of the feuds in one breath.' },
    YARD, SHUTTERS,
    { what: 'How high and thick the old wall is, and how it has fallen.', basis: 'guess', why: 'It has to have been worth defending, and the book has it falling down.' },
    SIZES,
  ],
  build(b) {
    inn(b.from(28, 0, -10), ride);
    // The old wall comes down to the street on both sides of the gap.
    const x = -RW / 2 + 9, street = RD / 2 - 10 - 12, top = RD / 2 + 8;
    feudWall(b, [x, -RD / 2 - 2], [x, street - 11.5], 23, 16); feudWall(b, [x, street + 12], [x, top], 15, 10);
    b.put('strip', LANE, x - 2, 0, street, { size: [46, 0.09, 22], seen: 0 });
    wagon(b, x - 9, street + 2, 0, true);
  },
};

export const inLugard: Building[] = [
  from(nine, {
    id: 'nine-horse-hitch', name: 'The Nine Horse Hitch',
    sign: { what: 'The board gives the name and no picture. Our letters belong to no alphabet.', basis: 'book', src: book('TFoH', 11) },
    says: [
      { what: 'The roof is green, and there is a stableyard behind.', basis: 'book', src: book('TFoH', 11) },
      { what: 'Wagon drivers and merchants’ guards crowd its common room, and it is full enough to roar.', basis: 'book', src: book('TFoH', 11) },
      GRAY_WALLS, SHUTTERS, SIZES,
    ],
  }),
  nightsRide,
  from(seat, {
    id: 'wagon-seat', name: 'The Wagon Seat',
    sign: { what: 'A couple laugh side by side on a wagon’s seat.', basis: 'guess', why: 'The book says the painting explains the name bluntly, and no more. Ours is milder.' },
    says: [{ what: 'Wagons rumble past the red-roofed house on its rutted street. Wagon drivers, guards, stablemen and farriers drink there.', basis: 'book', src: book('TFoH', 12) }, GRAY_WALLS, YARD, SHUTTERS, SIZES],
  }),
  from(kiss, {
    id: 'domani-wenchs-kiss', name: 'The Domani Wench’s Kiss',
    sign: { what: 'The woman on the sign has coppery skin and puckered lips. Ours shows her face, where the book’s shows her to the waist.', basis: 'book', src: book('TFoH', 11) },
    says: [{ what: 'Plenty of inns in this town have names that no one should have allowed, and this is the mildest.', basis: 'book', src: book('TFoH', 11) }, GRAY_WALLS, YARD, PAINT, SIZES],
  }),
  from(hammer, { id: 'farriers-hammer', name: 'The Farrier’s Hammer', sign: named('A hammer and a horseshoe.'), says: [TAVERN, GRAY_WALLS, YARD, PAINT, SIZES] }),
  from(bear, { id: 'dancing-bear', name: 'The Dancing Bear', sign: named('A bear dancing on its hind legs.'), says: [TAVERN, GRAY_WALLS, YARD, PAINT, SIZES] }),
  from(pig, { id: 'silver-pig', name: 'The Silver Pig', sign: named('A silver pig.'), says: [TAVERN, GRAY_WALLS, YARD, PAINT, SIZES] }),
];
