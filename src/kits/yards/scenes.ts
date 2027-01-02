// Backs of houses to look at in the gallery: three houses of one people side by side, with their yards. None of them
// stands for one place on the map.
import andor from '../andor';
import altaran from '../altaran';
import cairhien from '../cairhien';
import kandori from '../kandori';
import murandian from '../murandian';
import type { Building, CultureKit, Raise } from '../format';
import { stand } from '../format';
import { common } from '../common';
import { plotFor, raiseHouse } from '../plots';
import shienar from '../shienar';
import tear from '../tear';
import twoRivers from '../two-rivers';
import { behind } from './behind';
import { cornered } from './corner';
import { READ, SHOPS_READ, waysOf } from './who';
import { wing } from './wing';
import { onPosts } from './hall';
import { opened } from './open';
import { parts as yards } from './parts';
import { atTheDoor, type Trade } from './work';

const DEEP = 46;
function backs(b: Raise, kit: CultureKit, houses: readonly string[], trades: readonly Trade[] = []) {
  // Seen from behind, so the street is at the far side.
  const all = houses.map((id, i) => { const house = kit.houses.find((h) => h.id === id)!, seed = Math.floor(b.rng() * 1e6) + i; return { house, seed, plot: plotFor(house, seed) }; }), wide = all.reduce((s, h) => s + h.plot.w + 6, 0);
  let x = -wide / 2;
  for (const [i, { house, seed, plot }] of all.entries()) {
    const parts = raiseHouse(kit, house, plot, seed), w = plot.w + 6, trade = trades[i], grown = trade ? { parts: atTheDoor(yards, parts, plot, trade, seed), taken: [] } : wing(kit, parts, plot, DEEP, seed + 1), yard = b.from(x + w / 2, 0, plot.deep / 2, Math.PI);
    b.parts.push(...stand([...parts, ...grown.parts], x + w / 2, 0, Math.PI));
    const tree = behind(yard, { w, deep: DEEP, ways: waysOf(kit.id), trade, grows: trade ? 'earth' : (['beds', 'grass', 'earth'] as const)[i % 3], body: plot.body, roof: plot.roof, sides: { left: i === all.length - 1, right: true, back: true }, taken: grown.taken });
    if (tree) yard.tree(tree.x, tree.z, tree.wide, { kind: 'fruit' });
    x += w;
  }
}
const scene = (id: string, name: string, kit: CultureKit, houses: readonly string[], trades?: readonly Trade[], says?: Building['says']): Building => ({
  id: `yards-${id}`, name, place: null, ground: [190, 170], sign: null,
  says: says ?? [trades ? { what: 'A sign hangs over the door of each, and behind the house stands what the trade needs.', basis: 'guess', why: 'The books name such people in many towns and seldom say what stood in their yards. Real workshops were furnished so.' }
    : { what: 'Privies, hens, washing and kitchen beds stand behind the houses, and some houses have grown a wing into the yard.', basis: 'history', read: [READ], why: 'The books tell of streets and inns and seldom look over a garden wall. Real towns of this size kept their yards so.' }],
  build: (b) => backs(b, kit, houses, trades),
});
function halls(b: Raise) {
  for (const [i, [kit, id]] of ([[andor, 'caemlyn-house'], [tear, 'row-house'], [altaran, 'ebou-dar-house']] as const).entries()) {
    const house = kit.houses.find((h) => h.id === id)!, first = plotFor(house, 5 + i), plot = { ...first, w: house.w[1], storeys: 1, h: 10.5 };
    b.parts.push(...stand(onPosts(yards, raiseHouse(kit, house, plot, 7 + i), plot, 9 + i), (i - 1) * 62, 0, 0));
  }
}
/** The last houses of four rows, each where two streets meet. */
function corners(b: Raise) {
  for (const [i, [kit, id]] of ([[andor, 'caemlyn-house'], [cairhien, 'narrow-house'], [murandian, 'lugard-house'], [kandori, 'city-house']] as const).entries()) {
    const house = kit.houses.find((h) => h.id === id)!, seed = 11 + i, plot = plotFor(house, seed, 'right');
    b.parts.push(...stand(cornered(raiseHouse(kit, house, plot, seed), plot, 'right', seed), (i - 1.5) * 52, 0, 0.7));
  }
}
/** Open shops of several peoples, side by side along a street. */
function shops(b: Raise) {
  const row = [[andor, 'low-caemlyn-house', 'smith'], [tear, 'wooden-house', 'cooper'], [altaran, 'ebou-dar-weavers', 'weaver'], [andor, 'caemlyn-house', 'baker'], [murandian, 'lugard-house', 'potter'], [twoRivers, 'boarded', 'carpenter']] as const;
  let x = -115;
  for (const [i, [kit, id, trade]] of row.entries()) {
    const house = kit.houses.find((h) => h.id === id)!, form = (shape: string) => { const [k, name] = shape.split(':'); return (k === 'common' ? common : k === 'yards' ? yards : kit.parts)[name]; };
    for (let seed = 20 + i; seed < 80; seed += 8) { // the first that has room beside its door
      const plot = plotFor(house, seed), parts = raiseHouse(kit, house, plot, seed), shop = opened(parts, plot, trade, yards, form, seed);
      if (!shop && seed < 72) continue;
      b.parts.push(...stand([...shop?.parts ?? parts, ...atTheDoor(yards, parts, plot, trade, seed, shop)], x + plot.w / 2, -plot.deep / 2, 0));
      x += plot.w + 5;
      break;
    }
  }
}
export const scenes: Building[] = [
  { id: 'yards-shops', name: 'Open shops', place: null, ground: [270, 90], sign: null, build: shops,
    says: [{ what: 'Smiths, coopers, bakers and others work in a front room that is open to the street, behind a hatch or a counter.', basis: 'history', read: [SHOPS_READ], why: 'The books put many craftsmen in their shops and seldom describe the front. In old towns it had a wide window without glass, and the shutter folded down into a counter.' }] },
  { id: 'yards-corners', name: 'Corner houses', place: null, ground: [220, 70], sign: null, build: corners,
    says: [{ what: 'Where two streets meet, the last house of a row looks out on both of them. Some have a second door.', basis: 'guess', why: 'Corner plots fetched the best prices in old towns, as they had light and customers on two sides. The books seldom speak of a house’s sides. In Far Madding the alleys run between walls without windows, so nothing changes there.' }] },
  { id: 'yards-halls', name: 'Market halls', place: null, ground: [190, 60], sign: null, build: halls,
    says: [{ what: 'In larger towns a room on posts stands in the market, built like the houses round it, with a bell to open and close the trading.', basis: 'guess', why: 'Market towns in Europe had such halls, so that corn and cloth stayed dry. No book mentions one.' }] },
  scene('smith', 'A smith, a wheelwright and a cooper', andor, ['caemlyn-house', 'baerlon-house', 'tall-cottage'], ['smith', 'wheelwright', 'cooper']), scene('fire', 'A potter, a baker and a stable', tear, ['wooden-house', 'row-house', 'stone-house'], ['potter', 'baker', 'stable']),
  scene('water', 'A tanner, a dyer and a carpenter', cairhien, ['plank-house', 'daubed-house', 'slated-house'], ['tanner', 'dyer', 'carpenter']),
  scene('stores', 'A storehouse, a weaver and a chandler', andor, ['caemlyn-house', 'tall-cottage', 'baerlon-house'], ['storer', 'weaver', 'chandler']),
  scene('civic', 'A guild hall, a school and a bath house', andor, ['merchants-house', 'tall-cottage', 'timbered-house'], ['guild', 'school', 'bath'], [
    { what: 'The guilds have halls of their own in Tear, Ebou Dar and Tar Valon.', basis: 'book', src: [{ book: 'KoD', ch: 21 }, { book: 'ACoS', ch: 29 }, { book: 'NS', ch: 4 }] },
    { what: 'Each craft has its sign on the front of this one, and a bell on the roof calls the masters in.', basis: 'guess', why: 'The books say that such halls are there, and not what they look like in a town of this size.' },
    { what: 'Children learn letters and sums in a school, and people without a tub at home pay for hot water.', basis: 'guess', why: 'Plenty of people in the books can read, and one of them had his letters from his sister, in a garden (TFoH 29). We found no school for children. Baths are in inns and keeps. We gave towns both.' }]),
  scene('watch', 'The Watch, a smith and a stable', andor, ['caemlyn-house', 'baerlon-house', 'tall-cottage'], ['watch', 'smith', 'stable'], [
    { what: 'The Watch has a guard house by the gates in Baerlon, and so have the guards of Cairhien.', basis: 'book', src: [{ book: 'EotW', ch: 17 }, { book: 'TGH', ch: 25 }] },
    { what: 'Other towns have one too, in a house on a road in.', basis: 'guess', why: 'The Town Watch wears round steel caps and carries quarterstaffs in Baerlon (EotW 15). Few other towns are described so closely.' }]),
  scene('two-rivers', 'Back yards in the Two Rivers', twoRivers, ['whitewashed', 'timbered', 'boarded']), scene('andor', 'Back yards in Andor', andor, ['caemlyn-house', 'tall-cottage', 'baerlon-house']),
  scene('cairhien', 'Back yards in Cairhien', cairhien, ['slated-house', 'flat-house', 'plank-house']), scene('altara', 'Back yards in Ebou Dar', altaran, ['ebou-dar-house', 'circle-house-ebou-dar', 'ebou-dar-shop']),
  scene('tear', 'Back yards in Tear', tear, ['wooden-house', 'row-house', 'stone-house']), scene('shienar', 'Back yards in Shienar', shienar, ['stone-house', 'board-house', 'shop']),
];
