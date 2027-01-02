// How Seanchan builds at home, across the Aryth Ocean: towns and farms, a house of the Blood, and the Court of the Nine
// Moons. Its army's camps are in ../seanchan. The books describe none of these buildings, so each `says` line tells what that part of the look grew from.
import type { CultureKit } from '../format';
import { parts as andor } from '../andor/parts';
import { parts as kandori } from '../kandori/parts';
import { parts as tear } from '../tear/parts';
import { emblems } from '../toman-head/emblems';
import { beasts, showBeasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { court } from './court';
import { house } from './blood';
import { hewn } from './hewn';
import { houses } from './houses';
import { midnight } from './midnight';
import { parts } from './parts';
import { GRAY, STONE } from './stuffs';

const some = (of: CultureKit['parts'], names: string) => Object.fromEntries(names.split(' ').map((k) => { if (!of[k]) throw new Error(`No part ${k}`); return [k, of[k]]; }));
const kit: CultureKit = {
  id: 'seanchan-home', name: 'Seanchan', people: 'seanchan', lasts: ['whitestone', STONE[0], GRAY[0]],
  parts: { ...some(tear, 'sweep-r sweep-l horn'), flight: { ...andor.flight, stretch: [3.2, 2.4, 1.6] }, ...some(andor, 'jar hedge balustrade stone-bench water lilies lily-flowers fish bush bush-bloom bed-leaves bed-flowers crown-bloom pond-rim pond-water flagpole flag-walk'),
    ...some(emblems, 'flag-cloth flag-hem flag-hawk'), ...some(showBeasts, 'beast-boar-horse beast-boar-horse-cow beast-lion'), ...some(beasts, 'beast-horse'), ...some(camp, 'lances'), ...some(kandori, 'sedan sedan-poles'), ...parts, ...hewn },
  houses, buildings: [house, court, midnight],
};
export default kit;
