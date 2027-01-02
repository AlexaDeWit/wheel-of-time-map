// The camps of the sisters who left the White Tower: outside Salidar, in the snow of Murandy, and before Tar Valon.
import type { CultureKit } from '../format';
import { STONE } from '../travelers/stuffs';
import { parts } from './parts';
import { buildings } from './scenes';

const kit: CultureKit = { id: 'camp-sisters', name: 'Camps of the sisters', people: 'tar-valon', lasts: [STONE[0]], parts, houses: [], buildings };
export default kit;
