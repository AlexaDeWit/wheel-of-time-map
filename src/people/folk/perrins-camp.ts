// Those who camp with Perrin: each dressed as at home, so the looks are those of the peoples' own files. Only seen in his camps, see heldAt()
// in layers/townsfolk/who.ts.
import { type Folk, type Look } from '../format';
import aiel from './aiel';
import andor from './andor';
import cairhien from './cairhien';
import ghealdan from './ghealdan';
import mayene from './mayene';
import twoRivers from './two-rivers';

const from = (folk: Folk, id: string, as = id, more: Partial<Look> = {}): Look => ({ ...folk.looks.find((l) => l.id === id)!, id: as, where: undefined, weight: 1, ...more });
const folk: Folk = {
  ...twoRivers, id: 'perrins-camp', name: 'Perrin’s camps',
  looks: [
    from(twoRivers, 'bowman'), from(mayene, 'winged-guard', 'guardsman', { moves: ['guard', 'stand', 'walk'] }), from(ghealdan, 'lancer', 'lancer', { moves: ['guard', 'stand', 'walk'] }),
    from(aiel, 'maiden'), from(aiel, 'gaishain'), from(aiel, 'gaishain-man'), from(cairhien, 'servant'), from(cairhien, 'foregater', 'refugee'), from(andor, 'bonnet', 'woman'), from(andor, 'grandmother'), from(andor, 'grandfather'),
    from(twoRivers, 'boy'), from(twoRivers, 'girl'),
  ],
};
export default folk;
