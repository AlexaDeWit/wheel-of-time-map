// Every banner side by side, for the gallery. The parts themselves are in `common`, so that any kit can fly them.
import type { Building, CultureKit } from '../format';
import { armsOf, ARMS, type Bearer } from './arms';
import { banners, carve, fly, hang } from './banner';

const all = Object.keys(ARMS) as Bearer[], ACROSS = 6;
const one = (id: Bearer): Building => ({
  id: `banner-${id}`, name: armsOf(id).name, place: null, ground: [60, 30], sign: null,
  says: [armsOf(id).what, { what: 'The drawing, and how the banner is cut.', basis: 'guess', why: 'The books say what is on it, and not how it is drawn.' }],
  build(b) { b.put('block', 'stone', 15, 0, -2, { size: [26, 22, 3], seen: 0 }); hang(b, id, 9, 4, -0.4, 15); carve(b, id, 'whitestone', 19, 7, -0.4, armsOf(id).size ? 4 : 8); fly(b, id, -24, 0, 0, 12, { staff: 30 }); },
});
const wall: Building = {
  id: 'banner-all', name: 'All the banners', place: null, ground: [200, 40], sign: null, says: [{ what: 'They never flew side by side.', basis: 'guess', why: 'A page of samples.' }],
  build(b) { all.forEach((id, i) => { const x = (i % ACROSS) * 30 - 88, y = (Math.ceil(all.length / ACROSS) - 1 - Math.floor(i / ACROSS)) * 16; fly(b, id, x, y + 2, 0, armsOf(id).size ? 10 : 12); }); },
};
const kit: CultureKit = { id: 'heraldry', name: 'Banners', people: 'westlands', samples: true, lasts: ['stone', 'whitestone'], parts: { 'banner-staff': banners['banner-staff'] }, houses: [], buildings: [wall, ...all.map(one)] };
export default kit;
