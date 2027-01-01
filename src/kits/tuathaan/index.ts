// The Tuatha'an, whom others call Tinkers: they have no houses, only wagons. What they share with showfolk and soldiers
// is in ../travelers.
import type { CultureKit } from '../format';
import { beasts } from '../travelers/beasts';
import { camp, trees } from '../travelers/camp';
import { GREEN, OAK, RED, STONE, YELLOW } from '../travelers/stuffs';
import { houseWagon, wheels, wrecked } from '../travelers/wagon';
import { DYES, ring, seeker } from './wagons';

const some = (of: CultureKit['parts'], names: string) => Object.fromEntries(names.split(' ').map((k) => [k, of[k]]));
const { 'wagon-trim-blind': _, 'wagon-shafts-up': __, ...wagon } = houseWagon;
const kit: CultureKit = {
  id: 'tuathaan', name: 'The Tuatha’an', people: 'tuathaan',
  // Burnt wagons leave their beds and wheels: see `wrecked`.
  lasts: [STONE, OAK, RED, GREEN, YELLOW, ...DYES].map(([mat]) => mat),
  parts: { ...wagon, ...wheels, ...wrecked, ...beasts, ...trees, ...some(camp, 'fire-ring fire-ring-broken faggots embers tripod log-seat wash-line washing washing-b') },
  houses: [], buildings: [seeker, ring],
};
export default kit;
