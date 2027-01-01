// The Seanchan on the move: a camp of their army with its raken, and the pavilion at Falme. The houses they took over in
// Falme are in ../toman-head. Tents, horses and raken are in ../travelers.
import type { CultureKit } from '../format';
import { parts as murandian } from '../murandian/parts';
import { emblems } from '../toman-head/emblems';
import { beasts, flyers } from '../travelers/beasts';
import { camp as gear } from '../travelers/camp';
import { STONE } from '../travelers/stuffs';
import { tents } from '../travelers/tents';
import { camp, parley } from './camps';
import { camp as own } from './parts';

const some = (of: CultureKit['parts'], names: string) => Object.fromEntries(names.split(' ').map((k) => [k, of[k]]));
const kit: CultureKit = {
  id: 'seanchan', name: 'The Seanchan army', people: 'seanchan', lasts: [STONE[0]],
  parts: {
    ...own, ...flyers, ...some(beasts, 'beast-horse beast-horse-grazing'), ...some(tents, 'tent-small tent-walled tent-store tent-command pavilion pavilion-stripes pavilion-poles'),
    ...some(gear, 'fire-ring fire-ring-broken faggots embers tripod log-seat horse-line mast streamer crates casks sacks hay lances'), ...some(emblems, 'flag-cloth flag-hem flag-hawk'), ...some(murandian, 'wagon wagon-canvas'),
  },
  houses: [], buildings: [camp, parley],
};
export default kit;
