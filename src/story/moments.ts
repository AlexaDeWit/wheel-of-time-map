// The great moments of the story, for the timeline and for anything else that wants to point at them. Pure.
// Chapters are the novels' own; the day of each comes from calendar.ts. A name gives its book away, so ask `momentsUpTo()`
// and never show one from a book that isn't open.
import type { Source } from '../contracts';
import { dayOf, wordOn, type Day, type Word } from './calendar';
import { at, type Told, type When } from './when';

export interface Moment {
  when: When; name: string;
  /** 1 for those that are named first where there is little room, down to 3. */
  weight: 1 | 2 | 3;
  /** The place on the map where it happens. */
  place: string;
  /** What happens, in our own words. */
  what: string;
  day: Day; word: Word;
  src: Source[];
}
const m = (book: Told, ch: number, name: string, weight: Moment['weight'], place: string, what: string): Moment =>
  ({ when: at(book, ch), name, weight, place, what, day: dayOf(at(book, ch)), word: wordOn(at(book, ch)), src: [{ book, ch }] });

export const MOMENTS: readonly Moment[] = [
  m('EotW', 5, 'Winternight', 1, 'al-thor-farm', 'The stew is ready at the al\u2019Thor farm when Trollocs break in the door. Tam is wounded, and Rand kills for the first time.'),
  m('EotW', 19, 'Shadar Logoth', 3, 'shadar-logoth', 'They shelter for the night in a dead city where not even Trollocs like to go. A stranger offers the boys treasure, and his shadow is wrong.'),
  m('EotW', 40, 'Rand meets Elayne', 2, 'caemlyn', 'Rand climbs a wall for a better look at a false Dragon, falls into the palace garden and lands at the feet of the Daughter-Heir.'),
  m('EotW', 50, 'The Eye of the World', 1, 'eye-of-the-world', 'They have come to the Green Man\u2019s garden and the pool that it was planted to guard. Two of the Forsaken have come as well.'),
  m('TGH', 6, 'The Horn is stolen', 2, 'fal-dara', 'Trollocs raid the keep by night, and when it is over Padan Fain is out of his cell and the Horn of Valere is gone with him.'),
  m('TGH', 37, 'Four months gone', 2, 'falme', 'The Portal Stone was meant to save them time. In one moment they live through life after life, and step out on Toman Head to find that autumn has come.'),
  m('TGH', 47, 'The sky over Falme', 1, 'falme', 'Mat blows the Horn in the fog outside the town, and the dead heroes come. Over the roofs Rand and Ba\u2019alzamon fight across the whole sky.'),
  m('TDR', 55, 'Callandor', 1, 'tear-city', 'The Aiel are in the Stone, and it is falling. Under the great dome Rand takes hold of the crystal sword, and those who are left in the hall kneel.'),
  m('TSR', 24, 'Rhuidean', 1, 'rhuidean', 'Rand and Mat walk through the fog into a city that was never finished, and only one of them has been told what to expect there.'),
  m('TSR', 47, 'The Tower breaks', 1, 'tar-valon', 'Elaida has the stole, Siuan is in a cell, and sisters are fighting one another in the halls of the White Tower.'),
  m('TSR', 56, 'Emond\u2019s Field holds', 2, 'emonds-field', 'Trollocs come at the hedge of stakes from every side, until Watch Hill and Deven Ride arrive together and the line holds.'),
  m('TFoH', 44, 'The battle for Cairhien', 1, 'cairhien-city', 'Couladin\u2019s Shaido are round the city, and Rand has come over the mountains to break them. Mat only meant to ride away from it.'),
  m('TFoH', 52, 'The red doorway', 1, 'cairhien-city', 'Lanfear has lost her temper on the docks at Cairhien. Moiraine throws herself at her, and both of them go through the twisted redstone doorway.'),
  m('LoC', 36, 'Egwene is raised', 2, 'salidar', 'Salidar has sent for an Accepted and dressed her in the stole. The sisters expect an Amyrlin who will do as she is told.'),
  m('LoC', 53, 'The Feast of Lights', 2, 'cairhien-city', 'Cairhien is still dancing the old year out when Berelain brings Perrin a sword that Rand would never have left behind.'),
  m('LoC', 55, 'Dumai\u2019s Wells', 1, 'dumais-wells', 'Forty thousand Shaido fall on a ring of wagons, and Perrin rides at them with far too few. Then the Asha\u2019man come.'),
  m('ACoS', 21, 'Swovan Night', 3, 'ebou-dar', 'Ebou Dar keeps its feast in next to nothing, and in the common room of an inn Mat and Birgitte drink on it until they remember the same old wars.'),
  m('ACoS', 41, 'The crown of Illian', 1, 'illian-city', 'The city has fallen, and the chase for Sammael ends in the fog of Shadar Logoth. Those who are left in Illian bring Rand a crown of laurel.'),
  m('TPoD', 5, 'The Bowl of the Winds', 2, 'kins-farm', 'On a hill above a farm a circle of women, Sea Folk among them, puts the weather right again. The Seanchan are already in sight.'),
  m('TPoD', 24, 'Callandor goes wrong', 3, 'ebou-dar', 'Rand draws the crystal sword on the Seanchan in the olive hills, and it runs away with him. His own men are under the lightning too.'),
  m('WH', 31, 'Mat leaves Ebou Dar', 2, 'ebou-dar', 'Mat gets out of the Tarasin Palace with three Aes Sedai in tow, and a small, dark Seanchan lady whom nobody had planned to bring.'),
  m('WH', 35, 'Saidin is cleansed', 1, 'shadar-logoth', 'Two great statues blaze at two ends of the world. Outside Shadar Logoth Rand and Nynaeve wash the taint from saidin while the others hold the hill.'),
  m('CoT', 30, 'Egwene is taken', 2, 'tar-valon', 'The chain across Northharbor has turned to cuendillar from end to end, but Egwene, in her small boat, did not get away.'),
  m('KoD', 30, 'Malden', 2, 'malden', 'The Shaido town falls in a morning. Perrin finds Faile at the gates, and it costs more lives than one.'),
  m('KoD', 36, 'Mat and Tuon marry', 1, 'maderin', 'Mat said his half by accident, back in Ebou Dar. In a camp under the oaks Tuon says hers, and rides away.'),
  m('TGS', 41, 'The raid on the Tower', 2, 'tar-valon', 'Seanchan flying beasts come down on Tar Valon in the dark. Where the wall of the White Tower is broken, a novice in white throws them back.'),
  m('TGS', 50, 'Veins of Gold', 1, 'dragonmount', 'Rand sits in the snow on the top of Dragonmount with enough of the Power in hand to end everything, and asks himself what it is all for.'),
  m('ToM', 32, 'Rand at Maradon', 2, 'maradon', 'The city is rubble and its last defenders are spent when Rand goes out alone to meet the Trollocs.'),
  m('ToM', 55, 'The Tower of Ghenjei', 1, 'tower-of-ghenjei', 'Thom, Mat and Noal went in to fetch Moiraine. One of them stays in the corridor so that the rest can get out.'),
  m('AMoL', 37, 'The Last Battle', 1, 'field-of-merrilor', 'From one dawn to the next they fight on the field of Merrilor, and so much happens that the book tells it in a single chapter longer than some novels.'),
  m('AMoL', 49, 'Shayol Ghul', 1, 'shayol-ghul', 'In the Pit of Doom Rand sees what would come of killing the Dark One, and seals him away instead.'),
];
/** Those a visitor may know of, in the order the books tell them. */
export const momentsUpTo = (limit: When): Moment[] => MOMENTS.filter((x) => x.when <= limit);
