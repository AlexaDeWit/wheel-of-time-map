// Valan Luca's traveling show. Its wagons, tents, cages and animals are in ../travelers, which the Tuatha'an and the
// Seanchan army also build from.
import type { CultureKit } from '../format';
import { parts as murandian } from '../murandian/parts';
import { beasts, showBeasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { STONE } from '../travelers/stuffs';
import { tents } from '../travelers/tents';
import { cage, houseWagon, wheels } from '../travelers/wagon';
import { show as own } from './parts';
import { show } from './show';

const some = (of: CultureKit['parts'], names: string) => Object.fromEntries(names.split(' ').map((k) => [k, of[k]]));
const kit: CultureKit = {
  id: 'lucas-show', name: 'Valan Luca’s show', people: 'westlands', lasts: [STONE[0]],
  parts: {
    ...own, ...houseWagon, ...wheels, ...cage, ...showBeasts, ...some(beasts, 'beast-horse beast-horse-grazing'), ...some(tents, 'tent-walled tent-walled-stripes canvas-side canvas-stays'),
    ...some(camp, 'fire-ring fire-ring-broken faggots embers tripod log-seat wash-line washing washing-b horse-line crowd-rope mast crates hay'), ...some(murandian, 'wagon wagon-canvas'),
  },
  houses: [], buildings: [show],
};
export default kit;
