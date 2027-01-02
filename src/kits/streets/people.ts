// Who paves with what, by people and by how rich the quarter is, and what stands in their streets. What is said of each is
// kept apart as on a place card: from the books, worked out from them, taken from history, or made up for this map.
import type { HistorySource } from '../../contracts';
import type { Quarter, Say } from '../format';
import type { Stones } from './lay';
import * as S from './stuffs';
import type { ThingName } from './things';
import type { Dye } from './stuffs';

/** What we read on real streets. */
export const READ: Record<'paving' | 'britain' | 'conduit' | 'shops' | 'wells' | 'sweep' | 'washing', HistorySource> = {
  paving: { work: 'Paving Towns', author: 'Leslie Carr-Riegel', url: 'https://memo.imareal.sbg.ac.at/?edmc=3815', note: 'Cobbles were set in sand over gravel, a drain often ran down the middle, and only the main streets of many towns were paved. Wood paved the wet north.' },
  britain: { work: 'Britain’s historic paving, in Context 152', author: 'Richard Guise, David Harrison and Robert Huxford', url: 'https://www.designingbuildings.co.uk/wiki/Britain%27s_historic_paving', note: 'River cobbles in villages and lanes with a drain down the middle; flags for grand streets; stones cut to one size laid across the road, and along it beside the kerb.' },
  conduit: { work: 'For the poor to drink and the rich to dress their meat: the first London water conduit', author: 'David Lewis', url: 'https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-4072-1/dissemination/pdf/LAMAS_Vol55_39-68_ForThePoorToDrinkAndRichToDressTheirMeatLondonWaterConduit.pdf', note: 'People filled their own pots at taps in the street, over a stone basin that caught what was spilled.' },
  shops: { work: 'Researching the history of shops', author: 'Jean Manco', url: 'https://www.buildinghistory.org/buildings/shops.shtml', note: 'Stalls were put up and taken down again, often under an awning right before a shop’s window, and slowly became shops.' },
  wells: { work: 'Water Wells and Handpumps of Uttlesford, in Saffron Walden Historical Journal 21', author: 'Michael Furlong', url: 'https://saffronwaldenhistory.org.uk/pumps-and-wells-of-uttlesford/', note: 'A handle turned a roller to raise the bucket, and a roof kept it dry. One parish well served nineteen houses.' },
  sweep: { work: 'Well sweep', author: 'Museum voor de Oudere Technieken, Grimbergen', url: 'https://mot.be/en/opzoeken/waterputten/putwip', note: 'An arm swings in the fork of a post, often a split trunk, with a weight at one end. It is quick, and serves where water lies a few yards down.' },
  washing: { work: 'Lavoirs: the history of French wash houses', author: 'Victoria Gibson', url: 'https://www.completefrance.com/travel/lavoirs-the-history-of-french-wash-houses/', note: 'They stood by a river or a spring and had a basin to wash in and another to rinse in, with sloping edges. Most are younger than the towns of this map.' },
};

/** What a people puts in its streets: the names of things in things.ts, repeated to weight them. */
export interface Ways {
  /** For each quarter, its stones, or null for bare earth. */
  paved: Partial<Record<Quarter, Stones | null>>;
  /** Along the sides of a street where people trade, and where they live. */
  trade: readonly ThingName[]; home: readonly ThingName[];
  /** Feet between lamps, or none. */
  lamps?: number;
  /** Dyes of awnings, two at a time, and of what hangs out to dry. */
  cloth: readonly (readonly [Dye, Dye])[];
  /** How a bucket comes up in its towns, repeated to weight it. A roof keeps the snow out, if it doesn't say. Villages have poles too: see settlements/commons.ts. */
  wells?: readonly ThingName[];
  /** Do they bury their dead with nothing set up over them? */
  bare?: true;
  /** The stone that benches, troughs and fountains are cut from. */
  stone: Dye;
  says: readonly Say[];
}
const st = (kind: Stones['kind'], [mat, shade]: Dye, wear: number, more: Partial<Stones> = {}): Stones => ({ kind, mat, shade, wear, ...more });
const book = (what: string, ...src: [string, number | string][]): Say => ({ what, basis: 'book', src: src.map(([b, ch]) => ({ book: b, ch })) });
const guess = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const like = (what: string, why: string, ...read: HistorySource[]): Say => ({ what, basis: 'history', why, read });

const LANES = like('Lanes of rounded stones with a drain down the middle.', 'The books seldom look at a lane’s stones. Real towns drained such lanes down the middle for centuries.', READ.paving, READ.britain);
const MARKET: readonly ThingName[] = ['stall', 'stall', 'fruit', 'bread', 'cloth', 'pots', 'barrow', 'pies', 'porter', 'barrels'], HOME: readonly ThingName[] = ['bench', 'firewood', 'barrel', 'tub', 'mounting', 'hitch'];

export const WAYS = {
  'two-rivers': {
    paved: { village: null, outer: null, city: st('sett', S.GRAY, 0) }, trade: ['fruit', 'barrels', 'barrow', 'sacks'], home: ['bench', 'firewood', 'firewood', 'barrel', 'hitch'], cloth: [[S.LINEN, S.LEAF]], stone: S.GRAY,
    says: [book('No street in Emond’s Field is paved.', ['EotW', 15]), book('Years later some are, with smooth, closely fitted stone that is still new.', ['WH', 26]), book('Taren Ferry has a cobbled street.', ['AMoL', 1])],
  },
  andoran: {
    paved: { village: null, outer: null, city: st('flag', S.GRAY, 0.3, { kerb: true }), inner: st('block', S.PALE, 0.1, { kerb: true }) }, trade: MARKET, home: HOME, lamps: 90, cloth: [[S.RED, S.LINEN], [S.LINEN, S.BLUE], [S.LINEN, S.LEAF]], stone: S.PALE,
    says: [
      book('The streets of Caemlyn inside the walls are paved with stone. Those of Low Caemlyn, outside them, are dirt.', ['LoC', 10], ['KoD', 13]),
      book('The broad boulevards of the New City have rows of trees down their middle.', ['LoC', 10]),
      book('The Queen’s Walk is kept well lit at night with oil lamps.', ['ToM', 8]),
      book('In Aringill flat gray stone covers the chief streets.', ['TDR', 40]),
      book('Most broad streets of Baerlon have flagstones, and the rest are mud after rain.', ['EotW', 15]),
      book('Goods stand on tables under awnings in front of the shops.', ['EotW', 15], ['EotW', 44], ['TDR', 45]),
      like('Boards on trestles, and cloth on four poles.', 'The books don’t say how a stall is put together. Real ones were put up and taken down again each day.', READ.shops),
    ],
  },
  'tar-valon': {
    paved: { city: st('lattice', S.PALE, 0, { kerb: true }), outer: st('cobble', S.GRAY, 0.35, { drain: true }), inner: st('block', S.WHITE, 0.03, { kerb: true }) }, trade: ['pies', 'pies', 'fruit', 'cloth', 'sedan', 'stall'], home: ['stone-bench', 'tub', 'stone-bench', 'sedan'], lamps: 70, cloth: [[S.LINEN, S.BLUE], [S.LINEN, S.RED], [S.LINEN, S.TEAL]], stone: S.WHITE,
    says: [
      book('The great streets are laid with great paving blocks, and those near Southharbor with cobblestones.', ['TDR', 30]),
      book('Pairs of lamplighters climb ladders to light lanterns on tall poles along the chief avenues.', ['TDR', 30]),
      book('A fountain, statue or monument marks every square and crossing, and some stand on enormous columns.', ['TDR', 11], ['NS', 4]),
      book('Even the cobbles seem to have been laid out as a work of art.', ['ToM', 37]),
      guess('Darker stones cross them in a lattice.', 'The book doesn’t say what the art is. The lattice is ours.'),
      book('Meat pies and roasted nuts are sold from barrows, and sweepers clear the streets.', ['NS', 4], ['NS', 13]),
    ],
  },
  cairhienin: {
    paved: { village: null, outer: null, city: st('block', S.GRAY, 0.2, { kerb: [S.DARK[0], 0.34] }), inner: st('block', S.GRANITE, 0.05, { kerb: [S.DARK[0], 0.34] }) }, trade: ['sedan', 'barrels', 'sacks'], home: ['stone-bench', 'sedan', 'bollard'], lamps: 120, cloth: [[S.SOOT, S.SOOT], [S.BLUE, S.SOOT]], stone: S.GRANITE,
    says: [
      book('Broad paved streets run dead straight and meet squarely, and some would take twelve wagons side by side.', ['TGH', 25], ['TFoH', 46]),
      book('Closed sedan chairs go by with small pennants of the Houses.', ['TGH', 25]),
      guess('Kerbs of darker stone, and lamps set at exact distances.', 'Cairhienin care for order and straight lines. No lamp in a street there is described.'),
    ],
  },
  tairen: {
    wells: ['bow-well'], paved: { village: null, outer: null, city: st('flag', S.GRAY, 0.35), inner: st('broad', S.GRAY, 0.15, { kerb: true }) }, trade: ['fish', 'fish', 'barrow', 'porter', 'sacks', 'coop'], home: ['rail', 'barrel', 'planks', 'barrel'], cloth: [[S.LINEN, S.SAND], [S.BLUE, S.LINEN]], stone: S.GRAY,
    says: [
      book('Wide stone paving begins at the gates of the inner city. Outside them the streets are dirt, which turns to mud.', ['TDR', 50], ['TSR', 13], ['TSR', 18]),
      book('Late in the story a steam wagon from Cairhien runs through the city, and its studded iron wheels throw sparks off the gray paving.', ['KoD', 21]),
      book('In the Maule, shops set out no goods, and fish comes up from the docks in great baskets.', ['TDR', 48]),
      guess('Planks laid over the mud.', 'The books give people clogs against the mud, and say nothing of planks.'),
    ],
  },
  illianer: {
    wells: ['bow-well'], paved: { village: null, outer: st('cobble', S.PALE, 0.45), city: st('flag', S.PALE, 0.5), inner: st('flag', S.WHITE, 0.12, { kerb: true }) }, trade: ['fish', 'fruit', 'pots', 'porter', 'sedan', 'stall'], home: ['mounting', 'tub', 'stone-bench', 'mounting'], lamps: 130, cloth: [[S.GREEN, S.LINEN], [S.RED, S.LINEN]], stone: S.PALE,
    says: [
      book('The paving is rough and uneven, and slippery in rain.', ['TDR', 42], ['TDR', 43], ['TDR', 44]),
      book('Blocks of gray stone for getting up on a horse stand in front of an inn.', ['TDR', 42], ['TDR', 43]),
      guess('Broad flags for the best streets, and river stones by the docks.', 'The books tell rich quarters from poor by their houses, not by their paving.'),
    ],
  },
  'toman-head': {
    paved: { village: null, outer: null, city: st('cobble', S.DARK, 0.3, { drain: true }) }, trade: ['fish', 'fish', 'barrels', 'grinder', 'pots'], home: ['barrel', 'bench', 'firewood', 'rain'], cloth: [[S.LINEN, S.BLUE], [S.LINEN, S.LINEN]], stone: S.DARK,
    says: [
      book('Falme’s streets and wider alleys are cobbled, and slope down to the harbor. At the edge of town the cobbles give way to dirt.', ['TGH', 29], ['TGH', 42], ['TGH', 45]),
      book('A knife-grinder pushes his barrow over the cobbles.', ['TGH', 42], ['TGH', 45]),
      LANES,
    ],
  },
  taraboner: {
    wells: ['bow-well'], paved: { village: null, outer: null, city: st('fist', S.PALE, 0.6), inner: st('sett', S.WHITE, 0.25, { kerb: true }) }, trade: ['fruit', 'pots', 'cloth', 'barrow', 'stall'], home: ['wall-fountain', 'stone-bench', 'jar-tub', 'barrel'], cloth: [[S.LINEN, S.RED], [S.LINEN, S.TEAL]], stone: S.PALE,
    says: [
      book('Tanchico’s streets wind up and down its hills and are paved with stone. Rioters have pried some of it up and left holes.', ['TSR', 11], ['TSR', 54]),
      book('Women fill their pots at a little fountain built against a wineshop, where a bronze fish spouts the water.', ['TSR', 46]),
      like('Its wide coping is where pots are set down.', 'Real street fountains had a stone basin that caught what was spilled.', READ.conduit),
    ],
  },
  domani: {
    wells: ['bow-well'], paved: { village: null, outer: null, city: null, inner: null }, trade: ['cloth', 'fish', 'stall', 'pots'], home: ['bench', 'tub', 'barrel'], cloth: [[S.PURPLE, S.LINEN], [S.RED, S.OCHRE], [S.TEAL, S.LINEN]], stone: S.BROWNSTONE,
    says: [
      book('Bandar Eban leaves its streets as earth. People go along them on long, strong walks of wood, above the mud.', ['TGS', 31], ['TGS', 42]),
      like('The planks lie across heavy beams on posts.', 'The book gives no more than a mention of logs. Towns of the wet north built their streets so. Novgorod laid new ones about every eighteen years.', READ.paving),
      book('Copper horses leap from copper waves in the fountain of a city square.', ['TGS', 29], ['TGS', 42]),
    ],
  },
  altaran: {
    wells: ['bow-well'], paved: { village: null, outer: st('fist', S.GRAY, 0.5), city: st('flag', S.WHITE, 0.25), inner: st('block', S.WHITE, 0.08, { kerb: true }) }, trade: ['fruit', 'cloth', 'stall', 'sedan', 'barrow', 'porter'], home: ['tub', 'stone-bench', 'tub', 'sedan'], lamps: 140, cloth: [[S.GREEN, S.LINEN], [S.RED, S.LINEN], [S.LINEN, S.BLUE]], stone: S.WHITE,
    says: [
      book('The paving of Ebou Dar’s great square is pale. That of the Rahad across the river is narrow, uneven and broken.', ['LoC', 47], ['LoC', 13], ['ACoS', 38]),
      book('Every square has a fountain or a statue larger than life, and women of pale marble stand at the end of a bridge.', ['ACoS', 14]),
      book('Most back streets of Maderin are paved with rough blocks the size of two fists, and some are too narrow for a cart.', ['KoD', 11]),
      book('Dingy washing hangs from the windows of the Rahad.', ['ACoS', 38]),
      guess('Lines of washing right across its alleys.', 'The book hangs it from windows. Lines across are how narrow streets in warm lands dry clothes.'),
    ],
  },
  ghealdanin: {
    paved: { village: null, outer: null, city: st('cobble', S.GRAY, 0.4, { drain: true }), inner: st('fist', S.GRAY, 0.2, { kerb: true }) }, trade: ['stall', 'fruit', 'sacks', 'barrels', 'porter'], home: HOME, cloth: [[S.LINEN, S.LINEN], [S.LINEN, S.OCHRE]], stone: S.GRAY,
    says: [book('Samara’s streets are roughly paved, its narrow ones with rounded stones, and they cross every which way.', ['TFoH', 39], ['TFoH', 40]), LANES],
  },
  amadician: {
    paved: { village: null, outer: null, city: st('sett', S.GRANITE, 0.3, { kerb: true }), inner: st('flag', S.GRANITE, 0.35, { kerb: true }) }, trade: ['stall', 'fruit', 'sacks', 'pots', 'porter'], home: HOME, cloth: [[S.LINEN, S.LINEN], [S.LINEN, S.BLUE]], stone: S.GRANITE,
    says: [book('Almizar’s streets are of granite blocks.', ['KoD', 12]), book('Mardecin is laid with slabs of granite, hollowed by long use.', ['TFoH', 9]), book('Barrows and stalls sell potatoes and turnips there, and little else that year.', ['TFoH', 9])],
  },
  murandian: {
    paved: { village: null, outer: null, city: null, inner: st('fist', S.GRAY, 0.75, { weeds: 0.3 }) }, trade: ['sacks', 'barrels', 'hay', 'barrels', 'pots'], home: ['rail', 'trough', 'barrels', 'hay'], cloth: [[S.PURPLE, S.LINEN], [S.GREEN, S.RED]], stone: S.GRAY,
    says: [book('Lugard is dirty. Many of its broad streets are not paved, all are dusty, and wagons have left their ruts.', ['TFoH', 11]), guess('Those that are paved are in poor repair.', 'The same chapter shows its walls falling down, and a king whom few obey.')],
  },
  kandori: {
    bare: true, paved: { village: null, outer: null, city: st('sett', S.GRAY, 0.15, { kerb: true }), inner: st('block', S.PALE, 0.05, { kerb: true }) }, trade: [...MARKET, 'sedan'], home: HOME, lamps: 60, cloth: [[S.RED, S.BLUE], [S.GREEN, S.OCHRE], [S.BLUE, S.LINEN]], stone: S.PALE,
    says: [
      book('Canluum and Chachin are paved with stone, and the Visitor’s Yard of Chachin’s palace is smooth.', ['NS', 15], ['NS', 22]),
      book('Armed lamplighters go round Canluum at night so that no lamp goes out.', ['NS', 19]),
      book('Musicians, hawkers and barrows of pies and roasted nuts fill the streets of Chachin.', ['NS', 22]),
    ],
  },
  shienaran: {
    bare: true, paved: { village: null, outer: st('fist', S.GRAY, 0.3), city: st('fist', S.GRAY, 0.2, { kerb: true }), inner: st('block', S.GRAY, 0.2) }, trade: ['stall', 'sacks', 'barrels', 'blades', 'pots'], home: ['firewood', 'firewood', 'bench', 'trough'], lamps: 45, cloth: [[S.LINEN, S.LINEN], [S.LINEN, S.OCHRE]], stone: S.GRAY,
    says: [
      book('Fal Dara has streets paved with stone, a first court of big blocks and a yard of rough ones.', ['EotW', 46], ['TGH', 3], ['TGH', 9]),
      book('By law the streets are lit all night, so that no shadow is left for a Myrddraal.', ['TGH', 3]),
      guess('So a lamp stands every fifteen paces.', 'The distance is ours, close enough that the light of one reaches the next.'),
    ],
  },
  arafellin: {
    bare: true, paved: { village: null, outer: null, city: st('lattice', S.GRAY, 0.15, { kerb: true }), inner: st('block', S.PALE, 0.05, { kerb: true }) }, trade: MARKET, home: HOME, lamps: 50, cloth: [[S.RED, S.LINEN], [S.LINEN, S.BLUE]], stone: S.PALE,
    says: [guess('Small cut stones with a lattice of darker ones, and many lamps.', 'No street in Arafel is described. The lamps follow the law against shadows in the lands beside it.')],
  },
  saldaean: {
    bare: true, paved: { village: null, outer: null, city: st('cobble', S.GRAY, 0.4), inner: st('sett', S.GRAY, 0.2, { kerb: true }) }, trade: ['stall', 'sacks', 'hay', 'blades', 'cloth'], home: ['rail', 'trough', 'hitch', 'firewood'], lamps: 50, cloth: [[S.RED, S.OCHRE], [S.LINEN, S.RED]], stone: S.GRAY,
    says: [book('Maradon is cobbled, up to the foot of its walls. Its streets are narrow and wind in odd ways.', ['ToM', 24], ['ToM', 28], ['ToM', 32]), guess('Rails and troughs for horses all along.', 'Saldaeans are known for their horsemen. The books show none of these in the street.')],
  },
  'far-madding': {
    wells: ['bow-well'], paved: { village: null, outer: null, city: st('sett', S.GRAY, 0.15, { kerb: true }), inner: st('flag', S.WHITE, 0.08) }, trade: ['pies', 'sedan', 'tray', 'barrow'], home: ['stone-bench', 'bollard', 'rain'], lamps: 80, cloth: [[S.LINEN, S.BLUE], [S.LINEN, S.LINEN]], stone: S.GRAY,
    says: [
      book('The streets have stone paving, and the alleys behind the houses are bare stony soil with the ruts of rubbish barrows.', ['WH', 33]),
      book('The round square before the Hall of the Counsels is paved with white stone.', ['WH', 24]),
      book('Meat pies are sold hot from a charcoal grill on a barrow.', ['WH', 33]),
      book('The Amhara Market has no stalls, for all its name. A statue stands on a round pedestal in its middle.', ['WH', 22]),
    ],
  },
  mayener: {
    wells: ['bow-well'], paved: { village: null, outer: null, city: st('cobble', S.PALE, 0.3), inner: st('flag', S.PALE, 0.1, { kerb: true }) }, trade: ['fish', 'fish', 'pots', 'fruit', 'porter'], home: ['stone-bench', 'tub', 'barrel'], lamps: 80, cloth: [[S.BLUE, S.LINEN], [S.GOLD, S.BLUE]], stone: S.PALE,
    says: [guess('Cobbles, with flags round the palace, and lamps that burn the city’s own oil.', 'No street in Mayene is described. It lives by lamp oil.')],
  },
  aiel: {
    paved: { village: st('pebble', S.YELLOW, 0.3), city: st('flag', S.GRAY, 0.3) }, trade: ['cloth', 'blades', 'pots'], home: ['jar-tub', 'pots'], cloth: [[S.SAND, S.SAND]], stone: S.YELLOW,
    says: [book('The footpaths of Cold Rocks Hold are narrow and paved with small stones, and some of the steeper ones are cut into steps. Between Lian’s house and her garden lie flat gray stones.', ['TSR', 49], ['TSR', 50])],
  },
} satisfies Record<string, Ways>;
export type People = keyof typeof WAYS;
/** What lies in the streets of a quarter. One that isn't told apart is taken to be like the one nearest to it. */
export function stonesOf(people: People, quarter: Quarter): Stones | null {
  const { paved }: Ways = WAYS[people];
  for (const q of ({ village: ['village', 'outer', 'city'], outer: ['outer', 'village', 'city'], city: ['city', 'inner', 'village'], inner: ['inner', 'city', 'village'] } as const)[quarter]) if (paved[q] !== undefined) return paved[q];
  return null;
}
